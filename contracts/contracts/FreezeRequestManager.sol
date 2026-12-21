// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SetuRoles} from "./SetuRoles.sol";
import {CaseRegistry} from "./CaseRegistry.sol";

/// @notice Freeze requests from police to exchanges, with supervisor approval and a deadline.
contract FreezeRequestManager is EIP712 {
    enum State {
        NONE,
        DRAFTED,
        APPROVED,
        ACKNOWLEDGED,
        RESPONDED,
        ESCALATED
    }

    uint8 public constant MAX_OUTCOME = 2; // 0 FROZEN, 1 PARTIAL, 2 REJECTED
    bytes32 public constant APPROVAL_TYPEHASH =
        keccak256("Approval(uint256 id,uint64 deadline,bytes32 noticeHash,uint256 nonce)");

    struct Request {
        uint256 caseId;
        bytes32 vaspId;
        bytes32 walletsHash;
        uint256 amountInr;
        bytes32 noticeHash;
        uint64 deadline;
        State state;
    }

    SetuRoles public immutable roles;
    CaseRegistry public immutable cases;
    uint256 public requestCount;
    mapping(uint256 => Request) private _requests;
    /// @notice Per-request nonce that the supervisor signs.
    mapping(uint256 => uint256) public nonces;

    event Drafted(
        uint256 indexed id, uint256 indexed caseId, bytes32 indexed vaspId, bytes32 noticeHash, string cid
    );
    event Approved(uint256 indexed id, address indexed supervisor, uint64 deadline);
    event Acknowledged(uint256 indexed id, address indexed officer);
    event Responded(uint256 indexed id, uint8 outcome, bytes32 responseHash);
    event Escalated(uint256 indexed id);

    error NotAuthorised();
    error WrongState(uint256 id, State state);
    error CaseClosed(uint256 caseId);
    error EmptyValue();
    error InvalidDeadline(uint64 deadline);
    error DeadlineNotPassed(uint64 deadline);
    error InvalidOutcome(uint8 outcome);

    constructor(SetuRoles roles_, CaseRegistry cases_) EIP712("SetuFreeze", "1") {
        roles = roles_;
        cases = cases_;
    }

    function draft(
        uint256 caseId,
        bytes32 vaspId,
        bytes32 walletsHash,
        uint256 amountInr,
        bytes32 noticeHash,
        string calldata cid
    ) external returns (uint256 id) {
        if (!roles.hasRole(roles.INVESTIGATOR_ROLE(), msg.sender)) revert NotAuthorised();
        _requireOpenCase(caseId);
        if (vaspId == bytes32(0) || walletsHash == bytes32(0) || noticeHash == bytes32(0)) revert EmptyValue();
        id = ++requestCount;
        _requests[id] = Request(caseId, vaspId, walletsHash, amountInr, noticeHash, 0, State.DRAFTED);
        emit Drafted(id, caseId, vaspId, noticeHash, cid);
    }

    /// @notice Anyone may relay; the authority comes from the supervisor's EIP-712 signature.
    function approve(uint256 id, uint64 deadline, bytes calldata signature) external {
        Request storage r = _requests[id];
        if (r.state != State.DRAFTED) revert WrongState(id, r.state);
        _requireOpenCase(r.caseId);
        if (deadline <= block.timestamp) revert InvalidDeadline(deadline);
        bytes32 digest = _hashTypedDataV4(
            keccak256(abi.encode(APPROVAL_TYPEHASH, id, deadline, r.noticeHash, nonces[id]++))
        );
        address supervisor = ECDSA.recover(digest, signature);
        if (!roles.hasRole(roles.SUPERVISOR_ROLE(), supervisor)) revert NotAuthorised();
        r.deadline = deadline;
        r.state = State.APPROVED;
        emit Approved(id, supervisor, deadline);
    }

    function acknowledge(uint256 id) external {
        Request storage r = _requests[id];
        if (r.state != State.APPROVED) revert WrongState(id, r.state);
        _requireVaspOfficer(r.vaspId);
        r.state = State.ACKNOWLEDGED;
        emit Acknowledged(id, msg.sender);
    }

    function respond(uint256 id, uint8 outcome, bytes32 responseHash) external {
        Request storage r = _requests[id];
        if (r.state != State.ACKNOWLEDGED) revert WrongState(id, r.state);
        _requireVaspOfficer(r.vaspId);
        if (outcome > MAX_OUTCOME) revert InvalidOutcome(outcome);
        if (responseHash == bytes32(0)) revert EmptyValue();
        r.state = State.RESPONDED;
        emit Responded(id, outcome, responseHash);
    }

    function escalate(uint256 id) external {
        Request storage r = _requests[id];
        if (r.state != State.APPROVED && r.state != State.ACKNOWLEDGED) revert WrongState(id, r.state);
        if (block.timestamp <= r.deadline) revert DeadlineNotPassed(r.deadline);
        r.state = State.ESCALATED;
        emit Escalated(id);
    }

    function getRequest(uint256 id) external view returns (Request memory) {
        return _requests[id];
    }

    function _requireOpenCase(uint256 caseId) private view {
        // getCase reverts for an unknown case.
        if (cases.getCase(caseId).status == cases.STATUS_CLOSED()) revert CaseClosed(caseId);
    }

    function _requireVaspOfficer(bytes32 vaspId) private view {
        if (!roles.hasRole(roles.VASP_OFFICER_ROLE(), msg.sender) || roles.scopeOf(msg.sender) != vaspId) {
            revert NotAuthorised();
        }
    }
}
