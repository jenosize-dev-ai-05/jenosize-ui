# DropdownMenu

> Action menu triggered by a button: items, checkboxes, single-select radios, submenus, with leading icons + trailing shortcuts/checks.

- **Status:** draft
- **Primitive:** Base UI Menu (`Menu.Root`, `Trigger`, `Portal`, `Positioner`, `Popup`, `Item`, `Group`, `GroupLabel`, `CheckboxItem` + `CheckboxItemIndicator`, `RadioGroup`, `RadioItem` + `RadioItemIndicator`, `Separator`, `SubmenuRoot`, `SubmenuTrigger`) — best-in-slot: full keyboard nav, typeahead, focus trap, scroll-lock, nested submenu timing and ARIA roles are handled for us.
- **Import:** `import { DropdownMenu } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`DropdownMenu.Content` wraps Base UI's `Portal` + `Positioner` + `Popup` into one styled surface. The same `Content` is reused inside `DropdownMenu.Sub` for submenu popups (pass `side="right"`). `Group`/`Label`, `CheckboxItem`, `RadioGroup`/`RadioItem`, `Separator`, and `Sub`/`SubTrigger` compose freely inside any `Content`.

```
DropdownMenu.Root            (provides size context)
 ├─ DropdownMenu.Trigger     (button; render-composes with @jenosizeui Button)
 └─ DropdownMenu.Content     (Portal + Positioner + Popup, fixed surface)
     ├─ DropdownMenu.Label           (group heading)
     ├─ DropdownMenu.Group
     │   └─ DropdownMenu.Item        (leadingIcon? + label + shortcut?)
     ├─ DropdownMenu.Separator
     ├─ DropdownMenu.CheckboxItem    (label + trailing check)
     ├─ DropdownMenu.RadioGroup
     │   └─ DropdownMenu.RadioItem   (label + trailing check)
     └─ DropdownMenu.Sub
         ├─ DropdownMenu.SubTrigger  (item + trailing chevron)
         └─ DropdownMenu.Content side="right"
             └─ DropdownMenu.Item
```

## Usage

```tsx
import { useState } from "react";
import { DropdownMenu, Button } from "jenosizeui";
import { Settings, User, LogOut, Plus, Copy } from "lucide-react";

