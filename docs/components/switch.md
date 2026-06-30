# Switch

> A binary on/off toggle with a sliding thumb, fixed brand styling, and an optional inline label.

- **Status:** draft
- **Primitive:** Base UI `Switch.Root` + `Switch.Thumb` — gives `role="switch"`, `aria-checked`, keyboard toggle, and a hidden form input for free; styling is ours.
- **Import:** `import { Switch } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

The consumer renders a single `<Switch>`. Internally it composes the Base UI primitive parts plus an optional label; those internal parts are NOT re-exported.

```
Switch                       (styled wrapper, flex row)
 ├─ Switch.Root   (Base UI)  the track — renders role="switch" button + hidden input
 │   └─ Switch.Thumb (Base UI)  the sliding knob
 └─ <label>                  optional, rendered only when `label` is set (right of the track)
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
<Switch defaultChecked size="sm" aria-label="Dark mode" />;
```

## Props

### `<Switch>`

| Prop              | Type                                       | Default        | Description                                                                                                                                                     |
| ----------------- | ------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`            | `"sm" \| "md"`                             | `"md"`         | Track + thumb dimensions. See Variants.                                                                                                                         |
| `label`           | `string`                                   | `undefined`    | Optional text shown to the right of the track; associated to the switch and clickable to toggle. Omit and pass `aria-label` for an icon-only/standalone switch. |
| `checked`         | `boolean`                                  | `undefined`    | Controlled on/off state. Pair with `onCheckedChange`.                                                                                                           |
| `defaultChecked`  | `boolean`                                  | `false`        | Initial state for uncontrolled usage.                                                                                                                           |
| `onCheckedChange` | `(checked: boolean, event: Event) => void` | `undefined`    | Fires when the user toggles. `event` is forwarded from Base UI.                                                                                                 |
| `disabled`        | `boolean`                                  | `false`        | Dims the control and blocks interaction.                                                                                                                        |
| `required`        | `boolean`                                  | `false`        | Marks the underlying hidden input required for native form validation.                                                                                          |
| `name`            | `string`                                   | `undefined`    | Name of the hidden input submitted with a form.                                                                                                                 |
| `value`           | `string`                                   | `"on"`         | Value submitted when checked.                                                                                                                                   |
| `id`              | `string`                                   | auto (`useId`) | Id used to wire `label` ↔ switch. Auto-generated when omitted.                                                                                                  |
| `className`       | `string`                                   | `undefined`    | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                      |

## Variants

One axis only: **size**. The on/off appearance is a State, not a variant, and the on color is always brand (no color axis).

| `size`             | Track                                            | Thumb           | Travel          | Label text |
| ------------------ | ------------------------------------------------ | --------------- | --------------- | ---------- |
| `sm`               | `h-5 w-9` (20×36px), `--radius-full`, 2px inset  | `size-4` (16px) | `translate-x-4` | `text-sm`  |
| **`md`** (default) | `h-6 w-11` (24×44px), `--radius-full`, 2px inset | `size-5` (20px) | `translate-x-5` | `text-sm`  |

- Track fill (on): `--color-bg-brand`; track fill (off): `--color-bg-muted`.
- Thumb: always `--color-fg-on-brand` (white in both themes) with `--shadow-sm`, `--radius-full`.
- Label text: resting color `--color-fg`, weight `--font-weight-medium` (at `--text-sm`).

## States

- **off** (`data-unchecked`): track `--color-bg-muted`; thumb parked left at the inset.
- **on** (`data-checked`): track `--color-bg-brand`; thumb slides right by the size's travel; transition on track color + thumb `translate`.
- **hover** (enabled): off-track darkens to `--color-bg-muted-hover`; on-track darkens to `--color-bg-brand-hover`.
- **focus-visible**: 2px focus ring `--color-ring` with a 2px offset in `--color-bg` (offset reads as the surface behind the control). No ring on mouse press.
- **active / pressed**: same fill as hover; no thumb size change (kept fixed and crisp).
- **disabled** (`data-disabled`): whole control `opacity-50`, `cursor-not-allowed`; label text `--color-fg-disabled`; off-track stays `--color-bg-muted`, on-track stays `--color-bg-brand`.

(No loading, error, open, or indeterminate states — a switch is on/off only.)

## Tokens used

- `--color-bg-brand` — on-track fill
- `--color-bg-brand-hover` — on-track hover/active fill
- `--color-bg-muted` — off-track fill
- `--color-bg-muted-hover` — off-track hover fill
- `--color-fg-on-brand` — thumb fill (always white, both themes)
- `--color-fg` — label text color
- `--color-fg-disabled` — disabled label text color
- `--color-ring` — focus-visible ring
- `--color-bg` — focus ring offset color
- `--shadow-sm` — thumb elevation
- `--radius-full` — track + thumb rounding
- `--text-sm` (+ `--text-sm--line-height`, `--text-sm--letter-spacing`) — label size
- `--font-weight-medium` — label weight (Label text style)

## Accessibility

**From the primitive (Base UI Switch):**

- `role="switch"` with `aria-checked` reflecting state.
- Keyboard: `Space` / `Enter` toggle; focus is a normal button stop in tab order.
- Renders a hidden, focusable-skipped input so the value participates in native forms (`name`, `value`, `required`).
- Propagates `disabled` to both the button and the hidden input; exposes `data-checked` / `data-unchecked` / `data-disabled` for styling.

**What we add:**

- Visible `focus-visible` ring (`--color-ring`) since the primitive ships unstyled.
- Label wiring: when `label` is set we render a `<label>` tied via the resolved `id` so the text is clickable and announced as the accessible name.
- When `label` is omitted, the consumer MUST supply `aria-label` (or `aria-labelledby`); it is passed straight through to `Switch.Root`.

## Fixed by design (what we deliberately do NOT expose)

- **Two sizes only** (`sm`, `md`) — no `lg`, no arbitrary dimensions.
- **On/off only** — no indeterminate state, no icons or on/off text inside the track/thumb.
- **No invalid/error state** — a toggle is always valid (every on/off value is acceptable); no `invalid`/`error` prop and no error border/ring styling.
- **Single brand color** — no `color`/`variant` prop; the on state is always `--color-bg-brand`.
- **Label is right-aligned text only** — no left/top positioning, no description/sub-label slot, no rich content.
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
