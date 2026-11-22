import { expect } from "chai";
import { countByStatus, filterEvidence, groupByCase } from "../../web/src/utils/filters.js";

const A = "0x00000000000000000000000000000000000000aa";
const B = "0x00000000000000000000000000000000000000bb";
const ts = (iso) => Math.floor(new Date(iso).getTime() / 1000);
const ids = (list) => list.map((r) => r.id);

const records = [
  {
    id: 1n,
    caseRef: "CASE-001",
    status: 0,
    submitter: A,
    custodian: A,
    registeredAt: ts("2026-11-01T10:00:00"),
    fileHash: "0xabc111",
    cid: "bafyone",
  },
  {
    id: 2n,
    caseRef: "CASE-001",
    status: 2,
    submitter: B,
    custodian: A,
    registeredAt: ts("2026-11-05T10:00:00"),
    fileHash: "0xdef222",
    cid: "bafytwo",
  },
  {
    id: 3n,
    caseRef: "CASE-002",
    status: 3,
    submitter: A,
    custodian: B,
    registeredAt: ts("2026-11-10T10:00:00"),
    fileHash: "0x999333",
    cid: "bafythree",
  },
];

describe("filterEvidence [O7][C8]", function () {
  it("returns everything without filters", function () {
    expect(filterEvidence(records)).to.have.length(3);
  });

  it("searches case reference, ID, hash and CID, case-insensitively", function () {
    expect(ids(filterEvidence(records, { query: "case-002" }))).to.deep.equal([3n]);
    expect(ids(filterEvidence(records, { query: "#2" }))).to.deep.equal([2n]);
    expect(ids(filterEvidence(records, { query: "DEF222" }))).to.deep.equal([2n]);
    expect(ids(filterEvidence(records, { query: "bafythree" }))).to.deep.equal([3n]);
  });

  it("filters by status, including status 0", function () {
    expect(ids(filterEvidence(records, { status: "0" }))).to.deep.equal([1n]);
    expect(ids(filterEvidence(records, { status: 3 }))).to.deep.equal([3n]);
  });

  it("filters by submitter and custodian regardless of address case", function () {
    expect(
      ids(filterEvidence(records, { submitter: "0x00000000000000000000000000000000000000AA" })),
    ).to.deep.equal([1n, 3n]);
    expect(ids(filterEvidence(records, { custodian: B }))).to.deep.equal([3n]);
  });

  it("filters by an inclusive registration date range", function () {
    expect(ids(filterEvidence(records, { from: "2026-11-05" }))).to.deep.equal([2n, 3n]);
    expect(ids(filterEvidence(records, { to: "2026-11-05" }))).to.deep.equal([1n, 2n]);
    expect(ids(filterEvidence(records, { from: "2026-11-02", to: "2026-11-09" }))).to.deep.equal([
      2n,
    ]);
  });

  it("combines filters", function () {
    expect(ids(filterEvidence(records, { query: "CASE-001", submitter: B }))).to.deep.equal([2n]);
  });
});

describe("countByStatus", function () {
  it("counts each of the five states", function () {
    expect(countByStatus(records)).to.deep.equal([1, 0, 1, 1, 0]);
  });
});

describe("groupByCase", function () {
  it("groups records per case, most recently active first", function () {
    const cases = groupByCase(records);
    expect(cases.map((c) => c.caseRef)).to.deep.equal(["CASE-002", "CASE-001"]);
    const c1 = cases[1];
    expect(c1.count).to.equal(2);
    expect(c1.statusCounts).to.deep.equal([1, 0, 1, 0, 0]);
    expect(c1.submitters.size).to.equal(2);
    expect(c1.firstRegisteredAt).to.equal(records[0].registeredAt);
    expect(c1.lastRegisteredAt).to.equal(records[1].registeredAt);
  });
});
