import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { getUser } from "../services/users";
import { connectWallet, hasMetaMask, onWalletChange } from "../services/wallet";
import { describeError } from "../utils/errors";

export const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [account, setAccount] = useState(null);
  // role: undefined while loading, null when the account has no active role
  const [role, setRole] = useState(undefined);
  const [profile, setProfile] = useState(null);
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

  const refreshRole = useCallback(async () => {
    if (!account) {
      setRole(null);
      setProfile(null);
      return;
    }
    setRole(undefined);
    try {
      const user = await getUser(account);
      setProfile(user.active ? user : null);
      setRole(user.active ? user.role : null);
    } catch {
      setProfile(null);
      setRole(null);
    }
  }, [account]);

  useEffect(() => {
    refreshRole();
  }, [refreshRole]);

  const connect = useCallback(async () => {
    setError(null);
    try {
      setAccount(await connectWallet());
    } catch (e) {
      setError(describeError(e));
    }
  }, []);

  const value = useMemo(
    () => ({ account, role, profile, connect, refreshRole, error, hasMetaMask: available }),
    [account, role, profile, connect, refreshRole, error, available],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
