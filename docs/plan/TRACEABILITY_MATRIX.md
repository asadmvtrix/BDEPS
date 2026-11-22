# BDEPS — Traceability Matrix

Maps every commitment in the submitted proposal to a phase, a code location and a way of proving it.
Status values: ☐ not started · ◐ in progress · ☑ done. Last updated 22-11-2026 (v1.0).
Phase IDs refer to `DEVELOPMENT_PLAN.md`.

---

## A. Objectives (proposal §1.3)

| ID  | Objective (short)                                                                                                           | Component(s) | Built in   | Proven by                                                                                 | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------- | ----------------------------------------------------------------------------------------- | ------ |
| O1  | MetaMask wallet login + three roles (Administrator, Submitter, Verifier); restricted functions reject unauthorized accounts | C1           | P2, P3     | Contract role tests · e2e SC4 checks · route guards; manual MetaMask checklist S4 pending | ◐      |
| O2  | Evidence submission up to 50 MB with metadata; SHA-256 computed before upload                                               | C2, C3       | P1, P3     | SHA-256 test vectors · validation and length-limit tests · 50 MB e2e check                | ☑      |
| O3  | File + metadata on IPFS; CID + hash recorded on-chain                                                                       | C4, C5       | P1, P3     | e2e SC1 checks (record and IPFS read-back) · evaluation: 20/20 IPFS copies intact         | ☑      |
| O4  | Contract events for registration, custody transfer, access, verification, archival, each with actor + timestamp             | C5, C6, C7   | P1, P2, P4 | Event assertions in contract tests · e2e SC3 timeline checks                              | ☑      |
| O5  | Duplicate hash registration rejected                                                                                        | C5           | P1, P2     | Duplicate-revert tests · e2e SC5 · UI pre-check message                                   | ☑      |
| O6  | Verification flags 100 % of modified files and confirms 100 % of unmodified files in the evaluation set                     | C7           | P1, P4, P5 | `docs/evaluation/TAMPER_EVALUATION.md`: 80/80 (20/20 confirmed, 60/60 flagged)            | ☑      |
| O7  | Custody timeline per item + searchable case list                                                                            | C8           | P4         | e2e SC3 · filter and case-grouping unit tests                                             | ☑      |
| O8  | Hardhat unit tests for every contract function, including unauthorized cases, all passing before integration                | C5, C6, C7   | P1, P2     | 50 contract tests, 100 % statement/branch/function/line coverage, CI                      | ☑      |

---

## B. Success criteria (proposal overview table)

| ID  | Criterion                                                                               | Phase proven | Verification                                                                            | Status |
| --- | --------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------- | ------ |
| SC1 | Evidence is stored on IPFS and its hash, CID, submitter and time are recorded on-chain  | P1, P3       | e2e scenario 1 checks                                                                   | ☑      |
| SC2 | An unmodified file is confirmed; a file changed by even one byte is flagged as tampered | P1, P4, P5   | e2e scenario 3 · evaluation 80/80                                                       | ☑      |
| SC3 | Every submission, access, transfer and verification appears in the custody timeline     | P4           | e2e timeline checks (order, actor, timestamp)                                           | ☑      |
| SC4 | Accounts without the proper role are rejected for every restricted action               | P2, P3       | Contract role tests · e2e scenario 4; manual UI checklist pending                       | ◐      |
| SC5 | A duplicate hash cannot be registered again                                             | P1, P2       | Duplicate tests · e2e                                                                   | ☑      |
| SC6 | Custody entries cannot be edited or deleted via the app or the contract                 | P2, P5       | Security review check 4 (no mutating function) · tests                                  | ☑      |
| SC7 | All contract tests pass and the full workflow runs end-to-end on the private network    | P5           | CI · scripted clean-room run (`docs/evaluation/TEST_REPORT.md`); non-author run pending | ◐      |

---

## C. Components (proposal §1.4) → code location

| ID  | Component                                          | Phase(s) | Location                                                                                                                                        |
| --- | -------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Identity and role management                       | P2, P3   | `EvidenceRegistry.sol` (user registry, AccessControl) · `web/src/context/WalletContext.jsx`, `components/RequireRole.jsx`, `pages/Users.jsx`    |
| C2  | Case and evidence submission                       | P3       | `web/src/pages/Submit.jsx` · `services/evidence.js` (`submitEvidence`) · `utils/validation.js`, `utils/metadata.js`                             |
| C3  | Hashing service                                    | P1       | `web/src/services/hash.js`                                                                                                                      |
| C4  | IPFS storage service                               | P1       | `web/src/services/ipfs.js` · `infra/scripts/ipfs.mjs`                                                                                           |
| C5  | Evidence registry contract                         | P1, P2   | `contracts/contracts/EvidenceRegistry.sol`                                                                                                      |
| C6  | Custody management (transfer, access log, archive) | P2, P4   | contract · `web/src/components/EvidenceActions.jsx` · `services/evidence.js`                                                                    |
| C7  | Integrity verification                             | P1, P4   | contract `recordVerification` · `web/src/pages/Verify.jsx` · `components/IntegrityBanner.jsx`                                                   |
| C8  | Audit trail, search and dashboards                 | P3, P4   | `web/src/services/timeline.js`, `components/Timeline.jsx` · `pages/EvidenceList.jsx`, `Cases.jsx`, `Dashboard.jsx` · `hooks/useChainRefresh.js` |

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

