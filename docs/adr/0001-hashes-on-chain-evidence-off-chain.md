# 0001. Hashes on-chain, evidence off-chain

Status: accepted, 2026-12-21

## Context
Crypto-crime evidence contains victim and suspect data. A public chain is permanent and readable by anyone. Courts still need proof that a report was not altered and who held it.

## Decision
Store only SHA-256 hashes, IPFS CIDs, role addresses and workflow states on-chain. Evidence files are encrypted and pinned off-chain. Case references are `keccak256(firNumber, salt)`. Verification recomputes the hash in the browser and compares it with `CaseRegistry.verify`.

## Consequences
- No personal data is ever public; a leaked chain history reveals no case details.
- A court can verify a PDF without trusting our servers or even our website.
- If the encrypted file is lost, the hash proves tampering but cannot restore content, so the backend keeps its own copy.
