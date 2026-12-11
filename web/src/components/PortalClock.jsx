import { useEffect, useState } from "react";

/** Live local clock for the portal top bar (audit / session context). */
export default function PortalClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const text = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(now);

  return (
    <time className="portal-clock" dateTime={now.toISOString()} title="Local workstation time">
      {text}
    </time>
  );
}
