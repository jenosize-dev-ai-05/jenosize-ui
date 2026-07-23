# Tag

> A neutral pill for labels, keywords, and filters — display, removable, or selectable.

- **Status:** draft
- **Primitive:** none for the display/removable `Tag` (pure styled `<span>`, dismiss is a native `<button>`); Base UI `ToggleGroup` + `Toggle` for the selectable `TagGroup` — buttons with `aria-pressed` + roving focus, so selection stays accessible.
- **Import:** `import { Tag, TagGroup } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (only the `TagGroup` path).

## Anatomy

Two independent roots. `Tag` is a standalone pill; `TagGroup` owns a selection model and renders `TagGroup.Item` toggles. In selectable mode every item carries a **persistent mini checkbox** (UUI's selection indicator) that fills brand when pressed — the pill itself stays neutral at every state.

```
Tag (span)
 └─ content: [avatar | dot]? · label · count?
 └─ close button?            (onRemove)

TagGroup (ToggleGroup)
 └─ TagGroup.Item (Toggle)      ← pill stays neutral; the checkbox conveys selection
     └─ content: [mini checkbox unless showCheck={false}] · [avatar | dot]? · label · count?
```

## Usage

```tsx
// Display / removable
<Tag>Design</Tag>
<Tag dot>Live</Tag>
<Tag dot dotColor="blue">Beta</Tag>
<Tag avatarSrc="/olivia.png" avatarAlt="Olivia Rhye">Olivia</Tag>
<Tag count={8}>Label</Tag>
<Tag onRemove={() => remove("react")}>react</Tag>

// Selectable (filters) — data-first, multi-select by default
<TagGroup
  aria-label="Filters"
  value={selected}
  onValueChange={setSelected}
  options={[
    { value: "design", label: "Design" },
    { value: "research", label: "Research", count: 3 },
  ]}
