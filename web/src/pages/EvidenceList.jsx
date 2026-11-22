import { Link } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import { useAsync } from "../hooks/useAsync";
import { listEvidence } from "../services/evidence";
import { userNames } from "../services/users";
import { formatTime, shortHex } from "../utils/format";

async function load() {
  const [records, names] = await Promise.all([listEvidence(), userNames()]);
  return { records, names };
}

export default function EvidenceList() {
  const { data, error, loading, reload } = useAsync(load, []);
  const name = (addr) => data.names[addr.toLowerCase()] ?? shortHex(addr, 4);

  return (
    <section>
      <div className="row between">
        <h1>Evidence</h1>
        <button className="secondary" onClick={reload} disabled={loading}>
          Refresh
        </button>
      </div>
      {error && <div className="banner fail">{error}</div>}
      {loading && !data && <p className="muted">Loading…</p>}
      {data && data.records.length === 0 && <p className="muted">No evidence has been registered yet.</p>}
      {data && data.records.length > 0 && (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Case</th>
                <th>Status</th>
                <th>Submitter</th>
                <th>Custodian</th>
                <th>Registered</th>
                <th>SHA-256</th>
              </tr>
            </thead>
            <tbody>
              {data.records.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link to={`/evidence/${r.id}`}>#{r.id.toString()}</Link>
                  </td>
                  <td>{r.caseRef}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td>{name(r.submitter)}</td>
                  <td>{name(r.custodian)}</td>
                  <td>{formatTime(r.registeredAt)}</td>
                  <td className="mono">{shortHex(r.fileHash, 6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
