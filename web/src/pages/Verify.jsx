import { useState } from "react";
import Details from "../components/Details";
import IntegrityBanner from "../components/IntegrityBanner";
import { checkIntegrity } from "../services/evidence";
import { describeError } from "../utils/errors";
import { formatTime, STATUS_LABELS } from "../utils/format";

export default function Verify() {
  const [id, setId] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  async function run(useStoredCopy) {
    setError(null);
    setResult(null);
    const n = Number(id);
    if (!Number.isInteger(n) || n < 1) return setError("Enter a valid evidence ID.");
    if (!useStoredCopy && !file) return setError("Choose the file to check.");
    setBusy(true);
    try {
      const res = await checkIntegrity(n, useStoredCopy ? null : file);
      setResult({ ...res, source: useStoredCopy ? "Stored IPFS copy" : file.name });
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Verify integrity</h1>
      <div className="card form">
        <div className="grid2">
          <label>
            Evidence ID
            <input type="number" min="1" value={id} onChange={(e) => setId(e.target.value)} />
          </label>
          <label>
            File to check
            <input type="file" onChange={(e) => setFile(e.target.files[0] ?? null)} />
          </label>
        </div>
        <div className="row">
          <button onClick={() => run(false)} disabled={busy}>
            Verify selected file
          </button>
          <button className="secondary" onClick={() => run(true)} disabled={busy}>
            Verify stored IPFS copy
          </button>
        </div>
      </div>

      {error && <div className="banner fail">{error}</div>}

      {result && (
        <>
          <IntegrityBanner matched={result.matched} />
          <div className="card">
            <Details
              rows={[
                ["Evidence", `#${result.record.id} · case ${result.record.caseRef}`],
                ["Status", STATUS_LABELS[result.record.status]],
                ["Registered", formatTime(result.record.registeredAt)],
                ["Submitter", result.record.submitter, { mono: true }],
                ["Checked", result.source],
                ["On-chain SHA-256", result.record.fileHash, { mono: true }],
                ["Computed SHA-256", result.computedHash, { mono: true }],
              ]}
            />
          </div>
        </>
      )}
    </section>
  );
}
