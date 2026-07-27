# Tag

> A neutral pill for labels, keywords, and filters — display, removable, or selectable.

- **Status:** draft
- **Primitive:** none for the display/removable `Tag` (pure styled `<span>`, dismiss is a native `<button>`); Base UI `ToggleGroup` + `Toggle` for the selectable `TagGroup` — buttons with `aria-pressed` + roving focus, so selection stays accessible.
- **Import:** `import { Tag, TagGroup } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (only the `TagGroup` path).

## Anatomy

Two independent, flat components — each authored entirely through props, never a JSX parts tree.

- **`Tag`** — a standalone display / removable pill (a styled `<span>`; the dismiss control is a native `<button>`).
- **`TagGroup`** — a **data-first, flat-only** selection model driven entirely by the `options` prop. Internally it renders on Base UI's `ToggleGroup` + `Toggle` (buttons with `aria-pressed` + roving focus), but those parts are **internal** — you author every pill through `options`, never as JSX children. In selectable mode each pill carries a **persistent mini checkbox** (UUI's selection indicator) that fills brand when pressed — the pill itself stays neutral at every state.

```
Tag (span)
 └─ content: leading? · label · trailing?
 └─ close button?            (onRemove)

TagGroup options={[…]}          (internal: Base UI ToggleGroup)
 └─ one selectable pill per option   (internal: Base UI Toggle)
     └─ content: [mini checkbox unless showCheck={false}] · leading? · label · trailing?
```

`leading` / `trailing` are node slots (like Tabs) — the caller composes the node and owns its size.
Common leads: a status `<Indicator size="sm"/>` (8px — the stop that matches UUI's tag dot), a 16px
`<Avatar size="xxs"/>`, an icon. A count is `trailing={<Badge>5</Badge>}`:
a `<Badge>` placed in a Tag self-configures to the tag count-chip look (muted `rounded-[3px]` chip) with no
extra props — exactly like a `seamless` control inside an `<Input>` add-on.

## Usage

```tsx
// Display / removable
<Tag>Design</Tag>
<Tag leading={<Indicator size="sm" color="success" />}>Live</Tag>
<Tag leading={<Indicator size="sm" color="info" />}>Beta</Tag>
<Tag leading={<Avatar size="xxs" src="/olivia.png" name="Olivia Rhye" />}>Olivia</Tag>
<Tag trailing={<Badge>8</Badge>}>Label</Tag>
<Tag onRemove={() => remove("react")}>react</Tag>

// Selectable (filters) — data-first, multi-select by default
<TagGroup
  aria-label="Filters"
  value={selected}
  onValueChange={setSelected}
  options={[
    { value: "design", label: "Design" },
    { value: "research", label: "Research", trailing: <Badge>3</Badge> },
  ]}
