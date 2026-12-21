# Active context

<!-- Update at the end of every session. First thing to read when resuming. -->

## Current focus
Phase A (sohan, manne), started 21 Dec evening. Step 1: Hardhat scaffold in `contracts/`, `SetuRoles`, wagmi + Amoy config in the frontend, a deployed skeleton. `docs/INTERFACES.md` v0 is the contract between teammates.

## Decisions
- Hashes, roles and states on-chain; evidence encrypted off-chain (ADR 0001).
- Polygon Amoy, fallback Sepolia; contracts not upgradeable (ADR 0002).
- Engine stays at repo root (`backend/`, `frontend/`); new code goes in new files. Tag `chain-start` marks the commit before on-chain work.
- Teammate dependencies are enforced by `scripts/check_deps.py` and `scripts/deps.json`.

## Open questions
- Which repository is the team's `main`: this folder's `origin` or `manne1086/SETU`? Pick one before Phase A pushes.
- Organisers' reply on reusing the disclosed prior engine (paste into `docs/PRIOR_WORK.md`).
- Test tokens for all four wallets on Amoy (the official Polygon faucet is gone).
- Who the fourth account (abbu) is on GitHub.
