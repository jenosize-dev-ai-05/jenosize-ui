import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLabels } from "../../lib/labels";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { useTagRow } from "../field/tag-row";
import { Tag } from "../tag/Tag";

import { TAG_INPUT_LABELS } from "./labels";
import { TAG_PILL_FOCUS_RING, type TagInputBaseProps, type TagInputSize, useTagInput } from "./tag-input-shared";

export type TagInputOuterProps = TagInputBaseProps;

// Pills follow the field size but cap at md (matches TagInput's inner downshift).
const PILL_SIZE: Record<TagInputSize, "sm" | "md"> = { sm: "sm", md: "md", lg: "md" };

/** Tag input with removable pills rendered in a block BELOW the field.
 *  Type + Enter/comma to add; Backspace/ArrowLeft on an empty draft focuses the
 *  last pill (UUI roving model) — Delete/Backspace then removes it, ArrowRight
 *  returns to the input. */
export function TagInputOuter(props: TagInputOuterProps) {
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
  // Same `maxRows` contract as TagInput / Select / Combobox (`field/tag-row.tsx`). `padY: false` —
  // this block stands on its own below the field, so it has no shell to breathe inside.
  const row = useTagRow({ size, maxRows, count: tags.length, hasPills: tags.length > 0, scrollbar: "thin", padY: false });

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      // UUI input-tags-outer shows the hint only while there are no tags — once
      // pills exist the pill block replaces the helper line (error always shows).
      hint={tags.length === 0 ? hint : undefined}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      <FieldShell
        size={size}
        invalid={isInvalid}
        disabled={disabled}
        leading={leading}
        trailing={trailing}
        leadingAddon={leadingAddon}
        trailingAddon={trailingAddon}
      >
        <Field.Control
          ref={inputRef}
          id={id}
          value={draft}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          className="min-w-0 flex-1 bg-transparent text-primary outline-none placeholder:text-quaternary disabled:cursor-not-allowed"
        />
        {name ? tags.map((tag, i) => <input key={`hidden-${tag}-${i}`} type="hidden" name={name} value={tag} />) : null}
      </FieldShell>

      {tags.length > 0 ? (
        <div
          ref={(el) => {
            row.ref(el);
            pillGroupRef.current = el;
          }}
          // UUI's outer stack is gap-2 (8px) between field ↔ pill block at md/lg
          // (gap-1.5 at sm); FieldFrame's column is gap-1.5, so mt-0.5 tops it up.
          className={cn(row.className, size !== "sm" && "mt-0.5")}
          style={row.style}
        >
          {tags.map((tag, i) => (
            <Tag
              key={`${tag}-${i}`}
              size={PILL_SIZE[size]}
              disabled={disabled}
              removeExcludeFromTabOrder
              onRemove={() => removeTag(i)}
              // Same rule as the in-field pills (TagInput.tsx): Tag's default one-line pill at its
              // natural width — the block, not the pill, absorbs the overflow.
              className={cn(TAG_PILL_FOCUS_RING, "shrink-0")}
              {...getPillProps(i)}
            >
              {tag}
            </Tag>
          ))}
        </div>
      ) : null}
    </FieldFrame>
  );
}
