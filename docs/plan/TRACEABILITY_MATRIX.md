# BDEPS — Traceability Matrix

Maps every commitment in the submitted proposal to a phase, a code location and a way of proving it.
Status values: ☐ not started · ◐ in progress · ☑ done.
Phase IDs refer to `DEVELOPMENT_PLAN.md`.

---

## A. Objectives (proposal §1.3)

| ID  | Objective (short)                                                                                                           | Component(s) | Built in                  | Proven by                                                    | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------- | ------------------------------------------------------------ | ------ |
| O1  | MetaMask wallet login + three roles (Administrator, Submitter, Verifier); restricted functions reject unauthorized accounts | C1           | P2, P3                    | Contract role tests (P2.6) · UI guard test · demo scenario 4 | ☐      |
| O2  | Evidence submission up to 50 MB with metadata; SHA-256 computed before upload                                               | C2, C3       | P1, P3                    | Hash vectors test · 50 MB upload test · size-guard test      | ☐      |
| O3  | File + metadata on IPFS; CID + hash recorded on-chain                                                                       | C4, C5       | P1, P3                    | Integration script: submit → read back from chain and IPFS   | ☐      |
| O4  | Contract events for registration, custody transfer, access, verification, archival, each with actor + timestamp             | C5, C6, C7   | P1, P2, P4                | Event assertions in contract tests · timeline screen         | ☐      |
| O5  | Duplicate hash registration rejected                                                                                        | C5           | P1, P2                    | Duplicate-revert test · UI error message test                | ☐      |
| O6  | Verification flags 100 % of modified files and confirms 100 % of unmodified files in the evaluation set                     | C7           | P1, P4, P5                | Evaluation script, 80 checks (Plan §6)                       | ☐      |
| O7  | Custody timeline per item + searchable case list                                                                            | C8           | P4                        | Scenario 2 · search/filter checks                            | ☐      |
| O8  | Hardhat unit tests for every contract function, including unauthorized cases, all passing before integration                | C5, C6, C7   | P1 (start), P2 (complete) | `npx hardhat test` green in CI · coverage report             | ☐      |

---

## B. Success criteria (proposal overview table)

| ID  | Criterion                                                                               | Phase proven | Verification                                                |
| --- | --------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------- |
| SC1 | Evidence is stored on IPFS and its hash, CID, submitter and time are recorded on-chain  | P1, P3       | Scenario 1 · integration script                             |
| SC2 | An unmodified file is confirmed; a file changed by even one byte is flagged as tampered | P1, P4, P5   | Scenario 3 · evaluation script                              |
| SC3 | Every submission, access, transfer and verification appears in the custody timeline     | P4           | Scenario 2 · event-to-timeline check                        |
| SC4 | Accounts without the proper role are rejected for every restricted action               | P2, P3       | Role tests · scenario 4                                     |
| SC5 | A duplicate hash cannot be registered again                                             | P1, P2       | Duplicate tests                                             |
| SC6 | Custody entries cannot be edited or deleted via the app or the contract                 | P2, P5       | No mutating function exists (code review checklist) · tests |
| SC7 | All contract tests pass and the full workflow runs end-to-end on the private network    | P5           | CI + clean-room run of all four scenarios                   |

---

## C. Components (proposal §1.4) → code location

| ID  | Component                                          | Phase(s) | Location                                                                            |
| --- | -------------------------------------------------- | -------- | ----------------------------------------------------------------------------------- |
| C1  | Identity and role management                       | P2, P3   | `contracts/contracts/` (AccessControl) · `web/src/context/`, `web/src/pages/Admin*` |
| C2  | Case and evidence submission                       | P3       | `web/src/pages/Submit*`, `web/src/components/`                                      |
| C3  | Hashing service                                    | P1       | `web/src/services/hash.js`                                                          |
| C4  | IPFS storage service                               | P1       | `web/src/services/ipfs.js` · `infra/ipfs/`                                          |
| C5  | Evidence registry contract                         | P1, P2   | `contracts/contracts/EvidenceRegistry.sol`                                          |
| C6  | Custody management (transfer, access log, archive) | P2, P4   | contract + `web/src/pages/Custody*`                                                 |
| C7  | Integrity verification                             | P1, P4   | contract `recordVerification` + `web/src/pages/Verify*`                             |
| C8  | Audit trail, search and dashboards                 | P3, P4   | `web/src/pages/Timeline*`, `Cases*`, `Dashboard*` · `web/src/hooks/useEvents.js`    |

---

## D. Proposal Gantt (A1–A16) → plan

