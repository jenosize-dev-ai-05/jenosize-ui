import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useScrollFade } from "../../lib/scroll-fade";
import { Avatar } from "../avatar/Avatar";
import { CONTROL_ICON, LISTBOX_PX_SM, SHELL_SIZE } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { buildOptionMap, isOptionGroup, mapOptions, type ListboxOption, type OptionOrGroup } from "../field/options";
import { useControlScrollFade } from "../field/use-control-scroll-fade";
import { CheckIcon, ChevronDownIcon, XIcon } from "../icons";
import { POPUP_MOTION } from "../overlay/motion";
import { TagAvatar } from "../tag/pieces";
import { tagCloseClass, tagContentClass, tagRootClass } from "../tag/shared";

import type { ComboboxRootProps as BaseComboboxRootProps } from "@base-ui/react/combobox";

export type ComboboxSize = "sm" | "md" | "lg";

/** Rich-option metadata for `Combobox` `options`. The shared `ListboxOption`
 *  shape (see `field/options.ts`) — identical to `Select`'s `SelectOption`. */
export type ComboboxOption = ListboxOption;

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
}

const ComboboxContext = React.createContext<ComboboxContextValue>({
  size: "md",
  multiple: false,
  clearable: false,
  indicator: "checkmark",
  indicatorAlign: "left",
  optionMap: new Map(),
  query: "",
});

const useComboboxContext = () => React.useContext(ComboboxContext);

/* -------------------------------------------------------------------------- */
/* Icons (fixed by design — no custom icon props)                             */
/* -------------------------------------------------------------------------- */

/** Brand check glyph for the checkbox marker (matches Checkbox.tsx / Select.tsx). */
function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M11.6666 3.5 5.24992 9.91667 2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-90" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Root                                                              */
/* -------------------------------------------------------------------------- */

export interface ComboboxRootProps<Value = string, Multiple extends boolean | undefined = false> extends Omit<
  BaseComboboxRootProps<Value, Multiple>,
  "onInputValueChange" | "items"
> {
  /** Density of the field + items. Shared via context. @default "md" */
  size?: ComboboxSize;
  /** Rich-option metadata (flat or grouped; same shape as `Select` `options`):
   *  enriches the dropdown rows + the multi-select chips by value, and feeds the
   *  ghost-text autocomplete. The callable `<Combobox options>` form also renders
   *  + filters the rows from this; in compound mode it is metadata only (rows are
   *  the `Combobox.Item` children). NOT the Base UI filter collection. */
  options?: OptionOrGroup<ComboboxOption>[];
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
  /** Error state: red border + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field`, `aria-describedby`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Enables the `Clear` button when there is a value. Shared via context. @default false */
  clearable?: boolean;
  /** Stretch the control to `w-full` of its container. @default false */
  fullWidth?: boolean;
  /** Fires as the user types. Maps to Base UI `onInputValueChange`; use it to drive an async fetch. */
  onInputChange?: BaseComboboxRootProps<Value, Multiple>["onInputValueChange"];
}

export function ComboboxRoot<Value = string, Multiple extends boolean | undefined = false>(props: ComboboxRootProps<Value, Multiple>) {
  const {
    size = "md",
    options,
    selectionIndicator,
    selectionIndicatorAlign = "left",
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    clearable = false,
    fullWidth = false,
    onInputChange,
    disabled = false,
    multiple,
    itemToStringLabel: itemToStringLabelProp,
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
            const opt = optionMap.get(String(value));
            return opt && typeof opt.label === "string" ? opt.label : String(value);
          }
        : undefined,
    [optionMap]
  );
  const itemToStringLabel = itemToStringLabelProp ?? (autoItemToStringLabel as ComboboxRootProps<Value, Multiple>["itemToStringLabel"]);

  // Mirror the live input text so `Input` can draw the ghost-text autocomplete
  // overlay. Base UI fires this on both typing and selection-driven fills — but
  // NOT for `defaultInputValue`, so seed the mirror from it (else ghost text
  // wouldn't compute until the first keystroke on an uncontrolled seeded input).
  const [query, setQuery] = React.useState(() => (typeof props.defaultInputValue === "string" ? props.defaultInputValue : ""));
  const handleInputValueChange: BaseComboboxRootProps<Value, Multiple>["onInputValueChange"] = (value, details) => {
    setQuery(value);
    onInputChange?.(value, details);
  };

  const ctx = React.useMemo<ComboboxContextValue>(
    () => ({ size, multiple: isMulti, clearable, indicator, indicatorAlign: selectionIndicatorAlign, labelId, optionMap, query }),
    [size, isMulti, clearable, indicator, selectionIndicatorAlign, labelId, optionMap, query]
  );

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      labelId={labelId}
      required={props.required}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
    >
      <ComboboxContext.Provider value={ctx}>
        <BaseCombobox.Root
          disabled={disabled}
          multiple={multiple}
          itemToStringLabel={itemToStringLabel}
          onInputValueChange={handleInputValueChange}
          {...rest}
        />
      </ComboboxContext.Provider>
    </FieldFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Input — field shell (Base UI InputGroup + Input + chips)          */
