import { getAddress, isAddress } from "ethers";
import { ROLE_IDS, roleKey } from "../utils/roles.js";
import { readContract, writeContract } from "./contract.js";

function toUser(address, u) {
  return {
    address,
    name: u.displayName,
    role: roleKey(u.role),
    active: u.active,
    registeredAt: Number(u.registeredAt),
  };
}

export async function getUser(address) {
  return toUser(address, await readContract().getUser(address));
}

/** Role of an active user ("admin" | "submitter" | "verifier") or null. */
export async function getRole(address) {
  return roleKey(await readContract().roleOf(address));
}

export async function listUsers() {
  const c = readContract();
  const addresses = await c.userAddresses();
  const users = await Promise.all(addresses.map((a) => c.getUser(a)));
  return addresses.map((a, i) => toUser(a, users[i]));
}

/** Address → display name lookup for tables and timelines. */
export async function userNames() {
  const users = await listUsers();
  return Object.fromEntries(users.map((u) => [u.address.toLowerCase(), u.name]));
}

function checkedAddress(value) {
  if (!isAddress(value?.trim())) throw new Error("Enter a valid wallet address (0x…).");
  return getAddress(value.trim());
}

export async function registerUser(address, name, role) {
  if (!name?.trim()) throw new Error("Enter a display name.");
  const c = await writeContract();
  return (await c.registerUser(checkedAddress(address), name.trim(), ROLE_IDS[role])).wait();
}

export async function changeUserRole(address, role) {
  const c = await writeContract();
  return (await c.changeUserRole(checkedAddress(address), ROLE_IDS[role])).wait();
}

export async function deactivateUser(address) {
  const c = await writeContract();
  return (await c.deactivateUser(checkedAddress(address))).wait();
}