/>
```

## Props

### `Tag`

| Prop                        | Type                   | Default                 | Description                                                                                                                                                        |
| --------------------------- | ---------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `children`                  | `React.ReactNode`      | —                       | The label (keep short).                                                                                                                                            |
| `size`                      | `"sm" \| "md" \| "lg"` | `"md"`                  | Padding, text, mini checkbox, and close-icon scale.                                                                                                                |
| `count`                     | `number`               | —                       | Trailing count badge.                                                                                                                                              |
| `avatarSrc`                 | `string`               | —                       | Leading 16px avatar image. Wins over `dot`.                                                                                                                        |
| `avatarAlt`                 | `string`               | `""`                    | Alt text for the avatar image.                                                                                                                                     |
| `dot`                       | `boolean`              | `false`                 | Leading dot. Ignored when `avatarSrc` is set.                                                                                                                      |
| `dotColor`                  | `TagDotColor`          | `"success"`             | Dot color: `gray · brand · success · warning · error · blue · indigo · purple · pink · orange · teal` over the `utility-*-accent` roles.                           |
| `onRemove`                  | `() => void`           | —                       | When set, renders a trailing close `<button>`.                                                                                                                     |
| `removeLabel`               | `string`               | `` `Remove ${label}` `` | Accessible label for the close button.                                                                                                                             |
| `removeExcludeFromTabOrder` | `boolean`              | `false`                 | Take the close button out of the tab order (e.g. `TagInput` drives removal via Backspace).                                                                         |
| `disabled`                  | `boolean`              | `false`                 | `cursor-not-allowed` + disables the close button. The pill keeps full color (per UUI).                                                                             |
| `wrap`                      | `boolean`              | `false`                 | Allow the label to wrap onto multiple lines (for unpredictable/user-generated text). Needs a bounded width (`max-w-*`). Mutually exclusive with `truncate` (wins). |
| `truncate`                  | `boolean`              | `false`                 | Keep the label on a single line and truncate it with an ellipsis. Needs a bounded width.                                                                           |
| `className`                 | `string`               | —                       | **Layout/spacing only**, merged via `cn()`.                                                                                                                        |

### `TagGroup`

| Prop                             | Type                        | Default | Description                                                                                                                                                                                                                                                                    |
| -------------------------------- | --------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `value`                          | `string[]`                  | —       | Controlled selected keys.                                                                                                                                                                                                                                                      |
| `defaultValue`                   | `string[]`                  | `[]`    | Uncontrolled initial selection.                                                                                                                                                                                                                                                |
| `onValueChange`                  | `(value: string[]) => void` | —       | Fires with the full selected-key array.                                                                                                                                                                                                                                        |
| `children`                       | `React.ReactNode`           | —       | Escape hatch: `<TagGroup.Item>` toggles rendered after any `options`.                                                                                                                                                                                                          |
| `multiple`                       | `boolean`                   | `true`  | Allow more than one selected tag. `false` = single-select, which also **disallows an empty selection** — clicking the pressed tag keeps it (UUI `disallowEmptySelection`).                                                                                                     |
| `size`                           | `"sm" \| "md" \| "lg"`      | `"md"`  | Inherited by every item.                                                                                                                                                                                                                                                       |
| `disabled`                       | `boolean`                   | `false` | Disables every item.                                                                                                                                                                                                                                                           |
| `showCheck`                      | `boolean`                   | `true`  | Show the persistent mini checkbox on every item (UUI's indicator). `false` = **house fallback**: no checkbox; selection reads from a soft brand tint instead.                                                                                                                  |
| `loopFocus`                      | `boolean`                   | `true`  | Loop arrow-key focus at the ends.                                                                                                                                                                                                                                              |
| `wrap`                           | `boolean`                   | `false` | Default `wrap` for every item; each `TagGroup.Item` / `TagOption` can override it.                                                                                                                                                                                             |
| `truncate`                       | `boolean`                   | `false` | Default `truncate` for every item; each item can override it.                                                                                                                                                                                                                  |
| `options`                        | `TagOption[]`               | —       | **Data-first** — renders one `TagGroup.Item` per entry (`{ value, label, count?, avatarSrc?, avatarAlt?, dot?, dotColor?, disabled? }`); `label` becomes the pill content. The canonical API; `children` still work and render after them. See [API policy](../api-policy.md). |
| `aria-label` / `aria-labelledby` | `string`                    | —       | **Required** to name the group.                                                                                                                                                                                                                                                |
| `className`                      | `string`                    | —       | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                    |

### `TagGroup.Item`

| Prop                      | Type              | Default     | Description                                                   |
| ------------------------- | ----------------- | ----------- | ------------------------------------------------------------- |
| `value`                   | `string`          | —           | **Required.** Unique selection key.                           |
| `children`                | `React.ReactNode` | —           | The label.                                                    |
| `count`                   | `number`          | —           | Trailing count badge.                                         |
| `avatarSrc` / `avatarAlt` | `string`          | —           | Leading avatar.                                               |
| `dot`                     | `boolean`         | `false`     | Leading dot.                                                  |
| `dotColor`                | `TagDotColor`     | `"success"` | Dot color over the `utility-*-accent` roles.                  |
| `disabled`                | `boolean`         | `false`     | Disables this single item.                                    |
| `wrap`                    | `boolean`         | —           | Wrap this item's label. Overrides the group's `wrap`.         |
| `truncate`                | `boolean`         | —           | Truncate this item's label. Overrides the group's `truncate`. |
| `className`               | `string`          | —           | **Layout/spacing only**, merged via `cn()`.                   |

## Variants

- **size** — `sm` · **`md`** · `lg`. Drives root padding + text (`text-xs`/`text-sm`/`text-sm`), the mini checkbox (14/16/18px box, 10/12/14px glyph), and the close icon. All pill corners are `--radius-sm` (6px); the checkbox is `--radius-xs` (4px).
- **leading slot** — none · `avatar` (16px) · `dot` (8px, `dotColor` union, success default). Avatar wins over dot if both are passed.
- **count** — optional trailing badge on `--color-bg-muted`.
- **mode** — display / **removable** (`onRemove`, `Tag` only) / **selectable** (`TagGroup.Item`, persistent mini checkbox). Removable and selectable are separate modes — see _Fixed by design_.

## States

- **hover** — the pill itself has **no hover** (per UUI); only the close button washes (`--color-bg-subtle` bg + `--color-fg-subtle` icon).
- **focus-visible** (`TagGroup.Item`, close button) — 2px outline at `--color-ring`, 2px offset.
- **selected** (`TagGroup.Item`, driven by the Toggle's `data-pressed`) — the pill stays neutral; the mini checkbox fills `--color-bg-brand` with a `--color-border-brand-solid` ring and its `--color-fg-on-brand` check fades in. With `showCheck={false}` (house fallback) the pill tints instead: `--color-bg-brand-soft` surface, `--color-border-brand` rim, `--color-fg-brand` text.
- **disabled** — the pill keeps full color and gains `cursor-not-allowed` only (per UUI); the mini checkbox dims (`opacity-50`, plus a `--color-bg-muted` wash while unselected). The close button keeps full color, `cursor-not-allowed`, non-interactive.
- **cursors** — pill `cursor-default` (display and selectable alike); the mini checkbox and close button carry `cursor-pointer`.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`, `--color-bg-brand` (checkbox fill), `--color-bg-brand-soft` (tint fallback)
- Foreground: `--color-fg-secondary`, `--color-fg-quaternary`, `--color-fg-subtle`, `--color-fg-on-brand` (check glyph), `--color-fg-brand` (tint fallback), `--color-fg-success-secondary` (default dot), `--color-utility-*-accent` (dot colors)
- Borders / ring: `--color-border-strong`, `--color-border-brand-solid` (checkbox selected), `--color-border-brand` (tint fallback), `--color-ring`
- Radii: `--radius-sm` (pill), `--radius-xs` (checkbox), `3px` (close/count)

