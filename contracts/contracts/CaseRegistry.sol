// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SetuRoles} from "./SetuRoles.sol";

/// @notice Cases, evidence hashes and chain of custody. Holds no personal data.
contract CaseRegistry {
    uint8 public constant STATUS_OPEN = 0;
    uint8 public constant STATUS_FROZEN = 1;
    uint8 public constant STATUS_CLOSED = 2;
    uint8 public constant MAX_KIND = 2; // 0 TRACE_REPORT, 1 DOSSIER_PDF, 2 FREEZE_NOTICE

    struct Case {
        bytes32 caseRef;
        bytes32 metaHash;
        address custodian;
        uint8 status;
    }

    struct Evidence {
        uint256 caseId;
        address anchoredBy;
        uint64 anchoredAt;
        uint8 kind;
    }

    SetuRoles public immutable roles;
    uint256 public caseCount;
    mapping(uint256 => Case) private _cases;
    mapping(bytes32 => Evidence) private _evidence;

    event CaseOpened(uint256 indexed caseId, bytes32 caseRef, address indexed officer);
    event EvidenceAnchored(
        uint256 indexed caseId, bytes32 indexed sha256Hash, string cid, uint8 kind, address indexed officer
    );
    event CustodyTransferred(uint256 indexed caseId, address indexed from, address indexed to);
    event StatusChanged(uint256 indexed caseId, uint8 status);

    error NotAuthorised();
    error UnknownCase(uint256 caseId);
    error CaseClosed(uint256 caseId);
    error EmptyHash();
    error InvalidKind(uint8 kind);
    error InvalidStatus(uint8 status);
    error InvalidCustodian(address to);
    error AlreadyAnchored(bytes32 sha256Hash);

    constructor(SetuRoles roles_) {
        roles = roles_;
    }

    /// @dev The caller must be the case custodian and still hold an investigator or supervisor role.
    modifier onlyCustodian(uint256 caseId) {
        address custodian = _get(caseId).custodian;
        if (msg.sender != custodian || !_canHoldCustody(msg.sender)) revert NotAuthorised();
        _;
    }

    function openCase(bytes32 caseRef, bytes32 metaHash) external returns (uint256 caseId) {
        if (!roles.hasRole(roles.INVESTIGATOR_ROLE(), msg.sender)) revert NotAuthorised();
        if (caseRef == bytes32(0)) revert EmptyHash();
        caseId = ++caseCount;
        _cases[caseId] = Case(caseRef, metaHash, msg.sender, STATUS_OPEN);
        emit CaseOpened(caseId, caseRef, msg.sender);
    }

    function anchorEvidence(uint256 caseId, bytes32 sha256Hash, string calldata cid, uint8 kind)
        external
        onlyCustodian(caseId)
    {
        if (_cases[caseId].status == STATUS_CLOSED) revert CaseClosed(caseId);
        if (sha256Hash == bytes32(0)) revert EmptyHash();
        if (kind > MAX_KIND) revert InvalidKind(kind);
        if (_evidence[sha256Hash].anchoredAt != 0) revert AlreadyAnchored(sha256Hash);
        _evidence[sha256Hash] = Evidence(caseId, msg.sender, uint64(block.timestamp), kind);
        emit EvidenceAnchored(caseId, sha256Hash, cid, kind, msg.sender);
    }

    function transferCustody(uint256 caseId, address to) external onlyCustodian(caseId) {
        if (_cases[caseId].status == STATUS_CLOSED) revert CaseClosed(caseId);
        if (to == msg.sender || !_canHoldCustody(to)) revert InvalidCustodian(to);
        _cases[caseId].custodian = to;
        emit CustodyTransferred(caseId, msg.sender, to);
    }

    /// @dev A closed case can be reopened by setting it back to OPEN.
    function setStatus(uint256 caseId, uint8 status) external onlyCustodian(caseId) {
        if (status > STATUS_CLOSED || status == _cases[caseId].status) revert InvalidStatus(status);
        _cases[caseId].status = status;
        emit StatusChanged(caseId, status);
    }

    function verify(bytes32 sha256Hash)
        external
        view
        returns (bool found, uint256 caseId, address anchoredBy, uint64 anchoredAt, uint8 kind)
    {
        Evidence storage e = _evidence[sha256Hash];
        return (e.anchoredAt != 0, e.caseId, e.anchoredBy, e.anchoredAt, e.kind);
    }

    /// @notice Reverts for a case that does not exist.
    function getCase(uint256 caseId) external view returns (Case memory) {
        return _get(caseId);
    }

    function _get(uint256 caseId) private view returns (Case storage c) {
        c = _cases[caseId];
        if (c.custodian == address(0)) revert UnknownCase(caseId);
    }

    function _canHoldCustody(address who) private view returns (bool) {
        return roles.hasRole(roles.INVESTIGATOR_ROLE(), who) || roles.hasRole(roles.SUPERVISOR_ROLE(), who);
    }
}
