# BDEPS runbook

How to install, start, reset and demonstrate BDEPS, and what to do when something goes wrong. For the project overview see the [README](../README.md).

## 1. Requirements

| Item    | Version / note                                                           |
| ------- | ------------------------------------------------------------------------ |
| OS      | Windows 10/11 (tested); Linux and macOS work with the same commands      |
| Node.js | 20 or later (tested on 22 in CI and 24 locally), with npm                |
| Git     | any recent version                                                       |
| Browser | Chrome, Edge or Firefox with the **MetaMask** extension                  |
| Disk    | about 1 GB for dependencies; IPFS data grows with the evidence stored    |
| Network | internet only for the first install (npm packages and the Kubo download) |

Cursor's and VS Code's built-in preview browsers have no MetaMask. Open the app in a normal browser.

## 2. First-time install

```bash
git clone <repository-url> BDEPS
cd BDEPS
npm ci                 # exact versions from package-lock.json
npm run ipfs:install   # downloads Kubo v0.43.1 into infra/ipfs/bin (about 40 MB)
```

## 3. Start and stop

| Mode                  | Command           | Open                                          |
| --------------------- | ----------------- | --------------------------------------------- |
| This machine only     | `npm run dev`     | http://localhost:5173                         |
| LAN (several laptops) | `npm run dev:lan` | `https://<host-ip>:5173`, printed at start-up |

`npm run dev` starts the Hardhat node, deploys the contract, registers the demo users, starts IPFS and starts the web app. `Ctrl+C` stops everything. Add `-- --verbose` to see every JSON-RPC call.

### LAN mode

Use it when users in different roles work on different machines (proposal §1.9, "Network").

1. On the host, run `npm run dev:lan`. If the wrong network adapter is chosen (for example a VirtualBox adapter), pass the address explicitly: `npm run dev:lan -- --host=192.168.1.20`.
2. Allow Node.js through the Windows firewall when Windows asks (private networks only).
3. On every other machine, open the printed `https://<host-ip>:5173` address and accept the certificate warning once. HTTPS is required because browsers only allow Web Crypto (SHA-256) on secure pages.
4. In MetaMask on every machine, use the network printed at start-up: RPC `http://<host-ip>:8546`, chain ID `31337`. If MetaMask already has a chain 31337 pointing at `127.0.0.1`, edit that network's RPC URL.

What is exposed: port 5173 (web app, which proxies chain reads and the three IPFS calls the app needs) and port 8546 (JSON-RPC gateway: reads and signed transactions only). The Hardhat node (8545) and IPFS (5001/8080) stay bound to the host. Run LAN demos on a private Wi-Fi or a phone hotspot. Details: [security review](security/SECURITY_REVIEW.md), findings F1 to F3.

## 4. MetaMask and demo accounts

