// Builds the custody timeline from contract events. Takes a contract instance so it can be
// used from the web app and from Node scripts alike.

export const TIMELINE_EVENTS = [
  "EvidenceRegistered",
  "CustodyTransferred",
  "EvidenceAccessed",
  "StatusChanged",
  "VerificationRecorded",
  "EvidenceArchived",
];

function toEntry(log) {
  const a = log.args;
  const base = {
    type: log.fragment.name,
    evidenceId: a.id,
    timestamp: Number(a.timestamp),
    blockNumber: log.blockNumber,
    logIndex: log.index,
    txHash: log.transactionHash,
  };
  switch (base.type) {
    case "EvidenceRegistered":
      return { ...base, actor: a.submitter, caseRef: a.caseRef };
    case "CustodyTransferred":
      return { ...base, actor: a.by, from: a.from, to: a.to, remark: a.remark };
    case "EvidenceAccessed":
      return { ...base, actor: a.actor, remark: a.remark };
    case "StatusChanged":
      return { ...base, actor: a.actor, fromStatus: Number(a.from), toStatus: Number(a.to) };
    case "VerificationRecorded":
      return { ...base, actor: a.verifier, matched: a.matched, presentedHash: a.presentedHash };
    case "EvidenceArchived":
      return { ...base, actor: a.actor, remark: a.remark };
    default:
      return base;
  }
}

function byChainOrder(a, b) {
  return a.blockNumber - b.blockNumber || a.index - b.index;
}

/** Every timeline event of one evidence item, oldest first. */
export async function fetchTimeline(contract, id, fromBlock = 0) {
  const batches = await Promise.all(
    TIMELINE_EVENTS.map((name) => contract.queryFilter(contract.filters[name](id), fromBlock)),
  );
  return batches.flat().sort(byChainOrder).map(toEntry);
}

/** Verification results across all evidence, newest first. */
export async function fetchVerifications(contract, fromBlock = 0, limit = 10) {
  const logs = await contract.queryFilter(contract.filters.VerificationRecorded(), fromBlock);
  return logs.sort(byChainOrder).reverse().slice(0, limit).map(toEntry);
}
