import { expect } from "chai";
import { createHash } from "node:crypto";
import { hashesEqual, sha256Hex } from "../../web/src/services/hash.js";
import { validateSubmission } from "../../web/src/utils/validation.js";

describe("sha256Hex (Web Crypto) [C3]", function () {
  it("matches the published SHA-256 test vector for 'abc'", async function () {
    expect(await sha256Hex(new Blob(["abc"]))).to.equal(
      "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("matches Node's crypto for binary content", async function () {
    const bytes = new Uint8Array(4096).map((_, i) => (i * 31) % 256);
    const expected = "0x" + createHash("sha256").update(bytes).digest("hex");
    expect(await sha256Hex(new Blob([bytes]))).to.equal(expected);
  });

  it("changes completely when one byte changes", async function () {
    const a = await sha256Hex(new Blob([new Uint8Array([1, 2, 3, 4])]));
    const b = await sha256Hex(new Blob([new Uint8Array([1, 2, 3, 5])]));
    expect(a).to.not.equal(b);
  });

  it("compares hashes case-insensitively", function () {
    expect(hashesEqual("0xABC", "0xabc")).to.equal(true);
    expect(hashesEqual("0xabc", undefined)).to.equal(false);
  });
});

describe("validateSubmission [O2]", function () {
  const file = (size) => ({ size, name: "f" });

  it("requires file, case reference and title", function () {
    expect(validateSubmission({ caseRef: "C", title: "T" })).to.equal("Choose an evidence file.");
    expect(validateSubmission({ file: file(0), caseRef: "C", title: "T" })).to.equal(
      "The selected file is empty.",
    );
    expect(validateSubmission({ file: file(1), caseRef: " ", title: "T" })).to.equal(
      "Enter a case reference.",
    );
    expect(validateSubmission({ file: file(1), caseRef: "C", title: "" })).to.equal(
      "Enter an evidence title.",
    );
    expect(validateSubmission({ file: file(1), caseRef: "C", title: "T" })).to.equal(null);
  });

  it("limits the length of text stored on-chain", function () {
    expect(validateSubmission({ file: file(1), caseRef: "C".repeat(64), title: "T" })).to.equal(
      null,
    );
    expect(validateSubmission({ file: file(1), caseRef: "C".repeat(65), title: "T" })).to.equal(
      "Case reference is limited to 64 characters.",
    );
    expect(validateSubmission({ file: file(1), caseRef: "C", title: "T".repeat(201) })).to.equal(
      "Title is limited to 200 characters.",
    );
  });

  it("enforces the 50 MB limit", function () {
    const max = 50 * 1024 * 1024;
    expect(validateSubmission({ file: file(max), caseRef: "C", title: "T" })).to.equal(null);
    expect(validateSubmission({ file: file(max + 1), caseRef: "C", title: "T" })).to.equal(
      "Files larger than 50 MB are not accepted.",
    );
  });
});
