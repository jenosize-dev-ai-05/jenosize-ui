import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useFieldValidity } from "../field/field";
import { OptionRow } from "../field/option-row";

import { CheckboxGroupStyleContext } from "./group-context";

export * from "./CheckboxGroup";

/** `md` = 16px box (the default; UUI's `sm`) · `lg` = 20px box (UUI's `md`).
 *  There is no `sm` — see the NAMING note in `field/option-row.tsx`. */
export type CheckboxSize = "md" | "lg";

export interface CheckboxProps extends React.AriaAttributes {
  /** Control + text size. `md` = 16px box (default), `lg` = 20px box. Inherited
   *  from an enclosing `CheckboxGroup` when omitted. @default "md" */
  size?: CheckboxSize;
  /** Visible label text. Renders the text column; clicking it toggles the box. */
  label?: React.ReactNode;
  /** Optional supporting/hint text under the label. Linked via `aria-describedby`. */
  hint?: React.ReactNode;
  /** Controlled checked state. Pair with `onCheckedChange`. */
  checked?: boolean;
  /** Initial checked state when uncontrolled. @default false */
  defaultChecked?: boolean;
  /** Tri-state "mixed" visual (dash); sets `aria-checked="mixed"`. @default false */
  indeterminate?: boolean;
  /** Fires on toggle with the next checked value and the originating native event. */
  onCheckedChange?: (checked: boolean, event: Event) => void;
  /** Non-interactive + muted styling. @default false */
  disabled?: boolean;
  /** Marks the field required for form submission (`aria-required`). @default false */
  required?: boolean;
  /** Error state: red border + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Wrap the box + text in a full-width card whose border turns brand when checked. @default false */
  bordered?: boolean;
  /** Form field name for the hidden native input. */
  name?: string;
  /** Submitted value when checked (standalone `@default "on"`). Inside a
   *  `CheckboxGroup` there is **no default** — the value is the checkbox's
   *  identity in the group's `value` array, so each child must pass its own. */
  value?: string;
  /** Marks this checkbox as the tri-state “select all” parent of the enclosing
   *  `CheckboxGroup` (requires the group's `allValues`). Base UI then drives its
   *  checked/indeterminate state from the group. No effect outside a group.
   *  Prefer the group's `selectAllLabel` one-liner. @default false */
  parent?: boolean;
  /** Input id; auto-generated for label association if omitted. */
  id?: string;
  /** Ref forwarded to the hidden native input (Base UI passthrough). */
  inputRef?: React.Ref<HTMLInputElement>;
  /** **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

/** 16/20px square + corner radius per size. */
const BOX_SIZE: Record<CheckboxSize, string> = {
  md: "size-4 rounded-xs",
  lg: "size-5 rounded-sm",
};

/** Check glyph size per size: 12px / 14px (Untitled UI `size-3` / `size-3.5`). */
const CHECK_SIZE: Record<CheckboxSize, string> = {
  md: "size-3",
  lg: "size-3.5",
};

/** Dash (indeterminate) glyph per size — UUI's minus is narrower on the 16px box (`h-3 w-2.5`). */
const DASH_SIZE: Record<CheckboxSize, string> = {
  md: "h-3 w-2.5",
  lg: "size-3.5",
};

// Box↔text gap, label/hint text size, and label↔hint spacing are shared with
// Radio / Switch via `field/option-row` (OPTION_ROW_GAP / OPTION_TEXT_GAP /
// optionLabelClass / optionHintClass).

// Untitled UI box border is a 1px INSET ring (not a layout `border`) so it never
// affects sizing. The OUTSET focus is a true CSS outline (2px brand at a 2px
// transparent offset) — never clipped, no painted gap — matching button/radio/switch.
// `relative group/box` anchors the two always-mounted glyphs (UUI keeps both svgs
// absolute inside the box and crossfades them — see GLYPH_BASE).
const BOX_BASE =
  "group/box relative inline-flex shrink-0 items-center justify-center ring-1 ring-inset text-fg-on-brand " +
  "transition-colors duration-100 ease-linear select-none outline-ring " +
  "focus-visible:outline-2 focus-visible:outline-offset-2";

// UUI CheckboxBase keeps BOTH the dash and check svgs mounted (`pointer-events-none
// absolute … opacity-0 transition-inherit-all`) and flips the active one to
// `opacity-100`, so the glyph FADES on the same 100ms linear curve as the box fill
// instead of popping on mount. Selection is data-attr-driven off the Root (Base UI
// stamps mutually exclusive `data-checked` / `data-unchecked` / `data-indeterminate`),
// which also makes a group `parent` checkbox — whose mixed state Base UI computes —
// render the right glyph with zero prop plumbing.
const GLYPH_BASE = "pointer-events-none absolute opacity-0 transition-opacity duration-100 ease-linear";

function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M11.6666 3.5L5.24992 9.91667L2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DashGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M2.91675 7H11.0834" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Checkbox(props: CheckboxProps) {
  const {
    size: sizeProp,
    label,
    hint,
    checked,
    defaultChecked,
    indeterminate = false,
    onCheckedChange,
    disabled: disabledProp = false,
    required = false,
    invalid = false,
    error,
    bordered: borderedProp,
    name,
    value: valueProp,
    parent = false,
    id,
    inputRef,
    className,
    ...rest
  } = props;

