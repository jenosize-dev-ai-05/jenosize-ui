import { useDebouncedCallback } from './chunk-F6NLE6XJ.js';
import { ListboxFooter, MultiValueCount } from './chunk-4RBIWI2Q.js';
import { useTagRow } from './chunk-6H4LNWQ7.js';
import { tagSlotClass, tagContentClass, tagCloseClass, tagRootClass } from './chunk-4P2NBLBW.js';
import { ScrollView } from './chunk-FKVPAEJ6.js';
import { mapOptions, isOptionGroup, buildOptionMap } from './chunk-7JBNLEJ7.js';
import { useControlScrollFade } from './chunk-7EUAMHMU.js';
import { FieldShell } from './chunk-X2VMIBK5.js';
import { useFieldValidity, FieldFrame, LISTBOX_PX_SM, CONTROL_ICON, SLOT_ICON } from './chunk-5KSD4WKN.js';
import { Slot } from './chunk-52IFGFTL.js';
import { POPUP_MOTION } from './chunk-O4GRKO3I.js';
import { PlusIcon, XIcon, ChevronDownIcon, LoaderCircleIcon, CheckIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels, usePublishedLabels, LabelsContext } from './chunk-RJTVCA62.js';
import { warnNonNegativeInt } from './chunk-QDYE5LVT.js';
import { Combobox as Combobox$1 } from '@base-ui/react/combobox';
import * as React from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

