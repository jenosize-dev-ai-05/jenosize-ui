/* The Dropzone family's TYPE surface and its whole pure engine.
 *
 * Everything a `<Dropzone>` or a `<FileList>` decides that does not need the DOM lives here:
 * the row shape, the reject vocabulary, the size formatter, the accept grammar, the bucketing
 * pass, and the extension→tone table. No JSX, React only as a type namespace — which is what
 * keeps `bucketFiles` and `isFileTypeAccepted` unit-testable around the directory-walk seam
 * (`entries.ts`), whose `webkitGetAsEntry()` jsdom does not implement at all.
 *
 * Values ported from Untitled UI's `file-upload-base.tsx` (MIT): the accept-grammar walk and the
 * size-before-type ordering are theirs; `getReadableFileSize`'s two bugs are fixed here (see
 * {@link formatFileSize}) and every class string is ours.
 */

import type { SemanticColor } from "../../lib/color";

/* ── The row ───────────────────────────────────────────────────────────────── */

/**
 * Where a file is in its upload.
 *
 * There is no `"queued"`: a file the caller has not started is simply not in `files` yet, and a
 * fourth member would invent a state with no visual. A closed set, so every behaviour derived from
 * it lives in ONE table (`STATUS` in `FileList.tsx`) — never re-derived from `progress === 100`,
 * which is the reference's own bug (a file at 100% that the server then rejects renders as both).
 */
export type UploadStatus = "uploading" | "complete" | "failed";

/**
 * ONE row of a {@link FileList}.
 *
 * Scalar `name`/`size`/`type` rather than a wrapped `File`, deliberately: a row must be able to
 * describe an attachment fetched from an API after a reload, where no `File` object exists —
 * wrapping one would force `new File([], name)` with a lying `size` for that case.
 * {@link toUploadFile} covers the fresh-pick path in one `.map()`.
 */
export interface UploadFile {
  /** Stable identity. REQUIRED — it is the React key, and every callback hands this row back. */
  id: string;
  /** File name as displayed. Truncates at the row's width. */
  name: string;
  /** Size in bytes. Rendered through {@link formatFileSize}. */
  size: number;
  /** Which of the three states this row is in. Drives the affordance from one table. */
  status: UploadStatus;
  /** 0–100. Meaningful only while `status === "uploading"`; ignored otherwise. */
  progress?: number;
  /** MIME type (`"application/pdf"`) or a bare extension (`"pdf"`). Both are accepted — the
   *  reference's own demos pass each. Drives the glyph only. */
  type?: string;
  /** Shown in place of the size line while `status === "failed"`. Free text. */
  error?: string;
}

/* ── The reject vocabulary ─────────────────────────────────────────────────── */

/**
 * Why a dropped file did not make it through.
 *
 * A closed set, so a future rule is a new MEMBER — never a fourth callback. (The reference ships
 * three separate drop callbacks, all of which can fire from ONE drop.)
 */
export type FileRejectReason = "type" | "size" | "count" | "directory";

export interface FileRejection {
  /** The file that was refused. A directory rejection carries a zero-byte stand-in named after it. */
  file: File;
  /** The ONE reason it was refused. A file never appears twice. */
  reason: FileRejectReason;
}

/** What {@link bucketFiles} decides against. Mirrors the `Dropzone` props of the same names. */
export interface FileRules {
  /** HTML `accept` grammar — `"image/*"`, `".pdf,image/*"`. Absent/empty accepts everything. */
  accept?: string;
  /** @default true */
  multiple?: boolean;
  /** Bytes. */
  maxSize?: number;
  /** Total files allowed, counting {@link existingCount}. */
  maxFiles?: number;
  /** How many are already accepted — `maxFiles` counts the whole list, not one drop. @default 0 */
  existingCount?: number;
}

/* ── formatFileSize ────────────────────────────────────────────────────────── */

