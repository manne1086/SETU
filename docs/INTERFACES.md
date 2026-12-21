# Interfaces (v0, agreed Mon 21 Dec)

The contract between teammates. Build against this; change it only in a PR that updates this file and is approved by your partner. IDs are `uint256`, hashes `bytes32`, CIDs `string`.

## Hashing
- JSON report: UTF-8 bytes of canonical JSON (keys sorted, separators `,` and `:`, no NaN) then SHA-256.
- PDF or file: SHA-256 of the raw bytes.
- `caseRef = keccak256(abi.encode(firNumber, salt))`. The salt stays in the backend database.

## SetuRoles (sohan)
Based on OpenZeppelin `AccessControl`. Roles: `INVESTIGATOR_ROLE`, `SUPERVISOR_ROLE`, `VASP_OFFICER_ROLE`, `VERIFIER_ROLE`.
```
grantOfficer(address who, bytes32 role, bytes32 scope)   // scope: stationId or vaspId; admin only
revokeOfficer(address who, bytes32 role)
scopeOf(address who) view returns (bytes32)
hasRole(bytes32 role, address who) view returns (bool)   // inherited
event OfficerGranted(address indexed who, bytes32 indexed role, bytes32 scope)
event OfficerRevoked(address indexed who, bytes32 indexed role)
```

Behaviour: an address has one scope, so a second role must use the same scope. `grantRole` reverts for the four officer roles (use `grantOfficer`). Revoking or renouncing a role always emits `OfficerRevoked`.

## SIWE role format (backend API)
- `/auth/siwe/verify` returns `role` as one of the role-name strings `INVESTIGATOR_ROLE`, `SUPERVISOR_ROLE`, `VASP_OFFICER_ROLE`, or `VERIFIER_ROLE`. It does not return a hex hash in this field.
- The backend maps the returned role name to the on-chain `bytes32` role identifier before calling `SetuRoles.hasRole(bytes32,address)`. The contract identifier is `keccak256(UTF-8 role name)`, matching OpenZeppelin `AccessControl` role constants.
- `scope` remains the `bytes32` scope rendered as a `0x`-prefixed 64-hex-character string. An unset scope is `0x` followed by 64 zeroes.
- The JWT and frontend session use the role-name string. Contract calls use the mapped `bytes32` identifier.

## CaseRegistry (sohan)
```
openCase(bytes32 caseRef, bytes32 metaHash) returns (uint256 caseId)          // INVESTIGATOR
anchorEvidence(uint256 caseId, bytes32 sha256Hash, string cid, uint8 kind)    // case custodian
   // kind: 0 TRACE_REPORT, 1 DOSSIER_PDF, 2 FREEZE_NOTICE
transferCustody(uint256 caseId, address to)                                   // current custodian
setStatus(uint256 caseId, uint8 status)                                       // 0 OPEN, 1 FROZEN, 2 CLOSED
verify(bytes32 sha256Hash) view returns (bool found, uint256 caseId, address anchoredBy, uint64 anchoredAt, uint8 kind)
event CaseOpened(uint256 indexed caseId, bytes32 caseRef, address indexed officer)
event EvidenceAnchored(uint256 indexed caseId, bytes32 indexed sha256Hash, string cid, uint8 kind, address indexed officer)
event CustodyTransferred(uint256 indexed caseId, address indexed from, address indexed to)
event StatusChanged(uint256 indexed caseId, uint8 status)
```
Anchoring the same hash twice reverts.

Behaviour:
- `caseId` starts at 1. `getCase(caseId)` returns `(caseRef, metaHash, custodian, status)` and reverts for an unknown case.
- `anchorEvidence`, `transferCustody` and `setStatus` are for the custodian only, who must still hold the investigator or supervisor role. Custody can go only to an investigator or supervisor.
- A CLOSED case accepts no evidence, custody transfer or freeze request until it is set back to OPEN.

## FreezeRequestManager (sohan)
States: `DRAFTED -> APPROVED -> ACKNOWLEDGED -> RESPONDED`, and `APPROVED|ACKNOWLEDGED -> ESCALATED` after the deadline.
```
draft(uint256 caseId, bytes32 vaspId, bytes32 walletsHash, uint256 amountInr, bytes32 noticeHash, string cid) returns (uint256 id)  // INVESTIGATOR
approve(uint256 id, uint64 deadline, bytes signature)     // SUPERVISOR; EIP-712 Approval(id, deadline, noticeHash, nonce); anyone may relay
acknowledge(uint256 id)                                   // VASP_OFFICER whose scope == vaspId
respond(uint256 id, uint8 outcome, bytes32 responseHash) // 0 FROZEN, 1 PARTIAL, 2 REJECTED
escalate(uint256 id)                                      // anyone, after deadline
event Drafted(uint256 indexed id, uint256 indexed caseId, bytes32 indexed vaspId, bytes32 noticeHash, string cid)
event Approved(uint256 indexed id, address indexed supervisor, uint64 deadline)
event Acknowledged(uint256 indexed id, address indexed officer)
event Responded(uint256 indexed id, uint8 outcome, bytes32 responseHash)
event Escalated(uint256 indexed id)
```
Behaviour:
- `getRequest(id).state`: 0 NONE, 1 DRAFTED, 2 APPROVED, 3 ACKNOWLEDGED, 4 RESPONDED, 5 ESCALATED. `id` starts at 1.
- EIP-712 domain: name `SetuFreeze`, version `1`, chain id, contract address. Types: `Approval(uint256 id, uint64 deadline, bytes32 noticeHash, uint256 nonce)`; read `nonce` from `nonces(id)`.
- `draft` and `approve` need an open case. `respond` needs ACKNOWLEDGED, so an escalated request can no longer be answered on-chain.
- ABI files are plain ABI arrays. `contracts/deployments/<network>.json` is `{chainId, admin, contracts: {Name: {address, block, args}}}`.

Deployed addresses: `contracts/deployments/sepolia.json` (Sepolia, chain id 11155111). ABIs: `frontend/lib/abi/*.json` (generated).

## Backend API (prefix `/api/v1`)
| Endpoint | Owner | Returns |
| --- | --- | --- |
| `POST /auth/siwe/nonce` | manne | `{nonce}` |
| `POST /auth/siwe/verify` `{message, signature}` | manne | `{token, address, role, scope}` (role read from `SetuRoles`) |
| `POST /chain/report/{trace_id}` | manne | `{sha256, cid, size, kind}`; pins the encrypted canonical report and PDF |
| `GET /chain/verify/{sha256}` | manne | same fields as `CaseRegistry.verify`, read via RPC |
| `GET /chain/case/{caseId}/timeline` | abbu | `[{type, caseId, id?, actor, txHash, block, time, data}]` ordered by block, built from contract events |
