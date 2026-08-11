import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLabels } from "../../lib/labels";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { useTagRow } from "../field/tag-row";
import { Tag } from "../tag/Tag";

import { TAG_INPUT_LABELS } from "./labels";
import { TAG_PILL_FOCUS_RING, TAG_SHELL_PL_WITH_TAGS, type TagInputBaseProps, type TagInputSize, useTagInput } from "./tag-input-shared";

export type { TagInputSeparator, TagInputSize } from "./tag-input-shared";
export type TagInputProps = TagInputBaseProps;

// Pills follow the field size but cap at md (UUI downshifts lg→md inside the field).
const PILL_SIZE: Record<TagInputSize, "sm" | "md"> = { sm: "sm", md: "md", lg: "md" };

/** Tag input with removable pills rendered INSIDE the field, before the caret.
 *  Type + Enter/comma to add; Backspace/ArrowLeft on an empty draft focuses the
 *  last pill (UUI roving model) — Delete/Backspace then removes it, ArrowRight
 *  returns to the input. */
export function TagInput(props: TagInputProps) {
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
    className,
  } = props;

  const { tags, draft, setDraft, removeTag, handleKeyDown, handlePaste, inputRef, pillGroupRef, getPillProps } = useTagInput(props);

  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const hasTags = tags.length > 0;
  // The wrap-vs-scroll decision — one shared contract with Select/Combobox (`field/tag-row.tsx`):
  // unset = pills wrap and the field auto-resizes · `={1}` = one sideways-scrolling line ·
  // `={n>1}` = wrap into n rows, then scroll vertically. `scrollbar: "thin"` because this row is a
  // plain container with the height for a real bar (an in-trigger row gets the fade alone).
  const row = useTagRow({ size, maxRows, count: tags.length, hasPills: hasTags, scrollbar: "thin" });

  const focusInput = () => inputRef.current?.focus();

  const content = (
    <>
      {tags.map((tag, i) => (
        <Tag
          key={`${tag}-${i}`}
          size={PILL_SIZE[size]}
          disabled={disabled}
          removeExcludeFromTabOrder
          onRemove={() => removeTag(i)}
          // Pills keep Tag's default one-line pill (no wrap, no truncate) — the ROW owns the
          // overflow: `shrink-0` holds each pill at its natural width so an over-long tag is
          // reached by scrolling the row, never by squeezing the pill or escaping the border.
          className={cn(TAG_PILL_FOCUS_RING, "shrink-0")}
          {...getPillProps(i)}
        >
          {tag}
        </Tag>
      ))}

      <Field.Control
        ref={inputRef}
        id={id}
        value={draft}
        disabled={disabled}
        placeholder={tags.length === 0 ? placeholder : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        className="min-w-[4rem] flex-1 bg-transparent text-primary outline-none placeholder:text-quaternary disabled:cursor-not-allowed"
      />

      {name ? tags.map((tag, i) => <input key={`hidden-${tag}-${i}`} type="hidden" name={name} value={tag} />) : null}
    </>
  );

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      required={required}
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
      {/* Chrome on a static outer box (its ring is never masked); the inner row is the scroll
          region — wrapping and auto-resizing while uncapped, one sideways line at `maxRows={1}`,
          vertically capped above that. Clicking the box or the row's padding focuses the caret. */}
      <FieldShell
        ref={pillGroupRef}
        size={size}
        // `min-h`: the pill row wraps and grows unless `maxRows` caps it.
        fluid
        invalid={isInvalid}
        disabled={disabled}
        leading={leading}
        trailing={trailing}
        leadingAddon={leadingAddon}
        trailingAddon={trailingAddon}
        // UUI left-tightens the shell once pills are present so the first pill sits 8/8/10px from
        // the edge. Composed AFTER the shell's own px via cn(), so the pl wins.
        className={cn(hasTags && TAG_SHELL_PL_WITH_TAGS[size])}
        onMouseDown={(e) => {
          if (e.target !== e.currentTarget && e.target !== row.rowRef.current) return;
          e.preventDefault();
          focusInput();
        }}
      >
        <div ref={row.ref} className={cn(row.className, "w-full")} style={row.style}>
          {content}
        </div>
      </FieldShell>
    </FieldFrame>
  );
}
