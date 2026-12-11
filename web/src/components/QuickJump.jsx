import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "./ui/Button";

/** Jump to an evidence ID or case filter from the top bar. */
export default function QuickJump() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  function go(e) {
    e.preventDefault();
    const value = q.trim();
    if (!value) return;
    if (/^\d+$/.test(value)) {
      navigate(`/evidence/${value}`);
    } else {
      navigate(`/evidence?case=${encodeURIComponent(value)}`);
    }
    setQ("");
  }

  return (
    <form className="quick-jump" onSubmit={go} role="search">
      <label className="sr-only" htmlFor="portal-quick-jump">
        Jump to evidence ID or case
      </label>
      <input
        id="portal-quick-jump"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="ID or case ref"
        autoComplete="off"
      />
      <Button type="submit" className="light small" disabled={!q.trim()}>
        Open
      </Button>
    </form>
  );
}
