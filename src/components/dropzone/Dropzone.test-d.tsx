/**
 * Type probes for the Dropzone family — a **gate**, not a test file.
 *
 * It runs under `pnpm typecheck`, and every `@ts-expect-error` below MUST error: the moment a
 * guarantee regresses, the unused directive becomes the compile failure. That inversion is the
 * point — a runtime test cannot assert that `<Dropzone size="md">` fails to typecheck.
 *
 * Grows phase by phase: the data types first, then `Dropzone`'s surface, then `FileList`'s.
 */
import { Dropzone } from "./Dropzone";
import { FileList } from "./FileList";
import { FileTypeGlyph } from "./FileTypeGlyph";
import { bucketFiles, formatFileSize, toUploadFile } from "./shared";

import type { FileExtension, FileRejection, KnownFileExtension, UploadFile } from "./shared";

/* ── the row shape ────────────────────────────────────────────────────────────────────────── */

// @ts-expect-error — `UploadStatus` is three members; there is no "queued"
const queued: UploadFile = { id: "1", name: "a.pdf", size: 1, status: "queued" };

// @ts-expect-error — `id` is required: it is the React key and every callback hands the row back
const noId: UploadFile = { name: "a.pdf", size: 1, status: "complete" };

// @ts-expect-error — `size` is a byte count, not a formatted string
const stringSize: UploadFile = { id: "1", name: "a.pdf", size: "1 KB", status: "complete" };

const row: UploadFile = { id: "1", name: "a.pdf", size: 1024, status: "uploading", progress: 40, type: "application/pdf", error: undefined };

/* ── the reject vocabulary ────────────────────────────────────────────────────────────────── */

// @ts-expect-error — union typo; a new rule is a new MEMBER, never a loose string
const badReason: FileRejection = { file: new File([], "a.pdf"), reason: "toobig" };

const rejection: FileRejection = { file: new File([], "a.pdf"), reason: "directory" };

/* ── the pure helpers ─────────────────────────────────────────────────────────────────────── */

function helperProbes() {
  // @ts-expect-error — the parameter is a byte count
  formatFileSize("1024");

  // @ts-expect-error — scalar bounds are numbers
  bucketFiles([], { maxFiles: "3" });

  // @ts-expect-error — `existingCount` counts the list, so it is a number too
  bucketFiles([], { existingCount: "3" });
}

const fresh: UploadFile = toUploadFile(new File([], "a.pdf"));
const bucketed: { accepted: File[]; rejections: FileRejection[] } = bucketFiles([new File([], "a.pdf")], { accept: ".pdf", multiple: false });

/* ── the Dropzone surface ─────────────────────────────────────────────────────────────────── */

function dropzoneProbes() {
  return (
    <>
      {/* @ts-expect-error — the banned slot name; a slot is always `leading` / `trailing` */}
      <Dropzone leadingIcon={<span />} />
      {/* @ts-expect-error — there is no size axis: not a bar control, and the reference has one size */}
      <Dropzone size="md" />
      {/* @ts-expect-error — a scalar bound is a number of bytes */}
      <Dropzone maxSize="10mb" />
      {/* @ts-expect-error — the callback takes `File[]`, never the platform's `FileList` */}
      <Dropzone onFilesChange={(files: FileList) => void files} />
      {/* @ts-expect-error — `onReject` carries the reason union, not bare files */}
      <Dropzone onReject={(files: File[]) => void files} />
    </>
  );
}

/** The whole §6 frame contract compiles — the positive half of `pnpm field:check`. */
function framePropsProbe() {
  return (
    <Dropzone
      label="Attachments"
      tooltip="What to attach"
      tooltipDescription="PDF or images"
      hint="PDF up to 10 MB"
      required
      hideRequiredIndicator
      invalid
      error="At least one file is required."
      disabled
      fullWidth={false}
      className="max-w-56"
    />
  );
}

/* ── the FileList surface ─────────────────────────────────────────────────────────────────── */

const files: readonly UploadFile[] = [row];

