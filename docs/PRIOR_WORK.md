# Prior work and what is new

SETU began as a Smart India Hackathon project (problem 26182). The original repository, `github.com/chityalasrakshin/26182`, has commits from 9 to 30 Sep 2026. It contains the wallet tracing, VASP attribution, risk scoring, case management and reporting engine in `backend/` and `frontend/`.

This repository holds that engine plus the blockchain layer built for Elan & nVision 2027. Its history from 18 Dec 2026 re-commits the engine; the files in `backend/` and `frontend/components/` match the September repository byte for byte as of tag `chain-start`.

## What was built during the hackathon (after tag `chain-start`)
- `contracts/`: `SetuRoles`, `CaseRegistry`, `FreezeRequestManager`, tests, deployment scripts
- Wallet login (SIWE) and on-chain roles replacing the demo passwords
- Evidence anchoring, the public verify page, the freeze-request workflow, the exchange portal and the custody timeline
- Security fixes to the engine (JWT secrets) and legal wording updates (BNSS / BSA)

Compare with `git diff chain-start..main` for exactly what changed.

## Organisers
The hackathon rules require projects to be built during the event. We asked the organisers on Unstop whether reusing a disclosed prior engine is allowed. Their reply: _pending, paste it here_.