## Accessibility

- `Tag`'s close is a real `<button>` with an `aria-label` (`Remove ${label}`, overridable via `removeLabel`). Set `removeExcludeFromTabOrder` when a parent (e.g. `TagInput`) already offers keyboard removal.
- `TagGroup` is a Base UI `ToggleGroup`: arrow-key roving focus, single tab stop, each item a `<button>` exposing `aria-pressed`. Pass `aria-label`/`aria-labelledby` to name it (dev warns otherwise). Selection is conveyed to assistive tech via `aria-pressed` — the mini checkbox is `aria-hidden` decoration.
- The checkbox, avatar, and dot are `aria-hidden` decoration.

## Fixed by design (what we deliberately do NOT expose)

- **No color prop.** Tags are single neutral (white + hairline). Semantic color lives on `Badge`, not `Tag` (this mirrors Untitled UI). The only color channel is the constrained `dotColor` union (house-legal version of UUI's arbitrary `dotClassName`).
- **Selectable ≠ removable.** A `TagGroup.Item` is a `<button>`, so it cannot nest a close `<button>`; a tag is either selectable (checkbox) or removable (close X), never both. Untitled UI combines them only because it uses a React Aria grid; we keep Base UI's accessible button model. The house pattern for "applied filters" is a synced row of removable `Tag`s (see the playground's team-filter-bar demo).
- **No `avatarContrastBorder` prop** (documented omission) — UUI exposes it to drop the 0.5px contrast hairline for flag-style avatars; ours keeps the hairline always until flag/logo tags become a real use case.
- **No group-level Backspace removal.** Removal is per-tag via the close button (or `TagInput`'s own Backspace on the draft).
- **No `as`/polymorphism.** `className` is layout-only.

## Do / Don't

- ✅ Use `Tag` for read-only chips and removable pills; use `TagGroup` for a set of toggleable filters.
- ✅ Reach for `Badge` when you need semantic color (success/warning/error/brand).
- ❌ Don't try to make a selectable tag also removable — pick one mode.
- ❌ Don't restyle the pill via `className` (layout/spacing only).

## Follow-up

`Combobox`'s multi-select chips (`src/components/combobox/Combobox.tsx`) consume `tagRootClass`/`tagCloseClass`; re-verify them whenever the shared maps change (the disabled close X no longer dims, per UUI).
