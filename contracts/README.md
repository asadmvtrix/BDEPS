# contracts/ — Hardhat project

Solidity 0.8.x contracts, tests and deployment scripts.

| Folder       | Purpose                                                                   |
| ------------ | ------------------------------------------------------------------------- |
| `contracts/` | Solidity sources (`EvidenceRegistry.sol`, ...)                            |
| `test/`      | Mocha + Chai tests (every function, every role, every revert path)        |
| `scripts/`   | Deploy and seed scripts; deploy writes ABI + address to `../web/src/abi/` |

Owner: Muhammad Asadullah. Interface: `../docs/architecture/ARCHITECTURE.md` §4. Rule: no update/delete functions for evidence or custody history.

Hardhat config, `package.json` and OpenZeppelin are added in **P0**.
