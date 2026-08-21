import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { h as DropzoneLabels, i as FileListLabels } from './labels-C992bt7G.js';
import { S as SemanticColor } from './color-CtSxc1Rh.js';

interface DropFileEntry {
    isFile: true;
    isDirectory?: false;
    name: string;
    file: (onSuccess: (file: File) => void, onError?: (error: unknown) => void) => void;
}
interface DropDirectoryEntry {
    isFile?: false;
    isDirectory: true;
    name: string;
    createReader: () => {
        readEntries: (onSuccess: (entries: DropEntry[]) => void, onError?: (error: unknown) => void) => void;
    };
}
type DropEntry = DropFileEntry | DropDirectoryEntry;
/** Reads the filesystem entry behind one dragged item, or `null` where the platform has no such API. */
type EntryReader = (item: DataTransferItem) => DropEntry | null;

/**
 * Where a file is in its upload.
 *
 * There is no `"queued"`: a file the caller has not started is simply not in `files` yet, and a
 * fourth member would invent a state with no visual. A closed set, so every behaviour derived from
 * it lives in ONE table (`STATUS` in `FileList.tsx`) — never re-derived from `progress === 100`,
 * which is the reference's own bug (a file at 100% that the server then rejects renders as both).
 */
type UploadStatus = "uploading" | "complete" | "failed";
/**
 * ONE row of a {@link FileList}.
 *
 * Scalar `name`/`size`/`type` rather than a wrapped `File`, deliberately: a row must be able to
 * describe an attachment fetched from an API after a reload, where no `File` object exists —
 * wrapping one would force `new File([], name)` with a lying `size` for that case.
 * {@link toUploadFile} covers the fresh-pick path in one `.map()`.
 */
