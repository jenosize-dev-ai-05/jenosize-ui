import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnNonNegativeInt } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FileTrigger } from "../file-trigger/FileTrigger";
import { UploadCloudIcon } from "../icons/core";

import { readDropContents, type EntryReader } from "./entries";
import { DROPZONE_LABELS, type DropzoneLabels } from "./labels";
import { GLYPH_BOX, bucketFiles, invalidAcceptEntries, type FileRejection } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Dropzone — a Field-framed drag-and-drop surface.                           */
/*                                                                            */
/*  Values ported from Untitled UI's `FileUploadDropZone` (MIT) — the rounded   */
/*  box, the 12px stack, the 100ms linear transition, the accept grammar and    */
/*  the size-before-type order. Three deliberate divergences, each because the  */
/*  reference's choice is a defect rather than a style:                        */
/*                                                                            */
/*   1. THE WHOLE SURFACE IS THE TARGET. Theirs is an inert `<div>` with no     */
/*      hover state and one ~100px text link inside a ~400px box. Ours is a     */
/*      real `<button>` — which also means "Click to upload" becomes a styled   */
/*      `<span>`, since a button inside a button is invalid HTML.              */
/*   2. A DEPTH COUNTER, not a boolean. `dragleave` fires whenever the pointer  */
/*      crosses onto a CHILD, so their unconditional `dragOut` flickers the     */
/*      ring on every internal boundary; they hide it by having almost no       */
/*      children. Ours has a hero tile and two text lines.                     */
/*   3. ONE reject channel with a reason union, not three callbacks that can    */
/*      all fire from a single drop.                                           */
/* -------------------------------------------------------------------------- */

export interface DropzoneProps extends Omit<useRender.ComponentProps<"button">, "children" | "onChange" | "color"> {
  /* ── what it accepts ─────────────────────────────────────────────── */

  /**
   * HTML `accept` grammar — `"image/*"`, `".pdf,image/*"`, `"application/pdf"`.
   *
   * Filters the picker dialog AND is re-checked on drop, because a drop bypasses the dialog
   * entirely. Dev-warns on an entry that can never match (`"pdf"` with no dot and no slash is the
   * one everybody writes).
   */
  accept?: string;
  /** Allow more than one file per drop/pick. @default true */
  multiple?: boolean;
  /** Largest accepted file, in bytes. Anything over rejects with reason `"size"`. */
  maxSize?: number;
  /** Total files allowed, counting the {@link fileCount} the caller already holds. */
  maxFiles?: number;
  /** How many files are already accepted, so {@link maxFiles} bounds the LIST and not one drop.
   *  @default 0 */
  fileCount?: number;
  /** Walk a dropped folder recursively. Pairs with `FileTrigger.acceptDirectory` for the picker
   *  path. With it off, a dropped folder rejects as `"directory"` rather than vanishing.
   *  @default false */
  acceptDirectory?: boolean;

  /* ── what it reports ─────────────────────────────────────────────── */

  /** Files that passed every rule. Named after the sibling `FileTrigger.onFilesChange`. */
  onFilesChange?: (files: File[]) => void;
  /** Everything that did not, each with exactly ONE reason. Fires with a non-empty array or not at
   *  all — never with `[]`. */
  onReject?: (rejections: readonly FileRejection[]) => void;

  /* ── the §6 frame contract, in full ──────────────────────────────── */

  /** Visible label (`Field.Label`), auto-associated with the surface. */
  label?: React.ReactNode;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text UNDER the surface (`Field.Description`) — "SVG, PNG, JPG or GIF (max 800×400px)".
   *  Hidden while an `error` shows. Placed under the field, not inside the box, so it sits exactly
   *  where every sibling Field control puts its hint. */
  hint?: React.ReactNode;
  /** Append a required `*` after the label. @default false */
  required?: boolean;
  /** Suppress the visual `*` while keeping `required` semantics. @default false */
  hideRequiredIndicator?: boolean;
  /** Error state: red edge and `aria-invalid`. A non-empty {@link error} implies it. @default false */
  invalid?: boolean;
  /** Error message (`Field.Error`). A non-empty value also implies {@link invalid}. */
  error?: string;
  /** Blocks click, keyboard AND drop, and reaches `Field.Root`. @default false */
  disabled?: boolean;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell). Bound it with a width in `className`.
   *  @default true */
  fullWidth?: boolean;
  /** Override the component's own copy — the upload prompt and the required suffix. `prompt` is the
   *  whole sentence, for a language that cannot keep the action first. Merges under
   *  `<JenosizeUIProvider labels={{ dropzone }}>`; see `docs/i18n-policy.md`. */
  labels?: DropzoneLabels;
  /** Layout/spacing only, merged via `cn()` onto the field column. Never restyles the surface. */
  className?: string;
}

