import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import EvidenceTable from "../components/EvidenceTable";
import { useAsync } from "../hooks/useAsync";
import { useChainRefresh } from "../hooks/useChainRefresh";
import { listEvidence } from "../services/evidence";
import { listUsers } from "../services/users";
import { filterEvidence } from "../utils/filters";
import { STATUS_LABELS } from "../utils/format";

const EMPTY = { query: "", status: "", submitter: "", custodian: "", from: "", to: "" };

async function load() {
  const [records, users] = await Promise.all([listEvidence(), listUsers()]);
  const names = Object.fromEntries(users.map((u) => [u.address.toLowerCase(), u.name]));
  return { records, users, names };
}

export default function EvidenceList() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({ ...EMPTY, query: params.get("case") ?? "" }));
  const { data, error, loading, refresh } = useAsync(load, []);
  useChainRefresh(refresh);

  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });
  const visible = useMemo(
    () => (data ? filterEvidence(data.records, filters) : []),
    [data, filters],
  );

  function clear() {
    setFilters(EMPTY);
    setParams({});
  }

  return (
    <section>
      <h1>Evidence</h1>

      <div className="card filters">
        <label className="wide">
          Search
          <input
            value={filters.query}
            onChange={set("query")}
            placeholder="Evidence ID, case reference, SHA-256 or CID"
          />
        </label>
        <label>
          Status
          <select value={filters.status} onChange={set("status")}>
            <option value="">All</option>
            {STATUS_LABELS.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Submitter
          <select value={filters.submitter} onChange={set("submitter")}>
            <option value="">Anyone</option>
            {data?.users.map((u) => (
              <option key={u.address} value={u.address}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Custodian
          <select value={filters.custodian} onChange={set("custodian")}>
            <option value="">Anyone</option>
            {data?.users.map((u) => (
              <option key={u.address} value={u.address}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Registered from
          <input type="date" value={filters.from} onChange={set("from")} />
        </label>
        <label>
          Registered to
          <input type="date" value={filters.to} onChange={set("to")} />
        </label>
        <div className="filter-actions">
          <button className="secondary" onClick={clear}>
            Clear filters
          </button>
        </div>
      </div>

      {error && <div className="banner fail">{error}</div>}
      {loading && !data && <p className="muted">Loading…</p>}
      {data && (
        <div className="card">
          <p className="muted small">
            Showing {visible.length} of {data.records.length} item(s)
          </p>
          <EvidenceTable
            records={visible}
            names={data.names}
            empty={
              data.records.length
                ? "No evidence matches these filters."
                : "No evidence registered yet."
            }
          />
        </div>
      )}
    </section>
  );
}
