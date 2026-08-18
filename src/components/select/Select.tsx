import { Select as BaseSelect } from "@base-ui/react/select";
import * as React from "react";

import { cn } from "../../lib/cn";
import { INTRINSIC_CELL, INTRINSIC_STACK, IntrinsicWidth } from "../../lib/intrinsic-width";
import { useLabels } from "../../lib/labels";
import { SEAMLESS_CONTROL, useSeamlessSlot, warnSeamlessFieldChrome } from "../../lib/seamless";
import { Slot as NodeSlot } from "../../lib/slot";
import { BAR_SIZE, CONTROL_ICON, LISTBOX_PX_SM, SHELL_SIZE, SLOT_ICON } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { ListboxFooter } from "../field/listbox-footer";
import { MultiValueCount, type MultiDisplay } from "../field/multi-value";
import { buildOptionMap, mapOptions, type ListboxAction, type ListboxOption, type OptionList } from "../field/options";
import { FieldShell } from "../field/shell";
import { useTagRow } from "../field/tag-row";
import { CheckIcon, ChevronDownIcon } from "../icons/core";
import { NO_RETURN_FOCUS } from "../overlay/close-reasons";
import { POPUP_MOTION } from "../overlay/motion";
import { PopupScrollViewport } from "../overlay/PopupScrollViewport";
import { Tag, type TagSize } from "../tag/Tag";

import { SELECT_LABELS, type SelectLabels } from "./labels";

export type SelectSize = "sm" | "md" | "lg";

/** How the trigger renders the selected value(s) when `multiple` — the shared list-family
 *  contract (`field/multi-value.tsx`), identical on `Combobox`. */
export type SelectDisplay = MultiDisplay;

/** Trailing/leading selection marker on each row. Defaults to `checkbox` for
 *  multi-select (Untitled UI `/multi-select`) and `checkmark` for single. */
export type SelectIndicator = "checkmark" | "checkbox";

/** Which edge the checkbox marker sits on (checkbox mode only — the checkmark
 *  is always trailing, exactly like Untitled UI's `SelectItem`). */
export type SelectIndicatorAlign = "left" | "right";

/* -------------------------------------------------------------------------- */
/*  Option display metadata. Passed as `<Select options={…} />`; the row, the    */
/*  trigger mirror, and each multi-select chip read it by value. The shape is    */
/*  the shared `ListboxOption` (see `field/options.ts`) — same as Combobox —     */
/*  `value` + `label?` + `disabled?` + node slots `leading`/`trailing`/          */
/*  `supporting` (drop in an `<Avatar>` / `<Badge>` / icon / dot yourself).       */
/* -------------------------------------------------------------------------- */

export type SelectOption<V extends string = string> = ListboxOption<V>;

/* -------------------------------------------------------------------------- */
/*  Shared context (size + validity + multi/indicator + option map).          */
/*  Populated by the internal root, read by the trigger + rows.                */
/* -------------------------------------------------------------------------- */

interface SelectContextValue {
  size: SelectSize;
  invalid: boolean;
  /** Id of the field label, so the trigger can point `aria-labelledby` at it. */
  labelId?: string;
  /** A caller's own accessible name for the trigger, threaded through context because `Select.Root`
   *  renders no DOM node and would swallow it. The `seamless` path has no `label` chrome, so this is
   *  the ONLY way such a select can be named — see the destructure note in `Select`. */
  ariaLabel?: string;
  /** A caller's own `aria-labelledby`. Wins over {@link labelId}: an explicit reference is a more
   *  specific statement than the frame's generated one. */
  ariaLabelledBy?: string;
  multiple: boolean;
  indicator: SelectIndicator;
  /** Which edge the checkbox marker sits on (checkbox mode only). */
  indicatorAlign: SelectIndicatorAlign;
  /** value → metadata, for trigger mirroring + item enrichment. */
  optionMap: Map<string, SelectOption>;
  /** The trigger drops its own box + bypasses field chrome (flush inside an Input add-on). */
  seamless: boolean;
  /** Whether the field column fills its container. Drives the widest-content sizing layer, which
   *  is a HUG-mode concern only — see `src/lib/intrinsic-width.tsx`. */
  fullWidth: boolean;
  /** The `FieldShell` box — the popup's anchor. Base UI would otherwise anchor to the TRIGGER,
   *  which lives INSIDE the shell's h-padding: the popup then aligned 12px in from the field's
   *  visible border and `--anchor-width` measured the button (136px) instead of the field (160px).
   *  Null while `seamless` (no shell is rendered) — the trigger stays the anchor there. */
  anchorRef: React.RefObject<HTMLDivElement | null>;
  /** Why the popup last closed — read by the popup's `finalFocus` (see {@link NO_RETURN_FOCUS}). */
  closeReasonRef: React.MutableRefObject<SelectCloseReason | undefined>;
}

const SelectContext = React.createContext<SelectContextValue>({
  size: "md",
  invalid: false,
  multiple: false,
  indicator: "checkmark",
  indicatorAlign: "left",
  optionMap: new Map(),
  seamless: false,
  fullWidth: true,
  anchorRef: { current: null },
  closeReasonRef: { current: undefined },
});

const useSelectContext = () => React.useContext(SelectContext);

type SelectCloseReason = BaseSelect.Root.ChangeEventReason;

