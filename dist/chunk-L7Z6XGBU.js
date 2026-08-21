import { tagSlotClass, tagLabelClass, tagContentClass, tagCloseClass, tagRootClass, TAG_SELECTED, tagCheckboxGlyphClass, tagCheckboxBoxClass } from './chunk-4P2NBLBW.js';
import { overflowBounded } from './chunk-DWKILXHE.js';
import { Slot } from './chunk-52IFGFTL.js';
import { XIcon, CheckIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZJIY642R.js';
import { warnNeedsName } from './chunk-SF3HCW4G.js';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import * as React from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

// src/components/tag/labels.ts
var TAG_LABELS = {
  /** Names the remove button after the tag it removes, so a row of five is five distinct names. */
  remove: (ctx) => `Remove ${ctx.label}`,
  /** The fallback when the tag's children are a node, which has no text to name it with. */
  removeGeneric: "Remove tag"
};
function TagCheckbox({ size }) {
  return /* @__PURE__ */ jsx("span", { "aria-hidden": "true", "data-tag-checkbox": true, className: tagCheckboxBoxClass(size), children: /* @__PURE__ */ jsx(CheckIcon, { className: tagCheckboxGlyphClass(size) }) });
}
function Tag(props) {
  const {
    children,
    size = "md",
    leading,
    trailing,
    onRemove,
    removeLabel,
    labels,
    removeExcludeFromTabOrder = false,
    disabled = false,
    overflow = "visible",
    className,
    ...rest
  } = props;
  const t = useLabels("tag", TAG_LABELS, labels);
  const label = removeLabel ?? (typeof children === "string" ? t.remove({ label: children }) : t.removeGeneric);
  const bounded = overflowBounded(overflow);
  return /* @__PURE__ */ jsxs(
    "span",
    {
      className: cn(
        // `cursor-default` FIRST so the disabled flag's `cursor-not-allowed`
        // (appended inside tagRootClass) wins the tailwind-merge.
        "cursor-default",
        tagRootClass(size, {
          withLeading: leading != null,
          withTrailing: trailing != null,
          withClose: !!onRemove,
          disabled,
          overflow
        }),
        className
      ),
      ...rest,
      children: [
        /* @__PURE__ */ jsxs("span", { className: tagContentClass(size, bounded), children: [
          leading != null ? /* @__PURE__ */ jsx(Slot, { className: tagSlotClass(size), children: leading }) : null,
          bounded ? /* @__PURE__ */ jsx("span", { className: tagLabelClass(overflow), children }) : children,
          trailing != null ? /* @__PURE__ */ jsx(Slot, { className: tagSlotClass(size), children: trailing }) : null
        ] }),
        onRemove ? /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "aria-label": label,
            disabled,
            tabIndex: removeExcludeFromTabOrder ? -1 : void 0,
            onClick: onRemove,
            className: tagCloseClass(size),
            children: /* @__PURE__ */ jsx(XIcon, {})
          }
        ) : null
      ]
    }
  );
}
Tag.displayName = "Tag";
var TagGroupContext = React.createContext({ size: "md", disabled: false, showCheck: true, overflow: "visible" });
function TagGroupRoot(props) {
  const {
    value,
    defaultValue,
    onValueChange,
    multiple = true,
    size = "md",
    disabled = false,
    showCheck = true,
    loopFocus = true,
    overflow = "visible",
    options,
    className,
    ...rest
  } = props;
  warnNeedsName("TagGroup", "aria-label" in rest || "aria-labelledby" in rest, "`aria-label` or `aria-labelledby`");
  const ctx = React.useMemo(() => ({ size, disabled, showCheck, overflow }), [size, disabled, showCheck, overflow]);
  const isControlled = value !== void 0;
  const [innerValue, setInnerValue] = React.useState(defaultValue ?? []);
  const currentValue = isControlled ? value : innerValue;
  const handleValueChange = (next) => {
    if (!multiple && next.length === 0) return;
    if (!isControlled) setInnerValue(next);
    onValueChange?.(next);
  };
  return /* @__PURE__ */ jsx(TagGroupContext.Provider, { value: ctx, children: /* @__PURE__ */ jsx(
    ToggleGroup,
    {
      value: currentValue,
      onValueChange: (groupValue) => handleValueChange(groupValue),
      multiple,
      disabled,
      loopFocus,
      className: cn("inline-flex flex-wrap items-center gap-2", className),
      ...rest,
      children: options?.map((o) => /* @__PURE__ */ jsx(
        TagGroupItem,
        {
          value: o.value,
          leading: o.leading,
          trailing: o.trailing,
          disabled: o.disabled,
          overflow: o.overflow,
          className: o.className,
          children: o.label
        },
        o.value
      ))
    }
  ) });
}
TagGroupRoot.displayName = "TagGroup";
function TagGroupItem(props) {
  const { value, children, leading, trailing, disabled = false, overflow, className } = props;
  const ctx = React.useContext(TagGroupContext);
  const isDisabled = ctx.disabled || disabled;
  const itemOverflow = overflow ?? ctx.overflow;
  const bounded = overflowBounded(itemOverflow);
  return /* @__PURE__ */ jsx(
    Toggle,
    {
      value,
      disabled: isDisabled,
      className: cn(
        // The pill stays neutral at every state (UUI): no hover, no selected tint,
        // no disabled dim — the persistent mini checkbox carries selection +
        // disabled feedback. The whole pill IS the toggle button, so `cursor-pointer`
        // covers all of it; kept FIRST so the disabled flag's `cursor-not-allowed`
        // (appended inside tagRootClass) wins the merge.
        "cursor-pointer",
        tagRootClass(ctx.size, {
          withCheckbox: ctx.showCheck,
          withLeading: leading != null,
          withTrailing: trailing != null,
          disabled: isDisabled,
          overflow: itemOverflow
        }),
        // House fallback: with the checkbox hidden, selection reads from the brand tint —
        // and, since the checkbox is also the sole carrier of the disabled dim, the pill
        // itself has to dim here (the UUI-faithful `showCheck` path keeps full color).
        !ctx.showCheck && cn(TAG_SELECTED, "data-[disabled]:opacity-50"),
        "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        className
      ),
      children: /* @__PURE__ */ jsxs("span", { className: tagContentClass(ctx.size, bounded), children: [
        ctx.showCheck ? /* @__PURE__ */ jsx(TagCheckbox, { size: ctx.size }) : null,
        leading != null ? /* @__PURE__ */ jsx(Slot, { className: tagSlotClass(ctx.size), children: leading }) : null,
        bounded ? /* @__PURE__ */ jsx("span", { className: tagLabelClass(itemOverflow), children }) : children,
        trailing != null ? /* @__PURE__ */ jsx(Slot, { className: tagSlotClass(ctx.size), children: trailing }) : null
      ] })
    }
  );
}
TagGroupItem.displayName = "TagGroupItem";
var TagGroup = TagGroupRoot;

export { Tag, TagGroup };
//# sourceMappingURL=chunk-L7Z6XGBU.js.map
//# sourceMappingURL=chunk-L7Z6XGBU.js.map