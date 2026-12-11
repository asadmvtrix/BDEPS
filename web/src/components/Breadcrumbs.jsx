import { Link, useLocation } from "react-router-dom";

const LABELS = {
  "": "Dashboard",
  evidence: "Evidence",
  cases: "Cases",
  submit: "Submit",
  verify: "Verify",
  users: "Users",
  status: "Status",
};

/** Path crumbs for the portal workspace. */
export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) {
    return (
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <span aria-current="page">Dashboard</span>
      </nav>
    );
  }

  const crumbs = [{ to: "/", label: "Dashboard" }];
  let path = "";
  for (const part of parts) {
    path += `/${part}`;
    const isId = /^\d+$/.test(part);
    crumbs.push({
      to: path,
      label: isId ? `Record #${part}` : (LABELS[part] ?? part),
    });
  }

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={c.to} className="crumb">
            {i > 0 && <span className="crumb-sep">/</span>}
            {last ? (
              <span aria-current="page">{c.label}</span>
            ) : (
              <Link to={c.to}>{c.label}</Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
