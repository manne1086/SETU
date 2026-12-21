# Active context

<!-- Update at the end of every session. First thing to read when resuming. -->

## Current focus
Phase A (sohan, manne), started 21 Dec evening. Step 1: Hardhat scaffold in `contracts/`, `SetuRoles`, wagmi + Amoy config in the frontend, a deployed skeleton. `docs/INTERFACES.md` v0 is the contract between teammates.

## Decisions
- Hashes, roles and states on-chain; evidence encrypted off-chain (ADR 0001).
- Testnet is Ethereum Sepolia (2026-12-21): Amoy faucets rejected an empty wallet, so the ADR 0002 fallback applies. Contracts not upgradeable.
- Engine stays at repo root (`backend/`, `frontend/`); new code goes in new files. Tag `chain-start` marks the commit before on-chain work.
- Teammate dependencies are enforced by `scripts/check_deps.py` and `scripts/deps.json`.

## Open questions
- Which repository is the team's `main`: this folder's `origin` or `manne1086/SETU`? Pick one before Phase A pushes.
- Organisers' reply on reusing the disclosed prior engine (paste into `docs/PRIOR_WORK.md`).
- Sepolia ETH for the other three wallets (Google Cloud faucet worked for sohan).
- Who the fourth account (abbu) is on GitHub.
