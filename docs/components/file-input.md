# File input

> A field-styled file picker: a focusable readOnly filename field + a full-size trailing "Upload" button attached as an addon segment, over a hidden native file input. Built on Base UI Field. Not a dropzone. Ships a headless `FileUploadTrigger` companion.

- **Status:** draft
- **Primitive:** Base UI `Field`. The **visible readOnly text input is the `Field.Control`** (label/hint/error a11y wiring, tab focus, click-to-open); a hidden native `<input type="file">` keeps the OS dialog, `accept`, `multiple`, `required`, and form submission native.
- **Import:** `import { FileInput, FileUploadTrigger } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

```
<FileInput>                        ← renders Field.Root
 ├─ Field.Label                    ← from `label` (+ required `*`, + help-circle tooltip)
 ├─ row (two ATTACHED segments — UUI InputGroup with a trailing Button addon)
 │   ├─ filename segment           ← rounded-r-none shell; ring + 2px focus ring scoped HERE
 │   │   ├─ Field.Control          ← focusable readOnly input (filename / placeholder); click opens dialog
 │   │   └─ Spinner                ← absolute right-3, when `loading` (input gains pr-9)
 │   ├─ Button "Upload"            ← FULL field size, secondary, attached flush (-ml-px, rounded-l-none)
 │   └─ <input type="file">        ← hidden (sr-only) native input: accept/multiple/required/name
 ├─ Field.Description              ← from `hint` (hidden while an error shows)
 └─ Field.Error                    ← from `error` / Field validity
```

`FileUploadTrigger` (same folder, re-exported from `FileInput.tsx`) is headless: any
trigger (default `<button>`, or `render={<Button …/>}`) + a hidden file input.

## Usage

```tsx
import { FileInput, FileUploadTrigger, Button } from "jenosizeui";

export function AvatarUpload() {
  return <FileInput label="Profile photo" accept="image/*" hint="SVG, PNG, JPG or GIF (max 2MB)." onFilesChange={(files) => console.log(files)} />;
}

