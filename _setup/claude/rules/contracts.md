# Solidity rules

- Solidity 0.8.x, OpenZeppelin 5 (`AccessControl`, `EIP712`, `ECDSA`). No upgradeable proxies: the deployed rules must not be changeable.
- Every state change emits an event with indexed `caseId`/`id` and the acting address. The timeline UI and indexer read only events.
- Workflow is a strict state machine (`DRAFTED, APPROVED, ACKNOWLEDGED, RESPONDED, ESCALATED`). Each transition has a test for the allowed path and for every disallowed caller or state.
- Store hashes (`bytes32`) and IPFS CIDs only. No arrays that grow without bound; no loops over user-supplied data.
- Roles come from `SetuRoles`. A VASP officer may touch only requests addressed to their `vaspId`.
- Signatures (EIP-712) include the contract address, chain id and a per-request nonce so they cannot be replayed.
- Public signatures follow `docs/INTERFACES.md`. Changing one means updating that file and telling the consumer (manne or charan) in the PR.
- After any contract change, run `npm run export-abi` and commit the generated ABIs in the same PR.
