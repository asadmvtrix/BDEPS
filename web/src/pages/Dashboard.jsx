import { Link, useNavigate } from "react-router-dom";
import EvidenceTable from "../components/EvidenceTable";
import PageHeader from "../components/PageHeader";
import StatTiles from "../components/StatTiles";
import Button from "../components/ui/Button";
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
  if (!entries.length) return <p className="muted">None yet.</p>;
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
          <h2>Verifications</h2>
          <Link to="/users">Users</Link>
        </div>
        <VerificationTable entries={verifications} names={names} />
      </div>
      <div className="card">
        <h2>Latest</h2>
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
          <h2>Custody</h2>
          <Link to="/submit">Submit</Link>
        </div>
        <EvidenceTable records={custody} names={names} empty="Nothing in custody." />
      </div>
      <div className="card">
        <h2>Submissions</h2>
        <EvidenceTable records={mine.slice(0, 5)} names={names} empty="No submissions yet." />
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
          <h2>Queue</h2>
          <Link to="/verify">Verify</Link>
        </div>
        <EvidenceTable
          records={[...awaiting, ...analysing]}
          names={names}
          empty="Queue empty."
        />
      </div>
      <div className="card">
        <h2>Verifications</h2>
        <VerificationTable entries={mine} names={names} />
      </div>
    </>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { account, role, profile } = useWallet();
  const { data, error, loading, refresh } = useAsync(load, []);
  useChainRefresh(refresh);
  const me = account.toLowerCase();

  const headerAction =
    role === "submitter" ? (
      <Button onClick={() => navigate("/submit")}>Submit</Button>
    ) : role === "verifier" ? (
      <Button onClick={() => navigate("/verify")}>Verify</Button>
    ) : (
      <Button className="secondary" onClick={() => navigate("/users")}>
        Users
      </Button>
    );

  return (
    <section className="portal-panel">
      <PageHeader
        title={profile?.name ? `${profile.name}` : ROLE_LABELS[role]}
        actions={headerAction}
      />
      {error && <div className="banner fail">{error}</div>}
      {loading && !data && <p className="muted">Loading…</p>}
      {data && role === "admin" && <AdminView {...data} />}
      {data && role === "submitter" && <SubmitterView me={me} {...data} />}
      {data && role === "verifier" && <VerifierView me={me} {...data} />}
    </section>
  );
}