`npm run deploy` (part of `npm run dev`) registers these users. Import the accounts you need into MetaMask with _Add account → Import account_ and the private key printed by `npm run chain` (also listed in Hardhat's documentation).

| Account | Name                 | Role                                        |
| ------- | -------------------- | ------------------------------------------- |
| #0      | System Administrator | Administrator                               |
| #1      | Officer Ahmed        | Submitter                                   |
| #2      | Analyst Sara         | Verifier                                    |
| #3      | Officer Bilal        | Submitter                                   |
| #4      | Analyst Hina         | Verifier                                    |
| #5      | —                    | none (for the unauthorized-access scenario) |

These keys are public test keys. Never use them on a real network or send real funds to them.

## 5. Reset

| What                         | How                                                                                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chain (all records)          | Restart `npm run dev`. The Hardhat node keeps state in memory only, so each start is a fresh chain with the demo users.                           |
| MetaMask after a chain reset | _Settings → Advanced → Clear activity tab data_ for each imported account, otherwise MetaMask reuses old nonces.                                  |
| IPFS data                    | Stop the stack, delete `infra/ipfs/repo`, start again (the repo is re-created). Files already registered on a running chain will then be missing. |
| Evaluation samples           | `npm run samples` rebuilds `data/samples/originals` and `variants` byte-for-byte.                                                                 |

## 6. Demo script (the four viva scenarios)

Prepare: `npm run dev`, MetaMask with accounts #0, #1, #2 and #5 imported, and the evaluation set (`npm run samples`). Use `data/samples/originals/incident-report-09.pdf` and its edited copy `data/samples/variants/incident-report-09.flip.pdf`.

1. **Submit (Officer Ahmed, #1).** _Submit_ → case `CASE-2026-001`, title, type, file `incident-report-09.pdf` → _Register evidence_. The steps show the SHA-256, the IPFS CID and the confirmed transaction; open the new evidence page.
2. **Custody (#1, then Analyst Sara, #2).** On the evidence page as #1: _Log access & download_ with a purpose, then _Transfer_ to Analyst Sara with a remark. Switch MetaMask to #2: _Mark as Under Analysis_. The custody timeline shows registration, access, transfer and status change with names and times.
3. **Tamper (#2).** _Verify_ → evidence ID → select `incident-report-09.flip.pdf` → _Verify selected file_ → **Tampering Detected** → _Record this result on-chain_. Then select the original → **Integrity Confirmed** → record it. The evidence page warns that one of two verifications reported tampering, and the timeline shows both results.
4. **Unauthorized (#5, then #2).** As #5 (no role): the navigation offers no evidence pages, and typing `/submit` or `/evidence` shows **Access denied** ("your account has no active role"). As #2 (Verifier): `/submit` and `/users` show **Access denied**. On `/verify`, a Submitter sees "Only Verifiers can record results on-chain; this check is read-only". The contract rejects the same actions on its own (`npm run test:e2e`, scenario 4 checks).

Automated version of the same flows: `npm run test:e2e`. Full measured evaluation: `npm run evaluate`.

## 7. Checks before a demo or a tag

```bash
npm run lint && npm run format:check && npm test && npm run build
npm run dev            # in a second terminal:
npm run test:e2e       # 13 scenario checks + 50 MB file check
npm run evaluate       # 80 tamper checks, writes docs/evaluation/TAMPER_EVALUATION.md
```

Then walk through the manual checklist in [`tests/e2e/SCENARIOS.md`](../tests/e2e/SCENARIOS.md) with MetaMask.

## 8. Troubleshooting

| Symptom                                                        | Cause and fix                                                                                                                                                                               |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Kubo not installed`                                           | Run `npm run ipfs:install` once.                                                                                                                                                            |
| `Port 5173 is in use` / `EADDRINUSE`                           | Another stack is still running. Close it, or on Windows find it with `netstat -ano \| findstr :5173` and end that process.                                                                  |
| "Contract not deployed" in the app                             | The chain was restarted without a deploy. Restart `npm run dev`, which always deploys.                                                                                                      |
| MetaMask: "nonce too high" or a transaction never confirms     | The chain was reset. Clear activity tab data in MetaMask (§5).                                                                                                                              |
| MetaMask shows the wrong network or "chain ID mismatch"        | Click _Connect_ again; the app switches to or adds chain 31337. In LAN mode check that the network's RPC is the host's gateway (`:8546`).                                                   |
| "IPFS error 403"                                               | The page was opened from an origin the IPFS node does not allow. Use exactly `http://localhost:5173` (local) or the `https://<host-ip>:5173` address printed in LAN mode.                   |
| "IPFS node is not reachable"                                   | The IPFS daemon stopped. Restart `npm run dev`; check `infra/ipfs/repo` is not on a full disk.                                                                                              |
| Submit or verify button does nothing in Cursor/VS Code preview | The preview has no MetaMask. Use Chrome, Edge or Firefox.                                                                                                                                   |
| LAN machine: "Your connection is not private"                  | Expected (self-signed certificate). Choose _Advanced → Continue_. Firefox: _Accept the risk_.                                                                                               |
| LAN machine: page loads but hashing fails                      | The page was opened over `http://` instead of `https://`. Use the printed HTTPS address.                                                                                                    |
| LAN machine cannot connect at all                              | Windows firewall blocked Node.js, or the machines are on different networks / client isolation is on. Allow Node.js on private networks; use a phone hotspot if the Wi-Fi isolates clients. |
| `npm run evaluate`: "Demo roles missing"                       | The chain was started without `npm run deploy`. Use `npm run dev`.                                                                                                                          |
