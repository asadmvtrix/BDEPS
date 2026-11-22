import { useWallet } from "../hooks/useWallet";
import Dashboard from "./Dashboard";
import SystemStatus from "./SystemStatus";

/** Role dashboard for registered users; otherwise an introduction and the system checks. */
export default function Home() {
  const { account, role } = useWallet();
  if (account && role === undefined)
    return <p className="muted">Checking your role on the blockchain…</p>;
  if (account && role) return <Dashboard />;

  return (
    <>
      <section className="card intro">
        <h1>Blockchain-Based Digital Evidence Preservation System</h1>
        <p>
          BDEPS records the SHA-256 fingerprint of every evidence file on a private Ethereum
          network, stores the file on IPFS, and logs each submission, access, custody transfer and
          verification permanently.
        </p>
        {account && (
          <p className="banner fail">
            The connected account has no active role. An Administrator must register it before it
            can be used.
          </p>
        )}
      </section>
      <SystemStatus />
    </>
  );
}