const SIZE_SUFFIX = ["B", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"] as const;

/**
 * Bytes → a short human string.
 *
 * Diverges from the reference's `getReadableFileSize` in exactly two places, both of which are bugs
 * there rather than house style:
 *   · it TRUNCATES (`Math.floor`), so 1,992,294 prints `"1 MB"` — we round to 1 decimal above KB
 *     and print `"1.9 MB"`;
 *   · zero returns `"0 KB"` — we return `"0 B"`, because zero bytes is not zero kilobytes.
 *
 * A negative or non-finite input also returns `"0 B"`; the reference returns `"NaN undefined"`.
 *
 * Public, because a caller rendering their own row must be able to match ours exactly.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";

  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), SIZE_SUFFIX.length - 1);
  const value = bytes / 1024 ** exponent;
  // No decimal below MB: "704 KB" reads better than "704.0 KB", and a byte count never wants one.
  // Above that a single decimal is what distinguishes 1.9 MB from 1.0 MB, which truncation loses.
  const rounded = exponent >= 2 ? Math.round(value * 10) / 10 : Math.round(value);

  return `${rounded} ${SIZE_SUFFIX[exponent]}`;
}

/* ── toUploadFile ──────────────────────────────────────────────────────────── */

/** Fallback id source. Monotonic, never `Math.random()` — a demo screenshot can reach this path,
 *  and a random id would make the visual baseline non-deterministic. */
let idCounter = 0;

/**
 * `File` → a fresh {@link UploadFile} in the `"uploading"` state at 0%.
 *
 * `id` uses `crypto.randomUUID()` where available and a monotonic counter otherwise, so two files
 * with the SAME name still get distinct rows.
 */
export function toUploadFile(file: File): UploadFile {
  const uuid = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `file-${++idCounter}`;

  return {
    id: uuid,
    name: file.name,
    size: file.size,
    status: "uploading",
    progress: 0,
    type: file.type || undefined,
  };
}

/* ── The accept grammar ────────────────────────────────────────────────────── */

/**
 * Does `file` satisfy an HTML `accept` grammar?
 *
 * Three forms, per the platform: a leading-dot extension (`.pdf`), a `type/*` wildcard
 * (`image/*`), and an exact MIME (`application/pdf`). Case-insensitive throughout. An absent or
 * empty `accept` accepts everything.
 */
export function isFileTypeAccepted(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;

  const patterns = accept
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  if (patterns.length === 0) return true;

  const name = file.name.toLowerCase();
  const mime = (file.type || "").toLowerCase();

  return patterns.some((pattern) => {
    if (pattern.startsWith(".")) return name.endsWith(pattern);
    if (pattern.endsWith("/*")) return mime.startsWith(pattern.slice(0, -1));
    return mime === pattern;
  });
}

/** Every `accept` entry that can never match anything — a dev-warn feeds on this. `"pdf"` (no dot,
 *  no slash) is the one everybody writes, and it silently accepts nothing at all. */
export function invalidAcceptEntries(accept: string): string[] {
  return accept
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0 && !entry.startsWith(".") && !entry.includes("/"));
}

/* ── bucketFiles ───────────────────────────────────────────────────────────── */

export interface BucketResult {
  accepted: File[];
  rejections: FileRejection[];
}

/**
 * Split a drop into what passes and what does not, in ONE pass.
 *
 * Order matters and is the reference's: **size is checked before type**, so an oversized `.exe`
 * against `accept=".pdf"` rejects as `"size"`. Every file appears exactly once, with exactly one
 * reason.
 *
 * `multiple: false` accepts the first file and rejects the rest as `"count"`; `maxFiles` bounds the
 * whole LIST, so it counts `existingCount` as already spent.
 */
export function bucketFiles(files: readonly File[], rules: FileRules = {}): BucketResult {
  const { accept, multiple = true, maxSize, maxFiles, existingCount = 0 } = rules;

  const accepted: File[] = [];
  const rejections: FileRejection[] = [];

  // The count ceiling is whichever of the two rules is tighter. `multiple: false` is not a special
  // case of `maxFiles: 1` in meaning, but it is in effect — and deriving both from one number keeps
  // a file from being counted against two rules and reported twice (invariant 10).
  const ceiling = multiple ? (maxFiles ?? Infinity) : 1;
  let room = Math.max(0, ceiling - (multiple ? existingCount : 0));

  for (const file of files) {
    if (room <= 0) {
      rejections.push({ file, reason: "count" });
      continue;
    }
    if (maxSize !== undefined && file.size > maxSize) {
      rejections.push({ file, reason: "size" });
      continue;
    }
    if (!isFileTypeAccepted(file, accept)) {
      rejections.push({ file, reason: "type" });
      continue;
    }
    accepted.push(file);
    room -= 1;
  }

  return { accepted, rejections };
}

