# Dropzone

> The drag-and-drop upload surface plus the progress rows it feeds: `Dropzone` takes files (drag, click, folder) and reports what passed and what did not; `FileList` renders one row per file with its status, its progress and its affordance.

- **Status:** ready
- **Primitive:** Base UI `Field` (validity/label/hint/error) + `useRender` (polymorphism) — drag-and-drop itself is hand-rolled, because **nothing headless ships it**: Base UI 1.6 has no `file`, `dropzone` or `upload` export at all.
- **Import:** `import { Dropzone, FileList, FileTypeGlyph, useUploads, reduceUpload, formatFileSize, toUploadFile } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Three components under one slug — the **Avatar precedent** (`avatar` ships `AvatarGroup`,
`AvatarLabelGroup`, `AvatarProfilePhoto` the same way). They compose by being written next to each
other; there is no shared context and no wrapper part to import. `FileTypeGlyph` is the third, and
the only one most callers never name: `FileList` renders it for every row already.

```
<Dropzone>                            ← Field.Root (label · hint · error) via FieldFrame
 ├─ <Field.Label>                     ← + required * + help tooltip
 ├─ <button type="button">            ← THE WHOLE SURFACE IS THE TARGET (one focusable element)
 │   ├─ hero tile                     ← 40px box + UploadCloudIcon, aria-hidden
 │   └─ "Click to upload or drag…"    ← a styled <span>, NOT a nested <button>
 ├─ <input type="file" hidden>        ← supplied by <FileTrigger>, never a second one
 └─ <Field.Description> / <Field.Error>

<FileList>                            ← a plain <ul>; renders NOTHING when `files` is empty
 └─ <li> per file
     ├─ glyph                         ← <FileTypeGlyph> by default, or your `fileIcon`
     ├─ name · size|error · status
     ├─ <Progress> (treatment="bar")  ← or the whole-row wash (treatment="fill")
     └─ ✕ / 🗑 + "Try again"
```

**One hint node, one announcement.** The reference puts its helper line INSIDE the box and reddens
it on a bad drop. Ours puts `hint` where every other Field control puts it — under the field, through
`Field.Description`, hidden while an error shows. Consistency inside the library outranks resemblance
to the reference (AGENTS §8), and it means the hint is announced exactly once.

## Usage

```tsx
import { Dropzone, FileList, useUploads, type UploadContext } from "jenosize-ui";

// Your wire, and the only thing the hook cannot supply. No URL, verb, multipart field name,
// response shape, retry policy or error string lives in jenosize-ui.
function post(files: File[], { signal, onProgress }: UploadContext): Promise<readonly string[]> {
  const body = new FormData();
  for (const file of files) body.append("file", file);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    signal.addEventListener("abort", () => xhr.abort(), { once: true });

    // THE percentage: bytes the browser has handed to the socket. A server cannot report this over
    // the request it is still receiving, and fetch() cannot measure it at all.
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve(JSON.parse(xhr.responseText) as string[])
        : reject(new Error(`Upload failed — the server said ${xhr.status}.`));
    xhr.onerror = () => reject(new Error("Upload failed — the connection dropped."));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));

    xhr.open("POST", "/api/attachments");
    xhr.send(body);
  });
}

