import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { Button } from "../button/Button";
import { CONTROL_RADIUS, CONTROL_TEXT } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";

export * from "./FileUploadTrigger";

export type FileInputSize = "sm" | "md" | "lg";

export interface FileInputProps {
  /** Control height/padding/text size. The trigger button matches the field size. @default "md" */
  size?: FileInputSize;
  /** Accepted file types (native `accept` attribute). */
  accept?: string;
  /** Allow selecting more than one file. @default false */
  multiple?: boolean;
  /** Fires with the selected files whenever the selection changes. */
  onFilesChange?: (files: File[]) => void;
  /** Shows a spinner in the field (e.g. while uploading) and sets `aria-busy`.
   *  Nothing is disabled — the field and trigger stay interactive (UUI). @default false */
  loading?: boolean;
  /** Label of the trailing trigger button. @default "Upload" */
  buttonLabel?: string;
  /** Text shown when nothing is selected. @default "Choose a file" */
  placeholder?: string;
  /** Visible label (`Field.Label`), auto-associated with the filename field. */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`, e.g. allowed types/size). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Marks the file input required for form submission. @default false */
  required?: boolean;
  /** Disables the field and the trigger. @default false */
  disabled?: boolean;
  /** Stretch to `w-full` of the container. @default false */
  fullWidth?: boolean;
  /** Name of the underlying `<input type="file">` (form integration). */
  name?: string;
  /** Id of the underlying `<input type="file">`. */
  id?: string;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// Filename segment = UUI InputBase wrapper inside an InputGroup with a trailing
// addon: the normal bar recipe, with the attached edge squared (`rounded-r-none`).
const SEGMENT_SIZE: Record<FileInputSize, string> = {
  sm: `h-9 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `h-10 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `h-11 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};

// Horizontal padding lives on the inner readOnly input (UUI InputBase pads the
// input itself), so the loading `pr-9` can swap the right padding cleanly.
const INPUT_PX: Record<FileInputSize, string> = {
  sm: "pl-3 pr-3",
  md: "pl-3 pr-3",
  lg: "pl-3.5 pr-3.5",
};

// UUI Button `in-data-input-wrapper:*` size overrides, mapped by height: UUI file
// input sm (40px = our md) uses Button sm in-group `px-3.5 py-2.5 text-sm gap-1` =
// our Button md's NATIVE geometry; UUI md (44px = our lg) uses Button md in-group
// `gap-1.5 px-4 text-md` = our Button lg's native geometry. Only our extrapolated
// sm (h-9) needs the in-group widening px-3 → px-3.5.
const TRIGGER_SIZE: Record<FileInputSize, string> = {
  sm: "px-3.5",
  md: "",
  lg: "",
};

// UUI Button in-group adaptation: flush attach (-ml-px + square left corners, incl.
// the gloss overlay's), flat shadow-xs (skeuomorphic is off inside groups), z-lift on
// focus so the outline paints over the segment ring, and `disabled:opacity-100`
// (the wrapper <span> fades once — UUI `in-data-input-wrapper:disabled:opacity-100`).
const TRIGGER_IN_GROUP = "-ml-px rounded-l-none before:rounded-l-none shadow-xs focus-visible:z-10 disabled:opacity-100";

/** UUI input-file loading glyph: 16px, two r=6.5 circles at stroke 1.5 — a static
 *  `opacity-30` track plus a spinning `10 40` dash arc — in `fg-quaternary`. */
function Spinner() {
  return (
    <svg
      fill="none"
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 right-3 z-20 size-4 -translate-y-1/2 text-fg-quaternary"
    >
      <circle className="stroke-current opacity-30" cx="8" cy="8" r="6.5" strokeWidth="1.5" />
      <circle className="origin-center animate-spin stroke-current" cx="8" cy="8" r="6.5" strokeWidth="1.5" strokeDasharray="10 40" strokeLinecap="round" />
    </svg>
  );
}

export function FileInput(props: FileInputProps) {
  const {
    size = "md",
    accept,
    multiple = false,
    onFilesChange,
    loading = false,
    buttonLabel = "Upload",
    placeholder = "Choose a file",
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    required = false,
    disabled = false,
    fullWidth = false,
    name,
    id,
    className,
  } = props;

  const inputRef = React.useRef<HTMLInputElement>(null);
  const [files, setFiles] = React.useState<File[]>([]);

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  const displayValue = files.length === 0 ? "" : files.length === 1 ? files[0]!.name : `${files.length} files selected`;

  function handleClick() {
    const node = inputRef.current;
    if (!node) return;
    // UUI: clear before opening so re-selecting the same file re-fires onChange.
    if (node.value) node.value = "";
    node.click();
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const list = e.target.files ? [...e.target.files] : [];
    setFiles(list);
    onFilesChange?.(list);
  }

  // The 2px focus ring + error recolor are scoped to THIS segment only (UUI puts the
  // ring-carrying group around the input) — trigger-button focus never rings the field.
  const segment = cn(
    "relative z-10 flex min-w-0 flex-1 items-center bg-bg font-sans text-fg shadow-xs ring-1 transition-shadow duration-100 ease-linear ring-inset",
    "rounded-r-none focus-within:ring-2",
    SEGMENT_SIZE[size],
    isInvalid ? "ring-border-error focus-within:ring-ring-error" : "ring-border-strong focus-within:ring-ring",
    disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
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
      <div data-input-wrapper="" className="flex w-full flex-row">
        <div className={segment}>
          {/* UUI renders a focusable readOnly InputBase: it takes tab focus, shows the
              filename/placeholder, and clicking anywhere in it opens the OS dialog. */}
          <Field.Control
            render={<input />}
            readOnly
            value={displayValue}
            placeholder={placeholder}
            onClick={disabled ? undefined : handleClick}
            aria-busy={loading || undefined}
            className={cn(
              "h-full w-full min-w-0 truncate bg-transparent outline-none placeholder:text-fg-subtle",
              INPUT_PX[size],
              loading && "pr-9",
              disabled ? "cursor-not-allowed" : "cursor-pointer"
            )}
          />
          {loading ? <Spinner /> : null}
        </div>

        {/* Trailing addon segment: a FULL-SIZE secondary Button attached flush.
            The wrapper fades once on disabled (UUI section group-disabled:opacity-50). */}
        <span className={cn("flex shrink-0", disabled && "opacity-50")}>
          <Button variant="secondary" size={size} disabled={disabled} onClick={handleClick} className={cn(TRIGGER_IN_GROUP, TRIGGER_SIZE[size])}>
            {buttonLabel}
          </Button>
        </span>

        {/* The real file input: keeps native dialog/accept/multiple/required/name form
            wiring. sr-only (not display:none) so native required validation can anchor. */}
        <input
          ref={inputRef}
          id={id}
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          required={required}
          disabled={disabled}
          onChange={handleChange}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />
      </div>
    </FieldFrame>
  );
}
