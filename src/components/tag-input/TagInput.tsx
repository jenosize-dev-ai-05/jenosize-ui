import { Field } from "@base-ui/react/field";

import { cn } from "../../lib/cn";
import { FieldFrame, useFieldValidity } from "../field/field";
import { Tag } from "../tag/Tag";

import {
  TAG_GAP_CLASS,
  TAG_PILL_FOCUS_RING,
  TAG_ROW_GAP,
  TAG_ROW_PAD_Y,
  TAG_SHELL_PL_WITH_TAGS,
  TAG_SHELL_SIZE,
  tagShellPy,
  type TagInputBaseProps,
  type TagInputSize,
  useTagInput,
  useTagRowCap,
} from "./tag-input-shared";

export type { TagInputSize } from "./tag-input-shared";
export type TagInputProps = TagInputBaseProps;

// Pills follow the field size but cap at md (UUI downshifts lg→md inside the field).
const PILL_SIZE: Record<TagInputSize, "sm" | "md"> = { sm: "sm", md: "md", lg: "md" };

/** Tag input with removable pills rendered INSIDE the field, before the caret.
 *  Type + Enter/comma to add; Backspace/ArrowLeft on an empty draft focuses the
 *  last pill (UUI roving model) — Delete/Backspace then removes it, ArrowRight
 *  returns to the input. */
export function TagInput(props: TagInputProps) {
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
  const hasTags = tags.length > 0;
  // Content-row vertical padding totals sm 12 / md 16 / lg 20 px (TAG_ROW_PAD_Y) with pills present.
  const { ref: shellRef, style: capStyle, scrollable } = useTagRowCap(maxRows, tags.length, TAG_ROW_GAP[size], TAG_ROW_PAD_Y[size]);

  const focusInput = () => inputRef.current?.focus();

  // Box chrome (ring / height / h-padding / radius) — never masked, so the border stays crisp.
  // UUI left-tightens to pl-2 (lg pl-2.5) once pills are present.
  const boxChrome = cn(
    "bg-bg font-sans text-fg shadow-xs ring-1 transition-shadow duration-100 ease-linear ring-inset focus-within:ring-2",
    TAG_SHELL_SIZE[size],
    hasTags && TAG_SHELL_PL_WITH_TAGS[size],
    isInvalid ? "ring-border-error focus-within:ring-ring-error" : "ring-border-strong focus-within:ring-ring",
    disabled && "cursor-not-allowed opacity-50"
  );
  // The flex-wrap row that holds the pills + caret (and, when maxRows nests it, the scroll region).
  const contentRow = cn("flex w-full flex-wrap items-center", tagShellPy(size, hasTags), TAG_GAP_CLASS[size]);

  const content = (
    <>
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

      <Field.Control
        ref={inputRef}
        id={id}
        value={draft}
        disabled={disabled}
        placeholder={tags.length === 0 ? placeholder : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        className="min-w-[4rem] flex-1 bg-transparent text-fg outline-none placeholder:text-fg-subtle disabled:cursor-not-allowed"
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
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      {maxRows == null ? (
        // Flat: chrome + content on one element (no scroll, so masking the border is a non-issue).
        <div
          ref={pillGroupRef}
          className={cn(boxChrome, contentRow)}
          onMouseDown={(e) => {
            if (e.target !== e.currentTarget) return;
            e.preventDefault();
            focusInput();
          }}
        >
          {content}
        </div>
      ) : (
        // Nested: chrome on a static outer box (border never masked); the inner content row is the
        // scroll region carrying the maxHeight cap + fade mask. items-start only while overflowing.
        <div
          ref={pillGroupRef}
          className={cn(boxChrome, "flex w-full items-center")}
          onMouseDown={(e) => {
            if (e.target !== e.currentTarget && e.target !== shellRef.current) return;
            e.preventDefault();
            focusInput();
          }}
        >
          <div ref={shellRef} className={cn(contentRow, "scrollbar-thin overflow-y-auto overscroll-contain", scrollable && "items-start")} style={capStyle}>
            {content}
          </div>
        </div>
      )}
    </FieldFrame>
  );
}