export function Attachments() {
  const uploads = useUploads({
    transport: post,
    concurrency: 3, // requests in flight; the rest queue. DEFAULT — above ~6 only queues in the browser.
    batchSize: 1, // files per request. DEFAULT — above 1 withholds per-row cancel. Keep it at 1.
  });

  return (
    <div className="flex flex-col gap-4">
      <Dropzone
        label="Attachments"
        hint="PDF or images, up to 10 MB each"
        accept=".pdf,image/*"
        maxSize={10 * 1024 * 1024}
        maxFiles={5}
        fileCount={uploads.files.length}
        onFilesChange={uploads.add}
      />

      {/* files + onCancel + onRemove + onRetry, already wired. */}
      <FileList {...uploads.listProps} />

      <Button disabled={uploads.activeCount > 0}>Save</Button>
    </div>
  );
}
```

### Who owns the files — the state is ours, the wire is yours

**Split, and the split is the design.** `useUploads()` owns the row list, the progress writes, the
`AbortController`s, the retry and a concurrency queue. It does **not** own the network: you pass a
`transport`, and no URL, verb, multipart field name, response shape or error string ever enters
`src/`. There is not one `fetch` or `XMLHttpRequest` in this package.

That line is where it is for a reason. The transitions are OURS because we invented `UploadFile` and
the `STATUS` table that renders it — left to a `.map()` at every call site, the `progress === 100`
bug below is re-inventable at every call site. The transport is YOURS because everything in it is an
application decision, and error copy in particular is user-facing text, therefore i18n, therefore not
a component library's to hardcode.

_(This narrows an earlier "no hook, ever" position, which reasoned that without an engine a hook
would be `useState` in a trench coat. It was wrong about the engine: the queue, the abort bookkeeping
and the four transition invariants are one, and the call sites that hand-rolled them were ~60 lines
each. AGENTS §11's one-state-owner rule still does not bite — `useUploads` produces the `files`
array, it is not a second data channel into `<FileList>`, which still takes exactly `files`.)_

Two layers, so pick one:

- **`useUploads()`** — the default. Owns the list. `<FileList {...uploads.listProps} />`.
- **`reduceUpload(rows, id, event)`** — the transition table alone, for when your rows live somewhere
  the hook cannot own them: a `useForm` field, a store, or a list fetched from the server on load.

```tsx
// Rows you already own. `toUploadFile` is the File → row bridge; `reduceUpload` is every transition.
const [files, setFiles] = React.useState<UploadFile[]>([]);
const on = (id: string, event: UploadEvent) => setFiles((rows) => reduceUpload(rows, id, event));

<Dropzone onFilesChange={(picked) => setFiles((held) => [...held, ...picked.map(toUploadFile)])} />

<FileList
  files={files}
  onCancel={(row) => abort(row.id)}
  onRemove={(row) => setFiles((held) => held.filter((f) => f.id !== row.id))}
  onRetry={(row) => {
    on(row.id, { type: "retry" });
    send(row.id);
  }}
/>;
```

### Progress, cancel and the two limits

**Progress is measured in the browser, not reported by the server.** A server cannot push progress
back over the request it is still receiving; the number comes from `xhr.upload.onprogress` counting
bytes handed to the socket. Two consequences: `fetch()` cannot do it at all (streaming request bodies
need `duplex: "half"` + HTTP/2 and are Chrome-only, so use `XMLHttpRequest` when you want a
percentage), and **100% is not acceptance** — the last byte has left, the server has yet to answer.

**Cancel is `AbortController`.** `useUploads` creates one per request and hands you the signal;
aborting closes the socket. It does not tell your server to stop, so add a cleanup route if a partial
write matters.

```tsx
import { Dropzone, FileList, useUploads } from "jenosize-ui";

// Yours, not ours: the URL, the field name, the error copy, the response shape.
function post(file: File, { signal, onProgress }: { signal: AbortSignal; onProgress: (p: number) => void }) {
  return new Promise<{ id: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error(`The server said ${xhr.status}.`)));
    xhr.onerror = () => reject(new Error("Upload failed — the connection dropped."));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    const body = new FormData();
    body.append("file", file);
    xhr.open("POST", "/api/attachments");
    xhr.send(body);
  });
}

