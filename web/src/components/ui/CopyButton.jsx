import { useState } from "react";
import Button from "./Button";

/** Copy text to clipboard with a short confirmation. */
export default function CopyButton({ value, label = "Copy" }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button className="secondary small" onClick={copy} disabled={!value} aria-label={label}>
      {copied ? "Copied" : label}
    </Button>
  );
}
