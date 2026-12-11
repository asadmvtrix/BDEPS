/** Institutional portal mark — geometric B monogram in a service seal. */
export default function Logo({ className = "portal-logo" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      width="40"
      height="40"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="40" height="40" fill="#1f3a5f" />
      <rect
        x="3.5"
        y="3.5"
        width="33"
        height="33"
        fill="none"
        stroke="#fff"
        strokeWidth="1.25"
        opacity="0.9"
      />
      <rect
        x="6.5"
        y="6.5"
        width="27"
        height="27"
        fill="none"
        stroke="#fff"
        strokeWidth="0.6"
        opacity="0.35"
      />
      <path
        d="M13 11h11.2c3.85 0 6.35 1.95 6.35 4.95 0 2.05-1.1 3.55-2.95 4.3 2.35.7 3.75 2.45 3.75 4.9 0 3.25-2.75 5.15-6.95 5.15H13V11zm3.85 3.1v5.35h6.85c1.95 0 3.05-.9 3.05-2.7s-1.1-2.65-3.05-2.65h-6.85zm0 8.45v6.05h7.55c2.2 0 3.5-1 3.5-3.05s-1.3-3-3.5-3h-7.55z"
        fill="#fff"
      />
    </svg>
  );
}
