# BDEPS — Development Plan

**Project:** Blockchain-Based Digital Evidence Preservation System (BDEPS)
**Project ID:** CS-UEM-BS-F23M18 · **Supervisor:** Dr. Ghulam Irtaza
**Team:** Muhammad Asadullah (MA, leader) · Muhammad Dilshan (MD) · Abdul Haseeb (AH)
**Baseline document:** `docs/proposal/BDEPS_Final_Project_Proposal_baseline_2026-11-12.pdf`
**Plan version:** 1.0 · 19-11-2026

---

## 1. Ground rules

1. **The submitted proposal is the baseline.** Scope, objectives, architecture and technology stack come from it. Nothing is added to or removed from scope without an entry in the Deviation Log (§10).
2. **Development first, documents later** (supervisor's direction, 19-11-2026). Formal documents (SRS, UML set, final report) are produced in a separate documentation window (§11). In the meantime, documentation lives in the repo as lightweight "docs-as-code" (README, ARCHITECTURE, ADRs) so the formal documents are cheap to produce later.
3. **Always demo-able.** `main` must build, deploy locally and run the current vertical slice at any time.
4. **Vertical slices, not layers.** Each phase delivers something that works end-to-end, even if small. We never build "all contracts, then all UI".
5. **Improvement is a phase, not an afterthought.** After the core is complete (v1.0), the remaining time goes into a ranked improvement backlog (Phase 6).
6. **Every piece of work traces to the proposal.** Issues, PRs and tests carry trace IDs (O1–O8, C1–C8, SC1–SC7, see `TRACEABILITY_MATRIX.md`).

---

## 2. Phase overview

6 build phases (P0–P5) lead to the complete, evaluated v1.0. Phase 6 is open-ended continuous improvement.

| Phase  | Name                         | Dates                | Milestone                                | Goal in one line                                                                       |
| ------ | ---------------------------- | -------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------- |
| **P0** | Foundation                   | 20-11 → 26-11-2026   | —                                        | Everyone can run chain + IPFS + web on their own machine                               |
| **P1** | Prototype vertical slice     | 27-11 → 03-12-2026   | **M2** (03-12-2026)                      | Upload → SHA-256 → IPFS CID → on-chain record → verify match/mismatch                  |
| **P2** | On-chain core                | 04-12 → 31-12-2026   | —                                        | Full smart-contract layer with RBAC, custody, verification, archive, and passing tests |
| **P3** | Application integration      | 01-01 → 31-01-2027   | **M3** (31-01-2027)                      | React app wired to MetaMask, contracts, IPFS; role-based screens                       |
| **P4** | Custody, verification, audit | 01-02 → 21-02-2027   | —                                        | All 8 components complete; timeline, search, dashboards                                |
| **P5** | Hardening and evaluation     | 22-02 → 04-03-2027   | **M4** (04-03-2027)                      | Tested, evaluated, tagged **v1.0**                                                     |
| **P6** | Continuous improvement       | 05-03-2027 → release | **M5** (27-04-2027), **M6** (13-05-2027) | Ranked improvements on top of a stable v1.0                                            |

> Dates in the milestone column are the official FYP calendar dates already used in the proposal. Phase dates are our internal plan. P0–P4 deliberately finish **earlier** than the proposal's Gantt chart, so there is buffer and the supervisor sees progress sooner.

> **Progress, 22-11-2026:** P0–P5 are built and tagged (`v1.0`), far ahead of the dates above. The dates stay as the official plan; milestones are still presented on their calendar dates. Open P5 items that need people: the manual MetaMask checklist and a non-author install (see `docs/evaluation/TEST_REPORT.md`).

```
Nov              Dec              Jan              Feb              Mar        Apr   May
|P0|P1|----P2------|-----P3------|----P4----|P5|------------- P6 -------------------->
     M2(03-12)       M3(31-01)               M4(04-03)         M5(27-04)  M6(13-05)
```

---

## 3. Phase details

Owner key: **MA** contracts / Hardhat / RBAC · **MD** hashing / IPFS / ethers.js wiring · **AH** React screens / UX · **All** shared.

### P0 — Foundation (20-11 → 26-11)

Purpose: remove "it doesn't work on my machine" before any feature work.

| #    | Work package                                                                                                             | Owner |
| ---- | ------------------------------------------------------------------------------------------------------------------------ | ----- |
| P0.1 | Create GitHub repository; push this folder structure; set `main` as protected (PR + 1 review)                            | MA    |
| P0.2 | Root `package.json` with npm workspaces (`contracts`, `web`); Node 20+ pinned (`.nvmrc`)                                 | MA    |
| P0.3 | `contracts/`: Hardhat project, OpenZeppelin installed, a "hello" contract + 1 passing test                               | MA    |
| P0.4 | `web/`: Vite + React 18 + React Router skeleton; connects to MetaMask and reads from the hello contract                  | AH    |
| P0.5 | `infra/ipfs/`: Kubo installed, CORS configured for the web origin, start/stop scripts; add a test file and print its CID | MD    |
| P0.6 | One command to start everything (Hardhat node + deploy + IPFS + web) or a documented 3-command equivalent                | MD    |
| P0.7 | Lint/format: ESLint, Prettier, Solhint; `.env.example`; GitHub Actions: lint + contract tests on every PR                | MA    |
| P0.8 | MetaMask configured for the local network (chain ID 31337, `http://127.0.0.1:8545`); setup guide in `README.md`          | AH    |

**Exit gate P0**

- All three members run the full stack locally from a fresh clone, following only the README.
- CI is green on `main`.
- Hello contract is deployed and read from the React page; a file added to IPFS returns a CID.

---

### P1 — Prototype vertical slice (27-11 → 03-12) · Milestone M2

Purpose: prove the core idea end-to-end, as small as possible. Meets the "prototype stores hash and CID on-chain" part of M2.

| #    | Work package                                                                                                                                                                                  | Owner | Traces to  |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---------- |
| P1.1 | `EvidenceRegistry.sol` v0: `registerEvidence(fileHash, cid)`, `getEvidence`, `EvidenceRegistered` event, duplicate-hash rejection (no roles yet; deployer-only is acceptable)                 | MA    | O3, O4, O5 |
| P1.2 | Contract tests for register / read / duplicate                                                                                                                                                | MA    | O8         |
| P1.3 | `services/hash.js`: SHA-256 in browser (Web Crypto) for a selected file; unit-checked against `sha256sum` / `Get-FileHash`                                                                    | MD    | O2, C3     |
| P1.4 | `services/ipfs.js`: upload file, return CID; fetch by CID                                                                                                                                     | MD    | O3, C4     |
| P1.5 | `services/contract.js`: connect wallet, send `registerEvidence`, read record                                                                                                                  | MD    | O3         |
| P1.6 | Pages: **Submit** (pick file → shows hash → upload → tx → shows CID and tx hash) and **Verify** (pick file + evidence ID → re-hash → compare → "Integrity Confirmed" or "Tampering Detected") | AH    | O6, C7     |
| P1.7 | 3-minute demo script and screen recording (for the supervisor)                                                                                                                                | All   | SC1, SC2   |

**Exit gate P1**

- Submitting the same file twice → second attempt rejected (SC5).
- Verify with the original file → **Integrity Confirmed**; with a one-byte-modified copy → **Tampering Detected** (SC2).
- Tagged `v0.1-prototype`; demo shown to the supervisor.

**Deliberately out of P1:** roles, custody transfer, timeline, search, polish.

---

### P2 — On-chain core (04-12 → 31-12)

Purpose: finish the entire smart-contract layer and prove it with tests, so the UI only has to call a stable ABI.

| #     | Work package                                                                                                                         | Owner                  | Traces to         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- | ----------------- |
| P2.1  | Roles via OpenZeppelin `AccessControl`: `ADMIN`, `SUBMITTER`, `VERIFIER`; admin registers users (wallet + display name)              | MA                     | O1, C1            |
| P2.2  | Evidence record: ID, hash (`bytes32`), file CID, metadata CID, case reference, submitter, current custodian, timestamp, status       | MA                     | O3, C5            |
| P2.3  | Status machine: `Registered → UnderAnalysis → Verified / Flagged → Archived`; invalid transitions revert                             | MA                     | C5, C6            |
| P2.4  | `transferCustody`, `logAccess`, `recordVerification`, `beginAnalysis`, `archiveEvidence`, all emitting events with actor + timestamp | MA                     | O4, C6, C7        |
| P2.5  | No update/delete functions for evidence or custody history (append-only)                                                             | MA                     | SC6               |
| P2.6  | Hardhat tests: every function, every role, every revert path (unauthorized, duplicate, unknown ID, bad transition)                   | MA + MD (cross-review) | O8, SC4, SC5, SC6 |
| P2.7  | Deployment script writes the ABI + contract address into `web/src/abi/` automatically                                                | MD                     | C5                |
| P2.8  | **ABI freeze v1** (documented in `docs/architecture/ARCHITECTURE.md`) so P3 can start without churn                                  | MA                     | —                 |
| P2.9  | In parallel: AH builds static screens (layouts, navigation, role-specific menus) with mock data                                      | AH                     | C8                |
| P2.10 | In parallel: MD builds the metadata JSON schema and 50 MB size guard in the submit flow                                              | MD                     | O2                |

**Exit gate P2**

- All contract tests pass (`npx hardhat test`), including unauthorized-access tests; coverage report generated (plan target: ≥ 90 % of lines).
- No function exists that edits or deletes a record.
- ABI frozen and published in the repo.

---

### P3 — Application integration (01-01 → 31-01) · Milestone M3

Purpose: the real React application, wired to MetaMask, the contracts and IPFS, with role-based access.

| #    | Work package                                                                                                                                     | Owner   | Traces to     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------- | ------------- |
| P3.1 | MetaMask login (ethers v6 `BrowserProvider`), network check, account-change handling                                                             | MD      | O1, C1        |
| P3.2 | Role detection from the chain; route guards and role-based navigation (Admin / Submitter / Verifier)                                             | AH + MD | O1, SC4       |
| P3.3 | Admin screen: register users, assign/revoke roles                                                                                                | AH      | O1, C1        |
| P3.4 | Submit-evidence form: case reference, title, description, type, collection details, file ≤ 50 MB                                                 | AH      | O2, C2        |
| P3.5 | Submission pipeline: hash → upload file → upload metadata JSON → send transaction → confirmation screen                                          | MD      | O2, O3, C2–C5 |
| P3.6 | Evidence list (basic) with status badges; evidence detail page                                                                                   | AH      | C8            |
| P3.7 | Transaction UX: pending / confirmed / rejected; clear errors for wrong network, rejected signature, IPFS offline, duplicate hash, file too large | MD + AH | O5            |
| P3.8 | Integration tests (script-driven) covering submit → read-back on a fresh local chain                                                             | MD      | SC1           |

**Exit gate P3 (M3)**

- A Submitter uploads a file (up to 50 MB) through the UI; it appears on IPFS and on-chain; its hash, CID, submitter and timestamp are visible (SC1).
- An Admin assigns roles through the UI; an account without a role is blocked in the UI **and** rejected by the contract (SC4).
- Duplicate upload is blocked with a clear message (SC5).
- Tag `v0.3-integrated`.

---

### P4 — Custody, verification, audit (01-02 → 21-02)

Purpose: finish every remaining functional component of the proposal.

| #    | Work package                                                                                                                                                                         | Owner   | Traces to   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- | ----------- |
| P4.1 | Custody transfer screen (current custodian → another authorized user, with remark)                                                                                                   | AH + MA | C6, SC3     |
| P4.2 | Access logging: opening or downloading evidence from IPFS in the app writes an access event                                                                                          | MD      | O4, C6, SC3 |
| P4.3 | Verification module: re-hash (uploaded file or file fetched from IPFS) → compare with on-chain hash → record the result on-chain → show **Integrity Confirmed / Tampering Detected** | MD + AH | O6, C7, SC2 |
| P4.4 | Custody timeline per evidence item, built from contract events (chronological, actor, action, time, tx hash)                                                                         | MD      | O7, C8, SC3 |
| P4.5 | Case list with search and filters (case reference, status, submitter, date range)                                                                                                    | AH      | O7, C8      |
| P4.6 | Role dashboards: Admin (users, counts by status), Submitter (my evidence), Verifier (items awaiting verification)                                                                    | AH      | C8          |
| P4.7 | Live updates via event listener (new events appear without reload)                                                                                                                   | MD      | C8          |
| P4.8 | Archive action and archived-state behavior (read-only, still verifiable)                                                                                                             | MA + AH | C6          |

**Exit gate P4**

- All 8 components of the proposal are implemented.
- SC1–SC7 each pass a manual run of the demo script on a fresh local chain.
- Feature freeze for v1.0. Anything new goes to the Phase 6 backlog.
- Tag `v0.9-feature-complete`.

---

### P5 — Hardening and evaluation (22-02 → 04-03) · Milestone M4

Purpose: make the system trustworthy, measure it, and cut v1.0.

| #    | Work package                                                                                                                        | Owner      | Traces to |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------- |
| P5.1 | **Tamper-detection evaluation** (see §6): build the evaluation set, run it with a script, record results in a table                 | MD         | O6, SC2   |
| P5.2 | End-to-end test pass of all four demo scenarios (§7) from a clean machine                                                           | All        | SC7       |
| P5.3 | Security review checklist: privileged functions, role checks, input validation, re-entrancy review, size limits, no secrets in repo | MA         | SC4, SC6  |
| P5.4 | Bug-fix sprint (from P3–P5 testing), UI consistency pass, error-message pass                                                        | All        | —         |
| P5.5 | Runbook: install, start, reset, demo; troubleshooting list                                                                          | AH         | —         |
| P5.6 | Clean-room install test: a team member who did not write the code sets up from the README                                           | Non-author | —         |
| P5.7 | Tag **v1.0**; export test report and evaluation table                                                                               | MA         | O8, SC7   |

**Exit gate P5 (M4)**

- All Hardhat tests pass; evaluation set: **100 % of modified files flagged, 100 % of unmodified files confirmed** (O6).
- A fresh clone + README gets the system running in under 15 minutes.
- Tag `v1.0`.

**Result (22-11-2026):** 50/50 contract tests, 100 % coverage; evaluation 80/80; scripted clean-room clone to tested build in 3.0 minutes; `v1.0` tagged. Outputs: `docs/evaluation/TAMPER_EVALUATION.md`, `docs/evaluation/TEST_REPORT.md`, `docs/security/SECURITY_REVIEW.md`, `docs/RUNBOOK.md`, `tests/e2e/SCENARIOS.md`. Still to do by people: the MetaMask checklist (P5.2) and the non-author install (P5.6).

---

### P6 — Continuous improvement (05-03 → release)

Purpose: use the remaining time to improve a _stable_ system, so that improvements never endanger the core.

Rules:

- Every improvement is an issue with a trace ID (OF1–OF10 from the proposal, or a new one with a Deviation Log entry).
- Every improvement ships with tests and must keep SC1–SC7 passing (regression run before each release).
- Releases are small and frequent: `v1.1`, `v1.2` … one per completed improvement or a bundle of two.
- Evaluation (M5) and hard binding (M6) dates are checkpoints: the best stable tag at that time is what we present.

Ranked backlog (the order can change; see `TRACEABILITY_MATRIX.md` §F):

| Rank | Improvement                                                                                 | Why this order                                                                                                                         |
| ---- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | **OF1** AES-256 encryption before IPFS upload (key handling documented)                     | Biggest real-world value: evidence confidentiality                                                                                     |
| 2    | **OF3** PDF custody report export                                                           | Directly useful in a demo and in court-style review                                                                                    |
| 3    | **OF2** Notifications (custody transfer, verification result)                               | Improves usability of the multi-user workflow                                                                                          |
| 4    | **OF6** Second IPFS node / pinning                                                          | Availability, demonstrates resilience                                                                                                  |
| 5    | **OF7** Persistent private network (Geth)                                                   | Removes "chain state resets" limitation                                                                                                |
| 6    | **OF4** Batch submission                                                                    | Throughput                                                                                                                             |
| 7    | **OF5** Analytics dashboard                                                                 | Presentation value                                                                                                                     |
| 8    | **OF8–OF10** Performance targets, responsive UI + role user guides, extra security controls | Evidence for the evaluation; the basic OF10 items (input validation, size limit, privileged-function review) are already done in P3/P5 |

---

## 4. Team and ownership

| Member                 | Primary area                                            | Secondary / reviews                                           |
| ---------------------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| **Muhammad Asadullah** | Smart contracts, Hardhat, RBAC, tests, release tags     | Reviews MD's contract-service code                            |
| **Muhammad Dilshan**   | Hashing, IPFS, ethers.js integration, evaluation script | Reviews AH's data-fetching code; cross-reviews contract tests |
| **Abdul Haseeb**       | React screens, UX, dashboards, runbook                  | Reviews MA's ABI-facing docs                                  |

**Cross-review rule:** nobody merges their own PR. Reviewer is the "secondary" person above. This also spreads knowledge, which matters for viva questions.

---

## 5. Working agreements

| Topic               | Rule                                                                                                                                           |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Branching           | Trunk-based: `main` + short-lived `feat/…`, `fix/…`, `docs/…` branches; merge via PR                                                           |
| Commit messages     | `type(scope): message [IDs]`, e.g. `feat(contracts): reject duplicate hash [O5][C5]`                                                           |
| Definition of Done  | Code merged via PR · tests added and passing · lint clean · docs/ABI updated if affected · trace ID in the PR                                  |
| Integration cadence | Merge to `main` at least every 2–3 days; no long-lived branches                                                                                |
| Weekly demo         | One short demo build per week from `main`; the demo itself is the progress report to the supervisor                                            |
| Tags                | `v0.1-prototype`, `v0.3-integrated`, `v0.9-feature-complete`, `v1.0`, then `v1.x`                                                              |
| Secrets             | Never commit keys; `.env` is git-ignored; local-only test accounts                                                                             |
| Syncthing vs Git    | **Git is the source of truth for code.** Do not let Syncthing sync `node_modules`, build artifacts or IPFS data (see `.gitignore`/`.stignore`) |

---

## 6. Evaluation plan (matches objective O6 and success criterion SC2)

| Item                       | Plan                                                                                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Evaluation set             | 20 files of mixed type from the proposal's supported inputs (images, PDF, office files, compressed archives, a short video ≤ 50 MB), stored in `data/samples/` |
| Modified variants per file | (a) one byte flipped, (b) one byte appended, (c) one byte removed                                                                                              |
| Unmodified checks          | Each original re-verified once                                                                                                                                 |
| Total checks               | 20 originals + 60 modified = 80 verifications                                                                                                                  |
| Pass condition             | 20/20 originals → "Integrity Confirmed"; 60/60 modified → "Tampering Detected"                                                                                 |
| Note on scope              | A rename or metadata-only change does not change the SHA-256 and is out of scope for the hash check; content integrity is what BDEPS guarantees                |

Sample evidence files must be **synthetic** (no real personal or case data).

---

## 7. Demo scenarios (the four viva scenarios)

1. **Submit:** a Submitter uploads a file → SHA-256 shown → IPFS CID returned → transaction confirmed → record visible.
2. **Custody:** the custodian transfers the item; access and transfer appear in the timeline with actor and time.
3. **Tamper:** a Verifier checks the original → **Integrity Confirmed**; checks a one-byte-edited copy → **Tampering Detected**; both outcomes are recorded on-chain.
4. **Unauthorized:** an account with no role (or the wrong role) tries a restricted action → blocked in the UI and rejected by the contract.

---

## 8. Quality strategy

| Level            | What                                                            | Tool                                                                  |
| ---------------- | --------------------------------------------------------------- | --------------------------------------------------------------------- |
| Unit (contracts) | Every function, every role, every revert path                   | Hardhat + Mocha + Chai (from P1, grows with each function)            |
| Unit (services)  | Hash service against known vectors; size guard; metadata schema | Mocha + Chai (`npm run test:unit`, the proposal's test stack)         |
| Integration      | Submit → read-back; transfer → timeline; verify → recorded      | Script against a fresh Hardhat node                                   |
| End-to-end       | The four demo scenarios, scripted checklist in `tests/e2e/`     | Manual checklist; automation only through a new ADR (e.g. Playwright) |
| Regression       | Full contract tests + scenario run before every tag             | CI + checklist                                                        |

---

## 9. Risk register

| #   | Risk                                                 | Likelihood | Impact | Mitigation                                                                       |
| --- | ---------------------------------------------------- | ---------- | ------ | -------------------------------------------------------------------------------- |
| R1  | Kubo CORS / browser-to-IPFS issues                   | High       | Medium | Solve in P0; document exact config in `infra/ipfs/`                              |
| R2  | Hardhat chain state is lost on restart               | High       | Medium | Deploy script + seed script re-create state; Geth persistent network is OF7      |
| R3  | Contract design changes late and breaks the UI       | Medium     | High   | ABI freeze at end of P2; changes after that need an ADR                          |
| R4  | One member becomes a bottleneck on one layer         | Medium     | High   | Cross-review rule; each person can run and explain every layer                   |
| R5  | Scope creep from optional units                      | High       | High   | Feature freeze at P4 exit; optional units live only in P6 backlog                |
| R6  | 50 MB files slow or crash the browser during hashing | Low        | Medium | Test with a 50 MB file in P3; show progress UI; reject larger files              |
| R7  | Environment drift between three machines             | Medium     | Medium | Pinned Node version, lockfile, README-only setup test in P0 and P5               |
| R8  | Syncthing conflicts with Git or `node_modules`       | Medium     | Medium | Ignore rules; Git for code; Syncthing for documents only                         |
| R9  | MetaMask account mix-ups during demo                 | Medium     | Low    | Named test accounts and a seed script that prints which account holds which role |

---

## 10. Deviation and clarification log

Anything that differs from, or refines, the submitted proposal is recorded here. Empty means "built exactly as proposed".

| ID  | Date       | Type          | Description                                                                                                                                                                                                                                        | Decision / status                                                              |
| --- | ---------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| D-1 | 19-11-2026 | Schedule      | Formal SRS and UML are deferred to a later documentation window by the supervisor's instruction. The proposal's M2 text mentions "SRS done".                                                                                                       | Deferred; **confirm with supervisor** that M2 is judged on the prototype alone |
| D-2 | 19-11-2026 | Schedule      | Development phases P0–P4 finish earlier than the proposal's Gantt chart activities A5–A11.                                                                                                                                                         | Intentional (progress first); milestone dates unchanged                        |
| C-1 | 19-11-2026 | Clarification | The record stores a file CID **and** a metadata CID (metadata JSON on IPFS). The proposal says "the returned CID" for file + metadata.                                                                                                             | Refinement, not a scope change; to be confirmed in P2                          |
| C-2 | 19-11-2026 | Clarification | Verification compares the presented hash on-chain inside `recordVerification`, so the match/mismatch result itself is tamper-evident.                                                                                                              | Implemented in P2                                                              |
| C-3 | 22-11-2026 | Clarification | Each user holds exactly one role; direct `grantRole`/`revokeRole` are disabled so roles change only through the Administrator's user registry.                                                                                                     | Implemented in P2 (matches "grants one of the three roles")                    |
| C-4 | 22-11-2026 | Clarification | An Administrator may reassign custody (e.g. custodian's wallet lost, proposal "Issues"); the override is logged with the Administrator as actor.                                                                                                   | Implemented in P2                                                              |
| C-5 | 22-11-2026 | Clarification | Status shows the latest verification result (Verified or Flagged); every result stays in the event log. Any Verifier may verify; starting analysis needs custody. Archiving requires Verified or Flagged.                                          | Implemented in P2                                                              |
| C-6 | 22-11-2026 | Clarification | The last active Administrator cannot be removed or demoted (prevents lock-out).                                                                                                                                                                    | Implemented in P2                                                              |
| C-7 | 22-11-2026 | Clarification | Proposal §1.9 expects users in different roles to reach the system over a LAN. `npm run dev:lan` serves the app over HTTPS (Web Crypto needs a secure page) and exposes the chain only through a JSON-RPC gateway (reads and signed transactions). | Implemented in P5; security review F1–F2                                       |
| C-8 | 22-11-2026 | Clarification | Vite 5 (end-of-life) replaced by Vite 6.4.6 to close dev-server advisories. The proposal names Vite without a version.                                                                                                                             | Implemented in P5; security review F3                                          |
| C-9 | 22-11-2026 | Clarification | Service unit tests moved from Node's built-in test runner to Mocha + Chai so all automated tests use the proposal's test stack (§1.9 "Testing").                                                                                                   | Implemented in P5                                                              |

---

## 11. Documentation debt (deferred, tracked, not forgotten)

| Document                                      | Needed for                  | Source material already in the repo                        |
| --------------------------------------------- | --------------------------- | ---------------------------------------------------------- |
| SRS                                           | FYP evaluation milestone    | Proposal objectives + components; `TRACEABILITY_MATRIX.md` |
| UML set (use-case, class, sequence, activity) | SRS / final report          | `ARCHITECTURE.md` (Mermaid diagrams)                       |
| Final report                                  | 04-03-2027 final submission | Plan, ADRs, test reports, evaluation table                 |
| Presentation / viva deck                      | 27-04-2027                  | Demo scenarios (§7), screenshots from demo recordings      |
| Hard-binding copy                             | 13-05-2027                  | Final report                                               |

Rule: **whenever a decision is made, an ADR or architecture note is written the same day** (5 minutes). That is what keeps the later formal documents cheap.

---

## 12. Open questions for the supervisor

1. Are 04-03-2027 (M4) and 27-04-2027 (M5) still fixed, or movable under the "finish whenever, improve all year" approach?
2. Is the formal SRS deferral (D-1) acceptable for the 03-12-2026 prototype milestone?
3. Are weekly demo builds enough as progress evidence, or is a written weekly note also expected?
