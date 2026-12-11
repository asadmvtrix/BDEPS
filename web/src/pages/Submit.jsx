import { useState } from "react";
import { Link } from "react-router-dom";
import Details from "../components/Details";
import PageHeader from "../components/PageHeader";
import StepList from "../components/StepList";
import Button from "../components/ui/Button";
import Select from "../components/ui/Select";
import { SUBMIT_STEPS, submitEvidence, validateSubmission } from "../services/evidence";
import { sha256Hex } from "../services/hash";
import { gatewayUrl } from "../services/ipfs";
import { describeError } from "../utils/errors";
import { formatBytes } from "../utils/format";
import { LIMITS } from "../utils/validation";
import { EVIDENCE_TYPES } from "../utils/metadata";

const EMPTY = {
  caseRef: "",
  title: "",
  evidenceType: "document",
  description: "",
  collectedBy: "",
  collectedAt: "",
  location: "",
};

export default function Submit() {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [step, setStep] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const busy = step !== null && step !== "done" && !error;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function onFile(e) {
    const picked = e.target.files[0] ?? null;
    setFile(picked);
    setPreview(null);
    setResult(null);
    setError(null);
    setStep(null);
    if (picked) setPreview(await sha256Hex(picked));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setResult(null);
    const payload = {
      ...form,
      file,
      collection: {
        collectedBy: form.collectedBy,
        collectedAt: form.collectedAt,
        location: form.location,
      },
    };
    const problem = validateSubmission(payload);
    if (problem) return setError(problem);
    try {
      setStep(SUBMIT_STEPS[0][0]);
      const res = await submitEvidence(payload, setStep);
      setStep("done");
      setResult(res);
    } catch (err) {
      setError(describeError(err));
    }
  }

  return (
    <section className="portal-panel">
      <PageHeader title="Submit" />
      <form className="card form" onSubmit={onSubmit}>
        <div className="grid2">
          <label>
            Case *
            <input
              value={form.caseRef}
              onChange={set("caseRef")}
              placeholder="CASE-001"
              maxLength={LIMITS.caseRef}
            />
          </label>
          <label>
            Title *
            <input
              value={form.title}
              onChange={set("title")}
              placeholder="Title"
              maxLength={LIMITS.title}
            />
          </label>
          <label>
            Type
            <Select
              value={form.evidenceType}
              onChange={(evidenceType) => setForm({ ...form, evidenceType })}
              options={EVIDENCE_TYPES.map((t) => ({ value: t, label: t }))}
              aria-label="Evidence type"
            />
          </label>
          <label>
            Collected by
            <input value={form.collectedBy} onChange={set("collectedBy")} maxLength={LIMITS.name} />
          </label>
          <label>
            Collected at
            <input type="datetime-local" value={form.collectedAt} onChange={set("collectedAt")} />
          </label>
          <label>
            Location
            <input value={form.location} onChange={set("location")} maxLength={LIMITS.title} />
          </label>
        </div>
        <label>
          Description
          <textarea
            rows={3}
            value={form.description}
            onChange={set("description")}
            maxLength={LIMITS.text}
          />
        </label>
        <label>
          File * (max 50 MB)
          <input type="file" onChange={onFile} />
        </label>
        {file && (
          <Details
            rows={[
              ["File", `${file.name} · ${formatBytes(file.size)}`],
              ["SHA-256", preview ?? "computing…", { mono: true, copy: preview }],
            ]}
          />
        )}
        <div>
          <Button type="submit" busy={busy}>
            {busy ? "Submitting…" : "Register"}
          </Button>
        </div>
      </form>

      {step && <StepList steps={SUBMIT_STEPS} current={step} failed={Boolean(error)} />}
      {error && <div className="banner fail">{error}</div>}

      {result && (
        <div className="card">
          <h2>
            Registered <Link to={`/evidence/${result.id}`}>#{result.id.toString()}</Link>
          </h2>
          <Details
            rows={[
              ["SHA-256", result.fileHash, { mono: true, copy: true }],
              [
                "File CID",
                <a key="cid" href={gatewayUrl(result.cid)} target="_blank" rel="noreferrer">
                  {result.cid}
                </a>,
                { mono: true, copy: result.cid },
              ],
              ["Metadata CID", result.metadataCid, { mono: true, copy: true }],
              ["Transaction", result.txHash, { mono: true, copy: true }],
              ["Block", String(result.blockNumber)],
            ]}
          />
        </div>
      )}
    </section>
  );
}
