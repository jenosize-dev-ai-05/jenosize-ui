# Date input

> A segmented date/time field whose whole shape is ONE prop — `format` (`"dd/MM/yyyy HH:mm"`, date-fns tokens): which segments exist, their order, their separators, and the hour cycle. Drop the date tokens and it is a **time-only** field. Type digits with auto-advance, step with ↑/↓ (rollover; the year stops at `min`/`max`) — and anything it cannot accept stays as typed and is **reported, never rewritten** — plus a **Buddhist/Christian year era** (`era` — ค.ศ. / พ.ศ.). The emitted value is always canonical. Own-built on Base UI Field (Base UI has no date primitive).

- **Status:** ready
- **Primitive:** Base UI `Field` wrapping our own focusable `role="spinbutton"` segments + a hidden `<input>` carrying the composed ISO value. Base UI 1.6 ships no date/segment primitive, so the segment behavior (digit entry, arrow stepping, focus nav, a11y) is ours — keeping the single-headless-system rule (no second a11y library).
- **Value contract:** the internal model is canonical — Gregorian **CE** year, **0–23** hour — so the emitted `value`/`onValueChange` follows the format's SHAPE but never its display: `YYYY-MM-DD` (date), `YYYY-MM-DDTHH:mm[:ss]` (date+time), or `HH:mm[:ss]` (time-only). `era="be"` and `hh a` change what is shown, never what is emitted.
- **Import:** `import { DateInput } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## DateInput or DatePicker?

Both ship, and they are **deliberately different components with different value contracts**. State that
plainly rather than discovering it: the inconsistency is intentional, and a reader who trips over it will
otherwise assume it is a bug.

|              | `DateInput`                                                              | `DatePicker`                                                                                |
| ------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| **Value**    | ISO **string** (`"2026-08-05"`)                                          | **`Date`** (local midnight)                                                                 |
| **Entry**    | typed segments only                                                      | pick from a grid, or type inside the popover                                                |
| **Best for** | dense forms, DOB, keyboard-first data entry, a value you serialize as-is | choosing a date you need to _see in context_ — bookings, ranges, anything relative to today |
| **Range**    | none                                                                     | `DateRangePicker`                                                                           |
| **Presets**  | none                                                                     | `DATE_PRESETS`                                                                              |
| **Deps**     | none                                                                     | date-fns ＋ react-day-picker                                                                |

`DatePicker` **uses** this component for the typed row inside its popover rather than reimplementing
segments — so the two are one family in practice: `DateInput` is the field, `DatePicker` is the field
plus the grid. Full spec: `docs/components/date-picker.md` (which mirrors this table, so neither doc can
drift into contradicting the other).

## Anatomy

Public surface is a **single** `<DateInput>` component:

```
<DateInput>                     ← renders Field.Root
 ├─ Field.Label                 ← from `label` prop (required `*`: brand → red when invalid)
 ├─ field shell
 │   ├─ leading             ← optional node (e.g. calendar); not hidden — the node owns its semantics
 │   ├─ role="group"
 │   │   └─ N × role="spinbutton"  ← one per token in `format` (Month/Day/Year/Hour/Minute/Second/AM-PM)
 │   └─ Field.Control           ← hidden <input> holding the canonical value for that format
 ├─ Field.Description
 └─ Field.Error
```

## Usage

```tsx
import { DateInput } from "jenosize-ui";

export function Birthday() {
  return <DateInput label="Date of birth" max="2020-12-31" onValueChange={(iso) => console.log(iso)} />;
}

