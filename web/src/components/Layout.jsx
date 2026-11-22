import { NavLink, Outlet } from "react-router-dom";

export default function Layout() {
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
        </nav>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
