import { formatTime, shortHex, STATUS_LABELS, verdictLabel } from "../utils/format";

function describe(entry, name) {
  switch (entry.type) {
    case "EvidenceRegistered":
      return {
        title: `Registered by ${name(entry.actor)}`,
        detail: `Case ${entry.caseRef}`,
        tone: "info",
      };
    case "CustodyTransferred": {
      const override = entry.actor.toLowerCase() !== entry.from.toLowerCase();
      return {
        title: `Custody transferred: ${name(entry.from)} → ${name(entry.to)}`,
        detail: [override && `Reassigned by ${name(entry.actor)} (Administrator)`, entry.remark]
          .filter(Boolean)
          .join(" · "),
        tone: "info",
      };
    }
    case "EvidenceAccessed":
      return { title: `Accessed by ${name(entry.actor)}`, detail: entry.remark, tone: "muted" };
    case "StatusChanged":
      return {
        title: `Status: ${STATUS_LABELS[entry.fromStatus]} → ${STATUS_LABELS[entry.toStatus]}`,
        detail: `by ${name(entry.actor)}`,
        tone: "muted",
      };
    case "VerificationRecorded":
      return {
        title: `${verdictLabel(entry.matched)} — verified by ${name(entry.actor)}`,
        detail: `Presented SHA-256 ${shortHex(entry.presentedHash, 8)}`,
        tone: entry.matched ? "ok" : "fail",
      };
    case "EvidenceArchived":
      return { title: `Archived by ${name(entry.actor)}`, detail: entry.remark, tone: "muted" };
    default:
      return { title: entry.type, detail: "", tone: "muted" };
  }
}

/** Chronological custody history of one evidence item (read from contract events). */
export default function Timeline({ entries, names }) {
  const name = (addr) => names[addr.toLowerCase()] ?? shortHex(addr, 4);
  if (!entries.length) return <p className="muted">No events recorded.</p>;
  return (
    <ol className="timeline">
      {entries.map((e) => {
        const d = describe(e, name);
        return (
          <li key={`${e.txHash}-${e.logIndex}`} className={`tl-${d.tone}`}>
            <div className="tl-title">{d.title}</div>
            {d.detail && <div className="tl-detail">{d.detail}</div>}
            <div className="tl-meta mono">
              {formatTime(e.timestamp)} · block {e.blockNumber} · tx {shortHex(e.txHash, 6)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
