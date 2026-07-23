# DropdownMenu

> Action menu triggered by a button: items, checkboxes, single-select radios, submenus, with leading icons + trailing shortcuts/checks.

- **Status:** ready
- **Primitive:** Base UI Menu (`Menu.Root`, `Trigger`, `Portal`, `Positioner`, `Popup`, `Item`, `Group`, `GroupLabel`, `CheckboxItem` + `CheckboxItemIndicator`, `RadioGroup`, `RadioItem` + `RadioItemIndicator`, `Separator`, `SubmenuRoot`, `SubmenuTrigger`) — best-in-slot: full keyboard nav, typeahead, focus trap, scroll-lock, nested submenu timing and ARIA roles are handled for us.
- **Import:** `import { DropdownMenu } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`DropdownMenu.Content` wraps Base UI's `Portal` + `Positioner` + `Popup` into one styled surface — a fixed-width (`w-62`, 248px) popup with an inset translucent hairline ring. The same `Content` is reused inside `DropdownMenu.Sub` for submenu popups, where it automatically defaults to the Untitled UI submenu placement (right, top-aligned, overlapping the parent by 6px). `Group`/`Label`, `CheckboxItem`, `RadioGroup`/`RadioItem`, `Separator`, and `Sub`/`SubTrigger` compose freely inside any `Content` — as do free-form nodes (e.g. a bordered header card or footer button).

```
DropdownMenu.Root            (provides size context)
 ├─ DropdownMenu.Trigger     (button; render-composes with @jenosizeui Button)
 │   — or — DropdownMenu.DotsTrigger  (first-class icon-only ⋮ trigger)
 └─ DropdownMenu.Content     (Portal + Positioner + Popup, fixed w-62 surface)
     ├─ DropdownMenu.Label           (group heading)
     ├─ DropdownMenu.Group
     │   └─ DropdownMenu.Item        (leadingIcon? + label + shortcut? + trailing?)
     ├─ DropdownMenu.Separator
     ├─ DropdownMenu.CheckboxItem    (leading check when no icon, trailing when iconed;
     │                                selectionIndicator="checkmark" | "checkbox")
     ├─ DropdownMenu.RadioGroup
     │   └─ DropdownMenu.RadioItem   (leading/trailing check, same rule)
     └─ DropdownMenu.Sub
         ├─ DropdownMenu.SubTrigger  (item + trailing chevron)
         └─ DropdownMenu.Content     (auto: side="right", top-aligned, −6px overlap)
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
          <DropdownMenu.Content>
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

A bare (un-`render`ed) Trigger carries its own focus indicator: `rounded-md` + a 2px outset `--color-ring` outline on focus-visible. Render-composed Buttons merge their own outline over it.

### DropdownMenu.DotsTrigger

