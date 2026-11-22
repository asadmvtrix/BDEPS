import { NavLink, Outlet } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { shortHex } from "../utils/format";
import { ROLE_LABELS } from "../utils/roles";

const ANY = ["admin", "submitter", "verifier"];

const NAV = [
  { to: "/", label: "Dashboard", roles: ANY, end: true },
  { to: "/evidence", label: "Evidence", roles: ANY },
  { to: "/cases", label: "Cases", roles: ANY },
  { to: "/submit", label: "Submit", roles: ["submitter"] },
  { to: "/verify", label: "Verify", roles: ANY },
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
          {NAV.filter((n) => role && n.roles.includes(role)).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              {n.label}
            </NavLink>
          ))}
          <NavLink to="/status">System</NavLink>
          {account ? (
            <span className="account" title={account}>
              {profile
                ? `${profile.name} · ${ROLE_LABELS[role]}`
                : role === undefined
                  ? "…"
                  : "No role"}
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
