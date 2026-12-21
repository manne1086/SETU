# Roadmap

Versions are MAJOR.MINOR.PATCH. v1.0.0 is the Round 1 submission (Thu 24 Dec 2026, 9 PM IST). Later items are for the Grand Finale (9 Jan 2027). Feature numbers match `scripts/deps.json`.

## v0.1.0: skeleton, deployed (Mon 21 Dec)
- [ ] Repo setup, `chain-start` tag, CI green
- [ ] Hardhat project, `SetuRoles` with tests (F1)
- [ ] wagmi + Amoy config, connect button; backend and frontend deployed (walking skeleton)

## v0.2.0: contracts on Amoy (Tue 22 Dec)
- [ ] `CaseRegistry`, `FreezeRequestManager` with tests >= 90% (F1)
- [ ] Deployed and source-verified; ABIs exported (F2)

## v0.3.0: anchor and verify, Gate A (Wed 23 Dec, 1 PM)
- [ ] Backend `chain` router, canonical hash, IPFS pin (F3)
- [ ] Wallet login (SIWE), role from chain (F4)
- [ ] Anchor evidence button (F5), public verify page (F6)
- [ ] CI with Slither (F13)

## v0.4.0: freeze workflow (Wed 23 to Thu 24 Dec)
- [ ] Freeze request UI with supervisor EIP-712 approval (F7)
- [ ] Exchange portal: acknowledge and respond (F8)

## v0.5.0: timeline, hardening, demo data (Thu 24 Dec)
- [ ] Event indexer, timeline API and UI (F9, F9b)
- [ ] JWT fallback secrets removed, BNSS/BSA wording, claims toned down (F10)
- [ ] Demo seed script (F11)

## v1.0.0: Round 1 submission (Thu 24 Dec, 9 PM)
- [ ] README with contract addresses, gas table, architecture; PRIOR_WORK.md filled in
- [ ] 3 to 5 minute video, abstract, deployed link, submission form

## v1.1.0: polish if time allows
- [ ] QR code on the PDF dossier linking to the verify page (F15)
- [ ] Overdue banner and auto-escalation (F16)

## v2.0.0: Grand Finale
- [ ] Shared flagged-wallet registry that exchanges query before withdrawals (F17)
- [ ] Gasless relayer so officers need no tokens (F18)
- [ ] Custody transfer between stations in different states (F19)
- [ ] Threat model and limitations page (F20)