export function Attachments() {
  const uploads = useUploads({
    transport: ([file], ctx) => post(file!, ctx).then((r) => [r]),
  });

  return (
    <div className="flex flex-col gap-4">
      <Dropzone
        label="Attachments"
        hint="PDF or images, up to 10 MB each"
        accept=".pdf,image/*"
        maxSize={10 * 1024 * 1024}
        maxFiles={5}
        fileCount={uploads.files.length}
        onFilesChange={uploads.add}
      />
      <FileList {...uploads.listProps} />
    </div>
  );
}
```

**The two limits, and why the defaults are what they are.**

| Limit         | Default | Why not higher                                                                                                                                                                                                                                                                                |
| ------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `concurrency` | `3`     | HTTP/1.1 browsers cap ~6 connections per origin, so anything above 6 only queues where you cannot see it. On HTTP/2 they all multiplex over one connection and share the uplink, so 20 uploads each run at a twentieth of the speed and **all 20 finish late**; at 3, seventeen finish early. |
| `batchSize`   | `1`     | A batch endpoint costs three per-row affordances (see below). Raise it only when the payloads are tiny and numerous — hundreds of files under ~50 KB, where per-request overhead dominates.                                                                                                   |

**What `batchSize > 1` costs.** One request carrying M files reports ONE byte count, so per-file
progress is attributed rather than measured (`splitBatchProgress` walks the multipart write order,
which is why it weights by size and not by count). The other three are not recoverable, and the hook
is honest about each rather than faking it:

- **cancel** — `listProps.onCancel` is **withheld** entirely. One request cannot cancel one of its
  files, and a button that killed the siblings would be lying; `<FileList>` renders no affordance for
  an absent callback, so the row simply has none.
- **failure** — a rejected request fails **every** row it carried. Per-item failure would need your
  server to report per item.
- **retry** — re-sends that ONE file alone, rather than re-uploading its healthy siblings.

**Send one file per request even when your API accepts an array.** You keep exact progress, per-row
cancel and per-row retry — three affordances `<FileList>` already draws.

### Bar vs fill

Both are the reference's, and both ship. `bar` (the default) puts a real `<Progress>` under the meta
line and reads "Uploading… / Complete / Failed" in words. `fill` washes the whole row from the left
and reads a bare `37%`, with no `<Progress>` at all — the wash itself carries `role="progressbar"`.

Pick `bar` when the row stands alone and the words help; pick `fill` for a dense list where a
per-row track would be four stacked bars of noise.

**The wash is neutral `bg-secondary`, and stays that way.** A brand tint (`bg-brand-primary`) was
built and reverted: `fill` is the treatment you pick precisely so a dense list stays quiet, and a
coloured wash on every row reintroduces the noise `bar` was rejected for. A saturated `bg-brand-solid`
is doubly out — the row's own text sits on this wash, so it would force every text token to invert
mid-row, exactly at the moving edge.

### In a form

`Form.Dropzone` binds the surface to a `File[]` field with the same `FileValidate` rules
`Form.FileInput` uses. Three things differ from a bare `<Dropzone>`, all deliberate:

- **no `accept` / `maxSize` / `maxFiles` props** — they come from `validate`, so the numbers a drop
  is bucketed against and the numbers the resolver validates against cannot disagree;
- **a drop APPENDS**, and `fileCount` is supplied from the form value, so `maxFiles` bounds the list;
- **a rejection becomes the field's message** by default, through the same `Field.Error` a rule uses.

`Form.Uploads` is the OTHER timing, and the other value type: it takes `uploads={useUploads(…)}`, the
field holds `string[]` (the ids your transport returned), and it refuses the submit while anything is
in flight or failed. `accept`/`maxSize` are props there rather than rules — the value is ids, so a
resolver has nothing left to check them against — while `maxFiles` comes from `validate.maxItems`.

See `docs/form-api-v2.md` §4.3.

## Why this is not one component

A reader expecting `<FileUpload>` finds two names. The reason is that the list is genuinely useful
**alone** — an attachments panel on a record page has rows and no drop target — and fusing them would
put an empty list slot on every dropzone-only call. They stay one SLUG (one spec, one page, one
registry entry, two baselines) because they always ship together, which is the same trade `avatar`
already settled.

There is no compound namespace either. The reference's
`FileUpload.{Root,List,DropZone,ListItemProgressBar,ListItemProgressFill}` flattens away completely:
`Root` and `List` are dumb `flex flex-col gap-*` wrappers with no shared context, so `Root` becomes a
two-line caller composition, `List` becomes the `<ul>` `FileList` already renders, and the two list
items become `treatment`.

## Props

### `Dropzone`

| Prop                    | Type                                             | Default | Description                                                                                                                                                                          |
| ----------------------- | ------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `accept`                | `string`                                         | —       | HTML `accept` grammar (`"image/*"`, `".pdf,image/*"`). Filters the picker AND is re-checked on drop, because a drop bypasses the dialog. Dev-warns on an entry that can never match. |
| `multiple`              | `boolean`                                        | `true`  | Allow more than one file per drop/pick.                                                                                                                                              |
| `maxSize`               | `number`                                         | —       | Largest accepted file, in bytes. Over it rejects with reason `"size"`.                                                                                                               |
| `maxFiles`              | `number`                                         | —       | Total files allowed, counting `fileCount`.                                                                                                                                           |
| `fileCount`             | `number`                                         | `0`     | How many are already accepted, so `maxFiles` bounds the LIST and not one drop.                                                                                                       |
| `acceptDirectory`       | `boolean`                                        | `false` | Walk a dropped folder recursively. With it off a dropped folder rejects as `"directory"` rather than vanishing.                                                                      |
| `onFilesChange`         | `(files: File[]) => void`                        | —       | Files that passed every rule. Named after the sibling `FileTrigger.onFilesChange`.                                                                                                   |
| `onReject`              | `(rejections: readonly FileRejection[]) => void` | —       | Everything that did not, each with exactly ONE reason. Fires with a non-empty array or not at all.                                                                                   |
| `label`                 | `React.ReactNode`                                | —       | Visible label (`Field.Label`), part of the surface's accessible name.                                                                                                                |
| `tooltip`               | `string`                                         | —       | Help-circle tooltip after the label (title line).                                                                                                                                    |
| `tooltipDescription`    | `string`                                         | —       | Secondary line under `tooltip`.                                                                                                                                                      |
| `hint`                  | `React.ReactNode`                                | —       | Helper text under the surface. Hidden while an `error` shows.                                                                                                                        |
| `required`              | `boolean`                                        | `false` | Visible `*` plus a `", required"` in the accessible name (`aria-required` is illegal on a button).                                                                                   |
| `hideRequiredIndicator` | `boolean`                                        | `false` | Suppress the visual `*` while keeping the semantics.                                                                                                                                 |
| `invalid`               | `boolean`                                        | `false` | Error edge + `aria-invalid`. A non-empty `error` implies it.                                                                                                                         |
| `error`                 | `string`                                         | —       | Error message (`Field.Error`). A non-empty value also implies `invalid`.                                                                                                             |
| `disabled`              | `boolean`                                        | `false` | Blocks click, keyboard AND drop, and reaches `Field.Root`.                                                                                                                           |
| `fullWidth`             | `boolean`                                        | `true`  | Whether the field column takes `w-full`. Bound the field with a width in `className` instead of turning this off.                                                                    |
| `render`                | `useRender.RenderProp`                           | —       | House polymorphism for the surface element. There is no `as` prop.                                                                                                                   |
| `labels`                | `DropzoneLabels`                                 | —       | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                  |
| `className`             | `string`                                         | —       | Layout/spacing only, merged via `cn()` onto the field column. Never restyles the surface.                                                                                            |

### `FileList`

| Prop        | Type                                    | Default | Description                                                                                                                                         |
| ----------- | --------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `files`     | `readonly UploadFile[]`                 | —       | **Required.** The rows, and the only data channel — there is no self-managed mode. An empty array renders nothing at all.                           |
| `treatment` | `"bar" \| "fill"`                       | `"bar"` | `bar` reuses `<Progress valuePosition="right">`; `fill` washes the whole row and reads a bare percentage.                                           |
| `onRemove`  | `(file: UploadFile) => void`            | —       | Remove the row. Offered on every status EXCEPT `"uploading"`. Omit it and the affordance is absent — never a disabled ghost.                        |
| `onCancel`  | `(file: UploadFile) => void`            | —       | Stop an upload in flight. Offered only while `status === "uploading"`. The `AbortController` stays yours.                                           |
| `onRetry`   | `(file: UploadFile) => void`            | —       | Retry. Offered only while `status === "failed"`, as a "Try again" link.                                                                             |
| `fileIcon`  | `(file: UploadFile) => React.ReactNode` | —       | Override the 40px glyph. A function of DATA → NODE — it chooses what a glyph SAYS, never how the row is built. Never `aria-hidden`-wrapped.         |
| `labels`    | `FileListLabels`                        | —       | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`. |
| `className` | `string`                                | —       | Layout/spacing only, merged via `cn()` onto the `<ul>`. Never reaches a row.                                                                        |

