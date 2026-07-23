# Tag input

> A controlled multi-value field: type + Enter/comma to add removable pills; Backspace/ArrowLeft on an empty draft focuses the last pill (Untitled UI roving model) — Delete/Backspace then removes it. Two layouts — pills INSIDE the field (`TagInput`) or in a block BELOW it (`TagInputOuter`). Built on Base UI Field.

- **Status:** draft
- **Primitive:** Base UI `Field` wrapping a native `<input>` for the draft text (Base UI has no tags primitive — the add/remove/paste logic is our own `useTagInput` hook); one hidden `<input>` per tag is emitted for form submission.
- **Import:** `import { TagInput, TagInputOuter } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Two public components sharing one hook + pill:

```
<TagInput>                      ← pills INSIDE the field (flex-wrap)
 ├─ Field.Label                 ← required `*`: brand → red when invalid
 ├─ field shell (flex-wrap)
 │   ├─ Tag pill × n            ← removable (X button)
 │   ├─ Field.Control           ← draft <input>
 │   └─ hidden <input> × n      ← form submission (name)
 ├─ Field.Description / Field.Error

<TagInputOuter>                 ← same field, pills in a block BELOW
 ├─ Field.Label
 ├─ field shell (single line) → Field.Control draft <input> + hidden inputs
 ├─ pills block (flex-wrap)
 └─ Field.Description / Field.Error
```

## Usage

```tsx
import { TagInput, TagInputOuter } from "jenosizeui";

export function Tags() {
  return (
    <>
      <TagInput label="Skills" defaultValue={["react", "typescript"]} onValueChange={(tags) => console.log(tags)} />
      <TagInputOuter label="Recipients" placeholder="Add email…" max={5} />
    </>
  );
}
```

## Props

Both components take the same props:

| Prop              | Type                       | Default          | Description                                                                                                                                                                                                                                                                                                       |
| ----------------- | -------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`            | `"sm" \| "md" \| "lg"`     | `"md"`           | Control height/padding/text size.                                                                                                                                                                                                                                                                                 |
| `value`           | `string[]`                 | —                | Controlled tags.                                                                                                                                                                                                                                                                                                  |
| `defaultValue`    | `string[]`                 | —                | Uncontrolled initial tags.                                                                                                                                                                                                                                                                                        |
| `onValueChange`   | `(tags: string[]) => void` | —                | Fires with the full list on any change.                                                                                                                                                                                                                                                                           |
| `onTagAdded`      | `(tag: string) => void`    | —                | Fires with the single tag just committed (typed, separator, or paste-split — once per pill).                                                                                                                                                                                                                      |
| `onTagRemoved`    | `(tag: string) => void`    | —                | Fires with the single tag just removed (pill ✕, or Delete/Backspace on a focused pill).                                                                                                                                                                                                                           |
| `separators`      | `string[]`                 | `["Enter", ","]` | Keys that commit the draft into a tag (paste splits on the char ones).                                                                                                                                                                                                                                            |
| `max`             | `number`                   | —                | Maximum number of tags.                                                                                                                                                                                                                                                                                           |
| `allowDuplicates` | `boolean`                  | `false`          | Allow the same tag twice.                                                                                                                                                                                                                                                                                         |
| `validate`        | `(tag: string) => boolean` | —                | Reject a candidate when it returns false.                                                                                                                                                                                                                                                                         |
| `placeholder`     | `string`                   | `"Add tag…"`     | Draft-input placeholder.                                                                                                                                                                                                                                                                                          |
| `label`           | `string`                   | —                | Visible label; auto-associated with the draft input.                                                                                                                                                                                                                                                              |
| `hint`            | `ReactNode`                | —                | Helper text. Hidden while an `error` shows.                                                                                                                                                                                                                                                                       |
| `invalid`         | `boolean`                  | `false`          | Error state + `aria-invalid`.                                                                                                                                                                                                                                                                                     |
| `error`           | `string`                   | `undefined`      | Error message; truthy `error` implies `invalid`.                                                                                                                                                                                                                                                                  |
| `required`        | `boolean`                  | `false`          | Required; label shows `*` (red when invalid).                                                                                                                                                                                                                                                                     |
| `disabled`        | `boolean`                  | `false`          | Disables the field and removal.                                                                                                                                                                                                                                                                                   |
| `fullWidth`       | `boolean`                  | `false`          | Stretch to `w-full`.                                                                                                                                                                                                                                                                                              |
| `maxRows`         | `number`                   | —                | Cap the visible height to exactly N rows of tags (measured at runtime, so it stays correct across sizes and fonts incl. Thai); the excess scrolls with a subtle top/bottom fade (`useScrollFade`). Inner nests the scroll region inside the chrome so the border never fades; outer scrolls the pill block below. |
| `name` / `id`     | `string`                   | —                | Form name (one hidden input per tag) / draft-input id.                                                                                                                                                                                                                                                            |
| `className`       | `string`                   | —                | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                                       |

