import { MAX_FILE_BYTES } from "./config.js";

/** Returns an error message for an invalid submission, or null when it is valid. */
export function validateSubmission({ file, caseRef, title }) {
  if (!file) return "Choose an evidence file.";
  if (file.size === 0) return "The selected file is empty.";
  if (file.size > MAX_FILE_BYTES) return "Files larger than 50 MB are not accepted.";
  if (!caseRef?.trim()) return "Enter a case reference.";
  if (!title?.trim()) return "Enter an evidence title.";
  return null;
}
