import { verdictLabel } from "../utils/format";

export default function IntegrityBanner({ matched }) {
  return matched ? (
    <div className="banner ok" role="status">
      <strong>{verdictLabel(true)}</strong>
      <span>The file is identical to the evidence registered on the blockchain.</span>
    </div>
  ) : (
    <div className="banner fail" role="alert">
      <strong>{verdictLabel(false)}</strong>
      <span>The file differs from the evidence registered on the blockchain.</span>
    </div>
  );
}
