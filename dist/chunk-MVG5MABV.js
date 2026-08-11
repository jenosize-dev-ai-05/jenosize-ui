import { TAG_INPUT_LABELS, useTagInput, TAG_PILL_FOCUS_RING } from './chunk-QHH6AUR3.js';
import { Tag } from './chunk-LYXPJERB.js';
import { useTagRow } from './chunk-6H4LNWQ7.js';
import { FieldShell } from './chunk-X2VMIBK5.js';
import { useFieldValidity, FieldFrame } from './chunk-5KSD4WKN.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-RJTVCA62.js';
import { Field } from '@base-ui/react/field';
import 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var PILL_SIZE = { sm: "sm", md: "md", lg: "md" };
function TagInputOuter(props) {
  const t = useLabels("tagInput", TAG_INPUT_LABELS, props.labels);
  const {
    size = "md",
    placeholder = t.placeholder,
    labels: _labels,
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    required = false,
    hideRequiredIndicator = false,
    disabled = false,
    fullWidth = true,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    maxRows,
    name,
    id,
    className
  } = props;
  const { tags, draft, setDraft, removeTag, handleKeyDown, handlePaste, inputRef, pillGroupRef, getPillProps } = useTagInput(props);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const row = useTagRow({ size, maxRows, count: tags.length, hasPills: tags.length > 0, scrollbar: "thin", padY: false });
  return /* @__PURE__ */ jsxs(
    FieldFrame,
    {
      label,
      tooltip,
      tooltipDescription,
      required,
      hideRequiredIndicator,
      hint: tags.length === 0 ? hint : void 0,
      error,
      isInvalid,
      showError,
      size,
      disabled,
      fullWidth,
      className,
      children: [
        /* @__PURE__ */ jsxs(
          FieldShell,
          {
            size,
            invalid: isInvalid,
            disabled,
            leading,
            trailing,
            leadingAddon,
            trailingAddon,
            children: [
              /* @__PURE__ */ jsx(
                Field.Control,
                {
                  ref: inputRef,
                  id,
                  value: draft,
                  disabled,
                  placeholder,
                  onChange: (e) => setDraft(e.target.value),
                  onKeyDown: handleKeyDown,
                  onPaste: handlePaste,
                  className: "min-w-0 flex-1 bg-transparent text-primary outline-none placeholder:text-quaternary disabled:cursor-not-allowed"
                }
              ),
              name ? tags.map((tag, i) => /* @__PURE__ */ jsx("input", { type: "hidden", name, value: tag }, `hidden-${tag}-${i}`)) : null
            ]
          }
        ),
        tags.length > 0 ? /* @__PURE__ */ jsx(
          "div",
          {
            ref: (el) => {
              row.ref(el);
              pillGroupRef.current = el;
            },
            className: cn(row.className, size !== "sm" && "mt-0.5"),
            style: row.style,
            children: tags.map((tag, i) => /* @__PURE__ */ jsx(
              Tag,
              {
                size: PILL_SIZE[size],
                disabled,
                removeExcludeFromTabOrder: true,
                onRemove: () => removeTag(i),
                className: cn(TAG_PILL_FOCUS_RING, "shrink-0"),
                ...getPillProps(i),
                children: tag
              },
              `${tag}-${i}`
            ))
          }
        ) : null
      ]
    }
  );
}

export { TagInputOuter };
//# sourceMappingURL=chunk-MVG5MABV.js.map
//# sourceMappingURL=chunk-MVG5MABV.js.map