The first-class icon-only ⋮ trigger (the table-row overflow menu; Untitled UI's `Dropdown.DotsButton`). A borderless bare icon: resting `--color-fg-quaternary`, darkening one step on hover/press/open, `rounded-md`, 2px outset focus-visible outline, `opacity-50` + `cursor-not-allowed` when disabled.

| Prop         | Type      | Default       | Description                                                                                                |
| ------------ | --------- | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `aria-label` | `string`  | `"Open menu"` | Accessible name for the bare icon button.                                                                  |
| `disabled`   | `boolean` | `false`       | Disables opening.                                                                                          |
| `className`  | `string`  | —             | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.Content

| Prop        | Type                                     | Default                                      | Description                                                                                                                                                              |
| ----------- | ---------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `side`      | `"top" \| "right" \| "bottom" \| "left"` | `"bottom"` (root) / `"right"` (inside `Sub`) | Preferred placement against the trigger.                                                                                                                                 |
| `align`     | `"start" \| "center" \| "end"`           | `"start"`                                    | Alignment along the chosen side.                                                                                                                                         |
| `className` | `string`                                 | —                                            | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. The documented channel for overriding the fixed `w-62` width. |
| `children`  | `ReactNode`                              | —                                            | Items, groups, separators, submenus — plus free-form header/footer nodes.                                                                                                |

Offsets are fixed internally: root popups sit 8px from the trigger; a `Content` inside `Sub` overlaps the parent popup by 6px, top-aligned (the Untitled UI submenu placement). Explicit `side`/`align` props still win over the submenu defaults.

### DropdownMenu.Item

| Prop          | Type                         | Default                 | Description                                                                                                |
| ------------- | ---------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `children`    | `ReactNode`                  | —                       | Item label.                                                                                                |
| `leadingIcon` | `ReactNode`                  | —                       | Leading icon, auto-sized to the menu `size`.                                                               |
| `shortcut`    | `string`                     | —                       | Trailing keyboard-shortcut hint (muted).                                                                   |
| `trailing`    | `ReactNode`                  | —                       | Trailing node (icon/badge/kbd) — the free-form counterpart of `leadingIcon`; renders after `shortcut`.     |
| `variant`     | `"default" \| "destructive"` | `"default"`             | Tone; `destructive` renders error fg + error-soft highlight.                                               |
| `disabled`    | `boolean`                    | `false`                 | Fades to opacity-50; reachable by keyboard but not activatable.                                            |
| `render`      | `ReactElement`               | `<div role="menuitem">` | Render as another element (e.g. `<a>` / router link).                                                      |
| `className`   | `string`                     | —                       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.CheckboxItem

| Prop                 | Type                                       | Default       | Description                                                                                                |
| -------------------- | ------------------------------------------ | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `children`           | `ReactNode`                                | —             | Item label.                                                                                                |
| `checked`            | `boolean`                                  | —             | Controlled checked state.                                                                                  |
| `defaultChecked`     | `boolean`                                  | `false`       | Uncontrolled initial state.                                                                                |
| `onCheckedChange`    | `(checked: boolean, event: Event) => void` | —             | Fires on toggle.                                                                                           |
| `leadingIcon`        | `ReactNode`                                | —             | Optional leading icon (moves the selection marker trailing).                                               |
| `selectionIndicator` | `"checkmark" \| "checkbox"`                | `"checkmark"` | Selection marker: brand checkmark, or a real checkbox box (multi-select people pattern).                   |
| `disabled`           | `boolean`                                  | `false`       | Fades to opacity-50; reachable by keyboard but not activatable.                                            |
| `className`          | `string`                                   | —             | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

The selection marker renders **leading** (before the label) when the row has no `leadingIcon`, and **trailing** when it does; space is reserved while unchecked so labels never shift.

### DropdownMenu.RadioGroup

| Prop            | Type                                    | Default | Description                                                                                                |
| --------------- | --------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `children`      | `ReactNode`                             | —       | `RadioItem`s (+ optional `Label`).                                                                         |
| `value`         | `string`                                | —       | Controlled selected value.                                                                                 |
| `defaultValue`  | `string`                                | —       | Uncontrolled initial value.                                                                                |
| `onValueChange` | `(value: string, event: Event) => void` | —       | Fires on selection change.                                                                                 |
| `className`     | `string`                                | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### DropdownMenu.RadioItem

| Prop          | Type        | Default | Description                                                                                                |
| ------------- | ----------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `children`    | `ReactNode` | —       | Item label.                                                                                                |
| `value`       | `string`    | —       | Value this item selects (required).                                                                        |
| `leadingIcon` | `ReactNode` | —       | Optional leading icon (moves the checkmark trailing).                                                      |
| `disabled`    | `boolean`   | `false` | Fades to opacity-50; reachable by keyboard but not activatable.                                            |
| `className`   | `string`    | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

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
| `disabled`    | `boolean`   | `false` | Fades to opacity-50; won't open its submenu.                                                               |
| `className`   | `string`    | —       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

## Variants

- **`size`** (on `Root`): **`md`** | `sm` | `lg`. Drives item padding, text size and icon size via context. `md` is the Untitled UI density; `sm`/`lg` are house extrapolations.
  - `sm` — text-sm, icon 16px @ 2.25px stroke, gap-1.5, tighter item padding.
  - **`md`** — text-sm, icon 16px @ 2.25px stroke, gap-2, default item padding (px-2.5 py-2).
  - `lg` — text-md, icon 20px, gap-2.5, looser item padding (`--radius-lg` rows).
- **`variant`** (on `Item`): **`default`** | `destructive`.
  - **`default`** — semibold label `--color-fg-secondary` (darkens to `--color-fg-secondary-hover` while highlighted), icon `--color-fg-quaternary`, shortcut `--color-fg-subtle`; highlight bg `--color-bg-subtle`.
  - `destructive` — label + icon `--color-fg-error`; highlight bg `--color-bg-error-soft`. (House extension — no Untitled UI counterpart.)
- **`selectionIndicator`** (on `CheckboxItem`): **`checkmark`** | `checkbox` — brand check glyph vs a real checkbox box (brand fill when checked).

The popup surface itself has no visual variants: one fixed look (`--color-bg` surface, inset `--color-border-alt` translucent hairline ring, `--shadow-lg`, `--radius-md`, fixed `w-62` / 248px width).

## States

- **focus-visible (Trigger / DotsTrigger):** 2px outset `--color-ring` outline. Base UI sets `data-popup-open`.
- **open (Trigger):** stays in its pressed/secondary look; `aria-expanded="true"` from primitive. DotsTrigger darkens to `--color-fg-quaternary-hover`.
- **open (Content):** mount transition — fade + 2px directional slide, 150ms ease-out in / 100ms ease-in out (shared `POPUP_MOTION`); transform-origin follows `data-side`.
- **highlighted (Item / Checkbox / Radio / SubTrigger):** pointer hover or keyboard focus (`data-highlighted`) → bg `--color-bg-subtle` (or `--color-bg-error-soft` for destructive), label darkens to `--color-fg-secondary-hover`. Rows transition at 100ms linear. No separate pressed restyle (press rides the hover look, matching Untitled UI).
- **focus-visible (rows):** keyboard nav additionally draws a 2px **inset** `--color-ring` outline on top of the highlight bg.
- **selected (Checkbox/Radio):** check in `--color-fg-brand` (`data-checked`), pinned at 16px @ 2.25px stroke — leading when the row has no icon, trailing when it does; unchecked reserves the space. `selectionIndicator="checkbox"` swaps the glyph for a checkbox box (brand fill + `--color-border-brand-solid` ring when checked).
- **open (SubTrigger):** submenu open → `data-popup-open` keeps the highlight bg; chevron rests at `--color-fg-quaternary`.
- **disabled (Item / Checkbox / Radio / SubTrigger / Trigger):** `opacity-50` + `cursor-not-allowed`, color retained (LOCKED house rule); still reachable by keyboard (`aria-disabled`) but not activatable.

## Tokens used

- `--color-bg` — popup surface (+ unchecked checkbox-box fill)
- `--color-bg-subtle` — item highlight (hover/keyboard)
- `--color-bg-error-soft` — destructive item highlight
- `--color-bg-brand` — checked checkbox-box fill
- `--color-fg-secondary` / `--color-fg-secondary-hover` — item label resting / highlighted
- `--color-fg-quaternary` / `--color-fg-quaternary-hover` — leading icon, submenu chevron, trailing nodes, DotsTrigger resting / darkened
- `--color-fg-subtle` — group label text + shortcut addon
- `--color-fg-brand` — checkmark selection indicator
- `--color-fg-on-brand` — check glyph inside the checked checkbox box
- `--color-fg-error` — destructive item label + icon
- `--color-border` — separator
- `--color-border-alt` — popup inset translucent hairline ring
- `--color-border-strong` / `--color-border-brand-solid` — checkbox-box ring unchecked / checked
- `--color-ring` — trigger outset outline + row inset keyboard outline
- `--shadow-lg` — popup elevation
- `--radius-md` — popup corner radius + Trigger/DotsTrigger focus rounding
- `--radius-sm` — item corner radius (sm/md)
- `--radius-lg` — item corner radius (lg)
- `--font-sans` — all text
- `--font-weight-medium` — shortcut addon
- `--font-weight-semibold` — item labels + group labels
- `--text-sm`, `--text-sm--line-height` — item text (sm/md)
- `--text-md`, `--text-md--line-height` — item text (lg)
- `--text-xs`, `--text-xs--line-height` — group label + shortcut text

## Accessibility

Provided by Base UI Menu (free): `role="menu"` / `menuitem` / `menuitemcheckbox` / `menuitemradio`, `aria-haspopup` + `aria-expanded` on the trigger, roving focus, full keyboard model (Up/Down move, Home/End jump, type-ahead first-letter search, Enter/Space activate, Esc closes and returns focus to trigger), submenu open on ArrowRight / close on ArrowLeft with hover-intent timing, RTL mirroring, modal focus trap + background scroll-lock, and `aria-checked` on checkbox/radio items.

We add: the visible focus-ring + highlight styling, the leading-icon / shortcut / trailing / check / chevron slots, the `size` context, a default `aria-label` on `DotsTrigger`, and `aria-hidden` on decorative icons. Disabled items stay focusable (`aria-disabled`) so screen-reader users can perceive them and their count stays stable — activation is blocked, matching ARIA menu guidance.

## Fixed by design (what we deliberately do NOT expose)

- No polymorphic `as` prop — composition is only via Base UI's `render` on `Trigger`, `Item`, and (implicitly) submenu parts.
- No color/tone props beyond `variant: "default" | "destructive"` — no arbitrary item colors.
- No `xl` size — only `sm` | `md` | `lg`.
- No popup style props (radius, shadow, padding, background, arrow toggle) — the surface look is fixed; `className` on `Content` is for layout only (e.g. overriding the `w-62` width).
- No `sideOffset`/`alignOffset` positioning knobs — the trigger-to-popup gap is fixed internally (8px root / −6px overlapping submenus, matching Untitled UI); only the `side`/`align` enums are exposed.
- No nested/grouped checkbox state management beyond `CheckboxItem` / `RadioGroup`; no multi-select radios.
- No built-in search/filter field inside the menu (use a Combobox/Command component for that).
- No custom open/close animation knobs — one fixed transition.
- No `closeOnClick` per-item override — default Base UI close-on-select behavior stands (checkbox/radio items stay open by their nature).

## Do / Don't

- ✅ Use `render` on `Trigger` to wire up a `@jenosizeui` `Button`, or reach for `DotsTrigger` for table-row overflow menus.
- ✅ Group related actions with `Group` + `Label`, and separate distinct clusters with `Separator`.
- ✅ Reuse `DropdownMenu.Content` inside `DropdownMenu.Sub` — it picks up the submenu placement automatically.
- ✅ Reserve `variant="destructive"` for irreversible actions (Delete, Sign out).
- ❌ Don't pass color/background utilities through `className` to restyle items or the popup — use the `variant` enum and tokens.
- ❌ Don't build a typeahead/search box into the menu — reach for a Combobox/Command instead.
- ❌ Don't nest more than ~2 submenu levels; deep menus hurt keyboard + pointer usability.
- ❌ Don't use a checkbox/radio item for a one-shot action — use a plain `Item`.
