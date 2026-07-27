import { Select as BaseSelect } from "@base-ui/react/select";
import * as React from "react";

import { cn } from "../../lib/cn";
import { SEAMLESS_CONTROL, useSeamlessSlot, warnSeamlessFieldChrome } from "../../lib/seamless";
import { BAR_SIZE, CONTROL_ICON, LISTBOX_PX_SM, SHELL_SIZE } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { ListboxFooter } from "../field/listbox-footer";
import { buildOptionMap, mapOptions, type ListboxAction, type ListboxOption, type OptionOrGroup } from "../field/options";
import { CheckIcon, ChevronDownIcon } from "../icons";
import { POPUP_MOTION } from "../overlay/motion";
import { PopupScrollViewport } from "../overlay/PopupScrollViewport";
import { Tag, type TagSize } from "../tag/Tag";

export type SelectSize = "sm" | "md" | "lg";

/** How the trigger renders the selected value(s) when `multiple`. */
export type SelectDisplay = "count" | "tags";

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

export type SelectOption = ListboxOption;

/* -------------------------------------------------------------------------- */
/*  Shared context (size + validity + multi/indicator + option map).          */
/*  Populated by the internal root, read by the trigger + rows.                */
/* -------------------------------------------------------------------------- */

interface SelectContextValue {
  size: SelectSize;
  invalid: boolean;
  /** Id of the field label, so the trigger can point `aria-labelledby` at it. */
  labelId?: string;
  multiple: boolean;
  indicator: SelectIndicator;
  /** Which edge the checkbox marker sits on (checkbox mode only). */
  indicatorAlign: SelectIndicatorAlign;
  /** value → metadata, for trigger mirroring + item enrichment. */
  optionMap: Map<string, SelectOption>;
  /** The trigger drops its own box + bypasses field chrome (flush inside an Input add-on). */
  seamless: boolean;
}

const SelectContext = React.createContext<SelectContextValue>({
  size: "md",
  invalid: false,
  multiple: false,
  indicator: "checkmark",
  indicatorAlign: "left",
  optionMap: new Map(),
  seamless: false,
});

const useSelectContext = () => React.useContext(SelectContext);

/* -------------------------------------------------------------------------- */
/*  Icons (fixed by design — no custom check/chevron).                        */
/* -------------------------------------------------------------------------- */

// UUI select.tsx line 87: the chevron is deliberately SMALLER than the leading
// icon — 16px + 2.25 stroke at sm AND md; only lg gets 20px. The `!` beats
// BAR_SIZE/SHELL_SIZE's equal-specificity `[&_svg]:size-5` at md.
const CHEVRON: Record<SelectSize, string> = {
  sm: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  md: "[&_svg]:size-4! [&_svg]:[stroke-width:2.25px]",
  lg: "[&_svg]:size-5",
};

/** Brand check glyph for the row checkbox marker (matches Checkbox.tsx). */
function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M11.6666 3.5 5.24992 9.91667 2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Presentational leading pieces (dot + multi checkbox marker).              */
/* -------------------------------------------------------------------------- */

// Leading/trailing SLOT icon sizing. `[&>svg]` (DIRECT child only) sizes a bare
// icon node to the control, but leaves a composed `<Avatar>` / `<Badge>` (whose
// inner svgs aren't direct children) exactly as the caller built it.
const SLOT_ICON: Record<SelectSize, string> = {
  sm: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  md: "[&>svg]:size-5",
  lg: "[&>svg]:size-5",
};

/** Places a caller-supplied leading/trailing node: decorative (`aria-hidden` —
 *  the row's accessible name is its label), `shrink-0`, muted currentColor for
 *  bare icons. The caller owns the node's size (a `<svg>` auto-sizes to the
 *  control; components render as built). */
function Slot({ node, size, className }: { node: React.ReactNode; size: SelectSize; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0 items-center text-fg-muted", SLOT_ICON[size], className)}>
      {node}
    </span>
  );
}

const CB_BOX: Record<SelectSize, string> = { sm: "size-4 rounded-xs", md: "size-4 rounded-xs", lg: "size-5 rounded-sm" };
const CB_ICON: Record<SelectSize, string> = { sm: "size-3", md: "size-3", lg: "size-3.5" };

/** Left selection checkbox for multi-select rows. Presentational only — the
 *  real selection lives on the Base UI Item (`group-data-[selected]`). Borrows
 *  Checkbox.tsx's token vocabulary for a 1:1 look without nesting a full control. */
