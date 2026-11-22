// Pure helpers for searching and summarising evidence records.

function dayStart(value) {
  return value ? new Date(`${value}T00:00:00`).getTime() / 1000 : null;
}

function dayEnd(value) {
  return value ? new Date(`${value}T23:59:59`).getTime() / 1000 : null;
}

/**
 * Filters records by free text (ID, case reference, hash or CID), status, submitter,
 * custodian and registration date range (YYYY-MM-DD strings).
 */
export function filterEvidence(records, { query, status, submitter, custodian, from, to } = {}) {
  const q = query?.trim().toLowerCase();
  const start = dayStart(from);
  const end = dayEnd(to);
  return records.filter((r) => {
    if (q) {
      const haystack = [`#${r.id}`, String(r.id), r.caseRef, r.fileHash, r.cid]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (status !== undefined && status !== "" && r.status !== Number(status)) return false;
    if (submitter && r.submitter.toLowerCase() !== submitter.toLowerCase()) return false;
    if (custodian && r.custodian.toLowerCase() !== custodian.toLowerCase()) return false;
    if (start !== null && r.registeredAt < start) return false;
    if (end !== null && r.registeredAt > end) return false;
    return true;
  });
}

/** Number of records per status index (0..4). */
export function countByStatus(records) {
  const counts = [0, 0, 0, 0, 0];
  for (const r of records) counts[r.status] += 1;
  return counts;
}

/** One row per case reference, most recently active first. */
export function groupByCase(records) {
  const cases = new Map();
  for (const r of records) {
    const c = cases.get(r.caseRef) ?? {
      caseRef: r.caseRef,
      count: 0,
      statusCounts: [0, 0, 0, 0, 0],
      firstRegisteredAt: r.registeredAt,
      lastRegisteredAt: r.registeredAt,
      submitters: new Set(),
    };
    c.count += 1;
    c.statusCounts[r.status] += 1;
    c.firstRegisteredAt = Math.min(c.firstRegisteredAt, r.registeredAt);
    c.lastRegisteredAt = Math.max(c.lastRegisteredAt, r.registeredAt);
    c.submitters.add(r.submitter.toLowerCase());
    cases.set(r.caseRef, c);
  }
  return [...cases.values()].sort((a, b) => b.lastRegisteredAt - a.lastRegisteredAt);
}
