import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { connectWallet, hasMetaMask, onWalletChange } from "../services/wallet";
import { describeError } from "../utils/errors";

export const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);
  const available = hasMetaMask();

  useEffect(() => {
    if (!available) return undefined;
    window.ethereum
      .request({ method: "eth_accounts" })
      .then((accounts) => setAccount(accounts[0] ?? null))
      .catch(() => {});
    return onWalletChange(({ account: next }) => setAccount(next));
  }, [available]);

  const connect = useCallback(async () => {
    setError(null);
    try {
      setAccount(await connectWallet());
    } catch (e) {
      setError(describeError(e));
    }
  }, []);

  const value = useMemo(
    () => ({ account, connect, error, hasMetaMask: available }),
    [account, connect, error, available],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
