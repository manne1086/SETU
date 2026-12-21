"""Evidence report preparation and on-chain verification endpoints."""

import hashlib
import json
import os
import io
import re
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from backend.app.services.trace.job_manager import trace_job_manager

chain_router = APIRouter(prefix="/chain", tags=["SETU Chain"])
timeline_router = APIRouter(prefix="/chain", tags=["SETU Chain Timeline"])
STORAGE_DIR = Path(os.getenv("SETU_EVIDENCE_DIR", "data/encrypted_evidence"))


def canonical_json_bytes(value: Any) -> bytes:
    """Encode JSON consistently for evidence hashing."""
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode("utf-8")


def report_hash(value: Any) -> str:
    return hashlib.sha256(canonical_json_bytes(value)).hexdigest()


def _encrypt(data: bytes) -> bytes:
    """Encrypt with Fernet; callers fall back to local storage if no key exists."""
    key = os.getenv("EVIDENCE_ENCRYPTION_KEY")
    if not key:
        raise ValueError("EVIDENCE_ENCRYPTION_KEY is not configured")
    from cryptography.fernet import Fernet
    return Fernet(key.encode()).encrypt(data)


async def _pin(data: bytes, filename: str) -> str | None:
    token = os.getenv("PINATA_JWT")
    if not token:
        return None
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            "https://api.pinata.cloud/pinning/pinFileToIPFS",
            headers={"Authorization": f"Bearer {token}"},
            files={"file": (filename, data, "application/octet-stream")},
        )
        response.raise_for_status()
        return response.json()["IpfsHash"]


@chain_router.post("/report/{trace_id}")
async def create_chain_report(trace_id: str):
    job = trace_job_manager.get_job(trace_id)
    if not job:
        raise HTTPException(status_code=404, detail="Trace not found")
    if job.get("status", "").upper() != "COMPLETED":
        raise HTTPException(status_code=409, detail="Trace is not complete")
    report = {"schema": "setu.trace-report.v1", "trace_id": trace_id, "trace": job}
    raw = canonical_json_bytes(report)
    # Build the dossier from the trace payload; this is also independently
    # hashable as raw PDF bytes by the public verification page.
    pdf_buffer = io.BytesIO()
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.pdfgen import canvas
        pdf = canvas.Canvas(pdf_buffer, pagesize=A4, invariant=1)
        pdf.setTitle(f"SETU Trace Report {trace_id}")
        pdf.setFont("Helvetica-Bold", 16)
        pdf.drawString(48, 790, "SETU Trace Evidence Report")
        pdf.setFont("Helvetica", 9)
        y = 760
        for line in json.dumps(report, sort_keys=True, indent=2, ensure_ascii=False).splitlines():
            if y < 45:
                pdf.showPage()
                pdf.setFont("Helvetica", 9)
                y = 790
            pdf.drawString(48, y, line[:105])
            y -= 12
        pdf.save()
        pdf_bytes = pdf_buffer.getvalue()
    except ImportError as exc:
        raise HTTPException(status_code=503, detail="PDF generation dependency unavailable") from exc
    digest = hashlib.sha256(pdf_bytes).hexdigest()
    bundle_buffer = io.BytesIO()
    with zipfile.ZipFile(bundle_buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("report.json", raw)
        archive.writestr("dossier.pdf", pdf_bytes)
    try:
        payload = _encrypt(bundle_buffer.getvalue())
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    try:
        cid = await _pin(payload, f"{digest}.evidence.enc")
    except httpx.HTTPError:
        cid = None
    if cid is None:
        STORAGE_DIR.mkdir(parents=True, exist_ok=True)
        (STORAGE_DIR / f"{digest}.evidence.enc").write_bytes(payload)
        cid = f"local:{digest}"
    return {"sha256": digest, "cid": cid, "size": len(pdf_bytes), "kind": 1}


@chain_router.get("/verify/{sha256}")
async def verify_evidence(sha256: str):
    if not re.fullmatch(r"[0-9a-fA-F]{64}", sha256):
        raise HTTPException(status_code=400, detail="sha256 must be 64 hexadecimal characters")
    rpc_url = os.getenv("CHAIN_RPC_URL") or os.getenv("AMOY_RPC_URL")
    address = os.getenv("CASE_REGISTRY_ADDRESS")
    if not rpc_url or not address:
        raise HTTPException(status_code=503, detail="CaseRegistry RPC/address is not configured")
    try:
        from web3 import Web3
        default_abi = Path(__file__).resolve().parents[4] / "frontend" / "lib" / "abi" / "CaseRegistry.json"
        abi_path = Path(os.getenv("CASE_REGISTRY_ABI", default_abi))
        abi = json.loads(abi_path.read_text(encoding="utf-8"))
        web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 10}))
        if not web3.is_connected():
            raise RuntimeError("RPC unavailable")
        contract = web3.eth.contract(address=Web3.to_checksum_address(address), abi=abi)
        result = contract.functions.verify(bytes.fromhex(sha256)).call()
        return {"found": result[0], "caseId": result[1], "anchoredBy": result[2], "anchoredAt": result[3], "kind": result[4]}
    except Exception as exc:
        raise HTTPException(status_code=502, detail="CaseRegistry RPC query failed") from exc


@timeline_router.get("/case/{case_id}/timeline")
async def case_timeline(case_id: int):
    """Return ordered custody and freeze events directly from the deployed contracts."""
    if case_id < 1:
        raise HTTPException(status_code=422, detail="case_id must be positive")
    try:
        from backend.app.workers.chain_indexer import build_case_timeline
        return await __import__("asyncio").to_thread(build_case_timeline, case_id)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail="Contract deployment or ABI file is unavailable") from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Unable to read case events from chain") from exc
