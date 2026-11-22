import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import { hashesEqual, sha256Hex } from "../../web/src/services/hash.js";
import { validateSubmission } from "../../web/src/utils/validation.js";

describe("sha256Hex (Web Crypto)", () => {
  it("matches the published SHA-256 test vector for 'abc'", async () => {
    assert.equal(
      await sha256Hex(new Blob(["abc"])),
      "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("matches Node's crypto for binary content", async () => {
    const bytes = new Uint8Array(4096).map((_, i) => (i * 31) % 256);
    const expected = "0x" + createHash("sha256").update(bytes).digest("hex");
    assert.equal(await sha256Hex(new Blob([bytes])), expected);
  });

  it("changes completely when one byte changes", async () => {
    const a = new Uint8Array([1, 2, 3, 4]);
    const b = new Uint8Array([1, 2, 3, 5]);
    assert.notEqual(await sha256Hex(new Blob([a])), await sha256Hex(new Blob([b])));
  });

  it("compares hashes case-insensitively", () => {
    assert.equal(hashesEqual("0xABC", "0xabc"), true);
    assert.equal(hashesEqual("0xabc", undefined), false);
  });
});

describe("validateSubmission", () => {
  const file = (size) => ({ size, name: "f" });
  it("requires file, case reference and title", () => {
    assert.equal(validateSubmission({ caseRef: "C", title: "T" }), "Choose an evidence file.");
    assert.equal(validateSubmission({ file: file(0), caseRef: "C", title: "T" }), "The selected file is empty.");
    assert.equal(validateSubmission({ file: file(1), caseRef: " ", title: "T" }), "Enter a case reference.");
    assert.equal(validateSubmission({ file: file(1), caseRef: "C", title: "" }), "Enter an evidence title.");
    assert.equal(validateSubmission({ file: file(1), caseRef: "C", title: "T" }), null);
  });

  it("enforces the 50 MB limit", () => {
    const max = 50 * 1024 * 1024;
    assert.equal(validateSubmission({ file: file(max), caseRef: "C", title: "T" }), null);
    assert.equal(
      validateSubmission({ file: file(max + 1), caseRef: "C", title: "T" }),
      "Files larger than 50 MB are not accepted.",
    );
  });
});
