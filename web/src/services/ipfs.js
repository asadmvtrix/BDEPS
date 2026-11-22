import { IPFS_API, IPFS_GATEWAY } from "../utils/config.js";

async function rpc(path, init = {}) {
  let res;
  try {
    res = await fetch(`${IPFS_API}/api/v0/${path}`, { method: "POST", ...init });
  } catch {
    throw new Error(`IPFS node is not reachable at ${IPFS_API}. Run \`npm run ipfs\`.`);
  }
  if (!res.ok) throw new Error(`IPFS error ${res.status}: ${await res.text()}`);
  return res;
}

export async function nodeInfo() {
  const res = await rpc("id");
  return res.json();
}

/** Adds a Blob/File to IPFS and pins it. Returns the CID string. */
export async function addFile(blob, filename = "file") {
  const form = new FormData();
  form.append("file", blob, filename);
  const res = await rpc("add?pin=true&cid-version=1", { body: form });
  const text = await res.text();
  const last = text.trim().split("\n").pop();
  return JSON.parse(last).Hash;
}

export async function addJson(obj, filename = "metadata.json") {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  return addFile(blob, filename);
}

/** Fetches content by CID through the RPC API. Returns a Blob. */
export async function cat(cid) {
  const res = await rpc(`cat?arg=${encodeURIComponent(cid)}`);
  return res.blob();
}

export function gatewayUrl(cid) {
  return `${IPFS_GATEWAY}/ipfs/${cid}`;
}
