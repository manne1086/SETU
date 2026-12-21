# SETU Chain

Tamper-evident crypto-crime evidence and exchange freeze requests on a public blockchain, for Indian law enforcement.

Built for the Elan & nVision 2027 Blockchain Hackathon (IIT Hyderabad). Status and next steps: [ROADMAP.md](ROADMAP.md). What is prior work and what is new: [docs/PRIOR_WORK.md](docs/PRIOR_WORK.md).

## The problem
Police trace stolen crypto to an exchange, then send a freeze request by email. Exchanges can't tell whether the evidence was altered, nobody can prove when a request was received, and courts must trust whoever holds the files.

## What SETU Chain does
- **Anchors evidence.** The SHA-256 hash of each trace report and PDF dossier is stored on-chain with the officer's address and a timestamp.
- **Records custody.** Opening a case, anchoring evidence and handing a case to another officer are contract events.
- **Runs freeze requests on-chain.** An investigator drafts, a supervisor approves with an EIP-712 signature in MetaMask, the exchange officer acknowledges and responds, and a missed deadline can be escalated by anyone.
- **Lets a court verify.** A public page hashes a PDF in the browser and checks it against the chain. No login, no trust in our servers.
- **Traces the money.** The SETU engine follows wallets across Ethereum, Tron, Bitcoin and Solana to the nearest exchange (VASP) and scores the risk.

Only hashes, roles and workflow states go on-chain. Evidence is encrypted and stored off-chain, so no personal data is public ([ADR 0001](docs/adr/0001-hashes-on-chain-evidence-off-chain.md)).

## Architecture
| Part | Where | Tech |
| --- | --- | --- |
| Smart contracts: `SetuRoles`, `CaseRegistry`, `FreezeRequestManager` | `contracts/` | Solidity 0.8, Hardhat, OpenZeppelin |
| Forensic engine and API | `backend/` | FastAPI, SQLite |
| Investigator console, exchange portal, verify page | `frontend/` | Next.js 14, wagmi, viem |

Details: [memory-bank/architecture.md](memory-bank/architecture.md). Function signatures and API shapes: [docs/INTERFACES.md](docs/INTERFACES.md).

## Deployed contracts
Network: Ethereum Sepolia (chain id 11155111). Addresses are in `contracts/deployments/sepolia.json`.

| Contract | Address |
| --- | --- |
| SetuRoles | `0x18da8d21F0e810e291E6Cb2B5C772d661ddDb7d6` |
| CaseRegistry | `0x378F20fD84346efDe1B16FDF1ABc4abbf41615ab` |
| FreezeRequestManager | `0xf3bc8d1754D54A5360a71a14c29081a72eB4EF80` |

## Run it locally
Needs Node 20, Python 3.11, MetaMask.
```bash
# 1. Local chain and contracts
cd contracts && npm ci && npx hardhat node          # terminal 1
npx hardhat run scripts/deploy.ts --network localhost   # terminal 2

# 2. Backend (port 8000)
cd backend && pip install -r requirements.txt
python -m uvicorn app.main:app --reload

# 3. Frontend (port 3000)
cd frontend && npm ci && npm run dev
```
Copy `.env.example` to `.env` and fill the keys listed in [memory-bank/tech-stack.md](memory-bank/tech-stack.md). The engine runs in demo mode on a pre-warmed offline cache of 77,447 real transactions, so no API keys are needed to trace the benchmark wallets (see [DEMO_SCRIPT.md](DEMO_SCRIPT.md)).

Backend JWT signing requires a private `JWT_SECRET_KEY` of at least 32 characters. Generate one with `python -c "import secrets; print(secrets.token_urlsafe(48))"`; the example placeholder will be rejected at startup. Evidence encryption also requires a Fernet key; generate it with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`. Evidence uploads fail closed until this key is configured. The SIWE endpoints read officer roles from the configured `SetuRoles` contract. The public case timeline is available at `GET /api/v1/chain/case/{caseId}/timeline`.

To add a synthetic case, evidence hash, and freeze draft to the configured testnet, set `CHAIN_RPC_URL`, `DEPLOYER_PRIVATE_KEY` (deployer/admin test wallet), and optionally `SETU_DEPLOYMENT_FILE`, then run `python scripts/seed_demo_chain.py`. This sends transactions and requires testnet gas. Do not use production keys or real case data. Submission abstract and recording checklist: [docs/SUBMISSION.md](docs/SUBMISSION.md).

## Tests
```bash
cd contracts && npx hardhat test       # contracts
pytest tests/unit -q                   # engine
cd frontend && npx tsc --noEmit        # types
```

## Team
sohan, manne, charan, abbu. Who owns which feature and what each depends on: [docs/PLAN.md](docs/PLAN.md) and `scripts/deps.json`. Contributors using Claude Code or ChatGPT read [CLAUDE.md](CLAUDE.md) / [AGENTS.md](AGENTS.md).

## Limits
VASP attribution is graph-proximity evidence, not proof of ownership. The system does not attempt privacy-coin tracing. See [docs/LIMITATIONS.md](docs/LIMITATIONS.md).
