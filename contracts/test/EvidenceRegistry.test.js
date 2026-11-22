const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const sha = (text) => ethers.sha256(ethers.toUtf8Bytes(text));
const CID = "bafkreigh2akiscaildcqabsyg3dfr6chu3fgpregiymsck7e7aqa4s52zy";
const META = "bafkreidummymetadatacid0000000000000000000000000000000000";

describe("EvidenceRegistry", function () {
  async function deploy() {
    const [deployer, submitter, other] = await ethers.getSigners();
    const registry = await ethers.deployContract("EvidenceRegistry");
    return { registry, deployer, submitter, other };
  }

  describe("registerEvidence", function () {
    it("stores hash, CID, metadata CID, case, submitter, custodian, time and status [O3][SC1]", async function () {
      const { registry, submitter } = await loadFixture(deploy);
      const hash = sha("evidence-1");

      await registry.connect(submitter).registerEvidence(hash, CID, META, "CASE-001");
      const ts = await time.latest();
      const e = await registry.getEvidence(1);

      expect(e.fileHash).to.equal(hash);
      expect(e.cid).to.equal(CID);
      expect(e.metadataCid).to.equal(META);
      expect(e.caseRef).to.equal("CASE-001");
      expect(e.submitter).to.equal(submitter.address);
      expect(e.custodian).to.equal(submitter.address);
      expect(e.registeredAt).to.equal(ts);
      expect(e.status).to.equal(0n);
      expect(await registry.evidenceCount()).to.equal(1n);
      expect(await registry.idByHash(hash)).to.equal(1n);
    });

    it("emits EvidenceRegistered with actor and timestamp [O4]", async function () {
      const { registry, submitter } = await loadFixture(deploy);
      const hash = sha("evidence-1");
      const tx = registry.connect(submitter).registerEvidence(hash, CID, META, "CASE-001");
      await expect(tx)
        .to.emit(registry, "EvidenceRegistered")
        .withArgs(1n, hash, submitter.address, "CASE-001", CID, META, (t) => t > 0n);
    });

    it("assigns sequential IDs starting at 1", async function () {
      const { registry, submitter } = await loadFixture(deploy);
      await registry.connect(submitter).registerEvidence(sha("a"), CID, META, "C");
      await registry.connect(submitter).registerEvidence(sha("b"), CID, META, "C");
      expect(await registry.idByHash(sha("a"))).to.equal(1n);
      expect(await registry.idByHash(sha("b"))).to.equal(2n);
    });

    it("rejects a duplicate hash, from any account [O5][SC5]", async function () {
      const { registry, submitter, other } = await loadFixture(deploy);
      const hash = sha("evidence-1");
      await registry.connect(submitter).registerEvidence(hash, CID, META, "CASE-001");

      await expect(registry.connect(submitter).registerEvidence(hash, CID, META, "CASE-002"))
        .to.be.revertedWithCustomError(registry, "DuplicateHash")
        .withArgs(1n);
      await expect(
        registry.connect(other).registerEvidence(hash, "otherCid", META, "CASE-003"),
      ).to.be.revertedWithCustomError(registry, "DuplicateHash");
      expect(await registry.evidenceCount()).to.equal(1n);
    });

    it("rejects an empty hash", async function () {
      const { registry, submitter } = await loadFixture(deploy);
      await expect(
        registry.connect(submitter).registerEvidence(ethers.ZeroHash, CID, META, "C"),
      ).to.be.revertedWithCustomError(registry, "EmptyHash");
    });

    it("rejects an empty CID", async function () {
      const { registry, submitter } = await loadFixture(deploy);
      await expect(
        registry.connect(submitter).registerEvidence(sha("x"), "", META, "C"),
      ).to.be.revertedWithCustomError(registry, "EmptyCid");
    });
  });

  describe("getEvidence", function () {
    it("reverts for ID 0 and for unknown IDs", async function () {
      const { registry } = await loadFixture(deploy);
      await expect(registry.getEvidence(0))
        .to.be.revertedWithCustomError(registry, "UnknownEvidence")
        .withArgs(0n);
      await expect(registry.getEvidence(1))
        .to.be.revertedWithCustomError(registry, "UnknownEvidence")
        .withArgs(1n);
    });
  });

  describe("append-only guarantee [SC6]", function () {
    it("exposes no function that edits or deletes evidence", async function () {
      const { registry } = await loadFixture(deploy);
      const mutating = registry.interface.fragments
        .filter((f) => f.type === "function" && !["view", "pure"].includes(f.stateMutability))
        .map((f) => f.name);
      expect(mutating).to.deep.equal(["registerEvidence"]);
    });
  });
});
