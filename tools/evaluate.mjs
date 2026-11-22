// Tamper-detection evaluation (plan §6, objective O6, success criterion SC2).
// Registers the 20 synthetic originals, then records 80 on-chain verifications:
// each file's three one-byte variants and the original itself.
// Needs the running local stack (npm run dev) and the sample set (npm run samples).
// Usage: npm run evaluate
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { Contract, JsonRpcProvider } from "ethers";
import { hashesEqual, sha256Hex } from "../web/src/services/hash.js";
import { addFile, addJson, cat, nodeInfo } from "../web/src/services/ipfs.js";
import { formatBytes, verdictLabel } from "../web/src/utils/format.js";
import { buildMetadata } from "../web/src/utils/metadata.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAMPLES = path.join(ROOT, "data", "samples");
const OUT_DIR = path.join(ROOT, "docs", "evaluation");
const CASE_REF = "EVAL-2026-TAMPER";
const SUBMITTER = 1;
const VERIFIER = 2;

const MIME = {
  png: "image/png",
  bmp: "image/bmp",
  tiff: "image/tiff",
  svg: "image/svg+xml",
  avi: "video/x-msvideo",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  odt: "application/vnd.oasis.opendocument.text",
  zip: "application/zip",
  tar: "application/x-tar",
  "tar.gz": "application/gzip",
};
const CHECKS = [
  ["flip", "One byte flipped", false],
  ["append", "One byte appended", false],
  ["remove", "One byte removed", false],
  ["original", "Original (unmodified)", true],
];

const ms = (start) => Math.round(performance.now() - start);

async function loadFile(dir, name) {
  const p = path.join(SAMPLES, dir, name);
  if (!fs.existsSync(p))
    throw new Error(`Missing ${path.relative(ROOT, p)}. Run \`npm run samples\` first.`);
  const ext = name.slice(name.indexOf(".") + 1);
  return new File([fs.readFileSync(p)], name, { type: MIME[ext] ?? "application/octet-stream" });
}

