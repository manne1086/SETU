# Progress

<!-- Newest at top. Work status only; the plan is in ROADMAP.md. -->

## Done
- 2026-12-21: project setup files (CLAUDE.md, AGENTS.md, `.claude/`, `.github/`, `docs/`, `memory-bank/`, ROADMAP.md, dependency check). Engine from the September repo is in place and untouched.

- 2026-12-21: `contracts/` (SetuRoles, CaseRegistry, FreezeRequestManager), tests, deploy and ABI export scripts, ABIs in `frontend/lib/abi/`. CI green on Node 22: 42 tests, 100% line and 95% branch coverage. Not deployed yet.

- 2026-12-21: F4-UI wallet connect, SIWE login and role badge at `/chain`. Tested in a browser with a fake wallet and mock backend (`NEXT_PUBLIC_SIWE_MOCK=true`); not yet tried with MetaMask or the real SIWE endpoints.

- 2026-12-21: contracts deployed to Sepolia (`contracts/deployments/sepolia.json`); Etherscan source verification pending.

## In progress
- Phase A: contracts and the anchor/verify loop (Gate A: Wed 23 Dec 1 PM)

## Known issues in the engine (to fix, owner abbu unless noted)
- `backend/app/core/security.py` accepts two hardcoded JWT fallback secrets.
- Legal text cites CrPC 91 / IEA 65B; replaced by BNSS 94 / BSA 63 since July 2024.
- `docs/MODEL_CARD.md` reports 100% F1 on a table; README claims >91%. Tone down or explain.
- `docs/LIMITATIONS.md` lists Bitcoin, Tron, Solana as future work but they exist.

## Known issues in tooling
- On the shared Windows machine, Smart App Control blocks Hardhat's native EVM: no local `hardhat test` or `hardhat node`. Compile, ABI export and remote deploy work. Tests run in CI.
