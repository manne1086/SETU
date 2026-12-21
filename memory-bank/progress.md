# Progress

<!-- Newest at top. Work status only; the plan is in ROADMAP.md. -->

## Done
- 2026-12-21: project setup files (CLAUDE.md, AGENTS.md, `.claude/`, `.github/`, `docs/`, `memory-bank/`, ROADMAP.md, dependency check). Engine from the September repo is in place and untouched.

## In progress
- Phase A: contracts and the anchor/verify loop (Gate A: Wed 23 Dec 1 PM)

## Known issues in the engine (to fix, owner abbu unless noted)
- `backend/app/core/security.py` accepts two hardcoded JWT fallback secrets.
- Legal text cites CrPC 91 / IEA 65B; replaced by BNSS 94 / BSA 63 since July 2024.
- `docs/MODEL_CARD.md` reports 100% F1 on a table; README claims >91%. Tone down or explain.
- `docs/LIMITATIONS.md` lists Bitcoin, Tron, Solana as future work but they exist.