export function AccountMenu() {
  const [density, setDensity] = useState("comfortable");
  const [showArchived, setShowArchived] = useState(true);

  return (
    <DropdownMenu.Root size="md">
      <DropdownMenu.Trigger render={<Button variant="secondary">Options</Button>} />

      <DropdownMenu.Content align="start" side="bottom">
        <DropdownMenu.Label>My account</DropdownMenu.Label>
        <DropdownMenu.Group>
          <DropdownMenu.Item leadingIcon={<User />} shortcut="⌘P">
            Profile
          </DropdownMenu.Item>
          <DropdownMenu.Item leadingIcon={<Settings />}>Settings</DropdownMenu.Item>
        </DropdownMenu.Group>

        <DropdownMenu.Separator />

        <DropdownMenu.CheckboxItem checked={showArchived} onCheckedChange={setShowArchived}>
          Show archived
        </DropdownMenu.CheckboxItem>

        <DropdownMenu.Separator />

        <DropdownMenu.RadioGroup value={density} onValueChange={setDensity}>
          <DropdownMenu.Label>Density</DropdownMenu.Label>
          <DropdownMenu.RadioItem value="comfortable">Comfortable</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="compact">Compact</DropdownMenu.RadioItem>
        </DropdownMenu.RadioGroup>

        <DropdownMenu.Separator />

        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger leadingIcon={<Plus />}>New</DropdownMenu.SubTrigger>
          <DropdownMenu.Content side="right">
            <DropdownMenu.Item leadingIcon={<Copy />}>From template</DropdownMenu.Item>
            <DropdownMenu.Item>Blank</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Sub>

        <DropdownMenu.Separator />

        <DropdownMenu.Item variant="destructive" leadingIcon={<LogOut />}>
          Sign out
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
```

## Props

### DropdownMenu.Root

| Prop           | Type                                    | Default | Description                                                       |
| -------------- | --------------------------------------- | ------- | ----------------------------------------------------------------- |
| `size`         | `"sm" \| "md" \| "lg"`                  | `"md"`  | Density of all items/labels; provided to descendants via context. |
| `open`         | `boolean`                               | —       | Controlled open state.                                            |
| `defaultOpen`  | `boolean`                               | `false` | Uncontrolled initial open state.                                  |
| `onOpenChange` | `(open: boolean, event: Event) => void` | —       | Fires when open state changes.                                    |
| `modal`        | `boolean`                               | `true`  | Trap focus + lock background scroll while open.                   |
| `children`     | `ReactNode`                             | —       | `Trigger` + `Content`.                                            |

### DropdownMenu.Trigger

| Prop        | Type           | Default    | Description                                                                                                |
| ----------- | -------------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| `render`    | `ReactElement` | `<button>` | Compose with a custom element (e.g. `<Button />`); merges Base UI's trigger props/ARIA.                    |
| `disabled`  | `boolean`      | `false`    | Disables opening.                                                                                          |
| `className` | `string`       | —          | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |
| `children`  | `ReactNode`    | —          | Trigger label when not using `render`.                                                                     |

### DropdownMenu.Content

| Prop        | Type                                     | Default    | Description                                                                                                |
| ----------- | ---------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| `side`      | `"top" \| "right" \| "bottom" \| "left"` | `"bottom"` | Preferred placement against the trigger (use `"right"` for submenus).                                      |
| `align`     | `"start" \| "center" \| "end"`           | `"start"`  | Alignment along the chosen side.                                                                           |
| `className` | `string`                                 | —          | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |
| `children`  | `ReactNode`                              | —          | Items, groups, separators, submenus.                                                                       |

### DropdownMenu.Item

| Prop          | Type                         | Default                 | Description                                                                                                |
| ------------- | ---------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `children`    | `ReactNode`                  | —                       | Item label.                                                                                                |
| `leadingIcon` | `ReactNode`                  | —                       | Leading icon, auto-sized to the menu `size`.                                                               |
| `shortcut`    | `string`                     | —                       | Trailing keyboard-shortcut hint (muted).                                                                   |
| `variant`     | `"default" \| "destructive"` | `"default"`             | Tone; `destructive` renders error fg + error-soft highlight.                                               |
| `disabled`    | `boolean`                    | `false`                 | Greys out and skips in keyboard nav.                                                                       |
| `render`      | `ReactElement`               | `<div role="menuitem">` | Render as another element (e.g. `<a>` / router link).                                                      |
| `className`   | `string`                     | —                       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.CheckboxItem

| Prop              | Type                                       | Default | Description                                                                                                |
| ----------------- | ------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------- |
| `children`        | `ReactNode`                                | —       | Item label.                                                                                                |
| `checked`         | `boolean`                                  | —       | Controlled checked state.                                                                                  |
| `defaultChecked`  | `boolean`                                  | `false` | Uncontrolled initial state.                                                                                |
| `onCheckedChange` | `(checked: boolean, event: Event) => void` | —       | Fires on toggle.                                                                                           |
| `leadingIcon`     | `ReactNode`                                | —       | Optional leading icon (check renders trailing).                                                            |
| `disabled`        | `boolean`                                  | `false` | Greys out and skips in keyboard nav.                                                                       |
| `className`       | `string`                                   | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.RadioGroup

| Prop            | Type                                    | Default | Description                                                                                                |
| --------------- | --------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `children`      | `ReactNode`                             | —       | `RadioItem`s (+ optional `Label`).                                                                         |
| `value`         | `string`                                | —       | Controlled selected value.                                                                                 |
| `defaultValue`  | `string`                                | —       | Uncontrolled initial value.                                                                                |
| `onValueChange` | `(value: string, event: Event) => void` | —       | Fires on selection change.                                                                                 |
| `className`     | `string`                                | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.RadioItem

| Prop        | Type        | Default | Description                                                                                                |
| ----------- | ----------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `children`  | `ReactNode` | —       | Item label.                                                                                                |
| `value`     | `string`    | —       | Value this item selects (required).                                                                        |
| `disabled`  | `boolean`   | `false` | Greys out and skips in keyboard nav.                                                                       |
| `className` | `string`    | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.Separator

| Prop        | Type     | Default | Description                                                                                                |
| ----------- | -------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `className` | `string` | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.Group

| Prop        | Type        | Default | Description                                                                                                |
| ----------- | ----------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `children`  | `ReactNode` | —       | A `Label` + related items.                                                                                 |
| `className` | `string`    | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.Label

| Prop        | Type        | Default | Description                                                                                                |
| ----------- | ----------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `children`  | `ReactNode` | —       | Group heading text.                                                                                        |
| `className` | `string`    | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.Sub

| Prop          | Type        | Default | Description                                     |
| ------------- | ----------- | ------- | ----------------------------------------------- |
| `children`    | `ReactNode` | —       | A `SubTrigger` + a nested `Content`.            |
| `defaultOpen` | `boolean`   | `false` | Uncontrolled initial open state of the submenu. |

### DropdownMenu.SubTrigger

| Prop          | Type        | Default | Description                                                                                                |
| ------------- | ----------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `children`    | `ReactNode` | —       | Item label.                                                                                                |
| `leadingIcon` | `ReactNode` | —       | Leading icon.                                                                                              |
| `disabled`    | `boolean`   | `false` | Greys out and skips in keyboard nav.                                                                       |
| `className`   | `string`    | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

## Variants

- **`size`** (on `Root`): **`md`** | `sm` | `lg`. Drives item padding, text size and icon size via context.
  - `sm` — text-sm, icon 16px, gap-1.5, tighter item padding.
  - **`md`** — text-sm, icon 20px, gap-2, default item padding.
  - `lg` — text-md, icon 24px, gap-2.5, looser item padding (`--radius-lg`).
- **`variant`** (on `Item`): **`default`** | `destructive`.
  - **`default`** — label `--color-fg`, icon/shortcut `--color-fg-muted`; highlight bg `--color-bg-subtle`.
  - `destructive` — label + icon `--color-fg-error`; highlight bg `--color-bg-error-soft`.

The popup surface itself has no visual variants: one fixed look (`--color-bg` surface, `--color-border` hairline, `--shadow-lg`, `--radius-xl`).

## States

- **focus-visible (Trigger):** 2px ring in `--color-ring` (offset). Base UI sets `data-popup-open`.
- **open (Trigger):** stays in its pressed/secondary look; `aria-expanded="true"` from primitive.
- **open (Content):** mount transition — fade + 96%→100% scale + slight slide; transform-origin follows `data-side`. Exit reverses via `data-ending-style`.
- **highlighted (Item / Checkbox / Radio / SubTrigger):** pointer hover or keyboard focus (`data-highlighted`) → bg `--color-bg-subtle` (or `--color-bg-error-soft` for destructive), label `--color-fg`.
- **active/pressed (Item):** bg deepens to `--color-bg-muted`.
- **selected (Checkbox/Radio):** trailing check icon shown in `--color-fg-brand` (`data-checked`); unchecked hides the indicator (space reserved).
- **open (SubTrigger):** submenu open → trailing chevron + `data-popup-open` highlight retained.
- **disabled (Item / Checkbox / Radio / SubTrigger / Trigger):** `--color-fg-disabled`, no pointer events, skipped by typeahead/arrow nav (`data-disabled`, `aria-disabled`).

## Tokens used

- `--color-bg` — popup surface
- `--color-bg-subtle` — item highlight (hover/keyboard)
- `--color-bg-muted` — item pressed
- `--color-bg-error-soft` — destructive item highlight
- `--color-fg` — item label
- `--color-fg-muted` — leading icon + shortcut
- `--color-fg-subtle` — group label text
- `--color-fg-disabled` — disabled items
- `--color-fg-brand` — checkbox/radio check indicator
- `--color-fg-error` — destructive item label + icon
- `--color-border` — popup hairline border + separator
- `--color-ring` — trigger focus-visible ring
- `--shadow-lg` — popup elevation
- `--radius-xl` — popup corner radius
- `--radius-sm` — item corner radius (sm/md)
- `--radius-lg` — item corner radius (lg)
- `--font-sans` — all text
- `--font-weight-medium` — item labels
- `--font-weight-semibold` — group labels
- `--text-sm`, `--text-sm--line-height` — item text (sm/md)
- `--text-md`, `--text-md--line-height` — item text (lg)
- `--text-xs`, `--text-xs--line-height` — group label + shortcut text

## Accessibility

Provided by Base UI Menu (free): `role="menu"` / `menuitem` / `menuitemcheckbox` / `menuitemradio`, `aria-haspopup` + `aria-expanded` on the trigger, roving focus, full keyboard model (Up/Down move, Home/End jump, type-ahead first-letter search, Enter/Space activate, Esc closes and returns focus to trigger), submenu open on ArrowRight / close on ArrowLeft with hover-intent timing, RTL mirroring, modal focus trap + background scroll-lock, and `aria-checked` on checkbox/radio items.

We add: the visible focus-ring + highlight styling, the leading-icon / trailing-shortcut / check / chevron slots, the `size` context, and `aria-hidden` on decorative icons. Disabled items keep their DOM position so screen-reader counts stay stable while being excluded from navigation.

## Fixed by design (what we deliberately do NOT expose)

- No polymorphic `as` prop — composition is only via Base UI's `render` on `Trigger`, `Item`, and (implicitly) submenu parts.
- No color/tone props beyond `variant: "default" | "destructive"` — no arbitrary item colors.
- No `xl` size — only `sm` | `md` | `lg`.
- No popup style props (radius, shadow, width, padding, background, arrow toggle) — the surface look is fixed; `className` on `Content` is for layout only (e.g. `min-w`).
- No `sideOffset`/`alignOffset` positioning knobs — the trigger-to-popup gap is fixed internally (matching Tooltip and Select); only the `side`/`align` enums are exposed because menu placement (e.g. `side="right"` for submenus) genuinely needs them.
- No nested/grouped checkbox state management beyond `CheckboxItem` / `RadioGroup`; no multi-select radios.
- No built-in search/filter field inside the menu (use a Combobox/Command component for that).
- No custom open/close animation knobs — one fixed transition.
- No `closeOnClick` per-item override — default Base UI close-on-select behavior stands (checkbox/radio items stay open by their nature).

## Do / Don't

- ✅ Use `render` on `Trigger` to wire up a `@jenosizeui` `Button` so trigger styling stays consistent.
- ✅ Group related actions with `Group` + `Label`, and separate distinct clusters with `Separator`.
- ✅ Reuse `DropdownMenu.Content` inside `DropdownMenu.Sub` and set `side="right"` for submenus.
- ✅ Reserve `variant="destructive"` for irreversible actions (Delete, Sign out).
- ❌ Don't pass color/background utilities through `className` to restyle items or the popup — use the `variant` enum and tokens.
- ❌ Don't build a typeahead/search box into the menu — reach for a Combobox/Command instead.
- ❌ Don't nest more than ~2 submenu levels; deep menus hurt keyboard + pointer usability.
- ❌ Don't use a checkbox/radio item for a one-shot action — use a plain `Item`.
