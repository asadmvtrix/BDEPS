const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("EvidenceRegistry (P0 skeleton)", function () {
  it("deploys with version and zero evidence", async function () {
    const registry = await ethers.deployContract("EvidenceRegistry");
    expect(await registry.VERSION()).to.equal("0.0.1-p0");
    expect(await registry.evidenceCount()).to.equal(0n);
  });
});