/** INTERNAL escape hatch for the tests: swap the `webkitGetAsEntry` reader for a fake tree. Not a
 *  prop — a public seam here would be a second data channel into the same drop. */
interface InternalProps {
  _readEntry?: EntryReader;
}

/* ── Styling ─────────────────────────────────────────────────────────────── */

// `ring-1 ring-inset`, never `border` — a border grows the box 2px, which is the defect that
// deleted Badge's `modern`. `transition duration-100 ease-linear` is the reference's, and it is the
// only transition on this component (no motion library, nothing a screenshot samples moves).
const SURFACE =
  "group flex w-full cursor-pointer flex-col items-center gap-3 rounded-xl bg-primary px-6 py-4 text-center " +
  "ring-1 ring-secondary ring-inset transition duration-100 ease-linear " +
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

// Ours is a real button, so it owes a hover state the reference's inert `<div>` never had.
const SURFACE_IDLE = "hover:bg-secondary";

// The drag-over state has to OUT-READ that hover, or crossing into the box looks like nothing
// happened — hence a brand wash on top of the reference's 2px brand ring.
const SURFACE_DRAGGING = "bg-brand-primary ring-2 ring-brand";

// The reference reddens the hint only and leaves the edge gray. A field that shows an error message
// with no red edge fails our own States rule, so the ring goes too.
const SURFACE_INVALID = "ring-error_subtle";

const SURFACE_DISABLED = "cursor-not-allowed bg-secondary";

// The reference's `FeaturedIcon theme="modern"`, minus the `shadow-xs-skeuomorphic` (not a token of
// ours). `GLYPH_BOX` is the same 40px tile `FileTypeGlyph` uses — one recipe, one place.
const HERO_TILE = "flex items-center justify-center rounded-lg bg-primary ring-1 ring-primary ring-inset";

/* ── Component ───────────────────────────────────────────────────────────── */

