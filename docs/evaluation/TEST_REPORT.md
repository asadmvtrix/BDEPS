# Test report — v1.0

Date: 22-11-2026 · Machine: Windows 11 (10.0.26100), Intel Core i7-5600U, Node.js 24.15 (CI: Node.js 22) · Kubo 0.43.1 · Hardhat Network (chain ID 31337)

## Summary

| Suite                                            | Command                                | Result                                                                                                                   | Traces to      |
| ------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------- |
| Contract unit tests (Hardhat, Mocha, Chai)       | `npm test`                             | **50/50** pass                                                                                                           | O3–O5, SC4–SC6 |
| Contract coverage (solidity-coverage)            | `npm run coverage -w contracts`        | **100 %** statements, branches, functions, lines                                                                         | SC7            |
| Service unit tests (Mocha, Chai)                 | `npm test`                             | **19/19** pass (hash vectors, validation and limits, filters, RPC gateway screen)                                        | O2, O7, C3     |
| End-to-end scenarios (live stack)                | `npm run test:e2e`                     | **13/13** scenario checks, **4/4** 50 MB checks                                                                          | SC1–SC5        |
| Tamper-detection evaluation                      | `npm run evaluate`                     | **80/80**: 20/20 originals confirmed, 60/60 one-byte variants flagged, 20/20 IPFS copies intact                          | O6, SC2        |
| Lint (ESLint, Solhint) and formatting (Prettier) | `npm run lint`, `npm run format:check` | clean                                                                                                                    | —              |
| Production build                                 | `npm run build`                        | passes                                                                                                                   | —              |
| LAN exposure probes                              | manual script (security review F1–F3)  | raw node and IPFS unreachable from the LAN; unsigned and state-editing RPC methods blocked; signed transactions accepted | OF10           |
| Manual MetaMask checklist                        | `tests/e2e/SCENARIOS.md`               | **pending** (needs a person with MetaMask)                                                                               | SC1–SC4        |

Evaluation details: [`TAMPER_EVALUATION.md`](TAMPER_EVALUATION.md). Security findings: [`../security/SECURITY_REVIEW.md`](../security/SECURITY_REVIEW.md).

## Clean-room install (P5.6, exit gate "under 15 minutes")

A fresh `git clone` into a folder outside the synced project, then only the README commands:

| Step                      | Time                | Result                                                               |
| ------------------------- | ------------------- | -------------------------------------------------------------------- |
| `git clone`               | 1.4 s               | ok                                                                   |
| `npm ci`                  | 61.4 s              | ok                                                                   |
| `npm run ipfs:install`    | 93.2 s              | Kubo 0.43.1 downloaded                                               |
| `npm run lint`            | 5.3 s               | clean                                                                |
| `npm run format:check`    | 4.9 s               | clean                                                                |
| `npm test`                | 9.3 s               | 50 + 19 pass                                                         |
| `npm run build`           | 5.9 s               | ok                                                                   |
| **Clone to tested build** | **3.0 min**         | **within the 15-minute gate**                                        |
| `npm run dev`             | about 20 s to ready | fresh IPFS repo initialised automatically                            |
| `npm run test:e2e`        | 7.1 s               | 13/13 and 4/4                                                        |
| `npm run samples`         | 6.4 s               | manifest identical to the committed one (byte-for-byte reproducible) |
| `npm run evaluate`        | 19.6 s              | 80/80                                                                |

This run was scripted and executed on the author's machine. The plan also asks for a team member who did not write the code to follow the README on their own machine; that run is **pending** (Muhammad Dilshan or Abdul Haseeb) and should be recorded in `tests/e2e/SCENARIOS.md`.

## 50 MB pipeline (largest permitted file)

Measured by `tests/e2e/large-file.mjs` on the machine above (P3 run; the clean-room run passed the same checks).

| Step                           | Time   |
| ------------------------------ | ------ |
| SHA-256 (Web Crypto)           | 0.28 s |
| IPFS add                       | 1.76 s |
| Registration transaction mined | 0.15 s |

## Known gaps

- MetaMask-driven UI flows are covered by the manual checklist only; browser automation would need a new ADR (plan §8).
- The chain is in memory and resets on restart (Hardhat Network, as in the proposal); see security review F6 and optional unit OF7.
