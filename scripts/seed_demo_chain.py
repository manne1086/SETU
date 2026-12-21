"""Seed one synthetic case and evidence hash on the configured SETU testnet."""
import hashlib
import json
import os
import io
from pathlib import Path

from web3 import Web3

ROOT = Path(__file__).resolve().parents[1]

def main() -> None:
    rpc = os.environ["CHAIN_RPC_URL"]
    private_key = os.environ["DEPLOYER_PRIVATE_KEY"]
    deployment_path = Path(os.getenv("SETU_DEPLOYMENT_FILE", ROOT / "contracts/deployments/sepolia.json"))
    deployment = json.loads(deployment_path.read_text(encoding="utf-8"))
    w3 = Web3(Web3.HTTPProvider(rpc, request_kwargs={"timeout": 20}))
    if not w3.is_connected():
        raise SystemExit("Cannot connect to configured testnet RPC")
    if w3.eth.chain_id != int(deployment["chainId"]):
        raise SystemExit(f"RPC chain id {w3.eth.chain_id} does not match deployment chain id {deployment['chainId']}")

    account = w3.eth.account.from_key(private_key)
    addresses = {name: entry["address"] for name, entry in deployment["contracts"].items()}
    abi_dir = ROOT / "frontend/lib/abi"
    roles = w3.eth.contract(address=addresses["SetuRoles"], abi=json.loads((abi_dir / "SetuRoles.json").read_text(encoding="utf-8")))
    cases = w3.eth.contract(address=addresses["CaseRegistry"], abi=json.loads((abi_dir / "CaseRegistry.json").read_text(encoding="utf-8")))
    freeze = w3.eth.contract(address=addresses["FreezeRequestManager"], abi=json.loads((abi_dir / "FreezeRequestManager.json").read_text(encoding="utf-8")))

    def send(call):
        tx = call.build_transaction({"from": account.address, "nonce": w3.eth.get_transaction_count(account.address), "chainId": w3.eth.chain_id, "gas": 500_000, "gasPrice": w3.eth.gas_price})
        signed = account.sign_transaction(tx)
        raw_tx = getattr(signed, "raw_transaction", None) or signed.rawTransaction
        tx_hash = w3.eth.send_raw_transaction(raw_tx)
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=180)
        if receipt.status != 1:
            raise RuntimeError(f"Transaction reverted: {tx_hash.hex()}")
        return receipt

    role = roles.functions.INVESTIGATOR_ROLE().call()
    if not roles.functions.hasRole(role, account.address).call():
        send(roles.functions.grantOfficer(account.address, role, Web3.keccak(text="DEMO_STATION")))

    # Every value below is synthetic. Do not put names, case details, or wallet/person links on chain.
    salt = Web3.keccak(text=os.getenv("DEMO_SEED_SALT", "setu-demo-v1"))
    case_ref = Web3.solidity_keccak(["string", "bytes32"], ["SETU-DEMO", salt])
    meta_hash = Web3.keccak(text="synthetic demo case metadata v1")
    opened = send(cases.functions.openCase(case_ref, meta_hash))
    opened_events = cases.events.CaseOpened().process_receipt(opened)
    case_id = int(opened_events[0]["args"]["caseId"])

    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4, invariant=1)
    pdf.setTitle("SETU Synthetic Demonstration Evidence")
    pdf.drawString(72, 760, "SETU Synthetic Demonstration Evidence")
    pdf.drawString(72, 735, "No real case data.")
    pdf.save()
    pdf_bytes = buffer.getvalue()
    demo_file = ROOT / "data" / "demo-evidence.pdf"
    demo_file.parent.mkdir(parents=True, exist_ok=True)
    demo_file.write_bytes(pdf_bytes)
    evidence_hash = hashlib.sha256(pdf_bytes).digest()
    anchored = send(cases.functions.anchorEvidence(case_id, evidence_hash, "demo:synthetic", 1))

    vasp_id = Web3.keccak(text="DEMO_EXCHANGE")
    wallets_hash = Web3.keccak(text="synthetic demo wallet set v1")
    notice_hash = Web3.keccak(text="synthetic demo notice v1")
    drafted = send(freeze.functions.draft(case_id, vasp_id, wallets_hash, 125000, notice_hash, "demo:synthetic"))
    request_events = freeze.events.Drafted().process_receipt(drafted)
    request_id = int(request_events[0]["args"]["id"])

    print(json.dumps({
        "chainId": w3.eth.chain_id,
        "caseId": case_id,
        "freezeRequestId": request_id,
        "evidenceSha256": evidence_hash.hex(),
        "evidenceFile": str(demo_file),
        "transactions": [Web3.to_hex(r["transactionHash"]) for r in (opened, anchored, drafted)],
        "syntheticDataOnly": True,
    }, indent=2))

if __name__ == "__main__":
    main()