/* -------------------------------------------------------------------------- */

// Untitled UI input family: the resting edge IS an inset ring; focus widens it to 2px
// and recolors it to brand — one clean line, no gray border underneath. Animated via
// transition-shadow; disabled is a faded opacity-50 (no muted swap). Uniform 8px corner.
const SHELL_BASE =
  "group flex w-full items-center font-sans bg-bg text-fg shadow-xs ring-1 ring-inset transition-shadow duration-100 ease-linear " +
  "outline-none focus-within:ring-2 " +
  "ring-border-strong focus-within:ring-ring " +
  "data-[invalid]:ring-border-error data-[invalid]:focus-within:ring-ring-error " +
  "data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed";

const INNER_INPUT = "min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-subtle disabled:cursor-not-allowed read-only:cursor-default";

// The ⌘K trigger chip (Untitled UI ComboBox) — a keyboard-shortcut affordance. Our
// compound field already carries a chevron Trigger, so (unlike UUI's chevron-less
// ComboBox) the chip sits inline before the trailing controls rather than absolutely
// positioned with a gradient fade. Hidden below md, matching UUI.
const SHORTCUT_CHIP =
  "pointer-events-none hidden shrink-0 items-center rounded-xs px-1 py-px font-sans text-xs font-medium text-fg-subtle " +
  "ring-1 ring-inset ring-border select-none md:inline-flex";

// Multi-select chips reuse the shared Tag pill (removable mode), capped at md like
// TagInput's in-field pills. Behavior stays Base UI's Chip/ChipRemove.
const CHIP_SIZE: Record<ComboboxSize, "sm" | "md"> = { sm: "sm", md: "md", lg: "md" };

/** Display data for a selected chip (multiple mode). */
export interface ComboboxChip {
  /** Pill label. Defaults to the value's `options` label, else the raw value. */
  label: React.ReactNode;
  /** Leading 16px avatar in the pill. */
  avatarSrc?: string;
  /** Avatar alt text (also used in the remove button's a11y label). */
  avatarAlt?: string;
}