### `useUploads`

`useUploads<T>(options)` — owns an upload list. Options:

| Prop          | Type                 | Default | Description                                                                                                                                                                   |
| ------------- | -------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `transport`   | `UploadTransport<T>` | —       | **Required.** Your wire. `(files, { signal, onProgress }) => Promise<readonly T[]>` — one result per file, same order. Reject with an `AbortError` and it counts as a cancel. |
| `batchSize`   | `number`             | `1`     | Files per request. Above 1, `onCancel` is withheld, a rejection fails every row it carried, and a retry re-sends one file alone.                                              |
| `concurrency` | `number`             | `3`     | Requests in flight; the rest queue. Above ~6 does nothing on HTTP/1.1, and slows everything on HTTP/2.                                                                        |

Returns:

| Prop          | Type                                                                    | Description                                                                                                          |
| ------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `files`       | `UploadFile[]`                                                          | The rows, in pick order.                                                                                             |
| `listProps`   | `Pick<FileListProps, "files" \| "onCancel" \| "onRemove" \| "onRetry">` | Spread onto `<FileList>`. A nested bag, so spreading it cannot push `add`/`clear` onto the `<ul>` as DOM attributes. |
| `add`         | `(files: File[]) => void`                                               | Hand straight to `<Dropzone onFilesChange>` — the signatures match.                                                  |
| `clear`       | `() => void`                                                            | Abort everything in flight and empty the list.                                                                       |
| `activeCount` | `number`                                                                | Rows still uploading, queued included. `> 0` is the disable condition for a Save button.                             |
| `results`     | `ReadonlyMap<string, T>`                                                | What your transport resolved with, per completed row, keyed by `UploadFile.id`. This is what a form submits.         |

