# BDEPS — Architecture (working document)

Derived from the submitted proposal. Updated whenever a design decision is made. Status of items marked **(proposed)** is "to be confirmed in the stated phase".

## 1. Three-tier view

```mermaid
flowchart TB
  subgraph T1[Presentation tier - web/]
    UI[React 18 + Vite + Router<br/>role-based screens]
  end
  subgraph T2[Application / integration tier - web/src/services]
    H[Hash service<br/>Web Crypto SHA-256]
    I[IPFS client]
    CS[Contract service<br/>ethers v6]
    G[Role guard]
    EL[Event listener]
  end
  subgraph T3[Data / ledger tier]
    IPFS[(IPFS - Kubo<br/>files + metadata JSON)]
    CH[(Hardhat private Ethereum<br/>EvidenceRegistry.sol)]
  end
  MM[MetaMask wallet]
  UI --> H & I & CS & G & EL
  UI <--> MM
  I --> IPFS
  CS --> CH
  EL --> CH
```

The blockchain is the authoritative record. There is no central database.

## 2. Evidence lifecycle

```mermaid
stateDiagram-v2
  [*] --> Registered: registerEvidence (Submitter)
  Registered --> UnderAnalysis: beginAnalysis (custodian, Verifier)
  UnderAnalysis --> Verified: recordVerification (hash matches)
  UnderAnalysis --> Flagged: recordVerification (hash differs)
  Registered --> Verified: recordVerification (hash matches)
  Registered --> Flagged: recordVerification (hash differs)
  Verified --> Archived: archiveEvidence
  Flagged --> Archived: archiveEvidence
  Archived --> [*]
```

Rules: records are never deleted or edited; corrections are new entries. Duplicate hashes are rejected.

## 3. Submission and verification sequence

```mermaid
sequenceDiagram
  actor S as Submitter
  participant W as Web app
  participant IP as IPFS
  participant C as EvidenceRegistry
  S->>W: select file + metadata (<= 50 MB)
  W->>W: SHA-256 (Web Crypto)
  W->>IP: add file, add metadata JSON
  IP-->>W: file CID, metadata CID
  W->>C: registerEvidence(hash, cid, metadataCid, caseRef)
  C-->>W: EvidenceRegistered(id, submitter, time)
  Note over C: duplicate hash -> revert
  actor V as Verifier
  V->>W: select evidence + file to check
  W->>W: SHA-256 of presented file
  W->>C: recordVerification(id, presentedHash)
  C-->>W: VerificationRecorded(id, matched)
  W-->>V: Integrity Confirmed / Tampering Detected
```

## 4. Contract interface (proposed, frozen at end of P2)

```solidity
enum Status { Registered, UnderAnalysis, Verified, Flagged, Archived }

struct Evidence {
    bytes32 fileHash;      // SHA-256
    string  cid;           // file CID on IPFS
    string  metadataCid;   // metadata JSON CID (clarification C-1)
    string  caseRef;
    address submitter;
    address custodian;
    uint64  registeredAt;
    Status  status;
}

// Roles (OpenZeppelin AccessControl): DEFAULT_ADMIN_ROLE (Administrator), SUBMITTER_ROLE, VERIFIER_ROLE

function registerUser(address account, string calldata displayName, bytes32 role) external;       // Admin
function registerEvidence(bytes32 fileHash, string calldata cid, string calldata metadataCid,
                          string calldata caseRef) external returns (uint256 id);                   // Submitter
function transferCustody(uint256 id, address to, string calldata remark) external;                  // current custodian
function logAccess(uint256 id, string calldata remark) external;                                    // any role
function beginAnalysis(uint256 id) external;                                                        // custodian (Verifier)
function recordVerification(uint256 id, bytes32 presentedHash) external;                            // Verifier
function archiveEvidence(uint256 id) external;                                                      // Admin or custodian

function getEvidence(uint256 id) external view returns (Evidence memory);
function idByHash(bytes32 fileHash) external view returns (uint256);   // 0 = not registered
function evidenceCount() external view returns (uint256);
```

There are deliberately **no** update or delete functions (SC6).

### Events (timeline source)

`UserRegistered`, `EvidenceRegistered`, `CustodyTransferred`, `EvidenceAccessed`, `StatusChanged`, `VerificationRecorded`, `EvidenceArchived`.
Each carries the evidence ID, the acting address and the block timestamp. The custody timeline in the UI is built from these events.

## 4a. IPFS metadata JSON (proposed)

```json
{
  "schema": 1,
  "caseRef": "CASE-2027-001",
  "title": "...",
  "description": "...",
  "evidenceType": "image|document|video|audio|other",
  "collection": { "collectedBy": "...", "collectedAt": "ISO-8601", "location": "..." },
  "file": { "name": "...", "mime": "...", "size": 0, "sha256": "hex", "cid": "..." }
}
```

## 5. Module map (repo location)

| Concern | Location |
|---|---|
| Contracts, tests, deployment | `contracts/` |
| Frontend pages / components / services | `web/src/` |
| Generated ABI + address (from deploy script) | `web/src/abi/` |
| IPFS node config and scripts | `infra/ipfs/` |
| Start/reset/seed scripts | `infra/scripts/` |
| Synthetic evidence samples (evaluation set) | `data/samples/` |
| Scenario checklists / e2e | `tests/e2e/` |

## 6. Local environment

| Service | Address |
|---|---|
| Hardhat node | `http://127.0.0.1:8545`, chain ID `31337` |
| IPFS API (Kubo) | `http://127.0.0.1:5001` |
| IPFS gateway | `http://127.0.0.1:8080` |
| Web app (Vite) | `http://localhost:5173` |
