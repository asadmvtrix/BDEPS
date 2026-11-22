// End-to-end check of the evidence slice against the running local stack (npm run dev).
// Uses the same hash, IPFS and metadata modules as the web app; signs with Hardhat account #1.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Contract, JsonRpcProvider } from "ethers";
import { hashesEqual, sha256Hex } from "../../web/src/services/hash.js";
import { addFile, addJson, cat } from "../../web/src/services/ipfs.js";
import { buildMetadata } from "../../web/src/utils/metadata.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const deployment = JSON.parse(
  fs.readFileSync(path.join(ROOT, "web", "src", "abi", "EvidenceRegistry.json"), "utf8"),
);

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

async function main() {
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");
  const signer = await provider.getSigner(1);
  const registry = new Contract(deployment.address, deployment.abi, signer);

  const bytes = new TextEncoder().encode(`BDEPS synthetic evidence ${Date.now()} ${Math.random()}`);
  const file = new File([bytes], "sample-evidence.txt", { type: "text/plain" });

  const fileHash = await sha256Hex(file);
  const cid = await addFile(file, file.name);
  const metadataCid = await addJson(
    buildMetadata({ caseRef: "CASE-E2E", title: "E2E sample", file, sha256: fileHash, cid }),
  );
  const receipt = await (await registry.registerEvidence(fileHash, cid, metadataCid, "CASE-E2E")).wait();
  const id = await registry.idByHash(fileHash);
  const record = await registry.getEvidence(id);

  check("SC1 record on-chain: hash, CID, submitter, time", 
    record.fileHash === fileHash && record.cid === cid &&
      record.submitter === (await signer.getAddress()) && record.registeredAt > 0n,
    `evidence #${id}, block ${receipt.blockNumber}`);

  const stored = await cat(cid);
  check("SC1 file retrievable from IPFS by CID", hashesEqual(await sha256Hex(stored), fileHash), cid);

  const meta = JSON.parse(await (await cat(metadataCid)).text());
  check("Metadata JSON on IPFS references file hash and CID", meta.file.sha256 === fileHash && meta.file.cid === cid);

  check("SC2 unmodified file -> Integrity Confirmed", hashesEqual(await sha256Hex(file), record.fileHash));

  const tampered = new Uint8Array(bytes);
  tampered[0] ^= 0x01;
  check("SC2 one-byte modified file -> Tampering Detected",
    !hashesEqual(await sha256Hex(new Blob([tampered])), record.fileHash));

  let duplicateRejected = false;
  try {
    await registry.registerEvidence(fileHash, cid, metadataCid, "CASE-E2E-DUP");
  } catch (err) {
    duplicateRejected = registry.interface.parseError(err.data)?.name === "DuplicateHash";
  }
  check("SC5 duplicate hash rejected by contract", duplicateRejected);

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
