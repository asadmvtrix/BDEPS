import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const TITLES = {
  "/": "Dashboard",
  "/status": "Status",
  "/evidence": "Evidence",
  "/cases": "Cases",
  "/submit": "Submit",
  "/verify": "Verify",
  "/users": "Users",
};

/** Keeps the browser tab title in sync with the portal route. */
export default function DocumentTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    const match = Object.entries(TITLES).find(([path]) =>
      path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`),
    );
    const leaf = match
      ? match[0] === "/evidence" && pathname !== "/evidence"
        ? `Record ${pathname.split("/").pop()}`
        : match[1]
      : "Portal";
    document.title = `${leaf} · BDEPS`;
  }, [pathname]);

  return null;
}
