// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @notice Officer roles. Each officer also has a scope: a station id or a VASP id.
contract SetuRoles is AccessControl {
    bytes32 public constant INVESTIGATOR_ROLE = keccak256("INVESTIGATOR_ROLE");
    bytes32 public constant SUPERVISOR_ROLE = keccak256("SUPERVISOR_ROLE");
    bytes32 public constant VASP_OFFICER_ROLE = keccak256("VASP_OFFICER_ROLE");
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");

    mapping(address => bytes32) private _scopes;

    event OfficerGranted(address indexed who, bytes32 indexed role, bytes32 scope);
    event OfficerRevoked(address indexed who, bytes32 indexed role);

    error UnknownRole(bytes32 role);
    error InvalidOfficer();
    error ScopeConflict(address who);
    error UseGrantOfficer();

    constructor(address admin) {
        if (admin == address(0)) revert InvalidOfficer();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @dev An address has one scope, so a second role must use the same scope.
    function grantOfficer(address who, bytes32 role, bytes32 scope) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (!_isOfficerRole(role)) revert UnknownRole(role);
        if (who == address(0) || scope == bytes32(0)) revert InvalidOfficer();
        if (_holdsOtherRole(who, role) && _scopes[who] != scope) revert ScopeConflict(who);
        _scopes[who] = scope;
        _grantRole(role, who);
        emit OfficerGranted(who, role, scope);
    }

    function revokeOfficer(address who, bytes32 role) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (!_isOfficerRole(role)) revert UnknownRole(role);
        _revokeRole(role, who);
    }

    function scopeOf(address who) external view returns (bytes32) {
        return _scopes[who];
    }

    /// @dev Officer roles must go through grantOfficer so that a scope is always set.
    function grantRole(bytes32 role, address account) public override {
        if (_isOfficerRole(role)) revert UseGrantOfficer();
        super.grantRole(role, account);
    }

    /// @dev Covers revokeOfficer, revokeRole and renounceRole, so events and scopes stay correct.
    function _revokeRole(bytes32 role, address account) internal override returns (bool revoked) {
        revoked = super._revokeRole(role, account);
        if (revoked && _isOfficerRole(role)) {
            if (!_holdsOtherRole(account, role)) delete _scopes[account];
            emit OfficerRevoked(account, role);
        }
    }

    function _isOfficerRole(bytes32 role) private pure returns (bool) {
        return role == INVESTIGATOR_ROLE || role == SUPERVISOR_ROLE || role == VASP_OFFICER_ROLE
            || role == VERIFIER_ROLE;
    }

    function _holdsOtherRole(address who, bytes32 role) private view returns (bool) {
        return (role != INVESTIGATOR_ROLE && hasRole(INVESTIGATOR_ROLE, who))
            || (role != SUPERVISOR_ROLE && hasRole(SUPERVISOR_ROLE, who))
            || (role != VASP_OFFICER_ROLE && hasRole(VASP_OFFICER_ROLE, who))
            || (role != VERIFIER_ROLE && hasRole(VERIFIER_ROLE, who));
    }
}