async function main() {
  const deployment = JSON.parse(
    fs.readFileSync(path.join(ROOT, "web", "src", "abi", "EvidenceRegistry.json"), "utf8"),
  );
  const manifest = JSON.parse(fs.readFileSync(path.join(SAMPLES, "manifest.json"), "utf8"));
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");
  const [submitter, verifier] = await Promise.all(
    [SUBMITTER, VERIFIER].map((i) => provider.getSigner(i)),
  );
  const asSubmitter = new Contract(deployment.address, deployment.abi, submitter);
  const asVerifier = asSubmitter.connect(verifier);

  const [subRole, verRole] = await Promise.all([
    asSubmitter.SUBMITTER_ROLE(),
    asSubmitter.VERIFIER_ROLE(),
  ]);
  if (
    (await asSubmitter.roleOf(await submitter.getAddress())) !== subRole ||
    (await asSubmitter.roleOf(await verifier.getAddress())) !== verRole
  ) {
    throw new Error(
      "Demo roles missing: account #1 must be a Submitter and #2 a Verifier (npm run deploy seeds them).",
    );
  }

  const env = {
    date: new Date().toISOString(),
    node: process.version,
    os: `${os.type()} ${os.release()} (${os.arch()})`,
    cpu: os.cpus()[0]?.model.trim(),
    ipfs: (await nodeInfo()).AgentVersion,
    chainId: Number((await provider.getNetwork()).chainId),
    contract: `EvidenceRegistry ${await asSubmitter.VERSION()} at ${deployment.address}`,
    submitter: await submitter.getAddress(),
    verifier: await verifier.getAddress(),
  };

  const files = [];
  for (const entry of manifest.files) {
    const file = await loadFile("originals", entry.name);
    let t = performance.now();
    const fileHash = await sha256Hex(file);
    const hashMs = ms(t);
    if (!hashesEqual(fileHash, entry.sha256))
      throw new Error(`${entry.name} differs from manifest; regenerate samples.`);

    let id = await asSubmitter.idByHash(fileHash);
    const timing = { hashMs, ipfsMs: null, registerMs: null };
    if (id === 0n) {
      t = performance.now();
      const cid = await addFile(file, file.name);
      timing.ipfsMs = ms(t);
      const metadataCid = await addJson(
        buildMetadata({
          caseRef: CASE_REF,
          title: entry.name,
          description: "Synthetic sample for the tamper-detection evaluation",
          evidenceType: entry.evidenceType,
          collection: { collectedBy: "BDEPS evaluation script" },
          file,
          sha256: fileHash,
          cid,
        }),
      );
      t = performance.now();
      await (await asSubmitter.registerEvidence(fileHash, cid, metadataCid, CASE_REF)).wait();
      timing.registerMs = ms(t);
      id = await asSubmitter.idByHash(fileHash);
    }
    const record = await asSubmitter.getEvidence(id);
    const ipfsIntact = hashesEqual(await sha256Hex(await cat(record.cid)), record.fileHash);

    const checks = [];
    for (const [kind, label, expectMatch] of CHECKS) {
      const name =
        kind === "original" ? entry.name : entry.variants.find((v) => v.kind === kind).file;
      const presented = await loadFile(kind === "original" ? "originals" : "variants", name);
      const presentedHash = await sha256Hex(presented);
      const browserMatch = hashesEqual(presentedHash, record.fileHash);
      const receipt = await (await asVerifier.recordVerification(id, presentedHash)).wait();
      const event = receipt.logs
        .map((log) => asVerifier.interface.parseLog(log))
        .find((e) => e?.name === "VerificationRecorded");
      const chainMatch = event.args.matched;
      const verdict = verdictLabel(chainMatch);
      checks.push({
        kind,
        label,
        file: name,
        presentedHash,
        browserMatch,
        chainMatch,
        verdict,
        expected: verdictLabel(expectMatch),
        pass: chainMatch === expectMatch && browserMatch === chainMatch,
        txHash: receipt.hash,
        block: receipt.blockNumber,
      });
    }
    files.push({ ...entry, id: Number(id), cid: record.cid, ipfsIntact, timing, checks });
    const marks = checks.map((c) => (c.pass ? "pass" : "FAIL")).join(" ");
    console.log(
      `#${String(id).padEnd(3)} ${entry.name.padEnd(30)} ${marks}  ipfs-copy ${ipfsIntact ? "intact" : "MISMATCH"}`,
    );
  }

  const all = files.flatMap((f) => f.checks);
  const passed = all.filter((c) => c.pass).length;
  const summary = {
    checks: all.length,
    passed,
    originalsConfirmed: all.filter((c) => c.kind === "original" && c.chainMatch).length,
    variantsFlagged: all.filter((c) => c.kind !== "original" && !c.chainMatch).length,
    browserChainAgree: all.filter((c) => c.browserMatch === c.chainMatch).length,
    ipfsIntact: files.filter((f) => f.ipfsIntact).length,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(OUT_DIR, "tamper-evaluation.json"),
    JSON.stringify({ env, summary, files }, null, 2) + "\n",
  );
  fs.writeFileSync(path.join(OUT_DIR, "TAMPER_EVALUATION.md"), report(env, summary, files));

  console.log(
    `\n${passed}/${all.length} checks passed · originals confirmed ${summary.originalsConfirmed}/20 · variants flagged ${summary.variantsFlagged}/60`,
  );
  console.log("Report: docs/evaluation/TAMPER_EVALUATION.md");
  process.exitCode = passed === all.length && summary.ipfsIntact === files.length ? 0 : 1;
}

