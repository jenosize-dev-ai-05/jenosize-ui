import { Tag } from './chunk-L7Z6XGBU.js';
import { useTagRow } from './chunk-VDFWWWLL.js';
import { FieldShell } from './chunk-A4YPUS6C.js';
import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import { CONTROL_TEXT, CONTROL_RADIUS, useFieldValidity, FieldFrame } from './chunk-VIKV25VP.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZJIY642R.js';
import { Field } from '@base-ui/react/field';
import * as React from 'react';
import { jsxs, Fragment, jsx } from 'react/jsx-runtime';

// src/components/tag-input/labels.ts
var TAG_INPUT_LABELS = {
  /** Default behind the `placeholder` prop — the caller's own prop still wins. */
  placeholder: "Add tag\u2026"
};
var SEPARATOR = {
  enter: { key: "Enter", paste: "\n" },
  comma: { key: ",", paste: "," },
  semicolon: { key: ";", paste: ";" },
  space: { key: " ", paste: " " },
  tab: { key: "Tab", paste: "	" }
};
var DEFAULT_SEPARATORS = ["enter", "comma"];
({
  sm: `min-h-9 px-3 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `min-h-10 px-3 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `min-h-11 px-3.5 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`
});
var TAG_SHELL_PL_WITH_TAGS = { sm: "pl-2", md: "pl-2", lg: "pl-2.5" };
var TAG_PILL_FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";
function escapeRegExp(s) {
  return s.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}