/* ── The extension → tone table ────────────────────────────────────────────── */

/**
 * The bare extension, lowercased, from a file name OR a MIME string.
 *
 * `"report.PDF"` → `"pdf"`, `"application/pdf"` → `"pdf"`, `"image/svg+xml"` → `"svg"`.
 * A name with no dot and no slash is already an extension (`"pdf"` → `"pdf"`); a name with neither
 * an extension nor a type returns `""`.
 */
export function fileExtension(nameOrType: string): string {
  const raw = nameOrType.trim().toLowerCase();
  if (!raw) return "";

  // A MIME string: take the subtype, then drop any `+suffix` (`svg+xml` → `svg`).
  if (raw.includes("/")) {
    const subtype = raw.slice(raw.lastIndexOf("/") + 1);
    const base = subtype.split("+", 1)[0] ?? "";
    // Three subtypes that are NOT extensions, and each one shipped a wrong chip before this guard:
    //   · a VENDOR tree (`vnd.ms-excel`, `vnd.openxmlformats-…`) — dotted, and truncating it to four
    //     characters printed "VND." on every Office file, in the neutral tone;
    //   · `octet-stream` / `*`, which name a transport rather than a type a reader recognises;
    //   · anything with a `.` in it, for the same reason as the vendor tree.
    // Returning "" hands the decision to the file NAME, which is where the real extension lives.
    if (base === "octet-stream" || base === "*" || base.includes(".")) return "";
    return base;
  }

  const dot = raw.lastIndexOf(".");
  if (dot === -1) return raw;
  // A trailing dot (`"archive."`) or a dotfile (`".env"`) has no extension to show.
  return dot === 0 || dot === raw.length - 1 ? "" : raw.slice(dot + 1);
}

/**
 * ONE table. A file type decides its tone here and nowhere else.
 *
 * Six buckets for the six {@link SemanticColor} members — no new hue vocabulary, because
 * `src/lib/color.ts` already owns the AA-proven fill+white-label recipe. Anything unlisted, and any
 * file with no type at all, is `neutral`.
 *
 * Exported so the Icons page can enumerate the real map rather than a hand-kept copy that goes stale.
 *
 * `as const satisfies` rather than an annotation, because the two do opposite things to the KEYS:
 * `Record<string, SemanticColor>` widens them to `string`, so `keyof typeof FILE_TONE` was `string`
 * and the 27 members this table owns were invisible to the type system — a caller could not tell
 * `"xlsx"` from a typo, and neither could we. `satisfies` still proves every value is a real
 * {@link SemanticColor}, so a bad tone is caught exactly as before.
 */
export const FILE_TONE = {
  // Documents
  pdf: "error",
  doc: "info",
  docx: "info",
  txt: "info",
  rtf: "info",
  md: "info",
  pages: "info",
  // Sheets
  xls: "success",
  xlsx: "success",
  csv: "success",
  numbers: "success",
  // Images
  png: "brand",
  jpg: "brand",
  jpeg: "brand",
  gif: "brand",
  svg: "brand",
  webp: "brand",
  avif: "brand",
  heic: "brand",
  // Archives
  zip: "warning",
  rar: "warning",
  "7z": "warning",
  tar: "warning",
  gz: "warning",
} as const satisfies Record<string, SemanticColor>;

/**
 * The extensions {@link FILE_TONE} actually names — the STRICT half of {@link FileExtension}.
 *
 * Annotate a literal with it (`const ext: KnownFileExtension = "xlsx"`) and a typo becomes a compile
 * error instead of a silently neutral chip. `FileTypeGlyph.extension` is the half-open union rather
 * than this one, because a real filesystem produces extensions no table can enumerate: anything
 * outside this set still renders — as `neutral`, by design — so widening the table is never a
 * breaking change for a caller who did not opt in.
 */
