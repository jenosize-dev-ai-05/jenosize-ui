# Tag

> A neutral pill for labels, keywords, and filters — display, removable, or selectable.

- **Status:** ready
- **Primitive:** none for the display/removable `Tag` (pure styled `<span>`, dismiss is a native `<button>`); Base UI `ToggleGroup` + `Toggle` for the selectable `TagGroup` — buttons with `aria-pressed` + roving focus, so selection stays accessible.
- **Import:** `import { Tag, TagGroup } from "jenosize-ui"`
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
`<Avatar size="xxs"/>`, an icon. A count is `trailing={<Badge seamless size="sm">5</Badge>}`:
a `<Badge seamless size="sm">` placed in a Tag inherits the pill's color as the count chip with no
extra props — exactly like a `seamless` control inside an `<Input>` add-on.

## Usage

```tsx
// Display / removable
<Tag>Design</Tag>
<Tag leading={<Indicator size="sm" color="success" />}>Live</Tag>
<Tag leading={<Indicator size="sm" color="info" />}>Beta</Tag>
<Tag leading={<Avatar size="xxs" src="/olivia.png" name="Olivia Rhye" />}>Olivia</Tag>
<Tag trailing={<Badge seamless size="sm">8</Badge>}>Label</Tag>
<Tag onRemove={() => remove("react")}>react</Tag>

// Selectable (filters) — data-first, multi-select by default
<TagGroup
  aria-label="Filters"
  value={selected}
  onValueChange={setSelected}
  options={[
    { value: "design", label: "Design" },
    { value: "research", label: "Research", trailing: <Badge seamless size="sm">3</Badge> },
  ]}
/>
```

## Props

### `Tag`

