# BDEPS — Blockchain-Based Digital Evidence Preservation System

A web-based decentralized application that preserves the integrity and chain of custody of digital evidence. Files are hashed with SHA-256, stored on IPFS, and their hash and custody events are recorded on a private Ethereum network (Hardhat) through Solidity smart contracts. Access is role-based (Administrator, Submitter, Verifier). A verification run reports **Integrity Confirmed** or **Tampering Detected**.

- **Project ID:** CS-UEM-BS-F23M18 · BSCS (Morning), University of Education Lahore, Multan Campus
- **Supervisor:** Dr. Ghulam Irtaza
- **Team:** Muhammad Asadullah (leader) · Muhammad Dilshan · Abdul Haseeb

## Status

| Phase                                        | State                                                                                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| P0 Foundation                                | done (`p0-foundation`)                                                                                                                       |
| P1 Prototype vertical slice (M2, 03-12-2026) | done (`v0.1-prototype`) — `npm run test:e2e` 6/6                                                                                             |
| P2 On-chain core                             | done (`v0.2-onchain-core`) — 50 contract tests, 100 % coverage, ABI v1 frozen                                                                |
| P3 Application integration (M3, 31-01-2027)  | done (`v0.3-integrated`) — role-guarded UI, user management, evidence list/detail, 50 MB test                                                |
| P4 Custody, verification, audit              | done (`v0.9-feature-complete`) — timeline, custody/access/archive actions, on-chain verification, case search, role dashboards, live updates |
| P5 Hardening and evaluation (M4, 04-03-2027) | done (`v1.0`) — tamper evaluation 80/80, security review, LAN mode, runbook, clean-room install in 3 min                                     |
| P6 Continuous improvement                    | not started                                                                                                                                  |

Full plan: [`docs/plan/DEVELOPMENT_PLAN.md`](docs/plan/DEVELOPMENT_PLAN.md) · Traceability to the proposal: [`docs/plan/TRACEABILITY_MATRIX.md`](docs/plan/TRACEABILITY_MATRIX.md)

Results and operation: [runbook](docs/RUNBOOK.md) · [test report](docs/evaluation/TEST_REPORT.md) · [tamper-detection evaluation](docs/evaluation/TAMPER_EVALUATION.md) · [security review](docs/security/SECURITY_REVIEW.md) · [manual scenario checklist](tests/e2e/SCENARIOS.md)

## Repository layout

```
BDEPS/
├─ contracts/      Hardhat project: Solidity contracts, tests, deploy scripts
├─ web/            React 18 + Vite frontend (pages, components, services, ABI)
├─ infra/          Local environment: IPFS (Kubo) config, start/reset/seed scripts
├─ data/samples/   Synthetic evidence files for the evaluation set (no real data)
├─ tests/e2e/      Scenario checklists and end-to-end tests
├─ tools/          Small helper scripts (evaluation runner, etc.)
├─ docs/
│  ├─ proposal/       Frozen baseline proposal (read-only)
│  ├─ plan/           Development plan, traceability matrix
│  ├─ architecture/   Architecture notes and diagrams
│  └─ decisions/      Architecture Decision Records (ADRs)
└─ .github/        CI workflow, issue and PR templates
```

## Technology (locked by the proposal, see ADR-0001)

React 18 · Vite · React Router · ethers.js v6 · MetaMask · Web Crypto SHA-256 · IPFS (Kubo) · Hardhat · Solidity 0.8.x · OpenZeppelin AccessControl · Mocha + Chai · Node.js 20+

## Quick start

Requirements: Node.js 20 or later, a browser with MetaMask.

```bash
npm install            # once, installs contracts + web workspaces
npm run ipfs:install   # once, downloads Kubo (IPFS) into infra/ipfs/bin
npm run dev            # starts chain, deploys, starts IPFS and the web app
```

Open http://localhost:5173. Stop everything with `Ctrl+C`.

| Service            | Address                                                                   |
| ------------------ | ------------------------------------------------------------------------- |
| Hardhat node       | `http://127.0.0.1:8545`, chain ID `31337`                                 |
| IPFS API / gateway | `http://127.0.0.1:5001` / `http://127.0.0.1:8080` (private, offline node) |
| Web app            | `http://localhost:5173`                                                   |

Individual services: `npm run chain`, `npm run deploy`, `npm run ipfs`, `npm run web`. Checks: `npm test`, `npm run lint`, `npm run format:check`, `npm run build`; with the stack running: `npm run test:e2e` and `npm run evaluate` (after `npm run samples`).

For a demo across several laptops on one Wi-Fi, use `npm run dev:lan` (HTTPS, chain reachable through a read-and-signed-transactions gateway). See the [runbook](docs/RUNBOOK.md) §3.

### MetaMask setup (local test network only)

1. The app offers to add the network automatically on "Connect". Manual values: RPC `http://127.0.0.1:8545`, chain ID `31337`, symbol `ETH`.
2. Import Hardhat's public test accounts (printed by `npm run chain`) with "Import account → private key". Account #0 is the deployer (Administrator).
3. These keys are publicly known. **Never** send real funds to them or use them on any real network.
4. The local chain resets on every restart. If MetaMask then reports a nonce error, use _Settings → Advanced → Clear activity tab data_.

## Working on the project

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first (branching, commit format with trace IDs, PR checklist).
