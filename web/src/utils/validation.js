import { MAX_FILE_BYTES } from "./config.js";

/** Maximum lengths for text that is stored on-chain (permanent, paid in gas) or in metadata. */
export const LIMITS = Object.freeze({ caseRef: 64, title: 200, name: 64, remark: 280, text: 2000 });

/** Returns an error message for an invalid submission, or null when it is valid. */
export function validateSubmission({ file, caseRef, title }) {
  if (!file) return "Choose an evidence file.";
  if (file.size === 0) return "The selected file is empty.";
  if (file.size > MAX_FILE_BYTES) return "Files larger than 50 MB are not accepted.";
  if (!caseRef?.trim()) return "Enter a case reference.";
  if (caseRef.trim().length > LIMITS.caseRef)
    return `Case reference is limited to ${LIMITS.caseRef} characters.`;
  if (!title?.trim()) return "Enter an evidence title.";
  if (title.trim().length > LIMITS.title) return `Title is limited to ${LIMITS.title} characters.`;
  return null;
}
