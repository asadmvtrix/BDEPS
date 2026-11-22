export function shortHex(value, chars = 6) {
  if (!value) return "";
  return value.length <= chars * 2 + 2
    ? value
    : `${value.slice(0, chars + 2)}…${value.slice(-chars)}`;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatTime(unixSeconds) {
  return new Date(Number(unixSeconds) * 1000).toLocaleString();
}

/** Mirrors the contract's Status enum. */
export const STATUS = Object.freeze({
  Registered: 0,
  UnderAnalysis: 1,
  Verified: 2,
  Flagged: 3,
  Archived: 4,
});
export const STATUS_LABELS = ["Registered", "Under Analysis", "Verified", "Flagged", "Archived"];

export const verdictLabel = (matched) => (matched ? "Integrity Confirmed" : "Tampering Detected");
