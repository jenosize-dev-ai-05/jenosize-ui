# Tag input

> A controlled multi-value field: type + Enter/comma to add removable pills; Backspace/ArrowLeft on an empty draft focuses the last pill (Untitled UI roving model) — Delete/Backspace then removes it. Two layouts — pills INSIDE the field (`TagInput`) or in a block BELOW it (`TagInputOuter`). Built on Base UI Field.

- **Status:** ready
- **Primitive:** Base UI `Field` wrapping a native `<input>` for the draft text (Base UI has no tags primitive — the add/remove/paste logic is our own `useTagInput` hook); one hidden `<input>` per tag is emitted for form submission.
- **Import:** `import { TagInput, TagInputOuter } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Two public components sharing one hook + pill:

```
<TagInput>                      ← pills INSIDE the field
 ├─ Field.Label                 ← required `*`: brand → red when invalid
 ├─ field shell (chrome: height · h-padding · ring · radius)
 │   └─ pill row                ← the scroll region (shared `useTagRow`, src/components/field/
 │                                tag-row.tsx): wraps + grows uncapped · `maxRows={1}` ⇒ one
 │                                sideways line · `maxRows={n>1}` ⇒ wrap into n rows, then vertical
 │       ├─ Tag pill × n        ← removable (X button)
 │       ├─ Field.Control       ← draft <input>
 │       └─ hidden <input> × n  ← form submission (name)
 ├─ Field.Description / Field.Error

<TagInputOuter>                 ← same field, pills in a block BELOW
 ├─ Field.Label
 ├─ field shell (single line) → Field.Control draft <input> + hidden inputs
 ├─ pills block (flex-wrap — free-standing, so it may grow taller)
 └─ Field.Description / Field.Error
```

## Usage

```tsx
import { TagInput, TagInputOuter } from "jenosize-ui";