export type KnownFileExtension = keyof typeof FILE_TONE;

/**
 * What `FileTypeGlyph.extension` accepts: a known member, or any other extension.
 *
 * The `(string & {})` half is the standard trick for a **half-open** set: `KnownFileExtension` alone
 * would refuse the `.parquet` a user can genuinely drop, while a plain `string` would absorb the
 * literal members and stop them autocompleting.
 *
 * **Be honest about what that buys.** `string & {}` is structurally IDENTICAL to `string`, so this
 * type accepts exactly what `string` accepts and rejects nothing a `string` would not — a typo like
 * `"xlxs"` still compiles. The intersection is an EDITOR affordance (TypeScript keeps the 27 members
 * in the completion list rather than collapsing them), not a guarantee, and no type-level probe can
 * assert it; `Dropzone.test-d.tsx` says so where a reader would otherwise assume the opposite. The
 * enforceable half is {@link KnownFileExtension}, which a caller opts into on a literal.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- `string & {}` is the half-open idiom: it
// keeps the literal members in autocomplete where a bare `string` would absorb them.
export type FileExtension = KnownFileExtension | (string & {});

/**
 * The tone for an extension already parsed out — the lookup {@link fileTone} performs, exposed on
 * its own because `FileTypeGlyph` takes the extension directly and must not re-parse a name.
 *
 * The cast widens the table's literal keys back to a string index on purpose: the keys are literals
 * so that {@link KnownFileExtension} exists, but the ARGUMENT here is half-open, and a
 * `KnownFileExtension`-keyed read would reject exactly the unlisted extensions this exists to answer
 * `"neutral"` for. `noUncheckedIndexedAccess` keeps the `??` load-bearing.
 */
export function extensionTone(extension: FileExtension): SemanticColor {
  return (FILE_TONE as Record<string, SemanticColor>)[extension] ?? "neutral";
}

/** The tone buckets in render order, for the Icons-page reference grid. */
export const FILE_TONE_BUCKETS: readonly { tone: SemanticColor; label: string; extensions: readonly string[] }[] = [
  { tone: "error", label: "Documents", extensions: ["pdf"] },
  { tone: "info", label: "Text", extensions: ["doc", "docx", "txt", "rtf", "md", "pages"] },
  { tone: "success", label: "Sheets", extensions: ["xls", "xlsx", "csv", "numbers"] },
  { tone: "brand", label: "Images", extensions: ["png", "jpg", "jpeg", "gif", "svg", "webp", "avif", "heic"] },
  { tone: "warning", label: "Archives", extensions: ["zip", "rar", "7z", "tar", "gz"] },
  { tone: "neutral", label: "Everything else", extensions: ["exe", "bin", "unknown"] },
];

/** The tone for a whole file name or MIME string — parse, then look up. Never `undefined`.
 *
 * Kept as the one-call convenience for a caller holding a name; `FileTypeGlyph` itself does NOT use
 * it, because its prop is already the extension. Both routes end in {@link extensionTone}, so there
 * is still exactly one table and one answer. */
export function fileTone(nameOrType: string | undefined): SemanticColor {
  if (!nameOrType) return "neutral";
  return extensionTone(fileExtension(nameOrType));
}

/**
 * Which string the glyph should read for a row: the MIME when it names a type a reader recognises,
 * and the file NAME otherwise.
 *
 * The `type` alone is not enough, and this is not a corner case — `application/vnd.ms-excel` is what
 * every browser reports for an `.xlsx`, and reading it literally printed a `VND.` chip in the neutral
 * tone. The NAME still says `xlsx`. The name alone is not enough either: an API-supplied attachment
 * may carry a MIME and no extension at all.
 */
export function fileGlyphSource(file: { name: string; type?: string }): string {
  return file.type && fileExtension(file.type) ? file.type : file.name;
}

/* ── Shared geometry ───────────────────────────────────────────────────────── */

/** The 40px tile both the dropzone hero and the file glyph sit in — one recipe, one place. */
export const GLYPH_BOX = "relative size-10 shrink-0";
