# Date input

> A segmented date field (MM/DD/YYYY or DD/MM/YYYY via `segmentOrder`): type digits with auto-advance, arrow-key stepping with clamp + rollover. Optional **time** segments (`showTime`, 12/24-hour, minute/second) and a **Buddhist/Christian year era** (`era` — ค.ศ. / พ.ศ.). The emitted value is always Gregorian ISO. Own-built on Base UI Field (Base UI has no date primitive).

- **Status:** ready
- **Primitive:** Base UI `Field` wrapping our own focusable `role="spinbutton"` segments + a hidden `<input>` carrying the composed ISO value. Base UI 1.6 ships no date/segment primitive, so the segment behavior (digit entry, arrow stepping, focus nav, a11y) is ours — keeping the single-headless-system rule (no second a11y library).
- **Value contract:** the internal model is canonical — Gregorian **CE** year, **0–23** hour — so the emitted `value`/`onValueChange` is always a plain ISO string (`YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm[:ss]` with time), regardless of the display era or hour cycle. `era="be"` only shifts the **year segment** display by +543 (พ.ศ. = ค.ศ. + 543).
- **Import:** `import { DateInput } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Public surface is a **single** `<DateInput>` component:

```
<DateInput>                     ← renders Field.Root
 ├─ Field.Label                 ← from `label` prop (required `*`: brand → red when invalid)
 ├─ field shell
 │   ├─ leadingIcon             ← optional (e.g. calendar), decorative
 │   ├─ role="group"
 │   │   └─ N × role="spinbutton"  ← Month / Day / Year (+ Hour / Minute / Second / AM-PM when showTime)
 │   └─ Field.Control           ← hidden <input> holding "YYYY-MM-DD" (or "YYYY-MM-DDTHH:mm[:ss]")
 ├─ Field.Description
 └─ Field.Error