| Milestone                       | Date       | Plan gate     | What must be demonstrable                                                                      | State                                                                   |
| ------------------------------- | ---------- | ------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| M1 Proposal approved            | Nov 2026   | done          | —                                                                                              | done                                                                    |
| M2 Prototype                    | 03-12-2026 | **P1 exit**   | Hash + CID stored on-chain; match/mismatch verify; duplicate rejected (SRS part deferred, D-1) | ready (`v0.1-prototype`)                                                |
| M3 Core modules integrated      | 31-01-2027 | **P3 exit**   | Contracts + IPFS + React integrated; roles working                                             | ready (`v0.3-integrated`)                                               |
| M4 Tested and documented system | 04-03-2027 | **P5 exit**   | v1.0, tests green, evaluation table; documents per supervisor's schedule                       | `v1.0` tagged; manual MetaMask checklist and non-author install pending |
| M5 External evaluation          | 27-04-2027 | P6 checkpoint | Best stable `v1.x` tag demonstrated                                                            | —                                                                       |
| M6 Hard binding                 | 13-05-2027 | P6 close-out  | Final report submitted                                                                         | —                                                                       |

---

## F. Optional units (proposal) → Phase 6 backlog

| ID   | Optional unit                                                                                                           | Backlog rank      | Status                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------- |
| OF1  | AES-256 encryption before IPFS                                                                                          | 1                 | ☐                                                                                           |
| OF2  | Notifications                                                                                                           | 3                 | ☐                                                                                           |
| OF3  | PDF custody report                                                                                                      | 2                 | ☐                                                                                           |
| OF4  | Batch operations                                                                                                        | 6                 | ☐                                                                                           |
| OF5  | Analytics dashboard                                                                                                     | 7                 | ☐                                                                                           |
| OF6  | Second IPFS node / pinning                                                                                              | 4                 | ☐                                                                                           |
| OF7  | Persistent private network (Geth)                                                                                       | 5                 | ☐                                                                                           |
| OF8  | Performance (page responses < 3 s, confirmation within one block locally)                                               | 8                 | ☐ (50 MB timings recorded in the test report)                                               |
| OF9  | Ease of use and training (responsive for laptops/tablets, short user guide per role)                                    | 8                 | ☐ (design pass planned)                                                                     |
| OF10 | Security and internal auditing controls (input validation, file-size limits, test coverage, privileged-function review) | partly P5, rest 8 | ◐ validation, size and length limits, 100 % coverage, privileged-function review done in P5 |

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

## H. Technology stack (proposal §1.9–1.10) → ADR-0001

| Layer                    | Locked choice (proposal)                           | In use (v1.0)                                                                                     |
| ------------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Frontend                 | React 18, Vite, React Router                       | React 18.3.1, Vite 6.4.6, React Router 6.30                                                       |
| Wallet / chain client    | MetaMask, ethers.js v6                             | MetaMask, ethers 6.17                                                                             |
| Hashing                  | SHA-256 via browser Web Crypto API                 | Web Crypto `crypto.subtle.digest("SHA-256")`                                                      |
| Storage                  | IPFS (Kubo node, HTTP API)                         | Kubo 0.43.1 via the HTTP RPC API                                                                  |
| Ledger                   | Hardhat Network (private Ethereum), Solidity 0.8.x | Hardhat 2.29 / Hardhat Network, Solidity 0.8.28                                                   |
| Access control           | OpenZeppelin AccessControl                         | OpenZeppelin Contracts 5.6 `AccessControl`                                                        |
| Testing                  | Hardhat test runner with Mocha + Chai              | Hardhat + Mocha + Chai (contracts); Mocha + Chai (services)                                       |
| Runtime / VCS / diagrams | Node.js LTS (20+), Git + GitHub, draw.io           | Node.js ≥ 20 (CI 22, dev 24), npm, Git; GitHub remote not yet created; diagrams in Mermaid so far |

Support tooling allowed by ADR-0001 without a new ADR: ESLint, Prettier, Solhint, solidity-coverage, GitHub Actions, `@vitejs/plugin-basic-ssl` (HTTPS for LAN mode).

Any change to the locked choices requires a new ADR and an entry in the plan's Deviation Log.
