import { buildMetadata } from "../utils/metadata.js";
import { validateSubmission } from "../utils/validation.js";
import { readContract, writeContract } from "./contract.js";
import { hashesEqual, sha256Hex } from "./hash.js";
import { addFile, addJson, cat } from "./ipfs.js";

export const SUBMIT_STEPS = [
  ["hash", "Computing SHA-256 fingerprint"],
  ["check", "Checking for duplicates on-chain"],
  ["ipfs-file", "Storing file on IPFS"],
  ["ipfs-meta", "Storing metadata on IPFS"],
  ["sign", "Waiting for MetaMask signature"],
  ["confirm", "Waiting for block confirmation"],
];

export { validateSubmission };

function toRecord(id, e) {
  return {
    id: BigInt(id),
    fileHash: e.fileHash,
    cid: e.cid,
    metadataCid: e.metadataCid,
    caseRef: e.caseRef,
    submitter: e.submitter,
    custodian: e.custodian,
    registeredAt: Number(e.registeredAt),
    status: Number(e.status),
  };
}

/** Full submission pipeline: hash → duplicate check → IPFS → on-chain record. */
export async function submitEvidence(form, onStep = () => {}) {
  const problem = validateSubmission(form);
  if (problem) throw new Error(problem);
  const { file } = form;
  const caseRef = form.caseRef.trim();

  onStep("hash");
  const fileHash = await sha256Hex(file);

  onStep("check");
  const existing = await readContract().idByHash(fileHash);
  if (existing !== 0n) throw new Error(`This exact file is already registered as evidence #${existing}.`);

  onStep("ipfs-file");
  const cid = await addFile(file, file.name);

  onStep("ipfs-meta");
  const metadata = buildMetadata({ ...form, caseRef, title: form.title.trim(), file, sha256: fileHash, cid });
  const metadataCid = await addJson(metadata);

  onStep("sign");
  const registry = await writeContract();
  const tx = await registry.registerEvidence(fileHash, cid, metadataCid, caseRef);

  onStep("confirm");
  const receipt = await tx.wait();
  const event = receipt.logs
    .map((log) => {
      try {
        return registry.interface.parseLog(log);
      } catch {
        return null;
      }
    })
    .find((log) => log?.name === "EvidenceRegistered");

  return {
    id: event.args.id,
    fileHash,
    cid,
    metadataCid,
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
  };
}

export async function getEvidence(id) {
  return toRecord(id, await readContract().getEvidence(id));
}

export async function evidenceCount() {
  return Number(await readContract().evidenceCount());
}

/** All evidence records, newest first. */
export async function listEvidence() {
  const c = readContract();
  const count = Number(await c.evidenceCount());
  const ids = Array.from({ length: count }, (_, i) => count - i);
  const records = await Promise.all(ids.map((id) => c.getEvidence(id)));
  return records.map((e, i) => toRecord(ids[i], e));
}

/** Metadata JSON stored on IPFS for a record (null if unavailable). */
export async function getMetadata(record) {
  if (!record.metadataCid) return null;
  return JSON.parse(await (await cat(record.metadataCid)).text());
}

/** Re-hashes a presented file (or the stored IPFS copy) and compares with the on-chain hash. */
export async function checkIntegrity(id, file) {
  const record = await getEvidence(id);
  const source = file ?? (await cat(record.cid));
  const computedHash = await sha256Hex(source);
  return { record, computedHash, matched: hashesEqual(computedHash, record.fileHash) };
}
