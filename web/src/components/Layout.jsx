import { NavLink, Outlet } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { ROLE_LABELS } from "../utils/roles";
import AccountMenu, { ConnectControl } from "./AccountMenu";
import Breadcrumbs from "./Breadcrumbs";
import DocumentTitle from "./DocumentTitle";
import Logo from "./Logo";
import PortalClock from "./PortalClock";
import QuickJump from "./QuickJump";
import Button from "./ui/Button";
import { TooltipProvider } from "./ui/Tooltip";

const ANY = ["admin", "submitter", "verifier"];

const WORK = [
  { to: "/", label: "Dashboard", roles: ANY, end: true },
  { to: "/evidence", label: "Evidence", roles: ANY },
  { to: "/cases", label: "Cases", roles: ANY },
  { to: "/submit", label: "Submit", roles: ["submitter"] },
  { to: "/verify", label: "Verify", roles: ANY },
];

const ADMIN = [{ to: "/users", label: "Users", roles: ["admin"] }];

const SYSTEM = [{ to: "/status", label: "Status", roles: null }];

function NavGroup({ title, items, role }) {
  const visible = items.filter((n) => !n.roles || (role && n.roles.includes(role)));
  if (!visible.length) return null;
  return (
    <div className="side-group">
      <p className="side-label">{title}</p>
      {visible.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className="side-link">
          <span className="side-link-title">{n.label}</span>
        </NavLink>
      ))}
    </div>
  );
}

export default function Layout() {
  const { account, role, profile, connect, disconnect, clearError, error, busy, hasMetaMask } =
    useWallet();

  return (
    <TooltipProvider>
      <div className="app portal">
        <DocumentTitle />
        <a className="skip-link" href="#portal-main">
          Skip to content
        </a>

        <header className="portal-top">
          <div className="portal-brand">
            <Logo />
            <div>
              <div className="portal-title">BDEPS</div>
              <div className="portal-subtitle">Evidence custody</div>
            </div>
          </div>
          <div className="portal-top-meta">
            <span className="portal-chip">31337</span>
            {role && <span className="portal-chip role">{ROLE_LABELS[role]}</span>}
            <PortalClock />
          </div>
          <div className="portal-session">
            {account && role && <QuickJump />}
            {account ? (
              <AccountMenu
                account={account}
                role={role}
                profile={profile}
                onDisconnect={disconnect}
                busy={busy}
              />
            ) : (
              hasMetaMask && <ConnectControl onConnect={connect} busy={busy} />
            )}
          </div>
        </header>

        <div className="portal-body">
          <aside className="portal-side" aria-label="Portal navigation">
            <NavGroup title="Work" items={WORK} role={role} />
            <NavGroup title="Admin" items={ADMIN} role={role} />
            <NavGroup title="System" items={SYSTEM} role={role} />
            {!account && <p className="side-note">Connect MetaMask to continue.</p>}
            {account && role === null && (
              <p className="side-note">No role on this wallet. Ask an admin.</p>
            )}
          </aside>

          <div className="portal-workspace">
            {error && (
              <div className="banner fail global" role="alert">
                <span>{error}</span>
                <Button className="banner-dismiss" onClick={clearError} aria-label="Dismiss error">
                  ×
                </Button>
              </div>
            )}
            <main className="portal-main" id="portal-main">
              <Breadcrumbs />
              <Outlet />
            </main>
            <footer className="portal-foot">
              <span>BDEPS</span>
              <span className="muted">Private network 31337</span>
            </footer>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
