const env = import.meta.env ?? {};

// In LAN mode the page reaches the chain and IPFS through its own origin (see vite.config.js).
const origin =
  env.VITE_SAME_ORIGIN === "1" && typeof window !== "undefined" ? window.location.origin : null;

export const RPC_URL = origin ? `${origin}/rpc` : (env.VITE_RPC_URL ?? "http://127.0.0.1:8545");
export const WALLET_RPC_URL = env.VITE_WALLET_RPC_URL ?? RPC_URL;
export const CHAIN_ID = Number(env.VITE_CHAIN_ID ?? 31337);
export const IPFS_API = origin ?? env.VITE_IPFS_API ?? "http://127.0.0.1:5001";
export const IPFS_GATEWAY = origin ?? env.VITE_IPFS_GATEWAY ?? "http://127.0.0.1:8080";

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
