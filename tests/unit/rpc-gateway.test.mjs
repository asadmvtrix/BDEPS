import { expect } from "chai";
import { screen } from "../../infra/scripts/rpc-gateway.mjs";

describe("RPC gateway method screen (LAN mode)", function () {
  it("forwards reads and signed transactions", function () {
    for (const method of ["eth_call", "eth_getLogs", "eth_sendRawTransaction", "eth_chainId"]) {
      expect(screen({ jsonrpc: "2.0", id: 1, method }).allowed).to.have.length(1);
    }
  });

  it("blocks unsigned transactions, account listing and state-editing dev methods", function () {
    for (const method of [
      "eth_sendTransaction",
      "eth_accounts",
      "eth_sign",
      "personal_sign",
      "hardhat_setStorageAt",
      "hardhat_impersonateAccount",
      "evm_revert",
      "evm_mine",
    ]) {
      const { allowed, rejected } = screen({ jsonrpc: "2.0", id: 7, method });
      expect(allowed, method).to.have.length(0);
      expect(rejected[0].id).to.equal(7);
      expect(rejected[0].error.code).to.equal(-32601);
    }
  });

  it("splits a batch, keeping each id", function () {
    const { batch, allowed, rejected } = screen([
      { jsonrpc: "2.0", id: 1, method: "eth_blockNumber" },
      { jsonrpc: "2.0", id: 2, method: "hardhat_setBalance" },
    ]);
    expect(batch).to.equal(true);
    expect(allowed.map((c) => c.id)).to.deep.equal([1]);
    expect(rejected.map((c) => c.id)).to.deep.equal([2]);
  });

  it("rejects malformed calls", function () {
    expect(screen(null).rejected).to.have.length(1);
    expect(screen({ id: 3 }).rejected[0].id).to.equal(3);
  });
});
