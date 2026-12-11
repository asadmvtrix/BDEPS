import { useEffect, useState } from "react";
import PageHeader from "../components/PageHeader";
import Button from "../components/ui/Button";
import { useWallet } from "../hooks/useWallet";
import { getDeployment, readContract } from "../services/contract";
import { nodeInfo } from "../services/ipfs";

function Check({ label, state }) {
  const cls = state.ok === undefined ? "pending" : state.ok ? "ok" : "fail";
  return (
    <li className={`check ${cls}`}>
      <strong>{label}</strong>
      <span>{state.text ?? "checking…"}</span>
    </li>
  );
}

export default function SystemStatus({ embedded = false }) {
  const { account, connect, disconnect, busy, hasMetaMask } = useWallet();
  const [chain, setChain] = useState({});
  const [ipfs, setIpfs] = useState({});
  const [tick, setTick] = useState(0);
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    setChain({});
    setIpfs({});
    (async () => {
      try {
        const c = readContract();
        const deployment = getDeployment();
        const [version, count] = await Promise.all([c.VERSION(), c.evidenceCount()]);
        setChain({
          ok: true,
          text: `EvidenceRegistry ${version} at ${deployment.address} · ${count} item(s) · chain ${deployment.chainId ?? 31337}`,
        });
      } catch (e) {
        setChain({ ok: false, text: e.shortMessage ?? e.message });
      }
    })();
    (async () => {
      try {
        const info = await nodeInfo();
        setIpfs({ ok: true, text: `Kubo ${info.AgentVersion} · peer ${info.ID.slice(0, 12)}…` });
      } catch (e) {
        setIpfs({ ok: false, text: e.message });
      }
    })();
  }, [tick]);

  const wallet = account
    ? { ok: true, text: account }
    : hasMetaMask
      ? { ok: undefined, text: "Not connected" }
      : { ok: false, text: "MetaMask missing" };
  const browser = online
    ? { ok: true, text: "Online" }
    : { ok: false, text: "Offline" };

  return (
    <section className="portal-panel">
      {!embedded && (
        <PageHeader
          title="Status"
          actions={
            <Button className="secondary" onClick={() => setTick((n) => n + 1)}>
              Re-check
            </Button>
          }
        />
      )}
      <ul className="checks">
        <Check label="Blockchain" state={chain} />
        <Check label="IPFS" state={ipfs} />
        <Check label="Wallet" state={wallet} />
        <Check label="Browser" state={browser} />
      </ul>
      <div className="row">
        {embedded && (
          <Button className="secondary" onClick={() => setTick((n) => n + 1)}>
            Re-check
          </Button>
        )}
        {hasMetaMask && !account && (
          <Button onClick={connect} busy={busy}>
            {busy ? "Connecting…" : "Connect"}
          </Button>
        )}
        {hasMetaMask && account && (
          <Button className="danger" onClick={disconnect} busy={busy}>
            Disconnect
          </Button>
        )}
      </div>
    </section>
  );
}