  // Inside a CheckboxGroup the group's size/disabled/invalid/bordered cascade
  // down (a child's own prop wins), and the standalone `value` default ("on")
  // is dropped — a grouped child's `value` is its identity in the value array.
  const groupCtx = React.useContext(CheckboxGroupStyleContext);
  const size = sizeProp ?? groupCtx.size ?? "md";
  const disabled = disabledProp || groupCtx.disabled;
  const bordered = borderedProp ?? groupCtx.bordered;
  const value = valueProp ?? (groupCtx.inGroup ? undefined : "on");

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && groupCtx.inGroup && !parent && value == null && name == null) {
    console.warn("[jenosizeui] A <Checkbox> inside a <CheckboxGroup> needs a `value` (its identity in the group's value array).");
  }

  const generatedId = React.useId();
  const labelId = `${generatedId}-label`;
  const hintId = `${generatedId}-hint`;

  const { isInvalid, showError } = useFieldValidity(invalid || groupCtx.invalid, error);

  const hasText = label != null || hint != null;

  // Untitled UI: the box has NO hover state — the fill/rim only change on check.
  // Checked/indeterminate fill AND rim are both brand-600 (the fill color) for a
  // seamless edge. Disabled is a faded `opacity-50` (the brand FILL is preserved when
  // checked, not swapped to gray); unchecked-disabled gets a muted surface but keeps
  // the gray-300 rim (UUI leaves the ring untouched on disabled).
  const boxState = cn(
    "bg-bg",
    "data-[checked]:bg-bg-brand data-[indeterminate]:bg-bg-brand",
    "data-[checked]:ring-border-brand-solid data-[indeterminate]:ring-border-brand-solid",
    disabled
      ? "cursor-not-allowed opacity-50 ring-border-strong data-[unchecked]:bg-bg-muted"
      : isInvalid
        ? "cursor-pointer ring-border-error outline-ring-error"
        : "cursor-pointer ring-border-strong"
  );

  // UUI fades ONLY the control on disabled (opacity-50); the label/hint text keep
  // their resting colors. Association + whole-row/card clickability come from the
  // shared OptionRow `<label>`; the hint is wired via `aria-describedby` (matching
  // Radio) rather than Base UI `Field.Description`.
  const control = (
    <BaseCheckbox.Root
      id={id}
      value={value}
      checked={checked}
      defaultChecked={defaultChecked}
      indeterminate={indeterminate}
      required={required}
      parent={parent}
      inputRef={inputRef}
      onCheckedChange={onCheckedChange ? (next, details) => onCheckedChange(next, details.event) : undefined}
      aria-labelledby={label != null ? labelId : undefined}
      aria-describedby={hint != null ? hintId : undefined}
      {...rest}
      className={cn(BOX_BASE, BOX_SIZE[size], boxState, hasText && "mt-0.5")}
    >
      {/* Both glyphs stay mounted and crossfade (UUI 1:1) — see GLYPH_BASE. */}
      <DashGlyph className={cn(GLYPH_BASE, "group-data-[indeterminate]/box:opacity-100", DASH_SIZE[size])} />
      <CheckGlyph className={cn(GLYPH_BASE, "group-data-[checked]/box:opacity-100", CHECK_SIZE[size])} />
    </BaseCheckbox.Root>
  );

  const body =
    hasText || bordered ? (
      <OptionRow size={size} bordered={bordered} disabled={disabled} label={label} hint={hint} labelId={labelId} hintId={hintId} control={control} />
    ) : (
      control
    );

  return (
    <Field.Root name={name} disabled={disabled} invalid={isInvalid} className={cn("flex flex-col gap-1.5", className)}>
      {body}
      {showError ? (
        <Field.Error match className="font-sans text-sm text-fg-error">
          {error}
        </Field.Error>
      ) : null}
    </Field.Root>
  );
}