export interface ComboboxInputProps {
  /** Placeholder shown (`--color-fg-subtle`) when the field is empty. @default "Search…" */
  placeholder?: string;
  /** Fixed leading search glyph (Untitled UI `#search`). @default true */
  searchIcon?: boolean;
  /** Keyboard-shortcut chip at the trailing edge (Untitled UI ComboBox `⌘K`). Pass
   *  `true` for the default `⌘K` glyph, or a custom node. Hidden below `md`. @default false */
  shortcut?: boolean | React.ReactNode;
  /** Multiple mode: override the chip display for a value (else it's read from `options`). */
  renderChip?: (value: string) => ComboboxChip;
  /** Trailing controls — `Combobox.Clear` and/or `Combobox.Trigger`. */
  children?: React.ReactNode;
  /** Fade the overflowing edge of a long query as a scroll hint instead of a hard clip.
   *  Single-select field only (multi wraps chips instead of scrolling). @default false */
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

export function ComboboxInput({
  placeholder = "Search…",
  searchIcon = true,
  shortcut = false,
  renderChip,
  scrollFade = false,
  children,
  className,
}: ComboboxInputProps) {
  const { size, multiple, labelId, optionMap, query } = useComboboxContext();
  // The single-select input (plain OR ghost — both keep an opaque, natively-scrolling
  // input) can fade its overflow; border is on the shell → safe to mask the input.
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade<HTMLInputElement>(scrollFade && !multiple);

  // Ghost-text (inline autocomplete) is single-select only, and only when we know the
  // candidate labels (`options`) — so children-only comboboxes keep a plain visible input.
  const ghost = !multiple && optionMap.size > 0;
  const remainder = ghost ? ghostRemainder(optionMap, query) : "";
  // `|| null` drops falsy leaf nodes too (shortcut={0} / shortcut="" must not render a chip).
  const shortcutNode = shortcut === true ? "⌘K" : shortcut || null;

  return (
    <BaseCombobox.InputGroup className={cn(SHELL_BASE, SHELL_SIZE[size], size === "sm" && LISTBOX_PX_SM, multiple && "flex-wrap py-1", className)}>
      {searchIcon ? (
        <span aria-hidden="true" className={cn("inline-flex shrink-0 text-fg-quaternary", CONTROL_ICON[size])}>
          <SearchIcon />
        </span>
      ) : null}

      {multiple ? (
        <BaseCombobox.Chips className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          <BaseCombobox.Value>
            {(selected: unknown) => {
              const values = Array.isArray(selected) ? (selected as unknown[]) : [];
              return values.map((value, index) => {
                const opt = optionMap.get(String(value));
                const chip: ComboboxChip = renderChip?.(String(value)) ?? {
                  label: opt?.label ?? String(value),
                  avatarSrc: opt?.avatar?.src,
                  avatarAlt: opt?.avatar?.name,
                };
                return (
                  <BaseCombobox.Chip
                    key={`${String(value)}-${index}`}
                    className={cn(
                      tagRootClass(CHIP_SIZE[size], { withAvatar: !!chip.avatarSrc, withClose: true }),
                      // Disabled = the shell's uniform opacity-50 fade (LOCKED); no per-chip color swap.
                      "max-w-full"
                    )}
                  >
                    <span className={tagContentClass(CHIP_SIZE[size])}>
                      {chip.avatarSrc ? <TagAvatar src={chip.avatarSrc} alt={chip.avatarAlt ?? ""} /> : null}
                      <span className="truncate">{chip.label}</span>
                    </span>
                    <BaseCombobox.ChipRemove
                      aria-label={`Remove ${chip.avatarAlt || (typeof chip.label === "string" ? chip.label : String(value))}`}
                      className={tagCloseClass(CHIP_SIZE[size])}
                    >
                      <XIcon />
                    </BaseCombobox.ChipRemove>
                  </BaseCombobox.Chip>
                );
              });
            }}
          </BaseCombobox.Value>
          <BaseCombobox.Input aria-labelledby={labelId} placeholder={placeholder} className={cn(INNER_INPUT, "min-w-[4rem]")} />
        </BaseCombobox.Chips>
      ) : ghost ? (
        // Ghost-text (inline autocomplete): the real input stays OPAQUE — it is the source
        // of truth, so it always shows the live value (including a preselected value that
        // never fired an input event) and scrolls its own overflow natively. The overlay adds
        // ONLY the muted autocomplete remainder, pushed into place by an invisible copy of the
        // query (no scroll-sync or width measurement needed; it clips off-screen on overflow).
        <span className="relative flex min-w-0 flex-1 items-center">
          {/* UUI ComboBox renders the typed/selected value at font-medium (500); the
              placeholder stays 400 (UUI styles placeholder color only, not weight). */}
          <BaseCombobox.Input
            ref={fadeRef}
            style={fadeStyle}
            aria-labelledby={labelId}
            placeholder={placeholder}
            className={cn(INNER_INPUT, "font-medium placeholder:font-normal")}
          />
          {remainder ? (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center overflow-hidden font-medium">
              <span className="invisible whitespace-pre">{query}</span>
              <span className="whitespace-pre text-fg-muted">{remainder}</span>
            </span>
          ) : null}
        </span>
      ) : (
        <BaseCombobox.Input
          ref={fadeRef}
          style={fadeStyle}
          aria-labelledby={labelId}
          placeholder={placeholder}
          className={cn(INNER_INPUT, "font-medium placeholder:font-normal")}
        />
      )}

      {shortcutNode != null ? <span className={SHORTCUT_CHIP}>{shortcutNode}</span> : null}

      {children}
    </BaseCombobox.InputGroup>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Trigger — fixed chevron toggle                                    */
/* -------------------------------------------------------------------------- */

// UUI trailing field icons: fg-quaternary (gray-400) resting → fg-quaternary_hover
// (gray-500) on interactive hover/focus. Disabled = the shell's uniform opacity-50
// fade only (LOCKED) — no color swap.
const TRAILING_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm text-fg-quaternary outline-none " +
  "transition-colors hover:text-fg-quaternary-hover focus-visible:text-fg-quaternary-hover " +
  "data-[disabled]:cursor-not-allowed";

export interface ComboboxTriggerProps {
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxTrigger({ className }: ComboboxTriggerProps) {
  return (
    <BaseCombobox.Trigger aria-label="Show options" className={cn(TRAILING_BTN, className)}>
      <BaseCombobox.Icon className="inline-flex transition-transform duration-200 group-data-[popup-open]:rotate-180">
        <ChevronDownIcon />
      </BaseCombobox.Icon>
    </BaseCombobox.Trigger>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Clear — fixed clear button (only when clearable + has value)      */
/* -------------------------------------------------------------------------- */

export interface ComboboxClearProps {
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxClear({ className }: ComboboxClearProps) {
  const { clearable } = useComboboxContext();
  if (!clearable) {
    return null;
  }
  return (
    <BaseCombobox.Clear aria-label="Clear" className={cn(TRAILING_BTN, className)}>
      <XIcon />
    </BaseCombobox.Clear>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Content — Portal → Positioner → Popup → List                      */
/* -------------------------------------------------------------------------- */

// The cap + scroll live on the inner List (below), so the Popup keeps its ring/shadow/motion
// un-masked — a mask on the Popup would fade the ring and ride the open/close translate.
// UUI popover: 8px corner + a translucent inset hairline (border-secondary_alt), not a solid border.
const POPUP = cn("w-full rounded-md bg-bg p-1 font-sans text-fg shadow-lg ring-1 ring-border-alt outline-none ring-inset", POPUP_MOTION);
// UUI popover height caps step with the field size (`max-h-56/64/80` = 14/16/20rem),
// still bounded by the real viewport space via --available-height.
const LIST_BASE = "overflow-y-auto overscroll-contain outline-none";
const LIST_MAX_H: Record<ComboboxSize, string> = {
  sm: "max-h-[min(var(--available-height),14rem)]",
  md: "max-h-[min(var(--available-height),16rem)]",
  lg: "max-h-[min(var(--available-height),20rem)]",
};

export interface ComboboxContentProps {
  /** `Item`s (optionally in `Group`s), plus `Empty` / `Loading`. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxContent({ children, className }: ComboboxContentProps) {
  const { size } = useComboboxContext();
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(listRef, { axis: "vertical" });
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner side="bottom" align="start" sideOffset={4} className="z-50 w-[var(--anchor-width)] outline-none">
        <BaseCombobox.Popup className={cn(POPUP, className)}>
          <BaseCombobox.List
            ref={listRef}
            className={cn(LIST_BASE, LIST_MAX_H[size])}
            style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
          >
            {children}
          </BaseCombobox.List>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Item — Base UI Item + label + selection marker (+ leading icon)   */
/* -------------------------------------------------------------------------- */

// `group` lets the checkbox marker's `group-data-[selected]` fill react to the Item's
// selected state (Base UI stamps `data-selected` on the Item).
// Uniform `rounded-sm` (6px) on the base = Select's item corner (UUI's item `rounded-md`
// = Tailwind 6px), NOT the per-size 8px that had drifted from Select.
const ITEM_BASE =
  "group relative flex w-full cursor-pointer select-none items-center rounded-sm font-sans font-medium text-fg outline-none " +
  "transition-colors scroll-my-1 " +
  "data-[highlighted]:bg-bg-subtle " +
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

const DOT_SIZE: Record<ComboboxSize, string> = { sm: "size-2", md: "size-2.5", lg: "size-2.5" };

/** Success status dot — a `rounded-full` span (NOT an svg) so the row's icon
 *  sizing never touches it. Colour = Untitled UI `fg-success-secondary`. */
function SuccessDot({ size }: { size: ComboboxSize }) {
  return <span aria-hidden="true" className={cn("shrink-0 rounded-full bg-fg-success-secondary", DOT_SIZE[size])} />;
}

const CB_BOX: Record<ComboboxSize, string> = { sm: "size-4 rounded-xs", md: "size-4 rounded-xs", lg: "size-5 rounded-sm" };
const CB_ICON: Record<ComboboxSize, string> = { sm: "size-3", md: "size-3", lg: "size-3.5" };

/** Left selection checkbox for multi-select rows (`selectionIndicator="checkbox"`).
 *  Presentational only — the real selection lives on the Base UI Item
 *  (`group-data-[selected]`). Mirrors Select's marker for a 1:1 look. */
function ComboboxItemCheckbox({ size, className }: { size: ComboboxSize; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center bg-bg ring-1 ring-border-strong transition-colors duration-100 ease-linear ring-inset",
        CB_BOX[size],
        "group-data-[selected]:bg-bg-brand group-data-[selected]:ring-border-brand-solid",
        className
      )}
    >
      <CheckGlyph className={cn("text-fg-on-brand opacity-0 transition-opacity group-data-[selected]:opacity-100", CB_ICON[size])} />
    </span>
  );
}

export interface ComboboxItemProps {
  /** The value submitted when this item is chosen. Required. */
  value: string;
  /** Optional leading icon (tinted `--color-fg-muted`, sized to the active `size`). */
  leadingIcon?: React.ReactNode;
  /** Leading avatar (wins over `leadingIcon` and `dot`). */
  avatar?: { src?: string; name?: string };
  /** Leading success status dot (ignored when `avatar` is set). @default false */
  dot?: boolean;
  /** Secondary muted text after the label (renders inline). */
  supportingText?: React.ReactNode;
  /** Trailing icon/badge/meta at the row's end, before the selection marker (pairs with `leadingIcon`). */
  trailingIcon?: React.ReactNode;
  /** Makes the item unselectable and dimmed. @default false */
  disabled?: boolean;
  /** The visible item label. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxItem({ value, leadingIcon, avatar, dot, supportingText, trailingIcon, disabled = false, children, className }: ComboboxItemProps) {
  const { size, indicator, indicatorAlign, optionMap } = useComboboxContext();

  // Explicit props win; anything omitted falls back to the value's `options` metadata.
  const opt = optionMap.get(value);
  // The leading slot (avatar > leadingIcon > dot) resolves as a UNIT: if the Item sets ANY
  // of the three, honour only the Item's choice; else fall back to the option's. (Merging
  // each independently would let an option's avatar silently override an Item's explicit icon.)
  const hasExplicitLeading = avatar !== undefined || leadingIcon !== undefined || dot !== undefined;
  const rAvatar = hasExplicitLeading ? avatar : opt?.avatar;
  const rLeadingIcon = hasExplicitLeading ? leadingIcon : opt?.leadingIcon;
  const rDot = (hasExplicitLeading ? dot : opt?.dot) === true;
  const rSupporting = supportingText ?? opt?.supportingText;
  const rTrailingIcon = trailingIcon ?? opt?.trailingIcon;
  const isCheckbox = indicator === "checkbox";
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
        !isCheckbox && "data-[selected]:bg-bg-subtle",
        ITEM_SIZE[size],
        className
      )}
    >
      {checkboxLeft ? <ComboboxItemCheckbox size={size} /> : null}

      {rAvatar ? (
        <Avatar aria-hidden size="xs" src={rAvatar.src} name={rAvatar.name} className={cn("shrink-0", size === "sm" && "size-5")} />
      ) : rLeadingIcon ? (
        <span aria-hidden="true" className={cn("inline-flex shrink-0 text-fg-muted", CONTROL_ICON[size])}>
          {rLeadingIcon}
        </span>
      ) : rDot ? (
        <SuccessDot size={size} />
      ) : null}

      <span className={cn("flex min-w-0 flex-1 flex-wrap items-baseline", ITEM_TEXT_GAP[size])}>
        <span className="truncate whitespace-nowrap">{children ?? opt?.label}</span>
        {rSupporting ? <span className="truncate font-normal whitespace-nowrap text-fg-muted">{rSupporting}</span> : null}
      </span>

      {rTrailingIcon ? (
        <span aria-hidden="true" className={cn("ml-auto inline-flex shrink-0 text-fg-muted", CONTROL_ICON[size])}>
          {rTrailingIcon}
        </span>
      ) : null}

      {checkboxRight ? <ComboboxItemCheckbox size={size} className={!rTrailingIcon ? "ml-auto" : undefined} /> : null}

      {!isCheckbox ? (
        <BaseCombobox.ItemIndicator className={cn("inline-flex shrink-0 text-fg-brand", !rTrailingIcon && "ml-auto", CONTROL_ICON[size])}>
          <CheckIcon />
        </BaseCombobox.ItemIndicator>
      ) : null}
    </BaseCombobox.Item>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Group / Combobox.GroupLabel                                       */
/* -------------------------------------------------------------------------- */

export interface ComboboxGroupProps {
  /** Items belonging to this group. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxGroup({ children, className }: ComboboxGroupProps) {
  return <BaseCombobox.Group className={cn("py-1", className)}>{children}</BaseCombobox.Group>;
}

export interface ComboboxGroupLabelProps {
  /** Group label text. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxGroupLabel({ children, className }: ComboboxGroupLabelProps) {
  return <BaseCombobox.GroupLabel className={cn("px-2 py-1.5 font-sans text-sm font-medium text-fg-muted", className)}>{children}</BaseCombobox.GroupLabel>;
}

/* -------------------------------------------------------------------------- */
/* Combobox.Empty — no-results row (auto-shown when filtered list is empty)   */
/* -------------------------------------------------------------------------- */

export interface ComboboxEmptyProps {
  /** No-results copy. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxEmpty({ children, className }: ComboboxEmptyProps) {
  return <BaseCombobox.Empty className={cn("px-3 py-6 text-center font-sans text-sm text-fg-muted", className)}>{children}</BaseCombobox.Empty>;
}

/* -------------------------------------------------------------------------- */
/* Combobox.Loading — async-pending row (announced via the live region)       */
/* -------------------------------------------------------------------------- */

export interface ComboboxLoadingProps {
  /** Async-pending copy. @default "Loading…" */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxLoading({ children = "Loading…", className }: ComboboxLoadingProps) {
  return (
    <BaseCombobox.Status className={cn("flex items-center justify-center gap-2 px-3 py-6 font-sans text-sm text-fg-muted [&_svg]:size-4", className)}>
      <Spinner />
      <span>{children}</span>
    </BaseCombobox.Status>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox (callable, data-first) — `<Combobox options=… />` renders AND       */
/* filters the whole field + popup from data. The compound parts stay attached  */
/* as an escape hatch. Unlike the compound wrapper (which never used Base UI's   */
/* filtering), the flat form owns query state + a built-in `contains` filter.    */
/* -------------------------------------------------------------------------- */

/** Text used for the built-in filter (label falls back to value). */
function optionLabelText(option: ComboboxOption): string {
  return typeof option.label === "string" ? option.label : option.value;
}

/** Narrow an unknown selection value to a single string (or null for arrays/absent). */
function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

/** Default row filter: case-insensitive substring match on the label. */
function defaultContains(option: ComboboxOption, query: string): boolean {
  return optionLabelText(option).toLowerCase().includes(query.trim().toLowerCase());
}

function flattenOptions(options: OptionOrGroup<ComboboxOption>[]): ComboboxOption[] {
  const flat: ComboboxOption[] = [];
  for (const entry of options) {
    if (isOptionGroup(entry)) flat.push(...entry.options);
    else flat.push(entry);
  }
  return flat;
}

/** Filters flat/grouped options by the query, dropping emptied groups. */
function filterOptions(
  options: OptionOrGroup<ComboboxOption>[],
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

export interface ComboboxProps<Value = string, Multiple extends boolean | undefined = false> extends Omit<
  ComboboxRootProps<Value, Multiple>,
  "children" | "filter"
> {
  /** The rows to render — flat options or nested `{ label, options }` groups. */
  options: OptionOrGroup<ComboboxOption>[];
  /** Row filter predicate. Default = case-insensitive substring on the label.
   *  Pass `null` to disable built-in filtering (parent pre-filters `options` and
   *  drives it via `onInputChange` — the async / server-search pattern). */
  filter?: ((option: ComboboxOption, query: string) => boolean) | null;
  /** Show the loading row instead of results (async pending). @default false */
  loading?: boolean;
  /** Copy for the loading row. @default "Loading…" */
  loadingMessage?: React.ReactNode;
  /** Copy for the no-results row. @default "No results found." */
  emptyMessage?: React.ReactNode;
  /** Placeholder shown (`--color-fg-subtle`) when the field is empty. @default "Search…" */
  placeholder?: string;
  /** Fixed leading search glyph. @default true */
  searchIcon?: boolean;
  /** Trailing keyboard-shortcut chip (`⌘K` for `true`, or a custom node). @default false */
  shortcut?: boolean | React.ReactNode;
  /** Fade the overflowing edge of a long query instead of a hard clip (single-select). @default false */
  scrollFade?: boolean;
  /** `multiple` mode: override a selected value's pill display (else it's read from `options`). */
  renderChip?: (value: string) => ComboboxChip;
  /** Escape-hatch nodes appended inside the popup after the mapped options. */
  footer?: React.ReactNode;
}

function ComboboxFlat<Value = string, Multiple extends boolean | undefined = false>(props: ComboboxProps<Value, Multiple>) {
  const {
    options,
    filter,
    loading = false,
    loadingMessage,
    emptyMessage = "No results found.",
    placeholder,
    searchIcon,
    shortcut,
    scrollFade,
    renderChip,
    footer,
    multiple,
    onInputChange,
    onValueChange,
    ...rootProps
  } = props;

  const [query, setQuery] = React.useState("");

  // Track the single-select value so "re-open shows the full list" keys off an ACTUAL
  // committed selection — not a query that merely happens to equal some option label
  // (which would wrongly reveal the whole list while the user is still typing a full name).
  const [selectedSingle, setSelectedSingle] = React.useState<string | null>(() => asString(props.value ?? props.defaultValue));
  React.useEffect(() => {
    if (multiple !== true && props.value !== undefined) setSelectedSingle(asString(props.value));
  }, [props.value, multiple]);

  const handleInputChange: ComboboxRootProps<Value, Multiple>["onInputChange"] = (value, details) => {
    setQuery(value);
    onInputChange?.(value, details);
  };
  const handleValueChange = ((v: unknown, details: unknown) => {
    if (multiple !== true) setSelectedSingle(asString(v));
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
  const isEmpty = !loading && flattenOptions(rows).length === 0;

  return (
    <ComboboxRoot<Value, Multiple>
      options={options}
      multiple={multiple}
      filter={null}
      onValueChange={handleValueChange}
      onInputChange={handleInputChange}
      {...rootProps}
    >
      <ComboboxInput placeholder={placeholder} searchIcon={searchIcon} shortcut={shortcut} scrollFade={scrollFade} renderChip={renderChip}>
        <ComboboxClear />
        <ComboboxTrigger />
      </ComboboxInput>
      <ComboboxContent>
        {loading ? <ComboboxLoading>{loadingMessage}</ComboboxLoading> : null}
        {isEmpty ? <ComboboxEmpty>{emptyMessage}</ComboboxEmpty> : null}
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
        {footer}
      </ComboboxContent>
    </ComboboxRoot>
  );
}

// Public dotted displayNames so serialized playground code + React devtools show
// `Combobox.Item` (not the internal `ComboboxItem`). Root name lives on the flat fn.
ComboboxFlat.displayName = "Combobox";
ComboboxRoot.displayName = "Combobox.Root";
ComboboxInput.displayName = "Combobox.Input";
ComboboxTrigger.displayName = "Combobox.Trigger";
ComboboxClear.displayName = "Combobox.Clear";
ComboboxContent.displayName = "Combobox.Content";
ComboboxItem.displayName = "Combobox.Item";
ComboboxGroup.displayName = "Combobox.Group";
ComboboxGroupLabel.displayName = "Combobox.GroupLabel";
ComboboxEmpty.displayName = "Combobox.Empty";
ComboboxLoading.displayName = "Combobox.Loading";

/** Data-first Combobox: `<Combobox options=… />` renders + filters the field and
 *  popup. The compound parts (`Combobox.Root` / `.Input` / `.Trigger` / `.Clear`
 *  / `.Content` / `.Item` / `.Group` / `.GroupLabel` / `.Empty` / `.Loading`)
 *  remain for cases data can't express — see docs/api-policy.md. */
export const Combobox = Object.assign(ComboboxFlat, {
  Root: ComboboxRoot,
  Input: ComboboxInput,
  Trigger: ComboboxTrigger,
  Clear: ComboboxClear,
  Content: ComboboxContent,
  Item: ComboboxItem,
  Group: ComboboxGroup,
  GroupLabel: ComboboxGroupLabel,
  Empty: ComboboxEmpty,
  Loading: ComboboxLoading,
});
