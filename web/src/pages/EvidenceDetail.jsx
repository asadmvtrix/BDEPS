import { useParams } from "react-router-dom";
import Details from "../components/Details";
import EvidenceActions from "../components/EvidenceActions";
import StatusBadge from "../components/StatusBadge";
import Timeline from "../components/Timeline";
import { useAsync } from "../hooks/useAsync";
import { useChainRefresh } from "../hooks/useChainRefresh";
import { getEvidence, getMetadata, getTimeline } from "../services/evidence";
import { hashesEqual } from "../services/hash";
import { listUsers } from "../services/users";
import { formatBytes, formatTime, shortHex, STATUS } from "../utils/format";

async function load(id) {
  const [record, users, timeline] = await Promise.all([
    getEvidence(id),
    listUsers(),
    getTimeline(id),
  ]);
  let metadata = null;
  let metadataError = null;
  try {
    metadata = await getMetadata(record);
  } catch (err) {
    metadataError = err.message;
  }
  const names = Object.fromEntries(users.map((u) => [u.address.toLowerCase(), u.name]));
  return { record, users, names, timeline, metadata, metadataError };
}

export default function EvidenceDetail() {
  const { id } = useParams();
  const { data, error, loading, refresh } = useAsync(() => load(BigInt(id)), [id]);
  useChainRefresh(refresh);

  if (error && !data) return <div className="banner fail">{error}</div>;
  if (loading || !data) return <p className="muted">Loading…</p>;

  const { record: r, users, names, timeline, metadata: m, metadataError } = data;
  const person = (addr) => `${names[addr.toLowerCase()] ?? "Unknown"} (${shortHex(addr, 4)})`;
  const verifications = timeline.filter((e) => e.type === "VerificationRecorded");
  const failed = verifications.filter((e) => !e.matched).length;
  const metadataMismatch = m && (!hashesEqual(m.file?.sha256, r.fileHash) || m.file?.cid !== r.cid);

  return (
    <section>
      <div className="row between">
        <h1>
          Evidence #{r.id.toString()} {m?.title && <span className="muted">· {m.title}</span>}
        </h1>
        <StatusBadge status={r.status} />
      </div>

      {failed > 0 && r.status !== STATUS.Flagged && (
        <div className="banner pending" role="alert">
          <strong>
            {failed} of {verifications.length} recorded verifications reported Tampering Detected
          </strong>
          <span>
            The status shows only the latest result. Review the verification entries in the custody
            timeline.
          </span>
        </div>
      )}
      {metadataMismatch && (
        <div className="banner fail" role="alert">
          <strong>Metadata does not match the on-chain record</strong>
          <span>
            The SHA-256 or CID inside the metadata JSON differs from the blockchain. The on-chain
            values are authoritative.
          </span>
        </div>
      )}

      <div className="split">
        <div>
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
                ["Metadata CID", r.metadataCid || "—", { mono: true }],
              ]}
            />
          </div>

          <div className="card">
            <h2>Metadata (IPFS)</h2>
            {metadataError && <div className="banner fail">{metadataError}</div>}
            {!m && !metadataError && <p className="muted">No metadata stored.</p>}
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

          <EvidenceActions record={r} users={users} fileName={m?.file?.name} onDone={refresh} />
        </div>

        <div className="card">
          <h2>Chain of custody</h2>
          <Timeline entries={timeline} names={names} />
        </div>
      </div>
    </section>
  );
}
