// P3 exit check: a 50 MB file goes through hash → IPFS → chain; anything larger is rejected.
// Requires the local stack (npm run dev). Signs with Hardhat account #3 (Submitter).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Contract, JsonRpcProvider } from "ethers";
import { MAX_FILE_BYTES } from "../../web/src/utils/config.js";
import { hashesEqual, sha256Hex } from "../../web/src/services/hash.js";
import { addFile, cat } from "../../web/src/services/ipfs.js";
import { validateSubmission } from "../../web/src/utils/validation.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const deployment = JSON.parse(
  fs.readFileSync(path.join(ROOT, "web", "src", "abi", "EvidenceRegistry.json"), "utf8"),
);

function syntheticFile(size, name) {
  const data = new Uint8Array(size);
  for (let i = 0; i < size; i += 65536)
    crypto.getRandomValues(data.subarray(i, Math.min(i + 65536, size)));
  return new File([data], name, { type: "application/octet-stream" });
}

async function timed(label, fn) {
  const t = performance.now();
  const value = await fn();
  console.log(`  ${label}: ${((performance.now() - t) / 1000).toFixed(2)} s`);
  return value;
}

let failed = 0;
const check = (name, ok) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
};

const tooBig = syntheticFile(MAX_FILE_BYTES + 1, "too-big.bin");
check(
  "51st MB rejected by submission validation",
  validateSubmission({ file: tooBig, caseRef: "C", title: "T" }) ===
    "Files larger than 50 MB are not accepted.",
);

const file = syntheticFile(MAX_FILE_BYTES, "fifty-mb.bin");
check(
  "exactly 50 MB accepted by submission validation",
  validateSubmission({ file, caseRef: "C", title: "T" }) === null,
);

console.log("50 MB pipeline timings:");
const fileHash = await timed("SHA-256 (Web Crypto)", () => sha256Hex(file));
const cid = await timed("IPFS add", () => addFile(file, file.name));
const registry = new Contract(
  deployment.address,
  deployment.abi,
  await new JsonRpcProvider("http://127.0.0.1:8545").getSigner(3),
);
await timed("on-chain registration", async () =>
  (await registry.registerEvidence(fileHash, cid, "", "CASE-LARGE")).wait(),
);
const back = await timed("IPFS cat + re-hash", async () => sha256Hex(await cat(cid)));

check("50 MB file registered on-chain", (await registry.idByHash(fileHash)) > 0n);
check("50 MB file retrieved from IPFS is identical", hashesEqual(back, fileHash));

console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exitCode = failed ? 1 : 0;
