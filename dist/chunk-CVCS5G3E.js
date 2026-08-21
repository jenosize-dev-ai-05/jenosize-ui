import { PopupScrollViewport } from './chunk-GWYDOZGQ.js';
import { NO_RETURN_FOCUS } from './chunk-S7NNXWIN.js';
import { Tag } from './chunk-L7Z6XGBU.js';
import { ListboxFooter, MultiValueCount } from './chunk-Q2KR7PSX.js';
import { useTagRow } from './chunk-VDFWWWLL.js';
import { buildOptionMap, mapOptions } from './chunk-7JBNLEJ7.js';
import { INTRINSIC_CELL, INTRINSIC_STACK, IntrinsicWidth } from './chunk-7S2TBALK.js';
import { FieldShell } from './chunk-A4YPUS6C.js';
import { useFieldValidity, FieldFrame, SHELL_SIZE, BAR_SIZE, LISTBOX_PX_SM, CONTROL_ICON, SLOT_ICON } from './chunk-VIKV25VP.js';
import { warnSeamlessFieldChrome, useSeamlessSlot, SEAMLESS_CONTROL } from './chunk-GPHGPY6T.js';
import { Slot } from './chunk-52IFGFTL.js';
import { POPUP_MOTION } from './chunk-O4GRKO3I.js';
import { ChevronDownIcon, CheckIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZJIY642R.js';
import { Select as Select$1 } from '@base-ui/react/select';
import * as React from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

// src/components/select/labels.ts
var SELECT_LABELS = {
  /** Default behind the `placeholder` prop — the caller's own prop still wins. */
  placeholder: "Select\u2026"
};
var SelectContext = React.createContext({
  size: "md",
  invalid: false,
  multiple: false,
  indicator: "checkmark",
  indicatorAlign: "left",
  optionMap: /* @__PURE__ */ new Map(),
  seamless: false,
  fullWidth: true,
  anchorRef: { current: null },
  closeReasonRef: { current: void 0 }
});
var useSelectContext = () => React.useContext(SelectContext);
var CHEVRON = {
  sm: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  md: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  lg: "[&_svg]:size-5"
};
function Slot2({ node, size, className }) {
  return /* @__PURE__ */ jsx(Slot, { className: cn("items-center text-tertiary", SLOT_ICON[size], className), children: node });
}
var CB_BOX = { sm: "size-4 rounded-sm", md: "size-4 rounded-sm", lg: "size-5 rounded-md" };
var CB_ICON = { sm: "size-3", md: "size-3", lg: "size-3.5" };
function SelectItemCheckbox({ size, className }) {
  return /* @__PURE__ */ jsx(
    "span",
    {
      "aria-hidden": "true",
      className: cn(
        "relative inline-flex shrink-0 items-center justify-center bg-primary ring-1 ring-primary transition-colors duration-100 ease-linear ring-inset",
        CB_BOX[size],
        "group-data-[selected]:bg-brand-solid group-data-[selected]:ring-brand-solid",
        // (the disabled row fades the whole item via opacity-50 — no per-marker fade needed)
        className
      ),
      children: /* @__PURE__ */ jsx(CheckIcon, { className: cn("text-fg-white opacity-0 transition-opacity group-data-[selected]:opacity-100", CB_ICON[size]) })
    }
  );
}
function SelectRoot(props) {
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
  const labelId = label != null && !seamless ? `${reactId}-label` : void 0;
  const isMulti = multiple === true;
  const indicator = selectionIndicator ?? (isMulti ? "checkbox" : "checkmark");
  const optionMap = React.useMemo(() => buildOptionMap(options), [options]);
  const closeReasonRef = React.useRef(void 0);
  const openRef = React.useRef(rest.open ?? rest.defaultOpen ?? false);
  const anchorRef = React.useRef(null);
  const ctx = React.useMemo(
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
      closeReasonRef
    }),
    [size, isInvalid, labelId, ariaLabel, ariaLabelledBy, isMulti, indicator, selectionIndicatorAlign, optionMap, seamless, fullWidth]
  );
  const tree = /* @__PURE__ */ jsx(
    Select$1.Root,
    {
      multiple,
      disabled,
      onValueChange: onValueChange ? (next, details) => onValueChange(next, details.event) : void 0,
      onOpenChange: (nextOpen, details) => {
        if (openRef.current !== nextOpen) {
          if (!nextOpen) closeReasonRef.current = details.reason;
          openRef.current = nextOpen;
        }
        onOpenChange?.(nextOpen, details);
      },
      ...rest,
      children
    }
  );
  return /* @__PURE__ */ jsx(SelectContext.Provider, { value: ctx, children: seamless ? (
    // Seamless bypasses FieldFrame so the trigger is the direct flex child of the Input wrapper.
    tree
  ) : /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      labelId,
      required: props.required,
      hideRequiredIndicator,
      tooltip,
      tooltipDescription,
      hint,
      error,
      isInvalid,
      showError,
      size,
      disabled,
      fullWidth,
      className: cn("", className),
      children: tree
    }
  ) });
}
var TRIGGER_TAG_SIZE = { sm: "sm", md: "md", lg: "md" };
function TriggerOption({ opt, value, size }) {
  const label = opt?.label ?? String(value);
  return /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-2", children: [
    opt?.leading ? /* @__PURE__ */ jsx(Slot2, { node: opt.leading, size }) : null,
    /* @__PURE__ */ jsx("span", { className: cn("truncate font-medium text-primary", opt?.supporting ? "max-w-[60%] shrink-0" : "min-w-0 flex-1"), children: label }),
    opt?.supporting ? /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate text-tertiary", children: opt.supporting }) : null
  ] });
}
function TriggerChips({ values, ctx }) {
  const row = useTagRow({ size: ctx.size, maxRows: ctx.maxRows, count: values.length, hasPills: values.length > 0 });
  return /* @__PURE__ */ jsx("span", { ref: row.ref, className: cn(row.className, "min-w-0"), style: row.style, children: values.map((val) => {
    const opt = ctx.optionMap.get(String(val));
    return (
      // Tag's default one-line pill at its natural width — the ROW absorbs the overflow.
      // The option's `leading` node goes through Tag's OWN slot (not a hand-rolled wrapper),
      // so the pill's leading pad, gap and bare-`<svg>` cap come from one place — identical
      // to a standalone <Tag> and to Combobox's chip.
      /* @__PURE__ */ jsx(Tag, { size: TRIGGER_TAG_SIZE[ctx.size], leading: opt?.leading, className: "shrink-0", children: opt?.label ?? String(val) }, String(val))
    );
  }) });
}
function renderTriggerValue(v, c) {
  if (!c.multiple) {
    if (v == null || v === "") return /* @__PURE__ */ jsx("span", { className: "text-quaternary", children: c.placeholder });
    return /* @__PURE__ */ jsx(TriggerOption, { opt: c.optionMap.get(String(v)), value: v, size: c.size });
  }
  const values = Array.isArray(v) ? v : [];
  if (values.length === 0) return /* @__PURE__ */ jsx("span", { className: "text-quaternary", children: c.placeholder });
  if (c.display === "tags") {
    return /* @__PURE__ */ jsx(TriggerChips, { values, ctx: c });
  }
  return /* @__PURE__ */ jsx(MultiValueCount, { count: values.length, supportingText: c.supportingText });
}
function SelectTrigger(props) {
  const t = useLabels("select", SELECT_LABELS, props.labels);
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
  const sizingCandidates = React.useMemo(() => {
    if (fullWidth || multiple || optionMap.size === 0) return [];
    const labels = [...optionMap.values()].map((o) => o.label).filter((l) => typeof l === "string");
    return placeholder ? [...labels, placeholder] : labels;
  }, [fullWidth, multiple, optionMap, placeholder]);
  const triggerClass = cn(
    "group inline-flex cursor-pointer items-center justify-between text-primary select-none",
    "data-[placeholder]:text-quaternary",
    seamless ? (
      // Flush inside an Input add-on: drop the box structurally (a focus ring can't be cancelled
      // by an override) and keep the bar geometry, since there is no FieldShell around it here.
      cn(
        multiple && display === "tags" ? SHELL_SIZE[size] : BAR_SIZE[size],
        size === "sm" && LISTBOX_PX_SM,
        "transition-all duration-100 ease-linear",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        SEAMLESS_CONTROL,
        slot ? "outline-hidden" : "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
      )
    ) : (
      // Inside a FieldShell: the SHELL owns the box, the padding, the height and the disabled
      // fade, so the trigger is a bare, boxless click target that fills it. It must NOT carry
      // `opacity-50` itself — a child's opacity composites ABOVE the parent's inset outline and
      // would wash the focus edge (see the NumberInput stepper regression).
      //
      // `gap-2` is NOT decoration: the old boxed trigger inherited it from BAR_SIZE, so dropping
      // the box also dropped 8px between the value and the chevron and silently widened the pill
      // row (232 → 240px, re-flowing every multi-select tag layout).
      cn("min-w-0 flex-1 self-stretch bg-transparent outline-none", size === "sm" ? "gap-1.5" : "gap-2")
    )
  );
  const sized = sizingCandidates.length > 0;
  const valueFill = sized ? INTRINSIC_CELL : "min-w-0 flex-1";
  const value = useRenderFn ? /* @__PURE__ */ jsx(Select$1.Value, { className: cn(valueFill, "text-left"), placeholder, children: (v) => renderTriggerValue(v, { multiple, display, optionMap, size, placeholder, supportingText, maxRows }) }) : (
    // UUI select.tsx: the selected label is `font-medium text-primary`; the placeholder
    // stays 400 (`text-placeholder`).
    /* @__PURE__ */ jsx(Select$1.Value, { className: cn(valueFill, "truncate text-left font-medium group-data-[placeholder]:font-normal"), placeholder })
  );
  const trigger = /* @__PURE__ */ jsxs(
    Select$1.Trigger,
    {
      "aria-invalid": invalid || void 0,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy ?? labelId,
      className: triggerClass,
      ...rest,
      children: [
        sized ? /* @__PURE__ */ jsxs("span", { className: INTRINSIC_STACK, children: [
          value,
          /* @__PURE__ */ jsx(IntrinsicWidth, { candidates: sizingCandidates, className: "font-medium" })
        ] }) : value,
        /* @__PURE__ */ jsx(Select$1.Icon, { className: cn("ml-2 inline-flex shrink-0 text-fg-quaternary", CHEVRON[size]), children: /* @__PURE__ */ jsx(ChevronDownIcon, {}) })
      ]
    }
  );
  if (seamless) return trigger;
  return /* @__PURE__ */ jsx(
    FieldShell,
    {
      boxRef: anchorRef,
      size,
      fluid: multiple && display === "tags",
      invalid,
      leading,
      trailing,
      leadingAddon,
      trailingAddon,
      className: cn(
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
      ),
      onMouseDown: (event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        event.currentTarget.querySelector("[data-popup-open], button")?.click();
      },
      children: trigger
    }
  );
}
var POPUP_MAX_H = { sm: "14rem", md: "16rem", lg: "20rem" };
function SelectContent(props) {
  const { children, empty, footer, className } = props;
  const { size, closeReasonRef, seamless, anchorRef } = useSelectContext();
  return /* @__PURE__ */ jsx(Select$1.Portal, { children: /* @__PURE__ */ jsx(
    Select$1.Positioner,
    {
      anchor: seamless ? void 0 : anchorRef,
      side: "bottom",
      align: "start",
      sideOffset: 4,
      alignItemWithTrigger: false,
      className: "z-50 outline-none",
      children: /* @__PURE__ */ jsxs(
        Select$1.Popup,
        {
          finalFocus: () => !NO_RETURN_FOCUS.has(closeReasonRef.current ?? "none"),
          className: cn(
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
          ),
          children: [
            /* @__PURE__ */ jsxs(PopupScrollViewport, { max: `min(var(--available-height), ${POPUP_MAX_H[size]})`, children: [
              /* @__PURE__ */ jsx(Select$1.List, { children }),
              empty
            ] }),
            footer
          ]
        }
      )
    }
  ) });
}
var ITEM_SIZE = {
  sm: "min-h-9 px-2 py-1.5 gap-1.5 text-sm",
  md: "min-h-9 px-2.5 py-2 gap-2 text-sm",
  lg: "min-h-10 px-3 py-2 gap-2 text-md"
};
var ITEM_TEXT_GAP = { sm: "gap-x-1.5", md: "gap-x-2", lg: "gap-x-2" };
function SelectItem(props) {
  const { value, leading, supporting, trailing, children, className, ...rest } = props;
  const { size, indicator, indicatorAlign, optionMap } = useSelectContext();
  const opt = optionMap.get(value);
  const rLeading = leading ?? opt?.leading;
  const rSupporting = supporting ?? opt?.supporting;
  const rTrailing = trailing ?? opt?.trailing;
  const isCheckbox = indicator === "checkbox";
  const checkboxLeft = indicatorAlign === "left";
  return /* @__PURE__ */ jsxs(
    Select$1.Item,
    {
      value,
      className: cn(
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
      ),
      ...rest,
      children: [
        isCheckbox && checkboxLeft ? /* @__PURE__ */ jsx(SelectItemCheckbox, { size }) : null,
        rLeading ? /* @__PURE__ */ jsx(Slot2, { node: rLeading, size }) : null,
        /* @__PURE__ */ jsxs("span", { className: cn("flex min-w-0 flex-1 flex-wrap items-baseline", ITEM_TEXT_GAP[size]), children: [
          /* @__PURE__ */ jsx(Select$1.ItemText, { className: "truncate font-medium whitespace-nowrap text-primary", children }),
          rSupporting ? /* @__PURE__ */ jsx("span", { className: "truncate whitespace-nowrap text-tertiary", children: rSupporting }) : null
        ] }),
        rTrailing ? /* @__PURE__ */ jsx(Slot2, { node: rTrailing, size, className: "ml-auto" }) : null,
        !isCheckbox ? /* @__PURE__ */ jsx(Select$1.ItemIndicator, { className: cn("inline-flex shrink-0 text-brand-secondary", !rTrailing && "ml-auto", CONTROL_ICON[size]), children: /* @__PURE__ */ jsx(CheckIcon, {}) }) : null,
        isCheckbox && !checkboxLeft ? /* @__PURE__ */ jsx(SelectItemCheckbox, { size, className: cn(!rTrailing && "ml-auto") }) : null
      ]
    }
  );
}
function SelectGroup(props) {
  const { className, ...rest } = props;
  return /* @__PURE__ */ jsx(Select$1.Group, { className: cn("py-1", className), ...rest });
}
function SelectGroupLabel(props) {
  const { className, ...rest } = props;
  return /* @__PURE__ */ jsx(Select$1.GroupLabel, { className: cn("px-2 py-1.5 text-sm font-medium text-tertiary", className), ...rest });
}
function SelectFlat(props) {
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
  const isEmpty = React.useMemo(() => buildOptionMap(options).size === 0, [options]);
  return (
    // `fullWidth` is a COLUMN concern only (via SelectRoot → FieldFrame, like every other Field
    // control); the trigger box has no width of its own and fills whatever the column is.
    /* @__PURE__ */ jsxs(SelectRoot, { options, fullWidth, ...rootProps, children: [
      /* @__PURE__ */ jsx(
        SelectTrigger,
        {
          placeholder,
          labels,
          display,
          supportingText,
          maxRows,
          leading,
          trailing,
          leadingAddon,
          trailingAddon
        }
      ),
      /* @__PURE__ */ jsx(
        SelectContent,
        {
          empty: isEmpty && emptyMessage ? /* @__PURE__ */ jsx("div", { className: "px-2.5 py-6 text-center text-sm text-tertiary", children: emptyMessage }) : null,
          footer: /* @__PURE__ */ jsx(ListboxFooter, { meta, actions, size }),
          children: mapOptions(options, {
            item: (opt) => /* @__PURE__ */ jsx(SelectItem, { value: opt.value, disabled: opt.disabled, children: opt.label ?? opt.value }, opt.value),
            group: (label, groupChildren) => /* @__PURE__ */ jsxs(SelectGroup, { children: [
              /* @__PURE__ */ jsx(SelectGroupLabel, { children: label }),
              groupChildren
            ] }, label)
          })
        }
      )
    ] })
  );
}
SelectFlat.displayName = "Select";
SelectRoot.displayName = "SelectRoot";
SelectTrigger.displayName = "SelectTrigger";
SelectContent.displayName = "SelectContent";
SelectItem.displayName = "SelectItem";
SelectGroup.displayName = "SelectGroup";
SelectGroupLabel.displayName = "SelectGroupLabel";
var Select = SelectFlat;

export { Select };
//# sourceMappingURL=chunk-CVCS5G3E.js.map
//# sourceMappingURL=chunk-CVCS5G3E.js.map