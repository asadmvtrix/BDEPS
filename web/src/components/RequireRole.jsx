import Button from "./ui/Button";
import { useWallet } from "../hooks/useWallet";
import { ROLE_LABELS } from "../utils/roles";

/** Renders children only for connected accounts holding one of `roles`. */
export default function RequireRole({ roles, children }) {
  const { account, role, connect, busy, hasMetaMask } = useWallet();

  if (!account) {
    return (
      <section>
        <p className="muted">Connect wallet.</p>
        {hasMetaMask ? (
          <Button onClick={connect} busy={busy}>
            {busy ? "Connecting…" : "Connect"}
          </Button>
        ) : (
          <p className="muted">Install MetaMask.</p>
        )}
      </section>
    );
  }
  if (role === undefined) return <p className="muted">Checking role…</p>;
  if (!roles.includes(role)) {
    const needed = roles.map((r) => ROLE_LABELS[r]).join(" / ");
    return (
      <div className="banner fail" role="alert">
        <strong>Access denied</strong>
        <span>
          Needs {needed}
          {role ? ` · you are ${ROLE_LABELS[role]}` : " · no role"}.
        </span>
      </div>
    );
  }
  return children;
}
