import { STATUS_LABELS, formatTime } from "./format";

/** Build and download a CSV of evidence rows for the current filter set. */
export function downloadEvidenceCsv(records, names = {}, filename = "bdeps-evidence.csv") {
  const header = [
    "id",
    "caseRef",
    "status",
    "submitter",
    "submitterName",
    "custodian",
    "custodianName",
    "registeredAt",
    "fileHash",
    "cid",
    "metadataCid",
  ];
  const lines = [header.join(",")];
  for (const r of records) {
    const row = [
      r.id.toString(),
      r.caseRef,
      STATUS_LABELS[r.status] ?? String(r.status),
      r.submitter,
      names[r.submitter?.toLowerCase()] ?? "",
      r.custodian,
      names[r.custodian?.toLowerCase()] ?? "",
      formatTime(r.registeredAt),
      r.fileHash,
      r.cid,
      r.metadataCid ?? "",
    ].map(csvEscape);
    lines.push(row.join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvEscape(value) {
  const s = String(value ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