export function Dropzone(props: DropzoneProps & InternalProps) {
  const {
    accept,
    multiple = true,
    maxSize,
    maxFiles,
    fileCount = 0,
    acceptDirectory = false,
    onFilesChange,
    onReject,
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    labels,
    className,
    render,
    _readEntry,
    ...rest
  } = props;

  const t = useLabels("dropzone", DROPZONE_LABELS, labels);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const [dragging, setDragging] = React.useState(false);

  // The surface is not a `Field.Control`, so Base UI's automatic `htmlFor` / `aria-describedby`
  // links have nothing to land on — the host wires them itself, exactly as Select / Combobox /
  // DateInput do for their own composite triggers.
  const labelId = React.useId();
  const textId = React.useId();
  const hintId = React.useId();
  const errorId = React.useId();

  // A COUNTER, not a boolean: `dragleave` fires on every child boundary the pointer crosses, so
  // `enter → true` / `leave → false` flickers the ring across the hero tile and both text lines.
  const depth = React.useRef(0);

  // A NEGATIVE `fileCount` is absorbed, not rejected: `maxFiles`'s room is `ceiling - fileCount`, so
  // it silently GRANTS extra room and the bound reads as broken with nothing in the console.
  warnNonNegativeInt("Dropzone", "fileCount", fileCount);

  // `accept` is OPEN_BY_DESIGN (a platform grammar), so the type cannot reject `"pdf"` — a warning
  // is the substitute guarantee. Absorbing it silently is exactly what the house rule forbids.
  React.useEffect(() => {
    if (!accept) return;
    const bad = invalidAcceptEntries(accept);
    if (bad.length > 0) {
      devWarn(
        `<Dropzone> \`accept\` entr${bad.length === 1 ? "y" : "ies"} ${bad.map((e) => `\`${e}\``).join(", ")} ` +
          `match nothing — an extension needs a leading dot (\`.pdf\`) and a MIME type needs a slash (\`application/pdf\`).`
      );
    }
  }, [accept]);

  /** The ONE place a batch of candidate files becomes two callbacks. */
  const commit = React.useCallback(
    (files: readonly File[], directories: readonly string[] = []) => {
      const { accepted, rejections } = bucketFiles(files, { accept, multiple, maxSize, maxFiles, existingCount: fileCount });

      // A dropped folder is never silently swallowed — the caller gets a reason it can render.
      const all: FileRejection[] = [...directories.map((name) => ({ file: new File([], name), reason: "directory" as const })), ...rejections];

      if (accepted.length > 0) onFilesChange?.(accepted);
      if (all.length > 0) onReject?.(all);
    },
    [accept, multiple, maxSize, maxFiles, fileCount, onFilesChange, onReject]
  );

  const endDrag = React.useCallback(() => {
    depth.current = 0;
    setDragging(false);
  }, []);

  const handleDragEnter = (event: React.DragEvent<HTMLElement>) => {
    if (disabled) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };

  const handleDragOver = (event: React.DragEvent<HTMLElement>) => {
    if (disabled) return;
    // Without this the browser navigates away to the dropped file. Non-negotiable.
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (event: React.DragEvent<HTMLElement>) => {
    if (disabled) return;
    event.preventDefault();
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLElement>) => {
    if (disabled) return;
    event.preventDefault();
    // Reset unconditionally: a drop ends the gesture however unbalanced the enters were.
    endDrag();

    const dt = event.dataTransfer;
    if (!dt) return;

    // The walk is async, so `onFilesChange` fires on a microtask. Everything downstream — including
    // a demo — has to tolerate that.
    void readDropContents(dt, acceptDirectory, _readEntry).then(({ files, directories }) => commit(files, directories));
  };

  const surfaceClass = cn(
    SURFACE,
    !disabled && !dragging && SURFACE_IDLE,
    dragging && SURFACE_DRAGGING,
    isInvalid && !dragging && SURFACE_INVALID,
    disabled && SURFACE_DISABLED
  );

  return (
    <FieldFrame
      label={label}
      labelId={labelId}
      messageId={{ hint: hintId, error: errorId }}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      hint={hint}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      {/* The render-fn form: the surface IS the trigger, so no second hidden input exists and the
          same-file-repick fix, the `cancel` restore, and the `aria-hidden`/`tabIndex` treatment all
          stay in `FileTrigger`. */}
      <FileTrigger accept={accept} multiple={multiple} acceptDirectory={acceptDirectory} onFilesChange={(files) => commit(files)}>
        {({ open }) => (
          <DropSurface
            render={render}
            {...mergeProps<"button">(
              {
                type: "button",
                className: surfaceClass,
                disabled,
                // Spread rather than written inline: an excess `data-*` key fails mergeProps'
                // prop type, which is the same reason `Button` spells `data-loading` this way.
                ...(dragging && { "data-dragging": "" }),
                // The label names the surface ALONGSIDE its own text ("Attachments — Click to
                // upload…"); `aria-labelledby` alone would replace the content name with the label.
                "aria-labelledby": label ? `${labelId} ${textId}` : undefined,
                "aria-describedby": showError ? errorId : hint ? hintId : undefined,
                "aria-invalid": isInvalid || undefined,
                onClick: open,
                onDragEnter: handleDragEnter,
                onDragOver: handleDragOver,
                onDragLeave: handleDragLeave,
                onDrop: handleDrop,
                children: (
                  <>
                    <span aria-hidden="true" className={cn(GLYPH_BOX, HERO_TILE, disabled && "opacity-50")}>
                      <UploadCloudIcon className="size-5 text-fg-secondary" />
                    </span>
                    {/* The whole content fades, not just the tile: a bright brand "Click to upload"
                        inside a disabled box reads as live. `opacity-50` is the house disabled
                        treatment, and it sits on the CHILDREN so the root's own `bg-secondary` fill
                        and its outset focus outline are untouched. */}
                    <span id={textId} className={cn("flex flex-col gap-1", disabled && "opacity-50")}>
                      <span className="text-sm text-tertiary">
                        {/* NOT a nested `<button>`: the root already is one, and a button inside a
                            button is invalid HTML that axe reports. The underline comes from the
                            root's `group` instead of the link's own `hover:`. */}
                        <span className="font-semibold text-brand-secondary group-hover:underline">{t.clickToUpload}</span> {t.dragAndDrop}
                      </span>
                      {/* `aria-required` is ILLEGAL on a `role="button"`, so the requirement has to
                          ride in the accessible NAME — the same technique `FieldGroupFrame` uses for
                          a checkbox group, which has no attribute to carry it either. */}
                      {required ? <span className="sr-only">{t.required}</span> : null}
                    </span>
                  </>
                ),
              },
              rest
            )}
          />
        )}
      </FileTrigger>
    </FieldFrame>
  );
}

/** The polymorphic surface. Split out so the hook is called unconditionally — `useRender` cannot
 *  live inside `FileTrigger`'s render-fn callback. */
function DropSurface({ render, ...props }: useRender.ComponentProps<"button">) {
  return useRender({ defaultTagName: "button", render, props });
}