```

## Usage

```tsx
import { DateInput } from "jenosizeui";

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
      segmentOrder="dmy"
      showTime
      hourCycle={12}
      onValueChange={(iso) => console.log(iso)} // e.g. "2024-03-15T13:30"
    />
  );
}
```

## Props

| Prop                    | Type                              | Default     | Description                                                                                                                |
| ----------------------- | --------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| `size`                  | `"sm" \| "md" \| "lg"`            | `"md"`      | Control height/padding/text size.                                                                                          |
| `value`                 | `string \| null`                  | —           | Controlled ISO value (`YYYY-MM-DD` or `…THH:mm[:ss]`) or `null` when incomplete.                                           |
| `defaultValue`          | `string`                          | —           | Uncontrolled initial ISO value.                                                                                            |
| `onValueChange`         | `(value: string \| null) => void` | —           | Fires with the ISO string (or `null` while incomplete). Always Gregorian.                                                  |
| `min` / `max`           | `string` (ISO, CE)                | —           | Earliest/latest date — clamps the year segment.                                                                            |
| `showTime`              | `boolean`                         | `false`     | Append time segments after the date (value becomes a datetime).                                                            |
| `hourCycle`             | `12 \| 24`                        | `24`        | 12-hour (`01:30 PM`, adds AM/PM) or 24-hour (`13:30`).                                                                     |
| `timePrecision`         | `"minute" \| "second"`            | `"minute"`  | `HH:mm` or `HH:mm:ss`.                                                                                                     |
| `era`                   | `"ce" \| "be"`                    | `"ce"`      | Year segment shown/typed as ค.ศ. or พ.ศ. (พ.ศ. = ค.ศ. + 543). Value stays CE.                                              |
| `segmentOrder`          | `"mdy" \| "dmy"`                  | `"mdy"`     | Date-segment order: `MM/DD/YYYY` (US) or `DD/MM/YYYY` (Thai/intl). Display-only.                                           |
| `leadingIcon`           | `ReactNode`                       | —           | Optional decorative leading icon (e.g. a calendar).                                                                        |
| `trailingIcon`          | `ReactNode`                       | —           | Optional decorative trailing icon (e.g. a calendar); pairs with `leadingIcon`.                                             |
| `label`                 | `string`                          | —           | Visible label; also names the segment group.                                                                               |
| `hint`                  | `ReactNode`                       | —           | Helper text. Hidden while an `error` shows.                                                                                |
| `tooltip`               | `string`                          | —           | Help-circle tooltip trigger after the label (the tooltip's title line). Stays reachable even when the field is `disabled`. |
| `tooltipDescription`    | `string`                          | —           | Optional secondary line under `tooltip` in the tooltip surface.                                                            |
| `invalid`               | `boolean`                         | `false`     | Error state + `aria-invalid`.                                                                                              |
| `error`                 | `string`                          | `undefined` | Error message; truthy `error` implies `invalid`.                                                                           |
| `required`              | `boolean`                         | `false`     | Required; label shows `*` (red when invalid).                                                                              |
| `hideRequiredIndicator` | `boolean`                         | `false`     | Suppress the visual `*` while keeping `required` semantics.                                                                |
| `disabled`              | `boolean`                         | `false`     | Disables the field.                                                                                                        |
| `fullWidth`             | `boolean`                         | `false`     | Stretch to `w-full`.                                                                                                       |
| `name` / `id`           | `string`                          | —           | Form name (hidden ISO input) / field id.                                                                                   |
| `className`             | `string`                          | —           | **Layout/spacing only**, merged via `cn()`.                                                                                |

## Variants

- **size** — `"sm"` (`h-9`) · **`"md"`** (`h-10`) · `"lg"` (`h-11`). All corners `--radius-md`.
- **era** — **`"ce"`** (ค.ศ., 4-digit Gregorian) · `"be"` (พ.ศ., year + 543); value stays Gregorian either way.
- **segmentOrder** — **`"mdy"`** (`MM/DD/YYYY`) · `"dmy"` (`DD/MM/YYYY`, the conventional Thai order — pairs with `era="be"`). Display-only; the value stays ISO.
- **time** — off by default; `showTime` adds Hour/Minute (+ Second at `timePrecision="second"`, + AM/PM at `hourCycle={12}`).
- **state** — **`"default"`** · `"error"`.

## States

- **focus (segment)** — the focused segment highlights with `--color-bg-brand` fill + `--color-fg-on-brand` text and bumps to `font-medium` (UUI 1:1); the caret is transparent (segments are spinbuttons, not text carets).
- **focus-within (field)** — the shell shows a 2px ring `--color-ring` (`--color-ring-error` in error).
- **empty / placeholder** — unfilled segments show `MM`/`DD`/`YYYY` (and `--`/`AM` for time) in `--color-fg-subtle` (uppercase). Separators (`/`, `,`, `:`) render one stop lighter in `--color-fg-quaternary`.
- **min/max** — the year segment clamps to the min/max years; day rolls within the month's length; month wraps 1↔12; hour/minute/second wrap within their range.
- **overflow (long formats)** — a long format (date + time + seconds + AM/PM) can exceed a bounded field; the segment row always scrolls horizontally (`min-w-0 overflow-x-auto`, native scrollbar hidden) with a top/edge fade (`useScrollFade`) instead of spilling past the border. The shell keeps its ring/border crisp (the fade masks only the inner segment row).
- **disabled** — fades via `opacity-50` + `cursor-not-allowed`; segments are not focusable.
- **error** — red border/ring; `Field.Error` uses `--color-fg-error`; required `*` turns red.

## Tokens used

- `--color-bg`
- `--color-bg-brand` (focused segment)
- `--color-fg`
- `--color-fg-on-brand`
- `--color-fg-secondary`
- `--color-fg-subtle`
- `--color-fg-quaternary` (leading icon)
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

- Each segment is `role="spinbutton"` with `aria-label` (Month/Day/Year/Hour/Minute/Second/AM-PM), `aria-valuemin/max/now`, and `aria-valuetext`; Arrow Up/Down step + clamp/rollover, Arrow Left/Right move between segments, Backspace clears/steps back, and digit keys type with auto-advance. The AM/PM segment also toggles on Up/Down and accepts the `a`/`p` keys.
- The segment group carries `aria-label` from `label`; a hidden `<input>` holds the ISO value for form submission and validity, wired through Base UI `Field`.
- `aria-invalid`, `Field.Description`, and `Field.Error` come from Field.

## Fixed by design

- **No calendar popover** — this is the typed segmented field only (no month-grid picker).
- **Two fixed segment orders** — `segmentOrder` offers exactly `"mdy"` and `"dmy"`; there is no free-form locale/format string, and time always follows the date as `… , HH:mm[:ss] [AM/PM]`.
- **No first-class range field** — a start/end pair is a documented two-field composition (bind the end field's `min` to the start value); no `DateRangeInput` component.
- **Value is always Gregorian ISO** — `era="be"` is a display concern only; `min`/`max` are given in CE.
- **No `color`/style props**; error coloring comes only from `invalid`/`error`/validity.
