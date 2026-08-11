import * as React from "react";

import { cn } from "../../lib/cn";
import { warnRange } from "../../lib/dev-warn";
import { useLabels, type LabelReader } from "../../lib/labels";
import { Button } from "../button/Button";
import { ButtonUtility } from "../button/ButtonUtility";
import { CircleCheckIcon, CircleXIcon, Trash2Icon, UploadCloudIcon, XIcon } from "../icons/core";
import { Progress } from "../progress/Progress";
import { Separator } from "../separator/Separator";

import { FileTypeGlyph } from "./FileTypeGlyph";
import { FILE_LIST_LABELS, type FileListLabels } from "./labels";
import { fileExtension, fileGlyphSource, formatFileSize, type UploadFile, type UploadStatus } from "./shared";

/* -------------------------------------------------------------------------- */
/*  FileList — the upload-progress rows.                                       */
/*                                                                            */
/*  NOT a field: no `FieldFrame`, no `useFieldValidity`, no `invalid`/`error`   */
/*  props. A list has no single value to be invalid about — per-file failure    */
/*  lives in `UploadFile.error` and renders inside its own row.                */
/*                                                                            */
/*  Values ported from Untitled UI's `FileListItemProgressBar` /               */
/*  `…ProgressFill` (MIT). Three divergences:                                  */
/*                                                                            */
/*   1. STATUS IS THE ONE SOURCE OF TRUTH. The reference derives               */
/*      `isComplete = progress === 100`, a SECOND source that contradicts the   */
/*      first — a file at 100% that the server then rejects renders as both     */
/*      complete and failed. Ours reads `status`, and only `status`.           */
/*   2. CANCEL IS ITS OWN ACT. `✕` while uploading, `🗑` otherwise; the         */
/*      reference lets one delete button double as an abort.                   */
/*   3. NO ANIMATION. Their `motion.li` sits in an `AnimatePresence` with no    */
/*      `exit` variant, so only layout reflow was ever animated — there is      */
/*      nothing to lose, and no motion dependency to add.                      */
/* -------------------------------------------------------------------------- */

/** Which row treatment. The same prop name `Table` already uses for the same kind of choice. */
export type FileListTreatment = "bar" | "fill";

export interface FileListProps extends Omit<React.ComponentPropsWithoutRef<"ul">, "children"> {
  /** **Required.** The rows. The ONLY data channel — there is no self-managed mode. */
  files: readonly UploadFile[];
  /** `bar` puts a `<Progress>` under the meta line; `fill` washes the whole row and reads a bare
   *  percentage. @default "bar" */
  treatment?: FileListTreatment;
  /** Remove the row. Offered on every status EXCEPT `"uploading"`, where {@link onCancel} takes
   *  over. Omit it and the affordance is absent — never a disabled ghost. */
  onRemove?: (file: UploadFile) => void;
  /** Stop an upload in flight. Offered only while `status === "uploading"`. The `AbortController`
   *  stays the caller's — this only gives the act its own affordance. */
  onCancel?: (file: UploadFile) => void;
  /** Retry. Offered only while `status === "failed"`, as a "Try again" link under the row. */
  onRetry?: (file: UploadFile) => void;
  /** Override the 40px glyph. A function of DATA → NODE, the same category `TabItem.content` and
   *  `Table`'s `cell` occupy — it chooses what a glyph SAYS, never how the row is built. Its return
   *  is never `aria-hidden`-wrapped: that is the caller's node and the caller owns its semantics. */
  fileIcon?: (file: UploadFile) => React.ReactNode;
  /** Layout/spacing only, merged via `cn()` onto the `<ul>`. Never reaches a row. */
  className?: string;
  /** Override the component's own copy — the three status words, the row affordance verbs, the
   *  retry link and the fallback failure line. Merges under
   *  `<JenosizeUIProvider labels={{ fileList }}>`; see `docs/i18n-policy.md`. */
  labels?: FileListLabels;
}

/* ── Styling ─────────────────────────────────────────────────────────────── */

const LIST = "flex flex-col gap-3";

// `ring-1 ring-inset`, never `border` — a border grows the box 2px, which is exactly the defect
// that deleted Badge's `modern`.
// `ring-inset` lives in the BASE, not in either state: the failed state changes the ring's WIDTH
// and COLOUR, and repeating `ring-inset` in both cells is how one of them eventually loses it — a
// 2px outset ring on a failed row would then sit outside the corner every sibling clips to.
const ROW = "relative flex gap-3 rounded-xl bg-primary p-4 ring-inset transition-shadow duration-100 ease-linear";
const ROW_RING = "ring-1 ring-secondary";
// `ring-error_subtle`, NOT `ring-error` — the latter is not a declared role (theme.css says so in
// as many words), so Tailwind emitted no colour at all and the 2px ring fell back to `currentColor`:
// a BLACK edge on a failed row, under red text. A className assertion can't see that, because the
// string it checks is exactly the string that doesn't resolve.
const ROW_RING_FAILED = "ring-2 ring-error_subtle";