## Variants

- **layout** — `TagInput` (pills inside) · `TagInputOuter` (pills below). Two components, one hook.
- **size** — `"sm"` · **`"md"`** · `"lg"` (`min-h-9/10/11` for the inner field; text `--text-sm`/`--text-md`/`--text-md`; px 12/12/14 — left-tightening to 8/8/10 once pills are present, per UUI). Pills gap 6px at every size. The outer layout hides its `hint` once pills exist (the pill block replaces the helper line; `error` always shows). All corners `--radius-md`.
- **state** — **`"default"`** · `"error"`.

## States

- **focus-within** — 2px ring `--color-ring` (`--color-ring-error` in error).
- **focused pill (roving)** — Backspace/ArrowLeft on an empty draft focuses the last pill, which shows a 2px inset brand ring (UUI's `ring-2 ring-offset-[-2px]` look). Delete/Backspace removes it (focus slides to the pill that takes its slot, or back to the input); ←/→ walk the pills; → past the last pill returns to the input.
- **disabled** — fades via `opacity-50` + `cursor-not-allowed`; removal buttons disabled.
- **max reached** — further adds are ignored.
- **maxRows** — when set, the tag area caps at exactly N rows by measuring the rendered row height (`useTagRowCap`), so padding stays symmetric and it adapts to taller line boxes (e.g. Thai). The inner layout nests the scroll region inside the field chrome so the ring/border is never faded. Overflow is signalled by a subtle top/bottom fade mask (`useScrollFade`; native scrollbars auto-hide on macOS) that follows the scroll position; typing in the inner layout scrolls the caret back into view.
- **duplicate rejected** — a repeat tag is ignored unless `allowDuplicates`.
- **error** — red border/ring; `Field.Error` uses `--color-fg-error`; required `*` turns red.

## Tokens used

- `--color-bg`
- `--color-bg-subtle` (pill fill)
- `--color-fg`
- `--color-fg-secondary`
- `--color-fg-subtle`
- `--color-fg-muted` (pill remove)
- `--color-fg-brand`
- `--color-fg-error`
- `--color-border-strong`
- `--color-border-error`
- `--color-ring`
- `--color-ring-error`
- `--radius-md`
- `--shadow-xs`
- `--font-sans`
- `--text-sm` / `--text-md`
- `--font-weight-medium`

## Accessibility

- The draft `<input>` is a real native input associated with `Field.Label`; `Field.Description`/`Field.Error` link via `aria-describedby`.
- Each pill's remove control is a real `<button>` with `aria-label="Remove <tag>"`; it is `tabIndex={-1}` but fully usable by pointer.
- **Keyboard removal is roving (UUI model):** pills are programmatically focusable (`tabIndex={-1}` — one Tab stop stays on the input). Backspace/ArrowLeft with the caret at the start of an empty draft focuses the last pill; Delete/Backspace removes the focused pill; ←/→ move between pills; → past the last pill returns to the input.
- Tags submit as repeated `name` values via hidden inputs.

## Fixed by design

- **String tags only** — no `{value,label}` objects.
- **No dropdown/autocomplete** — for suggestions use `Combobox`.
- **No `color`/style props**; pill uses the neutral chip recipe. Error coloring comes only from `invalid`/`error`/validity.
