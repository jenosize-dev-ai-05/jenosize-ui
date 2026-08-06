# Switch

> A binary on/off toggle with a sliding thumb, fixed brand styling, and an optional label + supporting-text hint.

- **Status:** ready
- **Primitive:** Base UI `Switch.Root` + `Switch.Thumb` — gives `role="switch"`, `aria-checked`, keyboard toggle, and a hidden form input for free; styling is ours.
- **Import:** `import { Switch } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

The consumer renders a single `<Switch>`. Internally it composes the Base UI primitive parts plus an optional label + hint text column; those internal parts are NOT re-exported.

```
Switch                       (styled wrapper, flex row, items-start)
 ├─ Switch.Root   (Base UI)  the track — renders role="switch" button + hidden input
 │   └─ Switch.Thumb (Base UI)  the sliding knob
 └─ <span>                   optional text column, rendered when `label` or `hint` is set (right of the track)
     ├─ <span>               the label (when `label` is set)
     └─ <span>               the supporting-text hint (when `hint` is set)

The whole row is wrapped in one implicit `<label>` (the shared `field/option-row` scaffold used by
Radio/Checkbox/Switch), so clicking ANY of the text — label or hint — toggles the switch.
```

## Usage

```tsx
import { Switch } from "jenosizeui";
import { useState } from "react";

function NotificationToggle() {
  const [enabled, setEnabled] = useState(false);

  return <Switch checked={enabled} onCheckedChange={setEnabled} label="Enable notifications" size="md" name="notifications" />;
}

// Uncontrolled, no label:
<Switch defaultChecked size="lg" aria-label="Dark mode" />;

// With supporting text:
<Switch label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />;

// In a native form — the hidden input submits `marketing=yes` while on and is
// omitted while off; `required` blocks submit until the switch is on:
<form onSubmit={handleSubmit}>
  <Switch name="marketing" value="yes" label="Marketing emails" defaultChecked />
  <Switch name="terms" value="accepted" required label="Accept the terms" />
  <button type="submit">Save</button>
</form>;

// onCheckedChange also forwards the native event as its second argument:
<Switch label="Weekly digest" onCheckedChange={(checked, event) => console.log(checked, event.type)} />;
```

## Props

### `<Switch>`

| Prop              | Type                                       | Default        | Description                                                                                                                                                                           |
| ----------------- | ------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`            | `"md" \| "lg"`                             | `"md"`         | Track + thumb dimensions. See Variants.                                                                                                                                               |
| `label`           | `string`                                   | `undefined`    | Optional text shown to the right of the track; associated to the switch and clickable to toggle. Omit and pass `aria-label` for an icon-only/standalone switch.                       |
| `hint`            | `ReactNode`                                | `undefined`    | Optional supporting text rendered under the `label`. Clickable as part of the whole-row label (clicking it toggles); not an accessible name — pair it with `label` (or `aria-label`). |
| `checked`         | `boolean`                                  | `undefined`    | Controlled on/off state. Pair with `onCheckedChange`.                                                                                                                                 |
| `defaultChecked`  | `boolean`                                  | `false`        | Initial state for uncontrolled usage.                                                                                                                                                 |
| `onCheckedChange` | `(checked: boolean, event: Event) => void` | `undefined`    | Fires when the user toggles. `event` is forwarded from Base UI.                                                                                                                       |
| `bordered`        | `boolean`                                  | `false`        | Wrap the switch + text in a full-width card whose border turns brand (`--color-border-brand`) + ring when checked. Shared with RadioGroup via `field/option-row`.                     |
| `disabled`        | `boolean`                                  | `false`        | Dims the control and blocks interaction.                                                                                                                                              |
| `required`        | `boolean`                                  | `false`        | Marks the underlying hidden input required for native form validation.                                                                                                                |
| `name`            | `string`                                   | `undefined`    | Name of the hidden input submitted with a form.                                                                                                                                       |
| `value`           | `string`                                   | `"on"`         | Value submitted when checked.                                                                                                                                                         |
| `id`              | `string`                                   | auto (`useId`) | Id used to wire `label` ↔ switch. Auto-generated when omitted.                                                                                                                        |
| `className`       | `string`                                   | `undefined`    | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                            |

## Variants

One axis only: **size**. The on/off appearance is a State, not a variant, and the on color is always brand (no color axis).

| `size`             | Track                                            | Thumb           | Travel          | Row gap | Label/hint text |
| ------------------ | ------------------------------------------------ | --------------- | --------------- | ------- | --------------- |
| **`md`** (default) | `h-5 w-9` (20×36px), `--radius-full`, 2px inset  | `size-4` (16px) | `translate-x-4` | `gap-2` | `text-sm`       |
| `lg`               | `h-6 w-11` (24×44px), `--radius-full`, 2px inset | `size-5` (20px) | `translate-x-5` | `gap-3` | `text-md`       |

