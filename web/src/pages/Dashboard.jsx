import { Link } from "react-router-dom";
import EvidenceTable from "../components/EvidenceTable";
import StatTiles from "../components/StatTiles";
import { useAsync } from "../hooks/useAsync";
import { useChainRefresh } from "../hooks/useChainRefresh";
import { useWallet } from "../hooks/useWallet";
import { listEvidence, recentVerifications } from "../services/evidence";
import { listUsers } from "../services/users";
import { countByStatus } from "../utils/filters";
import { formatTime, shortHex, STATUS, STATUS_LABELS, verdictLabel } from "../utils/format";
import { ROLE_LABELS } from "../utils/roles";

async function load() {
  const [records, users, verifications] = await Promise.all([
    listEvidence(),
    listUsers(),
    recentVerifications(8),
  ]);
  const names = Object.fromEntries(users.map((u) => [u.address.toLowerCase(), u.name]));
  return { records, users, verifications, names };
}

function VerificationTable({ entries, names }) {
  const name = (addr) => names[addr.toLowerCase()] ?? shortHex(addr, 4);
  if (!entries.length) return <p className="muted">No verifications recorded yet.</p>;
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Evidence</th>
          <th>Result</th>
          <th>Verifier</th>
          <th>Time</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((v) => (
          <tr key={`${v.txHash}-${v.logIndex}`}>
            <td>
              <Link to={`/evidence/${v.evidenceId}`}>#{v.evidenceId.toString()}</Link>
            </td>
            <td className={v.matched ? "text-ok" : "text-fail"}>{verdictLabel(v.matched)}</td>
            <td>{name(v.actor)}</td>
            <td>{formatTime(v.timestamp)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AdminView({ records, users, verifications, names }) {
  const byStatus = countByStatus(records);
  const active = users.filter((u) => u.active);
  const roleCount = (r) => active.filter((u) => u.role === r).length;
  return (
    <>
      <StatTiles
        tiles={[
          { label: "Evidence items", value: records.length },
          ...STATUS_LABELS.map((s, i) => ({
            label: s,
            value: byStatus[i],
            tone: i === 3 && byStatus[i] ? "fail" : undefined,
          })),
        ]}
      />
      <StatTiles
        tiles={[
          { label: "Active users", value: active.length },
          ...Object.keys(ROLE_LABELS).map((r) => ({
            label: `${ROLE_LABELS[r]}s`,
            value: roleCount(r),
          })),
          { label: "Deactivated", value: users.length - active.length },
        ]}
      />
      <div className="card">
        <div className="row between">
          <h2>Recent verification results</h2>
          <Link to="/users">Manage users</Link>
        </div>
        <VerificationTable entries={verifications} names={names} />
      </div>
      <div className="card">
        <h2>Latest evidence</h2>
        <EvidenceTable
          records={records.slice(0, 5)}
          names={names}
          empty="No evidence registered yet."
        />
      </div>
    </>
  );
}

function SubmitterView({ me, records, names }) {
  const mine = records.filter((r) => r.submitter.toLowerCase() === me);
  const custody = records.filter(
    (r) => r.custodian.toLowerCase() === me && r.status !== STATUS.Archived,
  );
  return (
    <>
      <StatTiles
        tiles={[
          { label: "My submissions", value: mine.length },
          { label: "In my custody", value: custody.length },
          {
            label: "Verified",
            value: mine.filter((r) => r.status === STATUS.Verified).length,
            tone: "ok",
          },
          {
            label: "Flagged",
            value: mine.filter((r) => r.status === STATUS.Flagged).length,
            tone: "fail",
          },
        ]}
      />
      <div className="card">
        <div className="row between">
          <h2>In my custody</h2>
          <Link to="/submit">Submit new evidence</Link>
        </div>
        <EvidenceTable records={custody} names={names} empty="Nothing is in your custody." />
      </div>
      <div className="card">
        <h2>My recent submissions</h2>
        <EvidenceTable
          records={mine.slice(0, 5)}
          names={names}
          empty="You have not submitted evidence yet."
        />
      </div>
    </>
  );
}

function VerifierView({ me, records, verifications, names }) {
  const custody = records.filter((r) => r.custodian.toLowerCase() === me);
  const awaiting = custody.filter((r) => r.status === STATUS.Registered);
  const analysing = custody.filter((r) => r.status === STATUS.UnderAnalysis);
  const mine = verifications.filter((v) => v.actor.toLowerCase() === me);
  return (
    <>
      <StatTiles
        tiles={[
          { label: "Awaiting analysis", value: awaiting.length },
          { label: "Under analysis", value: analysing.length },
          {
            label: "In my custody",
            value: custody.filter((r) => r.status !== STATUS.Archived).length,
          },
          { label: "My recent verifications", value: mine.length },
        ]}
      />
      <div className="card">
        <div className="row between">
          <h2>Work queue</h2>
          <Link to="/verify">Open verification module</Link>
        </div>
        <EvidenceTable
          records={[...awaiting, ...analysing]}
          names={names}
          empty="No evidence is waiting for you."
        />
      </div>
      <div className="card">
        <h2>My recent verifications</h2>
        <VerificationTable entries={mine} names={names} />
      </div>
    </>
  );
}

export default function Dashboard() {
  const { account, role, profile } = useWallet();
  const { data, error, loading, refresh } = useAsync(load, []);
  useChainRefresh(refresh);
  const me = account.toLowerCase();

  return (
    <section>
      <h1>
        {ROLE_LABELS[role]} dashboard <span className="muted">· {profile?.name}</span>
      </h1>
      {error && <div className="banner fail">{error}</div>}
      {loading && !data && <p className="muted">Loading…</p>}
      {data && role === "admin" && <AdminView {...data} />}
      {data && role === "submitter" && <SubmitterView me={me} {...data} />}
      {data && role === "verifier" && <VerifierView me={me} {...data} />}
    </section>
  );
}