/>
```

## Props

### `Tag`

| Prop                        | Type                   | Default                 | Description                                                                                                                                                                    |
| --------------------------- | ---------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `children`                  | `React.ReactNode`      | —                       | The label (keep short).                                                                                                                                                        |
| `size`                      | `"sm" \| "md" \| "lg"` | `"md"`                  | Padding, text, mini checkbox, and close-icon scale.                                                                                                                            |
| `leading`                   | `React.ReactNode`      | —                       | Leading node (decorative) — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an icon. The caller composes + sizes it; the tag places it (`aria-hidden`, `shrink-0`). |
| `trailing`                  | `React.ReactNode`      | —                       | Trailing node — a count `<Badge>` (self-configures to the tag count chip), a glyph. Rendered before the close button.                                                          |
| `onRemove`                  | `() => void`           | —                       | When set, renders a trailing close `<button>`.                                                                                                                                 |
| `removeLabel`               | `string`               | `` `Remove ${label}` `` | Accessible label for the close button.                                                                                                                                         |
| `removeExcludeFromTabOrder` | `boolean`              | `false`                 | Take the close button out of the tab order (e.g. `TagInput` drives removal via Backspace).                                                                                     |
| `disabled`                  | `boolean`              | `false`                 | `cursor-not-allowed` + disables the close button. The pill keeps full color (per UUI).                                                                                         |
| `wrap`                      | `boolean`              | `false`                 | Allow the label to wrap onto multiple lines (for unpredictable/user-generated text). Needs a bounded width (`max-w-*`). Mutually exclusive with `truncate` (wins).             |
| `truncate`                  | `boolean`              | `false`                 | Keep the label on a single line and truncate it with an ellipsis. Needs a bounded width.                                                                                       |
| `className`                 | `string`               | —                       | **Layout/spacing only**, merged via `cn()`.                                                                                                                                    |

### `TagGroup`

| Prop                             | Type                        | Default | Description                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------- | --------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                          | `string[]`                  | —       | Controlled selected keys.                                                                                                                                                                                                                                                                                                                                                                    |
| `defaultValue`                   | `string[]`                  | `[]`    | Uncontrolled initial selection.                                                                                                                                                                                                                                                                                                                                                              |
| `onValueChange`                  | `(value: string[]) => void` | —       | Fires with the full selected-key array.                                                                                                                                                                                                                                                                                                                                                      |
| `multiple`                       | `boolean`                   | `true`  | Allow more than one selected tag. `false` = single-select, which also **disallows an empty selection** — clicking the pressed tag keeps it (UUI `disallowEmptySelection`).                                                                                                                                                                                                                   |
| `size`                           | `"sm" \| "md" \| "lg"`      | `"md"`  | Inherited by every item.                                                                                                                                                                                                                                                                                                                                                                     |
| `disabled`                       | `boolean`                   | `false` | Disables every item.                                                                                                                                                                                                                                                                                                                                                                         |
| `showCheck`                      | `boolean`                   | `true`  | Show the persistent mini checkbox on every item (UUI's indicator). `false` = **house fallback**: no checkbox; selection reads from a soft brand tint instead.                                                                                                                                                                                                                                |
| `loopFocus`                      | `boolean`                   | `true`  | Loop arrow-key focus at the ends.                                                                                                                                                                                                                                                                                                                                                            |
| `wrap`                           | `boolean`                   | `false` | Default `wrap` for every item; each `TagOption` can override it.                                                                                                                                                                                                                                                                                                                             |
| `truncate`                       | `boolean`                   | `false` | Default `truncate` for every item; each item can override it.                                                                                                                                                                                                                                                                                                                                |
| `options`                        | `TagOption[]`               | —       | **Data-first — the canonical and only authoring API** (`TagGroup` is flat-only, no public parts). Renders one selectable pill per entry; `label` becomes the pill content. `TagOption` = `{ value, label?, leading?, trailing?, disabled?, wrap?, truncate?, className? }` — the per-item `wrap` / `truncate` / `className` override the group defaults. See [API policy](../api-policy.md). |
| `aria-label` / `aria-labelledby` | `string`                    | —       | **Required** to name the group.                                                                                                                                                                                                                                                                                                                                                              |
| `className`                      | `string`                    | —       | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                                                                                                                  |

### `TagOption` (the `options` item shape)

The per-entry shape passed to `TagGroup`'s `options` prop. `label` becomes the pill content; each pill is a selectable toggle (never removable — see _Fixed by design_).

| Field       | Type              | Default | Description                                                                         |
| ----------- | ----------------- | ------- | ----------------------------------------------------------------------------------- |
| `value`     | `string`          | —       | **Required.** Unique selection key.                                                 |
| `label`     | `React.ReactNode` | —       | The pill content (keep short).                                                      |
| `leading`   | `React.ReactNode` | —       | Leading node — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an icon.  |
| `trailing`  | `React.ReactNode` | —       | Trailing node — a count `<Badge>` (self-configures to the tag count chip), a glyph. |
| `disabled`  | `boolean`         | `false` | Disables this single pill.                                                          |
| `wrap`      | `boolean`         | —       | Wrap this pill's label. Overrides the group's `wrap`.                               |
| `truncate`  | `boolean`         | —       | Truncate this pill's label. Overrides the group's `truncate`.                       |
| `className` | `string`          | —       | **Layout/spacing only** for this pill, merged via `cn()`.                           |

## Variants

- **size** — `sm` · **`md`** · `lg`. Drives root padding + text (`text-xs`/`text-sm`/`text-sm`), the mini checkbox (14/16/18px box, 10/12/14px glyph), and the close icon. All pill corners are `--radius-sm` (6px); the checkbox is `--radius-xs` (4px).
- **leading slot** — a free-form `leading` node (decorative): a status `<Indicator/>` dot, a 16px `<Avatar size="xxs"/>`, or an icon. The caller composes it; the tag places it (`aria-hidden`, `shrink-0`).
- **trailing slot** — a free-form `trailing` node: a count `<Badge>` (adopts the muted `--color-bg-muted` `rounded-[3px]` count chip via host context), or a glyph.
- **mode** — display / **removable** (`onRemove`, `Tag` only) / **selectable** (a `TagGroup` pill, persistent mini checkbox). Removable and selectable are separate modes — see _Fixed by design_.

## States

- **hover** — the pill itself has **no hover** (per UUI); only the close button washes (`--color-bg-subtle` bg + `--color-fg-subtle` icon).
- **focus-visible** (selectable pill, close button) — 2px outline at `--color-ring`, 2px offset.
- **selected** (selectable pill, driven by the internal Toggle's `data-pressed`) — the pill stays neutral; the mini checkbox fills `--color-bg-brand` with a `--color-border-brand-solid` ring and its `--color-fg-on-brand` check fades in. With `showCheck={false}` (house fallback) the pill tints instead: `--color-bg-brand-soft` surface, `--color-border-brand` rim, `--color-fg-brand` text.
- **disabled** — the pill keeps full color and gains `cursor-not-allowed` only (per UUI); the mini checkbox dims (`opacity-50`, plus a `--color-bg-muted` wash while unselected). The close button keeps full color, `cursor-not-allowed`, non-interactive. **Exception — `showCheck={false}`:** there is no checkbox left to carry the dim, so the pill itself dims (`opacity-50`) instead (house fallback, not UUI).
- **cursors** — display `Tag` pill `cursor-default`; selectable `TagGroup` pill `cursor-pointer` (a deliberate house deviation from UUI's `cursor-default` — the whole pill _is_ the toggle button); the mini checkbox and close button `cursor-pointer`; any disabled pill / close button `cursor-not-allowed`.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`, `--color-bg-brand` (checkbox fill), `--color-bg-brand-soft` (tint fallback)
- Foreground: `--color-fg-secondary`, `--color-fg-quaternary`, `--color-fg-subtle`, `--color-fg-on-brand` (check glyph), `--color-fg-brand` (tint fallback). (A leading `<Indicator/>` dot and a trailing `<Badge>` bring their own tokens.)
- Borders / ring: `--color-border-strong`, `--color-border-brand-solid` (checkbox selected), `--color-border-brand` (tint fallback), `--color-ring`
- Radii: `--radius-sm` (pill), `--radius-xs` (checkbox), `3px` (close/count)

