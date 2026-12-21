# 0002. Public testnet and non-upgradeable contracts

Status: accepted, 2026-12-21

## Context
Judges must open the contracts on a block explorer. Free faucets for Polygon Amoy are scarce, and an upgradeable proxy lets the deployer change rules after the fact, which weakens a tamper-evidence claim.

## Decision
Deploy to Polygon Amoy; fall back to Sepolia if tokens are unavailable (only the chain config changes). Contracts are not upgradeable. Roles are the only mutable state, granted by an admin address.

## Consequences
- The README can state that the rules cannot change after deployment.
- A bug means redeploying and re-anchoring; acceptable for a demo, and we keep the test suite strict.