function report(env, s, files) {
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const byKind = CHECKS.map(([kind, label, expectMatch]) => {
    const list = files.map((f) => f.checks.find((c) => c.kind === kind));
    return row([label, verdictLabel(expectMatch), list.length, list.filter((c) => c.pass).length]);
  });
  const short = (h) => `\`${h.slice(0, 10)}…\``;
  const cell = (c) =>
    c.pass ? `${c.chainMatch ? "Confirmed" : "Flagged"} ✓` : `**${c.verdict} ✗**`;
  const perFile = files.map((f, i) =>
    row([
      i + 1,
      `\`${f.name}\``,
      f.evidenceType,
      formatBytes(f.size),
      `#${f.id}`,
      ...["original", "flip", "append", "remove"].map((k) =>
        cell(f.checks.find((c) => c.kind === k)),
      ),
      f.ipfsIntact ? "intact ✓" : "**mismatch ✗**",
    ]),
  );
  const hashes = files.map((f) =>
    row([`\`${f.name}\``, short(f.sha256), ...f.variants.map((v) => short(v.sha256))]),
  );
  const perf = files.map((f) =>
    row([
      `\`${f.name}\``,
      formatBytes(f.size),
      f.timing.hashMs,
      f.timing.ipfsMs ?? "reused",
      f.timing.registerMs ?? "reused",
    ]),
  );
  const result = s.passed === s.checks && s.ipfsIntact === files.length ? "**PASS**" : "**FAIL**";

  return `# Tamper-detection evaluation

> Generated by \`tools/evaluate.mjs\` on ${env.date}. Do not edit by hand; re-run \`npm run evaluate\`.

Traces to objective **O6** and success criterion **SC2** ("an unmodified file is confirmed; a file changed by even one byte is flagged as tampered"). Method: development plan §6.

## Result: ${result}

| Check | Expected verdict | Checks | Passed |
|---|---|---|---|
${byKind.join("\n")}
| **Total** | | **${s.checks}** | **${s.passed}** |

- Originals confirmed: **${s.originalsConfirmed}/20**. Modified variants flagged: **${s.variantsFlagged}/60**.
- The browser-side comparison (Web Crypto hash vs. on-chain hash) and the contract's own comparison in \`recordVerification\` agreed in **${s.browserChainAgree}/${s.checks}** checks.
- The copy stored on IPFS re-hashed to the registered SHA-256 for **${s.ipfsIntact}/${files.length}** files.
- Every verdict is recorded on-chain as a \`VerificationRecorded\` event (transaction hashes are in \`tamper-evaluation.json\`).

## Method

1. \`npm run samples\` builds 20 synthetic files covering the proposal's supported inputs (images, videos, PDF documents, office files, compressed archives; largest ${formatBytes(Math.max(...files.map((f) => f.size)))}, under the 50 MB limit) and three variants of each: one byte flipped (middle byte XOR 0xFF), one byte appended (0x00), one byte removed (last byte). Generation is deterministic; hashes are in \`data/samples/manifest.json\`.
2. Each original is hashed with the web app's SHA-256 service (Web Crypto), stored on IPFS with its metadata JSON, and registered under case \`${CASE_REF}\` by a Submitter account. Files already registered by an earlier run are reused.
3. A Verifier account presents each variant and then the original. The presented hash is sent to \`recordVerification\`; the contract compares it with the stored hash and emits the result.
4. A check passes when the on-chain verdict equals the expected verdict and the browser-side comparison agrees with it.

Scope: a rename or a metadata-only change (e.g. file timestamps) does not change the content hash and is out of scope; BDEPS guarantees content integrity.

## Environment

| Item | Value |
|---|---|
| Date | ${env.date} |
| OS / CPU | ${env.os} / ${env.cpu} |
| Node.js | ${env.node} |
| IPFS | ${env.ipfs} |
| Chain | Hardhat Network, chain ID ${env.chainId} |
| Contract | ${env.contract} |
| Submitter / Verifier | \`${env.submitter}\` / \`${env.verifier}\` |

## Results per file

| # | File | Type | Size | Evidence | Original | Flipped | Appended | Removed | IPFS copy |
|---|---|---|---|---|---|---|---|---|---|
${perFile.join("\n")}

## SHA-256 of each file and variant

Every variant differs from its original by exactly one byte, yet each hash is completely different.

| File | Original | Flipped | Appended | Removed |
|---|---|---|---|---|
${hashes.join("\n")}

## Timings (milliseconds)

Hashing uses Web Crypto in Node.js (same API as the browser). "reused" means the file was registered by an earlier run.

| File | Size | SHA-256 | IPFS add | Register (tx mined) |
|---|---|---|---|---|
${perf.join("\n")}
`;
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exitCode = 1;
});
