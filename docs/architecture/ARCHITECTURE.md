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

## 4. Contract interface (ABI v1, frozen at end of P2 on 22-11-2026)

Source: `contracts/contracts/EvidenceRegistry.sol` (version `1.0.0-p2`). Changes after this point need an ADR.

```solidity
enum Status { Registered, UnderAnalysis, Verified, Flagged, Archived }
struct Evidence { bytes32 fileHash; string cid; string metadataCid; string caseRef;
                  address submitter; address custodian; uint64 registeredAt; Status status; }
struct User { string displayName; bytes32 role; bool active; uint64 registeredAt; }

// Roles: DEFAULT_ADMIN_ROLE (0x00, Administrator), SUBMITTER_ROLE, VERIFIER_ROLE. One role per user.
constructor(string adminName)                                                    // deployer = first Administrator

registerUser(address account, string displayName, bytes32 role)                  // Administrator; also re-activates
changeUserRole(address account, bytes32 newRole)                                 // Administrator
deactivateUser(address account)                                                  // Administrator (lost wallet etc.)
grantRole / revokeRole / renounceRole                                            // always revert UseUserRegistry

registerEvidence(bytes32 fileHash, string cid, string metadataCid, string caseRef) -> id   // Submitter
transferCustody(uint256 id, address to, string remark)                           // custodian, or Administrator override
logAccess(uint256 id, string remark)                                             // any active user
beginAnalysis(uint256 id)                                                        // Verifier who holds custody; Registered only
recordVerification(uint256 id, bytes32 presentedHash) -> bool matched            // any Verifier; compares on-chain
archiveEvidence(uint256 id, string remark)                                       // custodian or Administrator; Verified/Flagged only

getEvidence(id) · evidenceCount() · idByHash(hash) · getUser(account) · roleOf(account) · userAddresses() · activeAdministrators()
```

Rules enforced on-chain:

- There are **no** update or delete functions (SC6). The fingerprint, CIDs, case and submitter never change.
- Duplicate hashes are rejected (SC5). Every restricted call checks the caller's role (SC4).
- `recordVerification` sets status to the latest result (Verified or Flagged); all earlier results stay in the event log. On archived evidence the result is recorded but the status stays Archived.
- The last active Administrator cannot be removed or demoted.

Custom errors: `EmptyHash`, `EmptyCid`, `EmptyName`, `DuplicateHash(id)`, `UnknownEvidence(id)`, `InvalidRole(role)`, `UserAlreadyActive`, `UserNotActive`, `LastAdministrator`, `UseUserRegistry`, `NotCustodian(id, caller)`, `InvalidRecipient`, `InvalidStatus(id, status)`, plus OpenZeppelin `AccessControlUnauthorizedAccount(account, role)`.

### Events (timeline source)

`UserRegistered`, `UserRoleChanged`, `UserDeactivated`, `EvidenceRegistered`, `CustodyTransferred`, `EvidenceAccessed`, `StatusChanged`, `VerificationRecorded`, `EvidenceArchived`.
Each carries the evidence ID (where applicable), the acting address and a `timestamp`. The custody timeline in the UI is built from these events.

## 4a. IPFS metadata JSON (schema 1)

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

| Concern                                      | Location         |
| -------------------------------------------- | ---------------- |
| Contracts, tests, deployment                 | `contracts/`     |
| Frontend pages / components / services       | `web/src/`       |
| Generated ABI + address (from deploy script) | `web/src/abi/`   |
| IPFS node config and scripts                 | `infra/ipfs/`    |
| Start/reset/seed scripts                     | `infra/scripts/` |
| Synthetic evidence samples (evaluation set)  | `data/samples/`  |
| Scenario checklists / e2e                    | `tests/e2e/`     |

## 6. Local environment

| Service         | Address                                   |
| --------------- | ----------------------------------------- |
| Hardhat node    | `http://127.0.0.1:8545`, chain ID `31337` |
| IPFS API (Kubo) | `http://127.0.0.1:5001`                   |
| IPFS gateway    | `http://127.0.0.1:8080`                   |
| Web app (Vite)  | `http://localhost:5173`                   |