export function Tags() {
  return (
    <>
      <TagInput label="Skills" defaultValue={["react", "typescript"]} onValueChange={(tags) => console.log(tags)} />
      <TagInputOuter label="Recipients" placeholder="Add email…" max={5} />
    </>
  );
}
```

### When this — and not `Combobox`

`TagInput` owns the **open vocabulary with nothing to suggest**: the user's typing IS the data
(keywords, hand-typed recipients, hashtags). There is no list, so the control is a plain **textbox**
and the interactions that matter are `separators`, **pasting a whole list**, `accept`, `max`,
`allowDuplicates` and `maxRows`.

The moment there IS a list to suggest from, it belongs to `Combobox` instead —
[`multiple`](combobox.md#multiple-chips-mode) for a closed set, or
[`creatable`](combobox.md#creatable-suggest-then-coin) when the user may also coin values. Don't
reach for `TagInput` to avoid a popup you actually want, and don't reach for `Combobox` here: it
would announce a popup that never opens. The full rule lives in
[API policy → closed vs open vocabulary](../api-policy.md#closed-vs-open-vocabulary--which-component-owns-a-multi-value-field).

## Props

Both components take the same props:

| Prop                    | Type                       | Default              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------- | -------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                  | `"sm" \| "md" \| "lg"`     | `"md"`               | Control height/padding/text size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `value`                 | `string[]`                 | —                    | Controlled tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `defaultValue`          | `string[]`                 | —                    | Uncontrolled initial tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `onValueChange`         | `(tags: string[]) => void` | —                    | Fires with the full list on any change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onTagAdded`            | `(tag: string) => void`    | —                    | Fires with the single tag just committed (typed, separator, or paste-split — once per pill).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `onTagRemoved`          | `(tag: string) => void`    | —                    | Fires with the single tag just removed (pill ✕, or Delete/Backspace on a focused pill).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `separators`            | `TagInputSeparator[]`      | `["enter", "comma"]` | Which keystrokes commit the draft into a tag: `"enter" \| "comma" \| "semicolon" \| "space" \| "tab"`. Each name also owns the one character a pasted list splits on (`enter` → newline, `tab` → tab).                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `max`                   | `number`                   | —                    | Maximum number of tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `allowDuplicates`       | `boolean`                  | `false`              | Allow the same tag twice.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `accept`                | `(tag: string) => boolean` | —                    | Reject a candidate when it returns false.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `placeholder`           | `string`                   | `"Add tag…"`         | Draft-input placeholder. Defaults to `TAG_INPUT_LABELS.placeholder`, so an app can set it once via the provider; this prop still wins per instance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `labels`                | `TagInputLabels`           | —                    | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `label`                 | `string`                   | —                    | Visible label; auto-associated with the draft input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `tooltip`               | `string`                   | —                    | Help-circle tooltip after the label (title line). Part of the shared Field frame contract — every Field control ships all ten.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `tooltipDescription`    | `string`                   | —                    | Secondary line under `tooltip`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `hint`                  | `ReactNode`                | —                    | Helper text. Hidden while an `error` shows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `invalid`               | `boolean`                  | `false`              | Error state + `aria-invalid`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `error`                 | `string`                   | `undefined`          | Error message; truthy `error` implies `invalid`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `required`              | `boolean`                  | `false`              | Required; label shows `*` (red when invalid).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `hideRequiredIndicator` | `boolean`                  | `false`              | Suppress the visual `*` while keeping `required` semantics (UUI parity).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `disabled`              | `boolean`                  | `false`              | Disables the field and removal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `fullWidth`             | `boolean`                  | `true`               | Whether the field column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the field with a width in `className` (`w-64`, `max-w-56`).                                                                                                                                                                                                                                                                                                                                                                                                      |
| `maxRows`               | `number`                   | —                    | **Cap** on rows of tags, so leaving it off means uncapped: the pills wrap and the control auto-resizes to fit them. `1` pins it to a fixed bar whose pills scroll **sideways** behind a left/right fade; `n > 1` wraps into at most n rows (row height measured at runtime, so the cap holds across sizes and fonts incl. Thai) and scrolls **vertically** behind a top/bottom fade (`useScrollFade`). Inner nests the scroll region inside the chrome so the border never fades; outer scrolls the pill block below. **The same prop, with the same three modes, is on `Select` (`display="tags"`) and `Combobox` (`multiple`)** — one contract via the shared `useTagRow`. |
| `name` / `id`           | `string`                   | —                    | Form name (one hidden input per tag) / draft-input id.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `className`             | `string`                   | —                    | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `leading`               | `ReactNode`                | —                    | Start slot: a **node** renders as an icon, a **string** as a muted text affix.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `trailing`              | `ReactNode`                | —                    | End slot; sits **outside** the component's own glyph, which shifts inward (the ordering rule — `src/components/field/shell.tsx`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `leadingAddon`          | `ReactNode`                | —                    | Bordered/interactive segment flush to the **start** edge — a unit, a `<NativeSelect seamless>`, or an icon `<Button seamless>`. Wrap static content in `<InputAddon>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `trailingAddon`         | `ReactNode`                | —                    | Bordered/interactive segment flush to the **end** edge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## Variants

- **layout** — `TagInput` (pills inside) · `TagInputOuter` (pills below). Two components, one hook.
- **size** — `"sm"` · **`"md"`** · `"lg"` (`min-h-9/10/11` for the inner field; text `--text-sm`/`--text-md`/`--text-md`; px 12/12/14 — left-tightening to 8/8/10 once pills are present, per UUI). Pills gap 6px at every size. The outer layout hides its `hint` once pills exist (the pill block replaces the helper line; `error` always shows). All corners `rounded-lg` (8px).
- **state** — **`"default"`** · `"error"`.

## States

