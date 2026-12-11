import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import EvidenceTable from "../components/EvidenceTable";
import PageHeader from "../components/PageHeader";
import StatusLegend from "../components/StatusLegend";
import Button from "../components/ui/Button";
import Select from "../components/ui/Select";
import { useAsync } from "../hooks/useAsync";
import { useChainRefresh } from "../hooks/useChainRefresh";
import { listEvidence } from "../services/evidence";
import { listUsers } from "../services/users";
import { downloadEvidenceCsv } from "../utils/exportCsv";
import { filterEvidence } from "../utils/filters";
import { STATUS_LABELS } from "../utils/format";

const EMPTY = { query: "", status: "", submitter: "", custodian: "", from: "", to: "" };

async function load() {
  const [records, users] = await Promise.all([listEvidence(), listUsers()]);
  const names = Object.fromEntries(users.map((u) => [u.address.toLowerCase(), u.name]));
  return { records, users, names, loadedAt: new Date() };
}

export default function EvidenceList() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({ ...EMPTY, query: params.get("case") ?? "" }));
  const { data, error, loading, refresh } = useAsync(load, []);
  useChainRefresh(refresh);

  const setField = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });
  const setSelect = (key) => (value) => setFilters({ ...filters, [key]: value ?? "" });
  const visible = useMemo(
    () => (data ? filterEvidence(data.records, filters) : []),
    [data, filters],
  );

  const statusOptions = [
    { value: null, label: "All statuses" },
    ...STATUS_LABELS.map((s, i) => ({ value: String(i), label: s })),
  ];
  const userOptions = (blank) => [
    { value: null, label: blank },
    ...(data?.users.map((u) => ({ value: u.address, label: u.name })) ?? []),
  ];

  function clear() {
    setFilters(EMPTY);
    setParams({});
  }

  return (
    <section className="portal-panel">
      <PageHeader
        title="Evidence"
        actions={
          <>
            <Button className="secondary" onClick={refresh} busy={loading}>
              Refresh
            </Button>
            <Button
              className="secondary"
              disabled={!visible.length}
              onClick={() => downloadEvidenceCsv(visible, data?.names)}
            >
              Export
            </Button>
          </>
        }
      />

      <div className="card filters">
        <label className="wide">
          Search
          <input
            value={filters.query}
            onChange={setField("query")}
            placeholder="ID, case, hash, or CID"
          />
        </label>
        <label>
          Status
          <Select
            value={filters.status}
            onChange={setSelect("status")}
            options={statusOptions}
            placeholder="All statuses"
            aria-label="Filter by status"
          />
        </label>
        <label>
          Submitter
          <Select
            value={filters.submitter}
            onChange={setSelect("submitter")}
            options={userOptions("Anyone")}
            placeholder="Anyone"
            aria-label="Filter by submitter"
          />
        </label>
        <label>
          Custodian
          <Select
            value={filters.custodian}
            onChange={setSelect("custodian")}
            options={userOptions("Anyone")}
            placeholder="Anyone"
            aria-label="Filter by custodian"
          />
        </label>
        <label>
          Registered from
          <input type="date" value={filters.from} onChange={setField("from")} />
        </label>
        <label>
          Registered to
          <input type="date" value={filters.to} onChange={setField("to")} />
        </label>
        <div className="filter-actions">
          <Button className="secondary" onClick={clear}>
            Clear
          </Button>
        </div>
      </div>

      {error && <div className="banner fail">{error}</div>}
      {loading && !data && <p className="muted">Loading…</p>}
      {data && (
        <div className="card">
          <div className="row between register-meta">
            <p className="muted small" style={{ margin: 0 }}>
              {visible.length}/{data.records.length}
            </p>
            <StatusLegend />
          </div>
          <EvidenceTable
            records={visible}
            names={data.names}
            empty={data.records.length ? "No matches." : "No evidence yet."}
          />
        </div>
      )}
    </section>
  );
}
