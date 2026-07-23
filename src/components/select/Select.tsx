import { Select as BaseSelect } from "@base-ui/react/select";
import * as React from "react";

import { cn } from "../../lib/cn";
import { Avatar } from "../avatar/Avatar";
import { BAR_SIZE, CONTROL_ICON, LISTBOX_PX_SM, SHELL_SIZE } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { buildOptionMap, mapOptions, type ListboxOption, type OptionOrGroup } from "../field/options";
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
/*  Rich-option metadata. Passed as `Select` / `Select.Root` `options={…}`;     */
/*  both the trigger mirror and each `Select.Item` read fields from it by       */
/*  value, so authors never repeat avatar/dot/label/supporting.                 */
/*  The shape is the shared `ListboxOption` (see `field/options.ts`) — same as  */
/*  Combobox — with `value` + `label?` + `disabled?` + display metadata.        */
/* -------------------------------------------------------------------------- */

export type SelectOption = ListboxOption;

/* -------------------------------------------------------------------------- */
/*  Shared context (size + validity + multi/indicator + option map).          */
/*  Populated by `Select.Root`, read by Trigger/Item.                          */
/* -------------------------------------------------------------------------- */

interface SelectContextValue {
  size: SelectSize;
  invalid: boolean;
  /** Id of the field label, so the trigger can point `aria-labelledby` at it. */
  labelId?: string;
  multiple: boolean;
  indicator: SelectIndicator;
  /** value → metadata, for trigger mirroring + item enrichment. */
  optionMap: Map<string, SelectOption>;
}

