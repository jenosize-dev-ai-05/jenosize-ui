# File trigger

> The headless file-dialog opener: wrap ANY element and pressing it opens the OS file picker. No visuals of its own — `accept` / `multiple` / folder / camera stay native. The field-styled picker (a filename field with an "Upload" button) is a **composition** of `Input` + a seamless add-on `Button`, not a component.

- **Status:** ready
- **Primitive:** none — a hidden native `<input type="file">` plus house polymorphism (`useRender` + `mergeProps`, no `as` prop). Nothing here is styled, so there is no Base UI part to wrap.
- **Import:** `import { FileTrigger } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react` (for `useRender` / `mergeProps` only)

## Anatomy

```
<FileTrigger>                      ← renders a fragment, never a wrapper element
 ├─ trigger                        ← EITHER: the element form — `<button>` by default,
 │                                    anything via `render={<Button …/>}`, labelled by `children`
 │  … or nothing at all            ← the render-fn form: `children={({ open }) => …}` renders
 │                                    NO trigger; you place your own surfaces and call `open()`
 └─ <input type="file">            ← hidden (display:none), tabIndex -1, aria-hidden:
                                      accept / multiple / capture / webkitdirectory / name
```

The **picker field** — the field-styled shape — is the render-fn form plus two library components:

```
<FileTrigger>{({ open }) => …}     ← one open(), shared by both surfaces
 └─ <Input readOnly value=… onClick={open}>          ← the filename display; the whole field picks
     └─ trailingAddon: <Button variant="secondary" seamless onClick={open}>Upload</Button>
                                     ← drops its own box, inherits the field's shell (one ring
                                       around the pair, hairline divider between them)
```

## Usage

```tsx
import { FileTrigger, Input, Button } from "jenosize-ui";

/* 1 · the element form — one trigger, no chrome */
export function UploadButton({ onFiles }: { onFiles: (files: File[]) => void }) {
  return (
    <FileTrigger accept="image/*" multiple onFilesChange={onFiles} render={<Button variant="secondary" />}>
      Upload images
    </FileTrigger>
  );
}

/* 2 · the render-fn form — the picker field (what a "file input" used to be) */
export function AttachmentField() {
  const [files, setFiles] = React.useState<File[]>([]);

  return (
    <FileTrigger accept=".pdf,.png,.jpg" onFilesChange={setFiles}>
      {({ open }) => (
        <Input
          label="Proof of address"
          hint="PDF or a photo of the document — max 10 MB."
          readOnly
          value={files[0]?.name ?? ""}
          placeholder="Choose a file"
          onClick={open}
          trailingAddon={
            <Button variant="secondary" seamless onClick={open}>
              Upload
            </Button>
          }
          fullWidth
        />
      )}
    </FileTrigger>
  );
}
```

Inside a form, don't hand-roll recipe 2 — `jenosize-ui/form` ships it bound: `<Form.FileInput name="docs" label="Attachments" multiple validate={{ maxFiles: 3 }} />`.

## Props

| Prop              | Type                                     | Default    | Description                                                                                             |
| ----------------- | ---------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| `children`        | `ReactNode \| (({ open }) => ReactNode)` | —          | A **node** labels the trigger we render; a **function** renders no trigger and hands you `open()`.      |
| `render`          | Base UI `render`                         | `<button>` | Wrap any element as the trigger (`render={<Button …/>}`); no `as` prop. Ignored in the render-fn form.  |
| `accept`          | `string`                                 | —          | Native `accept` filter (`"image/*"`, `".pdf,.docx"`). Filters the dialog; it is not a guarantee.        |
| `multiple`        | `boolean`                                | `false`    | Allow selecting more than one file.                                                                     |
| `defaultCamera`   | `"user" \| "environment"`                | —          | Mobile capture (`capture`) — front/rear camera. Desktop falls back to the dialog.                       |
| `acceptDirectory` | `boolean`                                | `false`    | Pick a whole directory (`webkitdirectory`); the selection expands to every file inside.                 |
| `onFilesChange`   | `(files: File[]) => void`                | —          | Fires with the selection. Re-picking the SAME file fires again (the input is cleared before each open). |
| `name`            | `string`                                 | —          | Form name for the **hidden file input**, so the pick rides a native submit / `FormData`.                |

