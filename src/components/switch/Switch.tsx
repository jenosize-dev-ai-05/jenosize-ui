import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import * as React from "react";

import { cn } from "../../lib/cn";

import type { SwitchRoot } from "@base-ui/react/switch";

export type SwitchSize = "sm" | "md";

export interface SwitchProps extends Omit<SwitchRoot.Props, "render" | "readOnly" | "uncheckedValue" | "inputRef" | "className" | "onCheckedChange"> {
  /** Track + thumb dimensions. @default "md" */
  size?: SwitchSize;
  /** Optional text shown to the right of the track; associated to the switch and clickable to toggle. Omit and pass `aria-label` for a standalone switch. */
  label?: string;
  /** Fires when the user toggles. `event` is the native event forwarded from Base UI. */
  onCheckedChange?: (checked: boolean, event: Event) => void;
  /** **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. */
  className?: string;
}

const SIZE: Record<SwitchSize, { track: string; thumb: string }> = {
  sm: {
    track: "h-5 w-9",
    thumb: "size-4 data-[checked]:translate-x-4",
  },
  md: {
    track: "h-6 w-11",
    thumb: "size-5 data-[checked]:translate-x-5",
  },
};

// Untitled UI: a faint 0.5px inset hairline on the resting track (vanishes under the
// brand fill when checked), and an OUTSET CSS-outline focus ring (2px brand at a 2px
// transparent offset) — matching button/checkbox/radio.
const TRACK_BASE =
  "relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors " +
  "bg-bg-muted ring-[0.5px] ring-inset ring-border data-[checked]:bg-bg-brand " +
  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2";

const THUMB_BASE = "pointer-events-none block translate-x-0 rounded-full bg-fg-on-brand shadow-sm transition-transform";

export function Switch(props: SwitchProps) {
  const { size = "md", label, onCheckedChange, disabled = false, id, className, ...rest } = props;

  const reactId = React.useId();
  const resolvedId = id ?? reactId;

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && !label && !("aria-label" in rest) && !("aria-labelledby" in rest)) {
    console.warn("[jenosizeui] <Switch> without a `label` requires an `aria-label` (or `aria-labelledby`).");
  }

  const track = cn(
    TRACK_BASE,
    SIZE[size].track,
    disabled
      ? "cursor-not-allowed opacity-50"
      : cn(
          "cursor-pointer",
          // hover
          "data-[checked]:hover:bg-bg-brand-hover data-[unchecked]:hover:bg-bg-muted-hover",
          // active / pressed — same fill as hover
          "data-[checked]:active:bg-bg-brand-hover data-[unchecked]:active:bg-bg-muted-hover"
        )
  );

  const thumb = cn(THUMB_BASE, SIZE[size].thumb);

  return (
    <span className={cn("inline-flex items-center gap-2 font-sans", className)}>
      <SwitchPrimitive.Root
        {...rest}
        id={resolvedId}
        disabled={disabled}
        onCheckedChange={onCheckedChange ? (checked: boolean, details: SwitchRoot.ChangeEventDetails) => onCheckedChange(checked, details.event) : undefined}
        className={track}
      >
        <SwitchPrimitive.Thumb className={thumb} />
      </SwitchPrimitive.Root>

      {label ? (
        <label
          htmlFor={resolvedId}
          className={cn("text-sm font-medium select-none", disabled ? "cursor-not-allowed text-fg-disabled" : "cursor-pointer text-fg")}
        >
          {label}
        </label>
      ) : null}
    </span>
  );
}