export function AnyTrigger() {
  return (
    <FileUploadTrigger accept="image/*" onFilesChange={(files) => console.log(files)} render={<Button variant="secondary" />}>
      Upload image
    </FileUploadTrigger>
  );
}
```

## Props

| Prop                 | Type                      | Default           | Description                                                                           |
| -------------------- | ------------------------- | ----------------- | ------------------------------------------------------------------------------------- |
| `size`               | `"sm" \| "md" \| "lg"`    | `"md"`            | Field height/padding/text size; the trigger Button matches the field size.            |
| `accept`             | `string`                  | —                 | Native `accept` filter.                                                               |
| `multiple`           | `boolean`                 | `false`           | Allow selecting more than one file.                                                   |
| `onFilesChange`      | `(files: File[]) => void` | —                 | Fires with the selected files on change (re-selecting the same file fires again).     |
| `loading`            | `boolean`                 | `false`           | Shows a spinner in the field + `aria-busy`. **Disables nothing** — stays interactive. |
| `buttonLabel`        | `string`                  | `"Upload"`        | Trailing button label.                                                                |
| `placeholder`        | `string`                  | `"Choose a file"` | Text shown when nothing is selected.                                                  |
| `label`              | `string`                  | —                 | Visible label; auto-associated with the filename field.                               |
| `tooltip`            | `string`                  | —                 | Help-circle tooltip after the label (title line).                                     |
| `tooltipDescription` | `string`                  | —                 | Secondary line under `tooltip` in the tooltip surface.                                |
| `hint`               | `ReactNode`               | —                 | Helper text (`Field.Description`). Hidden while an `error` shows.                     |
| `invalid`            | `boolean`                 | `false`           | Error state + `aria-invalid`.                                                         |
| `error`              | `string`                  | `undefined`       | Error message; a truthy `error` implies `invalid`.                                    |
| `required`           | `boolean`                 | `false`           | Required (rides the native file input); label shows `*` (brand → red when invalid).   |
| `disabled`           | `boolean`                 | `false`           | Disables the field and trigger.                                                       |
| `fullWidth`          | `boolean`                 | `false`           | Stretch to `w-full`.                                                                  |
| `name` / `id`        | `string`                  | —                 | Form name / id — both on the hidden native file input.                                |
| `className`          | `string`                  | —                 | **Layout/spacing only**, merged via `cn()`.                                           |

### FileUploadTrigger

| Prop              | Type                      | Default | Description                                                      |
| ----------------- | ------------------------- | ------- | ---------------------------------------------------------------- |
| `render`          | Base UI `render`          | button  | Wrap any trigger element (`render={<Button …/>}`); no `as` prop. |
| `accept`          | `string`                  | —       | Native `accept` filter.                                          |
| `multiple`        | `boolean`                 | `false` | Allow multiple files.                                            |
| `defaultCamera`   | `"user" \| "environment"` | —       | Mobile capture (`capture` attribute) — front/rear camera.        |
| `acceptDirectory` | `boolean`                 | `false` | Pick a whole directory (`webkitdirectory`).                      |
| `onFilesChange`   | `(files: File[]) => void` | —       | Fires with the selection.                                        |

## Variants

- **size** — `"sm"` (`h-9`) · **`"md"`** (`h-10`) · `"lg"` (`h-11`). The trigger `Button` is the SAME size as the field, attached as a trailing addon (`-ml-px`, `rounded-l-none`, flat `shadow-xs`; sm widens to the UUI in-group `px-3.5`, while md `px-3.5 text-sm` and lg `px-4 text-md gap-1.5` already match UUI's in-group geometry natively). Outer corners `--radius-md`; inner corners square.
- **state** — **`"default"`** · `"error"` (border `--color-border-error`, ring `--color-ring-error`).

## States

- **hover** — the trigger button shows its own `secondary` hover; the field shows `cursor-pointer`.
- **focus-visible** — the FILENAME SEGMENT (only) shows a 2px inset ring `--color-ring` (`--color-ring-error` in error) on focus-within; the trigger uses its own outset Button outline — never both at once.
- **loading** — the UUI 16px track+arc spinner (`--color-fg-quaternary`) sits absolute right-3; the input gains `pr-9`; `aria-busy` is set. **Nothing disables or fades.**
- **disabled** — each segment fades once via `opacity-50` + `cursor-not-allowed` (the trigger Button neutralizes its own `disabled:opacity-50` so it never double-fades).
- **filled vs empty** — filename value is `--color-fg`; the placeholder is `--color-fg-subtle`.
- **error** — red border/ring on the filename segment; `Field.Error` uses `--color-fg-error`; required `*` turns red.

## Tokens used

- `--color-bg`
- `--color-fg`
- `--color-fg-secondary`
- `--color-fg-subtle`
- `--color-fg-muted`
- `--color-fg-quaternary`
- `--color-fg-brand-tertiary`
- `--color-fg-error`
- `--color-border-strong`
- `--color-border-error`
- `--color-ring`
- `--color-ring-error`
- `--radius-md`
- `--shadow-xs`
- `--font-sans`
- `--text-sm` / `--text-md`
- `--font-weight-medium` / `--font-weight-semibold`

## Accessibility

- The **labeled control is the visible readOnly filename input** (UUI structure): it takes tab focus, `aria-invalid`, and `aria-describedby` to the hint/error; clicking it opens the OS dialog.
- The real `<input type="file">` is `sr-only` + `aria-hidden` + `tabIndex={-1}` — it keeps native `accept`/`multiple`/`required`/`name`, so FormData and constraint validation work (sr-only, not `display:none`, so the required bubble can anchor).
- The trigger is a real full-size `<button>`; `loading` sets `aria-busy` on the field and disables nothing.
- Re-selecting the same file re-fires `onFilesChange` (the input value is cleared before each dialog open).

## Fixed by design

- **Not a dropzone** — no drag-and-drop surface (use a dedicated component if needed).
- **No thumbnail/preview list** — the display is filename text only (single) or an "N files selected" summary.
- **No `color`/style props**; error coloring comes only from `invalid`/`error`/validity.
- **No per-part `className`/`style`**; `className` only adjusts outer layout.
- **No controlled `files` value / programmatic clear** (selection state is internal) — backlog.

## Do / Don't

- ✅ Use `label` + `hint` + `error` and let Field own the a11y wiring; validate in `onFilesChange` and flip `error`.
- ✅ Use `accept`/`multiple`/`required`/`name` — they ride the real native file input, so FormData and the native required bubble just work.
- ✅ Use `FileUploadTrigger` with `render={<Button …/>}` when you want a bare trigger without field chrome (camera capture / folder pick included).
- ✅ Use `fullWidth` to stretch, `className` for grid placement only.
- ❌ Don't hand-roll a `<label>`/error around `<FileInput>` — the auto-association breaks.
- ❌ Don't use `loading` as a disable — it deliberately keeps everything interactive (UUI); use `disabled` to lock the control.
- ❌ Don't use `className` to recolor the segments, ring, or button.
- ❌ Don't build drag-and-drop or preview grids on top of this — it's a field-styled picker, not a dropzone.