### `reduceUpload` · `splitBatchProgress`

`reduceUpload(rows, id, event)` is the transition table alone, for rows the hook cannot own.
`UploadEvent` is a closed union — `{type:"progress",percent}` · `{type:"complete"}` ·
`{type:"failed",error}` · `{type:"retry"}`. There is no `"remove"` member: removing a row is a LIST
operation, and `rows.filter(…)` is already its spelling. It returns the same array identity when
nothing changed, so a repeated percent cannot spin a render loop.

`splitBatchProgress(sizes, loaded)` turns one batch byte count into a percent per file by multipart
write order. `useUploads` calls it for you when `batchSize > 1`.

### `FileTypeGlyph`

The 40px tile a `FileList` row leads with, exported so it can lead a row you draw yourself — a table
cell, an attachment chip, a detail header. `FileList` renders it by default, so you only import it
when you are NOT using `FileList`.

**It is not an icon, and it is deliberately not under `jenosize-ui/icons`.** An icon there is a fixed
drawing taking `IconProps` (`className` ＋ `strokeWidth`), interchangeable with its 2,642 neighbours.
This takes a data string and derives both its chip text and its tone at render time, so it is not
swappable with one. The `…Glyph` suffix says so, and settles a collision besides: `FileIcon` and
`FileTypeIcon` are both already Lucide exports in that catalogue.

| Prop        | Type                                  | Default | Description                                                                                                                                                         |
| ----------- | ------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `extension` | `KnownFileExtension \| (string & {})` | —       | **Required.** A bare extension, no dot (`"xlsx"`). NOT a file name and NOT a MIME — parse those with `fileExtension` / `fileGlyphSource`. `""` draws the bare page. |
| `className` | `string`                              | —       | Layout/spacing only, merged via `cn()`. The 40px box itself is `GLYPH_BOX` and is not overridable.                                                                  |

That is the whole surface. **There is no colour prop**, because the colour IS what the type means —
a caller who could contradict it could produce a green PDF that no table explains. One input, one
derivation, one answer.

#### The type is the subject, so it is required — and it is not a name

`extension` is required because a glyph with no type to name is not a file glyph, it is a rectangle.
It takes the extension itself rather than a file name for the reason AGENTS §4 gives: a prop must not
be looser than the thing it describes. A `nameOrType: string` described a whole filename while the
component only ever used four characters of it, and sniffing a vocabulary we own out of caller data
is what let `"q3.xlxs"` pass as a sheet.

Parsing is the caller's step, and both halves of it are exported:

```tsx
import { FileTypeGlyph, extensionTone, fileExtension, fileGlyphSource } from "jenosize-ui";
import type { KnownFileExtension } from "jenosize-ui";

<FileTypeGlyph extension="xlsx" />; // the known set — this is what autocompletes
<FileTypeGlyph extension={fileExtension(fileGlyphSource(file))} />; // a real row
<FileTypeGlyph extension="parquet" />; // unlisted still renders, as neutral

const sheet: KnownFileExtension = "xlsx"; // ✅ in the table
const typo: KnownFileExtension = "xlxs"; // ❌ compile error
extensionTone("parquet"); // → "neutral", by design
```

Use `fileGlyphSource(file)` before `fileExtension` when you hold an `UploadFile`: every browser
reports `application/vnd.ms-excel` for an `.xlsx`, and reading the MIME literally prints a `VND.`
chip.

#### How much of this is type-safe

The **output** is fully bounded; the **input** is half-open, and that split is deliberate.

`extensionTone(x)` returns `SemanticColor` — a closed six-member union, never `undefined`, never an
arbitrary colour. There is no way to reach a colour outside it.

`FileExtension` is `KnownFileExtension | (string & {})`. The open half is mandatory — a real
filesystem produces `.parquet`, `.dwg`, `.heif`, and `FileList` must render whatever a user drops.

