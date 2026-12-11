import { STATUS_LABELS } from "../utils/format";
import StatusBadge from "./StatusBadge";

/** Compact status key for register / dashboard panels. */
export default function StatusLegend() {
  return (
    <div className="status-legend" aria-label="Status legend">
      {STATUS_LABELS.map((label, status) => (
        <span key={label} className="status-legend-item">
          <StatusBadge status={status} />
          <span className="status-legend-label">{label}</span>
        </span>
      ))}
    </div>
  );
}