const SelectContext = React.createContext<SelectContextValue>({
  size: "md",
  invalid: false,
  multiple: false,
  indicator: "checkmark",
  optionMap: new Map(),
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

const DOT_SIZE: Record<SelectSize, string> = { sm: "size-2", md: "size-2.5", lg: "size-2.5" };

/** Success status dot — a `rounded-full` span (NOT an svg) so the item's icon
 *  sizing never touches it. Colour = Untitled UI `fg-success-secondary`. */
function SuccessDot({ size }: { size: SelectSize }) {
  return <span aria-hidden="true" className={cn("shrink-0 rounded-full bg-fg-success-secondary", DOT_SIZE[size])} />;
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
/*  Select.Root                                                               */
/* -------------------------------------------------------------------------- */

export interface SelectRootProps<Value = string, Multiple extends boolean | undefined = false> extends Omit<
  BaseSelect.Root.Props<Value, Multiple>,
  "onValueChange" | "items"
> {
  /** Fires when the selection changes (`value` is an array when `multiple`). */
  onValueChange?: (value: (Multiple extends true ? Value[] : Value) | (Multiple extends true ? never : null), event: Event) => void;
  /** Rich-option metadata (flat or grouped) for trigger mirroring + item
   *  enrichment. The callable `<Select options>` form also renders the rows
   *  from this; in compound mode it only enriches the `Select.Item` children. */
  options?: OptionOrGroup<SelectOption>[];
  /** Density of trigger + items; shared with descendants via context. @default "md" */
  size?: SelectSize;
  /** Per-row selection marker. @default `multiple ? "checkbox" : "checkmark"` */
  selectionIndicator?: SelectIndicator;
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
}

export function SelectRoot<Value = string, Multiple extends boolean | undefined = false>(props: SelectRootProps<Value, Multiple>) {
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
    onValueChange,
    children,
    ...rest
  } = props;

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  const reactId = React.useId();
  const labelId = label != null ? `${reactId}-label` : undefined;

  const isMulti = multiple === true;
  const indicator: SelectIndicator = selectionIndicator ?? (isMulti ? "checkbox" : "checkmark");

  const optionMap = React.useMemo(() => buildOptionMap(options), [options]);

  const ctx = React.useMemo<SelectContextValue>(
    () => ({ size, invalid: isInvalid, labelId, multiple: isMulti, indicator, optionMap }),
    [size, isInvalid, labelId, isMulti, indicator, optionMap]
  );

  return (
    <SelectContext.Provider value={ctx}>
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
        <BaseSelect.Root<Value, Multiple>
          multiple={multiple}
          disabled={disabled}
          onValueChange={onValueChange ? (next, details) => onValueChange(next, details.event) : undefined}
          {...rest}
        >
          {children}
        </BaseSelect.Root>
      </FieldFrame>
    </SelectContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Trigger value rendering (mirror single / count / tags).                   */
/* -------------------------------------------------------------------------- */

const TRIGGER_TAG_SIZE: Record<SelectSize, TagSize> = { sm: "sm", md: "md", lg: "md" };

/** Rich single-value mirror: leading (avatar > icon > dot) + label + supporting. */
function TriggerOption({ opt, value, size }: { opt?: SelectOption; value: unknown; size: SelectSize }) {
  const label = opt?.label ?? String(value);
  return (
    <span className="flex min-w-0 items-center gap-2">
      {opt?.avatar ? (
        <Avatar aria-hidden size="xs" src={opt.avatar.src} name={opt.avatar.name} className={cn("shrink-0", size === "sm" && "size-5")} />
      ) : opt?.leadingIcon ? (
        <span aria-hidden="true" className={cn("inline-flex shrink-0 text-fg-muted", CONTROL_ICON[size])}>
          {opt.leadingIcon}
        </span>
      ) : opt?.dot ? (
        <SuccessDot size={size} />
      ) : null}
      {/* Label keeps priority: with a supporting string it's capped (and truncates only past the
          cap) so the label stays legible while the supporting text gives up width first; alone,
          the label fills the row and truncates. */}
      <span className={cn("truncate font-medium text-fg", opt?.supportingText ? "max-w-[60%] shrink-0" : "min-w-0 flex-1")}>{label}</span>
      {opt?.supportingText ? <span className="min-w-0 flex-1 truncate text-fg-muted">{opt.supportingText}</span> : null}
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
            <Tag key={String(val)} size={TRIGGER_TAG_SIZE[c.size]} avatarSrc={opt?.avatar?.src} avatarAlt={opt?.avatar?.name} dot={opt?.dot}>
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
/*  Select.Trigger (Base UI Trigger + Value + Icon, fixed-styled)             */
/* -------------------------------------------------------------------------- */

export interface SelectTriggerProps extends Omit<BaseSelect.Trigger.Props, "render" | "className" | "children"> {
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
  const { size, invalid, labelId, multiple, optionMap } = useSelectContext();

  const useRenderFn = multiple || optionMap.size > 0;
  const isTags = multiple && display === "tags";

  return (
    <BaseSelect.Trigger
      aria-invalid={invalid || undefined}
      aria-labelledby={labelId}
      className={cn(
        "group inline-flex cursor-pointer items-center justify-between bg-bg font-sans text-fg select-none",
        // Untitled UI: the resting edge IS an inset ring; focus widens it to 2px and recolors it to
        // brand — one clean line, no gray border underneath. Animated via transition-shadow.
        "shadow-xs ring-1 transition-shadow duration-100 ease-linear outline-none ring-inset",
        // UUI select.tsx: `(isFocused || isOpen) && "ring-2 ring-brand"` — the 2px ring fires on
        // ANY focus (mouse click included) and stays on the whole time the popup is open.
        "focus:ring-2 data-[popup-open]:ring-2",
        "data-[placeholder]:text-fg-subtle",
        // UUI disabled = cursor + opacity-50 only; the shadow-xs stays (dimmed under the opacity).
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        // Tags wrap and grow the trigger (min-height); count/single stay a fixed bar.
        isTags ? cn(SHELL_SIZE[size], "flex-wrap py-1") : BAR_SIZE[size],
        // UUI's sm select trims the chevron side to 10px (`pl-3 pr-2.5`) — select-family only.
        size === "sm" && LISTBOX_PX_SM,
        invalid
          ? "ring-border-error focus:ring-ring-error data-[popup-open]:ring-ring-error"
          : "ring-border-strong focus:ring-ring data-[popup-open]:ring-ring",
        fullWidth ? "w-full" : "w-auto",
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
/*  Select.Content (Base UI Portal + Positioner + Popup + scroll arrows)      */
/* -------------------------------------------------------------------------- */

export interface SelectContentProps {
  /** `Select.Item`, optionally wrapped in `Select.Group`. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// UUI popover.tsx caps the popup per size (`max-h-56!` / `max-h-64!` / `max-h-80!`) —
// a long list is a short scrolling panel, never a floor-to-ceiling one.
const POPUP_MAX_H: Record<SelectSize, string> = { sm: "14rem", md: "16rem", lg: "20rem" };

function SelectContent(props: SelectContentProps) {
  const { children, className } = props;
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
          <PopupScrollViewport max={`min(var(--available-height), ${POPUP_MAX_H[size]})`}>{children}</PopupScrollViewport>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select.Item (Base UI Item + ItemText + leading + indicator)               */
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

export interface SelectItemProps extends Omit<BaseSelect.Item.Props, "render" | "className" | "children" | "value"> {
  /** The value submitted when this item is chosen. Required, unique. */
  value: string;
  /** Optional leading icon (sized to the active `size`, tinted `--color-fg-muted`). */
  leadingIcon?: React.ReactNode;
  /** Leading avatar (wins over `leadingIcon` and `dot`). */
  avatar?: { src?: string; name?: string };
  /** Leading success status dot (ignored when `avatar` is set). */
  dot?: boolean;
  /** Secondary muted text after the label (renders inline). */
  supportingText?: React.ReactNode;
  /** Trailing icon/badge/meta at the row's end, before the selection marker (pairs with `leadingIcon`). */
  trailingIcon?: React.ReactNode;
  /** Which edge the checkbox marker sits on. Only meaningful in checkbox mode —
   *  the checkmark is always trailing (UUI `selectionIndicatorAlign`). @default "left" */
  selectionIndicatorAlign?: SelectIndicatorAlign;
  /** The visible item label. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectItem(props: SelectItemProps) {
  const { value, leadingIcon, avatar, dot, supportingText, trailingIcon, selectionIndicatorAlign = "left", children, className, ...rest } = props;
  const { size, indicator, optionMap } = useSelectContext();

  const opt = optionMap.get(value);
  // Leading slot (avatar > leadingIcon > dot) resolves as a UNIT — an explicit Item choice
  // must not be silently overridden by the option's avatar (mirrors Combobox).
  const hasExplicitLeading = avatar !== undefined || leadingIcon !== undefined || dot !== undefined;
  const rAvatar = hasExplicitLeading ? avatar : opt?.avatar;
  const rLeadingIcon = hasExplicitLeading ? leadingIcon : opt?.leadingIcon;
  const rDot = (hasExplicitLeading ? dot : opt?.dot) === true;
  const rSupporting = supportingText ?? opt?.supportingText;
  const rTrailingIcon = trailingIcon ?? opt?.trailingIcon;
  const isCheckbox = indicator === "checkbox";
  const checkboxLeft = selectionIndicatorAlign === "left";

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
        <BaseSelect.ItemText className="truncate font-medium whitespace-nowrap text-fg">{children}</BaseSelect.ItemText>
        {rSupporting ? <span className="truncate whitespace-nowrap text-fg-muted">{rSupporting}</span> : null}
      </span>

      {rTrailingIcon ? (
        <span aria-hidden="true" className={cn("ml-auto inline-flex shrink-0 text-fg-muted", CONTROL_ICON[size])}>
          {rTrailingIcon}
        </span>
      ) : null}

      {!isCheckbox ? (
        <BaseSelect.ItemIndicator className={cn("inline-flex shrink-0 text-fg-brand", !rTrailingIcon && "ml-auto", CONTROL_ICON[size])}>
          <CheckIcon />
        </BaseSelect.ItemIndicator>
      ) : null}

      {isCheckbox && !checkboxLeft ? <SelectItemCheckbox size={size} className={cn(!rTrailingIcon && "ml-auto")} /> : null}
    </BaseSelect.Item>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select.Group / Select.GroupLabel                                          */
/* -------------------------------------------------------------------------- */

export interface SelectGroupProps extends Omit<BaseSelect.Group.Props, "render" | "className"> {
  /** A `Select.GroupLabel` plus the `Select.Item`s in this group. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectGroup(props: SelectGroupProps) {
  const { className, ...rest } = props;
  return <BaseSelect.Group className={cn("py-1", className)} {...rest} />;
}

export interface SelectGroupLabelProps extends Omit<BaseSelect.GroupLabel.Props, "render" | "className"> {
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
/*  Select (callable, data-first) — `<Select options=… />` renders the whole   */
/*  Root → Trigger → Content tree from data; the compound parts stay attached  */
/*  as an escape hatch (custom rows, a footer). See docs/api-policy.md.         */
/* -------------------------------------------------------------------------- */

export interface SelectProps<Value = string, Multiple extends boolean | undefined = false> extends SelectRootProps<Value, Multiple> {
  /** Text shown (in `--color-fg-subtle`) when nothing is selected. @default "Select…" */
  placeholder?: string;
  /** Multi-select trigger layout: a count string or wrapping pills. @default "count" */
  display?: SelectDisplay;
  /** Trailing muted text next to the count (count display only). */
  supportingText?: React.ReactNode;
  /** Stretch the control to `w-full` of its container. @default false */
  fullWidth?: boolean;
  /** Escape-hatch nodes appended inside `Content` after the mapped options
   *  (e.g. a sticky "＋ Add new" footer). */
  footer?: React.ReactNode;
  /** Layout/spacing only for the trigger (margin, width, placement), merged via `cn()`. */
  triggerClassName?: string;
}

function SelectFlat<Value = string, Multiple extends boolean | undefined = false>(props: SelectProps<Value, Multiple>) {
  const { options, placeholder, display, supportingText, fullWidth, footer, triggerClassName, children, ...rootProps } = props;

  // Unmanaged: `<Select>` with no `options` is a thin alias of `<Select.Root>` —
  // the caller composes Trigger/Content themselves (full escape hatch).
  if (options === undefined) {
    return <SelectRoot<Value, Multiple> {...rootProps}>{children}</SelectRoot>;
  }

  return (
    <SelectRoot<Value, Multiple> options={options} {...rootProps}>
      <SelectTrigger placeholder={placeholder} display={display} supportingText={supportingText} fullWidth={fullWidth} className={triggerClassName} />
      <SelectContent>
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
        {footer}
      </SelectContent>
    </SelectRoot>
  );
}

// Public dotted displayNames so serialized playground code + React devtools show
// `Select.Item` (not the internal `SelectItem`). Root name lives on the flat fn.
SelectFlat.displayName = "Select";
SelectRoot.displayName = "Select.Root";
SelectTrigger.displayName = "Select.Trigger";
SelectContent.displayName = "Select.Content";
SelectItem.displayName = "Select.Item";
SelectGroup.displayName = "Select.Group";
SelectGroupLabel.displayName = "Select.GroupLabel";

/** Data-first Select: `<Select options=… label=… onValueChange=… />` is the
 *  canonical API. The compound parts (`Select.Root` / `.Trigger` / `.Content` /
 *  `.Item` / `.Group` / `.GroupLabel`) remain for cases the data model can't
 *  express — see docs/api-policy.md. */
export const Select = Object.assign(SelectFlat, {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Content: SelectContent,
  Item: SelectItem,
  Group: SelectGroup,
  GroupLabel: SelectGroupLabel,
});

export * from "./NativeSelect";
