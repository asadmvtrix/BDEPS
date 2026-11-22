export default function TxStatus({ state }) {
  if (state.status === "idle") return null;
  if (state.status === "pending") {
    return (
      <div className="banner pending">
        {state.label}: confirm in MetaMask and wait for the block…
      </div>
    );
  }
  if (state.status === "done")
    return <div className="banner ok">{state.label}: confirmed on-chain.</div>;
  return (
    <div className="banner fail">
      <strong>{state.label} failed</strong>
      <span>{state.error}</span>
    </div>
  );
}
