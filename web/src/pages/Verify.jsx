import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Details from "../components/Details";
import IntegrityBanner from "../components/IntegrityBanner";
import PageHeader from "../components/PageHeader";
import TxStatus from "../components/TxStatus";
import Button from "../components/ui/Button";
import { useTx } from "../hooks/useTx";
import { useWallet } from "../hooks/useWallet";
import { checkIntegrity, recordVerification } from "../services/evidence";
import { describeError } from "../utils/errors";
import { formatTime, STATUS_LABELS, verdictLabel } from "../utils/format";

export default function Verify() {
  const { role } = useWallet();
  const [params] = useSearchParams();
  const [id, setId] = useState(params.get("id") ?? "");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [recorded, setRecorded] = useState(null);
  const tx = useTx();
  const isVerifier = role === "verifier";

  async function run(useStoredCopy) {
    setError(null);
    setResult(null);
    setRecorded(null);
    tx.reset();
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

  async function record() {
    const res = await tx.run("Record verification", () =>
      recordVerification(result.record.id, result.computedHash),
    );
    if (res) setRecorded(res);
  }

  return (
    <section className="portal-panel">
      <PageHeader title="Verify" />
      <div className="card form">
        <div className="grid2">
          <label>
            Evidence ID
            <input type="number" min="1" value={id} onChange={(e) => setId(e.target.value)} />
          </label>
          <label>
            File
            <input type="file" onChange={(e) => setFile(e.target.files[0] ?? null)} />
          </label>
        </div>
        <div className="row">
          <Button onClick={() => run(false)} busy={busy}>
            Verify file
          </Button>
          <Button className="secondary" onClick={() => run(true)} busy={busy}>
            Verify IPFS copy
          </Button>
        </div>
      </div>

      {error && <div className="banner fail">{error}</div>}

      {result && (
        <>
          <IntegrityBanner matched={result.matched} />
          <div className="card">
            <Details
              rows={[
                [
                  "Evidence",
                  <Link key="ev" to={`/evidence/${result.record.id}`}>
                    #{result.record.id.toString()} · case {result.record.caseRef}
                  </Link>,
                ],
                ["Status", STATUS_LABELS[result.record.status]],
                ["Registered", formatTime(result.record.registeredAt)],
                ["Checked", result.source],
                ["On-chain hash", result.record.fileHash, { mono: true, copy: true }],
                ["Computed hash", result.computedHash, { mono: true, copy: true }],
              ]}
            />
            {isVerifier && !recorded && (
              <div className="row top-gap">
                <Button onClick={record} busy={tx.busy}>
                  Record on-chain
                </Button>
              </div>
            )}
          </div>
          <TxStatus state={tx.state} />
          {recorded && (
            <p className="muted small">
              Recorded: <strong>{verdictLabel(recorded.matched)}</strong>
            </p>
          )}
        </>
      )}
    </section>
  );
}
