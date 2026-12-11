import { verdictLabel } from "../utils/format";

export default function IntegrityBanner({ matched }) {
  return matched ? (
    <div className="banner ok" role="status">
      <strong>{verdictLabel(true)}</strong>
      <span>Matches on-chain hash.</span>
    </div>
  ) : (
    <div className="banner fail" role="alert">
      <strong>{verdictLabel(false)}</strong>
      <span>Does not match on-chain hash.</span>
    </div>
  );
}
