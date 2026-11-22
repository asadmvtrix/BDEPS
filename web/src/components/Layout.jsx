import { NavLink, Outlet } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { shortHex } from "../utils/format";

export default function Layout() {
  const { account, connect, error, hasMetaMask } = useWallet();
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
          <NavLink to="/submit">Submit</NavLink>
          <NavLink to="/verify">Verify</NavLink>
          {account ? (
            <span className="account mono" title={account}>
              {shortHex(account, 4)}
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
