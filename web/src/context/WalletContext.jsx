import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getUser } from "../services/users";
import { connectWallet, disconnectWallet, hasMetaMask, onWalletChange } from "../services/wallet";
import { describeError } from "../utils/errors";

export const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [account, setAccount] = useState(null);
  // role: undefined while loading, null when the account has no active role
  const [role, setRole] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const available = hasMetaMask();
  const connectLock = useRef(null);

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

  const clearError = useCallback(() => setError(null), []);

  const connect = useCallback(async () => {
    if (connectLock.current) return connectLock.current;
    setError(null);
    setBusy(true);
    connectLock.current = (async () => {
      try {
        setAccount(await connectWallet());
      } catch (e) {
        const msg = describeError(e);
        // Ignore duplicate MetaMask popups from double-clicks / remounts.
        if (!/already pending/i.test(msg)) setError(msg);
      } finally {
        connectLock.current = null;
        setBusy(false);
      }
    })();
    return connectLock.current;
  }, []);

  const disconnect = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      await disconnectWallet();
    } finally {
      setAccount(null);
      setRole(null);
      setProfile(null);
      setBusy(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      account,
      role,
      profile,
      connect,
      disconnect,
      refreshRole,
      clearError,
      error,
      busy,
      hasMetaMask: available,
    }),
    [account, role, profile, connect, disconnect, refreshRole, clearError, error, busy, available],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
