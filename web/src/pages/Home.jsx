import PageHeader from "../components/PageHeader";
import { useWallet } from "../hooks/useWallet";
import Dashboard from "./Dashboard";
import SystemStatus from "./SystemStatus";

/** Role dashboard for registered users; otherwise portal welcome + system checks. */
export default function Home() {
  const { account, role } = useWallet();
  if (account && role === undefined) return <p className="muted">Checking role…</p>;
  if (account && role) return <Dashboard />;

  return (
    <section className="portal-panel">
      <div className="portal-welcome">
        <h1>BDEPS</h1>
        <p>SHA-256 on-chain · files on IPFS · append-only custody.</p>
        {account && (
          <p className="banner fail" style={{ marginTop: "1rem", marginBottom: 0 }}>
            No role on this wallet. Ask an admin to register it.
          </p>
        )}
      </div>

      <PageHeader title="Status" />
      <SystemStatus embedded />
    </section>
  );
}
