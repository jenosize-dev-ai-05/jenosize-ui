import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNonNegativeInt } from "../../lib/dev-warn";
import { LabelsContext, useLabels, usePublishedLabels } from "../../lib/labels";
import { ScrollView } from "../../lib/scroll-area";
import { Slot as NodeSlot } from "../../lib/slot";
import { useDebouncedCallback } from "../../lib/use-debounced";
import { CONTROL_ICON, LISTBOX_PX_SM, SLOT_ICON } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { ListboxFooter } from "../field/listbox-footer";
import { MultiValueCount, type MultiDisplay } from "../field/multi-value";
import { buildOptionMap, isOptionGroup, mapOptions, type ListboxAction, type ListboxOption, type OptionList, type OptionOrGroup } from "../field/options";
import { FieldShell } from "../field/shell";
import { useTagRow } from "../field/tag-row";
import { useControlScrollFade } from "../field/use-control-scroll-fade";
import { CheckIcon, ChevronDownIcon, LoaderCircleIcon, PlusIcon, XIcon } from "../icons/core";
import { POPUP_MOTION } from "../overlay/motion";
import { tagCloseClass, tagContentClass, tagRootClass, tagSlotClass } from "../tag/shared";

import { COMBOBOX_LABELS, type ComboboxLabels } from "./labels";

import type { ComboboxRootProps as BaseComboboxRootProps } from "@base-ui/react/combobox";

export type ComboboxSize = "sm" | "md" | "lg";

/** Option display metadata for `Combobox` `options`. The shared `ListboxOption`
 *  shape (see `field/options.ts`) — identical to `Select`'s `SelectOption`:
 *  `value` + `label?` + `disabled?` + node slots `leading`/`trailing`/`supporting`. */
export type ComboboxOption<V extends string = string> = ListboxOption<V>;

/** How the field renders the selection when `multiple` — the shared list-family contract
 *  (`field/multi-value.tsx`), identical on `Select`. */
export type ComboboxDisplay = MultiDisplay;

/** Per-row selection marker. Defaults to `checkbox` for multi-select, `checkmark`
 *  for single — same contract as Select (Untitled UI `SelectItem`). */
export type ComboboxIndicator = "checkmark" | "checkbox";

/** Side of the row the `checkbox` marker sits on (Untitled UI `SelectItem`
 *  `selectionIndicatorAlign`). The `checkmark` indicator is always trailing. */
export type ComboboxIndicatorAlign = "left" | "right";

/* -------------------------------------------------------------------------- */
/* Context — Root shares size/multiple/clearable + the rich-option channel.   */
/* -------------------------------------------------------------------------- */

interface ComboboxContextValue {
  size: ComboboxSize;
  multiple: boolean;
  clearable: boolean;
  indicator: ComboboxIndicator;
  indicatorAlign: ComboboxIndicatorAlign;
  /** Id of the field label, so the input can point `aria-labelledby` at it. */
  labelId?: string;
  /** value → metadata (from Root `options`), for chip mirroring + item enrichment. */
  optionMap: Map<string, ComboboxOption>;
  /** Live input text, mirrored from Base UI so `Input` can draw the ghost-text overlay. */
  query: string;
  /** The `FieldShell` box — the popup's anchor. Base UI would otherwise anchor to the INPUT, which
   *  sits inside the shell's h-padding, so the panel aligned 12px in from the field's visible border
   *  and `--anchor-width` measured the input rather than the field. Same fix as `Select`. */
  anchorRef: React.RefObject<HTMLDivElement | null>;
}

const ComboboxContext = React.createContext<ComboboxContextValue>({
  size: "md",
  multiple: false,
  clearable: false,
  indicator: "checkmark",
  indicatorAlign: "left",
  optionMap: new Map(),
  query: "",
  anchorRef: { current: null },
});

const useComboboxContext = () => React.useContext(ComboboxContext);

/* -------------------------------------------------------------------------- */
/* Icons (fixed by design — no custom icon props)                             */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Root (internal) — the value/validity/field contract `<Combobox>` inherits.  */
/* -------------------------------------------------------------------------- */

export interface ComboboxRootProps<Value extends string = string, Multiple extends boolean | undefined = false> extends Omit<
  BaseComboboxRootProps<Value, Multiple>,
  "onInputValueChange" | "items" | "value" | "defaultValue"
> {
  /** The current selection. **Checked against `options`:** `Value` is inferred from the values you
   *  passed there, so a value that isn't one of them is a compile error instead of a silent
   *  no-selection. `NoInfer` is load-bearing — without it TypeScript would infer `Value` from this
   *  prop too and widen the union to include the typo. A widened `options` annotation leaves
   *  `Value = string`, i.e. unchanged behaviour. See `docs/type-safety-policy.md`. */
  value?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
  /** Uncontrolled initial selection — checked against `options` exactly like {@link value}. */
  defaultValue?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
  /** Density of the field + items. Shared via context. @default "md" */
  size?: ComboboxSize;
  /** The rows to render — a flat list or nested `{ label, options }` groups (same shape
   *  as `Select` `options`). `<Combobox options>` renders AND filters the rows from this,
   *  and it is the mirror source for the multi-select chips + the ghost-text
   *  autocomplete. NOT the Base UI filter collection. */
  options?: OptionList<ComboboxOption<Value>>;
  /** Per-row selection marker. @default `multiple ? "checkbox" : "checkmark"` */
  selectionIndicator?: ComboboxIndicator;
  /** Which side of the row the `checkbox` marker sits on (Untitled UI
   *  `selectionIndicatorAlign`). Ignored by `checkmark` (always trailing, as in
   *  UUI). @default "left" */
  selectionIndicatorAlign?: ComboboxIndicatorAlign;
  /** Visible label above the field (`Field.Label`, associated with the input via `aria-labelledby`). */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Suppress the visual `*` while keeping `required` semantics — for forms where every
   *  field is required and the asterisks become noise (UUI parity). @default false */
  hideRequiredIndicator?: boolean;
  /** Error state: red border + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field`, `aria-describedby`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Enables the `Clear` button when there is a value. Shared via context. @default false */
  clearable?: boolean;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
  fullWidth?: boolean;
  /** Fires as the user types. Maps to Base UI `onInputValueChange`; use it to drive an async fetch. */
  onInputChange?: BaseComboboxRootProps<Value, Multiple>["onInputValueChange"];
  /** Layout/spacing only on the field column (margin, width, flex/grid placement), merged via
   *  `cn()` — the same contract as every other Field control. Never restyles internals. */
  className?: string;
}