interface UploadFile {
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
/**
 * Why a dropped file did not make it through.
 *
 * A closed set, so a future rule is a new MEMBER — never a fourth callback. (The reference ships
 * three separate drop callbacks, all of which can fire from ONE drop.)
 */
type FileRejectReason = "type" | "size" | "count" | "directory";
interface FileRejection {
    /** The file that was refused. A directory rejection carries a zero-byte stand-in named after it. */
    file: File;
    /** The ONE reason it was refused. A file never appears twice. */
    reason: FileRejectReason;
}
/** What {@link bucketFiles} decides against. Mirrors the `Dropzone` props of the same names. */
interface FileRules {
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
declare function formatFileSize(bytes: number): string;
/**
 * `File` → a fresh {@link UploadFile} in the `"uploading"` state at 0%.
 *
 * `id` uses `crypto.randomUUID()` where available and a monotonic counter otherwise, so two files
 * with the SAME name still get distinct rows.
 */
declare function toUploadFile(file: File): UploadFile;
/**
 * Does `file` satisfy an HTML `accept` grammar?
 *
 * Three forms, per the platform: a leading-dot extension (`.pdf`), a `type/*` wildcard
 * (`image/*`), and an exact MIME (`application/pdf`). Case-insensitive throughout. An absent or
 * empty `accept` accepts everything.
 */
declare function isFileTypeAccepted(file: File, accept?: string): boolean;
/** Every `accept` entry that can never match anything — a dev-warn feeds on this. `"pdf"` (no dot,
 *  no slash) is the one everybody writes, and it silently accepts nothing at all. */
declare function invalidAcceptEntries(accept: string): string[];
interface BucketResult {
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
declare function bucketFiles(files: readonly File[], rules?: FileRules): BucketResult;
/**
 * The bare extension, lowercased, from a file name OR a MIME string.
 *
 * `"report.PDF"` → `"pdf"`, `"application/pdf"` → `"pdf"`, `"image/svg+xml"` → `"svg"`.
 * A name with no dot and no slash is already an extension (`"pdf"` → `"pdf"`); a name with neither
 * an extension nor a type returns `""`.
 */
declare function fileExtension(nameOrType: string): string;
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
declare const FILE_TONE: {
    readonly pdf: "error";
    readonly doc: "info";
    readonly docx: "info";
    readonly txt: "info";
    readonly rtf: "info";
    readonly md: "info";
    readonly pages: "info";
    readonly xls: "success";
    readonly xlsx: "success";
    readonly csv: "success";
    readonly numbers: "success";
    readonly png: "brand";
    readonly jpg: "brand";
    readonly jpeg: "brand";
    readonly gif: "brand";
    readonly svg: "brand";
    readonly webp: "brand";
    readonly avif: "brand";
    readonly heic: "brand";
    readonly zip: "warning";
    readonly rar: "warning";
    readonly "7z": "warning";
    readonly tar: "warning";
    readonly gz: "warning";
};
/**
 * The extensions {@link FILE_TONE} actually names — the STRICT half of {@link FileExtension}.
 *
 * Annotate a literal with it (`const ext: KnownFileExtension = "xlsx"`) and a typo becomes a compile
 * error instead of a silently neutral chip. `FileTypeGlyph.extension` is the half-open union rather
 * than this one, because a real filesystem produces extensions no table can enumerate: anything
 * outside this set still renders — as `neutral`, by design — so widening the table is never a
 * breaking change for a caller who did not opt in.
 */
type KnownFileExtension = keyof typeof FILE_TONE;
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
type FileExtension = KnownFileExtension | (string & {});
/**
 * The tone for an extension already parsed out — the lookup {@link fileTone} performs, exposed on
 * its own because `FileTypeGlyph` takes the extension directly and must not re-parse a name.
 *
 * The cast widens the table's literal keys back to a string index on purpose: the keys are literals
 * so that {@link KnownFileExtension} exists, but the ARGUMENT here is half-open, and a
 * `KnownFileExtension`-keyed read would reject exactly the unlisted extensions this exists to answer
 * `"neutral"` for. `noUncheckedIndexedAccess` keeps the `??` load-bearing.
 */
declare function extensionTone(extension: FileExtension): SemanticColor;
/** The tone buckets in render order, for the Icons-page reference grid. */
declare const FILE_TONE_BUCKETS: readonly {
    tone: SemanticColor;
    label: string;
    extensions: readonly string[];
}[];
/** The tone for a whole file name or MIME string — parse, then look up. Never `undefined`.
 *
 * Kept as the one-call convenience for a caller holding a name; `FileTypeGlyph` itself does NOT use
 * it, because its prop is already the extension. Both routes end in {@link extensionTone}, so there
 * is still exactly one table and one answer. */
declare function fileTone(nameOrType: string | undefined): SemanticColor;
/**
 * Which string the glyph should read for a row: the MIME when it names a type a reader recognises,
 * and the file NAME otherwise.
 *
 * The `type` alone is not enough, and this is not a corner case — `application/vnd.ms-excel` is what
 * every browser reports for an `.xlsx`, and reading it literally printed a `VND.` chip in the neutral
 * tone. The NAME still says `xlsx`. The name alone is not enough either: an API-supplied attachment
 * may carry a MIME and no extension at all.
 */
declare function fileGlyphSource(file: {
    name: string;
    type?: string;
}): string;
/** The 40px tile both the dropzone hero and the file glyph sit in — one recipe, one place. */
declare const GLYPH_BOX = "relative size-10 shrink-0";

interface DropzoneProps extends Omit<useRender.ComponentProps<"button">, "children" | "onChange" | "color"> {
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
    /** Files that passed every rule. Named after the sibling `FileTrigger.onFilesChange`. */
    onFilesChange?: (files: File[]) => void;
    /** Everything that did not, each with exactly ONE reason. Fires with a non-empty array or not at
     *  all — never with `[]`. */
    onReject?: (rejections: readonly FileRejection[]) => void;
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
declare function Dropzone(props: DropzoneProps & InternalProps): React.JSX.Element;

/** Which row treatment. The same prop name `Table` already uses for the same kind of choice. */
type FileListTreatment = "bar" | "fill";
interface FileListProps extends Omit<React.ComponentPropsWithoutRef<"ul">, "children"> {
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
/**
 * The rows an upload produces — one `<li>` per file, in whichever treatment the host picks.
 *
 * An EMPTY list renders **nothing at all**: no `<ul>`, no placeholder. The `<Dropzone>` above it is
 * already the empty state, and `Callout` is a full-panel block by its own spec — which is why there
 * is no `empty` / `emptyMessage` prop to pass.
 */
declare function FileList(props: FileListProps): React.JSX.Element | null;

/**
 * What happened to one row.
 *
 * A closed set, so a future transition is a new MEMBER rather than a second callback, and every
 * behaviour derived from it lives in ONE table ({@link reduceUpload}).
 *
 * There is no `"remove"` member on purpose: removing a row is a LIST operation, not a transition of
 * a row, and `rows.filter(…)` is already its correct and obvious spelling.
 */
type UploadEvent = {
    type: "progress";
    percent: number;
} | {
    type: "complete";
} | {
    type: "failed";
    error: string;
} | {
    type: "retry";
};
/**
 * Apply one {@link UploadEvent} to one row. The ONLY correct way to move an {@link UploadFile}
 * between states.
 *
 * Four invariants a hand-written `.map()` keeps getting wrong:
 *   · `progress` NEVER touches `status` — a batch that reaches 100% has not been accepted yet, and
 *     deriving `"complete"` from the percentage is the reference's own bug;
 *   · `complete` pins `progress` to 100, so a row that finished on a `lengthComputable: false`
 *     stream does not render a stalled bar next to the word "Complete";
 *   · `failed` KEEPS the progress it reached (the bar is hidden at that status anyway) and sets the
 *     message the row shows in place of its size;
 *   · `retry` clears `error` — forget it and a retrying row shows a stale failure under a moving bar.
 *
 * Returns the same array identity when nothing changed (unknown `id`, or a `progress` event that
 * repeats the percent already stored), so a `setFiles(reduceUpload(…))` cannot spin a render loop
 * on a transport that reports the same integer twice.
 *
 * Exported one layer below {@link useUploads}, for the caller whose rows live somewhere the hook
 * cannot own them — a `useForm` field, a store, or a list fetched from the server on page load.
 */
declare function reduceUpload(rows: readonly UploadFile[], id: string, event: UploadEvent): UploadFile[];
/**
 * One batch byte count → a percent per file, by multipart write order.
 *
 * A request carrying M files reports ONE `loaded` for the whole body, so per-file progress has to be
 * attributed rather than measured. Multipart writes its parts sequentially in the order they were
 * appended, so the cumulative byte count maps onto the prefix sums of the sizes: everything before
 * the write head is 100, the part straddling it is partial, everything after is 0.
 *
 * Part headers and boundary delimiters are ignored — they are tens of bytes against a payload
 * measured in megabytes, and counting them would require knowing the boundary string, which belongs
 * to the caller's transport.
 *
 * A zero-byte file reads 100 as soon as the head reaches it: it has no bytes left to send.
 */
declare function splitBatchProgress(sizes: readonly number[], loaded: number): number[];
/** What a transport is handed. `onProgress` takes 0–100 for the whole request. */
interface UploadContext {
    /** Aborted by `listProps.onCancel`, by {@link UseUploadsResult.clear}, and on unmount. */
    signal: AbortSignal;
    /**
     * Report the request's progress, 0–100.
     *
     * With `batchSize: 1` this IS the row's percentage. Above 1 it is split across the batch's rows by
     * size, via {@link splitBatchProgress} — pass the whole request's percentage and the hook
     * attributes it. Pass `fileIndex` to address one file of the batch directly instead.
     */
    onProgress: (percent: number, fileIndex?: number) => void;
}
/**
 * The caller's wire, and the ONLY thing {@link useUploads} cannot supply.
 *
 * Receives exactly `batchSize` files (one by default) and resolves with **one result per file, in
 * the same order** — that array is what {@link UseUploadsResult.results} is keyed from, and it is
 * what a form actually submits. Reject to fail the request; reject with an `AbortError` (which
 * `AbortController` and `fetch` both produce) and the hook treats it as a cancel rather than a
 * failure, so no red row is left behind.
 */
type UploadTransport<T = unknown> = (files: File[], ctx: UploadContext) => Promise<readonly T[]>;
interface UseUploadsOptions<T = unknown> {
    /** **Required.** Your wire. @see UploadTransport */
    transport: UploadTransport<T>;
    /**
     * Files per request.
     *
     * Leave it at 1 unless the payloads are tiny and numerous — a batch endpoint costs you the three
     * per-row affordances `<FileList>` renders. Above 1, `listProps.onCancel` is **withheld** (one
     * request cannot cancel one of its files, and a button that kills the siblings would be lying),
     * a rejected request fails **every** row it carried, and a retry re-sends that ONE file alone
     * rather than re-uploading its healthy siblings. @default 1
     */
    batchSize?: number;
    /**
     * Requests in flight at once; the rest queue.
     *
     * Unlimited is worse than it looks. HTTP/1.1 browsers cap ~6 connections per origin, so anything
     * above that only queues where you cannot see it; on HTTP/2 they all multiplex over one connection
     * and share the same uplink, so twenty uploads each run at a twentieth of the speed and *all
     * twenty* finish late, where three lets seventeen finish early. @default 3
     */
    concurrency?: number;
}
interface UseUploadsResult<T = unknown> {
    /** The rows, in pick order. */
    files: UploadFile[];
    /**
     * Spread onto `<FileList>`.
     *
     * A nested bag rather than the top level, because spreading the whole result would push `add` and
     * `clear` onto the `<ul>` as unknown DOM attributes. Override any member after the spread
     * (`<FileList {...uploads.listProps} onRemove={mine} />`) to add your own side-effect.
     */
    listProps: Pick<FileListProps, "files" | "onCancel" | "onRemove" | "onRetry">;
    /** Hand this straight to `<Dropzone onFilesChange>` — the signatures match. */
    add: (files: File[]) => void;
    /** Abort everything in flight and empty the list. */
    clear: () => void;
    /** Rows still uploading, queued ones included. `> 0` is the disable condition for a Save button. */
    activeCount: number;
    /** What your transport resolved with, per completed row. Keyed by `UploadFile.id`. */
    results: ReadonlyMap<string, T>;
}
/**
 * Own an upload list: rows, progress, cancel, retry, a concurrency queue, and the results your
 * transport resolved with.
 *
 * ```tsx
 * const uploads = useUploads({
 *   transport: ([file], { signal, onProgress }) =>
 *     xhrUpload(file, { url: "/api/attachments", signal, onProgress }).then((r) => [r]),
 * });
 *
 * <Dropzone accept="image/*" fileCount={uploads.files.length} onFilesChange={uploads.add} />
 * <FileList {...uploads.listProps} />
 * ```
 */
declare function useUploads<T = unknown>({ transport, batchSize, concurrency }: UseUploadsOptions<T>): UseUploadsResult<T>;

export { useUploads as A, type BucketResult as B, Dropzone as D, FILE_TONE as F, GLYPH_BOX as G, type KnownFileExtension as K, type UploadContext as U, type DropzoneProps as a, FILE_TONE_BUCKETS as b, type FileExtension as c, FileList as d, type FileListProps as e, type FileListTreatment as f, type FileRejectReason as g, type FileRejection as h, type FileRules as i, type UploadEvent as j, type UploadFile as k, type UploadStatus as l, type UploadTransport as m, type UseUploadsOptions as n, type UseUploadsResult as o, bucketFiles as p, extensionTone as q, fileExtension as r, fileGlyphSource as s, fileTone as t, formatFileSize as u, invalidAcceptEntries as v, isFileTypeAccepted as w, reduceUpload as x, splitBatchProgress as y, toUploadFile as z };