function fileListProbes() {
  return (
    <>
      {/* @ts-expect-error — union typo; the two treatments are `bar` and `fill` */}
      <FileList files={files} treatment="filled" />
      {/* @ts-expect-error — `files` is the ONLY data channel, and it is required */}
      <FileList />
      {/* @ts-expect-error — `id` and `status` are required on every row */}
      <FileList files={[{ name: "a.pdf", size: 1 }]} />
      {/* @ts-expect-error — it is not a field: no validity, no frame */}
      <FileList files={files} invalid />
      {/* @ts-expect-error — deliberately absent: an empty list renders nothing */}
      <FileList files={files} emptyMessage="No files yet" />
    </>
  );
}

/** A `readonly` array is accepted — the caller's state never has to be copied to render it. */
function fileListPositive() {
  return <FileList files={files} treatment="fill" onRemove={(f: UploadFile) => void f.id} fileIcon={(f: UploadFile) => f.name} />;
}

/* ── the glyph's half-open vocabulary ─────────────────────────────────────────────────────────
 *
 * `FileExtension` is `KnownFileExtension | (string & {})`. Exactly ONE of its two halves is provable
 * here, and it is worth being precise about which, because the other reads as if it were:
 *
 *   · `KnownFileExtension` IS pinned. The four strict probes below go dead the moment `FILE_TONE`
 *     loses its `as const` (measured: reverting to `as Record<string, SemanticColor>` turns all four
 *     into unused-directive errors). That is a real gate.
 *
 *   · The `(string & {})` half is NOT, and cannot be. `string & {}` is structurally IDENTICAL to
 *     `string` — that is exactly why it accepts any extension — so collapsing `FileExtension` to
 *     bare `string` changes no assignability anywhere and every probe here still passes (measured:
 *     zero errors). What the intersection buys is that TypeScript keeps the literal members in
 *     autocomplete instead of absorbing them into `string`, and autocomplete is an editor behaviour
 *     no type-level assertion can observe. Do not add a probe claiming otherwise; verify it by
 *     typing `<FileTypeGlyph extension="` in an editor and seeing the 27 suggestions. */

// @ts-expect-error — a typo'd extension is not in the table; this is the whole point of the union
const typo: KnownFileExtension = "xlxs";

// @ts-expect-error — `.parquet` is genuinely unlisted (it renders `neutral`, it just is not KNOWN)
const unlisted: KnownFileExtension = "parquet";

// @ts-expect-error — the union is extensions, never a MIME string
const mime: KnownFileExtension = "application/pdf";

// @ts-expect-error — nor a dotted file name
const dotted: KnownFileExtension = "q3.xlsx";

const known: KnownFileExtension = "xlsx";

/* The half-open prop type accepts what the strict union rejects — that IS the `(string & {})` half.
 * A caller who wants the strict guarantee annotates with `KnownFileExtension`, as `known` does. */
const openMember: FileExtension = "parquet";
const strictMember: FileExtension = known;

function glyphProbes() {
  return (
    <>
      {/* the known set, which is what autocompletes */}
      <FileTypeGlyph extension="xlsx" />
      {/* and anything else a real filesystem produces — it renders neutral, it does not fail */}
      <FileTypeGlyph extension="parquet" />
      {/* the extensionless case is a real value, not an omission */}
      <FileTypeGlyph extension="" />
      {/* @ts-expect-error — `extension` is REQUIRED: a glyph with no type to name is just a rectangle */}
      <FileTypeGlyph />
      {/* @ts-expect-error — there is NO colour input; the tone is a pure function of the extension */}
      <FileTypeGlyph extension="pdf" tone="success" />
      {/* @ts-expect-error — and no name channel; parsing a name is `fileExtension()`, the caller's step */}
      <FileTypeGlyph nameOrType="report.pdf" />
      {/* @ts-expect-error — an extension is a string, never the File it came from */}
      <FileTypeGlyph extension={new File([], "a.pdf")} />
    </>
  );
}

/* Referenced so `noUnusedLocals` stays quiet without weakening any probe above. */
export const probes = {
  typo,
  unlisted,
  mime,
  dotted,
  known,
  openMember,
  strictMember,
  glyphProbes,
  queued,
  noId,
  stringSize,
  row,
  badReason,
  rejection,
  fresh,
  bucketed,
  helperProbes,
  dropzoneProbes,
  framePropsProbe,
  fileListProbes,
  fileListPositive,
};
