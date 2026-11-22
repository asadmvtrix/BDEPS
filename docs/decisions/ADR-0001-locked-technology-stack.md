# ADR-0001: Technology stack follows the submitted proposal

- **Date:** 19-11-2026
- **Status:** accepted
- **Trace IDs:** all (see TRACEABILITY_MATRIX §H)

## Context

The proposal evaluated by the supervisor names a specific stack. Changing tools mid-project would create a mismatch between the document and the product.

## Decision

Use exactly the proposal's stack:

- Frontend: React 18, Vite, React Router
- Wallet / chain client: MetaMask, ethers.js v6
- Hashing: SHA-256 via browser Web Crypto API
- Storage: IPFS (Kubo node, HTTP API)
- Ledger: Hardhat Network as the private Ethereum network, Solidity 0.8.x
- Access control: OpenZeppelin `AccessControl`
- Testing: Hardhat test runner (Mocha + Chai)
- Runtime / tooling: Node.js LTS 20+, Git + GitHub, draw.io

Support tooling that does not change the architecture (ESLint, Prettier, Solhint, GitHub Actions, solidity-coverage) is allowed without a new ADR.

_Amended 22-11-2026:_ `@vitejs/plugin-basic-ssl` (HTTPS for the Vite dev server in LAN mode) is support tooling in this sense. It is an official Vite plugin and is loaded only by `npm run dev:lan`.

## Consequences

- Any other framework, database, or test tool requires a new ADR and a Deviation Log entry.
- Hardhat Network state is in-memory; scripts must be able to re-deploy and re-seed (risk R2). A persistent Geth network is the optional unit OF7.
