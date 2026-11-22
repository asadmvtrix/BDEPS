export const METADATA_SCHEMA = 1;

export const EVIDENCE_TYPES = ["document", "image", "video", "audio", "archive", "other"];

/** Metadata JSON stored on IPFS next to the evidence file. */
export function buildMetadata({
  caseRef,
  title,
  description,
  evidenceType,
  collection,
  file,
  sha256,
  cid,
}) {
  return {
    schema: METADATA_SCHEMA,
    caseRef,
    title,
    description: description ?? "",
    evidenceType: evidenceType ?? "other",
    collection: {
      collectedBy: collection?.collectedBy ?? "",
      collectedAt: collection?.collectedAt ?? "",
      location: collection?.location ?? "",
    },
    file: {
      name: file.name,
      mime: file.type || "application/octet-stream",
      size: file.size,
      sha256,
      cid,
    },
    createdAt: new Date().toISOString(),
  };
}
