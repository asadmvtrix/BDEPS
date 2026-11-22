import { useEffect, useState } from "react";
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

export default function SystemStatus() {
  const { account, connect, hasMetaMask } = useWallet();
  const [chain, setChain] = useState({});
  const [ipfs, setIpfs] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const c = readContract();
        const [version, count] = await Promise.all([c.VERSION(), c.evidenceCount()]);
        setChain({
          ok: true,
          text: `EvidenceRegistry ${version} at ${getDeployment().address} · ${count} item(s)`,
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
  }, []);

  const wallet = account
    ? { ok: true, text: `Connected: ${account}` }
    : hasMetaMask
      ? { ok: undefined, text: "MetaMask detected — not connected" }
      : { ok: false, text: "MetaMask not installed" };

  return (
    <section>
      <h1>System status</h1>
      <ul className="checks">
        <Check label="Blockchain" state={chain} />
        <Check label="IPFS" state={ipfs} />
        <Check label="Wallet" state={wallet} />
      </ul>
      {hasMetaMask && !account && <button onClick={connect}>Connect MetaMask</button>}
    </section>
  );
}