Be precise about what the `(string & {})` half buys, because it is easy to over-read: `string & {}`
is **structurally identical to `string`**, so `FileExtension` accepts exactly what `string` accepts.
`"xlxs"` still compiles and renders a neutral chip, exactly like the legitimate `.bin` beside it. The
intersection is an **editor affordance** — TypeScript keeps the 27 members in the completion list
instead of absorbing them into `string` — not a compile-time guarantee, and no type-level test can
assert it (verified by mutation: collapsing the union to bare `string` breaks zero probes).

The enforceable half is `KnownFileExtension`, which you opt into on a literal.

**There is deliberately NO dev-warn on an unrecognised extension**, unlike `accept` or `format`. The
dominant call passes a runtime `file.name`, where unknown types are the normal case — a warning would
fire on every honest `.parquet` and teach callers to ignore it. `neutral` is a documented answer, not
an absorbed mistake.

`KnownFileExtension` is `keyof typeof FILE_TONE`, so it cannot drift from the table it describes —
`FILE_TONE` is declared `as const satisfies Record<string, SemanticColor>` precisely so the keys stay
literal. Widening the table is never breaking: an extension outside the union always rendered, it
just rendered `neutral`. The probes that pin both halves of the union — and the absence of `tone` and
`nameOrType` — live in `Dropzone.test-d.tsx` and run under `pnpm typecheck`.

Prefer `fileGlyphSource(file)` over `file.type` when you have an `UploadFile`: every browser reports
`application/vnd.ms-excel` for an `.xlsx`, and reading the MIME literally prints a `VND.` chip.