- Track fill (on): `--color-bg-brand-solid`; track fill (off): `--color-bg-tertiary`; resting hairline `ring-[0.5px] ring-inset` in `--color-border-secondary` (vanishes under the brand fill when on).
- Thumb: always `--color-fg-white` (white in both themes) with `--shadow-sm`, `--radius-full`.
- Label text: color `--color-text-secondary`, weight `--font-weight-medium`, size-scaled (`text-sm` at `md`, `text-md` at `lg`). Hint text: `--color-text-tertiary`, same size; at `lg` a `gap-0.5` sits between label and hint. The row is `items-start` (pill height == label line-height, so it reads centered).

## States

- **off** (`data-unchecked`): track `--color-bg-tertiary` with the resting hairline; thumb parked left at the inset.
- **on** (`data-checked`): track `--color-bg-brand-solid`; thumb slides right by the size's travel. Track color animates `duration-150 ease-linear`; thumb `translate` animates `duration-150 ease-in-out`.
- **hover** (enabled): only the **on**-track darkens to `--color-bg-brand-solid_hover`. The off-track has no hover change (matching Untitled UI).
- **focus-visible**: 2px CSS `outline` in `--color-focus-ring` at a 2px transparent offset (`outline-offset-2`, never clipped). No ring on mouse press.
- **disabled** (`data-disabled`): only the pill fades to `opacity-50` with `cursor-not-allowed`; the label keeps its full `--color-text-secondary` color (matching Untitled UI). Off-track stays `--color-bg-tertiary`, on-track stays `--color-bg-brand-solid`.
- **bordered / card** (`bordered`): the switch + text sit in a full-width card (`rounded-xl border border-secondary`, `p-3` at md / `p-4` at lg). When checked, the card highlights via `has-[[data-checked]]`: border → `--color-border-brand` plus a 1px brand ring. No background fill.

(No press/active fill change, and no loading, error, open, or indeterminate states — a switch is on/off only.)

## Tokens used

- `--color-bg-brand-solid` — on-track fill
- `--color-bg-brand-solid_hover` — on-track hover fill
- `--color-bg-tertiary` — off-track fill
- `--color-border-secondary` — resting track hairline (`ring-[0.5px] ring-inset`)
- `--color-fg-white` — thumb fill (always white, both themes)
- `--color-text-secondary` — label text color (both resting and disabled)
- `--color-text-tertiary` — hint / supporting-text color
- `--color-focus-ring` — focus-visible outline color
- `--shadow-sm` — thumb elevation
- `--radius-full` — track + thumb rounding
- `--text-sm` / `--text-md` — label + hint size (per `size`)
- `--font-weight-medium` — label weight

## Accessibility

**From the primitive (Base UI Switch):**

- `role="switch"` with `aria-checked` reflecting state.
- Keyboard: `Space` / `Enter` toggle; focus is a normal button stop in tab order.
- Renders a hidden, focusable-skipped input so the value participates in native forms (`name`, `value`, `required`).
- Propagates `disabled` to both the button and the hidden input; exposes `data-checked` / `data-unchecked` / `data-disabled` for styling.

**What we add:**

- Visible `focus-visible` ring (`--color-focus-ring`) since the primitive ships unstyled.
- Label wiring: when `label` is set we render a `<label>` tied via the resolved `id` so the text is clickable and announced as the accessible name.
- When `label` is omitted, the consumer MUST supply `aria-label` (or `aria-labelledby`); it is passed straight through to `Switch.Root`.

## Fixed by design (what we deliberately do NOT expose)

- **Two sizes only** (`md` = the default 20×36 track, `lg` = 24×44) — no `sm` (reserved), no arbitrary dimensions.
- **No `slim` variant** — Untitled UI ships a thinner `slim` toggle (bordered thumb); we deliberately expose only the default track (house rule §1: opinionated, few fixed variants).
- **On/off only** — no indeterminate state, no icons or on/off text inside the track/thumb.
- **No invalid/error state** — a toggle is always valid (every on/off value is acceptable); no `invalid`/`error` prop and no error border/ring styling.
- **Single brand color** — no `color`/`variant` prop; the on state is always `--color-bg-brand-solid`.
- **Text is label (+ optional `hint`) to the right only** — no left/top positioning and no rich content beyond the label and its supporting-text hint.
- **No polymorphic `as` / `render` prop** and no exposed `Switch.Root` / `Switch.Thumb` sub-components.
- **No `readOnly`** — use `disabled`.
- **`className` is layout-only** — cannot restyle the track, thumb, ring, or label internals.

## Do / Don't

- ✅ Use `checked` + `onCheckedChange` for controlled state, or `defaultChecked` for uncontrolled.
- ✅ Provide a `label`, or `aria-label` when the switch stands alone, so it always has an accessible name.
- ✅ Use `className` only to position the row (e.g. `className="mt-2"`).
- ❌ Don't use a Switch for actions that need confirmation or that aren't instant — use a Button or Checkbox instead.
- ❌ Don't add on/off text or icons inside the track, or recolor it via `className`.
- ❌ Don't reach for `Switch.Root`/`Switch.Thumb` directly — they are intentionally not exported.
