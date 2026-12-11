import { Button as BaseButton } from "@base-ui/react/button";

const VARIANTS = new Set(["primary", "secondary", "light", "disconnect", "danger"]);

/**
 * Square Base UI button with fill-in / fill-out motion (see .btn in global.css).
 * Pass className="secondary" | "light" | "disconnect" | "danger" | "small".
 */
export default function Button({
  className = "",
  type = "button",
  disabled = false,
  busy = false,
  children,
  ...props
}) {
  const parts = className.split(/\s+/).filter(Boolean);
  const hasVariant = parts.some((c) => VARIANTS.has(c) || c === "banner-dismiss");
  const classes = ["btn", hasVariant ? null : "primary", ...parts].filter(Boolean).join(" ");
  const inactive = Boolean(disabled || busy);

  return (
    <BaseButton
      type={type}
      className={classes}
      disabled={inactive}
      focusableWhenDisabled={busy || undefined}
      {...props}
    >
      <span className="btn-label">{children}</span>
    </BaseButton>
  );
}