- **focus-within** — 2px ring `--color-focus-ring` (`--color-focus-ring-error` in error).
- **focused pill (roving)** — Backspace/ArrowLeft on an empty draft focuses the last pill, which shows a 2px inset brand ring (UUI's `ring-2 ring-offset-[-2px]` look). Delete/Backspace removes it (focus slides to the pill that takes its slot, or back to the input); ←/→ walk the pills; → past the last pill returns to the input.
- **disabled** — fades via `opacity-50` + `cursor-not-allowed`; removal buttons disabled.
- **max reached** — further adds are ignored.
- **overflow (uncapped, the default)** — pills wrap and the control **auto-resizes** to fit them (UUI's layout). A pill is `shrink-0` at its natural width and keeps Tag's one-line pill — so an unbroken token wider than the control does NOT shrink, wrap, or ellipse: the row is `overflow-x-auto`, so it is clipped by the scroll region (behind a left/right fade, `useScrollFade` `axis: "horizontal"`) instead of escaping the ring. The masked element always sits INSIDE the chrome, so the ring is never faded, and the in-field row hides its scrollbar (`scrollbar-none`) because a 36–44px control has no room for one.
- **maxRows={1}** — one row: the pills stay on a single line (`flex-nowrap`) that scrolls sideways, so the control holds a fixed bar height however many tags there are — the fixed-geometry counterpart to the auto-resizing default.
- **maxRows={n>1}** — the tag area wraps and caps at exactly N rows by measuring the rendered row height (`useRowCap`, in the shared `field/tag-row.tsx`), so padding stays symmetric and it adapts to taller line boxes (e.g. Thai). The inner layout nests the scroll region inside the field chrome so the ring/border is never faded. Overflow is signalled by a subtle top/bottom fade mask (`useScrollFade`; native scrollbars auto-hide on macOS) that follows the scroll position; typing in the inner layout scrolls the caret back into view.
- **duplicate rejected** — a repeat tag is ignored unless `allowDuplicates`.
- **error** — red border/ring; `Field.Error` uses `--color-text-error-primary`; required `*` turns red.

## Tokens used

- `--color-bg-primary`
- `--color-bg-secondary` (pill fill)
- `--color-text-primary`
- `--color-text-secondary`
- `--color-text-quaternary`
- `--color-text-tertiary` (pill remove)
- `--color-text-brand-secondary`
- `--color-text-error-primary`
- `--color-border-primary`
- `--color-border-error_subtle`
- `--color-focus-ring`
- `--color-focus-ring-error`
- `rounded-lg` (8px)
- `--shadow-xs`
- `--font-sans`
- `--text-sm` / `--text-md`
- `--font-weight-medium`

## Accessibility

- The draft `<input>` is a real native input associated with `Field.Label`; `Field.Description`/`Field.Error` link via `aria-describedby`.
- Each pill's remove control is a real `<button>` with `aria-label="Remove <tag>"`; it is `tabIndex={-1}` but fully usable by pointer.
- **Keyboard removal is roving (UUI model):** pills are programmatically focusable (`tabIndex={-1}` — one Tab stop stays on the input). Backspace/ArrowLeft with the caret at the start of an empty draft focuses the last pill; Delete/Backspace removes the focused pill; ←/→ move between pills; → past the last pill returns to the input.
- Tags submit as repeated `name` values via hidden inputs.
- **`separators: ["…", "tab"]` never traps focus.** Tab only swallows the focus move when a tag was
  actually committed; an empty draft — or one rejected by `max`/duplicate/`accept` — tabs out
  normally, so the field can always be left by keyboard.

## Fixed by design

- **String tags only** — no `{value,label}` objects.
- **`separators` is a NAMED closed set**, not `string[]`. A raw string array mixed two vocabularies
  in one channel — `"Enter"` is a `KeyboardEvent.key`, `","` is a literal character — so
  `"Comma"`/`"Spacebar"`/`"COMMA"` all type-checked and all silently did nothing, and whether a
  separator also split a pasted list was derived from `s.length === 1` (spelling, not intent). Each
  name now owns exactly one commit key **and** one paste character, which is why
  `separators={["enter"]}` splits a pasted multi-line list. Adding a separator means adding a name
  to the union, not letting callers pass arbitrary keys (`["Escape"]` would have hijacked close).
- **No dropdown/autocomplete** — deliberately: this is the no-suggestions field, so it stays a plain
  textbox with no `role="combobox"`/`aria-expanded`. For suggestions use `Combobox multiple`, and for
  "suggest, then coin" use `Combobox creatable`.
- **No `color`/style props**; pill uses the neutral chip recipe. Error coloring comes only from `invalid`/`error`/validity.
