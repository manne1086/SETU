"""Read a case's chain of custody and freeze workflow from contract events."""

import json
import os
from pathlib import Path
from typing import Any

from web3 import Web3

ROOT = Path(__file__).resolve().parents[3]

def _deployment() -> tuple[int, dict[str, str]]:
    path = Path(os.getenv("SETU_DEPLOYMENT_FILE", ROOT / "contracts/deployments/sepolia.json"))
    config = json.loads(path.read_text(encoding="utf-8"))
    contracts = {name: item["address"] for name, item in config["contracts"].items()}
    return int(config["contracts"]["CaseRegistry"].get("block", 0)), contracts


def build_case_timeline(case_id: int) -> list[dict[str, Any]]:
    rpc = os.getenv("CHAIN_RPC_URL") or os.getenv("AMOY_RPC_URL") or os.getenv("SEPOLIA_RPC_URL")
    if not rpc:
        raise RuntimeError("CHAIN_RPC_URL is not configured")
    from_block, addresses = _deployment()
    abi_dir = Path(os.getenv("SETU_ABI_DIR", ROOT / "frontend/lib/abi"))
    w3 = Web3(Web3.HTTPProvider(rpc, request_kwargs={"timeout": 20}))
    if not w3.is_connected():
        raise RuntimeError("Chain RPC is unavailable")

    def contract(name: str):
        abi = json.loads((abi_dir / f"{name}.json").read_text(encoding="utf-8"))
        return w3.eth.contract(address=Web3.to_checksum_address(addresses[name]), abi=abi)

    cases = contract("CaseRegistry")
    freezes = contract("FreezeRequestManager")
    latest = w3.eth.block_number
    collected: list[tuple[Any, str, dict[str, Any]]] = []
    request_cases: dict[int, int] = {}
    for event_name in ("CaseOpened", "EvidenceAnchored", "CustodyTransferred", "StatusChanged"):
        event_type = getattr(cases.events, event_name)
        for log in event_type.get_logs(from_block=from_block, to_block=latest):
            args = dict(log["args"])
            event_case = int(args["caseId"])
            if event_name == "CaseOpened":
                request_cases[event_case] = event_case
            if event_case != case_id:
                continue
            collected.append((log, event_name, args))

    freeze_start = int(os.getenv("FREEZE_DEPLOYMENT_BLOCK", str(from_block)))
    for event_name in ("Drafted", "Approved", "Acknowledged", "Responded", "Escalated"):
        event_type = getattr(freezes.events, event_name)
        for log in event_type.get_logs(from_block=freeze_start, to_block=latest):
            args = dict(log["args"])
            if event_name == "Drafted":
                request_cases[int(args["id"])] = int(args["caseId"])
            if request_cases.get(int(args["id"])) == case_id:
                collected.append((log, event_name, args))

    out = []
    def json_value(value: Any) -> Any:
        if isinstance(value, (bytes, bytearray)):
            return Web3.to_hex(value)
        if isinstance(value, int):
            return int(value)
        if isinstance(value, (list, tuple)):
            return [json_value(item) for item in value]
        if isinstance(value, dict):
            return {key: json_value(item) for key, item in value.items()}
        return value

    for log, event_name, args in collected:
        block = w3.eth.get_block(log["blockNumber"])
        actor_key = next((key for key in ("officer", "from", "supervisor") if key in args), None)
        actor = args.get(actor_key) if actor_key else w3.eth.get_transaction(log["transactionHash"])["from"]
        out.append({
            "type": event_name,
            "caseId": case_id,
            "id": int(args["id"]) if "id" in args else None,
            "actor": actor,
            "txHash": Web3.to_hex(log["transactionHash"]),
            "block": int(log["blockNumber"]),
            "time": int(block["timestamp"]),
            "data": {key: json_value(value) for key, value in args.items()},
        })
    return sorted(out, key=lambda item: (item["block"], item["txHash"]))
