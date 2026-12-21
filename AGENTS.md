# AGENTS.md

SETU Chain: a blockchain dApp for Indian cybercrime units. It puts police evidence, chain of custody and exchange freeze requests on a public chain, so a court can verify them. The SETU engine (FastAPI + Next.js, wallet tracing, VASP attribution) produces the evidence; the contracts make it tamper-evident.

Built for the Elan & nVision 2027 blockchain hackathon (IIT Hyderabad). Round 1 closes 24 Dec 2026, 11:59 PM IST.

Stack: Solidity 0.8 + Hardhat + OpenZeppelin 5 (`contracts/`), FastAPI + SQLite (`backend/`), Next.js 14 + wagmi/viem (`frontend/`), target chain Polygon Amoy.

Commands
- Contracts: `cd contracts && npm ci && npx hardhat test`
- Backend: `cd backend && pip install -r requirements.txt && python -m uvicorn app.main:app --reload`
- Backend tests: `pytest tests/unit -q`
- Frontend: `cd frontend && npm ci && npm run dev` · types: `npx tsc --noEmit`
- Dependencies between teammates: `python scripts/check_deps.py <feature>` (see below)

Rules
- On-chain: hashes, roles, workflow states only. Never names, phone numbers, wallet-to-person links or case details.
- Hash evidence as SHA-256 of canonical JSON (sorted keys, no whitespace) or raw file bytes. Same input must always give the same hash.
- Contract function signatures and API shapes are fixed in `docs/INTERFACES.md`. Change them only in a PR that also updates that file and is approved by your partner.
- Every contract state change emits an event; the UI timeline is built from events.
- Secrets only in `.env` (gitignored). Deploy from a throwaway wallet that holds test tokens only.
- Code before the `chain-start` tag is prior work (see `docs/PRIOR_WORK.md`). Do not rewrite or re-date it.

Teammates and ownership: `docs/PLAN.md` and `scripts/deps.json`. Before starting a feature, run `python scripts/check_deps.py <feature>`. If it says BLOCKED, ask the named owner to push and merge; do not rebuild their part.

More: `CLAUDE.md`, `.claude/rules/`, `memory-bank/`, `ROADMAP.md`.