function useTagInput(opts) {
  const { value, defaultValue, onValueChange, onTagAdded, onTagRemoved, max, disabled, accept } = opts;
  const separators = opts.separators ?? DEFAULT_SEPARATORS;
  const byKey = React.useMemo(() => new Map(separators.map((s) => [SEPARATOR[s].key, s])), [separators]);
  const allowDuplicates = opts.allowDuplicates ?? false;
  const isControlled = value !== void 0;
  const [internal, setInternal] = React.useState(defaultValue ?? []);
  const tags = isControlled ? value : internal;
  const [draft, setDraft] = React.useState("");
  const commit = React.useCallback(
    (next) => {
      if (!isControlled) setInternal(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange]
  );
  const accepts = React.useCallback(
    (list, tag) => {
      if (!tag) return false;
      if (max != null && list.length >= max) return false;
      if (!allowDuplicates && list.includes(tag)) return false;
      return !(accept && !accept(tag));
    },
    [max, allowDuplicates, accept]
  );
  const addTag = React.useCallback(
    (raw) => {
      const t = raw.trim();
      if (!accepts(tags, t)) return false;
      commit([...tags, t]);
      onTagAdded?.(t);
      setDraft("");
      return true;
    },
    [tags, accepts, commit, onTagAdded]
  );
  const removeTag = React.useCallback(
    (index) => {
      const removed = tags[index];
      if (removed === void 0) return;
      commit(tags.filter((_, i) => i !== index));
      onTagRemoved?.(removed);
    },
    [tags, commit, onTagRemoved]
  );
  const inputRef = React.useRef(null);
  const pillGroupRef = React.useRef(null);
  const pendingFocus = React.useRef(null);
  const pillEls = React.useCallback(() => [...pillGroupRef.current?.querySelectorAll("[data-tag-pill]") ?? []], []);
  useIsomorphicLayoutEffect(() => {
    if (pendingFocus.current == null) return;
    const slot = pendingFocus.current;
    pendingFocus.current = null;
    const els = pillEls();
    const target = els.length > 0 ? els[Math.min(slot, els.length - 1)] : void 0;
    (target ?? inputRef.current)?.focus();
  }, [tags, pillEls]);
  const focusLastPill = React.useCallback(() => {
    pillEls().at(-1)?.focus();
  }, [pillEls]);
  const handleKeyDown = React.useCallback(
    (e) => {
      if (disabled) return;
      const sep = byKey.get(e.key);
      if (sep === "tab") {
        if (addTag(draft)) e.preventDefault();
        return;
      }
      if (sep) {
        e.preventDefault();
        addTag(draft);
        return;
      }
      const el = e.currentTarget;
      const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
      const rovesToPills = tags.length > 0 && atStart && (e.key === "ArrowLeft" || e.key === "Backspace" && draft === "");
      if (rovesToPills) {
        e.preventDefault();
        focusLastPill();
      }
    },
    [disabled, byKey, draft, tags.length, addTag, focusLastPill]
  );
  const getPillProps = React.useCallback(
    (index) => ({
      tabIndex: -1,
      "data-tag-pill": "",
      onKeyDown: (e) => {
        if (disabled || e.target !== e.currentTarget) return;
        switch (e.key) {
          case "Backspace":
          case "Delete": {
            e.preventDefault();
            pendingFocus.current = index;
            removeTag(index);
            break;
          }
          case "ArrowLeft": {
            e.preventDefault();
            pillEls()[Math.max(0, index - 1)]?.focus();
            break;
          }
          case "ArrowRight": {
            e.preventDefault();
            const els = pillEls();
            if (index < els.length - 1) els[index + 1]?.focus();
            else inputRef.current?.focus();
            break;
          }
        }
      }
    }),
    [disabled, removeTag, pillEls]
  );
  const handlePaste = React.useCallback(
    (e) => {
      if (separators.length === 0) return;
      const re = new RegExp(`[${separators.map((s) => escapeRegExp(SEPARATOR[s].paste)).join("")}]`);
      const text = e.clipboardData.getData("text");
      if (!re.test(text)) return;
      e.preventDefault();
      let next = tags;
      const added = [];
      for (const part of text.split(re)) {
        const t = part.trim();
        if (accepts(next, t)) {
          next = [...next, t];
          added.push(t);
        }
      }
      if (next !== tags) commit(next);
      for (const t of added) onTagAdded?.(t);
      setDraft("");
    },
    [separators, tags, accepts, commit, onTagAdded]
  );
  return { tags, draft, setDraft, addTag, removeTag, handleKeyDown, handlePaste, inputRef, pillGroupRef, getPillProps };
}
var PILL_SIZE = { sm: "sm", md: "md", lg: "md" };
function TagInput(props) {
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
  const hasTags = tags.length > 0;
  const row = useTagRow({ size, maxRows, count: tags.length, hasPills: hasTags, scrollbar: "thin" });
  const focusInput = () => inputRef.current?.focus();
  const content = /* @__PURE__ */ jsxs(Fragment, { children: [
    tags.map((tag, i) => /* @__PURE__ */ jsx(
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
    )),
    /* @__PURE__ */ jsx(
      Field.Control,
      {
        ref: inputRef,
        id,
        value: draft,
        disabled,
        placeholder: tags.length === 0 ? placeholder : void 0,
        onChange: (e) => setDraft(e.target.value),
        onKeyDown: handleKeyDown,
        onPaste: handlePaste,
        className: "min-w-[4rem] flex-1 bg-transparent text-primary outline-none placeholder:text-quaternary disabled:cursor-not-allowed"
      }
    ),
    name ? tags.map((tag, i) => /* @__PURE__ */ jsx("input", { type: "hidden", name, value: tag }, `hidden-${tag}-${i}`)) : null
  ] });
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      tooltip,
      tooltipDescription,
      required,
      hideRequiredIndicator,
      hint,
      error,
      isInvalid,
      showError,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsx(
        FieldShell,
        {
          ref: pillGroupRef,
          size,
          fluid: true,
          invalid: isInvalid,
          disabled,
          leading,
          trailing,
          leadingAddon,
          trailingAddon,
          className: cn(hasTags && TAG_SHELL_PL_WITH_TAGS[size]),
          onMouseDown: (e) => {
            if (e.target !== e.currentTarget && e.target !== row.rowRef.current) return;
            e.preventDefault();
            focusInput();
          },
          children: /* @__PURE__ */ jsx("div", { ref: row.ref, className: cn(row.className, "w-full"), style: row.style, children: content })
        }
      )
    }
  );
}

export { TAG_INPUT_LABELS, TAG_PILL_FOCUS_RING, TagInput, useTagInput };
//# sourceMappingURL=chunk-MDKVYC6R.js.map
//# sourceMappingURL=chunk-MDKVYC6R.js.map