/* Close reasons after which focus must NOT snap back to the trigger — now `NO_RETURN_FOCUS` in
 * `overlay/close-reasons.ts`, shared with `Popover`, which needs the identical set for the identical
 * reason. (The behaviour it fixes: Base UI's default returns focus on EVERY close, so dismissing by
 * clicking away read as a flicker — the trigger blurred on `mousedown` (ring off), then the close
 * handed focus straight back (ring on), on a control the user had just walked away from. Clicking the
 * trigger itself is a `trigger-press`, so it still keeps focus, and Escape / item selection /
 * keyboard navigation all still return it — that path is load-bearing for keyboard users, who must
 * not be dropped on `<body>`.) */

/* -------------------------------------------------------------------------- */
/*  Icons (fixed by design — no custom check/chevron).                        */
/* -------------------------------------------------------------------------- */

// UUI select.tsx line 87: the chevron is deliberately SMALLER than the leading
// icon — 16px + 2.25 stroke at sm AND md; only lg gets 20px. No `!` needed: the
// chevron owns its size and BAR_SIZE no longer ships a blanket rule to fight.
const CHEVRON: Record<SelectSize, string> = {
  sm: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  md: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  lg: "[&_svg]:size-5",
};

/* -------------------------------------------------------------------------- */
/*  Presentational leading pieces (dot + multi checkbox marker).              */
/* -------------------------------------------------------------------------- */

/** Places a caller-supplied leading/trailing node: `shrink-0`, muted currentColor for bare icons.
 *  The caller owns both the node's SIZE (a bare `<svg>` auto-sizes to the control; a composed
 *  component renders as built) and its SEMANTICS — the wrapper adds no `aria-hidden`, so an
 *  `<Avatar>`'s name or a count `<Badge>` joins the row's accessible name while a decorative node
 *  (`<Indicator>`, a bare `<svg>`) stays silent on its own. See `docs/slot-policy.md`. */
function Slot({ node, size, className }: { node: React.ReactNode; size: SelectSize; className?: string }) {
  return <NodeSlot className={cn("items-center text-tertiary", SLOT_ICON[size], className)}>{node}</NodeSlot>;
}

const CB_BOX: Record<SelectSize, string> = { sm: "size-4 rounded-sm", md: "size-4 rounded-sm", lg: "size-5 rounded-md" };
const CB_ICON: Record<SelectSize, string> = { sm: "size-3", md: "size-3", lg: "size-3.5" };

/** Left selection checkbox for multi-select rows. Presentational only — the
 *  real selection lives on the Base UI Item (`group-data-[selected]`). Borrows
 *  Checkbox.tsx's token vocabulary for a 1:1 look without nesting a full control. */
function SelectItemCheckbox({ size, className }: { size: SelectSize; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center bg-primary ring-1 ring-primary transition-colors duration-100 ease-linear ring-inset",
        CB_BOX[size],
        "group-data-[selected]:bg-brand-solid group-data-[selected]:ring-brand-solid",
        // (the disabled row fades the whole item via opacity-50 — no per-marker fade needed)
        className
      )}
    >
      <CheckIcon className={cn("text-fg-white opacity-0 transition-opacity group-data-[selected]:opacity-100", CB_ICON[size])} />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Root (internal) — the value/validity/field contract the public `<Select>`   */
/*  inherits. `SelectRootProps` stays EXPORTED because `SelectProps` extends it; */
/*  the component itself is module-private (flat-only, AGENTS §11).             */
/* -------------------------------------------------------------------------- */

export interface SelectRootProps<Value extends string = string, Multiple extends boolean | undefined = false> extends Omit<
  BaseSelect.Root.Props<Value, Multiple>,
  "onValueChange" | "items" | "value" | "defaultValue"
