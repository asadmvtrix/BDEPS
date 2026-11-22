const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

const ADMIN = ethers.ZeroHash;
const SUBMITTER = ethers.id("SUBMITTER_ROLE");
const VERIFIER = ethers.id("VERIFIER_ROLE");
const Status = { Registered: 0n, UnderAnalysis: 1n, Verified: 2n, Flagged: 3n, Archived: 4n };

const sha = (text) => ethers.sha256(ethers.toUtf8Bytes(text));
const CID = "bafkreigh2akiscaildcqabsyg3dfr6chu3fgpregiymsck7e7aqa4s52zy";
const META = "bafkreimetadata000000000000000000000000000000000000000000";
const HASH = sha("evidence-1");

describe("EvidenceRegistry", function () {
  async function deploy() {
    const [admin, officer, analyst, officer2, outsider, admin2] = await ethers.getSigners();
    const registry = await ethers.deployContract("EvidenceRegistry", ["System Administrator"]);
    await registry.registerUser(officer.address, "Officer A", SUBMITTER);
    await registry.registerUser(analyst.address, "Analyst B", VERIFIER);
    await registry.registerUser(officer2.address, "Officer C", SUBMITTER);
    return { registry, admin, officer, analyst, officer2, outsider, admin2 };
  }

  async function withEvidence() {
    const ctx = await deploy();
    await ctx.registry.connect(ctx.officer).registerEvidence(HASH, CID, META, "CASE-001");
    return ctx;
  }

  async function withAnalystCustody() {
    const ctx = await withEvidence();
    await ctx.registry.connect(ctx.officer).transferCustody(1, ctx.analyst.address, "to lab");
    return ctx;
  }

  async function withVerified() {
    const ctx = await withAnalystCustody();
    await ctx.registry.connect(ctx.analyst).recordVerification(1, HASH);
    return ctx;
  }

  const unauthorized = (registry, tx, account, role) =>
    expect(tx)
      .to.be.revertedWithCustomError(registry, "AccessControlUnauthorizedAccount")
      .withArgs(account.address, role);

  // ---------------------------------------------------------------------------
  describe("deployment", function () {
    it("makes the deployer the only active Administrator", async function () {
      const { registry, admin } = await loadFixture(deploy);
      expect(await registry.VERSION()).to.equal("1.0.0-p2");
      expect(await registry.hasRole(ADMIN, admin.address)).to.equal(true);
      expect(await registry.roleOf(admin.address)).to.equal(ADMIN);
      expect(await registry.activeAdministrators()).to.equal(1n);
      const u = await registry.getUser(admin.address);
      expect(u.displayName).to.equal("System Administrator");
      expect(u.active).to.equal(true);
    });

    it("rejects an empty administrator name", async function () {
      const factory = await ethers.getContractFactory("EvidenceRegistry");
      await expect(factory.deploy("")).to.be.revertedWithCustomError(factory, "EmptyName");
    });
  });

  // ---------------------------------------------------------------------------
  describe("user registry [O1][C1]", function () {
    it("registerUser stores the profile, grants the role and emits UserRegistered", async function () {
      const { registry, admin, outsider } = await loadFixture(deploy);
      await expect(registry.registerUser(outsider.address, "Analyst D", VERIFIER))
        .to.emit(registry, "UserRegistered")
        .withArgs(outsider.address, "Analyst D", VERIFIER, admin.address, anyValue);
      const u = await registry.getUser(outsider.address);
      expect(u.displayName).to.equal("Analyst D");
      expect(u.role).to.equal(VERIFIER);
      expect(u.active).to.equal(true);
      expect(await registry.hasRole(VERIFIER, outsider.address)).to.equal(true);
      expect(await registry.userAddresses()).to.include(outsider.address);
    });

    it("only an Administrator can register users [SC4]", async function () {
      const { registry, officer, analyst, outsider } = await loadFixture(deploy);
      for (const caller of [officer, analyst, outsider]) {
        await unauthorized(
          registry,
          registry.connect(caller).registerUser(outsider.address, "X", SUBMITTER),
          caller,
          ADMIN,
        );
      }
    });

    it("rejects invalid role, empty name, zero address and already-active users", async function () {
      const { registry, officer, outsider } = await loadFixture(deploy);
      const bogus = ethers.id("BOGUS_ROLE");
      await expect(registry.registerUser(outsider.address, "X", bogus))
        .to.be.revertedWithCustomError(registry, "InvalidRole")
        .withArgs(bogus);
      await expect(
        registry.registerUser(outsider.address, "", SUBMITTER),
      ).to.be.revertedWithCustomError(registry, "EmptyName");
      await expect(registry.registerUser(ethers.ZeroAddress, "X", SUBMITTER))
        .to.be.revertedWithCustomError(registry, "InvalidRecipient")
        .withArgs(ethers.ZeroAddress);
      await expect(registry.registerUser(officer.address, "Again", VERIFIER))
        .to.be.revertedWithCustomError(registry, "UserAlreadyActive")
        .withArgs(officer.address);
    });

    it("re-activates a deactivated user without duplicating the user list", async function () {
      const { registry, officer } = await loadFixture(deploy);
      const before = (await registry.userAddresses()).length;
      await registry.deactivateUser(officer.address);
      await registry.registerUser(officer.address, "Officer A (new device)", VERIFIER);
      expect((await registry.userAddresses()).length).to.equal(before);
      expect(await registry.roleOf(officer.address)).to.equal(VERIFIER);
      expect(await registry.hasRole(SUBMITTER, officer.address)).to.equal(false);
    });

    it("changeUserRole swaps the role and emits UserRoleChanged", async function () {
      const { registry, admin, officer } = await loadFixture(deploy);
      await expect(registry.changeUserRole(officer.address, VERIFIER))
        .to.emit(registry, "UserRoleChanged")
        .withArgs(officer.address, SUBMITTER, VERIFIER, admin.address, anyValue);
      expect(await registry.hasRole(SUBMITTER, officer.address)).to.equal(false);
      expect(await registry.hasRole(VERIFIER, officer.address)).to.equal(true);
    });

    it("changeUserRole to the same role is a no-op", async function () {
      const { registry, officer } = await loadFixture(deploy);
      await expect(registry.changeUserRole(officer.address, SUBMITTER)).not.to.emit(
        registry,
        "UserRoleChanged",
      );
    });

    it("changeUserRole rejects inactive users, invalid roles and non-admins", async function () {
      const { registry, officer, outsider } = await loadFixture(deploy);
      await expect(registry.changeUserRole(outsider.address, VERIFIER))
        .to.be.revertedWithCustomError(registry, "UserNotActive")
        .withArgs(outsider.address);
      await expect(
        registry.changeUserRole(officer.address, ethers.id("X")),
      ).to.be.revertedWithCustomError(registry, "InvalidRole");
      await unauthorized(
        registry,
        registry.connect(officer).changeUserRole(officer.address, ADMIN),
        officer,
        ADMIN,
      );
    });

    it("never leaves the system without an Administrator", async function () {
      const { registry, admin, admin2 } = await loadFixture(deploy);
      await expect(registry.changeUserRole(admin.address, SUBMITTER)).to.be.revertedWithCustomError(
        registry,
        "LastAdministrator",
      );
      await expect(registry.deactivateUser(admin.address)).to.be.revertedWithCustomError(
        registry,
        "LastAdministrator",
      );

      await registry.registerUser(admin2.address, "Second Admin", ADMIN);
      expect(await registry.activeAdministrators()).to.equal(2n);
      await registry.connect(admin2).changeUserRole(admin.address, VERIFIER);
      expect(await registry.activeAdministrators()).to.equal(1n);
      await expect(
        registry.connect(admin2).deactivateUser(admin2.address),
      ).to.be.revertedWithCustomError(registry, "LastAdministrator");
    });

    it("promoting a user to Administrator increases the admin count", async function () {
      const { registry, officer } = await loadFixture(deploy);
      await registry.changeUserRole(officer.address, ADMIN);
      expect(await registry.activeAdministrators()).to.equal(2n);
    });

    it("deactivateUser revokes the role, keeps the profile and emits UserDeactivated", async function () {
      const { registry, admin, officer } = await loadFixture(deploy);
      await expect(registry.deactivateUser(officer.address))
        .to.emit(registry, "UserDeactivated")
        .withArgs(officer.address, admin.address, anyValue);
      expect(await registry.hasRole(SUBMITTER, officer.address)).to.equal(false);
      expect(await registry.roleOf(officer.address)).to.equal(ethers.ZeroHash);
      const u = await registry.getUser(officer.address);
      expect(u.displayName).to.equal("Officer A");
      expect(u.active).to.equal(false);
    });

    it("deactivateUser can remove a second Administrator", async function () {
      const { registry, admin2 } = await loadFixture(deploy);
      await registry.registerUser(admin2.address, "Second Admin", ADMIN);
      await registry.deactivateUser(admin2.address);
      expect(await registry.activeAdministrators()).to.equal(1n);
    });

    it("deactivateUser rejects inactive users and non-admins", async function () {
      const { registry, officer, outsider } = await loadFixture(deploy);
      await expect(registry.deactivateUser(outsider.address)).to.be.revertedWithCustomError(
        registry,
        "UserNotActive",
      );
      await unauthorized(
        registry,
        registry.connect(officer).deactivateUser(officer.address),
        officer,
        ADMIN,
      );
    });

    it("blocks direct grantRole / revokeRole / renounceRole, even for the Administrator", async function () {
      const { registry, admin, outsider } = await loadFixture(deploy);
      await expect(registry.grantRole(SUBMITTER, outsider.address)).to.be.revertedWithCustomError(
        registry,
        "UseUserRegistry",
      );
      await expect(registry.revokeRole(ADMIN, admin.address)).to.be.revertedWithCustomError(
        registry,
        "UseUserRegistry",
      );
      await expect(registry.renounceRole(ADMIN, admin.address)).to.be.revertedWithCustomError(
        registry,
        "UseUserRegistry",
      );
    });
  });

  // ---------------------------------------------------------------------------
  describe("registerEvidence [O2][O3][C5]", function () {
    it("stores hash, CIDs, case, submitter, custodian, time and status [SC1]", async function () {
      const { registry, officer } = await loadFixture(deploy);
      await registry.connect(officer).registerEvidence(HASH, CID, META, "CASE-001");
      const ts = await time.latest();
      const e = await registry.getEvidence(1);
      expect(e.fileHash).to.equal(HASH);
      expect(e.cid).to.equal(CID);
      expect(e.metadataCid).to.equal(META);
      expect(e.caseRef).to.equal("CASE-001");
      expect(e.submitter).to.equal(officer.address);
      expect(e.custodian).to.equal(officer.address);
      expect(e.registeredAt).to.equal(ts);
      expect(e.status).to.equal(Status.Registered);
      expect(await registry.evidenceCount()).to.equal(1n);
      expect(await registry.idByHash(HASH)).to.equal(1n);
    });

    it("emits EvidenceRegistered with actor and timestamp [O4]", async function () {
      const { registry, officer } = await loadFixture(deploy);
      await expect(registry.connect(officer).registerEvidence(HASH, CID, META, "CASE-001"))
        .to.emit(registry, "EvidenceRegistered")
        .withArgs(1n, HASH, officer.address, "CASE-001", CID, META, anyValue);
    });

    it("assigns sequential IDs starting at 1", async function () {
      const { registry, officer, officer2 } = await loadFixture(deploy);
      await registry.connect(officer).registerEvidence(sha("a"), CID, META, "C");
      await registry.connect(officer2).registerEvidence(sha("b"), CID, META, "C");
      expect(await registry.idByHash(sha("a"))).to.equal(1n);
      expect(await registry.idByHash(sha("b"))).to.equal(2n);
    });

    it("rejects a duplicate hash from any submitter [O5][SC5]", async function () {
      const { registry, officer2 } = await loadFixture(withEvidence);
      await expect(registry.connect(officer2).registerEvidence(HASH, "otherCid", META, "CASE-002"))
        .to.be.revertedWithCustomError(registry, "DuplicateHash")
        .withArgs(1n);
      expect(await registry.evidenceCount()).to.equal(1n);
    });

    it("rejects an empty hash and an empty CID", async function () {
      const { registry, officer } = await loadFixture(deploy);
      await expect(
        registry.connect(officer).registerEvidence(ethers.ZeroHash, CID, META, "C"),
      ).to.be.revertedWithCustomError(registry, "EmptyHash");
      await expect(
        registry.connect(officer).registerEvidence(HASH, "", META, "C"),
      ).to.be.revertedWithCustomError(registry, "EmptyCid");
    });

    it("rejects accounts without the Submitter role, including deactivated submitters [SC4]", async function () {
      const { registry, admin, officer, analyst, outsider } = await loadFixture(deploy);
      await registry.deactivateUser(officer.address);
      for (const caller of [admin, analyst, outsider, officer]) {
        await unauthorized(
          registry,
          registry.connect(caller).registerEvidence(HASH, CID, META, "C"),
          caller,
          SUBMITTER,
        );
      }
    });
  });

  // ---------------------------------------------------------------------------
  describe("transferCustody [C6]", function () {
    it("moves custody and emits CustodyTransferred with from, to, actor, remark [O4][SC3]", async function () {
      const { registry, officer, analyst } = await loadFixture(withEvidence);
      await expect(registry.connect(officer).transferCustody(1, analyst.address, "to lab"))
        .to.emit(registry, "CustodyTransferred")
        .withArgs(1n, officer.address, analyst.address, officer.address, "to lab", anyValue);
      expect((await registry.getEvidence(1)).custodian).to.equal(analyst.address);
    });

    it("rejects callers who are not the custodian [SC4]", async function () {
      const { registry, officer2, analyst, outsider } = await loadFixture(withEvidence);
      for (const caller of [officer2, analyst, outsider]) {
        await expect(registry.connect(caller).transferCustody(1, analyst.address, "x"))
          .to.be.revertedWithCustomError(registry, "NotCustodian")
          .withArgs(1n, caller.address);
      }
    });

    it("lets an Administrator reassign custody, e.g. after a custodian is deactivated", async function () {
      const { registry, admin, officer, officer2 } = await loadFixture(withEvidence);
      await registry.deactivateUser(officer.address);
      await expect(
        registry.connect(officer).transferCustody(1, officer2.address, "x"),
      ).to.be.revertedWithCustomError(registry, "NotCustodian");
      await expect(registry.connect(admin).transferCustody(1, officer2.address, "reassigned"))
        .to.emit(registry, "CustodyTransferred")
        .withArgs(1n, officer.address, officer2.address, admin.address, "reassigned", anyValue);
    });

    it("rejects recipients without an active role and transfer to the current custodian", async function () {
      const { registry, officer, analyst, outsider } = await loadFixture(withEvidence);
      await expect(registry.connect(officer).transferCustody(1, outsider.address, "x"))
        .to.be.revertedWithCustomError(registry, "InvalidRecipient")
        .withArgs(outsider.address);
      await expect(
        registry.connect(officer).transferCustody(1, officer.address, "x"),
      ).to.be.revertedWithCustomError(registry, "InvalidRecipient");
      await registry.deactivateUser(analyst.address);
      await expect(
        registry.connect(officer).transferCustody(1, analyst.address, "x"),
      ).to.be.revertedWithCustomError(registry, "InvalidRecipient");
    });

    it("rejects transfer of archived evidence and unknown IDs", async function () {
      const { registry, analyst, officer } = await loadFixture(withVerified);
      await registry.connect(analyst).archiveEvidence(1, "closed");
      await expect(registry.connect(analyst).transferCustody(1, officer.address, "x"))
        .to.be.revertedWithCustomError(registry, "InvalidStatus")
        .withArgs(1n, Status.Archived);
      await expect(registry.connect(analyst).transferCustody(99, officer.address, "x"))
        .to.be.revertedWithCustomError(registry, "UnknownEvidence")
        .withArgs(99n);
    });
  });

  // ---------------------------------------------------------------------------
  describe("logAccess [C6]", function () {
    it("records access by any active user [O4][SC3]", async function () {
      const { registry, analyst, admin } = await loadFixture(withEvidence);
      for (const caller of [analyst, admin]) {
        await expect(registry.connect(caller).logAccess(1, "opened"))
          .to.emit(registry, "EvidenceAccessed")
          .withArgs(1n, caller.address, "opened", anyValue);
      }
    });

    it("rejects accounts without an active role [SC4]", async function () {
      const { registry, officer, outsider } = await loadFixture(withEvidence);
      await registry.deactivateUser(officer.address);
      for (const caller of [outsider, officer]) {
        await expect(registry.connect(caller).logAccess(1, "x"))
          .to.be.revertedWithCustomError(registry, "UserNotActive")
          .withArgs(caller.address);
      }
    });

    it("works on archived evidence and rejects unknown IDs", async function () {
      const { registry, analyst } = await loadFixture(withVerified);
      await registry.connect(analyst).archiveEvidence(1, "closed");
      await expect(registry.connect(analyst).logAccess(1, "review")).to.emit(
        registry,
        "EvidenceAccessed",
      );
      await expect(registry.connect(analyst).logAccess(0, "x")).to.be.revertedWithCustomError(
        registry,
        "UnknownEvidence",
      );
    });
  });

  // ---------------------------------------------------------------------------
  describe("beginAnalysis [C6]", function () {
    it("moves Registered to Under Analysis for the Verifier holding custody", async function () {
      const { registry, analyst } = await loadFixture(withAnalystCustody);
      await expect(registry.connect(analyst).beginAnalysis(1))
        .to.emit(registry, "StatusChanged")
        .withArgs(1n, Status.Registered, Status.UnderAnalysis, analyst.address, anyValue);
      expect((await registry.getEvidence(1)).status).to.equal(Status.UnderAnalysis);
    });

    it("rejects a Verifier who is not the custodian", async function () {
      const { registry, outsider } = await loadFixture(withEvidence);
      await registry.registerUser(outsider.address, "Analyst E", VERIFIER);
      await expect(registry.connect(outsider).beginAnalysis(1))
        .to.be.revertedWithCustomError(registry, "NotCustodian")
        .withArgs(1n, outsider.address);
    });

    it("rejects non-Verifiers, even the custodian [SC4]", async function () {
      const { registry, officer, admin } = await loadFixture(withEvidence);
      for (const caller of [officer, admin]) {
        await unauthorized(registry, registry.connect(caller).beginAnalysis(1), caller, VERIFIER);
      }
    });

    it("rejects evidence that is not in Registered state", async function () {
      const { registry, analyst } = await loadFixture(withAnalystCustody);
      await registry.connect(analyst).beginAnalysis(1);
      await expect(registry.connect(analyst).beginAnalysis(1))
        .to.be.revertedWithCustomError(registry, "InvalidStatus")
        .withArgs(1n, Status.UnderAnalysis);
    });
  });

  // ---------------------------------------------------------------------------
  describe("recordVerification [O6][C7]", function () {
    it("matching hash: records the result and sets Verified [SC2]", async function () {
      const { registry, analyst } = await loadFixture(withAnalystCustody);
      await registry.connect(analyst).beginAnalysis(1);
      expect(await registry.connect(analyst).recordVerification.staticCall(1, HASH)).to.equal(true);
      const tx = registry.connect(analyst).recordVerification(1, HASH);
      await expect(tx)
        .to.emit(registry, "VerificationRecorded")
        .withArgs(1n, analyst.address, HASH, true, anyValue);
      await expect(tx)
        .to.emit(registry, "StatusChanged")
        .withArgs(1n, Status.UnderAnalysis, Status.Verified, analyst.address, anyValue);
    });

    it("different hash: records the result and sets Flagged [SC2]", async function () {
      const { registry, analyst } = await loadFixture(withAnalystCustody);
      const tampered = sha("evidence-1 (edited)");
      expect(await registry.connect(analyst).recordVerification.staticCall(1, tampered)).to.equal(
        false,
      );
      await expect(registry.connect(analyst).recordVerification(1, tampered))
        .to.emit(registry, "VerificationRecorded")
        .withArgs(1n, analyst.address, tampered, false, anyValue);
      expect((await registry.getEvidence(1)).status).to.equal(Status.Flagged);
    });

    it("status follows the latest result; earlier results stay in the event log", async function () {
      const { registry, analyst } = await loadFixture(withAnalystCustody);
      await registry.connect(analyst).recordVerification(1, sha("bad copy"));
      await registry.connect(analyst).recordVerification(1, HASH);
      expect((await registry.getEvidence(1)).status).to.equal(Status.Verified);
      const events = await registry.queryFilter(registry.filters.VerificationRecorded(1));
      expect(events.map((e) => e.args.matched)).to.deep.equal([false, true]);
    });

    it("repeating the same result does not emit a status change", async function () {
      const { registry, analyst } = await loadFixture(withVerified);
      await expect(registry.connect(analyst).recordVerification(1, HASH)).not.to.emit(
        registry,
        "StatusChanged",
      );
    });

    it("on archived evidence: records the result but keeps Archived", async function () {
      const { registry, analyst } = await loadFixture(withVerified);
      await registry.connect(analyst).archiveEvidence(1, "closed");
      await expect(registry.connect(analyst).recordVerification(1, sha("x")))
        .to.emit(registry, "VerificationRecorded")
        .and.not.to.emit(registry, "StatusChanged");
      expect((await registry.getEvidence(1)).status).to.equal(Status.Archived);
    });

    it("does not require custody: any Verifier can verify", async function () {
      const { registry, outsider } = await loadFixture(withEvidence);
      await registry.registerUser(outsider.address, "Analyst E", VERIFIER);
      await expect(registry.connect(outsider).recordVerification(1, HASH)).to.emit(
        registry,
        "VerificationRecorded",
      );
    });

    it("rejects non-Verifiers [SC4], an empty hash and unknown IDs", async function () {
      const { registry, admin, officer, outsider, analyst } = await loadFixture(withEvidence);
      for (const caller of [admin, officer, outsider]) {
        await unauthorized(
          registry,
          registry.connect(caller).recordVerification(1, HASH),
          caller,
          VERIFIER,
        );
      }
      await expect(
        registry.connect(analyst).recordVerification(1, ethers.ZeroHash),
      ).to.be.revertedWithCustomError(registry, "EmptyHash");
      await expect(
        registry.connect(analyst).recordVerification(5, HASH),
      ).to.be.revertedWithCustomError(registry, "UnknownEvidence");
    });
  });

  // ---------------------------------------------------------------------------
  describe("archiveEvidence [C6]", function () {
    it("custodian archives verified evidence; emits StatusChanged and EvidenceArchived", async function () {
      const { registry, analyst } = await loadFixture(withVerified);
      const tx = registry.connect(analyst).archiveEvidence(1, "case closed");
      await expect(tx)
        .to.emit(registry, "StatusChanged")
        .withArgs(1n, Status.Verified, Status.Archived, analyst.address, anyValue);
      await expect(tx)
        .to.emit(registry, "EvidenceArchived")
        .withArgs(1n, analyst.address, "case closed", anyValue);
    });

    it("Administrator can archive flagged evidence", async function () {
      const { registry, admin, analyst } = await loadFixture(withAnalystCustody);
      await registry.connect(analyst).recordVerification(1, sha("bad"));
      await expect(registry.connect(admin).archiveEvidence(1, "flagged, closed")).to.emit(
        registry,
        "EvidenceArchived",
      );
    });

    it("rejects archiving before verification and archiving twice", async function () {
      const { registry, officer } = await loadFixture(withEvidence);
      await expect(registry.connect(officer).archiveEvidence(1, "x"))
        .to.be.revertedWithCustomError(registry, "InvalidStatus")
        .withArgs(1n, Status.Registered);

      const v = await loadFixture(withVerified);
      await v.registry.connect(v.analyst).archiveEvidence(1, "x");
      await expect(v.registry.connect(v.analyst).archiveEvidence(1, "x"))
        .to.be.revertedWithCustomError(v.registry, "InvalidStatus")
        .withArgs(1n, Status.Archived);
    });

    it("rejects archiving under analysis", async function () {
      const { registry, analyst } = await loadFixture(withAnalystCustody);
      await registry.connect(analyst).beginAnalysis(1);
      await expect(registry.connect(analyst).archiveEvidence(1, "x"))
        .to.be.revertedWithCustomError(registry, "InvalidStatus")
        .withArgs(1n, Status.UnderAnalysis);
    });

    it("rejects callers who are neither custodian nor Administrator, and deactivated custodians [SC4]", async function () {
      const { registry, officer, analyst } = await loadFixture(withVerified);
      await expect(registry.connect(officer).archiveEvidence(1, "x"))
        .to.be.revertedWithCustomError(registry, "NotCustodian")
        .withArgs(1n, officer.address);
      await registry.deactivateUser(analyst.address);
      await expect(registry.connect(analyst).archiveEvidence(1, "x")).to.be.revertedWithCustomError(
        registry,
        "NotCustodian",
      );
    });
  });

  // ---------------------------------------------------------------------------
  describe("views", function () {
    it("getEvidence reverts for ID 0 and unknown IDs", async function () {
      const { registry } = await loadFixture(deploy);
      await expect(registry.getEvidence(0))
        .to.be.revertedWithCustomError(registry, "UnknownEvidence")
        .withArgs(0n);
      await expect(registry.getEvidence(1))
        .to.be.revertedWithCustomError(registry, "UnknownEvidence")
        .withArgs(1n);
    });

    it("roleOf returns zero for unknown accounts; userAddresses lists all registered users", async function () {
      const { registry, admin, officer, analyst, officer2, outsider } = await loadFixture(deploy);
      expect(await registry.roleOf(outsider.address)).to.equal(ethers.ZeroHash);
      expect(await registry.userAddresses()).to.deep.equal([
        admin.address,
        officer.address,
        analyst.address,
        officer2.address,
      ]);
    });
  });

  // ---------------------------------------------------------------------------
  describe("append-only guarantee [SC6]", function () {
    it("exposes no function that edits or deletes evidence or custody history", async function () {
      const { registry } = await loadFixture(deploy);
      const mutating = registry.interface.fragments
        .filter((f) => f.type === "function" && !["view", "pure"].includes(f.stateMutability))
        .map((f) => f.name)
        .sort();
      expect(mutating).to.deep.equal(
        [
          "archiveEvidence",
          "beginAnalysis",
          "changeUserRole",
          "deactivateUser",
          "logAccess",
          "recordVerification",
          "registerEvidence",
          "registerUser",
          "transferCustody",
        ].sort(),
      );
    });

    it("the registered fingerprint, CIDs, case and submitter never change through the full lifecycle", async function () {
      const { registry, officer, analyst } = await loadFixture(withEvidence);
      const before = await registry.getEvidence(1);
      await registry.connect(officer).transferCustody(1, analyst.address, "to lab");
      await registry.connect(analyst).beginAnalysis(1);
      await registry.connect(analyst).recordVerification(1, sha("bad"));
      await registry.connect(analyst).recordVerification(1, HASH);
      await registry.connect(analyst).archiveEvidence(1, "closed");
      const after = await registry.getEvidence(1);
      for (const k of ["fileHash", "cid", "metadataCid", "caseRef", "submitter", "registeredAt"]) {
        expect(after[k]).to.equal(before[k]);
      }
    });
  });

  // ---------------------------------------------------------------------------
  describe("full custody workflow [SC3][SC7]", function () {
    it("produces a complete, ordered audit trail for one evidence item", async function () {
      const { registry, officer, analyst } = await loadFixture(withEvidence);
      await registry.connect(officer).logAccess(1, "reviewed before handover");
      await registry.connect(officer).transferCustody(1, analyst.address, "to lab");
      await registry.connect(analyst).beginAnalysis(1);
      await registry.connect(analyst).recordVerification(1, HASH);
      await registry.connect(analyst).archiveEvidence(1, "case closed");

      const names = [
        "EvidenceRegistered",
        "EvidenceAccessed",
        "CustodyTransferred",
        "StatusChanged",
        "VerificationRecorded",
        "EvidenceArchived",
      ];
      const logs = [];
      for (const name of names)
        logs.push(...(await registry.queryFilter(registry.filters[name](1))));
      logs.sort((a, b) => a.blockNumber - b.blockNumber || a.index - b.index);
      expect(logs.map((l) => l.fragment.name)).to.deep.equal([
        "EvidenceRegistered",
        "EvidenceAccessed",
        "CustodyTransferred",
        "StatusChanged",
        "VerificationRecorded",
        "StatusChanged",
        "StatusChanged",
        "EvidenceArchived",
      ]);
    });
  });
});
