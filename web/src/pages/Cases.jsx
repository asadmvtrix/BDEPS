import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import { useAsync } from "../hooks/useAsync";
import { useChainRefresh } from "../hooks/useChainRefresh";
import { listEvidence } from "../services/evidence";
import { groupByCase } from "../utils/filters";
import { formatTime } from "../utils/format";

export default function Cases() {
  const { data: records, error, loading, refresh } = useAsync(listEvidence, []);
  useChainRefresh(refresh);
  const [query, setQuery] = useState("");

  const cases = useMemo(() => {
    const all = records ? groupByCase(records) : [];
    const q = query.trim().toLowerCase();
    return q ? all.filter((c) => c.caseRef.toLowerCase().includes(q)) : all;
  }, [records, query]);

  return (
    <section>
      <h1>Cases</h1>
      <div className="card filters">
        <label className="wide">
          Search cases
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Case reference"
          />
        </label>
      </div>

      {error && <div className="banner fail">{error}</div>}
      {loading && !records && <p className="muted">Loading…</p>}
      {records && (
        <div className="card">
          {cases.length === 0 ? (
            <p className="muted">
              {records.length ? "No case matches." : "No evidence registered yet."}
            </p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Case reference</th>
                  <th>Items</th>
                  <th>Status breakdown</th>
                  <th>Submitters</th>
                  <th>First registered</th>
                  <th>Last registered</th>
                </tr>
              </thead>
              <tbody>
                {cases.map((c) => (
                  <tr key={c.caseRef}>
                    <td>
                      <Link to={`/evidence?case=${encodeURIComponent(c.caseRef)}`}>
                        {c.caseRef}
                      </Link>
                    </td>
                    <td>{c.count}</td>
                    <td className="badges">
                      {c.statusCounts.map((n, status) =>
                        n ? (
                          <span key={status}>
                            <StatusBadge status={status} /> {n}
                          </span>
                        ) : null,
                      )}
                    </td>
                    <td>{c.submitters.size}</td>
                    <td>{formatTime(c.firstRegisteredAt)}</td>
                    <td>{formatTime(c.lastRegisteredAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
