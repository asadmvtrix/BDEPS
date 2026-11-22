// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BDEPS Evidence Registry
/// @notice P0 skeleton: deployable and readable from the web app.
contract EvidenceRegistry {
    string public constant VERSION = "0.0.1-p0";

    uint256 private _evidenceCount;

    /// @notice Number of registered evidence items.
    function evidenceCount() external view returns (uint256) {
        return _evidenceCount;
    }
}
