# Submission package draft

## Abstract (draft)

SETU Chain is a prototype blockchain-assisted cryptocurrency investigation workflow for Indian cybercrime teams. It combines multi-hop wallet tracing and exchange attribution with a tamper-evident evidence record. Investigators can anchor SHA-256 evidence hashes, supervisors can approve exchange freeze requests, exchange officers can record responses, and a public verifier can compare a report file with the on-chain hash. Case and freeze workflow events form a traceable timeline.

The design keeps case details and evidence files off-chain. The contracts store hashes, role assignments, workflow states, and event metadata; the evidence service can encrypt files before off-chain storage. The prototype uses synthetic demonstration data and public test networks. Wallet attribution is investigative intelligence that requires independent corroboration. Draft notices, reports, and generated certificates require review and completion by an authorized officer and do not establish legal compliance, admissibility, or a finding of wrongdoing by themselves.

## Submission checklist

- [ ] Replace testnet references with the final deployed site and verified contract addresses.
- [ ] Confirm all required contract and API flows on the deployed build.
- [ ] Record a 3 to 5 minute demo using synthetic data only.
- [ ] Include a visible disclosure that the project is a prototype and attribution requires corroboration.
- [ ] Add the final video URL, deployed URL, abstract, and repository URL to the event form.
- [ ] Confirm the `chain-start` tag and complete `docs/PRIOR_WORK.md` before submission.

## Demo sequence

1. Sign in with a test wallet that has an on-chain SETU role.
2. Open or select a synthetic case and anchor a report or PDF hash.
3. Draft a freeze request and show the supervisor approval step.
4. Show the exchange response and case event timeline where those flows are deployed.
5. Upload the unchanged PDF to the public verifier, then show that a modified copy has a different hash.

Do not show real personal data, credentials, or private keys in the recording.

## Suggested 4-minute narration

- **0:00–0:35:** Introduce SETU as a prototype for tracing funds and preserving evidence hashes. State that attribution is investigative intelligence and requires corroboration.
- **0:35–1:20:** Show the trace result and explain what the graph and VASP proximity score do and do not establish.
- **1:20–2:05:** Sign in with the test wallet and show its role coming from `SetuRoles`. Anchor the synthetic report and point out that only hashes and workflow data are public.
- **2:05–2:55:** Draft the synthetic freeze request. Show supervisor approval and the exchange response if those screens are available in the deployed build.
- **2:55–3:35:** Open the case timeline and point to the event transactions.
- **3:35–4:00:** Verify the original PDF, then a one-byte-modified copy. Close by restating prototype limits and the testnet network.
