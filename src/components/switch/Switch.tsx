import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName } from "../../lib/dev-warn";
import { OptionRow } from "../field/option-row";

import type { SwitchRoot } from "@base-ui/react/switch";

/** `md` = 36×20 track (the default; UUI's `sm`) · `lg` = 44×24 (UUI's `md`).
 *  There is no `sm` — see the NAMING note in `field/option-row.tsx`. */
export type SwitchSize = "md" | "lg";

export interface SwitchProps extends Omit<SwitchRoot.Props, "render" | "readOnly" | "uncheckedValue" | "inputRef" | "className" | "onCheckedChange"> {
  /** Track + thumb dimensions (`md` = 36×20, `lg` = 44×24). @default "md" */
  size?: SwitchSize;
  /** Optional text shown to the right of the track; associated to the switch and clickable to toggle. Omit and pass `aria-label` (or `aria-labelledby`, to point at a label the caller already renders) for a standalone switch. */
  label?: string;
  /** Optional supporting text rendered under the `label`. Clickable as part of the whole-row label (clicking it toggles the switch); not an accessible name — pair it with `label` (or `aria-label`). */
  hint?: React.ReactNode;
  /** Fires when the user toggles. `event` is the native event forwarded from Base UI. */
  onCheckedChange?: (checked: boolean, event: Event) => void;
  /** Wrap the switch + text in a bordered card whose border turns brand when checked. @default false */
  bordered?: boolean;
  /** **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. */
  className?: string;
}

// Per-size track + thumb geometry (switch-specific). The control↔text gap and the
// text column (size + label↔hint spacing) come from the shared `field/option-row`
// maps (OPTION_ROW_GAP + ControlText), matching Untitled UI's toggle size map.
const SIZE: Record<SwitchSize, { track: string; thumb: string }> = {
  md: {
    track: "h-5 w-9",
    thumb: "size-4 data-[checked]:translate-x-4",
  },
  lg: {
    track: "h-6 w-11",
    thumb: "size-5 data-[checked]:translate-x-5",
  },
};

// Untitled UI: a faint 0.5px inset hairline on the resting track (vanishes under the
// brand fill when checked), and an OUTSET CSS-outline focus ring (2px brand at a 2px
// transparent offset) — matching button/checkbox/radio. Motion pinned to UUI's
// `transition duration-150 ease-linear`.
const TRACK_BASE =
  "relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 ease-linear " +
  "bg-tertiary ring-[0.5px] ring-inset ring-secondary data-[checked]:bg-brand-solid " +
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

// UUI thumb slide is a 150ms ease-in-out transform.
const THUMB_BASE = "pointer-events-none block translate-x-0 rounded-full bg-fg-white shadow-sm transition-transform duration-150 ease-in-out";

export function Switch(props: SwitchProps) {
  const { size = "md", label, hint, bordered = false, onCheckedChange, disabled = false, id, className, ...rest } = props;

  const reactId = React.useId();
  const resolvedId = id ?? reactId;
  const labelId = `${reactId}-label`;
  const hintId = `${reactId}-hint`;
  const hasLabel = label != null && label !== "";
  const hasHint = hint != null && hint !== "";

  warnNeedsName("Switch", Boolean(label) || "aria-label" in rest || "aria-labelledby" in rest, "a `label`, `aria-label`, or `aria-labelledby`");

  const track = cn(
    TRACK_BASE,
    SIZE[size].track,
    // Untitled UI's only interactive fill change is checked + hover; no unchecked-hover
    // and no press/active state.
    disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer data-[checked]:hover:bg-brand-solid_hover"
  );

  const thumb = cn(THUMB_BASE, SIZE[size].thumb);

  // Disabled keeps the text full-color (UUI dims only the pill via opacity-50). The
  // whole row/card is clickable — the switch is a CHILD of OptionRow's `<label>`.
  return (
    <OptionRow
      size={size}
      bordered={bordered}
      disabled={disabled}
      label={label}
      hint={hint}
      labelId={labelId}
      hintId={hintId}
      className={className}
      control={
        <SwitchPrimitive.Root
          {...rest}
          id={resolvedId}
          disabled={disabled}
          // `?? rest[...]`, NOT a bare ternary: this sits AFTER the spread, so `undefined` here does
          // not fall back to the spread value — it ERASES it. A standalone `<Switch aria-labelledby>`
          // (the path the `label` doc prescribes, and one `warnNeedsName` already accepts) was
          // therefore left with no accessible name at all, silently. Our own `label` still wins.
          aria-labelledby={hasLabel ? labelId : rest["aria-labelledby"]}
          aria-describedby={hasHint ? hintId : rest["aria-describedby"]}
          onCheckedChange={onCheckedChange ? (checked: boolean, details: SwitchRoot.ChangeEventDetails) => onCheckedChange(checked, details.event) : undefined}
          className={track}
        >
          <SwitchPrimitive.Thumb className={thumb} />
        </SwitchPrimitive.Root>
      }
    />
  );
}
