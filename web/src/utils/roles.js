import { id, ZeroHash } from "ethers";

export const ROLE_IDS = {
  admin: ZeroHash,
  submitter: id("SUBMITTER_ROLE"),
  verifier: id("VERIFIER_ROLE"),
};

export const ROLE_LABELS = {
  admin: "Administrator",
  submitter: "Submitter",
  verifier: "Verifier",
};

/** Maps an on-chain role id to "admin" | "submitter" | "verifier", or null. */
export function roleKey(roleId) {
  const value = roleId?.toLowerCase();
  return Object.keys(ROLE_IDS).find((k) => ROLE_IDS[k] === value) ?? null;
}
