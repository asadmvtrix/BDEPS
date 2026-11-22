import { useParams } from "react-router-dom";
import Details from "../components/Details";
import StatusBadge from "../components/StatusBadge";
import { useAsync } from "../hooks/useAsync";
import { getEvidence, getMetadata } from "../services/evidence";
import { userNames } from "../services/users";
import { formatBytes, formatTime, shortHex } from "../utils/format";

async function load(id) {
  const [record, names] = await Promise.all([getEvidence(id), userNames()]);
  let metadata = null;
  let metadataError = null;
  try {
    metadata = await getMetadata(record);
  } catch (err) {
    metadataError = err.message;
  }
  return { record, names, metadata, metadataError };
}

export default function EvidenceDetail() {
  const { id } = useParams();
  const { data, error, loading } = useAsync(() => load(BigInt(id)), [id]);

  if (error) return <div className="banner fail">{error}</div>;
  if (loading || !data) return <p className="muted">Loading…</p>;

  const { record: r, names, metadata: m, metadataError } = data;
  const person = (addr) => `${names[addr.toLowerCase()] ?? "Unknown"} (${shortHex(addr, 4)})`;

  return (
    <section>
      <div className="row between">
        <h1>
          Evidence #{r.id.toString()} {m?.title && <span className="muted">· {m.title}</span>}
        </h1>
        <StatusBadge status={r.status} />
      </div>

      <div className="card">
        <h2>On-chain record</h2>
        <Details
          rows={[
            ["Case reference", r.caseRef],
            ["Submitter", person(r.submitter)],
            ["Current custodian", person(r.custodian)],
            ["Registered", formatTime(r.registeredAt)],
            ["SHA-256", r.fileHash, { mono: true }],
            ["File CID", r.cid, { mono: true }],
            ["Metadata CID", r.metadataCid, { mono: true }],
          ]}
        />
      </div>

      <div className="card">
        <h2>Metadata (IPFS)</h2>
        {metadataError && <div className="banner fail">{metadataError}</div>}
        {m && (
          <Details
            rows={[
              ["Title", m.title],
              ["Type", m.evidenceType],
              ["Description", m.description || "—"],
              ["Collected by", m.collection?.collectedBy || "—"],
              ["Collected at", m.collection?.collectedAt || "—"],
              ["Location", m.collection?.location || "—"],
              ["File", `${m.file?.name} · ${m.file?.mime} · ${formatBytes(m.file?.size ?? 0)}`],
            ]}
          />
        )}
      </div>
    </section>
  );
}