| Activity                                | Proposal timing | Plan phase               | Alignment                                                                       |
| --------------------------------------- | --------------- | ------------------------ | ------------------------------------------------------------------------------- |
| A1 Requirements and proposal            | Nov             | done                     | Complete (submitted and evaluated)                                              |
| A2 Feasibility and technology study     | Nov             | P0                       | Locked in ADR-0001                                                              |
| A3 SRS and UML design                   | Nov–Dec         | Doc window (§11 of plan) | **Deferred by supervisor** (D-1); architecture notes kept current               |
| A4 Prototype (registration + IPFS)      | Nov–Dec         | P1                       | On time (M2)                                                                    |
| A5 Smart contracts + RBAC               | Dec–Jan         | P2                       | **Earlier** (finishes 31-12)                                                    |
| A6 Hashing and IPFS module              | Dec–Jan         | P1 (basic) → P3 (full)   | Earlier                                                                         |
| A7 React interface and dashboards       | Dec–Feb         | P2 (static) → P3 → P4    | On schedule                                                                     |
| A8 MetaMask and ethers integration      | Jan             | P3                       | On schedule                                                                     |
| A9 Custody transfer and access logging  | Jan–Feb         | P2 (contract) → P4 (UI)  | On schedule                                                                     |
| A10 Integrity verification              | Feb             | P1 (basic) → P4 (full)   | Earlier (basic version in prototype)                                            |
| A11 Audit trail, case search, dashboard | Feb             | P4                       | On schedule                                                                     |
| A12 Contract unit testing               | Jan–Feb         | P1–P2 (continuous)       | **Earlier** (tests written with each function)                                  |
| A13 Integration and system testing      | Feb             | P3 (script-driven) → P5  | Continuous, final pass in P5                                                    |
| A14 Bug fixing and security review      | Feb–Mar         | P5, P6                   | On schedule                                                                     |
| A15 Documentation and final submission  | Feb–Mar         | Doc window               | **Deferred by supervisor** (D-1); due for 04-03-2027 unless supervisor moves it |
| A16 Final presentation and evaluation   | Mar–Apr         | P6                       | On schedule                                                                     |

---

## E. Milestones (proposal Gantt) → phase exit gates

| Milestone                       | Date       | Plan gate     | What must be demonstrable                                                                      |
| ------------------------------- | ---------- | ------------- | ---------------------------------------------------------------------------------------------- |
| M1 Proposal approved            | Nov 2026   | done          | —                                                                                              |
| M2 Prototype                    | 03-12-2026 | **P1 exit**   | Hash + CID stored on-chain; match/mismatch verify; duplicate rejected (SRS part deferred, D-1) |
| M3 Core modules integrated      | 31-01-2027 | **P3 exit**   | Contracts + IPFS + React integrated; roles working                                             |
| M4 Tested and documented system | 04-03-2027 | **P5 exit**   | v1.0, tests green, evaluation table; documents per supervisor's schedule                       |
| M5 External evaluation          | 27-04-2027 | P6 checkpoint | Best stable `v1.x` tag demonstrated                                                            |
| M6 Hard binding                 | 13-05-2027 | P6 close-out  | Final report submitted                                                                         |

---

## F. Optional units (proposal) → Phase 6 backlog

| ID   | Optional unit                                                                                                           | Backlog rank      | Status |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | ----------------- | ------ |
| OF1  | AES-256 encryption before IPFS                                                                                          | 1                 | ☐      |
| OF2  | Notifications                                                                                                           | 3                 | ☐      |
| OF3  | PDF custody report                                                                                                      | 2                 | ☐      |
| OF4  | Batch operations                                                                                                        | 6                 | ☐      |
| OF5  | Analytics dashboard                                                                                                     | 7                 | ☐      |
| OF6  | Second IPFS node / pinning                                                                                              | 4                 | ☐      |
| OF7  | Persistent private network (Geth)                                                                                       | 5                 | ☐      |
| OF8  | Performance (page responses < 3 s, confirmation within one block locally)                                               | 8                 | ☐      |
| OF9  | Ease of use and training (responsive for laptops/tablets, short user guide per role)                                    | 8                 | ☐      |
| OF10 | Security and internal auditing controls (input validation, file-size limits, test coverage, privileged-function review) | partly P5, rest 8 | ☐      |

> Numbering OF1–OF10 follows the order of the ten optional units in proposal §1.5.

---

## G. Exclusions (proposal) → scope guard

These are **not built**. If a request touches one of them, it is declined or goes through the Deviation Log.

| ID  | Excluded                                       | Guard                                                      |
| --- | ---------------------------------------------- | ---------------------------------------------------------- |
| X1  | Native mobile apps                             | Web only                                                   |
| X2  | Public mainnet deployment                      | Local private network only                                 |
| X3  | Integration with official police/court systems | None                                                       |
| X4  | Forensic acquisition tools                     | Evidence arrives as files only                             |
| X5  | AI content / deepfake analysis                 | Integrity = hash comparison only                           |
| X6  | Legal certification                            | Wording in UI: "integrity verification", not "legal proof" |
| X7  | Multi-organization consortium network          | One private network                                        |
| X8  | Very large media                               | 50 MB hard limit                                           |

---

## H. Technology stack (proposal) → ADR-0001

| Layer                    | Locked choice                                      |
| ------------------------ | -------------------------------------------------- |
| Frontend                 | React 18, Vite, React Router                       |
| Wallet / chain client    | MetaMask, ethers.js v6                             |
| Hashing                  | SHA-256 via browser Web Crypto API                 |
| Storage                  | IPFS (Kubo node, HTTP API)                         |
| Ledger                   | Hardhat Network (private Ethereum), Solidity 0.8.x |
| Access control           | OpenZeppelin AccessControl                         |
| Testing                  | Hardhat test runner with Mocha + Chai              |
| Runtime / VCS / diagrams | Node.js LTS (20+), Git + GitHub, draw.io           |

Any change to this table requires a new ADR and an entry in the plan's Deviation Log.