// `fill` puts the ring on its OWN layer so the wash slides UNDER it rather than over the edge.
const FILL_ROW = "relative flex gap-3 overflow-hidden rounded-xl bg-primary p-4";
const FILL_RING = "pointer-events-none absolute inset-0 size-full rounded-[inherit] ring-inset transition duration-100 ease-linear";
// NEUTRAL `bg-secondary`, same as the reference. A brand tint was tried and reverted: `fill` exists
// for a DENSE list, where the whole point is that it stays quiet — a coloured wash on every row is
// the noise the treatment was chosen to avoid. (It could never be `bg-brand-solid` either: the row's
// text sits on this wash, so a saturated fill would force every token to invert mid-row, exactly at
// the moving edge.)
const FILL_WASH = "pointer-events-none absolute inset-0 size-full bg-secondary transition duration-75 ease-linear";

const NAME = "truncate text-sm font-medium text-secondary";
const META_ROW = "mt-0.5 flex items-center gap-2";
// A size never wraps: it is short, and clipping one is harmless. A failure MESSAGE is neither, so it
// gets its own cell rather than an override — `truncate` is three properties (`overflow-hidden`,
// `text-ellipsis`, `whitespace-nowrap`) and flipping only the third leaves the clip in place, which
// rendered "Upload failed — the connecti… dropped." across two lines.
const META_TEXT = "text-sm text-tertiary";
const SIZE_TEXT = `${META_TEXT} truncate whitespace-nowrap`;
const ERROR_TEXT = `${META_TEXT} break-words`;
// The meta tick is a `<Separator orientation="vertical" length="sm" tone="strong" decorative />`.
// `strong` (`border-primary`) because the rank inverts relative to `text-*` — the default hairline
// disappears against the text it sits between. `decorative` because it punctuates ONE line
// ("2.4 MB · Complete"), so announcing "separator" mid-sentence would be noise.

/**
 * ONE table. Status decides the row's word, its glyph, its tint and its affordance here and nowhere
 * else — never re-derived from `progress === 100`, which is the reference's own bug.
 *
 * `icon` is NON-TEXT foreground (`fg-*`) and `text` is TYPE (`text-*`). The two families carry the
 * same value at the same rank in LIGHT and diverge in DARK, so filing one under the other passes the
 * light baseline and fails the dark one.
 */
const STATUS: Record<
  UploadStatus,
  {
    /** Which key in the label table holds this status's WORD — the word itself is translatable, so
     *  the static table names it rather than spelling it. */
    key: "statusUploading" | "statusComplete" | "statusFailed";
    glyph: typeof UploadCloudIcon;
    /** The glyph's tint — `fg-*`, because an icon is NON-TEXT foreground. */
    glyphClass: string;
    /** The word's tint — `text-*`, because a status word is TYPE. */
    wordClass: string;
    /** Which callback the row's icon button belongs to. */
    action: "cancel" | "remove";
  }
> = {
  uploading: { key: "statusUploading", glyph: UploadCloudIcon, glyphClass: "text-fg-quaternary", wordClass: "text-quaternary", action: "cancel" },
  complete: { key: "statusComplete", glyph: CircleCheckIcon, glyphClass: "text-fg-success-primary", wordClass: "text-success-primary", action: "remove" },
  failed: { key: "statusFailed", glyph: CircleXIcon, glyphClass: "text-fg-error-primary", wordClass: "text-error-primary", action: "remove" },
};

/** The affordance's glyph + verb key, keyed off the same table's `action`. */
const ACTION: Record<"cancel" | "remove", { key: "cancel" | "remove"; glyph: typeof XIcon }> = {
  cancel: { key: "cancel", glyph: XIcon },
  remove: { key: "remove", glyph: Trash2Icon },
};

/* ── Row ─────────────────────────────────────────────────────────────────── */

interface RowProps {
  file: UploadFile;
  treatment: FileListTreatment;
  onRemove?: (file: UploadFile) => void;
  onCancel?: (file: UploadFile) => void;
  onRetry?: (file: UploadFile) => void;
  fileIcon?: (file: UploadFile) => React.ReactNode;
  t: LabelReader<typeof FILE_LIST_LABELS>;
}