// src/components/combobox/labels.ts
var COMBOBOX_LABELS = {
  /** The trigger that opens the list without typing. */
  showOptions: "Show options",
  /** The ✕ that empties the input. */
  clear: "Clear",
  /** A multi-value chip's remove button, named after the value it drops. */
  removeValue: (ctx) => `Remove ${ctx.label}`,
  /** The free-text creation row. */
  create: (ctx) => `Create \u201C${ctx.query}\u201D`,
  /** Defaults behind the `placeholder`, `emptyMessage` and loading props — each prop still wins. */
  placeholder: "Search\u2026",
  emptyMessage: "No results found.",
  loading: "Loading\u2026"
};
var ComboboxContext = React.createContext({
  size: "md",
  multiple: false,
  clearable: false,
  indicator: "checkmark",
  indicatorAlign: "left",
  optionMap: /* @__PURE__ */ new Map(),
  query: "",
  anchorRef: { current: null }
});
var useComboboxContext = () => React.useContext(ComboboxContext);
function ComboboxRoot(props) {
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
  const labelId = label != null ? `${reactId}-label` : void 0;
  const isMulti = multiple === true;
  const indicator = selectionIndicator ?? (isMulti ? "checkbox" : "checkmark");
  const optionMap = React.useMemo(() => buildOptionMap(options), [options]);
  const autoItemToStringLabel = React.useMemo(
    () => optionMap.size > 0 ? (value) => {
      const opt = optionMap.get(value);
      return opt && typeof opt.label === "string" ? opt.label : value;
    } : void 0,
    [optionMap]
  );
  const itemToStringLabel = itemToStringLabelProp ?? autoItemToStringLabel;
  const inputValueProp = typeof props.inputValue === "string" ? props.inputValue : void 0;
  const [query, setQuery] = React.useState(() => inputValueProp ?? (typeof props.defaultInputValue === "string" ? props.defaultInputValue : ""));
  React.useEffect(() => {
    if (inputValueProp !== void 0) setQuery(inputValueProp);
  }, [inputValueProp]);
  const handleInputValueChange = (value, details) => {
    setQuery(value);
    onInputChange?.(value, details);
  };
  const ownsOpen = isMulti && openProp === void 0;
  const [openSelf, setOpenSelf] = React.useState(props.defaultOpen ?? false);
  const handleOpenChange = (nextOpen, details) => {
    onOpenChange?.(nextOpen, details);
    if (details.isCanceled) return;
    if (!nextOpen && details.reason === "item-press") return;
    setOpenSelf(nextOpen);
  };
  const anchorRef = React.useRef(null);
  const ctx = React.useMemo(
    () => ({ size, multiple: isMulti, clearable, indicator, indicatorAlign: selectionIndicatorAlign, labelId, optionMap, query, anchorRef }),
    [size, isMulti, clearable, indicator, selectionIndicatorAlign, labelId, optionMap, query]
  );
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      tooltip,
      tooltipDescription,
      labelId,
      required: props.required,
      hideRequiredIndicator,
      hint,
      error,
      isInvalid,
      showError,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsx(ComboboxContext.Provider, { value: ctx, children: /* @__PURE__ */ jsx(
        Combobox$1.Root,
        {
          disabled,
          multiple,
          itemToStringLabel,
          onInputValueChange: handleInputValueChange,
          ...rest,
          open: ownsOpen ? openSelf : openProp,
          onOpenChange: ownsOpen ? handleOpenChange : onOpenChange
        }
      ) })
    }
  );
}
var INNER_INPUT = "min-w-0 flex-1 bg-transparent text-primary outline-none placeholder:text-quaternary disabled:cursor-not-allowed read-only:cursor-default";
var CHIP_SIZE = { sm: "sm", md: "md", lg: "md" };
function ghostRemainder(optionMap, query) {
  if (query === "") return "";
  const q = query.toLowerCase();
  let completion = "";
  for (const opt of optionMap.values()) {
    if (typeof opt.label !== "string") continue;
    const label = opt.label.toLowerCase();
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
  className
}) {
  const { size, multiple, labelId, optionMap, query, anchorRef } = useComboboxContext();
  const t = useLabels("combobox", COMBOBOX_LABELS, void 0);
  const chips = multiple && display === "tags";
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade(scrollFade && !multiple);
  const ghost = !multiple && optionMap.size > 0;
  const remainder = ghost ? ghostRemainder(optionMap, query) : "";
  const chipRow = useTagRow({ size, maxRows, count: selectedCount, hasPills: chips && selectedCount > 0, scrollbar: "none" });
  const showCount = multiple && !chips && selectedCount > 0;
  const inputPlaceholder = showCount ? void 0 : placeholder ?? t.placeholder;
  return /* @__PURE__ */ jsxs(
    FieldShell,
    {
      render: /* @__PURE__ */ jsx(Combobox$1.InputGroup, {}),
      boxRef: anchorRef,
      size,
      fluid: true,
      leading,
      trailing,
      leadingAddon,
      trailingAddon,
      glyphTrailing: children,
      className: cn(
        // `group` is the hook the inner adornments' `group-data-*` styles read — it belongs to
        // Combobox, not to the shared shell.
        "group",
        size === "sm" && LISTBOX_PX_SM,
        // Once the chip row is capped and overflowing, top-align the shell's own children so the
        // affixes and trailing controls sit level with the FIRST row, not the block's middle.
        chipRow.capped && chipRow.scrollable && "items-start",
        className
      ),
      children: [
        showCount ? /* @__PURE__ */ jsx("span", { className: "flex min-w-0 shrink-0 items-center", children: /* @__PURE__ */ jsx(MultiValueCount, { count: selectedCount, supportingText }) }) : null,
        chips ? /* @__PURE__ */ jsxs(Combobox$1.Chips, { ref: chipRow.ref, className: cn(chipRow.className, "min-w-0 flex-1"), style: chipRow.style, children: [
          /* @__PURE__ */ jsx(Combobox$1.Value, { children: (selected) => {
            const values = Array.isArray(selected) ? selected : [];
            return values.map((value, index) => {
              const opt = optionMap.get(String(value));
              const chip = renderChip?.(String(value)) ?? {
                label: opt?.label ?? String(value),
                leading: opt?.leading
              };
              return /* @__PURE__ */ jsxs(
                Combobox$1.Chip,
                {
                  className: cn(
                    tagRootClass(CHIP_SIZE[size], { withLeading: !!chip.leading, withClose: true }),
                    // Disabled = the shell's uniform opacity-50 fade (LOCKED); no per-chip color swap.
                    // One-line chip at its natural width (`shrink-0`) — the ROW absorbs the
                    // overflow (wrapping, or scrolling under `maxRows`), so a long label is
                    // reached by wrapping/scrolling instead of squeezing the chip, breaking its
                    // label, or spilling past the field's ring.
                    "shrink-0"
                  ),
                  children: [
                    /* @__PURE__ */ jsxs("span", { className: tagContentClass(CHIP_SIZE[size]), children: [
                      chip.leading ? /* @__PURE__ */ jsx(Slot, { className: tagSlotClass(CHIP_SIZE[size]), children: chip.leading }) : null,
                      chip.label
                    ] }),
                    /* @__PURE__ */ jsx(
                      Combobox$1.ChipRemove,
                      {
                        "aria-label": t.removeValue({ label: typeof chip.label === "string" ? chip.label : String(value) }),
                        className: tagCloseClass(CHIP_SIZE[size]),
                        children: /* @__PURE__ */ jsx(XIcon, {})
                      }
                    )
                  ]
                },
                `${String(value)}-${index}`
              );
            });
          } }),
          /* @__PURE__ */ jsx(Combobox$1.Input, { "aria-labelledby": labelId, placeholder: placeholder ?? t.placeholder, className: cn(INNER_INPUT, "min-w-[4rem]") })
        ] }) : (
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
          /* @__PURE__ */ jsxs("span", { className: "relative flex min-w-0 flex-1 items-center", children: [
            /* @__PURE__ */ jsx(
              Combobox$1.Input,
              {
                ref: fadeRef,
                style: fadeStyle,
                "aria-labelledby": labelId,
                placeholder: inputPlaceholder,
                className: cn(INNER_INPUT, "font-medium placeholder:font-normal")
              }
            ),
            ghost && remainder ? /* @__PURE__ */ jsxs("span", { "aria-hidden": "true", className: "pointer-events-none absolute inset-0 flex items-center overflow-hidden font-medium", children: [
              /* @__PURE__ */ jsx("span", { className: "invisible whitespace-pre", children: query }),
              /* @__PURE__ */ jsx("span", { className: "whitespace-pre text-tertiary", children: remainder })
            ] }) : null
          ] })
        )
      ]
    }
  );
}
var TRAILING_BTN = "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-quaternary outline-none transition-colors hover:text-fg-quaternary_hover focus-visible:text-fg-quaternary_hover data-[disabled]:cursor-not-allowed";
function ComboboxTrigger({ className }) {
  const t = useLabels("combobox", COMBOBOX_LABELS, void 0);
  const { size } = useComboboxContext();
  return /* @__PURE__ */ jsx(Combobox$1.Trigger, { "aria-label": t.showOptions, className: cn(TRAILING_BTN, CONTROL_ICON[size], className), children: /* @__PURE__ */ jsx(Combobox$1.Icon, { className: "inline-flex transition-transform duration-200 group-data-[popup-open]:rotate-180", children: /* @__PURE__ */ jsx(ChevronDownIcon, {}) }) });
}
function ComboboxClear({ className }) {
  const t = useLabels("combobox", COMBOBOX_LABELS, void 0);
  const { clearable, size } = useComboboxContext();
  if (!clearable) {
    return null;
  }
  return /* @__PURE__ */ jsx(Combobox$1.Clear, { "aria-label": t.clear, className: cn(TRAILING_BTN, CONTROL_ICON[size], className), children: /* @__PURE__ */ jsx(XIcon, {}) });
}
var POPUP = cn("w-full rounded-lg bg-primary p-1 text-primary shadow-lg ring-1 ring-secondary_alt outline-none ring-inset", POPUP_MOTION);
var LIST_MAX_H = {
  sm: "max-h-[min(var(--available-height),14rem)]",
  md: "max-h-[min(var(--available-height),16rem)]",
  lg: "max-h-[min(var(--available-height),20rem)]"
};
function ComboboxContent({ children, footer, className }) {
  const { size, anchorRef } = useComboboxContext();
  return /* @__PURE__ */ jsx(Combobox$1.Portal, { children: /* @__PURE__ */ jsx(
    Combobox$1.Positioner,
    {
      anchor: anchorRef,
      side: "bottom",
      align: "start",
      sideOffset: 4,
      className: "z-50 w-fit max-w-[var(--available-width)] min-w-[var(--anchor-width)] outline-none",
      children: /* @__PURE__ */ jsxs(Combobox$1.Popup, { className: cn(POPUP, className), children: [
        /* @__PURE__ */ jsx(ScrollView, { composite: true, viewportClassName: LIST_MAX_H[size], children: /* @__PURE__ */ jsx(Combobox$1.List, { className: "outline-none", children }) }),
        footer
      ] })
    }
  ) });
}
var ITEM_BASE = "group relative flex w-full cursor-pointer select-none items-center rounded-md font-medium text-primary outline-none transition-colors scroll-my-1 data-[highlighted]:bg-secondary data-[disabled]:opacity-50 data-[disabled]:pointer-events-none";
var ITEM_SIZE = {
  sm: "min-h-9 gap-1.5 px-2 py-1.5 text-sm",
  md: "min-h-9 gap-2 px-2.5 py-2 text-sm",
  lg: "min-h-10 gap-2 px-3 py-2 text-md"
};
var ITEM_TEXT_GAP = { sm: "gap-x-1.5", md: "gap-x-2", lg: "gap-x-2" };
function Slot2({ node, size, className }) {
  return /* @__PURE__ */ jsx(Slot, { className: cn("items-center text-tertiary", SLOT_ICON[size], className), children: node });
}
var CB_BOX = { sm: "size-4 rounded-sm", md: "size-4 rounded-sm", lg: "size-5 rounded-md" };
var CB_ICON = { sm: "size-3", md: "size-3", lg: "size-3.5" };
function ComboboxItemCheckbox({ size, className }) {
  return /* @__PURE__ */ jsx(
    "span",
    {
      "aria-hidden": "true",
      className: cn(
        "relative inline-flex shrink-0 items-center justify-center bg-primary ring-1 ring-primary transition-colors duration-100 ease-linear ring-inset",
        CB_BOX[size],
        "group-data-[selected]:bg-brand-solid group-data-[selected]:ring-brand-solid",
        className
      ),
      children: /* @__PURE__ */ jsx(CheckIcon, { className: cn("text-fg-white opacity-0 transition-opacity group-data-[selected]:opacity-100", CB_ICON[size]) })
    }
  );
}
function ComboboxItem({ value, leading, supporting, trailing, disabled = false, hideIndicator = false, children, className }) {
  const { size, indicator, indicatorAlign, optionMap } = useComboboxContext();
  const opt = optionMap.get(value);
  const rLeading = leading ?? opt?.leading;
  const rSupporting = supporting ?? opt?.supporting;
  const rTrailing = trailing ?? opt?.trailing;
  const isCheckbox = indicator === "checkbox" && !hideIndicator;
  const checkboxLeft = isCheckbox && indicatorAlign === "left";
  const checkboxRight = isCheckbox && indicatorAlign === "right";
  return /* @__PURE__ */ jsxs(
    Combobox$1.Item,
    {
      value,
      disabled,
      className: cn(
        ITEM_BASE,
        // Selected-row tint only in checkmark mode (UUI gates the fill on the indicator);
        // checkbox mode leaves the row un-tinted, the box carries the selected state.
        !isCheckbox && "data-[selected]:bg-secondary",
        ITEM_SIZE[size],
        className
      ),
      children: [
        checkboxLeft ? /* @__PURE__ */ jsx(ComboboxItemCheckbox, { size }) : null,
        rLeading ? /* @__PURE__ */ jsx(Slot2, { node: rLeading, size }) : null,
        /* @__PURE__ */ jsxs("span", { className: cn("flex min-w-0 flex-1 flex-wrap items-baseline", ITEM_TEXT_GAP[size]), children: [
          /* @__PURE__ */ jsx("span", { className: "truncate whitespace-nowrap", children: children ?? opt?.label }),
          rSupporting ? /* @__PURE__ */ jsx("span", { className: "truncate font-normal whitespace-nowrap text-tertiary", children: rSupporting }) : null
        ] }),
        rTrailing ? /* @__PURE__ */ jsx(Slot2, { node: rTrailing, size, className: "ml-auto" }) : null,
        checkboxRight ? /* @__PURE__ */ jsx(ComboboxItemCheckbox, { size, className: !rTrailing ? "ml-auto" : void 0 }) : null,
        !isCheckbox && !hideIndicator ? /* @__PURE__ */ jsx(Combobox$1.ItemIndicator, { className: cn("inline-flex shrink-0 text-brand-secondary", !rTrailing && "ml-auto", CONTROL_ICON[size]), children: /* @__PURE__ */ jsx(CheckIcon, {}) }) : null
      ]
    }
  );
}
function ComboboxGroup({ children, className }) {
  return /* @__PURE__ */ jsx(Combobox$1.Group, { className: cn("py-1", className), children });
}
function ComboboxGroupLabel({ children, className }) {
  return /* @__PURE__ */ jsx(Combobox$1.GroupLabel, { className: cn("px-2 py-1.5 text-sm font-medium text-tertiary", className), children });
}
function ComboboxEmpty({ children, className }) {
  return /* @__PURE__ */ jsx(Combobox$1.Empty, { className: cn("px-3 py-6 text-center text-sm text-tertiary", className), children });
}
function ComboboxLoading({ children, className }) {
  const t = useLabels("combobox", COMBOBOX_LABELS, void 0);
  return /* @__PURE__ */ jsxs(Combobox$1.Status, { className: cn("flex items-center justify-center gap-2 px-3 py-6 text-sm text-tertiary [&_svg]:size-4", className), children: [
    /* @__PURE__ */ jsx(LoaderCircleIcon, { className: "animate-spin" }),
    /* @__PURE__ */ jsx("span", { children: children ?? t.loading })
  ] });
}
function optionLabelText(option) {
  return typeof option.label === "string" ? option.label : option.value;
}
function asString(v) {
  return typeof v === "string" ? v : null;
}
function asStringList(v) {
  if (Array.isArray(v)) return v.filter((entry) => typeof entry === "string");
  return typeof v === "string" ? [v] : [];
}
function defaultContains(option, query) {
  return optionLabelText(option).toLowerCase().includes(query.trim().toLowerCase());
}
function flattenOptions(options) {
  const flat = [];
  for (const entry of options) {
    if (isOptionGroup(entry)) flat.push(...entry.options);
    else flat.push(entry);
  }
  return flat;
}
function filterOptions(options, query, predicate) {
  const out = [];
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
function ComboboxFlat(props) {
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
  const publishedLabels = usePublishedLabels("combobox", labels);
  const size = props.size ?? "md";
  const [query, setQuery] = React.useState("");
  const [selectedSingle, setSelectedSingle] = React.useState(() => asString(props.value ?? props.defaultValue));
  React.useEffect(() => {
    if (multiple !== true && props.value !== void 0) setSelectedSingle(asString(props.value));
  }, [props.value, multiple]);
  const [selectedValues, setSelectedValues] = React.useState(() => asStringList(props.value ?? props.defaultValue));
  React.useEffect(() => {
    if (props.value !== void 0) setSelectedValues(asStringList(props.value));
  }, [props.value]);
  React.useEffect(() => {
    warnNonNegativeInt("Combobox", "searchDebounce", searchDebounce);
  }, [searchDebounce]);
  const emitInputChange = useDebouncedCallback(onInputChange, searchDebounce);
  const handleInputChange = (value, details) => {
    setQuery(value);
    if (value === "") emitInputChange.flush(value, details);
    else emitInputChange.call(value, details);
  };
  const handleValueChange = ((v, details) => {
    const next = asStringList(v);
    if (creatable && onCreate) {
      const known = new Set(flattenOptions(options).map((o) => o.value));
      for (const value of next) {
        if (!known.has(value) && !selectedValues.includes(value)) onCreate(value);
      }
    }
    if (multiple !== true) setSelectedSingle(asString(v));
    setSelectedValues(next);
    onValueChange?.(v, details);
  });
  const predicate = typeof filter === "function" ? filter : defaultContains;
  const trimmed = query.trim().toLowerCase();
  const selectedLabel = selectedSingle != null ? optionLabelText(flattenOptions(options).find((o) => o.value === selectedSingle) ?? { value: selectedSingle }).toLowerCase() : "";
  const isReselect = multiple !== true && selectedLabel !== "" && trimmed === selectedLabel;
  const showAll = trimmed === "" || isReselect;
  const rows = filter === null || showAll ? options : filterOptions(options, query, predicate);
  const createQuery = query.trim();
  const knownAlready = createQuery === "" || flattenOptions(options).some((o) => o.value.toLowerCase() === trimmed || optionLabelText(o).toLowerCase() === trimmed) || selectedValues.some((v) => v.toLowerCase() === trimmed);
  const showCreate = creatable && !loading && !knownAlready && (validateCreate?.(createQuery) ?? true);
  const isEmpty = !loading && !showCreate && flattenOptions(rows).length === 0;
  return /* @__PURE__ */ jsx(LabelsContext.Provider, { value: publishedLabels, children: /* @__PURE__ */ jsxs(
    ComboboxRoot,
    {
      options,
      multiple,
      filter: null,
      autoHighlight: autoHighlight ?? (creatable ? true : void 0),
      onValueChange: handleValueChange,
      onInputChange: handleInputChange,
      ...rootProps,
      children: [
        /* @__PURE__ */ jsxs(
          ComboboxInput,
          {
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
            selectedCount: selectedValues.length,
            children: [
              /* @__PURE__ */ jsx(ComboboxClear, {}),
              /* @__PURE__ */ jsx(ComboboxTrigger, {})
            ]
          }
        ),
        /* @__PURE__ */ jsxs(ComboboxContent, { footer: /* @__PURE__ */ jsx(ListboxFooter, { meta, actions, size }), children: [
          loading ? /* @__PURE__ */ jsx(ComboboxLoading, { children: loadingMessage }) : null,
          isEmpty ? /* @__PURE__ */ jsx(ComboboxEmpty, { children: emptyMessage ?? t.emptyMessage }) : null,
          loading ? null : mapOptions(rows, {
            item: (opt) => /* @__PURE__ */ jsx(ComboboxItem, { value: opt.value, disabled: opt.disabled, children: opt.label ?? opt.value }, opt.value),
            group: (label, groupChildren) => /* @__PURE__ */ jsxs(ComboboxGroup, { children: [
              /* @__PURE__ */ jsx(ComboboxGroupLabel, { children: label }),
              groupChildren
            ] }, label)
          }),
          showCreate ? /* @__PURE__ */ jsx(ComboboxItem, { value: createQuery, leading: /* @__PURE__ */ jsx(PlusIcon, {}), hideIndicator: true, children: createLabel ? createLabel(createQuery) : t.create({ query: createQuery }) }) : null
        ] })
      ]
    }
  ) });
}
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
var Combobox = ComboboxFlat;

export { Combobox };
//# sourceMappingURL=chunk-S5TEWPWW.js.map
//# sourceMappingURL=chunk-S5TEWPWW.js.map