// Thai format: DD/MM/YYYY order + Buddhist era + 12-hour time — the field shows
// 15/03/2568, 01:30 PM; the value stays Gregorian ISO.
export function Appointment() {
  return (
    <DateInput
      label="นัดหมาย"
      era="be"
      format="dd/MM/yyyy hh:mm a"
      onValueChange={(iso) => console.log(iso)} // e.g. "2024-03-15T13:30"
    />
  );
}
```

## Props

| Prop                    | Type                              | Default        | Description                                                                                                                                                                                                                                                                                 |
| ----------------------- | --------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                  | `"sm" \| "md" \| "lg"`            | `"md"`         | Control height/padding/text size.                                                                                                                                                                                                                                                           |
| `value`                 | `string \| null`                  | —              | Controlled ISO value (`YYYY-MM-DD` or `…THH:mm[:ss]`) or `null` when incomplete.                                                                                                                                                                                                            |
| `defaultValue`          | `string`                          | —              | Uncontrolled initial ISO value.                                                                                                                                                                                                                                                             |
| `onValueChange`         | `(value: string \| null) => void` | —              | Fires with the ISO string (or `null` while incomplete — a year with fewer than 4 digits typed counts as incomplete). Always Gregorian.                                                                                                                                                      |
| `min` / `max`           | `string` (ISO, CE)                | —              | Bounds the FULL date (inclusive; a date-only bound admits any time on its day). Outside them the value is kept as typed, emits `null`, and reports `labels.outOfRange`. ↑/↓ on the year stops at the bound years.                                                                           |
| `format`                | `string`                          | `"MM/dd/yyyy"` | The field's shape as tokens: `yyyy MM dd` · `HH` (24h) or `hh`＋`a` (12h) · `mm ss`. Punctuation between tokens is a literal; a LETTER must be quoted, date-fns style (`yyyy-MM-dd'T'HH:mm`). Invalid ⇒ dev warning + fallback. Changing it at runtime re-emits the value in the new shape. |
| `era`                   | `"ce" \| "be"`                    | `"ce"`         | Year segment shown/typed as ค.ศ. or พ.ศ. (พ.ศ. = ค.ศ. + 543). Value stays CE.                                                                                                                                                                                                               |
| `leading`               | `ReactNode`                       | —              | Start slot: a **node** renders as an icon (e.g. a calendar), a **string** as a muted text affix. Not `aria-hidden` — the node owns its own a11y semantics (`docs/slot-policy.md`).                                                                                                          |
| `trailing`              | `ReactNode`                       | —              | End slot; pairs with `leading`. Same slot semantics.                                                                                                                                                                                                                                        |
| `leadingAddon`          | `ReactNode`                       | —              | Bordered/interactive segment flush to the **start** edge — a unit, a `<NativeSelect seamless>`, or an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. Sits outside `leading`.                                                                                              |
| `trailingAddon`         | `ReactNode`                       | —              | Bordered/interactive segment flush to the **end** edge (a "Today" button, a timezone select, …). Sits outside `trailing`.                                                                                                                                                                   |
| `label`                 | `string`                          | —              | Visible label; also names the segment group.                                                                                                                                                                                                                                                |
| `hint`                  | `ReactNode`                       | —              | Helper text. Hidden while an `error` shows.                                                                                                                                                                                                                                                 |
| `tooltip`               | `string`                          | —              | Help-circle tooltip trigger after the label (the tooltip's title line). Stays reachable even when the field is `disabled`.                                                                                                                                                                  |
| `tooltipDescription`    | `string`                          | —              | Optional secondary line under `tooltip` in the tooltip surface.                                                                                                                                                                                                                             |
| `invalid`               | `boolean`                         | `false`        | Error state + `aria-invalid`.                                                                                                                                                                                                                                                               |
| `error`                 | `string`                          | `undefined`    | Error message; truthy `error` implies `invalid`. While the field reports its own problem, its message is shown instead (reword via `labels`).                                                                                                                                               |
| `required`              | `boolean`                         | `false`        | Required; label shows `*` (red when invalid).                                                                                                                                                                                                                                               |
| `hideRequiredIndicator` | `boolean`                         | `false`        | Suppress the visual `*` while keeping `required` semantics.                                                                                                                                                                                                                                 |
| `disabled`              | `boolean`                         | `false`        | Disables the field.                                                                                                                                                                                                                                                                         |
| `fullWidth`             | `boolean`                         | `true`         | Whether the field column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the field with a width in `className` (`w-64`, `max-w-56`).                     |
| `name` / `id`           | `string`                          | —              | Form name (hidden ISO input) / field id.                                                                                                                                                                                                                                                    |
| `labels`                | `DateInputLabels`                 | —              | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                         |
| `className`             | `string`                          | —              | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                 |

## Variants

- **size** — `"sm"` (`h-9`) · **`"md"`** (`h-10`) · `"lg"` (`h-11`). All corners `rounded-lg` (8px).
- **era** — **`"ce"`** (ค.ศ., 4-digit Gregorian) · `"be"` (พ.ศ., year + 543); value stays Gregorian either way.
- **format** — **`"MM/dd/yyyy"`** (default) · `"dd/MM/yyyy"` (pairs with `era="be"`) · `"yyyy-MM-dd"` · `"dd/MM/yyyy HH:mm"` · `"MM/dd/yyyy, hh:mm:ss a"` · **`"HH:mm"` / `"hh:mm a"`** (time-only). Rules: a date needs all of `yyyy`/`MM`/`dd` or none; a time needs `HH|hh`＋`mm`; `ss` needs `mm`; `hh` needs `a`. An unparseable format warns in dev and falls back to the default rather than half-rendering.
- **state** — **`"default"`** · `"error"`.

## States

- **focus (segment)** — the focused segment highlights with `--color-bg-brand-solid` fill + `--color-fg-white` text and bumps to `font-medium` (UUI 1:1); the caret is transparent (segments are spinbuttons, not text carets).
- **focus-within (field)** — the shell shows a 2px ring `--color-focus-ring` (`--color-focus-ring-error` in error).
- **empty / placeholder** — unfilled segments show `MM`/`DD`/`YYYY` (and `--`/`AM` for time) in `--color-text-quaternary` (uppercase). Separators (`/`, `,`, `:`) render one stop lighter in `--color-fg-quaternary`.
- **min/max** — ↑/↓ on the year stops at the min/max years; a date typed or pasted outside them is reported (`outOfRange`), never pulled in. Day rolls within the month's length; month wraps 1↔12; hour/minute/second wrap within their range; and a reported value (31/04, month 13, hour 25) steps back INTO range.
- **overflow (long formats)** — a long format (date + time + seconds + AM/PM) can exceed a bounded field; the segment row always scrolls horizontally (`min-w-0 overflow-x-auto`, native scrollbar hidden) with a top/edge fade (`useScrollFade`) instead of spilling past the border. The shell keeps its ring/border crisp (the fade masks only the inner segment row).
- **disabled** — fades via `opacity-50` + `cursor-not-allowed`; segments are not focusable.
- **error** — red border/ring; `Field.Error` uses `--color-text-error-primary`; required `*` turns red.

## Clipboard

Segments are `spinbutton`s, not text inputs, so paste/copy are handled explicitly on the segment row (the events fire on the focused segment and bubble).

**Paste (⌘V / Ctrl+V)** writes every segment the clipboard **resolved** and leaves the rest of the field alone — a bare date dropped into a datetime field keeps the time already set. Nothing resolvable ⇒ the event is not consumed and the field simply does not change (a paste never half-fills the field with a guess). The field's own config settles every ambiguity:

| clipboard                               | read as                                                               | why                                                                                                                     |
| --------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `2024-03-15`, `2024-03-15T13:30`        | **Gregorian CE**, y-m-d                                               | the strict ISO form is the value the field itself emits, so it round-trips regardless of `era`                          |
| `15/03/2567`, `15-3-2567`, `15.03.2567` | date parts in the **format's order**, year in the **displayed `era`** | same reading as typing those digits into the segments                                                                   |
| `2567/03/15` (4-digit first)            | year-first, then month, day; year in the displayed `era`              | a 4-digit component can only be the year                                                                                |
| `13:30`, `13:30:45`, `01:30 PM`         | time, absorbed **only when the format has time segments**             | seconds only when the format asked for `ss`; a time without seconds sets `:00`; a time-only field drops any pasted date |
| `2567` (a lone integer)                 | the **focused segment only**, in display space                        | one number is not a date — it behaves exactly like typing it there                                                      |
| `03/15/24` (2-digit year)               | **rejected**                                                          | the year segment is 4-digit; guessing a century is worse than doing nothing                                             |
| `March 15`, `next tuesday`              | **rejected**                                                          | no month-name/natural-language parsing (see _Fixed by design_)                                                          |

Ambiguity rules worth knowing: a day/month pair is read in the FORMAT's order and only swapped when that reading is **impossible** and the swap is the single valid one (`15/03/2024` in an `mdy` field is Mar 15 — month 15 cannot exist); a valid ordered reading is never second-guessed. A bare `01:30` is 1 AM even in a 12-hour field — the period is never guessed. A pasted value is judged **exactly as a typed one is** — outside `min`/`max`, an impossible day (`2027-02-30`), a lone `14` into the month: kept as pasted and reported, never clamped — so paste can never reach a state the keyboard could not.

**Copy (⌘C / Ctrl+C)** writes the canonical ISO value, not the localised segment text — a date copied out of a `พ.ศ.` + `DD/MM` field pastes back as the same day into a `ค.ศ.` + `MM/DD` one. An incomplete field has no canonical value, so it copies nothing.

## Tokens used

- `--color-bg-primary`
- `--color-bg-brand-solid` (focused segment)
- `--color-text-primary`
- `--color-fg-white`
- `--color-text-secondary`
- `--color-text-quaternary`
- `--color-fg-quaternary` (leading icon)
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

- Each segment is `role="spinbutton"` with `aria-label` (Month/Day/Year/Hour/Minute/Second/AM-PM), `aria-valuemin/max/now`, and `aria-valuetext`; Arrow Up/Down step (rollover; the year stops at `min`/`max`), Arrow Left/Right move between segments, Backspace clears/steps back, and digit keys type with auto-advance. The AM/PM segment also toggles on Up/Down and accepts the `a`/`p` keys.
- Keydowns carrying `metaKey`/`ctrlKey`/`altKey` are ignored, so OS/browser chords keep working (⌘1 switches tab instead of typing a `1`) and ⌘C/⌘V reach the clipboard handlers.
- The segment group carries `aria-label` from `label`; a hidden `<input>` holds the ISO value for form submission and validity, wired through Base UI `Field`.
- `aria-invalid`, `Field.Description`, and `Field.Error` come from Field.

## What the field cannot accept is reported, never repaired

Every case keeps the digits exactly as typed, emits `null`, empties the hidden form input, and turns the
field invalid with one of three messages in the error slot. **That message wins over a caller's `error`**
while the problem lasts: the caller only ever saw `null`, so its message describes a value nobody typed
(a form's "Required" under a typed 32/01 tells the user the field is empty). Reword it with `labels`; once
the date is real, the caller's `error` shows as usual. This is the
answer `<input type="date">` gives (`value === ""` plus `validity.badInput`).

| What                                                                                                                    | Label key     | Default                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------- |
| a day its month lacks (29/02/2027, 31/04) · a date segment out of range (day 32 or 00, month 13, a พ.ศ. year below 544) | `invalidDate` | `"Enter a valid date"`                                                                        |
| a time segment out of range (hour 25, 13 on a 12-hour clock, minute 75)                                                 | `invalidTime` | `"Enter a valid time"`                                                                        |
| a complete date outside `min`/`max`                                                                                     | `outOfRange`  | `"Enter a date between {min} and {max}"` (or `on or after` / `on or before` for an open side) |

`outOfRange` is a `Label` function: it receives `{ min, max }` **already printed in the field's own
`format` order and `era`** (a พ.ศ. field names `31/12/2569`), `null` for an open side. A bad date is
named before a bad time; a range is judged only once nothing else is wrong.

It used to **rewrite**: finishing the year 2027 under 29/02 turned the 29 into a 28, picking April
under a 31 turned it into a 30, a second digit that overflowed restarted the segment (`13` → `3`,
`32` → `2`), and a year outside `min`/`max` was pulled to the bound — every one a change to a segment
the user had already typed, often while they were looking at a different one. Four rules keep it from
coming back:

- a segment TYPES against its own range, never a narrower one (bounded by Feb 2027, the day split `29`
  into a bare `9`), and an overflowing second digit is KEPT, not restarted;
- a first digit no in-range value starts with is a whole value — `7` in the minute is `07` — so 60–99
  there are reachable only by paste, which is reported the same way;
- a half-typed year judges nothing (29/02 is not flagged while `202` is still being typed), and emits
  `null` rather than a 1–3 digit year — `new Date(2, 1, 29)` is 1902-03-01;
- a value that is not a date is never emitted: `new Date("2027-02-29")` is Mar 1 in V8, so an
  impossible ISO string would hand the original bug to every consumer.

Inside `DatePicker`/`DateRangePicker` the typed row shows the same error, the draft and grid stay
put, and **Apply is disabled** until the row names a real, in-range day.

## Fixed by design

- **No calendar popover** — this is the typed segmented field, and the grid lives in `DatePicker`
  (see _DateInput or DatePicker?_ above). Not an absence any more: the two are positioned as distinct
  components, and `DatePicker` embeds THIS field for its typed row.
- **A fixed token vocabulary, not a formatter** — `format` accepts only fixed-width numeric segments (`yyyy MM dd HH hh mm ss`) plus `a`. `MMM` (a month NAME) would be a listbox, not a segment, and `yy` cannot round-trip a century — both are dev-time errors, not silent guesses. There is no locale prop: the caller writes the shape it wants.
- **No first-class range field** — a start/end pair is a two-field composition; no `DateRangeInput` component.
  `min`/`max` bound the **full date**, so binding the end field's `min` to the start value is a real
  ordering check: with `min="2026-08-10"`, `08/05/2026` is reported (`outOfRange`) and emits `null`
  (it was accepted until 0.3.3, when only the year was bounded). A form that needs its own wording for
  the pair can still validate it (`jenosize-ui/form`'s `after`/`before` rules) and pass `error`, which wins.
- **Value is always Gregorian ISO** — `era="be"` is a display concern only; `min`/`max` are given in CE.
- **No `color`/style props**; error coloring comes only from `invalid`/`error`/validity.
