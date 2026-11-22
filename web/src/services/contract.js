import { Contract, Interface, JsonRpcProvider } from "ethers";
import { CHAIN_ID, RPC_URL } from "../utils/config.js";
import { ensureLocalNetwork, getSigner } from "./wallet.js";

const deployments = import.meta.glob("../abi/EvidenceRegistry.json", { eager: true });
const deployment = Object.values(deployments)[0]?.default ?? null;

let readProvider;

export function getDeployment() {
  return deployment;
}

export function assertDeployed() {
  if (!deployment) {
    throw new Error("Contract not deployed. Run `npm run deploy` (or `npm run dev`).");
  }
  if (deployment.chainId !== CHAIN_ID) {
    throw new Error(`Deployment is for chain ${deployment.chainId}, app expects ${CHAIN_ID}.`);
  }
}

export function readContract() {
  assertDeployed();
  readProvider ??= new JsonRpcProvider(RPC_URL, CHAIN_ID, { staticNetwork: true });
  return new Contract(deployment.address, deployment.abi, readProvider);
}

function findRevertData(err, depth = 0) {
  if (!err || typeof err !== "object" || depth > 5) return null;
  if (typeof err.data === "string" && /^0x[0-9a-f]{8}/i.test(err.data)) return err.data;
  for (const key of ["data", "error", "info", "cause", "payload"]) {
    const found = findRevertData(err[key], depth + 1);
    if (found) return found;
  }
  return null;
}

/** Decodes a custom error (name + args) from a failed call, or returns null. */
export function decodeRevert(err) {
  if (err?.revert) return err.revert;
  const data = findRevertData(err);
  if (!data || !deployment) return null;
  try {
    const parsed = new Interface(deployment.abi).parseError(data);
    return parsed ? { name: parsed.name, args: [...parsed.args] } : null;
  } catch {
    return null;
  }
}

export async function writeContract() {
  assertDeployed();
  await ensureLocalNetwork();
  const signer = await getSigner();
  return new Contract(deployment.address, deployment.abi, signer);
}
