import { decodeRevert } from "../services/contract.js";
import { ROLE_LABELS, roleKey } from "./roles.js";

const REVERT_MESSAGES = {
  DuplicateHash: ([id]) => `This exact file is already registered as evidence #${id}.`,
  EmptyHash: () => "The file hash is empty.",
  EmptyCid: () => "The IPFS CID is empty.",
  EmptyName: () => "A display name is required.",
  UnknownEvidence: ([id]) => `Evidence #${id} does not exist.`,
  InvalidRole: () => "That role does not exist.",
  UserAlreadyActive: () => "This account is already an active user.",
  UserNotActive: () => "This account is not an active BDEPS user.",
  LastAdministrator: () => "The last Administrator cannot be removed or demoted.",
  UseUserRegistry: () => "Roles can only be changed through user management.",
  NotCustodian: ([id]) => `Only the current custodian of evidence #${id} can do this.`,
  InvalidRecipient: () => "The recipient must be a different, active user.",
  InvalidStatus: ([id]) => `Evidence #${id} is not in a state that allows this action.`,
  AccessControlUnauthorizedAccount: ([, role]) =>
    `Your account does not have the ${ROLE_LABELS[roleKey(role)] ?? "required"} role for this action.`,
};

/** Turns wallet, contract and network errors into a readable sentence. */
export function describeError(err) {
  if (err?.code === "ACTION_REJECTED" || err?.code === 4001 || err?.info?.error?.code === 4001) {
    return "The request was rejected in MetaMask.";
  }
  const raw = err?.shortMessage ?? err?.message ?? String(err);
  if (/already pending/i.test(raw)) {
    return "A MetaMask permission request is already open — finish or close it, then try again.";
  }
  const revert = decodeRevert(err);
  if (revert) {
    const describe = REVERT_MESSAGES[revert.name];
    return describe
      ? describe(revert.args ?? [])
      : `The contract rejected the request (${revert.name}).`;
  }
  return raw;
}