## Accessibility

- `Tag`'s close is a real `<button>` with an `aria-label` (`Remove ${label}`, overridable via `removeLabel`). Set `removeExcludeFromTabOrder` when a parent (e.g. `TagInput`) already offers keyboard removal.
- `TagGroup` is a Base UI `ToggleGroup`: arrow-key roving focus, single tab stop, each item a `<button>` exposing `aria-pressed`. Pass `aria-label`/`aria-labelledby` to name it (dev warns otherwise). Selection is conveyed to assistive tech via `aria-pressed` — the mini checkbox is `aria-hidden` decoration.
- The checkbox and the `leading` node (avatar/dot/icon) are `aria-hidden` decoration; a `trailing` count `<Badge>` is announced (fold a meaningful count into the `label` if it must read as part of the name).

## Fixed by design (what we deliberately do NOT expose)

- **No color prop.** Tags are single neutral (white + hairline). Semantic color lives on `Badge`, not `Tag` (this mirrors Untitled UI). Color enters only through the composed `leading`/`trailing` nodes (a toned `<Indicator/>`, a `<Badge>`) — the pill itself never recolors.
- **No bespoke `count` / `dot` / `avatarSrc` props.** A count is `trailing={<Badge>N</Badge>}`, a status dot is `leading={<Indicator size="sm" color=… />}`, an avatar is `leading={<Avatar size="xxs" … />}` — one pair of node slots (like Tabs), not five bespoke props. A `<Badge>` in `trailing` self-configures to the tag count chip via host context (see [API policy](../api-policy.md)).
- **Selectable ≠ removable.** A selectable `TagGroup` pill is a `<button>`, so it cannot nest a close `<button>`; a tag is either selectable (checkbox) or removable (close X), never both. Untitled UI combines them only because it uses a React Aria grid; we keep Base UI's accessible button model. The house pattern for "applied filters" is a synced row of removable `Tag`s (see the playground's team-filter-bar demo).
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