function Row({ file, treatment, onRemove, onCancel, onRetry, fileIcon, t }: RowProps) {
  const status = STATUS[file.status];
  const action = ACTION[status.action];
  const statusWord = t[status.key];
  const actionVerb = t[action.key];
  const StatusGlyph = status.glyph;
  const ActionGlyph = action.glyph;
  const handler = status.action === "cancel" ? onCancel : onRemove;

  // The clamp keeps an out-of-range fill inside its track; the warning reports the value the clamp
  // hid. They are not alternatives — a clamp on its own is exactly the silent absorption the house
  // typing rule forbids. Warned HERE rather than left to `<Progress>` so the `fill` treatment (which
  // has no `<Progress>` to warn for it) reports the same mistake the same way.
  warnRange("FileList", "progress", file.progress, 0, 100);
  // A finished upload IS 100% — that is arithmetic, not a second source of truth for the status
  // (`status` still decides the word, the tint and the affordance). Without it a `complete` row that
  // carries no `progress` reads "0%" in the `fill` treatment, next to a check mark.
  const progress = file.status === "complete" ? 100 : Math.min(100, Math.max(0, file.progress ?? 0));
  const failed = file.status === "failed";
  const fill = treatment === "fill";

  // A per-row button whose name is a bare "Remove" makes a five-row list announce five identical
  // controls. The file name is what tells them apart.
  const affordance = handler ? (
    <ButtonUtility
      variant="tertiary"
      size="xs"
      icon={<ActionGlyph />}
      tooltip={actionVerb}
      aria-label={t.actionForFile({ verb: actionVerb, name: file.name })}
      className="-mt-2 -mr-2 self-start"
      onClick={() => handler(file)}
    />
  ) : null;

  const retry =
    failed && onRetry ? (
      <Button variant="link" color="error" size="sm" className="mt-1.5" onClick={() => onRetry(file)}>
        {t.retry}
      </Button>
    ) : null;

  // The caller's node is NEVER wrapped in `aria-hidden` — that is a one-way door the caller cannot
  // undo. Our own default hides itself instead, because it is our chrome.
  // `fileGlyphSource` picks the MIME or the name, then `fileExtension` reduces it to the four
  // characters the glyph actually draws. Both steps happen HERE rather than inside the glyph: its
  // prop is the type, not a name to sniff one out of.
  const glyph = fileIcon ? fileIcon(file) : <FileTypeGlyph extension={fileExtension(fileGlyphSource(file))} />;

  const meta = (
    <div className={META_ROW}>
      {/* A failure message WRAPS where a size never would: "Upload failed — the connecti…" is not a
          sentence anyone can act on, and the row growing a line is the cheaper cost. */}
      <p className={failed ? ERROR_TEXT : SIZE_TEXT}>{failed ? (file.error ?? t.uploadFailed) : formatFileSize(file.size)}</p>

      {/* `fill` drops the divider and the status cluster on failure — the message IS the status. */}
      {fill && failed ? null : (
        <>
          <Separator orientation="vertical" length="sm" tone="strong" decorative />
          <div className="flex items-center gap-1">
            <StatusGlyph aria-hidden="true" className={cn("size-4", status.glyphClass)} />
            {fill ? (
              // No `<Progress>` in this treatment, so the readout is the wash's only number.
              <p className={cn("text-sm tabular-nums", failed ? status.wordClass : "text-tertiary")}>{failed ? statusWord : `${progress}%`}</p>
            ) : (
              <p className={cn("text-sm font-medium", status.wordClass)}>{statusWord}</p>
            )}
          </div>
        </>
      )}
    </div>
  );

  const body = (
    <div className="relative flex min-w-0 flex-1 flex-col items-start">
      <div className="flex w-full min-w-0 flex-1">
        <div className="min-w-0 flex-1">
          <p className={NAME}>{file.name}</p>
          {meta}
        </div>
        {affordance}
      </div>

      {!fill && file.status === "uploading" ? (
        <div className="mt-1 w-full">
          {/* `<Progress>` dev-warns without a name, and a bare "75%" in a five-row list says nothing
              about WHICH file it belongs to. */}
          <Progress value={progress} valuePosition="right" aria-label={t.uploading({ name: file.name })} />
        </div>
      ) : null}

      {retry}
    </div>
  );

  if (!fill) {
    return (
      <li className={cn(ROW, failed ? ROW_RING_FAILED : ROW_RING)}>
        {glyph}
        {body}
      </li>
    );
  }

  return (
    <li className={FILL_ROW}>
      {/* There is no `<Progress>` here, so the WASH carries the progress semantics itself. */}
      <div
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t.uploading({ name: file.name })}
        style={{ transform: `translateX(-${100 - progress}%)` }}
        className={cn(FILL_WASH, file.status === "complete" && "opacity-0")}
      />
      <div aria-hidden="true" className={cn(FILL_RING, failed ? ROW_RING_FAILED : ROW_RING)} />
      <div className="relative">{glyph}</div>
      {body}
    </li>
  );
}

/* ── Component ───────────────────────────────────────────────────────────── */

/**
 * The rows an upload produces — one `<li>` per file, in whichever treatment the host picks.
 *
 * An EMPTY list renders **nothing at all**: no `<ul>`, no placeholder. The `<Dropzone>` above it is
 * already the empty state, and `Callout` is a full-panel block by its own spec — which is why there
 * is no `empty` / `emptyMessage` prop to pass.
 */
export function FileList(props: FileListProps) {
  const { files, treatment = "bar", onRemove, onCancel, onRetry, fileIcon, labels, className, ...rest } = props;
  const t = useLabels("fileList", FILE_LIST_LABELS, labels);

  if (files.length === 0) return null;

  return (
    <ul {...rest} className={cn(LIST, className)}>
      {files.map((file) => (
        // Keyed on `id`, never the index — reordering must move a row, not remount it.
        <Row key={file.id} file={file} treatment={treatment} onRemove={onRemove} onCancel={onCancel} onRetry={onRetry} fileIcon={fileIcon} t={t} />
      ))}
    </ul>
  );
}
