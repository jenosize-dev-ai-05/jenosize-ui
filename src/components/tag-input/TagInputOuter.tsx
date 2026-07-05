import { Field } from "@base-ui/react/field";

import { cn } from "../../lib/cn";
import { CONTROL_RADIUS, CONTROL_TEXT } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { Tag } from "../tag/Tag";

import { TAG_PILL_FOCUS_RING, type TagInputBaseProps, type TagInputSize, useTagInput, useTagRowCap } from "./tag-input-shared";

export type TagInputOuterProps = TagInputBaseProps;

// Single-line field shell (pills live in a separate block below), mirroring Input.
const SIZE: Record<TagInputSize, string> = {
  sm: `h-9 px-3 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `h-10 px-3 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `h-11 px-3.5 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};

// Pills follow the field size but cap at md (matches TagInput's inner downshift).
const PILL_SIZE: Record<TagInputSize, "sm" | "md"> = { sm: "sm", md: "md", lg: "md" };

/** Tag input with removable pills rendered in a block BELOW the field.
 *  Type + Enter/comma to add; Backspace/ArrowLeft on an empty draft focuses the
 *  last pill (UUI roving model) — Delete/Backspace then removes it, ArrowRight
 *  returns to the input. */
export function TagInputOuter(props: TagInputOuterProps) {
  const {
    size = "md",
    placeholder = "Add tag…",
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    required = false,
    disabled = false,
    fullWidth = false,
    maxRows,
    name,
    id,
    className,
  } = props;

  const { tags, draft, setDraft, removeTag, handleKeyDown, handlePaste, inputRef, pillGroupRef, getPillProps } = useTagInput(props);

  const { isInvalid, showError } = useFieldValidity(invalid, error);
  // Pill block is "flex flex-wrap gap-1.5" (6px gap, UUI TagList) with no vertical padding.
  const { ref: pillsRef, style: capStyle } = useTagRowCap(maxRows, tags.length, 6, 0);

  const shell = cn(
    "flex w-full items-center bg-bg font-sans text-fg shadow-xs ring-1 transition-shadow duration-100 ease-linear ring-inset",
    "focus-within:ring-2",
    SIZE[size],
    isInvalid ? "ring-border-error focus-within:ring-ring-error" : "ring-border-strong focus-within:ring-ring",
    disabled && "cursor-not-allowed opacity-50"
  );

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      required={required}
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
      <div className={shell}>
        <Field.Control
          ref={inputRef}
          id={id}
          value={draft}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          className="min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-subtle disabled:cursor-not-allowed"
        />
        {name ? tags.map((tag, i) => <input key={`hidden-${tag}-${i}`} type="hidden" name={name} value={tag} />) : null}
      </div>

      {tags.length > 0 ? (
        <div
          ref={(el) => {
            pillsRef.current = el;
            pillGroupRef.current = el;
          }}
          // UUI's outer stack is gap-2 (8px) between field ↔ pill block at md/lg
          // (gap-1.5 at sm); FieldFrame's column is gap-1.5, so mt-0.5 tops it up.
          className={cn("flex flex-wrap gap-1.5", size !== "sm" && "mt-0.5", maxRows != null && "overflow-y-auto overscroll-contain scrollbar-thin")}
          style={capStyle}
        >
          {tags.map((tag, i) => (
            <Tag
              key={`${tag}-${i}`}
              size={PILL_SIZE[size]}
              disabled={disabled}
              removeExcludeFromTabOrder
              onRemove={() => removeTag(i)}
              className={TAG_PILL_FOCUS_RING}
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
