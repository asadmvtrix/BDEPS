import { BrowserProvider } from "ethers";
import { CHAIN_ID, WALLET_RPC_URL } from "../utils/config.js";

const CHAIN_HEX = "0x" + CHAIN_ID.toString(16);

export function hasMetaMask() {
  return typeof window !== "undefined" && Boolean(window.ethereum);
}

export async function connectWallet() {
  if (!hasMetaMask()) throw new Error("MetaMask is not installed in this browser.");
  const [account] = await window.ethereum.request({ method: "eth_requestAccounts" });
  await ensureLocalNetwork();
  return account;
}

/** Drop site access in MetaMask and clear the dapp session. */
export async function disconnectWallet() {
  if (!hasMetaMask()) return;
  try {
    await window.ethereum.request({
      method: "wallet_revokePermissions",
      params: [{ eth_accounts: {} }],
    });
  } catch {
    // Older MetaMask builds may not support revoke; local state is still cleared by the caller.
  }
}

export async function ensureLocalNetwork() {
  const current = await window.ethereum.request({ method: "eth_chainId" });
  if (current === CHAIN_HEX) return;
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: CHAIN_HEX }],
    });
  } catch (err) {
    if (err.code !== 4902) throw err;
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: CHAIN_HEX,
          chainName: "BDEPS Local (Hardhat)",
          rpcUrls: [WALLET_RPC_URL],
          nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
        },
      ],
    });
  }
}

export async function getSigner() {
  if (!hasMetaMask()) throw new Error("MetaMask is not installed in this browser.");
  return new BrowserProvider(window.ethereum).getSigner();
}

export function onWalletChange(handler) {
  if (!hasMetaMask()) return () => {};
  const onAccounts = (accounts) => handler({ account: accounts[0] ?? null });
  const onChain = () => window.location.reload();
  window.ethereum.on("accountsChanged", onAccounts);
  window.ethereum.on("chainChanged", onChain);
  return () => {
    window.ethereum.removeListener("accountsChanged", onAccounts);
    window.ethereum.removeListener("chainChanged", onChain);
  };
}
