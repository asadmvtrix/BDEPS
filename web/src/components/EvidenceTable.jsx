import { Link } from "react-router-dom";
import { formatTime, shortHex } from "../utils/format";
import StatusBadge from "./StatusBadge";
import Tooltip from "./ui/Tooltip";

export default function EvidenceTable({ records, names, empty = "No evidence found." }) {
  const name = (addr) => names[addr.toLowerCase()] ?? shortHex(addr, 4);
  if (!records.length) return <p className="muted">{empty}</p>;
  return (
    <div className="table-wrap">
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
          {records.map((r) => (
            <tr key={r.id}>
              <td>
                <Link to={`/evidence/${r.id}`}>#{r.id.toString()}</Link>
              </td>
              <td>
                <Link to={`/evidence?case=${encodeURIComponent(r.caseRef)}`}>{r.caseRef}</Link>
              </td>
              <td>
                <StatusBadge status={r.status} />
              </td>
              <td>
                <Tooltip content={r.submitter}>{name(r.submitter)}</Tooltip>
              </td>
              <td>
                <Tooltip content={r.custodian}>{name(r.custodian)}</Tooltip>
              </td>
              <td>{formatTime(r.registeredAt)}</td>
              <td className="mono">
                <Tooltip content={r.fileHash}>{shortHex(r.fileHash, 6)}</Tooltip>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
