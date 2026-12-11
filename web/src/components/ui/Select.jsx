import { useCallback, useState } from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { AnimatePresence, motion } from "motion/react";

const MotionDiv = motion.div;

function CaretUpDownIcon(props) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      {...props}
      style={{ display: "block", ...props.style }}
    >
      <path d="M11 10H5l3 3.5zm0-4H5l3-3.5z" />
    </svg>
  );
}

function CaretUpIcon(props) {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M3.5 10.5 8 6l4.5 4.5H3.5z" />
    </svg>
  );
}

function CaretDownIcon(props) {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M3.5 5.5 8 10l4.5-4.5H3.5z" />
    </svg>
  );
}

function CheckIcon(props) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      {...props}
      style={{ display: "block", ...props.style }}
    >
      <path d="m2.5 8.5 4 4 7-9" strokeWidth="1.75" />
    </svg>
  );
}

/**
 * Base UI Select aligned with docs (items + scroll arrows + motion popup).
 * options: [{ value: string | null, label: string }]
 * Empty / “all” options should use value: null (not "").
 */
export default function Select({
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
  className = "",
  "aria-label": ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const positionerRef = useCallback(() => {
    setMounted(true);
  }, []);

  const portalMounted = open || mounted;
  const normalizedValue = value === "" ? null : value;

  const items = options.map((opt) => ({
    ...opt,
    value: opt.value === "" ? null : opt.value,
  }));

  const motionElement = mounted ? (
    <MotionDiv
      className="select-motion"
      initial={false}
      animate={{
        opacity: open ? 1 : 0,
        scale: open ? 1 : 0.96,
      }}
      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
    />
  ) : (
    <MotionDiv
      className="select-motion"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
    />
  );

  return (
    <BaseSelect.Root
      items={items}
      value={normalizedValue}
      onValueChange={(next) => onChange?.(next ?? "")}
      disabled={disabled}
      open={open}
      onOpenChange={setOpen}
    >
      <BaseSelect.Trigger
        className={["select-trigger", className].filter(Boolean).join(" ")}
        aria-label={ariaLabel}
      >
        <BaseSelect.Value className="select-value" placeholder={placeholder} />
        <BaseSelect.Icon className="select-icon">
          <CaretUpDownIcon />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <AnimatePresence>
        {portalMounted && (
          <BaseSelect.Portal>
            <BaseSelect.Positioner
              className="select-positioner"
              sideOffset={4}
              alignItemWithTrigger={false}
              ref={positionerRef}
            >
              <BaseSelect.Popup className="select-popup" render={motionElement}>
                <BaseSelect.ScrollUpArrow className="select-scroll-arrow">
                  <CaretUpIcon />
                </BaseSelect.ScrollUpArrow>
                <BaseSelect.List className="select-list">
                  {items.map((opt) => (
                    <BaseSelect.Item
                      key={String(opt.value ?? "__null__")}
                      value={opt.value}
                      className="select-item"
                    >
                      <BaseSelect.ItemIndicator className="select-item-indicator">
                        <CheckIcon />
                      </BaseSelect.ItemIndicator>
                      <BaseSelect.ItemText className="select-item-text">{opt.label}</BaseSelect.ItemText>
                    </BaseSelect.Item>
                  ))}
                </BaseSelect.List>
                <BaseSelect.ScrollDownArrow className="select-scroll-arrow">
                  <CaretDownIcon />
                </BaseSelect.ScrollDownArrow>
              </BaseSelect.Popup>
            </BaseSelect.Positioner>
          </BaseSelect.Portal>
        )}
      </AnimatePresence>
    </BaseSelect.Root>
  );
}
