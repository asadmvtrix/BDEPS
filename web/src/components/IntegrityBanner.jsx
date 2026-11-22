export default function IntegrityBanner({ matched }) {
  return matched ? (
    <div className="banner ok" role="status">
      <strong>Integrity Confirmed</strong>
      <span>The file is identical to the evidence registered on the blockchain.</span>
    </div>
  ) : (
    <div className="banner fail" role="alert">
      <strong>Tampering Detected</strong>
      <span>The file differs from the evidence registered on the blockchain.</span>
    </div>
  );
}
