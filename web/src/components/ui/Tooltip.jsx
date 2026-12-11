import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";

/** Mount once near the portal root. */
export function TooltipProvider({ children }) {
  return <BaseTooltip.Provider>{children}</BaseTooltip.Provider>;
}

/** Square Base UI tooltip for truncated hashes and helper text. */
export default function Tooltip({ content, children, side = "top", delay = 350 }) {
  if (!content) return children;
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger
        className="tooltip-trigger"
        delay={delay}
        render={<span className="tooltip-trigger" />}
        nativeButton={false}
      >
        {children}
      </BaseTooltip.Trigger>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={6} className="tooltip-positioner">
          <BaseTooltip.Popup className="tooltip-popup">{content}</BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