Everything else spreads onto the trigger element (`type` defaults to `"button"`).

## Variants

- **None.** `FileTrigger` renders no visuals, so it has no variant/size/color axis: the trigger's
  appearance is entirely the element you pass to `render`. Reach for `Button`'s own
  `variant` · `size` · `iconOnly` there.
- Its **two forms** are the real axis: the **element form** (`children` is a node → one trigger) and
  the **render-fn form** (`children` is a function → no trigger, N surfaces sharing one `open()`).

## States

`FileTrigger` itself is stateless and unstyled — every visible state belongs to the element you render:

- **hover / focus-visible / active** — the trigger element's own (e.g. `Button`'s).
- **disabled** — there is no `disabled` prop here; disable the **element** (`<Button disabled>`), and
  in the picker field also drop the `Input`'s `onClick`, or dead-looking text still opens the dialog.
- **filled vs empty** (picker field) — the `Input` shows the filename in `--color-text-primary`, the placeholder
  in `--color-text-quaternary`; more than one file collapses to an "N files selected" summary you build.
- **invalid / error** (picker field) — the `Input`'s Field contract: `invalid` reddens the ring, a
  non-empty `error` also replaces the hint. File rules (type, size, required) are app logic — check
  them in `onFilesChange`.
- **loading** — no such state. Nothing here performs an upload; render progress yourself (the `Input`
  `hint` slot takes any node, so a progress bar fits).

## Tokens used

None — the component ships no classes at all. The picker-field composition inherits its tokens from
`Input` and `Button`:

- `--color-bg-primary`
- `--color-text-primary`
- `--color-text-quaternary`
- `--color-text-error-primary`
- `--color-border-primary`
- `--color-border-error_subtle`
- `--color-focus-ring`
- `--color-focus-ring-error`
- `rounded-lg` (8px)
- `--shadow-xs`
- `--text-sm` / `--text-md`

## Accessibility

- The trigger is a real focusable element (a `<button>` by default) — keyboard activation opens the
  dialog like a click. In the render-fn form, every surface you wire is yours to keep accessible: the
  picker field works because a readOnly `<Input>` is tab-focusable and the add-on is a real `<button>`.
- The hidden `<input type="file">` is `aria-hidden` + `tabIndex={-1}`, so the dialog has exactly one
  accessible entry point per trigger.
- Re-selecting the same file re-fires `onFilesChange` (the input value is cleared before each open).
- `name` submits through a native `<form>`, but **`required` cannot**: the input is `display:none`, so
  the browser cannot anchor a validation bubble to it. Validate on submit, or bind the field with
  `Form.FileInput` from `jenosize-ui/form`.
- An icon-only trigger needs its own name — `render={<Button iconOnly aria-label="Attach a file" …/>}`.

## Fixed by design

- **No visuals, ever** — no variant/size/color props. If you want a styled control, render one.
- **Not a dropzone** — no drag-and-drop surface of its own. Use **`<Dropzone>`** for that;
  `FileTrigger` is the click path it composes internally, so the two are the same dialog.
- **No upload** — no progress, no `loading`, no success state. It picks files; the network is yours.
  **`<FileList>`** is what renders an upload in flight (per-file status, progress, cancel and retry)
  — it still does not issue the request.
- **No controlled `files` value** — the selection is reported, never stored. Hold it in your own state
  (which is what makes "clear" a plain `setState`).
- **No `className`/`style`** of its own — there is no element of ours to style.

## Do / Don't

- ✅ Use the **element form** when one control picks: `render={<Button …/>}` + a label.
- ✅ Use the **render-fn form** when several surfaces must open the same dialog (the picker field, a
  clickable card, a menu row).
- ✅ Re-check type and size in `onFilesChange` — `accept` only filters the dialog.
- ✅ Use `name` for a native `FormData` submit; use `Form.FileInput` when the field lives in a form.
- ❌ Don't add `disabled` to `FileTrigger` — disable the element you render.
- ❌ Don't wrap the render-fn form's surfaces in a `<div onClick>`; wire `open()` to real controls so
  the keyboard path works.
- ❌ Don't expect native `required` to fire a bubble — the hidden input can't anchor one.