> {
  /** The current selection. **Checked against `options`:** `Value` is inferred from the values you
   *  passed there, so a value that isn't one of them is a compile error rather than a silent
   *  no-selection at runtime. `NoInfer` is what makes that work — without it TypeScript would infer
   *  `Value` from this prop TOO and widen the union to include the typo. Widened `options` (e.g.
   *  `const OPTS: SelectOption[]`) leave `Value = string`, i.e. unchanged behaviour.
   *  See `docs/type-safety-policy.md`. */
  value?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
  /** Uncontrolled initial selection — checked against `options` exactly like {@link value}. */
  defaultValue?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
  /** Fires when the selection changes (`value` is an array when `multiple`). */
  onValueChange?: (value: (Multiple extends true ? Value[] : Value) | (Multiple extends true ? never : null), event: Event) => void;
  /** Layout/spacing only on the field column (margin, width, flex/grid placement), merged via
   *  `cn()` — the same contract as every other Field control, and the ONLY class hook (there is
   *  no `triggerClassName`). The trigger FILLS the column, so a width utility here sizes it: a
   *  `w-*` pins it, a `max-w-*` caps it, a `min-w-*` floors it. Never restyles internals. */
  className?: string;
  /** Whether the field column (label + trigger + hint) takes `w-full` — the same contract as every
   *  other Field control, so a Select behaves inside a flex row / grid cell exactly like an Input
   *  does. Only OBSERVABLE where the parent would otherwise let the column shrink-to-fit; in a
   *  plain block container it fills either way. Bound it with a width in `className` (`w-40`).
   *  @default true */
  fullWidth?: boolean;
  /** The rows to render — a flat list or nested `{ label, options }` groups; also the
   *  mirror source for the trigger and the multi-select chips. */
  options?: OptionList<SelectOption<Value>>;
  /** Density of trigger + items; shared with descendants via context. @default "md" */
  size?: SelectSize;
  /** Per-row selection marker. @default `multiple ? "checkbox" : "checkmark"` */
  selectionIndicator?: SelectIndicator;
  /** Which edge the `checkbox` marker sits on (checkbox mode only — the checkmark
   *  is always trailing, as in Untitled UI's `SelectItem`). @default "left" */
  selectionIndicatorAlign?: SelectIndicatorAlign;
  /** Visible label above the trigger (`Field.Label`, associated via `aria-labelledby`). */
  label?: string;
  /** Suppress the visual required `*` while keeping `required` semantics (UUI parity). */
  hideRequiredIndicator?: boolean;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the trigger (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Drop the trigger's own box so it sits FLUSH inside an `<Input>` add-on slot. Bypasses the
   *  field chrome — no `label`/`hint`/`error`; use `aria-label`. See `docs/seamless-policy.md`.
   *  @default false */
  seamless?: boolean;
  /**
   * Accessible name for the TRIGGER, when there is no visible `label` to name it.
   *
   * Declared explicitly rather than inherited: `Select.Root` renders no DOM node, so an ARIA
   * attribute left to flow through `...rest` reaches it and is silently dropped — the same trap
   * `className` is pulled out of `rest` to avoid. This is the ONLY way to name a `seamless` select,
   * which by design renders no field chrome, and without it the trigger's computed name falls back to
   * its current VALUE — announcing its state instead of its purpose, with no axe violation to show for
   * it (a combobox whose content is its value does have *a* name).
   */
  "aria-label"?: string;
  /** Ids of elements naming the trigger. Wins over the generated `label` id — an explicit reference is
   *  the more specific statement. */
  "aria-labelledby"?: string;
}

function SelectRoot<Value extends string = string, Multiple extends boolean | undefined = false>(props: SelectRootProps<Value, Multiple>) {
  const {
    size = "md",
    label,
    hideRequiredIndicator,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    disabled = false,
    multiple,
    options,
    selectionIndicator,
    selectionIndicatorAlign = "left",
    seamless = false,
    fullWidth = true,
    onValueChange,
    onOpenChange,
    children,
    // Pulled OUT of `rest`: Base UI's `Select.Root` renders no DOM node, so a `className` left in
    // `rest` would be silently dropped. It belongs on the Field column like every other Field
    // control (AGENTS §4/§6) — one class hook, no second `triggerClassName`.
    className,
    // Same trap, same reason, and it had actually bitten: an accessible NAME left in `rest` reaches
    // `Select.Root`, which renders no DOM node, and vanishes. So `<Select seamless aria-label="…">` —
    // the exact spelling the `seamless` prop's own TSDoc prescribes, because a seamless select has no
    // `label` chrome to be named by — produced a trigger with NO accessible name at all. Its computed
    // name fell back to its VALUE ("Heading 2"), so it announced its state instead of its purpose, and
    // axe did not flag it: a combobox whose content is its value HAS a name, just the wrong one.
    // Found in the browser on RichTextEditor's block-type select, which is a seamless Select in a
    // toolbar and therefore the first caller to depend on this path.
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    ...rest
  } = props;

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  if (seamless) warnSeamlessFieldChrome("Select", { label, hint, error });

  const reactId = React.useId();
  const labelId = label != null && !seamless ? `${reactId}-label` : undefined;

  const isMulti = multiple === true;
  const indicator: SelectIndicator = selectionIndicator ?? (isMulti ? "checkbox" : "checkmark");

  const optionMap = React.useMemo(() => buildOptionMap(options), [options]);

  // The popup's `finalFocus` needs the reason the popup closed, which only `onOpenChange`
  // carries. Refs (not state) — they are read during the close, never rendered.
  const closeReasonRef = React.useRef<SelectCloseReason | undefined>(undefined);
  const openRef = React.useRef<boolean>(rest.open ?? rest.defaultOpen ?? false);
  // The shell box the popup anchors to (see `anchorRef` on the context).
  const anchorRef = React.useRef<HTMLDivElement | null>(null);

  const ctx = React.useMemo<SelectContextValue>(
    () => ({
      size,
      invalid: isInvalid,
      labelId,
      ariaLabel,
      ariaLabelledBy,
      multiple: isMulti,
      indicator,
      indicatorAlign: selectionIndicatorAlign,
      optionMap,
      seamless,
      fullWidth,
      anchorRef,
      closeReasonRef,
    }),
    [size, isInvalid, labelId, ariaLabel, ariaLabelledBy, isMulti, indicator, selectionIndicatorAlign, optionMap, seamless, fullWidth]
  );

  const tree = (
    <BaseSelect.Root<Value, Multiple>
      multiple={multiple}
      disabled={disabled}
      onValueChange={onValueChange ? (next, details) => onValueChange(next, details.event) : undefined}
      onOpenChange={(nextOpen, details) => {
        // Latch on the open→closed EDGE. Base UI fires a SECOND close event right after the real
        // one (`cancel-open`, tearing down the click-to-open gesture), and a plain assignment let
        // that trailing event overwrite `outside-press` — which silently restored the very focus
        // bounce this is here to prevent.
        if (openRef.current !== nextOpen) {
          if (!nextOpen) closeReasonRef.current = details.reason;
          openRef.current = nextOpen;
        }
        onOpenChange?.(nextOpen, details);
      }}
      {...rest}
    >
      {children}
    </BaseSelect.Root>
  );

  return (
    <SelectContext.Provider value={ctx}>
      {seamless ? (
        // Seamless bypasses FieldFrame so the trigger is the direct flex child of the Input wrapper.
        tree
      ) : (
        <FieldFrame
          label={label}
          labelId={labelId}
          required={props.required}
          hideRequiredIndicator={hideRequiredIndicator}
          tooltip={tooltip}
          tooltipDescription={tooltipDescription}
          hint={hint}
          error={error}
          isInvalid={isInvalid}
          showError={showError}
          size={size}
          disabled={disabled}
          fullWidth={fullWidth}
          className={cn("", className)}
        >
          {tree}
        </FieldFrame>
      )}
    </SelectContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Trigger value rendering (mirror single / count / tags).                   */
/* -------------------------------------------------------------------------- */

const TRIGGER_TAG_SIZE: Record<SelectSize, TagSize> = { sm: "sm", md: "md", lg: "md" };

/** Single-value mirror: the option's `leading` node + label + `supporting`. */
function TriggerOption({ opt, value, size }: { opt?: SelectOption; value: unknown; size: SelectSize }) {
  const label = opt?.label ?? String(value);
  return (
    <span className="flex min-w-0 items-center gap-2">
      {opt?.leading ? <Slot node={opt.leading} size={size} /> : null}
      {/* Label keeps priority: with supporting text it's capped (and truncates only past the
          cap) so the label stays legible while the supporting text gives up width first; alone,
          the label fills the row and truncates. */}
      <span className={cn("truncate font-medium text-primary", opt?.supporting ? "max-w-[60%] shrink-0" : "min-w-0 flex-1")}>{label}</span>
      {opt?.supporting ? <span className="min-w-0 flex-1 truncate text-tertiary">{opt.supporting}</span> : null}
    </span>
  );
}

interface RenderValueCtx {
  multiple: boolean;
  display: SelectDisplay;
  optionMap: Map<string, SelectOption>;
  size: SelectSize;
  placeholder: string;
  supportingText?: React.ReactNode;
  maxRows?: number;
}

/** `display="tags"` pill row, laid out by the shared `useTagRow` (`field/tag-row.tsx`) — so
 *  `maxRows` means exactly what it means on TagInput and Combobox: unset = pills wrap and the
 *  trigger grows · `1` = one sideways-scrolling line at a fixed bar height · `n>1` = n rows, then
 *  vertical scroll. The fade rides the inner row, never the ring-bearing trigger.
 *
 *  `scrollbar: "none"` is deliberate: this row lives inside a `<button>`, so a visible scrollbar
 *  thumb would open the popup when clicked. Wheel/trackpad scrolling still works, and the edge
 *  fade is the affordance. For a compact summary of a large selection, `display="count"`. */
function TriggerChips({ values, ctx }: { values: unknown[]; ctx: RenderValueCtx }) {
  const row = useTagRow({ size: ctx.size, maxRows: ctx.maxRows, count: values.length, hasPills: values.length > 0 });

  return (
    <span ref={row.ref} className={cn(row.className, "min-w-0")} style={row.style}>
      {values.map((val) => {
        const opt = ctx.optionMap.get(String(val));
        return (
          // Tag's default one-line pill at its natural width — the ROW absorbs the overflow.
          // The option's `leading` node goes through Tag's OWN slot (not a hand-rolled wrapper),
          // so the pill's leading pad, gap and bare-`<svg>` cap come from one place — identical
          // to a standalone <Tag> and to Combobox's chip.
          <Tag key={String(val)} size={TRIGGER_TAG_SIZE[ctx.size]} leading={opt?.leading} className="shrink-0">
            {opt?.label ?? String(val)}
          </Tag>
        );
      })}
    </span>
  );
}

function renderTriggerValue(v: unknown, c: RenderValueCtx): React.ReactNode {
  if (!c.multiple) {
    if (v == null || v === "") return <span className="text-quaternary">{c.placeholder}</span>;
    return <TriggerOption opt={c.optionMap.get(String(v))} value={v} size={c.size} />;
  }

  const values = Array.isArray(v) ? v : [];
  if (values.length === 0) return <span className="text-quaternary">{c.placeholder}</span>;

  if (c.display === "tags") {
    return <TriggerChips values={values} ctx={c} />;
  }

  return <MultiValueCount count={values.length} supportingText={c.supportingText} />;
}

/* -------------------------------------------------------------------------- */
/*  Trigger (internal) — Base UI Trigger + Value + Icon, fixed-styled          */
/* -------------------------------------------------------------------------- */

interface SelectTriggerProps extends Omit<BaseSelect.Trigger.Props, "render" | "className" | "children"> {
  /** @see SelectProps.labels */
  labels?: SelectLabels;
  /** Text shown (in `--color-text-quaternary`) when no value is selected. @default "Select…" */
  placeholder?: string;
  /** Multi-select trigger layout: one pill per value, or a compact `"N selected"` count.
   *  @default "tags" */
  display?: SelectDisplay;
  /** Trailing muted text next to the count (count display only). */
  supportingText?: React.ReactNode;
  /** Row cap for `display="tags"` — unset = pills wrap and the trigger grows · `1` = one
   *  sideways-scrolling line at a fixed bar height · `n>1` = n rows, then vertical scroll. */
  maxRows?: number;
  /** Start slot: a **node** renders as an icon, a **string** as a muted text affix. */
  leading?: React.ReactNode;
  /** End slot; sits OUTSIDE the trigger, so the chevron shifts inward. */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge. @see InputAddon */
  trailingAddon?: React.ReactNode;
}

function SelectTrigger(props: SelectTriggerProps) {
  const t = useLabels("select", SELECT_LABELS, props.labels);
  /* A default PARAMETER is safe here, unlike the `weekStartsOn` defect, because what it defaults TO is
   * the already-resolved cascade rather than a hard-coded literal: `t.placeholder` is
   * instance-labels ?? provider ?? shipped. A default param fires on `undefined` — which is precisely
   * an unset prop — so it lands on the provider's answer instead of shadowing it. */
  const {
    placeholder = t.placeholder,
    labels: _labels,
    display = "tags",
    supportingText,
    maxRows,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    ...rest
  } = props;
  const { size, invalid, labelId, ariaLabel, ariaLabelledBy, multiple, optionMap, seamless, fullWidth, anchorRef } = useSelectContext();
  const slot = useSeamlessSlot();

  const useRenderFn = multiple || optionMap.size > 0;

  // Widest-content sizing — SINGLE select in hug mode only. Multi-select's trigger renders pills or
  // an "N selected" count, neither of which is a member of the label set, so there is nothing here
  // to enumerate. The placeholder joins the candidates because it is a state the trigger really
  // renders: a field that fits every option but clips its own "Select a country…" is still wrong.
  const sizingCandidates = React.useMemo(() => {
    if (fullWidth || multiple || optionMap.size === 0) return [];
    // eslint-disable-next-line unicorn/prefer-iterator-to-array -- iterator helpers are ES2025; this repo targets ES2021.
    const labels = [...optionMap.values()].map((o) => o.label).filter((l): l is string => typeof l === "string");
    return placeholder ? [...labels, placeholder] : labels;
  }, [fullWidth, multiple, optionMap, placeholder]);

  const triggerClass = cn(
    "group inline-flex cursor-pointer items-center justify-between text-primary select-none",
    "data-[placeholder]:text-quaternary",
    seamless
      ? // Flush inside an Input add-on: drop the box structurally (a focus ring can't be cancelled
        // by an override) and keep the bar geometry, since there is no FieldShell around it here.
        cn(
          multiple && display === "tags" ? SHELL_SIZE[size] : BAR_SIZE[size],
          size === "sm" && LISTBOX_PX_SM,
          "transition-all duration-100 ease-linear",
          "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
          SEAMLESS_CONTROL,
          slot ? "outline-hidden" : "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
        )
      : // Inside a FieldShell: the SHELL owns the box, the padding, the height and the disabled
        // fade, so the trigger is a bare, boxless click target that fills it. It must NOT carry
        // `opacity-50` itself — a child's opacity composites ABOVE the parent's inset outline and
        // would wash the focus edge (see the NumberInput stepper regression).
        //
        // `gap-2` is NOT decoration: the old boxed trigger inherited it from BAR_SIZE, so dropping
        // the box also dropped 8px between the value and the chevron and silently widened the pill
        // row (232 → 240px, re-flowing every multi-select tag layout).
        cn("min-w-0 flex-1 self-stretch bg-transparent outline-none", size === "sm" ? "gap-1.5" : "gap-2")
  );

  const sized = sizingCandidates.length > 0;
  // In a sizing stack the flex sizing moves to the WRAPPER, so the value becomes a plain grid cell.
  const valueFill = sized ? INTRINSIC_CELL : "min-w-0 flex-1";
  const value = useRenderFn ? (
    <BaseSelect.Value className={cn(valueFill, "text-left")} placeholder={placeholder}>
      {(v: unknown) => renderTriggerValue(v, { multiple, display, optionMap, size, placeholder, supportingText, maxRows })}
    </BaseSelect.Value>
  ) : (
    // UUI select.tsx: the selected label is `font-medium text-primary`; the placeholder
    // stays 400 (`text-placeholder`).
    <BaseSelect.Value className={cn(valueFill, "truncate text-left font-medium group-data-[placeholder]:font-normal")} placeholder={placeholder} />
  );

  const trigger = (
    <BaseSelect.Trigger
      aria-invalid={invalid || undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? labelId}
      className={triggerClass}
      {...rest}
    >
      {sized ? (
        <span className={INTRINSIC_STACK}>
          {value}
          {/* `font-medium` matches the SELECTED label's weight — the wider of the two states the
              trigger renders, and weight changes glyph advance, so measuring at 400 would size the
              field one notch small for every real selection. */}
          <IntrinsicWidth candidates={sizingCandidates} className="font-medium" />
        </span>
      ) : (
        value
      )}

      {/* UUI: static chevron in fg-quaternary (no rotation, no disabled color swap —
          the trigger's opacity-50 already fades it). */}
      <BaseSelect.Icon className={cn("ml-2 inline-flex shrink-0 text-fg-quaternary", CHEVRON[size])}>
        <ChevronDownIcon />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );

  // `seamless` bypasses the shell exactly as it already bypasses `FieldFrame` — the whole point of
  // the affordance is that the HOST add-on slot supplies the box.
  if (seamless) return trigger;

  return (
    <FieldShell
      boxRef={anchorRef}
      size={size}
      // `display="tags"` wraps its pill row and grows unless `maxRows` caps it.
      fluid={multiple && display === "tags"}
      invalid={invalid}
      leading={leading}
      trailing={trailing}
      leadingAddon={leadingAddon}
      trailingAddon={trailingAddon}
      className={cn(
        // UUI's sm select trims the chevron side to 10px — select-family only.
        size === "sm" && LISTBOX_PX_SM,
        // The open state and the disabled state both live on the TRIGGER (Base UI puts them there),
        // so the shell reads them with `has-*` instead of owning variants it can never match.
        // `focus-within` already covers plain focus; this keeps the ring lit while the popup is open.
        "has-[[data-popup-open]]:outline-2 has-[[data-popup-open]]:-outline-offset-2",
        invalid ? "has-[[data-popup-open]]:outline-focus-ring-error" : "has-[[data-popup-open]]:outline-focus-ring",
        "has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-50"
        // No width of its own: the shell's base `flex w-full` fills the field column, exactly like
        // Input / Combobox / NativeSelect. Select used to hug instead (`inline-flex w-auto` here,
        // `items-start` on the column) — the one outlier in the family, and it made every width
        // utility on `className` a CAP with no floor: `min-w-40` reserved 10rem on the column while
        // the box stayed at its content width (the table toolbar's facet filter rendered 103px in a
        // 160px slot beside a flush 160px text filter). Size it from the column now.
      )}
      onMouseDown={(event) => {
        // The trigger fills the shell's CONTENT box, so the h-padding strip is not inside the
        // button. Forward a click there to the trigger, or the bar would have dead edges.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        event.currentTarget.querySelector<HTMLElement>("[data-popup-open], button")?.click();
      }}
    >
      {trigger}
    </FieldShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  Content (internal) — Base UI Portal + Positioner + Popup + List            */
/* -------------------------------------------------------------------------- */

interface SelectContentProps {
  /** The option rows (optionally wrapped in groups) — the ONLY children of the
   *  `role="listbox"` list. */
  children?: React.ReactNode;
  /** Copy shown in place of the rows when the list is empty. Rendered OUTSIDE the
   *  listbox, so an empty-state CTA node never becomes an illegal listbox child. */
  empty?: React.ReactNode;
  /** The pinned `meta` + `actions` footer. Rendered as a SIBLING of the list, outside
   *  `role="listbox"` — a `<button>` is not a legal listbox child (`aria-required-children`).
   *  It stays keyboard-reachable: the popup is non-modal, so Tab lands on it. */
  footer?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// UUI popover.tsx caps the popup per size (`max-h-56!` / `max-h-64!` / `max-h-80!`) —
// a long list is a short scrolling panel, never a floor-to-ceiling one.
const POPUP_MAX_H: Record<SelectSize, string> = { sm: "14rem", md: "16rem", lg: "20rem" };

function SelectContent(props: SelectContentProps) {
  const { children, empty, footer, className } = props;
  const { size, closeReasonRef, seamless, anchorRef } = useSelectContext();

  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        // Anchor to the SHELL, not the trigger it wraps — see `anchorRef`. `seamless` renders no
        // shell, so it falls back to Base UI's default (the trigger), which is the box there.
        anchor={seamless ? undefined : anchorRef}
        side="bottom"
        align="start"
        sideOffset={4}
        alignItemWithTrigger={false}
        className="z-50 outline-none"
      >
        <BaseSelect.Popup
          // Dismissing by clicking away leaves the control blurred instead of bouncing focus
          // back onto the trigger (and re-lighting its ring). See `NO_RETURN_FOCUS`.
          finalFocus={() => !NO_RETURN_FOCUS.has(closeReasonRef.current ?? "none")}
          className={cn(
            // The trigger is the FLOOR, not the width: a long option grows the popup to its
            // content and only ellipsizes at the collision boundary (--available-width), so a
            // narrow trigger ("Role") never truncates every row in the list.
            "w-fit max-w-[var(--available-width)] min-w-[var(--anchor-width)]",
            // UUI popover: 8px corner + a translucent inset hairline (border-secondary_alt),
            // not a solid gray border. `rounded-lg` is the 8px popup corner.
            "rounded-lg bg-primary p-1 shadow-lg ring-1 ring-secondary_alt ring-inset",
            "text-sm text-primary",
            POPUP_MOTION,
            className
          )}
        >
          {/* Scroll + fade on an inner viewport so the Popup's ring/shadow/motion aren't masked.
              Replaces Base UI's ScrollUp/DownArrow chevrons with an edge fade. */}
          <PopupScrollViewport max={`min(var(--available-height), ${POPUP_MAX_H[size]})`}>
            {/* Base UI's List owns `role="listbox"` (mounting it downgrades the Popup to
                `role="presentation"`), so ONLY rows live inside it and the empty copy +
                the pinned footer are legal siblings rather than illegal listbox children. */}
            <BaseSelect.List>{children}</BaseSelect.List>
            {empty}
          </PopupScrollViewport>
          {footer}
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Item (internal) — Base UI Item + ItemText + leading + indicator            */
/* -------------------------------------------------------------------------- */

// Height/padding/gap/text per size (icon sizing lives on the leading/indicator
// wrappers via CONTROL_ICON, so the dot/avatar are never resized by a stray
// `[&_svg]` rule on the row).
const ITEM_SIZE: Record<SelectSize, string> = {
  sm: "min-h-9 px-2 py-1.5 gap-1.5 text-sm",
  md: "min-h-9 px-2.5 py-2 gap-2 text-sm",
  lg: "min-h-10 px-3 py-2 gap-2 text-md",
};

// Untitled UI select-item text container gap (label ↔ supporting text).
const ITEM_TEXT_GAP: Record<SelectSize, string> = { sm: "gap-x-1.5", md: "gap-x-2", lg: "gap-x-2" };

interface SelectItemProps extends Omit<BaseSelect.Item.Props, "render" | "className" | "children" | "value"> {
  /** The value submitted when this item is chosen. Required, unique. */
  value: string;
  /** Leading node at the row's start — `<Avatar>`, `<Badge>`, icon, or a status dot. */
  leading?: React.ReactNode;
  /** Secondary muted text (or node) after the label (renders inline). */
  supporting?: React.ReactNode;
  /** Trailing node at the row's end, before the selection marker — a `<Badge>`, ⌘K, count, … */
  trailing?: React.ReactNode;
  /** The visible item label. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectItem(props: SelectItemProps) {
  const { value, leading, supporting, trailing, children, className, ...rest } = props;
  const { size, indicator, indicatorAlign, optionMap } = useSelectContext();

  const opt = optionMap.get(value);
  // Explicit Item props win; otherwise fall back to the option's metadata by value.
  const rLeading = leading ?? opt?.leading;
  const rSupporting = supporting ?? opt?.supporting;
  const rTrailing = trailing ?? opt?.trailing;
  const isCheckbox = indicator === "checkbox";
  const checkboxLeft = indicatorAlign === "left";

  return (
    <BaseSelect.Item
      value={value}
      className={cn(
        "group relative flex w-full cursor-pointer items-center rounded-md text-primary transition-colors outline-none select-none",
        "data-[highlighted]:bg-secondary",
        // UUI select-item.tsx: keyboard-focused rows carry a 2px inset brand ring. Base UI keeps
        // DOM focus on the trigger, so this only fires if a row ever receives real focus-visible —
        // harmless if it never does (documented as a Base UI structural limitation).
        "focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset",
        // UUI gates the selected-row fill on the indicator: in checkmark mode the selected row
        // takes the same gray hover surface (the brand affordance is the checkmark itself); in
        // checkbox mode the row stays un-tinted (only the box fills).
        !isCheckbox && "data-[selected]:bg-secondary",
        // Disabled fades the whole row uniformly (LOCKED: opacity-50 everywhere), not a text swap.
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        ITEM_SIZE[size],
        className
      )}
      {...rest}
    >
      {isCheckbox && checkboxLeft ? <SelectItemCheckbox size={size} /> : null}

      {rLeading ? <Slot node={rLeading} size={size} /> : null}

      <span className={cn("flex min-w-0 flex-1 flex-wrap items-baseline", ITEM_TEXT_GAP[size])}>
        <BaseSelect.ItemText className="truncate font-medium whitespace-nowrap text-primary">{children}</BaseSelect.ItemText>
        {rSupporting ? <span className="truncate whitespace-nowrap text-tertiary">{rSupporting}</span> : null}
      </span>

      {rTrailing ? <Slot node={rTrailing} size={size} className="ml-auto" /> : null}

      {!isCheckbox ? (
        <BaseSelect.ItemIndicator className={cn("inline-flex shrink-0 text-brand-secondary", !rTrailing && "ml-auto", CONTROL_ICON[size])}>
          <CheckIcon />
        </BaseSelect.ItemIndicator>
      ) : null}

      {isCheckbox && !checkboxLeft ? <SelectItemCheckbox size={size} className={cn(!rTrailing && "ml-auto")} /> : null}
    </BaseSelect.Item>
  );
}

/* -------------------------------------------------------------------------- */
/*  Group / GroupLabel (internal)                                             */
/* -------------------------------------------------------------------------- */

interface SelectGroupProps extends Omit<BaseSelect.Group.Props, "render" | "className"> {
  /** The group's label element plus the rows in this group. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectGroup(props: SelectGroupProps) {
  const { className, ...rest } = props;
  return <BaseSelect.Group className={cn("py-1", className)} {...rest} />;
}

interface SelectGroupLabelProps extends Omit<BaseSelect.GroupLabel.Props, "render" | "className"> {
  /** The group's label text. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectGroupLabel(props: SelectGroupLabelProps) {
  const { className, ...rest } = props;
  return <BaseSelect.GroupLabel className={cn("px-2 py-1.5 text-sm font-medium text-tertiary", className)} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  Select (callable, data-first, FLAT-ONLY) — `<Select options=… />` renders   */
/*  the whole trigger + listbox from data. There are NO public compound parts   */
/*  (AGENTS §11 / docs/api-policy.md); every capability lands on a bounded prop. */
/* -------------------------------------------------------------------------- */

/** A pinned footer action row (create / see-all / manage / bulk / load-more) — shared with
 *  Combobox via {@link ListboxAction}. The component owns the look + keyboard focus. */
export type SelectAction = ListboxAction;

export interface SelectProps<Value extends string = string, Multiple extends boolean | undefined = false> extends Omit<
  SelectRootProps<Value, Multiple>,
  "children"
> {
  /** The rows to render — a flat list or nested `{ label, options }` groups. */
  options: OptionList<SelectOption<Value>>;
  /** Text shown (in `--color-text-quaternary`) when nothing is selected. @default "Select…" */
  placeholder?: string;
  /** Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`;
   *  a per-instance key wins. See `docs/i18n-policy.md`. */
  labels?: SelectLabels;
  /** Multi-select trigger layout — the same contract as `Combobox`: `"tags"` renders one
   *  (view-only) pill per selected value, `"count"` a compact `"N selected"` summary.
   *  @default "tags" */
  display?: SelectDisplay;
  /** Trailing muted text next to the count (count display only). */
  supportingText?: React.ReactNode;
  /** Row cap for `display="tags"` — the same contract as `TagInput` and `Combobox`: unset = pills
   *  wrap and the trigger grows · `1` = one row, scrolling sideways at a fixed bar height ·
   *  `n>1` = wrap into n rows, the excess scrolling vertically. Both scroll modes use an edge fade
   *  (no visible scrollbar — the row sits inside a `<button>`). */
  maxRows?: number;
  /** Bounded action row(s) pinned under the options — the opinionated replacement for a
   *  free-form footer. Each is a brand-styled, keyboard-reachable button (create, "see all",
   *  manage, bulk, …). Rendered in order after the options. */
  actions?: SelectAction[];
  /** A muted, non-interactive status line pinned in the footer above the actions
   *  (e.g. `"Showing 10 of 240"` — pairs with a "Load more" action). */
  meta?: React.ReactNode;
  /** Start slot: a **node** renders as an icon, a **string** as a muted text affix. */
  leading?: React.ReactNode;
  /** End slot; sits OUTSIDE the chevron, which shifts inward (the ordering rule —
   *  `src/components/field/shell.tsx`). */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`, or
   *  an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge. @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Copy shown in the popup when `options` yields no rows (an empty array, or groups
   *  whose `options` are all empty). Accepts a node, so an empty-state CTA (e.g. an
   *  "Invite by email" button) is valid — it renders beside, not inside, the listbox. */
  emptyMessage?: React.ReactNode;
}

function SelectFlat<Value extends string = string, Multiple extends boolean | undefined = false>(props: SelectProps<Value, Multiple>) {
  const {
    options,
    placeholder,
    labels,
    display,
    supportingText,
    maxRows,
    fullWidth,
    actions,
    meta,
    emptyMessage,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    ...rootProps
  } = props;
  const size = props.size ?? "md";

  // "Empty" means no ROWS — flatten first, so an array of groups whose `options` are all
  // empty still shows the empty copy instead of a silently blank popup.
  const isEmpty = React.useMemo(() => buildOptionMap(options).size === 0, [options]);

  return (
    // `fullWidth` is a COLUMN concern only (via SelectRoot → FieldFrame, like every other Field
    // control); the trigger box has no width of its own and fills whatever the column is.
    <SelectRoot<Value, Multiple> options={options} fullWidth={fullWidth} {...rootProps}>
      <SelectTrigger
        placeholder={placeholder}
        labels={labels}
        display={display}
        supportingText={supportingText}
        maxRows={maxRows}
        leading={leading}
        trailing={trailing}
        leadingAddon={leadingAddon}
        trailingAddon={trailingAddon}
      />
      <SelectContent
        empty={isEmpty && emptyMessage ? <div className="px-2.5 py-6 text-center text-sm text-tertiary">{emptyMessage}</div> : null}
        footer={<ListboxFooter meta={meta} actions={actions} size={size} />}
      >
        {mapOptions(options, {
          item: (opt) => (
            <SelectItem key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label ?? opt.value}
            </SelectItem>
          ),
          group: (label, groupChildren) => (
            <SelectGroup key={label}>
              <SelectGroupLabel>{label}</SelectGroupLabel>
              {groupChildren}
            </SelectGroup>
          ),
        })}
      </SelectContent>
    </SelectRoot>
  );
}

// Internal parts keep a readable devtools name; none are public (flat-only).
SelectFlat.displayName = "Select";
SelectRoot.displayName = "SelectRoot";
SelectTrigger.displayName = "SelectTrigger";
SelectContent.displayName = "SelectContent";
SelectItem.displayName = "SelectItem";
SelectGroup.displayName = "SelectGroup";
SelectGroupLabel.displayName = "SelectGroupLabel";

/** Data-first, flat-only Select: `<Select options=… label=… onValueChange=… />` is
 *  the entire public API — no compound parts (see docs/api-policy.md). */
export const Select = SelectFlat;

export * from "./NativeSelect";
