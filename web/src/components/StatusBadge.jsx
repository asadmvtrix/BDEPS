import { STATUS_LABELS } from "../utils/format";

const CLASSES = ["registered", "analysis", "verified", "flagged", "archived"];

export default function StatusBadge({ status }) {
  return (
    <span className={`badge ${CLASSES[status]}`} title={STATUS_LABELS[status]}>
      {STATUS_LABELS[status]}
    </span>
  );
}
