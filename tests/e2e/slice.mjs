// End-to-end check against the running local stack (npm run dev, which also seeds demo users).
// Uses the same hash, IPFS and metadata modules as the web app.
// Accounts: #1 Submitter, #2 Verifier, #5 no role (see contracts/scripts/seed.js).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Contract, JsonRpcProvider } from "ethers";
import { hashesEqual, sha256Hex } from "../../web/src/services/hash.js";
import { addFile, addJson, cat } from "../../web/src/services/ipfs.js";
import { buildMetadata } from "../../web/src/utils/metadata.js";
import { fetchTimeline } from "../../web/src/services/timeline.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const deployment = JSON.parse(
  fs.readFileSync(path.join(ROOT, "web", "src", "abi", "EvidenceRegistry.json"), "utf8"),
);

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

async function revertName(registry, promise) {
  try {
    await promise;
    return null;
  } catch (err) {
    return registry.interface.parseError(err.data)?.name ?? `unknown: ${err.shortMessage}`;
  }
}

async function main() {
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");
  const [submitter, verifier, outsider] = await Promise.all(
    [1, 2, 5].map((i) => provider.getSigner(i)),
  );
  const asSubmitter = new Contract(deployment.address, deployment.abi, submitter);
  const asVerifier = asSubmitter.connect(verifier);
  const asOutsider = asSubmitter.connect(outsider);

  const bytes = new TextEncoder().encode(`BDEPS synthetic evidence ${Date.now()} ${Math.random()}`);
  const file = new File([bytes], "sample-evidence.txt", { type: "text/plain" });

  // Scenario 1: submit
  const fileHash = await sha256Hex(file);
  const cid = await addFile(file, file.name);
  const metadataCid = await addJson(
    buildMetadata({ caseRef: "CASE-E2E", title: "E2E sample", file, sha256: fileHash, cid }),
  );
  const receipt = await (
    await asSubmitter.registerEvidence(fileHash, cid, metadataCid, "CASE-E2E")
  ).wait();
  const id = await asSubmitter.idByHash(fileHash);
  const record = await asSubmitter.getEvidence(id);
  check(
    "SC1 record on-chain: hash, CID, submitter, time",
    record.fileHash === fileHash &&
      record.cid === cid &&
      record.submitter === (await submitter.getAddress()) &&
      record.registeredAt > 0n,
    `evidence #${id}, block ${receipt.blockNumber}`,
  );
  check(
    "SC1 file retrievable from IPFS by CID",
    hashesEqual(await sha256Hex(await cat(cid)), fileHash),
    cid,
  );
  const meta = JSON.parse(await (await cat(metadataCid)).text());
  check(
    "Metadata JSON on IPFS references file hash and CID",
    meta.file.sha256 === fileHash && meta.file.cid === cid,
  );

  // Scenario 2: custody
  await (await asSubmitter.logAccess(id, "reviewed before handover")).wait();
  await (
    await asSubmitter.transferCustody(id, await verifier.getAddress(), "to forensic lab")
  ).wait();
  await (await asVerifier.beginAnalysis(id)).wait();
  check(
    "Custody moved to Verifier, status Under Analysis",
    (await asSubmitter.getEvidence(id)).custodian === (await verifier.getAddress()) &&
      (await asSubmitter.getEvidence(id)).status === 1n,
  );

  // Scenario 3: tamper
  const tampered = new Uint8Array(bytes);
  tampered[0] ^= 0x01;
  const tamperedHash = await sha256Hex(new Blob([tampered]));
  await (await asVerifier.recordVerification(id, tamperedHash)).wait();
  check(
    "SC2 one-byte modified file -> Tampering Detected, status Flagged",
    !hashesEqual(tamperedHash, fileHash) && (await asSubmitter.getEvidence(id)).status === 3n,
  );
  await (await asVerifier.recordVerification(id, await sha256Hex(file))).wait();
  check(
    "SC2 original file -> Integrity Confirmed, status Verified",
    (await asSubmitter.getEvidence(id)).status === 2n,
  );

  // Scenario 4: unauthorized
  const other = await sha256Hex(new Blob([`other ${Date.now()}`]));
  check(
    "SC4 account without role cannot submit",
    (await revertName(asSubmitter, asOutsider.registerEvidence(other, cid, metadataCid, "X"))) ===
      "AccessControlUnauthorizedAccount",
  );
  check(
    "SC4 Submitter cannot record a verification",
    (await revertName(asSubmitter, asSubmitter.recordVerification(id, fileHash))) ===
      "AccessControlUnauthorizedAccount",
  );
  check(
    "SC4 account without role cannot log access",
    (await revertName(asSubmitter, asOutsider.logAccess(id, "x"))) === "UserNotActive",
  );
  check(
    "SC5 duplicate hash rejected by contract",
    (await revertName(
      asSubmitter,
      asSubmitter.registerEvidence(fileHash, cid, metadataCid, "DUP"),
    )) === "DuplicateHash",
  );

  // Timeline (same builder the web app uses)
  const timeline = await fetchTimeline(asSubmitter, id, deployment.deployBlock ?? 0);
  const expected = [
    "EvidenceRegistered",
    "EvidenceAccessed",
    "CustodyTransferred",
    "StatusChanged",
    "VerificationRecorded",
    "StatusChanged",
    "VerificationRecorded",
    "StatusChanged",
  ];
  check(
    "SC3 timeline lists registration, access, transfer, status and verification in chain order",
    JSON.stringify(timeline.map((e) => e.type)) === JSON.stringify(expected),
    `${timeline.length} events`,
  );
  check(
    "SC3 every timeline entry has an actor and a timestamp",
    timeline.every((e) => /^0x[0-9a-fA-F]{40}$/.test(e.actor) && e.timestamp > 0),
  );
  const verifs = timeline.filter((e) => e.type === "VerificationRecorded").map((e) => e.matched);
  check(
    "Timeline keeps both verification results (tampered, then original)",
    JSON.stringify(verifs) === "[false,true]",
  );

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