| Prop                        | Type                                | Default                 | Description                                                                                                                                                                                                                                                                                                     |
| --------------------------- | ----------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`                  | `React.ReactNode`                   | —                       | The label (keep short).                                                                                                                                                                                                                                                                                         |
| `size`                      | `"sm" \| "md" \| "lg"`              | `"md"`                  | Padding, text, mini checkbox, and close-icon scale.                                                                                                                                                                                                                                                             |
| `leading`                   | `React.ReactNode`                   | —                       | Leading node (decorative) — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an icon. The caller composes + sizes it; the tag places it (`aria-hidden`, `shrink-0`).                                                                                                                                  |
| `trailing`                  | `React.ReactNode`                   | —                       | Trailing node — a count `<Badge seamless>` (inherits the pill's color as the count chip), a glyph. Rendered before the close button.                                                                                                                                                                            |
| `onRemove`                  | `() => void`                        | —                       | When set, renders a trailing close `<button>`.                                                                                                                                                                                                                                                                  |
| `removeLabel`               | `string`                            | `` `Remove ${label}` `` | Accessible label for the close button.                                                                                                                                                                                                                                                                          |
| `removeExcludeFromTabOrder` | `boolean`                           | `false`                 | Take the close button out of the tab order (e.g. `TagInput` drives removal via Backspace).                                                                                                                                                                                                                      |
| `disabled`                  | `boolean`                           | `false`                 | `cursor-not-allowed` + disables the close button. The pill keeps full color (per UUI).                                                                                                                                                                                                                          |
| `overflow`                  | `"truncate" \| "wrap" \| "visible"` | `"visible"`             | What the label does when it exceeds the pill's width. `truncate` clips to one line with an ellipsis; `wrap` flows onto multiple lines, **left-aligned** (the leading slot, count, and close X stay vertically centered against the taller pill). `truncate` needs a bounded width (`max-w-*`); `wrap` does not. |
| `labels`                    | `TagLabels`                         | —                       | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                                             |
| `className`                 | `string`                            | —                       | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                                     |

### `TagGroup`

| Prop                             | Type                                | Default     | Description                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------- | ----------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                          | `NoInfer<V>[]`                      | —           | Controlled selected keys. Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                                                                                                                                                                                                    |
| `defaultValue`                   | `NoInfer<V>[]`                      | `[]`        | Uncontrolled initial selection. Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                                                                                                                                                                                              |
| `onValueChange`                  | `(value: string[]) => void`         | —           | Fires with the full selected-key array.                                                                                                                                                                                                                                                                                                                                      |
| `multiple`                       | `boolean`                           | `true`      | Allow more than one selected tag. `false` = single-select, which also **disallows an empty selection** — clicking the pressed tag keeps it (UUI `disallowEmptySelection`).                                                                                                                                                                                                   |
| `size`                           | `"sm" \| "md" \| "lg"`              | `"md"`      | Inherited by every item.                                                                                                                                                                                                                                                                                                                                                     |
| `disabled`                       | `boolean`                           | `false`     | Disables every item.                                                                                                                                                                                                                                                                                                                                                         |
| `showCheck`                      | `boolean`                           | `true`      | Show the persistent mini checkbox on every item (UUI's indicator). `false` = **house fallback**: no checkbox; selection reads from a soft brand tint instead.                                                                                                                                                                                                                |
| `loopFocus`                      | `boolean`                           | `true`      | Loop arrow-key focus at the ends.                                                                                                                                                                                                                                                                                                                                            |
| `overflow`                       | `"truncate" \| "wrap" \| "visible"` | `"visible"` | Default label-overflow mode for every item; each `TagOption` can override it.                                                                                                                                                                                                                                                                                                |
| `options`                        | `readonly TagOption<V>[]`           | —           | **Data-first — the canonical and only authoring API** (`TagGroup` is flat-only, no public parts). Renders one selectable pill per entry; `label` becomes the pill content. `TagOption` = `{ value, label?, leading?, trailing?, disabled?, overflow?, className? }` — the per-item `overflow` / `className` override the group defaults. See [API policy](../api-policy.md). |
| `aria-label` / `aria-labelledby` | `string`                            | —           | **Required** to name the group.                                                                                                                                                                                                                                                                                                                                              |
| `className`                      | `string`                            | —           | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                                                                                                  |

### `TagOption` (the `options` item shape)

The per-entry shape passed to `TagGroup`'s `options` prop. `label` becomes the pill content; each pill is a selectable toggle (never removable — see _Fixed by design_).

| Field       | Type              | Default | Description                                                                        |
| ----------- | ----------------- | ------- | ---------------------------------------------------------------------------------- |
| `value`     | `string`          | —       | **Required.** Unique selection key.                                                |
| `label`     | `React.ReactNode` | —       | The pill content (keep short).                                                     |
| `leading`   | `React.ReactNode` | —       | Leading node — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an icon. |
| `trailing`  | `React.ReactNode` | —       | Trailing node — a count `<Badge seamless>` (inherits the pill's color), a glyph.   |
| `disabled`  | `boolean`         | `false` | Disables this single pill.                                                         |
| `overflow`  | `OverflowMode`    | —       | Label-overflow mode for this pill. Overrides the group's `overflow`.               |
| `className` | `string`          | —       | **Layout/spacing only** for this pill, merged via `cn()`.                          |

## Variants

- **size** — `sm` · **`md`** · `lg`. Drives root padding + text (`text-xs`/`text-sm`/`text-sm`), the mini checkbox (14/16/18px box, 10/12/14px glyph), and the close icon. All pill corners are `rounded-md` (6px) (6px); the checkbox is `rounded-sm` (4px) (4px).
- **leading slot** — a free-form `leading` node (decorative): a status `<Indicator/>` dot, a 16px `<Avatar size="xxs"/>`, or an icon. The caller composes it; the tag places it (`aria-hidden`, `shrink-0`).
- **trailing slot** — a free-form `trailing` node: a count `<Badge seamless size="sm">` (drops its own color and inherits the pill's, so the chip is `bg-current/10` of the label color), or a glyph.
  A `seamless` badge inherits the color **and the vertical box** — it emits no `py-*`, so it lands on the pill's line box (18px at a `sm`/`md` tag, 20px at `lg`) and **a tag with a count is exactly as tall as one without**. Its side padding is Untitled UI's own tag-count value (`px-1`/`px-1.25`/`px-1.5` — a step tighter than a standalone badge), so a one-digit count renders a **true square** (18×18 in a `sm`/`md` tag, 20×20 in `lg`). What it does NOT inherit is the horizontal/text SCALE: the pill's own `size` steps its text (`text-xs` at `sm`/`md`, `text-sm` at `lg`), so step the chip with it (`size="sm"` for a `sm`/`md` tag, `size="md"` for `lg`). A bare `<svg>` in the slot DOES scale automatically (`[&>svg]:size-3 / 3.5 / 4`).
- **mode** — display / **removable** (`onRemove`, `Tag` only) / **selectable** (a `TagGroup` pill, persistent mini checkbox). Removable and selectable are separate modes — see _Fixed by design_.

## States

- **hover** — the pill itself has **no hover** (per UUI); only the close button washes (`--color-bg-secondary` bg + `--color-text-quaternary` icon).
- **focus-visible** (selectable pill, close button) — 2px outline at `--color-focus-ring`, 2px offset.
- **selected** (selectable pill, driven by the internal Toggle's `data-pressed`) — the pill stays neutral; the mini checkbox fills `--color-bg-brand-solid` with a `--color-border-brand-solid` ring and its `--color-fg-white` check fades in. With `showCheck={false}` (house fallback) the pill tints instead: `--color-bg-brand-primary` surface, `--color-border-brand` rim, `--color-text-brand-secondary` text.
- **disabled** — the pill keeps full color and gains `cursor-not-allowed` only (per UUI); the mini checkbox dims (`opacity-50`, plus a `--color-bg-tertiary` wash while unselected). The close button keeps full color, `cursor-not-allowed`, non-interactive. **Exception — `showCheck={false}`:** there is no checkbox left to carry the dim, so the pill itself dims (`opacity-50`) instead (house fallback, not UUI).
- **cursors** — display `Tag` pill `cursor-default`; selectable `TagGroup` pill `cursor-pointer` (a deliberate house deviation from UUI's `cursor-default` — the whole pill _is_ the toggle button); the mini checkbox and close button `cursor-pointer`; any disabled pill / close button `cursor-not-allowed`.

## Tokens used

- Surfaces: `--color-bg-primary`, `--color-bg-secondary`, `--color-bg-tertiary`, `--color-bg-brand-solid` (checkbox fill), `--color-bg-brand-primary` (tint fallback)
- Foreground: `--color-text-secondary`, `--color-fg-quaternary`, `--color-text-quaternary`, `--color-fg-white` (check glyph), `--color-text-brand-secondary` (tint fallback). (A leading `<Indicator/>` dot brings its own tokens; a trailing `<Badge seamless>` brings none — it inherits.)
- Borders / ring: `--color-border-primary`, `--color-border-brand-solid` (checkbox selected), `--color-border-brand` (tint fallback), `--color-focus-ring`
- Radii: `rounded-md` (6px) (pill), `rounded-sm` (4px) (checkbox), `3px` (close/count)

## Accessibility

- `Tag`'s close is a real `<button>` with an `aria-label` (`Remove ${label}`, overridable via `removeLabel`). Set `removeExcludeFromTabOrder` when a parent (e.g. `TagInput`) already offers keyboard removal.
- `TagGroup` is a Base UI `ToggleGroup`: arrow-key roving focus, single tab stop, each item a `<button>` exposing `aria-pressed`. Pass `aria-label`/`aria-labelledby` to name it (dev warns otherwise). Selection is conveyed to assistive tech via `aria-pressed` — the mini checkbox is `aria-hidden` decoration.
- The checkbox and the `leading` node (avatar/dot/icon) are `aria-hidden` decoration; a `trailing` count `<Badge seamless>` is announced (fold a meaningful count into the `label` if it must read as part of the name).

## Fixed by design (what we deliberately do NOT expose)

- **No color prop.** Tags are single neutral (white + hairline). Semantic color lives on `Badge`, not `Tag` (this mirrors Untitled UI). Color enters only through the composed `leading`/`trailing` nodes (a toned `<Indicator/>`, or a non-`seamless` `<Badge color=…>`) — the pill itself never recolors.
- **No bespoke `count` / `dot` / `avatarSrc` props.** A count is `trailing={<Badge seamless size="sm">N</Badge>}`, a status dot is `leading={<Indicator size="sm" color=… />}`, an avatar is `leading={<Avatar size="xxs" … />}` — one pair of node slots (like Tabs), not five bespoke props. A `<Badge seamless>` in `trailing` inherits the pill's color as the count chip (see [seamless policy](../seamless-policy.md)).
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
