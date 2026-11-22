// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title BDEPS Evidence Registry
/// @notice Tamper-evident registry of digital evidence and its chain of custody.
///         Evidence records and custody history are append-only: no function edits
///         or deletes a record; every action is emitted as an event with actor and time.
/// @dev Roles: DEFAULT_ADMIN_ROLE (Administrator), SUBMITTER_ROLE, VERIFIER_ROLE.
///      Each user holds exactly one role, managed only through the user registry functions.
contract EvidenceRegistry is AccessControl {
    string public constant VERSION = "1.0.0-p2";

    bytes32 public constant SUBMITTER_ROLE = keccak256("SUBMITTER_ROLE");
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");

    enum Status {
        Registered,
        UnderAnalysis,
        Verified,
        Flagged,
        Archived
    }

    struct Evidence {
        bytes32 fileHash;
        string cid;
        string metadataCid;
        string caseRef;
        address submitter;
        address custodian;
        uint64 registeredAt;
        Status status;
    }

    struct User {
        string displayName;
        bytes32 role;
        bool active;
        uint64 registeredAt;
    }

    // --- errors ---
    error EmptyHash();
    error EmptyCid();
    error EmptyName();
    error DuplicateHash(uint256 existingId);
    error UnknownEvidence(uint256 id);
    error InvalidRole(bytes32 role);
    error UserAlreadyActive(address account);
    error UserNotActive(address account);
    error LastAdministrator();
    error UseUserRegistry();
    error NotCustodian(uint256 id, address caller);
    error InvalidRecipient(address account);
    error InvalidStatus(uint256 id, Status current);

    // --- events ---
    event UserRegistered(
        address indexed account,
        string displayName,
        bytes32 indexed role,
        address indexed by,
        uint64 timestamp
    );
    event UserRoleChanged(
        address indexed account,
        bytes32 oldRole,
        bytes32 newRole,
        address indexed by,
        uint64 timestamp
    );
    event UserDeactivated(address indexed account, address indexed by, uint64 timestamp);

    event EvidenceRegistered(
        uint256 indexed id,
        bytes32 indexed fileHash,
        address indexed submitter,
        string caseRef,
        string cid,
        string metadataCid,
        uint64 timestamp
    );
    event CustodyTransferred(
        uint256 indexed id,
        address indexed from,
        address indexed to,
        address by,
        string remark,
        uint64 timestamp
    );
    event EvidenceAccessed(
        uint256 indexed id,
        address indexed actor,
        string remark,
        uint64 timestamp
    );
    event StatusChanged(
        uint256 indexed id,
        Status from,
        Status to,
        address indexed actor,
        uint64 timestamp
    );
    event VerificationRecorded(
        uint256 indexed id,
        address indexed verifier,
        bytes32 presentedHash,
        bool matched,
        uint64 timestamp
    );
    event EvidenceArchived(
        uint256 indexed id,
        address indexed actor,
        string remark,
        uint64 timestamp
    );

    // --- storage ---
    uint256 private _evidenceCount;
    mapping(uint256 => Evidence) private _evidence;

    /// @notice Evidence ID registered for a file hash; 0 means not registered.
    mapping(bytes32 => uint256) public idByHash;

    mapping(address => User) private _users;
    address[] private _userList;
    uint256 private _activeAdmins;

    constructor(string memory adminName) {
        _addUser(msg.sender, adminName, DEFAULT_ADMIN_ROLE, msg.sender);
    }

    // =========================================================================
    // User registry (Administrator)
    // =========================================================================

    /// @notice Registers (or re-activates) a user with a display name and exactly one role.
    function registerUser(
        address account,
        string calldata displayName,
        bytes32 role
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _addUser(account, displayName, role, msg.sender);
    }

    /// @notice Replaces an active user's role.
    function changeUserRole(
        address account,
        bytes32 newRole
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _requireValidRole(newRole);
        User storage u = _users[account];
        if (!u.active) revert UserNotActive(account);
        bytes32 oldRole = u.role;
        if (oldRole == newRole) return;
        if (oldRole == DEFAULT_ADMIN_ROLE && _activeAdmins == 1) revert LastAdministrator();

        _revokeRole(oldRole, account);
        _grantRole(newRole, account);
        if (oldRole == DEFAULT_ADMIN_ROLE) --_activeAdmins;
        if (newRole == DEFAULT_ADMIN_ROLE) ++_activeAdmins;
        u.role = newRole;
        emit UserRoleChanged(account, oldRole, newRole, msg.sender, _now());
    }

    /// @notice Removes a user's role (e.g. lost wallet). Profile and history remain.
    function deactivateUser(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        User storage u = _users[account];
        if (!u.active) revert UserNotActive(account);
        if (u.role == DEFAULT_ADMIN_ROLE) {
            if (_activeAdmins == 1) revert LastAdministrator();
            _activeAdmins--;
        }
        _revokeRole(u.role, account);
        u.active = false;
        emit UserDeactivated(account, msg.sender, _now());
    }

    /// @dev Roles are managed only through the user registry so every user has one role and a profile.
    function grantRole(bytes32, address) public pure override {
        revert UseUserRegistry();
    }

    function revokeRole(bytes32, address) public pure override {
        revert UseUserRegistry();
    }

    function renounceRole(bytes32, address) public pure override {
        revert UseUserRegistry();
    }

    // =========================================================================
    // Evidence lifecycle
    // =========================================================================

    /// @notice Registers a new evidence item (Submitter). IDs start at 1.
    /// @param fileHash SHA-256 digest of the file, computed by the client.
    /// @param cid IPFS CID of the file.
    /// @param metadataCid IPFS CID of the metadata JSON.
    /// @param caseRef Case reference the evidence belongs to.
    function registerEvidence(
        bytes32 fileHash,
        string calldata cid,
        string calldata metadataCid,
        string calldata caseRef
    ) external onlyRole(SUBMITTER_ROLE) returns (uint256 id) {
        if (fileHash == bytes32(0)) revert EmptyHash();
        if (bytes(cid).length == 0) revert EmptyCid();
        uint256 existing = idByHash[fileHash];
        if (existing != 0) revert DuplicateHash(existing);

        id = ++_evidenceCount;
        uint64 ts = _now();
        _evidence[id] = Evidence({
            fileHash: fileHash,
            cid: cid,
            metadataCid: metadataCid,
            caseRef: caseRef,
            submitter: msg.sender,
            custodian: msg.sender,
            registeredAt: ts,
            status: Status.Registered
        });
        idByHash[fileHash] = id;

        emit EvidenceRegistered(id, fileHash, msg.sender, caseRef, cid, metadataCid, ts);
    }

    /// @notice Transfers custody to another active user. Callable by the current custodian
    ///         or by an Administrator (e.g. when the custodian's account was deactivated).
    function transferCustody(uint256 id, address to, string calldata remark) external {
        Evidence storage e = _get(id);
        bool isAdmin = hasRole(DEFAULT_ADMIN_ROLE, msg.sender);
        if (msg.sender != e.custodian || !_users[msg.sender].active) {
            if (!isAdmin) revert NotCustodian(id, msg.sender);
        }
        if (e.status == Status.Archived) revert InvalidStatus(id, e.status);
        if (to == e.custodian || !_users[to].active) revert InvalidRecipient(to);

        address from = e.custodian;
        e.custodian = to;
        emit CustodyTransferred(id, from, to, msg.sender, remark, _now());
    }

    /// @notice Records that an authorized user accessed (opened/downloaded) the evidence.
    function logAccess(uint256 id, string calldata remark) external {
        _get(id);
        if (!_users[msg.sender].active) revert UserNotActive(msg.sender);
        emit EvidenceAccessed(id, msg.sender, remark, _now());
    }

    /// @notice Moves evidence from Registered to Under Analysis (custodian holding the Verifier role).
    function beginAnalysis(uint256 id) external onlyRole(VERIFIER_ROLE) {
        Evidence storage e = _get(id);
        if (msg.sender != e.custodian) revert NotCustodian(id, msg.sender);
        if (e.status != Status.Registered) revert InvalidStatus(id, e.status);
        _setStatus(id, e, Status.UnderAnalysis);
    }

    /// @notice Records a verification result on-chain (Verifier). The contract itself compares the
    ///         presented hash with the registered one, so the result cannot be misreported.
    ///         Status becomes Verified or Flagged; archived evidence keeps its status.
    function recordVerification(
        uint256 id,
        bytes32 presentedHash
    ) external onlyRole(VERIFIER_ROLE) returns (bool matched) {
        Evidence storage e = _get(id);
        if (presentedHash == bytes32(0)) revert EmptyHash();
        matched = presentedHash == e.fileHash;
        emit VerificationRecorded(id, msg.sender, presentedHash, matched, _now());
        if (e.status != Status.Archived) {
            Status next = matched ? Status.Verified : Status.Flagged;
            if (e.status != next) _setStatus(id, e, next);
        }
    }

    /// @notice Archives evidence after verification (Administrator or current custodian).
    function archiveEvidence(uint256 id, string calldata remark) external {
        Evidence storage e = _get(id);
        if (!hasRole(DEFAULT_ADMIN_ROLE, msg.sender)) {
            if (msg.sender != e.custodian || !_users[msg.sender].active)
                revert NotCustodian(id, msg.sender);
        }
        if (e.status != Status.Verified && e.status != Status.Flagged)
            revert InvalidStatus(id, e.status);
        _setStatus(id, e, Status.Archived);
        emit EvidenceArchived(id, msg.sender, remark, _now());
    }

    // =========================================================================
    // Views
    // =========================================================================

    function getEvidence(uint256 id) external view returns (Evidence memory) {
        return _get(id);
    }

    function evidenceCount() external view returns (uint256) {
        return _evidenceCount;
    }

    function getUser(address account) external view returns (User memory) {
        return _users[account];
    }

    /// @notice Role of an active user, or bytes32(0) when the account has no active role.
    function roleOf(address account) external view returns (bytes32) {
        User storage u = _users[account];
        return u.active ? u.role : bytes32(0);
    }

    function userAddresses() external view returns (address[] memory) {
        return _userList;
    }

    function activeAdministrators() external view returns (uint256) {
        return _activeAdmins;
    }

    // =========================================================================
    // Internal
    // =========================================================================

    function _addUser(
        address account,
        string memory displayName,
        bytes32 role,
        address by
    ) private {
        _requireValidRole(role);
        if (account == address(0)) revert InvalidRecipient(account);
        if (bytes(displayName).length == 0) revert EmptyName();
        User storage u = _users[account];
        if (u.active) revert UserAlreadyActive(account);
        if (u.registeredAt == 0) _userList.push(account);

        u.displayName = displayName;
        u.role = role;
        u.active = true;
        u.registeredAt = _now();
        _grantRole(role, account);
        if (role == DEFAULT_ADMIN_ROLE) _activeAdmins++;
        emit UserRegistered(account, displayName, role, by, u.registeredAt);
    }

    function _requireValidRole(bytes32 role) private pure {
        if (role != DEFAULT_ADMIN_ROLE && role != SUBMITTER_ROLE && role != VERIFIER_ROLE) {
            revert InvalidRole(role);
        }
    }

    function _get(uint256 id) private view returns (Evidence storage) {
        if (id == 0 || id > _evidenceCount) revert UnknownEvidence(id);
        return _evidence[id];
    }

    function _setStatus(uint256 id, Evidence storage e, Status next) private {
        Status prev = e.status;
        e.status = next;
        emit StatusChanged(id, prev, next, msg.sender, _now());
    }

    function _now() private view returns (uint64) {
        return uint64(block.timestamp);
    }
}
