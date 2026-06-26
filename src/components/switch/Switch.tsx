import * as React from "react";
import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type { SwitchRoot } from "@base-ui/react/switch";
import { cn } from "../../lib/cn";

export type SwitchSize = "sm" | "md";

export interface SwitchProps
  extends Omit<
    SwitchRoot.Props,
    | "render"
    | "readOnly"
    | "uncheckedValue"
    | "inputRef"
    | "className"
    | "onCheckedChange"
  > {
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

const TRACK_BASE =
  "relative inline-flex shrink-0 items-center rounded-full p-0.5 outline-none transition-colors " +
  "bg-bg-muted data-[checked]:bg-bg-brand " +
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

const THUMB_BASE =
  "pointer-events-none block translate-x-0 rounded-full bg-fg-on-brand shadow-sm transition-transform";

export function Switch(props: SwitchProps) {
  const {
    size = "md",
    label,
    onCheckedChange,
    disabled = false,
    id,
    className,
    ...rest
  } = props;

  const reactId = React.useId();
  const resolvedId = id ?? reactId;

  if (
    typeof process !== "undefined" &&
    process.env.NODE_ENV !== "production" &&
    !label &&
    !("aria-label" in rest) &&
    !("aria-labelledby" in rest)
  ) {
    console.warn(
      "[jenosizeui] <Switch> without a `label` requires an `aria-label` (or `aria-labelledby`).",
    );
  }

  const track = cn(
    TRACK_BASE,
    SIZE[size].track,
    disabled
      ? "cursor-not-allowed opacity-50"
      : cn(
          "cursor-pointer",
          // hover
          "data-[unchecked]:hover:bg-bg-muted-hover data-[checked]:hover:bg-bg-brand-hover",
          // active / pressed — same fill as hover
          "data-[unchecked]:active:bg-bg-muted-hover data-[checked]:active:bg-bg-brand-hover",
        ),
  );

  const thumb = cn(THUMB_BASE, SIZE[size].thumb);

  return (
    <span className={cn("inline-flex items-center gap-2 font-sans", className)}>
      <SwitchPrimitive.Root
        {...rest}
        id={resolvedId}
        disabled={disabled}
        onCheckedChange={
          onCheckedChange
            ? (checked: boolean, details: SwitchRoot.ChangeEventDetails) =>
                onCheckedChange(checked, details.event)
            : undefined
        }
        className={track}
      >
        <SwitchPrimitive.Thumb className={thumb} />
      </SwitchPrimitive.Root>

      {label ? (
        <label
          htmlFor={resolvedId}
          className={cn(
            "select-none text-sm font-medium",
            disabled ? "cursor-not-allowed text-fg-disabled" : "cursor-pointer text-fg",
          )}
        >
          {label}
        </label>
      ) : null}
    </span>
  );
}