function SelectItemCheckbox({ size, className }: { size: SelectSize; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center bg-bg ring-1 ring-border-strong transition-colors duration-100 ease-linear ring-inset",
        CB_BOX[size],
        "group-data-[selected]:bg-bg-brand group-data-[selected]:ring-border-brand-solid",
        // (the disabled row fades the whole item via opacity-50 — no per-marker fade needed)
        className
      )}
    >
      <CheckGlyph className={cn("text-fg-on-brand opacity-0 transition-opacity group-data-[selected]:opacity-100", CB_ICON[size])} />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Root (internal) — the value/validity/field contract the public `<Select>`   */
/*  inherits. `SelectRootProps` stays EXPORTED because `SelectProps` extends it; */
/*  the component itself is module-private (flat-only, AGENTS §11).             */
/* -------------------------------------------------------------------------- */

export interface SelectRootProps<Value = string, Multiple extends boolean | undefined = false> extends Omit<
  BaseSelect.Root.Props<Value, Multiple>,
  "onValueChange" | "items"
> {
  /** Fires when the selection changes (`value` is an array when `multiple`). */
  onValueChange?: (value: (Multiple extends true ? Value[] : Value) | (Multiple extends true ? never : null), event: Event) => void;
  /** The rows to render — a flat list or nested `{ label, options }` groups; also the
   *  mirror source for the trigger and the multi-select chips. */
  options?: OptionOrGroup<SelectOption>[];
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
}

function SelectRoot<Value = string, Multiple extends boolean | undefined = false>(props: SelectRootProps<Value, Multiple>) {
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
    onValueChange,
    children,
    ...rest
  } = props;

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  if (seamless) warnSeamlessFieldChrome("Select", { label, hint, error });

  const reactId = React.useId();
  const labelId = label != null && !seamless ? `${reactId}-label` : undefined;

  const isMulti = multiple === true;
  const indicator: SelectIndicator = selectionIndicator ?? (isMulti ? "checkbox" : "checkmark");

  const optionMap = React.useMemo(() => buildOptionMap(options), [options]);

  const ctx = React.useMemo<SelectContextValue>(
    () => ({ size, invalid: isInvalid, labelId, multiple: isMulti, indicator, indicatorAlign: selectionIndicatorAlign, optionMap, seamless }),
    [size, isInvalid, labelId, isMulti, indicator, selectionIndicatorAlign, optionMap, seamless]
  );

  const tree = (
    <BaseSelect.Root<Value, Multiple>
      multiple={multiple}
      disabled={disabled}
      onValueChange={onValueChange ? (next, details) => onValueChange(next, details.event) : undefined}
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
          className="items-start font-sans"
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
      <span className={cn("truncate font-medium text-fg", opt?.supporting ? "max-w-[60%] shrink-0" : "min-w-0 flex-1")}>{label}</span>
      {opt?.supporting ? <span className="min-w-0 flex-1 truncate text-fg-muted">{opt.supporting}</span> : null}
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
}

