# Manual scenario checklist (MetaMask)

Run before every tag, in Chrome, Edge or Firefox with MetaMask. The automated checks (`npm run test:e2e`, `npm run evaluate`) cover the same rules through scripts; this list covers what only a person using MetaMask can check: wallet prompts, page guards, messages and live updates.

Setup: `npm run dev` (fresh chain), `npm run samples`, MetaMask accounts #0, #1, #2 and #5 imported, activity data cleared (see [runbook](../../docs/RUNBOOK.md) §5).

| Run | Date | Tester | Tag / commit | Browser | Mode (local / LAN) | Result |
| --- | ---- | ------ | ------------ | ------- | ------------------ | ------ |
|     |      |        |              |         |                    |        |

## S1 Submit (SC1) — Officer Ahmed, #1

- [ ] _Connect_ adds or switches to chain 31337; the header shows "Officer Ahmed · Submitter".
- [ ] Choosing `incident-report-09.pdf` shows its SHA-256 before submitting; it equals the value in `data/samples/manifest.json`.
- [ ] _Register evidence_ walks through all six steps; MetaMask asks for one signature.
- [ ] The result shows the evidence ID, SHA-256, file CID, metadata CID and transaction hash.
- [ ] Submitting the same file again is refused before MetaMask opens ("already registered as evidence #…").
- [ ] A 65-character case reference cannot be typed (limit 64).

## S2 Custody (SC3) — #1, then Analyst Sara, #2

- [ ] _Log access & download_ asks for a signature first; the file downloads only after confirmation and opens normally.
- [ ] _Transfer_ to Analyst Sara with a remark; the custodian changes without reloading the page.
- [ ] As #1 after the transfer, the _Transfer custody_ action is no longer offered.
- [ ] As #2: _Mark as Under Analysis_; the status badge changes to Under Analysis.
- [ ] The timeline lists registration, access, transfer and status change, each with a name and time, in that order.

## S3 Tamper (SC2) — #2

- [ ] _Verify_ with `incident-report-09.flip.pdf` shows **Tampering Detected**; _Record this result on-chain_ sets the status to Flagged.
- [ ] _Verify_ with the original shows **Integrity Confirmed**; recording it sets the status to Verified.
- [ ] _Verify stored IPFS copy_ shows **Integrity Confirmed**.
- [ ] The evidence page warns "1 of 2 recorded verifications reported Tampering Detected".
- [ ] The dashboard's recent verifications list both results.
- [ ] _Archive_ with a remark; the status becomes Archived and no further transfer is offered.

## S4 Unauthorized (SC4) — #5, then #2

- [ ] As #5, the navigation offers no evidence pages; `/evidence`, `/submit` and `/users` show **Access denied** ("no active role").
- [ ] As #2 (Verifier), `/submit` and `/users` show **Access denied**.
- [ ] As #1 (Submitter), `/verify` shows that the check is read-only and offers no _Record_ button.

## S5 Administration — System Administrator, #0

- [ ] _Users_ registers a new account with a name and role; it appears in the list.
- [ ] Changing that user's role and deactivating them both work and appear in the list.
- [ ] Deactivating or demoting the only Administrator is refused with a clear message.

## S6 LAN mode (only when demonstrating on several machines)

- [ ] `npm run dev:lan` prints the host address; a second machine opens `https://<host-ip>:5173` after accepting the certificate warning.
- [ ] On the second machine, MetaMask with RPC `http://<host-ip>:8546` can submit (as #3) and verify (as #4).
- [ ] An action on one machine appears on the other without a manual reload.
