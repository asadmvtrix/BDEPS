/**
 * SHA-256 of a File/Blob/ArrayBuffer using the Web Crypto API.
 * Returns a 0x-prefixed lowercase hex string (bytes32 format for the contract).
 */
export async function sha256Hex(data) {
  const buffer = data instanceof ArrayBuffer ? data : await data.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return "0x" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hashesEqual(a, b) {
  return typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase();
}
