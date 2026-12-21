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
Deployed addresses: `contracts/deployments/amoy.json`. ABIs: `frontend/lib/abi/*.json` (generated).

## Backend API (prefix `/api/v1`)
| Endpoint | Owner | Returns |
| --- | --- | --- |
| `POST /auth/siwe/nonce` | manne | `{nonce}` |
| `POST /auth/siwe/verify` `{message, signature}` | manne | `{token, address, role, scope}` (role read from `SetuRoles`) |
| `POST /chain/report/{trace_id}` | manne | `{sha256, cid, size, kind}`; pins the encrypted canonical report and PDF |
| `GET /chain/verify/{sha256}` | manne | same fields as `CaseRegistry.verify`, read via RPC |
| `GET /chain/case/{caseId}/timeline` | abbu | `[{type, caseId, id?, actor, txHash, block, time, data}]` ordered by block, built from contract events |
