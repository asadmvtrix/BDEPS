import { useEffect, useState } from "react";
import { getDeployment, readContract } from "../services/contract";
import { nodeInfo } from "../services/ipfs";
import { connectWallet, hasMetaMask } from "../services/wallet";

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
  const [chain, setChain] = useState({});
  const [ipfs, setIpfs] = useState({});
  const [wallet, setWallet] = useState({});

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
    setWallet(
      hasMetaMask()
        ? { ok: undefined, text: "MetaMask detected — not connected" }
        : { ok: false, text: "MetaMask not installed" },
    );
  }, []);

  async function onConnect() {
    try {
      const account = await connectWallet();
      setWallet({ ok: true, text: `Connected: ${account}` });
    } catch (e) {
      setWallet({ ok: false, text: e.message });
    }
  }

  return (
    <section>
      <h1>System status</h1>
      <ul className="checks">
        <Check label="Blockchain" state={chain} />
        <Check label="IPFS" state={ipfs} />
        <Check label="Wallet" state={wallet} />
      </ul>
      {hasMetaMask() && !wallet.ok && <button onClick={onConnect}>Connect MetaMask</button>}
    </section>
  );
}
