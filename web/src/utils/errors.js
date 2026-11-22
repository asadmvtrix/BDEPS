import { decodeRevert } from "../services/contract.js";

const REVERT_MESSAGES = {
  DuplicateHash: ([id]) => `This exact file is already registered as evidence #${id}.`,
  EmptyHash: () => "The file hash is empty.",
  EmptyCid: () => "The IPFS CID is empty.",
  UnknownEvidence: ([id]) => `Evidence #${id} does not exist.`,
};

/** Turns wallet, contract and network errors into a readable sentence. */
export function describeError(err) {
  if (err?.code === "ACTION_REJECTED" || err?.code === 4001 || err?.info?.error?.code === 4001) {
    return "The request was rejected in MetaMask.";
  }
  const revert = decodeRevert(err);
  if (revert) {
    const describe = REVERT_MESSAGES[revert.name];
    return describe ? describe(revert.args ?? []) : `The contract rejected the request (${revert.name}).`;
  }
  return err?.shortMessage ?? err?.message ?? String(err);
}
