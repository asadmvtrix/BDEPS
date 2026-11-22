import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countByStatus, filterEvidence, groupByCase } from "../../web/src/utils/filters.js";

const A = "0x00000000000000000000000000000000000000aa";
const B = "0x00000000000000000000000000000000000000bb";
const ts = (iso) => Math.floor(new Date(iso).getTime() / 1000);

const records = [
  { id: 1n, caseRef: "CASE-001", status: 0, submitter: A, custodian: A, registeredAt: ts("2026-11-01T10:00:00"), fileHash: "0xabc111", cid: "bafyone" },
  { id: 2n, caseRef: "CASE-001", status: 2, submitter: B, custodian: A, registeredAt: ts("2026-11-05T10:00:00"), fileHash: "0xdef222", cid: "bafytwo" },
  { id: 3n, caseRef: "CASE-002", status: 3, submitter: A, custodian: B, registeredAt: ts("2026-11-10T10:00:00"), fileHash: "0x999333", cid: "bafythree" },
];

describe("filterEvidence", () => {
  it("returns everything without filters", () => {
    assert.equal(filterEvidence(records).length, 3);
  });

  it("searches case reference, ID, hash and CID, case-insensitively", () => {
    assert.deepEqual(filterEvidence(records, { query: "case-002" }).map((r) => r.id), [3n]);
    assert.deepEqual(filterEvidence(records, { query: "#2" }).map((r) => r.id), [2n]);
    assert.deepEqual(filterEvidence(records, { query: "DEF222" }).map((r) => r.id), [2n]);
    assert.deepEqual(filterEvidence(records, { query: "bafythree" }).map((r) => r.id), [3n]);
  });

  it("filters by status, including status 0", () => {
    assert.deepEqual(filterEvidence(records, { status: "0" }).map((r) => r.id), [1n]);
    assert.deepEqual(filterEvidence(records, { status: 3 }).map((r) => r.id), [3n]);
  });

  it("filters by submitter and custodian regardless of address case", () => {
    assert.deepEqual(filterEvidence(records, { submitter: A.toUpperCase().replace("0X", "0x") }).map((r) => r.id), [1n, 3n]);
    assert.deepEqual(filterEvidence(records, { custodian: B }).map((r) => r.id), [3n]);
  });

  it("filters by inclusive registration date range", () => {
    assert.deepEqual(filterEvidence(records, { from: "2026-11-05" }).map((r) => r.id), [2n, 3n]);
    assert.deepEqual(filterEvidence(records, { to: "2026-11-05" }).map((r) => r.id), [1n, 2n]);
    assert.deepEqual(filterEvidence(records, { from: "2026-11-02", to: "2026-11-09" }).map((r) => r.id), [2n]);
  });

  it("combines filters", () => {
    assert.deepEqual(filterEvidence(records, { query: "CASE-001", submitter: B }).map((r) => r.id), [2n]);
  });
});

describe("countByStatus", () => {
  it("counts each of the five states", () => {
    assert.deepEqual(countByStatus(records), [1, 0, 1, 1, 0]);
  });
});

describe("groupByCase", () => {
  it("groups records per case, most recently active first", () => {
    const cases = groupByCase(records);
    assert.deepEqual(cases.map((c) => c.caseRef), ["CASE-002", "CASE-001"]);
    const c1 = cases[1];
    assert.equal(c1.count, 2);
    assert.deepEqual(c1.statusCounts, [1, 0, 1, 0, 0]);
    assert.equal(c1.submitters.size, 2);
    assert.equal(c1.firstRegisteredAt, records[0].registeredAt);
    assert.equal(c1.lastRegisteredAt, records[1].registeredAt);
  });
});
