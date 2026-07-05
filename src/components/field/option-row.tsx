/* Shared "option row" primitives for the toggle-style controls — Radio, Switch,
 * Checkbox. These render a control beside a text column (a `font-medium
 * text-fg-secondary` label + an optional `text-fg-muted` hint), and — with the
 * `bordered` variant — wrap the whole option in a card that highlights its border
 * when the option is selected.
 *
 * Intentionally NOT re-exported by the package barrel — internal style source of
 * truth, exactly like `control-size.ts` / `avatar/shared.ts`. It ends the
 * per-file drift where Radio / Switch / Checkbox each hand-rolled the identical
 * text-column markup and size maps.
 *
 * Values are Untitled UI 1:1 (verified against `.refs/untitledui-react`): the
 * whole option — control↔text gap, label↔hint gap, and text size — scales with
 * the control size (sm → `text-sm`, md → `text-md`). */

import * as React from "react";

import { cn } from "../../lib/cn";

/** The option-scale controls only offer `sm | md` (no `lg`). */
export type OptionSize = "sm" | "md";

/** Gap between the control and the text column. UUI: `gap-2` (sm) / `gap-3` (md). */
export const OPTION_ROW_GAP: Record<OptionSize, string> = {
  sm: "gap-2",
  md: "gap-3",
};

/** Gap inside the text column (label↔hint). UUI: none at sm, `gap-0.5` at md. */
export const OPTION_TEXT_GAP: Record<OptionSize, string> = {
  sm: "",
  md: "gap-0.5",
};

/** Label + hint text size. UUI: `text-sm` (sm) / `text-md`, 16px (md). */
export const OPTION_TEXT_SIZE: Record<OptionSize, string> = {
  sm: "text-sm",
  md: "text-md",
};

/** Label class — the primary text of an option. */
export function optionLabelClass(size: OptionSize): string {
  return cn("font-sans font-medium text-fg-secondary", OPTION_TEXT_SIZE[size]);
}

/** Hint/description class — the secondary text under an option's label. */
export function optionHintClass(size: OptionSize): string {
  return cn("font-sans font-normal text-fg-muted", OPTION_TEXT_SIZE[size]);
}

/**
 * The `bordered` card container. The option's control (`Radio.Root` /
 * `Switch.Root` / `Checkbox.Root`) emits `data-checked` when selected, so the
 * card highlights its border via Tailwind v4 `has-[[data-checked]]:…` — no extra
 * state plumbing. Brand border + brand ring on select, no background fill (UUI
 * radio-button card default).
 */
export function optionCardClasses(size: OptionSize, opts: { disabled?: boolean } = {}): string {
  return cn(
    "w-full rounded-xl border border-border bg-bg transition-colors",
    size === "sm" ? "p-3" : "p-4",
    "has-[[data-checked]]:border-border-brand has-[[data-checked]]:ring-1 has-[[data-checked]]:ring-border-brand",
    opts.disabled && "cursor-not-allowed"
  );
}

export interface ControlTextProps {
  /** Text scale — matches the control size. */
  size: OptionSize;
  /** Primary text. Omit for a hint-only column (e.g. a Switch with `hint` but no `label`). */
  label?: React.ReactNode;
  /** Optional secondary text under the label. */
  hint?: React.ReactNode;
  /** `id` for the label span (the `aria-labelledby` target on the control). */
  labelId?: string;
  /** `id` for the hint span (the `aria-describedby` target on the control). */
  hintId?: string;
  /** Layout/spacing only, merged onto the text-column wrapper. */
  className?: string;
}

/**
 * The shared text column: a `<span id={labelId}>` label + optional
 * `<span id={hintId}>` hint. Association/clickability comes from the enclosing
 * {@link OptionRow} `<label>`, so the label here is a plain span (never a nested
 * `<label>`). Returns `null` when there is neither label nor hint.
 */
export function ControlText(props: ControlTextProps) {
  const { size, label, hint, labelId, hintId, className } = props;
  const hasLabel = label != null && label !== "";
  const hasHint = hint != null && hint !== "";
  if (!hasLabel && !hasHint) return null;

  return (
    <span className={cn("flex flex-col", OPTION_TEXT_GAP[size], className)}>
      {hasLabel ? (
        <span id={labelId} className={optionLabelClass(size)}>
          {label}
        </span>
      ) : null}
      {hasHint ? (
        <span id={hintId} className={optionHintClass(size)}>
          {hint}
        </span>
      ) : null}
    </span>
  );
}

ControlText.displayName = "ControlText";

export interface OptionRowProps extends Omit<React.ComponentPropsWithoutRef<"label">, "children"> {
  /** Control + text scale. */
  size: OptionSize;
  /** The control tree (the caller's `Radio.Root` / `Switch.Root` / `Checkbox.Root`). It stays a CHILD of the `<label>`, so the whole row/card is clickable and the control's hidden input is natively associated. The caller wires `aria-labelledby={labelId}` / `aria-describedby={hintId}` on it. */
  control: React.ReactNode;
  /** Primary text. Omit for a control-only (or hint-only) row. */
  label?: React.ReactNode;
  /** Optional secondary text under the label. */
  hint?: React.ReactNode;
  /** `id` for the label span (aria-labelledby target). */
  labelId?: string;
  /** `id` for the hint span (aria-describedby target). */
  hintId?: string;
  /** Wrap the row in a bordered card whose border turns brand when the control is selected. @default false */
  bordered?: boolean;
  /** Not-allowed cursor + card cursor; the caller fades the control itself (UUI fades only the control). @default false */
  disabled?: boolean;
}

/**
 * The shared clickable option row for the toggle-style controls (Radio item,
 * Switch, Checkbox): an implicit `<label>` wrapping the control + the
 * {@link ControlText} column, with the optional `bordered` card. One
 * implementation so all three share identical whole-row / whole-card click
 * behaviour and card styling.
 */
export function OptionRow(props: OptionRowProps) {
  const { size, control, label, hint, labelId, hintId, bordered = false, disabled = false, className, ...labelProps } = props;

  return (
    <label
      className={cn(
        "inline-flex items-start select-none",
        OPTION_ROW_GAP[size],
        disabled ? "cursor-not-allowed" : "cursor-pointer",
        bordered && optionCardClasses(size, { disabled }),
        className
      )}
      {...labelProps}
    >
      {control}
      <ControlText size={size} label={label} hint={hint} labelId={labelId} hintId={hintId} />
    </label>
  );
}

OptionRow.displayName = "OptionRow";
