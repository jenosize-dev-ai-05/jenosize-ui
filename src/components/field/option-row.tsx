/* Shared "option row" primitives for the toggle-style controls — Radio, Switch,
 * Checkbox. These render a control beside a text column (a `font-medium
 * text-secondary` label + an optional `text-tertiary` hint), and — with the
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
 * the control size (`md` → `text-sm`, `lg` → `text-md`).
 *
 * NAMING (why there is no `sm`): UUI's toggle family is `sm`(16px, **their
 * default**) / `md`(20px). Our house rule is that the default size is always
 * named `md` (AGENTS §4), so we keep UUI's two values and shift the NAMES one
 * step: our `md` = UUI `sm` = 16px (default), our `lg` = UUI `md` = 20px. No
 * pixel values were invented; `sm` stays unclaimed for a future denser step. */

import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { SURFACE_BASE, SURFACE_PADDING, surfaceBox } from "../../lib/surface";

/** The option-scale controls offer `md | lg` only — `md` is the default 16px
 *  step (UUI `sm`) and `lg` the roomy 20px one (UUI `md`). There is no `sm`. */
export type OptionSize = "md" | "lg";

/** Gap between the control and the text column. UUI: `gap-2` (16px) / `gap-3` (20px). */
export const OPTION_ROW_GAP: Record<OptionSize, string> = {
  md: "gap-2",
  lg: "gap-3",
};

/** Gap inside the text column (label↔hint). UUI: none at 16px, `gap-0.5` at 20px. */
export const OPTION_TEXT_GAP: Record<OptionSize, string> = {
  md: "",
  lg: "gap-0.5",
};

/** Label + hint text size. UUI: `text-sm` (16px) / `text-md`, 16px text (20px). */
export const OPTION_TEXT_SIZE: Record<OptionSize, string> = {
  md: "text-sm",
  lg: "text-md",
};

/** Label class — the primary text of an option. */
export function optionLabelClass(size: OptionSize): string {
  return cn("font-medium text-secondary", OPTION_TEXT_SIZE[size]);
}

/** Hint/description class — the secondary text under an option's label. */
export function optionHintClass(size: OptionSize): string {
  return cn("font-normal text-tertiary", OPTION_TEXT_SIZE[size]);
}

/**
 * The `bordered` card container. The option's control (`Radio.Root` /
 * `Switch.Root` / `Checkbox.Root`) emits `data-checked` when selected, so the
 * card highlights its edge via Tailwind v4 `has-[[data-checked]]:…` — no extra
 * state plumbing. Brand edge on select, no background fill (UUI radio-button
 * card default).
 *
 * The surface is the library's ONE card recipe (`src/lib/surface.ts`, shared with
 * `<Card>` and the table shell); only the checked treatment is this row's own.
 *
 * **Why the selected state is `ring-2` and not a border + ring.** It used to be
 * `border-brand` + a `ring-1` with NO `ring-inset` — a 1px border with a 1px
 * ring painted OUTSIDE the border-box. A ring is a `box-shadow`, so that never
 * reflowed, but it did paint over whatever sat beside the card and was clippable by
 * any `overflow-hidden` ancestor. `ring-2 ring-inset` puts the same 2px brand edge
 * inside the box instead. The `border` → inset-ring swap also makes this card 2px
 * smaller than before (measured 200×50 → 200×48), which is the point: it now matches
 * the table shell and every other surface rather than out-sizing them.
 */
export function optionCardClasses(size: OptionSize, opts: { disabled?: boolean } = {}): string {
  return cn(
    SURFACE_BASE,
    surfaceBox("outlined", "none"),
    "w-full transition-colors duration-100 ease-linear",
    size === "md" ? SURFACE_PADDING.sm : SURFACE_PADDING.md,
    "has-[[data-checked]]:ring-2 has-[[data-checked]]:ring-brand",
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
        <span
          id={hintId}
          // Hidden from the NAME computation when this row has no visible label, and only then.
          //
          // Base UI points the control's `aria-labelledby` at the wrapping `<label>` (OptionRow's
          // row element), and computing that element's text recurses through its descendants — the
          // control itself and this hint. With a visible label the host overrides `aria-labelledby`
          // to point at the label span, so the hint is already excluded. WITHOUT one, the caller's
          // `aria-label` is all there is, and the computed name became
          // "Enable backups Runs nightly at 02:00" — measured, not inferred.
          //
          // `aria-describedby` still reaches it: a describedby reference resolves an element's text
          // even when that element is `aria-hidden`, which is verified behaviour we rely on
          // elsewhere. So the hint keeps being announced as a DESCRIPTION and stops being part of
          // the name.
          aria-hidden={hasLabel ? undefined : true}
          className={optionHintClass(size)}
        >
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
  /**
   * Give this row its OWN labelable scope, because it is one of N controls inside a single
   * `Field.Root` (a RadioGroup / CheckboxGroup item). Required there and illegal elsewhere — see
   * the note on {@link OptionRow}.
   * @default false
   */
  scoped?: boolean;
}

/**
 * The shared clickable option row for the toggle-style controls (Radio item,
 * Switch, Checkbox): an implicit `<label>` wrapping the control + the
 * {@link ControlText} column, with the optional `bordered` card. One
 * implementation so all three share identical whole-row / whole-card click
 * behaviour and card styling.
 *
 * **`scoped` makes the row a `Field.Item`, and that is what keeps the ids unique.** Base UI
 * resolves a control's id as `controlId ?? defaultId`, where `controlId` comes from the nearest
 * labelable scope — and `Field.Root` IS one, published for a SINGLE control. A group puts N
 * controls in it, so every option's hidden `<input>` read back the group's one id: measured 6
 * radios → 2 ids, one per group. Ids must be unique (`label[for]`, `aria-labelledby` and
 * `aria-describedby` all resolve by id, to whichever element the browser met first), so each
 * option needs a scope of its own. `Field.Item` is Base UI's own answer — "groups individual
 * items in a checkbox group or radio group".
 *
 * It is **opt-in, not always-on**: `Field.Item` calls `useFieldRootContext` and THROWS without a
 * `Field.Root` above it, and a lone `<Switch>` / `<Checkbox>` renders this row with no frame at
 * all. So `scoped` is exactly "I am one of N controls in one Field" — a RadioGroup item always,
 * a Checkbox only `inGroup`, a Switch never.
 *
 * `render` keeps the emitted element the same `<label>` it always was, so no layout, no
 * `has-[[data-checked]]` selector and no pixel baseline moves.
 */
export function OptionRow(props: OptionRowProps) {
  const { size, control, label, hint, labelId, hintId, bordered = false, disabled = false, scoped = false, className, ...labelProps } = props;

  const rowClassName = cn(
    "inline-flex items-start select-none",
    OPTION_ROW_GAP[size],
    disabled ? "cursor-not-allowed" : "cursor-pointer",
    bordered && optionCardClasses(size, { disabled }),
    className
  );
  const children = (
    <>
      {control}
      <ControlText size={size} label={label} hint={hint} labelId={labelId} hintId={hintId} />
    </>
  );

  if (scoped) {
    /* The caller's `<label>` props ride on the RENDER element, not on `Field.Item` — the part is
     * typed as a `<div>`, so a `<label>`'s own event types (`currentTarget: HTMLLabelElement`)
     * do not assign to it. Base UI merges the two prop sets either way. */
    return (
      <Field.Item render={<label {...labelProps} />} className={rowClassName}>
        {children}
      </Field.Item>
    );
  }

  return (
    <label className={rowClassName} {...labelProps}>
      {children}
    </label>
  );
}

OptionRow.displayName = "OptionRow";
