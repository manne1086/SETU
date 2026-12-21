# Architecture

## Layout
```
contracts/        Hardhat project: contracts/, test/, scripts/, deployments/amoy.json
backend/app/      FastAPI engine (existing). New: api/v1/chain.py, workers/chain_indexer.py
frontend/         Next.js 14 (existing). New: app/chain/, components/chain/, lib/abi/ (generated)
docs/             INTERFACES.md, PLAN.md, PRIOR_WORK.md, adr/, engine docs
scripts/          check_deps.py, deps.json, engine data scripts
```

## What is on-chain and what is not
| On-chain (Amoy) | Off-chain |
| --- | --- |
| Roles and scopes, case ids, evidence SHA-256 + CID, custody transfers, freeze request states, deadlines, responses | Trace graph, report JSON and PDF (encrypted, pinned to IPFS), case details, victim and suspect data, case-reference salt |

## Flow
1. Investigator traces a wallet (engine). 2. `POST /chain/report/{trace_id}` builds the canonical report + PDF, encrypts and pins them, returns hash + CID. 3. The investigator's wallet calls `CaseRegistry.anchorEvidence`. 4. They draft a freeze request; the supervisor signs the EIP-712 approval; the exchange officer acknowledges and responds. 5. The indexer reads contract events into SQLite and serves the timeline. 6. A court drops the PDF into the verify page; the browser hashes it and calls `CaseRegistry.verify`.

## Login
SIWE: nonce, wallet signature, backend checks it and reads the role from `SetuRoles`, then issues a JWT. The legacy password login stays only behind a demo flag until removed.
