// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BDEPS Evidence Registry
/// @notice Records the SHA-256 fingerprint and IPFS location of digital evidence.
///         Records are append-only: there is no function that edits or deletes one.
contract EvidenceRegistry {
    string public constant VERSION = "0.1.0-p1";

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

    error EmptyHash();
    error EmptyCid();
    error DuplicateHash(uint256 existingId);
    error UnknownEvidence(uint256 id);

    event EvidenceRegistered(
        uint256 indexed id,
        bytes32 indexed fileHash,
        address indexed submitter,
        string caseRef,
        string cid,
        string metadataCid,
        uint64 timestamp
    );

    uint256 private _evidenceCount;
    mapping(uint256 => Evidence) private _evidence;

    /// @notice Evidence ID registered for a file hash; 0 means not registered.
    mapping(bytes32 => uint256) public idByHash;

    /// @notice Registers a new evidence item. IDs start at 1.
    /// @param fileHash SHA-256 digest of the file, computed by the client.
    /// @param cid IPFS CID of the file.
    /// @param metadataCid IPFS CID of the metadata JSON.
    /// @param caseRef Case reference the evidence belongs to.
    function registerEvidence(
        bytes32 fileHash,
        string calldata cid,
        string calldata metadataCid,
        string calldata caseRef
    ) external returns (uint256 id) {
        if (fileHash == bytes32(0)) revert EmptyHash();
        if (bytes(cid).length == 0) revert EmptyCid();
        uint256 existing = idByHash[fileHash];
        if (existing != 0) revert DuplicateHash(existing);

        id = ++_evidenceCount;
        uint64 nowTs = uint64(block.timestamp);
        _evidence[id] = Evidence({
            fileHash: fileHash,
            cid: cid,
            metadataCid: metadataCid,
            caseRef: caseRef,
            submitter: msg.sender,
            custodian: msg.sender,
            registeredAt: nowTs,
            status: Status.Registered
        });
        idByHash[fileHash] = id;

        emit EvidenceRegistered(id, fileHash, msg.sender, caseRef, cid, metadataCid, nowTs);
    }

    /// @notice Returns a stored evidence record.
    function getEvidence(uint256 id) external view returns (Evidence memory) {
        if (id == 0 || id > _evidenceCount) revert UnknownEvidence(id);
        return _evidence[id];
    }

    /// @notice Number of registered evidence items.
    function evidenceCount() external view returns (uint256) {
        return _evidenceCount;
    }
}
