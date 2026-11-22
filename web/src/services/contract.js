import { Contract, JsonRpcProvider } from "ethers";
import { CHAIN_ID, RPC_URL } from "../utils/config";
import { getSigner } from "./wallet";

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

export async function writeContract() {
  assertDeployed();
  const signer = await getSigner();
  return new Contract(deployment.address, deployment.abi, signer);
}
