import { useWallet } from "../hooks/useWallet";
import { ROLE_LABELS } from "../utils/roles";

/** Renders children only for connected accounts holding one of `roles` (the contract enforces this too). */
export default function RequireRole({ roles, children }) {
  const { account, role, connect, hasMetaMask } = useWallet();

  if (!account) {
    return (
      <section>
        <p className="muted">Connect your wallet to continue.</p>
        {hasMetaMask ? (
          <button onClick={connect}>Connect MetaMask</button>
        ) : (
          <p>Install MetaMask first.</p>
        )}
      </section>
    );
  }
  if (role === undefined) return <p className="muted">Checking your role on the blockchain…</p>;
  if (!roles.includes(role)) {
    const needed = roles.map((r) => ROLE_LABELS[r]).join(" or ");
    return (
      <div className="banner fail" role="alert">
        <strong>Access denied</strong>
        <span>
          This page requires the {needed} role. Your account{" "}
          {role ? `is registered as ${ROLE_LABELS[role]}` : "has no active role"}. Ask an
          Administrator.
        </span>
      </div>
    );
  }
  return children;
}