The whole tile is `aria-hidden` — it is our own fixed chrome, and the row's own text already
announces the file name. That is not the slot-policy violation AGENTS §4 warns about: the rule is
about a CALLER's node, and `FileList`'s `fileIcon` (the caller's seam) is never wrapped.

An unrecognised extension is `neutral`, which is a documented answer rather than an error — there is
no dev-warn, because every string is legitimate input. The six buckets are `FILE_TONE_BUCKETS`.

### `UploadFile`

| Prop       | Type                                    | Default | Description                                                                                 |
| ---------- | --------------------------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `id`       | `string`                                | —       | **Required.** Stable identity — the React key, and what every callback hands back.          |
| `name`     | `string`                                | —       | **Required.** File name as displayed; truncates at the row's width.                         |
| `size`     | `number`                                | —       | **Required.** Bytes, rendered through `formatFileSize`.                                     |
| `status`   | `"uploading" \| "complete" \| "failed"` | —       | **Required.** The ONE source of truth for the row's word, tint and affordance.              |
| `progress` | `number`                                | —       | 0–100. Meaningful only while `status === "uploading"`; ignored otherwise.                   |
| `type`     | `string`                                | —       | MIME (`"application/pdf"`) or a bare extension (`"pdf"`). Both work. Drives the glyph only. |
| `error`    | `string`                                | —       | Shown in place of the size line while `status === "failed"`.                                |

### `FileRejection`

| Prop     | Type                                         | Default | Description                                                                                                          |
| -------- | -------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| `file`   | `File`                                       | —       | **Required.** The file that was refused. A directory rejection carries a zero-byte stand-in named after the folder.  |
| `reason` | `"type" \| "size" \| "count" \| "directory"` | —       | **Required.** The ONE reason. A file never appears twice, and a future rule is a new member — not a fourth callback. |

### `FileRules`

The bag `bucketFiles()` decides against — the same names as the `Dropzone` props.

| Prop            | Type      | Default | Description                                                |
| --------------- | --------- | ------- | ---------------------------------------------------------- |
| `accept`        | `string`  | —       | HTML `accept` grammar. Absent or empty accepts everything. |
| `multiple`      | `boolean` | `true`  | Accept more than the first file.                           |
| `maxSize`       | `number`  | —       | Bytes.                                                     |
| `maxFiles`      | `number`  | —       | Total allowed, counting `existingCount`.                   |
| `existingCount` | `number`  | `0`     | How many are already accepted.                             |

## Variants

`FileList.treatment` is the ONE visual axis in the family.

| `treatment` | What changes                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **`bar`** ✱ | A real `<Progress valuePosition="right">` under the meta line; the status reads in words; the row's ring is on the `<li>` itself. |
| `fill`      | A `bg-secondary` wash slides in from the left UNDER a separately-layered ring; the status reads as a bare `37%`; no `<Progress>`. |

**There is no `size` axis on either component.** `Dropzone` is not a bar control, so the §4
`sm`/`md`/`lg` ladder does not apply to it, and the reference ships one size. See _Fixed by design_.

## States

**The zone**

| State         | Visual                                                                                                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| idle          | `bg-primary` + `ring-1 ring-secondary ring-inset`, `rounded-xl`                                                                                                                              |
| hover         | `hover:bg-secondary` — ours is a real button, so it owes one; the reference's inert `<div>` has no hover at all                                                                              |
| focus-visible | `outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2` on the BOX (the house outset recipe)                                                                             |
| dragging      | `ring-2 ring-brand` + a `bg-brand-primary` wash — the wash exists so the drag state out-reads the hover it replaces                                                                          |
| invalid       | `ring-error_subtle` + the message in `text-error-primary`. The reference reddens the hint only and leaves the edge gray; a field showing an error with no red edge fails our own States rule |
| disabled      | `cursor-not-allowed bg-secondary`, `opacity-50` on the hero tile, and the `<button>` is out of the tab order                                                                                 |

**A row**

| State       | Visual                                                                                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| uploading   | `UploadCloudIcon` `text-fg-quaternary` + "Uploading…" `text-quaternary`; a `<Progress>` (`bar`) or the wash (`fill`); affordance is `✕`                        |
| complete    | `CircleCheckIcon` `text-fg-success-primary` + "Complete" `text-success-primary`; no bar; affordance is `🗑`                                                     |
| failed      | `CircleXIcon` `text-fg-error-primary` + "Failed" `text-error-primary`, `ring-2 ring-error`, `UploadFile.error` replacing the size, a "Try again" link, and `🗑` |
| no callback | the affordance is ABSENT — never a disabled ghost button                                                                                                       |

## Tokens used

Surfaces `bg-primary` · `bg-secondary` · `bg-brand-primary` · the six `SOLID` fills from
`src/lib/color.ts` for the extension chip (`bg-error-solid` · `bg-utility-blue-600` ·
`bg-success-solid` · `bg-brand-solid` · `bg-warning-solid` · `bg-secondary-solid`, each with
`text-fg-white`).

Edges `ring-secondary` (the default) · `ring-primary` (the STRONG one — the hero tile and the row's
meta divider `bg-border-primary`) · `ring-brand` · `ring-error` · `ring-error_subtle`; focus
`outline-focus-ring`.

**Type (`text-*`)** `text-secondary` (the file name) · `text-tertiary` (the size, the zone's second
line) · `text-quaternary` ("Uploading…") · `text-brand-secondary` ("Click to upload") ·
`text-success-primary` / `text-error-primary` (the status words).

**Non-text foreground (`fg-*`)** `text-fg-secondary` (the hero's upload cloud) ·
`text-fg-quaternary` (the page glyph, the row's uploading cloud) · `text-fg-success-primary` /
`text-fg-error-primary` (the status glyphs) · `text-fg-white` (the chip label).

> The two families carry the same value at the same rank in LIGHT and diverge in DARK, so filing a
> glyph under `text-*` passes the light baseline and fails the dark one. The property prefix does not
> tell you which family a role belongs to — `text-fg-quaternary` is `fg-*`.

## Accessibility

- **The whole surface is ONE `<button type="button">`.** Enter and Space open the picker, `disabled`
  removes it from the tab order. The reference nests a real `<Button>` inside a `<label>` inside the
  drop `<div>` — a button in a button is invalid HTML and its target is a ~100px link in a ~400px box.
  Ours therefore renders "Click to upload" as a styled `<span>`: there is nothing else focusable.
- **The name is the label PLUS the surface's own text** ("Attachments Click to upload or drag and
  drop"), wired with `aria-labelledby` on both ids — `aria-labelledby` pointing at the label alone
  would REPLACE the content name.
- **`required` rides in the accessible name.** `aria-required` is illegal on a `role="button"`, so a
  visually-hidden `", required"` carries it — the same technique `FieldGroupFrame` uses for a
  checkbox group, which has no attribute to carry it either.
- **`aria-describedby` points at whichever message is showing** (hint, or error once one exists). The
  surface is not a `Field.Control`, so Base UI's automatic link has nothing to land on and the host
  wires it — exactly as `Select` / `Combobox` / `DateInput` do for their composite triggers.
- **Every per-row button names its file** — `aria-label={\`Remove ${name}\`}`, not a bare "Remove", or
  a five-row list announces five identical controls.
- **`<Progress>` gets `aria-label={\`Uploading ${name}\`}`** (it dev-warns without a name). In `fill`the wash itself carries`role="progressbar"`and the full value trio, because there is no`<Progress>` in that treatment to carry them.
- **The glyph is `aria-hidden`** — the row's `<p>` already says the file name, and a duplicated "PDF"
  is noise. A caller's `fileIcon` node is never wrapped: `aria-hidden` is a one-way door and the
  caller owns its own semantics.
- **A rejection is announced by the CALLER.** `onReject` is yours, so the component cannot know the
  wording — but the `error` you hand back renders through `Field.Error`. Wire the two together; the
  playground's "The drop, refused" story shows it.

## Fixed by design (what we deliberately do NOT expose)

- **No `useDropzone()`.** `useUploads()` owns the upload LIST; nothing owns the drop surface, which
  is stateless apart from its own drag-over flag.
- **No compound parts.** No `Dropzone.Root` / `.Trigger` / `FileList.Item`. `TIER_B` is empty and stays empty.
- **No `size` axis.** Not a bar control; the reference has one size.
- **No `empty` / `emptyMessage` on `FileList`.** An empty list renders nothing — the `Dropzone` above
  it is already the empty state, and `Callout` is a full-panel block by its own spec.
- **No upload transport.** `useUploads` holds the `AbortController` and drives the retry, but it never
  issues a request: there is no `fetch` or `XMLHttpRequest` in this package and no URL, verb, header,
  multipart field name, response shape, backoff policy or error string in its API. You pass a
  `transport`. On a bare `<FileList>`, `onCancel` / `onRetry` remain plain notifications.
- **No per-item batch failure.** With `batchSize > 1` a rejected request fails every row it carried.
  Reporting which one of five failed requires your server to say so, and there is no standard for that.
- **No image thumbnails.** `fileIcon` is the seam — a caller wanting an `URL.createObjectURL` preview
  writes it, including the `revokeObjectURL` lifecycle.
- **No paste-to-upload**, and **no `FileList` virtualization** (500 files render 500 rows).
- **No animation.** The reference's `motion.li` sits in an `AnimatePresence` with no `exit` variant,
  so only layout reflow was ever animated — nothing is lost, and no motion dependency is added.
- **`FileTypeGlyph` is internal.** Its two obvious public names, `FileTypeIcon` and `FileIcon`, are
  BOTH already Lucide exports in `jenosize-ui/icons`; promoting it later is purely additive.
- **Seamless (required decision — see `docs/seamless-policy.md`):** **not seamless** — neither
  component is ever placed inside another control's slot, so there is no host to take a box or a
  colour from.

## Do / Don't

- ✅ Wire `onReject` to the field's `error`, so a refused drop reports where a validation failure does.
- ✅ Give every row a stable `id` — it is the React key and the identity every callback hands back.
- ✅ Re-check type and size **server-side**. `accept` and `maxSize` are conveniences a `curl` ignores.
- ✅ Pass `fileCount` when you use `maxFiles`, or the bound silently applies to one drop instead of the list.
- ✅ Reach for `formatFileSize` when you render a size yourself, so your text matches ours exactly.
- ✅ Let `reduceUpload` write the transitions. All four invariants live in it, and a hand-rolled
  `.map()` re-invents the `progress === 100` bug below at every call site.
- ✅ Keep `concurrency` at 3 unless you measured otherwise, and keep `batchSize` at 1 unless the files
  are tiny and numerous — a batch endpoint costs per-row cancel, per-row failure and per-row retry.
- ❌ Don't use `progress === 100` as the status. That is a SECOND source of truth, and a file the
  server rejects at 100% then renders as complete AND failed — the exact bug the reference ships.
- ❌ Don't wrap a `fileIcon` node in `aria-hidden`. It is the caller's node and the caller owns its
  semantics; our own default hides itself because it is our chrome.
- ❌ Don't put a flat `min-w-*` on the column. A flex item's `min-width: auto` already floors it at
  min-content, and an explicit `min-width` REPLACES that floor.
- ❌ Don't hand-roll a second hidden `<input type="file">`. `FileTrigger` owns the clearing and the
  `cancel`-restore; a second one re-introduces the same-file-repick bug.
- ❌ Don't reach for `fetch` when you want a percentage. It cannot report upload progress outside a
  Chrome-only HTTP/2 streaming path; use `XMLHttpRequest`, or accept cancel-without-progress.
- ❌ Don't assume `xhr.abort()` stopped the server. It closes the socket; a partial write survives
  unless you add a cleanup route.
- ❌ Don't animate a demo's `progress` on a timer — the visual gate samples the page, and a moving
  number makes the baseline non-deterministic.
