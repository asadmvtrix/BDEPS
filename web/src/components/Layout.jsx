import { NavLink, Outlet } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { shortHex } from "../utils/format";
import { ROLE_LABELS } from "../utils/roles";

const NAV = [
  { to: "/evidence", label: "Evidence", roles: ["admin", "submitter", "verifier"] },
  { to: "/submit", label: "Submit", roles: ["submitter"] },
  { to: "/verify", label: "Verify", roles: ["admin", "submitter", "verifier"] },
  { to: "/users", label: "Users", roles: ["admin"] },
];

export default function Layout() {
  const { account, role, profile, connect, error, hasMetaMask } = useWallet();
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          BDEPS <span>Digital Evidence Preservation</span>
        </div>
        <nav>
          <NavLink to="/" end>
            Status
          </NavLink>
          {NAV.filter((n) => role && n.roles.includes(role)).map((n) => (
            <NavLink key={n.to} to={n.to}>
              {n.label}
            </NavLink>
          ))}
          {account ? (
            <span className="account" title={account}>
              {profile ? `${profile.name} · ${ROLE_LABELS[role]}` : role === undefined ? "…" : "No role"}
              <span className="mono"> {shortHex(account, 4)}</span>
            </span>
          ) : (
            hasMetaMask && (
              <button className="light" onClick={connect}>
                Connect
              </button>
            )
          )}
        </nav>
      </header>
      {error && <div className="banner fail global">{error}</div>}
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