function ComboboxRoot<Value extends string = string, Multiple extends boolean | undefined = false>(props: ComboboxRootProps<Value, Multiple>) {
  const {
    size = "md",
    options,
    selectionIndicator,
    selectionIndicatorAlign = "left",
    label,
    tooltip,
    tooltipDescription,
    hint,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    clearable = false,
    fullWidth = true,
    onInputChange,
    disabled = false,
    multiple,
    itemToStringLabel: itemToStringLabelProp,
    // Pulled out so the multi-select "stay open while picking" mirror below owns them —
    // `{...rest}` is spread LAST, so leaving them in it would re-override our handler.
    open: openProp,
    onOpenChange,
    // Pulled OUT of `rest`: Base UI's `Combobox.Root` renders no DOM node, so a `className` left
    // in `rest` would be silently dropped. It belongs on the Field column like every other Field
    // control (AGENTS §4/§6).
    className,
    ...rest
  } = props;

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  const reactId = React.useId();
  const labelId = label != null ? `${reactId}-label` : undefined;

  const isMulti = multiple === true;
  const indicator: ComboboxIndicator = selectionIndicator ?? (isMulti ? "checkbox" : "checkmark");

  const optionMap = React.useMemo(() => buildOptionMap(options), [options]);

  // Teach Base UI how to render a selected VALUE as its display label — otherwise it
  // fills the input with the raw value (e.g. "jp" instead of "Japan") for the canonical
  // value≠label options, and the ghost-text mirror + reselect heuristic both break.
  // A caller-supplied `itemToStringLabel` (rare) still wins.
  const autoItemToStringLabel = React.useMemo(
    () =>
      optionMap.size > 0
        ? (value: Value): string => {
            const opt = optionMap.get(value);
            return opt && typeof opt.label === "string" ? opt.label : value;
          }
        : undefined,
    [optionMap]
  );
  const itemToStringLabel = itemToStringLabelProp ?? (autoItemToStringLabel as ComboboxRootProps<Value, Multiple>["itemToStringLabel"]);

  // Mirror the live input text so `Input` can draw the ghost-text autocomplete
  // overlay. Base UI fires this on both typing and selection-driven fills — but
  // NOT for `defaultInputValue`/`inputValue`, so seed the mirror from whichever is
  // supplied (else ghost text wouldn't compute until the first keystroke on a seeded
  // input), and keep following a CONTROLLED `inputValue` the parent changes on its own.
  const inputValueProp = typeof props.inputValue === "string" ? props.inputValue : undefined;
  const [query, setQuery] = React.useState(() => inputValueProp ?? (typeof props.defaultInputValue === "string" ? props.defaultInputValue : ""));
  React.useEffect(() => {
    if (inputValueProp !== undefined) setQuery(inputValueProp);
  }, [inputValueProp]);
  const handleInputValueChange: BaseComboboxRootProps<Value, Multiple>["onInputValueChange"] = (value, details) => {
    setQuery(value);
    onInputChange?.(value, details);
  };

  // Multi-select must stay open while picking — Base UI closes the popup on an item press
  // whenever the input was filtering (`AriaCombobox` `handleSelection`: `wasFiltering &&
  // !inputInsidePopup`), so typing turned a tag picker into one re-open per pick while the
  // untyped case stayed open. Mirror `open` and swallow exactly that close request: Base UI's
  // own close handler already ran (it is called BEFORE the `open` state commits), so the query
  // is cleared and the rows reset to the full list — the caret just keeps going. Every other
  // reason (outside press, Escape, focus out, the trigger) closes as usual, and a caller who
  // CONTROLS `open` owns the decision instead. (Because this makes `open` controlled only in
  // multi mode, flipping `multiple` on a MOUNTED instance would switch Base UI's `open` between
  // controlled/uncontrolled — remount instead, which the value type flip already demands.)
  const ownsOpen = isMulti && openProp === undefined;
  const [openSelf, setOpenSelf] = React.useState(props.defaultOpen ?? false);
  const handleOpenChange: BaseComboboxRootProps<Value, Multiple>["onOpenChange"] = (nextOpen, details) => {
    onOpenChange?.(nextOpen, details);
    if (details.isCanceled) return;
    if (!nextOpen && details.reason === "item-press") return;
    setOpenSelf(nextOpen);
  };

  // The shell box the popup anchors to (see `anchorRef` on the context).
  const anchorRef = React.useRef<HTMLDivElement | null>(null);

  const ctx = React.useMemo<ComboboxContextValue>(
    () => ({ size, multiple: isMulti, clearable, indicator, indicatorAlign: selectionIndicatorAlign, labelId, optionMap, query, anchorRef }),
    [size, isMulti, clearable, indicator, selectionIndicatorAlign, labelId, optionMap, query]
  );

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      labelId={labelId}
      required={props.required}
      hideRequiredIndicator={hideRequiredIndicator}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      <ComboboxContext.Provider value={ctx}>
        <BaseCombobox.Root
          disabled={disabled}
          multiple={multiple}
          itemToStringLabel={itemToStringLabel}
          onInputValueChange={handleInputValueChange}
          {...rest}
          open={ownsOpen ? openSelf : openProp}
          onOpenChange={ownsOpen ? handleOpenChange : onOpenChange}
        />
      </ComboboxContext.Provider>
    </FieldFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Input (internal) — field shell (Base UI InputGroup + Input + chips)        */
/* -------------------------------------------------------------------------- */

const INNER_INPUT = "min-w-0 flex-1 bg-transparent text-primary outline-none placeholder:text-quaternary disabled:cursor-not-allowed read-only:cursor-default";

// Multi-select chips reuse the shared Tag pill (removable mode), capped at md like
// TagInput's in-field pills. Behavior stays Base UI's Chip/ChipRemove.
const CHIP_SIZE: Record<ComboboxSize, "sm" | "md"> = { sm: "sm", md: "md", lg: "md" };

/** Display data for a selected chip (multiple mode). */
export interface ComboboxChip {
  /** Pill label. Defaults to the value's `options` label, else the raw value. */
  label: React.ReactNode;
  /** Leading node in the pill (defaults to the option's `leading`). Keep it small
   *  (e.g. `<Avatar size="xxs" />`) — it renders as-is, not re-sized for the chip. */
  leading?: React.ReactNode;
}

interface ComboboxInputProps {
  /** Placeholder shown (`--color-text-quaternary`) when the field is empty. @default "Search…" */
  placeholder?: string;
  /** Start slot: a **node** renders as an icon, a **string** as a muted text affix. Empty by
   *  default — Combobox owns no leading glyph, so a magnifier is `leading={<SearchIcon />}`. */
  leading?: React.ReactNode;
  /** End slot; sits OUTSIDE the component's own chevron/clear, which shift inward. */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge. @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Multiple mode: override the chip display for a value (else it's read from `options`). */
  renderChip?: (value: string) => ComboboxChip;
  /** Multiple mode: one chip per value, or a compact `"N selected"` count. @default "tags" */
  display?: ComboboxDisplay;
  /** Trailing muted text next to the count (count display only). */
  supportingText?: React.ReactNode;
  /** Row cap for `display="tags"` — unset = chips wrap and the field grows · `1` = one row,
   *  scrolling sideways · `n>1` = n rows, then vertical scroll. */
  maxRows?: number;
  /** How many values are selected. Internal: the chip COUNT is only visible inside
   *  `Combobox.Value`'s render prop, but the row cap needs it out here — a row with no chips has
   *  the (shorter) caret as its first child, so the measured row height must be recomputed the
   *  moment the first chip lands. `ComboboxFlat` already mirrors the selection for `creatable`. */
  selectedCount?: number;
  /** Trailing controls — the internal clear button and/or chevron trigger. */
  children?: React.ReactNode;
  /** Fade the overflowing edge of a long query as a scroll hint instead of a hard clip.
   *  Single-select field only — a multi field's overflow is governed by `maxRows`
   *  (`field/tag-row.tsx`), which owns the one mask slot on the chip row. @default false */
  scrollFade?: boolean;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

/** Inline-autocomplete completion: the first `options` label (with a string label)
 *  that starts with the current query. Returns the un-typed remainder so the
 *  overlay can render it in a muted colour after the typed part. */
function ghostRemainder(optionMap: Map<string, ComboboxOption>, query: string): string {
  if (query === "") return "";
  const q = query.toLowerCase();
  let completion = "";
  for (const opt of optionMap.values()) {
    if (typeof opt.label !== "string") continue;
    const label = opt.label.toLowerCase();
    // Exact match = a committed selection — never suggest a longer option's remainder
    // (e.g. selected "Java" must not ghost "Script" from "JavaScript").
    if (label === q) return "";
    if (completion === "" && label.startsWith(q) && opt.label.length > query.length) {
      completion = opt.label.slice(query.length);
    }
  }
  return completion;
}

function ComboboxInput({
  placeholder,
  leading,
  trailing,
  leadingAddon,
  trailingAddon,
  renderChip,
  display = "tags",
  supportingText,
  maxRows,
  selectedCount = 0,
  scrollFade = false,
  children,
  className,
}: ComboboxInputProps) {
  const { size, multiple, labelId, optionMap, query, anchorRef } = useComboboxContext();
  const t = useLabels("combobox", COMBOBOX_LABELS, undefined);
  const chips = multiple && display === "tags";
  // The single-select input (plain OR ghost — both keep an opaque, natively-scrolling
  // input) can fade its overflow; border is on the shell → safe to mask the input.
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade<HTMLInputElement>(scrollFade && !multiple);

  // Ghost-text (inline autocomplete) is single-select only, and only when we know the
  // candidate labels (`options`) — so children-only comboboxes keep a plain visible input.
  const ghost = !multiple && optionMap.size > 0;
  const remainder = ghost ? ghostRemainder(optionMap, query) : "";

  // Multi-select chip row — laid out by the shared `useTagRow` (`field/tag-row.tsx`), so `maxRows`
  // reads the same here as on TagInput and Select. `scrollbar: "none"`: the row sits inside the
  // focus-within shell, so the edge fade is the affordance (see `TriggerChips` in Select).
  const chipRow = useTagRow({ size, maxRows, count: selectedCount, hasPills: chips && selectedCount > 0, scrollbar: "none" });

  // Count display: the summary replaces the chips, and it also replaces the placeholder — the field
  // is still typeable, but "3 selected" next to a live "Search…" reads as two competing states.
  const showCount = multiple && !chips && selectedCount > 0;
  const inputPlaceholder = showCount ? undefined : (placeholder ?? t.placeholder);

  return (
    <FieldShell
      // The shell IS Base UI's `InputGroup` (it wires click-to-focus + the data-invalid/disabled
      // attributes the recipe reads), so it comes in through `render` — no `as` prop, AGENTS §4.
      render={<BaseCombobox.InputGroup />}
      boxRef={anchorRef}
      size={size}
      // `min-h` rather than a fixed `h`: the chip row wraps and grows unless `maxRows` caps it.
      fluid
      // No default magnifier. The owner killed `searchIcon` outright, not just its prop name: a
      // combobox is not inherently a SEARCH field (it is just as often a country/assignee picker),
      // and a glyph nobody asked for is chrome the caller then has to fight. A search-styled one is
      // one prop away — `leading={<SearchIcon />}` from the caller's icon set — and that spelling is
      // also the only one that composes with the ordering rule. The chevron is the ONLY own glyph.
      leading={leading}
      trailing={trailing}
      leadingAddon={leadingAddon}
      trailingAddon={trailingAddon}
      // Combobox's OWN chrome. Glyph-class, so the ordering rule keeps them inside a caller's
      // affix/add-on: the chevron/clear shift inward and the caller's node sits outside them.
      glyphTrailing={children}
      className={cn(
        // `group` is the hook the inner adornments' `group-data-*` styles read — it belongs to
        // Combobox, not to the shared shell.
        "group",
        size === "sm" && LISTBOX_PX_SM,
        // Once the chip row is capped and overflowing, top-align the shell's own children so the
        // affixes and trailing controls sit level with the FIRST row, not the block's middle.
        chipRow.capped && chipRow.scrollable && "items-start",
        className
      )}
    >
      {/* Multi + `display="count"`: no chips at all — a compact `"N selected"` summary rides the
          row before the caret, so the field keeps its bar height at any selection size and stays
          typeable. Removal is by unchecking popup rows (there is no per-value ✕, and Base UI's
          Backspace-removes-last is a `Chips` behaviour that does not apply here) — the same trade
          `Select`'s count display makes. */}
      {showCount ? (
        <span className="flex min-w-0 shrink-0 items-center">
          <MultiValueCount count={selectedCount} supportingText={supportingText} />
        </span>
      ) : null}

      {/* Multi + `display="tags"`: chips + the caret ride ONE row laid out by `useTagRow`, so
          `maxRows` decides between "wrap and grow the field" (unset — the UUI TagSelect default)
          and "hold a bar height and scroll" (`1`, or n rows above that). The mask sits on the row,
          never on the ring-bearing shell — and focusing the input scrolls the caret back in. */}
      {chips ? (
        <BaseCombobox.Chips ref={chipRow.ref} className={cn(chipRow.className, "min-w-0 flex-1")} style={chipRow.style}>
          <BaseCombobox.Value>
            {(selected: unknown) => {
              const values = Array.isArray(selected) ? (selected as unknown[]) : [];
              return values.map((value, index) => {
                const opt = optionMap.get(String(value));
                const chip: ComboboxChip = renderChip?.(String(value)) ?? {
                  label: opt?.label ?? String(value),
                  leading: opt?.leading,
                };
                return (
                  <BaseCombobox.Chip
                    key={`${String(value)}-${index}`}
                    className={cn(
                      tagRootClass(CHIP_SIZE[size], { withLeading: !!chip.leading, withClose: true }),
                      // Disabled = the shell's uniform opacity-50 fade (LOCKED); no per-chip color swap.
                      // One-line chip at its natural width (`shrink-0`) — the ROW absorbs the
                      // overflow (wrapping, or scrolling under `maxRows`), so a long label is
                      // reached by wrapping/scrolling instead of squeezing the chip, breaking its
                      // label, or spilling past the field's ring.
                      "shrink-0"
                    )}
                  >
                    <span className={tagContentClass(CHIP_SIZE[size])}>
                      {/* Same slot wrapper `Tag` uses, so a bare `<svg>` in the option's `leading`
                          is capped to the pill's icon step instead of inflating the chip. */}
                      {chip.leading ? <NodeSlot className={tagSlotClass(CHIP_SIZE[size])}>{chip.leading}</NodeSlot> : null}
                      {chip.label}
                    </span>
                    {/* `ChipRemove` stays a Base UI part — it owns the removal behavior, so the chip
                        borrows `Tag`'s close recipe + glyph instead of rendering a whole `<Tag>`
                        (which would have to host this button). One source for the look either way. */}
                    <BaseCombobox.ChipRemove
                      aria-label={t.removeValue({ label: typeof chip.label === "string" ? chip.label : String(value) })}
                      className={tagCloseClass(CHIP_SIZE[size])}
                    >
                      <XIcon />
                    </BaseCombobox.ChipRemove>
                  </BaseCombobox.Chip>
                );
              });
            }}
          </BaseCombobox.Value>
          <BaseCombobox.Input aria-labelledby={labelId} placeholder={placeholder ?? t.placeholder} className={cn(INNER_INPUT, "min-w-[4rem]")} />
        </BaseCombobox.Chips>
      ) : (
        // ONE structure for the ghost-text and plain inputs — the input's position and element type
        // are identical whether or not there is a ghost remainder.
        //
        // They used to be two sibling branches, and `ghost` is derived from `optionMap.size > 0`. So
        // the moment an async search returned no matches, the element AT THIS JSX POSITION changed
        // type from `<span>` to `<BaseCombobox.Input>`; React cannot reconcile across a type change,
        // so it unmounted the subtree and mounted a fresh one. The focused `<input>` DOM node was
        // destroyed: focus fell to `<body>`, the popup closed, and the keystroke that caused it was
        // lost. Every empty↔non-empty transition, i.e. every time a query stops matching and every
        // time it starts again — and `docs/components/combobox.md` prescribes exactly this async
        // shape, so the documented pattern was the broken one.
        //
        // Ghost-text (inline autocomplete): the real input stays OPAQUE — it is the source
        // of truth, so it always shows the live value (including a preselected value that
        // never fired an input event) and scrolls its own overflow natively. The overlay adds
        // ONLY the muted autocomplete remainder, pushed into place by an invisible copy of the
        // query (no scroll-sync or width measurement needed; it clips off-screen on overflow).
        //
        // The wrapper is layout-neutral for the plain case: it carries the same `min-w-0 flex-1`
        // the input already had from `INNER_INPUT`, so the input still fills the same box.
        <span className="relative flex min-w-0 flex-1 items-center">
          {/* UUI ComboBox renders the typed/selected value at font-medium (500); the
              placeholder stays 400 (UUI styles placeholder color only, not weight). */}
          <BaseCombobox.Input
            ref={fadeRef}
            style={fadeStyle}
            aria-labelledby={labelId}
            placeholder={inputPlaceholder}
            className={cn(INNER_INPUT, "font-medium placeholder:font-normal")}
          />
          {ghost && remainder ? (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center overflow-hidden font-medium">
              <span className="invisible whitespace-pre">{query}</span>
              <span className="whitespace-pre text-tertiary">{remainder}</span>
            </span>
          ) : null}
        </span>
      )}
    </FieldShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Trigger (internal) — fixed chevron toggle                                  */
/* -------------------------------------------------------------------------- */

// UUI trailing field icons: fg-quaternary (gray-400) resting → fg-quaternary_hover
// (gray-500) on interactive hover/focus. Disabled = the shell's uniform opacity-50
// fade only (LOCKED) — no color swap.
const TRAILING_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-quaternary outline-none " +
  "transition-colors hover:text-fg-quaternary_hover focus-visible:text-fg-quaternary_hover " +
  "data-[disabled]:cursor-not-allowed";

interface ComboboxTriggerProps {
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

function ComboboxTrigger({ className }: ComboboxTriggerProps) {
  const t = useLabels("combobox", COMBOBOX_LABELS, undefined);
  const { size } = useComboboxContext();
  // The icon size lives HERE, not on the shell: `CONTROL_ICON` is a descendant rule, so on the
  // outer InputGroup it would also resize the chips' own glyphs (see SHELL_SIZE's note).
  return (
    <BaseCombobox.Trigger aria-label={t.showOptions} className={cn(TRAILING_BTN, CONTROL_ICON[size], className)}>
      <BaseCombobox.Icon className="inline-flex transition-transform duration-200 group-data-[popup-open]:rotate-180">
        <ChevronDownIcon />
      </BaseCombobox.Icon>
    </BaseCombobox.Trigger>
  );
}

/* -------------------------------------------------------------------------- */
/* Clear (internal) — clear button (only when clearable + has value)          */
/* -------------------------------------------------------------------------- */

interface ComboboxClearProps {
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

function ComboboxClear({ className }: ComboboxClearProps) {
  const t = useLabels("combobox", COMBOBOX_LABELS, undefined);
  const { clearable, size } = useComboboxContext();
  if (!clearable) {
    return null;
  }
  // Icon size on the button that owns the icon — not on the shell (see SHELL_SIZE's note).
  return (
    <BaseCombobox.Clear aria-label={t.clear} className={cn(TRAILING_BTN, CONTROL_ICON[size], className)}>
      <XIcon />
    </BaseCombobox.Clear>
  );
}

/* -------------------------------------------------------------------------- */
/* Content (internal) — Portal → Positioner → Popup → List (+ pinned footer)  */
/* -------------------------------------------------------------------------- */

// The cap + scroll live on the inner List (below), so the Popup keeps its ring/shadow/motion
// un-masked — a mask on the Popup would fade the ring and ride the open/close translate.
// UUI popover: 8px corner + a translucent inset hairline (border-secondary_alt), not a solid border.
const POPUP = cn("w-full rounded-lg bg-primary p-1 text-primary shadow-lg ring-1 ring-secondary_alt outline-none ring-inset", POPUP_MOTION);
// UUI popover height caps step with the field size (`max-h-56/64/80` = 14/16/20rem),
// still bounded by the real viewport space via --available-height.
const LIST_MAX_H: Record<ComboboxSize, string> = {
  sm: "max-h-[min(var(--available-height),14rem)]",
  md: "max-h-[min(var(--available-height),16rem)]",
  lg: "max-h-[min(var(--available-height),20rem)]",
};

interface ComboboxContentProps {
  /** `Item`s (optionally in `Group`s), plus `Empty` / `Loading` — the children of the
   *  `role="listbox"` list. */
  children?: React.ReactNode;
  /** The pinned `meta` + `actions` footer. Rendered as a SIBLING of the list, outside
   *  `role="listbox"` — a `<button>` is not a legal listbox child (`aria-required-children`).
   *  It stays keyboard-reachable: the popup is non-modal, so Tab lands on it. */
  footer?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

function ComboboxContent({ children, footer, className }: ComboboxContentProps) {
  const { size, anchorRef } = useComboboxContext();
  return (
    <BaseCombobox.Portal>
      {/* The trigger is the FLOOR, not the width — same rule as Select's popup: a long option
          grows the panel to its content, capped at the collision boundary. */}
      <BaseCombobox.Positioner
        // Anchor to the SHELL box, not the input nested inside its padding — see `anchorRef`.
        anchor={anchorRef}
        side="bottom"
        align="start"
        sideOffset={4}
        className="z-50 w-fit max-w-[var(--available-width)] min-w-[var(--anchor-width)] outline-none"
      >
        <BaseCombobox.Popup className={cn(POPUP, className)}>
          {/* The cap + the scroll move OUT of `List` and onto the viewport, so the row list stays a
              clean `role="listbox"` and the house overlay bar comes with it. `composite` because
              that listbox owns its own keyboard model — the viewport must not be a second tab stop
              and must not read as a disallowed listbox child. Base UI still scrolls the active row
              into view: it walks to the nearest scrollport, which is now the viewport. */}
          <ScrollView composite viewportClassName={LIST_MAX_H[size]}>
            <BaseCombobox.List className="outline-none">{children}</BaseCombobox.List>
          </ScrollView>
          {footer}
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/* Item (internal) — Base UI Item + label + selection marker (+ leading slot) */
/* -------------------------------------------------------------------------- */

// `group` lets the checkbox marker's `group-data-[selected]` fill react to the Item's
// selected state (Base UI stamps `data-selected` on the Item).
// Uniform `rounded-md` (6px) on the base = Select's item corner (UUI's item `rounded-lg`
// = Tailwind 6px), NOT the per-size 8px that had drifted from Select.
const ITEM_BASE =
  "group relative flex w-full cursor-pointer select-none items-center rounded-md font-medium text-primary outline-none " +
  "transition-colors scroll-my-1 " +
  "data-[highlighted]:bg-secondary " +
  "data-[disabled]:opacity-50 data-[disabled]:pointer-events-none";

// Height/padding/gap/text per size — 1:1 with Select's ITEM_SIZE (min-height so short
// rows never collapse; icon sizing lives on the leading/indicator wrappers via CONTROL_ICON).
const ITEM_SIZE: Record<ComboboxSize, string> = {
  sm: "min-h-9 gap-1.5 px-2 py-1.5 text-sm",
  md: "min-h-9 gap-2 px-2.5 py-2 text-sm",
  lg: "min-h-10 gap-2 px-3 py-2 text-md",
};

// Untitled UI select-item text container gap (label ↔ supporting text).
const ITEM_TEXT_GAP: Record<ComboboxSize, string> = { sm: "gap-x-1.5", md: "gap-x-2", lg: "gap-x-2" };

// Leading/trailing SLOT icon sizing. `[&>svg]` (DIRECT child only) sizes a bare
// icon node to the control, but leaves a composed `<Avatar>` / `<Badge>` alone.
/** Places a caller-supplied leading/trailing node (`shrink-0`, muted currentColor for bare icons).
 *  The caller owns the node's size AND its semantics — no blanket `aria-hidden`. Mirrors Select's
 *  `Slot`; policy in `docs/slot-policy.md`. */
function Slot({ node, size, className }: { node: React.ReactNode; size: ComboboxSize; className?: string }) {
  return <NodeSlot className={cn("items-center text-tertiary", SLOT_ICON[size], className)}>{node}</NodeSlot>;
}

const CB_BOX: Record<ComboboxSize, string> = { sm: "size-4 rounded-sm", md: "size-4 rounded-sm", lg: "size-5 rounded-md" };
const CB_ICON: Record<ComboboxSize, string> = { sm: "size-3", md: "size-3", lg: "size-3.5" };

/** Left selection checkbox for multi-select rows (`selectionIndicator="checkbox"`).
 *  Presentational only — the real selection lives on the Base UI Item
 *  (`group-data-[selected]`). Mirrors Select's marker for a 1:1 look. */
function ComboboxItemCheckbox({ size, className }: { size: ComboboxSize; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center bg-primary ring-1 ring-primary transition-colors duration-100 ease-linear ring-inset",
        CB_BOX[size],
        "group-data-[selected]:bg-brand-solid group-data-[selected]:ring-brand-solid",
        className
      )}
    >
      <CheckIcon className={cn("text-fg-white opacity-0 transition-opacity group-data-[selected]:opacity-100", CB_ICON[size])} />
    </span>
  );
}

interface ComboboxItemProps {
  /** The value submitted when this item is chosen. Required. */
  value: string;
  /** Leading node at the row's start — `<Avatar>`, `<Badge>`, icon, or a status dot. */
  leading?: React.ReactNode;
  /** Secondary muted text (or node) after the label (renders inline). */
  supporting?: React.ReactNode;
  /** Trailing node at the row's end, before the selection marker — a `<Badge>`, ⌘K, count, … */
  trailing?: React.ReactNode;
  /** Makes the item unselectable and dimmed. @default false */
  disabled?: boolean;
  /** Internal: drop the selection marker for a row that can never READ as selected — the
   *  `creatable` row, which withdraws the instant its value is chosen (so a checkbox or
   *  checkmark there would be dead ornament). @default false */
  hideIndicator?: boolean;
  /** The visible item label. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

function ComboboxItem({ value, leading, supporting, trailing, disabled = false, hideIndicator = false, children, className }: ComboboxItemProps) {
  const { size, indicator, indicatorAlign, optionMap } = useComboboxContext();

  // Explicit props win; anything omitted falls back to the value's `options` metadata.
  const opt = optionMap.get(value);
  const rLeading = leading ?? opt?.leading;
  const rSupporting = supporting ?? opt?.supporting;
  const rTrailing = trailing ?? opt?.trailing;
  const isCheckbox = indicator === "checkbox" && !hideIndicator;
  // UUI: only the checkbox marker honours the align; the checkmark is always trailing.
  const checkboxLeft = isCheckbox && indicatorAlign === "left";
  const checkboxRight = isCheckbox && indicatorAlign === "right";

  return (
    <BaseCombobox.Item
      value={value}
      disabled={disabled}
      className={cn(
        ITEM_BASE,
        // Selected-row tint only in checkmark mode (UUI gates the fill on the indicator);
        // checkbox mode leaves the row un-tinted, the box carries the selected state.
        !isCheckbox && "data-[selected]:bg-secondary",
        ITEM_SIZE[size],
        className
      )}
    >
      {checkboxLeft ? <ComboboxItemCheckbox size={size} /> : null}

      {rLeading ? <Slot node={rLeading} size={size} /> : null}

      <span className={cn("flex min-w-0 flex-1 flex-wrap items-baseline", ITEM_TEXT_GAP[size])}>
        <span className="truncate whitespace-nowrap">{children ?? opt?.label}</span>
        {rSupporting ? <span className="truncate font-normal whitespace-nowrap text-tertiary">{rSupporting}</span> : null}
      </span>

      {rTrailing ? <Slot node={rTrailing} size={size} className="ml-auto" /> : null}

      {checkboxRight ? <ComboboxItemCheckbox size={size} className={!rTrailing ? "ml-auto" : undefined} /> : null}

      {!isCheckbox && !hideIndicator ? (
        <BaseCombobox.ItemIndicator className={cn("inline-flex shrink-0 text-brand-secondary", !rTrailing && "ml-auto", CONTROL_ICON[size])}>
          <CheckIcon />
        </BaseCombobox.ItemIndicator>
      ) : null}
    </BaseCombobox.Item>
  );
}

/* -------------------------------------------------------------------------- */
/* Group / GroupLabel (internal)                                              */
/* -------------------------------------------------------------------------- */

interface ComboboxGroupProps {
  /** Items belonging to this group. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

function ComboboxGroup({ children, className }: ComboboxGroupProps) {
  return <BaseCombobox.Group className={cn("py-1", className)}>{children}</BaseCombobox.Group>;
}

interface ComboboxGroupLabelProps {
  /** Group label text. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

function ComboboxGroupLabel({ children, className }: ComboboxGroupLabelProps) {
  return <BaseCombobox.GroupLabel className={cn("px-2 py-1.5 text-sm font-medium text-tertiary", className)}>{children}</BaseCombobox.GroupLabel>;
}

/* -------------------------------------------------------------------------- */
/* Empty (internal) — no-results row (shown when the filtered list is empty)  */
/* -------------------------------------------------------------------------- */

interface ComboboxEmptyProps {
  /** No-results copy. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

function ComboboxEmpty({ children, className }: ComboboxEmptyProps) {
  return <BaseCombobox.Empty className={cn("px-3 py-6 text-center text-sm text-tertiary", className)}>{children}</BaseCombobox.Empty>;
}

/* -------------------------------------------------------------------------- */
/* Loading (internal) — async-pending row (announced via the live region)     */
/* -------------------------------------------------------------------------- */

interface ComboboxLoadingProps {
  /** Async-pending copy. @default "Loading…" */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

function ComboboxLoading({ children, className }: ComboboxLoadingProps) {
  const t = useLabels("combobox", COMBOBOX_LABELS, undefined);
  return (
    <BaseCombobox.Status className={cn("flex items-center justify-center gap-2 px-3 py-6 text-sm text-tertiary [&_svg]:size-4", className)}>
      <LoaderCircleIcon className="animate-spin" />
      <span>{children ?? t.loading}</span>
    </BaseCombobox.Status>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox (callable, data-first, FLAT-ONLY) — `<Combobox options=… />` renders */
/* AND filters the whole field + popup from data. There are NO public compound   */
/* parts (AGENTS §11 / docs/api-policy.md); the flat form owns query state + a    */
/* built-in `contains` filter, and every capability lands on a bounded prop.      */
/* -------------------------------------------------------------------------- */

/** Text used for the built-in filter (label falls back to value). */
function optionLabelText(option: ComboboxOption): string {
  return typeof option.label === "string" ? option.label : option.value;
}

/** Narrow an unknown selection value to a single string (or null for arrays/absent). */
function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

/** Narrow a selection (single value OR the `multiple` array) to a flat list of strings. */
function asStringList(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter((entry): entry is string => typeof entry === "string");
  return typeof v === "string" ? [v] : [];
}

/** Default row filter: case-insensitive substring match on the label. */
function defaultContains(option: ComboboxOption, query: string): boolean {
  return optionLabelText(option).toLowerCase().includes(query.trim().toLowerCase());
}

function flattenOptions(options: OptionList<ComboboxOption>): ComboboxOption[] {
  const flat: ComboboxOption[] = [];
  for (const entry of options) {
    if (isOptionGroup(entry)) flat.push(...entry.options);
    else flat.push(entry);
  }
  return flat;
}

/** Filters flat/grouped options by the query, dropping emptied groups. */
function filterOptions(
  options: OptionList<ComboboxOption>,
  query: string,
  predicate: (option: ComboboxOption, query: string) => boolean
): OptionOrGroup<ComboboxOption>[] {
  const out: OptionOrGroup<ComboboxOption>[] = [];
  for (const entry of options) {
    if (isOptionGroup(entry)) {
      const opts = entry.options.filter((o) => predicate(o, query));
      if (opts.length > 0) out.push({ label: entry.label, options: opts });
    } else if (predicate(entry, query)) {
      out.push(entry);
    }
  }
  return out;
}

/** The value space of a `<Combobox>`: the union drawn from `options`, or **any** string once
 *  `creatable` is on — because coining a value that is deliberately not in `options` is exactly what
 *  that mode is for. Encoding it here is the difference between a type that tells the truth and one
 *  that forces the honest caller to widen their own `options` to shut it up. */
type CoinedValue<Value extends string, Creatable extends boolean | undefined> = Creatable extends true ? string : NoInfer<Value>;

export interface ComboboxProps<
  Value extends string = string,
  Multiple extends boolean | undefined = false,
  Creatable extends boolean | undefined = undefined,
> extends Omit<ComboboxRootProps<Value, Multiple>, "children" | "filter" | "value" | "defaultValue" | "creatable"> {
  /** See {@link ComboboxRootProps.value}. **`creatable` widens this back to `string`** — coining a
   *  value that is deliberately NOT in `options` is the whole point of that mode, so constraining
   *  the value there would make the honest usage a type error. Without `creatable` the value is
   *  checked against `options`. */
  value?: (Multiple extends true ? CoinedValue<Value, Creatable>[] : CoinedValue<Value, Creatable>) | null;
  /** Uncontrolled initial selection — same rule as {@link value}. */
  defaultValue?: (Multiple extends true ? CoinedValue<Value, Creatable>[] : CoinedValue<Value, Creatable>) | null;
  /** The rows to render — flat options or nested `{ label, options }` groups. */
  options: OptionList<ComboboxOption<Value>>;
  /** Row filter predicate. Default = case-insensitive substring on the label.
   *  Pass `null` to disable built-in filtering (parent pre-filters `options` and
   *  drives it via `onInputChange` — the async / server-search pattern). */
  filter?: ((option: ComboboxOption, query: string) => boolean) | null;
  /**
   * Milliseconds to hold a keystroke before {@link onInputChange} fires — the debounce a server
   * search needs, so `filter={null}` does not mean one request per character.
   *
   * **Only the callback lags.** The input, the ghost text and the built-in filter all stay on the
   * keystroke; what waits is the emission, which is the only thing a delay can apply to here (unlike
   * `useTable`, Combobox owns its input value, so there is no controlled value to freeze).
   *
   * Same name and meaning as `useTable({ searchDebounce })` — one spelling for one concept across
   * the library. Open `number` by design (a duration has no closed set); `warnNonNegativeInt`
   * reports a bad one instead of a clamp absorbing it, and `0` is a real answer.
   *
   * @default 0
   */
  searchDebounce?: number;
  /** Show the loading row instead of results (async pending). @default false */
  loading?: boolean;
  /** Copy for the loading row. @default "Loading…" */
  loadingMessage?: React.ReactNode;
  /** Copy for the no-results row. @default "No results found." */
  emptyMessage?: React.ReactNode;
  /** Placeholder shown (`--color-text-quaternary`) when the field is empty. @default "Search…" */
  placeholder?: string;
  /** Start slot: a **node** renders as an icon, a **string** as a muted text affix. Empty by
   *  default — Combobox owns no leading glyph, so a magnifier is `leading={<SearchIcon />}`. */
  leading?: React.ReactNode;
  /** End slot; sits OUTSIDE the chevron/clear, which shift inward. */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`, or
   *  an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge. @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Fade the overflowing edge of a long query instead of a hard clip (single-select). @default false */
  scrollFade?: boolean;
  /** `multiple` mode: override a selected value's pill display (else it's read from `options`). */
  renderChip?: (value: string) => ComboboxChip;
  /** Multi-select field layout — the same contract as `Select`: `"tags"` renders one removable
   *  chip per selected value, `"count"` a compact `"N selected"` summary (removal then happens by
   *  unchecking popup rows, and the field keeps its bar height at any selection size).
   *  @default "tags" */
  display?: ComboboxDisplay;
  /** Trailing muted text next to the count (count display only). */
  supportingText?: React.ReactNode;
  /** Row cap for `display="tags"` — the same contract as `TagInput` and `Select`: unset = chips
   *  wrap and the field grows · `1` = one row, scrolling sideways at a fixed bar height ·
   *  `n>1` = wrap into n rows, the excess scrolling vertically. Both scroll modes use an edge fade
   *  rather than a visible scrollbar. */
  maxRows?: number;
  /** Bounded action row(s) pinned under the results — the opinionated replacement for a
   *  free-form footer (create / see-all / manage / bulk / load-more). Rendered in order. */
  actions?: ListboxAction[];
  /** A muted, non-interactive status line pinned in the footer above the actions
   *  (e.g. `"Showing 10 of 240"` — pairs with a "Load more" action). */
  meta?: React.ReactNode;
  /** Let the user COIN a value that isn't in `options` — the "suggest, then create"
   *  field (a Gmail recipient, a new label). A `Create “query”` row is appended after
   *  the matches whenever the trimmed query is non-empty and is not already an option
   *  or a selected value; choosing it selects the query itself as the value and fires
   *  {@link onCreate}. Also turns on `autoHighlight`, so the first match is highlighted
   *  while typing and `Enter` on a query that matches nothing creates it.
   *
   *  For a field with NO suggestions at all (keywords, hand-typed recipients — no list
   *  to filter) use `TagInput`, which is a plain textbox: separators, paste-splitting
   *  and `max`/`allowDuplicates` live there, and it never announces a popup. @default false */
  creatable?: Creatable;
  /** Fires with the freshly coined value the moment a `creatable` row is chosen (before
   *  `onValueChange`). Persist it and push it into `options` so it renders with its real
   *  metadata; without that it still works, displaying the raw value. */
  onCreate?: (value: string) => void;
  /** Copy for the `creatable` row. @default `Create “{query}”` */
  createLabel?: (query: string) => React.ReactNode;
  /** Gate the `creatable` row: return `false` and no row is offered for that query (so
   *  `Enter` cannot coin it either) — e.g. `(q) => /^\S+@\S+\.\S+$/.test(q)` for a
   *  recipient field. @default always creatable */
  validateCreate?: (query: string) => boolean;
  /** Override the component's own copy — the trigger, the clear button, a chip's remove name, the
   *  `creatable` row, and what `placeholder` / `emptyMessage` / the loading line default to. Merges
   *  under `<JenosizeUIProvider labels={{ combobox }}>`; see `docs/i18n-policy.md`. */
  labels?: ComboboxLabels;
}

function ComboboxFlat<Value extends string = string, Multiple extends boolean | undefined = false, Creatable extends boolean | undefined = undefined>(
  props: ComboboxProps<Value, Multiple, Creatable>
) {
  const {
    options,
    filter,
    loading = false,
    loadingMessage,
    emptyMessage,
    placeholder,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    scrollFade,
    renderChip,
    display,
    supportingText,
    maxRows,
    actions,
    meta,
    creatable = false,
    onCreate,
    createLabel,
    validateCreate,
    multiple,
    autoHighlight,
    onInputChange,
    searchDebounce = 0,
    onValueChange,
    labels,
    ...rootProps
  } = props;

  const t = useLabels("combobox", COMBOBOX_LABELS, labels);
  // The trigger, clear, loading and create rows are separate internal components inside a popup
  // PORTAL, so this instance's `labels` reaches them through the table, not a prop.
  const publishedLabels = usePublishedLabels("combobox", labels);
  const size = props.size ?? "md";
  const [query, setQuery] = React.useState("");

  // Track the single-select value so "re-open shows the full list" keys off an ACTUAL
  // committed selection — not a query that merely happens to equal some option label
  // (which would wrongly reveal the whole list while the user is still typing a full name).
  const [selectedSingle, setSelectedSingle] = React.useState<string | null>(() => asString(props.value ?? props.defaultValue));
  React.useEffect(() => {
    if (multiple !== true && props.value !== undefined) setSelectedSingle(asString(props.value));
  }, [props.value, multiple]);

  // Mirror of every selected value (both modes) — `creatable` needs it to hide the create
  // row for a value that is ALREADY picked (re-choosing it would toggle it back off).
  const [selectedValues, setSelectedValues] = React.useState<string[]>(() => asStringList(props.value ?? props.defaultValue));
  React.useEffect(() => {
    if (props.value !== undefined) setSelectedValues(asStringList(props.value));
  }, [props.value]);

  // The emission is the debounced half; `setQuery` is not. The query drives the built-in filter and
  // the ghost text, so lagging it would visibly stall the popup — and under `filter={null}` the rows
  // are the caller's anyway, arriving whenever their request resolves.
  React.useEffect(() => {
    // Non-negative, not positive: `0` is the default and means "emit every keystroke".
    warnNonNegativeInt("Combobox", "searchDebounce", searchDebounce);
  }, [searchDebounce]);
  const emitInputChange = useDebouncedCallback(onInputChange, searchDebounce);
  const handleInputChange: ComboboxRootProps<Value, Multiple>["onInputChange"] = (value, details) => {
    setQuery(value); // display + built-in filter stay on the keystroke
    // Emptying the field is exempt, the same way `useTable`'s `appliedQuery` exempts an empty query:
    // a lagging `""` leaves the old results sitting under a field the user has already cleared, and
    // there is no request to save — "nothing typed" needs no round-trip to answer.
    if (value === "") emitInputChange.flush(value, details);
    else emitInputChange.call(value, details);
  };
  const handleValueChange = ((v: unknown, details: unknown) => {
    const next = asStringList(v);
    // A value that is neither an option nor already selected can only have come from the
    // `creatable` row (whose value IS the query) — so this covers click AND keyboard alike.
    if (creatable && onCreate) {
      const known = new Set(flattenOptions(options).map((o) => o.value));
      for (const value of next) {
        if (!known.has(value) && !selectedValues.includes(value)) onCreate(value);
      }
    }
    if (multiple !== true) setSelectedSingle(asString(v));
    setSelectedValues(next);
    (onValueChange as ((v: unknown, details: unknown) => void) | undefined)?.(v, details);
  }) as ComboboxRootProps<Value, Multiple>["onValueChange"];

  const predicate = typeof filter === "function" ? filter : defaultContains;
  // Full list when nothing is typed, or when the field is showing the CURRENTLY SELECTED
  // value's label (a committed selection, not a live search). `filter={null}` opts out.
  const trimmed = query.trim().toLowerCase();
  const selectedLabel =
    selectedSingle != null ? optionLabelText(flattenOptions(options).find((o) => o.value === selectedSingle) ?? { value: selectedSingle }).toLowerCase() : "";
  const isReselect = multiple !== true && selectedLabel !== "" && trimmed === selectedLabel;
  const showAll = trimmed === "" || isReselect;
  const rows = filter === null || showAll ? options : filterOptions(options, query, predicate);

  // `creatable`: offer the raw query as a NEW value — but never when it already exists as an
  // option (by value or label) or is already selected, since choosing it again would just
  // deselect it. The row's `value` IS the query, so Base UI owns the state update (works
  // controlled AND uncontrolled) and the created value needs no sentinel translation.
  const createQuery = query.trim();
  const knownAlready =
    createQuery === "" ||
    flattenOptions(options).some((o) => o.value.toLowerCase() === trimmed || optionLabelText(o).toLowerCase() === trimmed) ||
    selectedValues.some((v) => v.toLowerCase() === trimmed);
  const showCreate = creatable && !loading && !knownAlready && (validateCreate?.(createQuery) ?? true);

  // The no-results row would otherwise sit above a live "Create …" row and contradict it.
  const isEmpty = !loading && !showCreate && flattenOptions(rows).length === 0;

  return (
    <LabelsContext.Provider value={publishedLabels}>
      <ComboboxRoot<Value, Multiple>
        options={options}
        multiple={multiple}
        filter={null}
        // Highlight the first match while typing so `Enter` picks it — and so `Enter` on a
        // query that matches nothing lands on the (then only) create row and coins it.
        autoHighlight={autoHighlight ?? (creatable ? true : undefined)}
        onValueChange={handleValueChange}
        onInputChange={handleInputChange}
        // `rootProps` still carries the caller's `value`/`defaultValue`, typed here as
        // `CoinedValue<Value, Creatable>` — i.e. plain `string` in the `creatable` case, which the
        // root's `NoInfer<Value>` cannot express. The widening is real and intended (a coined value is
        // outside the options union by definition), so it is asserted ONCE, here at the internal
        // boundary, rather than leaking `string` back into the public prop.
        {...(rootProps as ComboboxRootProps<Value, Multiple>)}
      >
        <ComboboxInput
          placeholder={placeholder}
          leading={leading}
          trailing={trailing}
          leadingAddon={leadingAddon}
          trailingAddon={trailingAddon}
          scrollFade={scrollFade}
          renderChip={renderChip}
          display={display}
          supportingText={supportingText}
          maxRows={maxRows}
          // The chip COUNT is only visible inside `Combobox.Value`'s render prop, but the row cap and
          // the count summary both need it out here — reuse the mirror `creatable` already keeps.
          selectedCount={selectedValues.length}
        >
          <ComboboxClear />
          <ComboboxTrigger />
        </ComboboxInput>
        <ComboboxContent footer={<ListboxFooter meta={meta} actions={actions} size={size} />}>
          {loading ? <ComboboxLoading>{loadingMessage}</ComboboxLoading> : null}
          {isEmpty ? <ComboboxEmpty>{emptyMessage ?? t.emptyMessage}</ComboboxEmpty> : null}
          {loading
            ? null
            : mapOptions(rows, {
                item: (opt) => (
                  <ComboboxItem key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label ?? opt.value}
                  </ComboboxItem>
                ),
                group: (label, groupChildren) => (
                  <ComboboxGroup key={label}>
                    <ComboboxGroupLabel>{label}</ComboboxGroupLabel>
                    {groupChildren}
                  </ComboboxGroup>
                ),
              })}
          {/* Last row, after the matches: picking an existing option must always win over
              coining a new one. Its `value` is the raw query, so Base UI selects exactly
              what the user typed. */}
          {showCreate ? (
            <ComboboxItem value={createQuery} leading={<PlusIcon />} hideIndicator>
              {createLabel ? createLabel(createQuery) : t.create({ query: createQuery })}
            </ComboboxItem>
          ) : null}
        </ComboboxContent>
      </ComboboxRoot>
    </LabelsContext.Provider>
  );
}

// Internal parts keep a readable devtools name; none are public (flat-only).
ComboboxFlat.displayName = "Combobox";
ComboboxRoot.displayName = "ComboboxRoot";
ComboboxInput.displayName = "ComboboxInput";
ComboboxTrigger.displayName = "ComboboxTrigger";
ComboboxClear.displayName = "ComboboxClear";
ComboboxContent.displayName = "ComboboxContent";
ComboboxItem.displayName = "ComboboxItem";
ComboboxGroup.displayName = "ComboboxGroup";
ComboboxGroupLabel.displayName = "ComboboxGroupLabel";
ComboboxEmpty.displayName = "ComboboxEmpty";
ComboboxLoading.displayName = "ComboboxLoading";

/** Data-first, flat-only Combobox: `<Combobox options=… />` renders + filters the
 *  field and popup from data — the entire public API (no compound parts). Async
 *  search via `filter={null}` + `onInputChange`; empty/loading via
 *  `emptyMessage`/`loading`; a pinned action row via `actions`. See
 *  docs/api-policy.md. */
export const Combobox = ComboboxFlat;
