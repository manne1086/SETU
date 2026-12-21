# Testing

- Contracts: Hardhat tests in `contracts/test/`. For each function test the happy path, a caller without the role, a wrong state, and a replayed or expired signature. Coverage target 90% on `contracts/contracts/`.
- Hashing: a test must prove the same report always gives the same SHA-256, and that changing one byte changes it (`tests/unit/test_chain_hash.py`).
- Backend: `pytest tests/unit -q` must stay green. The legacy suites in `tests/unit/` are the engine's regression net; do not delete or skip them.
- Frontend: `npx tsc --noEmit` must pass. Chain pages need a manual check on the deployed Amoy contracts before a PR is marked ready.
- Never comment out or delete a failing test to get green. Fix the cause.
- Re-run only the failed tests while fixing; run the whole suite once before the PR.