function renderTriggerValue(v: unknown, c: RenderValueCtx): React.ReactNode {
  if (!c.multiple) {
    if (v == null || v === "") return <span className="text-fg-subtle">{c.placeholder}</span>;
    return <TriggerOption opt={c.optionMap.get(String(v))} value={v} size={c.size} />;
  }

  const values = Array.isArray(v) ? v : [];
  if (values.length === 0) return <span className="text-fg-subtle">{c.placeholder}</span>;

  if (c.display === "tags") {
    return (
      <span className="flex min-w-0 flex-wrap items-center gap-1">
        {values.map((val) => {
          const opt = c.optionMap.get(String(val));
          return (
            <Tag key={String(val)} size={TRIGGER_TAG_SIZE[c.size]}>
              {/* Chips render the option's `leading` node as-is (aria-hidden) — keep it small
                  (e.g. <Avatar size="xxs" />) since it isn't re-sized for the chip. */}
              {opt?.leading ? (
                <span aria-hidden="true" className="mr-1 -ml-0.5 inline-flex shrink-0 items-center [&>svg]:size-3.5">
                  {opt.leading}
                </span>
              ) : null}
              {opt?.label ?? String(val)}
            </Tag>
          );
        })}
      </span>
    );
  }

  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="truncate font-medium text-fg">{values.length} selected</span>
      {c.supportingText ? <span className="shrink-0 truncate text-fg-muted">{c.supportingText}</span> : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Trigger (internal) — Base UI Trigger + Value + Icon, fixed-styled          */
/* -------------------------------------------------------------------------- */

interface SelectTriggerProps extends Omit<BaseSelect.Trigger.Props, "render" | "className" | "children"> {
  /** Text shown (in `--color-fg-subtle`) when no value is selected. @default "Select…" */
  placeholder?: string;
  /** Multi-select trigger layout: a count string or wrapping pills. @default "count" */
  display?: SelectDisplay;
  /** Trailing muted text next to the count (count display only). */
  supportingText?: React.ReactNode;
  /** Stretches the control to `w-full` of its container. @default false */
  fullWidth?: boolean;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectTrigger(props: SelectTriggerProps) {
  const { placeholder = "Select…", display = "count", supportingText, fullWidth = false, className, ...rest } = props;
  const { size, invalid, labelId, multiple, optionMap, seamless } = useSelectContext();
  const slot = useSeamlessSlot();

  const useRenderFn = multiple || optionMap.size > 0;
  const isTags = multiple && display === "tags";

  return (
    <BaseSelect.Trigger
      aria-invalid={invalid || undefined}
      aria-labelledby={labelId}
      className={cn(
        "group inline-flex cursor-pointer items-center justify-between font-sans text-fg select-none",
        "data-[placeholder]:text-fg-subtle",
        // UUI disabled = cursor + opacity-50 only; the shadow-xs stays (dimmed under the opacity).
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        // Tags wrap and grow the trigger (min-height); count/single stay a fixed bar.
        isTags ? cn(SHELL_SIZE[size], "flex-wrap py-1") : BAR_SIZE[size],
        // UUI's sm select trims the chevron side to 10px (`pl-3 pr-2.5`) — select-family only.
        size === "sm" && LISTBOX_PX_SM,
        seamless
          ? // Flush inside an Input add-on: drop the box structurally (a focus ring can't be
            // cancelled by an override). The divider + bleed are the host slot's job; defer focus
            // to the host in-slot / inset ring standalone.
            cn(
              "transition-all duration-100 ease-linear",
              SEAMLESS_CONTROL,
              slot ? "outline-hidden" : "outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
            )
          : cn(
              // Untitled UI: the resting edge IS an inset ring; focus widens it to 2px and recolors
              // it to brand — one clean line. `focus:ring-2 data-[popup-open]:ring-2` fires on ANY
              // focus and stays while the popup is open.
              "bg-bg shadow-xs ring-1 transition-shadow duration-100 ease-linear outline-none ring-inset",
              "focus:ring-2 data-[popup-open]:ring-2",
              invalid
                ? "ring-border-error focus:ring-ring-error data-[popup-open]:ring-ring-error"
                : "ring-border-strong focus:ring-ring data-[popup-open]:ring-ring",
              fullWidth ? "w-full" : "w-auto"
            ),
        className
      )}
      {...rest}
    >
      {useRenderFn ? (
        <BaseSelect.Value className="min-w-0 flex-1 text-left" placeholder={placeholder}>
          {(v: unknown) => renderTriggerValue(v, { multiple, display, optionMap, size, placeholder, supportingText })}
        </BaseSelect.Value>
      ) : (
        // UUI select.tsx: the selected label is `font-medium text-primary`; the placeholder
        // stays 400 (`text-placeholder`).
        <BaseSelect.Value className="min-w-0 flex-1 truncate text-left font-medium group-data-[placeholder]:font-normal" placeholder={placeholder} />
      )}

      {/* UUI: static chevron in fg-quaternary (no rotation, no disabled color swap —
          the trigger's opacity-50 already fades it). */}
      <BaseSelect.Icon className={cn("ml-2 inline-flex shrink-0 text-fg-quaternary", CHEVRON[size])}>
        <ChevronDownIcon />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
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
  const { size } = useSelectContext();

  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner side="bottom" align="start" sideOffset={4} alignItemWithTrigger={false} className="z-50 outline-none">
        <BaseSelect.Popup
          className={cn(
            "w-[var(--anchor-width)]",
            // UUI popover: 8px corner + a translucent inset hairline (border-secondary_alt),
            // not a solid gray border. `rounded-md` = our 8px (= UUI `rounded-lg`).
            "rounded-md bg-bg p-1 shadow-lg ring-1 ring-border-alt ring-inset",
            "font-sans text-sm text-fg",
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
        "group relative flex w-full cursor-pointer items-center rounded-sm text-fg transition-colors outline-none select-none",
        "data-[highlighted]:bg-bg-subtle",
        // UUI select-item.tsx: keyboard-focused rows carry a 2px inset brand ring. Base UI keeps
        // DOM focus on the trigger, so this only fires if a row ever receives real focus-visible —
        // harmless if it never does (documented as a Base UI structural limitation).
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        // UUI gates the selected-row fill on the indicator: in checkmark mode the selected row
        // takes the same gray hover surface (the brand affordance is the checkmark itself); in
        // checkbox mode the row stays un-tinted (only the box fills).
        !isCheckbox && "data-[selected]:bg-bg-subtle",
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
        <BaseSelect.ItemText className="truncate font-medium whitespace-nowrap text-fg">{children}</BaseSelect.ItemText>
        {rSupporting ? <span className="truncate whitespace-nowrap text-fg-muted">{rSupporting}</span> : null}
      </span>

      {rTrailing ? <Slot node={rTrailing} size={size} className="ml-auto" /> : null}

      {!isCheckbox ? (
        <BaseSelect.ItemIndicator className={cn("inline-flex shrink-0 text-fg-brand", !rTrailing && "ml-auto", CONTROL_ICON[size])}>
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
  return <BaseSelect.GroupLabel className={cn("px-2 py-1.5 font-sans text-sm font-medium text-fg-muted", className)} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  Select (callable, data-first, FLAT-ONLY) — `<Select options=… />` renders   */
/*  the whole trigger + listbox from data. There are NO public compound parts   */
/*  (AGENTS §11 / docs/api-policy.md); every capability lands on a bounded prop. */
/* -------------------------------------------------------------------------- */

/** A pinned footer action row (create / see-all / manage / bulk / load-more) — shared with
 *  Combobox via {@link ListboxAction}. The component owns the look + keyboard focus. */
export type SelectAction = ListboxAction;

export interface SelectProps<Value = string, Multiple extends boolean | undefined = false> extends Omit<SelectRootProps<Value, Multiple>, "children"> {
  /** The rows to render — a flat list or nested `{ label, options }` groups. */
  options: OptionOrGroup<SelectOption>[];
  /** Text shown (in `--color-fg-subtle`) when nothing is selected. @default "Select…" */
  placeholder?: string;
  /** Multi-select trigger layout: a count string or wrapping pills. @default "count" */
  display?: SelectDisplay;
  /** Trailing muted text next to the count (count display only). */
  supportingText?: React.ReactNode;
  /** Stretch the control to `w-full` of its container. @default false */
  fullWidth?: boolean;
  /** Bounded action row(s) pinned under the options — the opinionated replacement for a
   *  free-form footer. Each is a brand-styled, keyboard-reachable button (create, "see all",
   *  manage, bulk, …). Rendered in order after the options. */
  actions?: SelectAction[];
  /** A muted, non-interactive status line pinned in the footer above the actions
   *  (e.g. `"Showing 10 of 240"` — pairs with a "Load more" action). */
  meta?: React.ReactNode;
  /** Copy shown in the popup when `options` yields no rows (an empty array, or groups
   *  whose `options` are all empty). Accepts a node, so an empty-state CTA (e.g. an
   *  "Invite by email" button) is valid — it renders beside, not inside, the listbox. */
  emptyMessage?: React.ReactNode;
  /** Layout/spacing only for the trigger (margin, width, placement), merged via `cn()`. */
  triggerClassName?: string;
}

function SelectFlat<Value = string, Multiple extends boolean | undefined = false>(props: SelectProps<Value, Multiple>) {
  const { options, placeholder, display, supportingText, fullWidth, actions, meta, emptyMessage, triggerClassName, ...rootProps } = props;
  const size = props.size ?? "md";

  // "Empty" means no ROWS — flatten first, so an array of groups whose `options` are all
  // empty still shows the empty copy instead of a silently blank popup.
  const isEmpty = React.useMemo(() => buildOptionMap(options).size === 0, [options]);

  return (
    <SelectRoot<Value, Multiple> options={options} {...rootProps}>
      <SelectTrigger placeholder={placeholder} display={display} supportingText={supportingText} fullWidth={fullWidth} className={triggerClassName} />
      <SelectContent
        empty={isEmpty && emptyMessage ? <div className="px-2.5 py-6 text-center text-sm text-fg-muted">{emptyMessage}</div> : null}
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
