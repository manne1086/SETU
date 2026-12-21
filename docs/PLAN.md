# Build plan

Goal: a working, deployed dApp by Thu 24 Dec 2026, 11:59 PM IST (Round 1). Submit by 9 PM. Feature freeze Thu 6 PM. Grand Finale 9 Jan 2027.

Demo loop: NCRP complaint -> trace -> anchor evidence -> freeze request -> supervisor signs -> exchange responds -> court verifies the PDF.

## Owners and phases
| Feature | Owner | Phase | Done when |
| --- | --- | --- | --- |
| F1 Contracts: roles, cases, freeze requests | sohan | A | Hardhat tests pass, coverage >= 90% |
| F2 Deploy and verify on Amoy | sohan | A | Addresses in `contracts/deployments/amoy.json`, source verified |
| F3 Backend `chain` router | manne | A | Same report gives the same hash; unit test |
| F4 SIWE backend, role from chain | manne | A | Nonce and verify endpoints return a token and on-chain role |
| F4-UI Wallet connect, SIWE login, role badge | charan | A | Officer logs in with MetaMask |
| F5 Anchor evidence button | charan | A | One click: pin, MetaMask tx, explorer link |
| F6 Public verify page | manne | A | Drop a PDF: green anchored / red tampered |
| F13 CI and Slither | sohan | A | Green CI |
| F7 Freeze request UI + supervisor EIP-712 | charan | B | Supervisor approves in MetaMask |
| F8 Exchange (VASP officer) portal | charan | B | Exchange sees only its requests; responds |
| F9 Custody timeline UI | charan | B | Events shown with tx links |
| F9b Event indexer + timeline API | abbu | B | `GET /chain/case/{id}/timeline` works |
| F10 Security and legal fixes | abbu | B | No JWT fallback secrets; BNSS 94 / BSA 63 wording |
| F11 Demo seed script | abbu | B | Fresh deploy to demo state in under 2 minutes |
| F12 README, abstract, video, submission | abbu | B | Submitted by Thu 9 PM |

## Timeline (IST)
- Mon 21 Dec night: sohan: Hardhat scaffold, `SetuRoles`. charan: wagmi, Amoy config, deploy skeleton. Both: this INTERFACES.md, test tokens, message the organisers.
- Tue 22 Dec: sohan: `CaseRegistry`, `FreezeRequestManager`, deploy and verify, export ABIs. manne: chain router, SIWE backend, verify page. charan: wallet connect, SIWE login, anchor button.
- Wed 23 Dec: sohan: CI, Slither, gas table. manne: switch to Amoy, end-to-end test. **Gate A, 1 PM:** log in, anchor a report, verify page shows green on the deployed site. 1:30 PM: 30-minute handover call, then abbu starts and charan moves on to F7.
- Wed 2 PM to Thu 6 PM: Phase B features. Thu 4 to 7 PM: record the video. Thu 9 PM: submit.

## Fallbacks
- No Amoy tokens: use Sepolia or Base Sepolia; only the chain config changes.
- EIP-712 approval slips: supervisor sends `approve()` as a normal transaction.
- IPFS trouble: keep the encrypted file on the backend; only the hash goes on-chain.
- Gate A missed: Phase B skips F15/F16 and charan helps finish F5/F6 first.

Full reasoning and the complete feature list (F1 to F20, with Finale items) are in the team's build plan doc.
