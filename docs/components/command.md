# Command

> A ⌘K command palette: modal, fuzzy-search over actions and pages with grouped results, leading icons, and trailing shortcut hints.

- **Status:** draft
- **Primitive:** **cmdk** (`Command`, `Command.Input`, `Command.List`, `Command.Empty`, `Command.Loading`, `Command.Group`, `Command.Item`, `Command.Separator`) for the search/list engine, wrapped in **Base UI `Dialog`** (`Dialog.Root` → `Portal` → `Backdrop` → `Popup`) for the modal shell — _a deliberate multi-primitive choice: cmdk owns the best-in-slot command model (fuzzy ranking, composable list, combobox/listbox keyboard nav) while Base UI Dialog owns modal a11y (focus trap, scroll-lock, backdrop, Esc/outside dismiss). Neither does the other's job well, so we use each for its strength._
- **Import:** `import { Command } from "jenosizeui"`
- **Peer deps:** `cmdk` **and** `@base-ui/react` (cmdk is the one extra peer this component adds beyond Base UI).

## Anatomy

`Command.Dialog` folds Base UI's `Portal` + `Backdrop` + `Popup` around a cmdk `Command` into one fixed-styled modal surface and auto-renders the search icon. For an inline palette (embedded in a page, no modal) use `Command.Root` instead — it is the same cmdk `Command` without the Dialog shell, and takes the identical children. `Root`/`Dialog` own the `size` + fuzzy filter and share `size` with items via context.

```
Command.Dialog                  (Base UI Dialog Portal + Backdrop + Popup → cmdk Command; modal shell, open/onOpenChange, size context)
 │  ── or, inline ──
Command.Root                    (cmdk Command only — no modal shell; same children, same size context)
 ├─ Command.Input               (cmdk Command.Input — search field + fixed leading search icon)
 └─ Command.List                (cmdk Command.List — scrollable results region)
     ├─ Command.Empty           (cmdk Command.Empty — shown when the query matches nothing)
     ├─ Command.Loading         (cmdk Command.Loading — async pending state)
     ├─ Command.Group           (cmdk Command.Group + heading)
     │   └─ Command.Item        (cmdk Command.Item — icon? + label + shortcut?)
     └─ Command.Separator       (cmdk Command.Separator — hairline between clusters)
```

## Usage

A ⌘K palette that mixes navigation and actions, grouped, with shortcut hints, opened by a global `⌘K` / `Ctrl+K` keydown:

```tsx
import { Command } from "jenosizeui";
import { FileText, Settings, User, Plus, Moon, LogOut } from "lucide-react";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  // ⌘K / Ctrl+K toggles the palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // close, then run — keeps the palette feeling instant
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <Command.Dialog open={open} onOpenChange={setOpen} size="md" label="Command palette">
      <Command.Input placeholder="Type a command or search…" />
      <Command.List>
        <Command.Empty>No results found.</Command.Empty>

        {/* Show a recent/suggested cluster first (especially when the query is empty) */}
        <Command.Group heading="Recent">
          <Command.Item icon={<FileText />} onSelect={run(() => navigate("/docs/intro"))}>
            Getting started
          </Command.Item>
        </Command.Group>

        <Command.Separator />

        <Command.Group heading="Navigation">
          <Command.Item icon={<User />} shortcut="G P" onSelect={run(() => navigate("/profile"))}>
            Go to profile
          </Command.Item>
          <Command.Item icon={<Settings />} shortcut="G S" onSelect={run(() => navigate("/settings"))}>
            Go to settings
          </Command.Item>
        </Command.Group>

        <Command.Group heading="Actions">
          <Command.Item icon={<Plus />} shortcut="⌘N" keywords={["create", "add"]} onSelect={run(createDoc)}>
            New document
          </Command.Item>
          <Command.Item icon={<Moon />} onSelect={run(toggleTheme)}>
            Toggle dark mode
          </Command.Item>
          <Command.Item icon={<LogOut />} onSelect={run(signOut)}>
            Sign out
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
```

`Command.Dialog` renders **no trigger of its own** — you wire the global `⌘K` shortcut yourself (as above). To show a discoverable hint, render an external button elsewhere with a `⌘K` `<kbd>` badge that calls `setOpen(true)`.

**Recent / suggested group.** There is no dedicated API: render a normal `Command.Group heading="Recent"` populated from your own history/MRU state. When the input is empty, cmdk shows every item, so a leading Recent/Suggested group reads as the default screen.

**Nested pages / sub-screens (roadmap).** A `⌘K` palette often drills into a sub-screen ("Change theme → Light / Dark / System"). Today this is a usage pattern, not a first-class part: keep a `pages` state stack, render different `Command.Item`s per page, clear the search on push, and pop on `Backspace` when the query is empty.

```tsx
const [pages, setPages] = useState<string[]>([]);
const page = pages[pages.length - 1];

<Command.Dialog open={open} onOpenChange={setOpen} label="Command palette">
  <Command.Input
    placeholder="Type a command…"
    value={search}
    onValueChange={setSearch}
    onKeyDown={(e) => {
      if (e.key === "Backspace" && search === "") setPages((p) => p.slice(0, -1));
    }}
  />
  <Command.List>
    {!page && (
      <Command.Item
        onSelect={() => {
          setPages([...pages, "theme"]);
          setSearch("");
        }}
      >
        Change theme…
      </Command.Item>
    )}
    {page === "theme" && (
      <>
        <Command.Item onSelect={() => setTheme("light")}>Light</Command.Item>
        <Command.Item onSelect={() => setTheme("dark")}>Dark</Command.Item>
      </>
    )}
  </Command.List>
</Command.Dialog>;
```

> A first-class `Command.Page` part may land later; the surface, transition, and tokens will not change.

## Props

### `Command.Dialog`

| Prop            | Type                                                             | Default          | Description                                                                                                                                                                                |
| --------------- | ---------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `open`          | `boolean`                                                        | —                | Controlled open state (Base UI Dialog).                                                                                                                                                    |
| `defaultOpen`   | `boolean`                                                        | `false`          | Uncontrolled initial open state.                                                                                                                                                           |
| `onOpenChange`  | `(open: boolean, event: Event) => void`                          | —                | Fires when the palette requests open/close (⌘K, Esc, backdrop, select).                                                                                                                    |
| `dismissible`   | `boolean`                                                        | `true`           | Allow closing via `Esc` and backdrop click.                                                                                                                                                |
| `size`          | `"sm" \| "md"`                                                   | **`"md"`**       | Item density. Shared with items via context. **Dialog width is fixed** (not affected).                                                                                                     |
| `value`         | `string`                                                         | —                | Controlled value of the **highlighted** item (cmdk).                                                                                                                                       |
| `onValueChange` | `(value: string, event: Event) => void`                          | —                | Fires when the highlight moves.                                                                                                                                                            |
| `filter`        | `(value: string, search: string, keywords?: string[]) => number` | _built-in fuzzy_ | Custom ranking fn; return `0` to hide, higher = better match. Omit for the default fuzzy filter.                                                                                           |
| `shouldFilter`  | `boolean`                                                        | `true`           | Set `false` to filter/rank yourself (e.g. async/server-side) and feed items in directly.                                                                                                   |
| `loop`          | `boolean`                                                        | `false`          | Arrow-key navigation wraps from last item to first and back.                                                                                                                               |
| `label`         | `string`                                                         | _required_       | **Required.** Accessible name for the dialog **and** listbox (`aria-label`). It is the only source of the dialog's accessible name, so omitting it yields a modal with no accessible name. |
| `children`      | `ReactNode`                                                      | —                | `Command.Input` + `Command.List`.                                                                                                                                                          |
| `className`     | `string`                                                         | —                | Layout/spacing only, merged via `cn()`. Never restyles the surface or scrim.                                                                                                               |

### `Command.Root` (inline, no modal shell)

| Prop            | Type                                                             | Default          | Description                                           |
| --------------- | ---------------------------------------------------------------- | ---------------- | ----------------------------------------------------- |
| `size`          | `"sm" \| "md"`                                                   | **`"md"`**       | Item density. Shared with items via context.          |
| `value`         | `string`                                                         | —                | Controlled highlighted-item value.                    |
| `onValueChange` | `(value: string, event: Event) => void`                          | —                | Fires when the highlight moves.                       |
| `filter`        | `(value: string, search: string, keywords?: string[]) => number` | _built-in fuzzy_ | Custom ranking fn; same contract as `Command.Dialog`. |
| `shouldFilter`  | `boolean`                                                        | `true`           | Disable to filter externally.                         |
| `loop`          | `boolean`                                                        | `false`          | Wrap arrow navigation.                                |
| `label`         | `string`                                                         | —                | Accessible name for the listbox (`aria-label`).       |
| `children`      | `ReactNode`                                                      | —                | `Command.Input` + `Command.List`.                     |
| `className`     | `string`                                                         | —                | Layout/spacing only, merged via `cn()`.               |

### `Command.Input`

| Prop            | Type                                     | Default     | Description                                                                                                                                                                   |
| --------------- | ---------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`         | `string`                                 | —           | Controlled search query.                                                                                                                                                      |
| `defaultValue`  | `string`                                 | `""`        | Uncontrolled initial query.                                                                                                                                                   |
| `onValueChange` | `(search: string, event: Event) => void` | —           | Fires on every query change.                                                                                                                                                  |
| `placeholder`   | `string`                                 | `"Search…"` | Placeholder text (in `--color-fg-subtle`).                                                                                                                                    |
| `autoFocus`     | `boolean`                                | `true`      | Focus the field on mount so the palette opens ready to type.                                                                                                                  |
| `disabled`      | `boolean`                                | `false`     | Disables typing.                                                                                                                                                              |
| `onKeyDown`     | `(e: React.KeyboardEvent) => void`       | —           | Key handler forwarded to the native `<input>` (e.g. pop a nested page on `Backspace` when the query is empty). Other native input props are likewise forwarded via `...rest`. |
| `className`     | `string`                                 | —           | Layout/spacing only, merged via `cn()`.                                                                                                                                       |

> The leading search icon is fixed and not a prop. `value`/`onValueChange` here drive the **search string**; the highlighted-item value lives on `Command.Root`/`Command.Dialog`.

### `Command.List`

| Prop        | Type        | Default | Description                                                                               |
| ----------- | ----------- | ------- | ----------------------------------------------------------------------------------------- |
| `children`  | `ReactNode` | —       | `Command.Group`, `Command.Item`, `Command.Empty`, `Command.Loading`, `Command.Separator`. |
| `className` | `string`    | —       | Layout/spacing only (e.g. `max-h-96`), merged via `cn()`.                                 |

### `Command.Empty`

| Prop        | Type        | Default | Description                                                   |
| ----------- | ----------- | ------- | ------------------------------------------------------------- |
| `children`  | `ReactNode` | —       | Message shown when the filter yields no items (auto-toggled). |
| `className` | `string`    | —       | Layout/spacing only, merged via `cn()`.                       |

### `Command.Loading`

| Prop        | Type        | Default      | Description                                                              |
| ----------- | ----------- | ------------ | ------------------------------------------------------------------------ |
| `children`  | `ReactNode` | —            | Content shown while results are pending (e.g. skeleton rows or a label). |
| `label`     | `string`    | `"Loading…"` | Accessible label for the progress region.                                |
| `className` | `string`    | —            | Layout/spacing only, merged via `cn()`.                                  |

### `Command.Group`

| Prop        | Type        | Default | Description                                                              |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------ |
| `heading`   | `string`    | —       | Group heading text (rendered as a muted label, wires `aria-labelledby`). |
| `children`  | `ReactNode` | —       | `Command.Item`s.                                                         |
| `className` | `string`    | —       | Layout/spacing only, merged via `cn()`.                                  |

### `Command.Item`

| Prop        | Type                      | Default     | Description                                                                                          |
| ----------- | ------------------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| `children`  | `ReactNode`               | —           | The visible item label.                                                                              |
| `icon`      | `ReactNode`               | —           | Optional leading icon (sized to the active `size`, tinted `--color-fg-muted`).                       |
| `shortcut`  | `string`                  | —           | Trailing keyboard-shortcut **hint** (muted, e.g. `"⌘N"`, `"G P"`). Display only — see Accessibility. |
| `value`     | `string`                  | _item text_ | Value used for fuzzy matching and passed to `onSelect` / `onValueChange`.                            |
| `keywords`  | `string[]`                | —           | Extra synonyms folded into fuzzy matching (e.g. `["create", "add"]`).                                |
| `onSelect`  | `(value: string) => void` | —           | Fires on click or `Enter` while highlighted.                                                         |
| `disabled`  | `boolean`                 | `false`     | Unselectable + dimmed; skipped by keyboard nav.                                                      |
| `className` | `string`                  | —           | Layout/spacing only, merged via `cn()`.                                                              |

### `Command.Separator`

| Prop        | Type     | Default | Description                             |
| ----------- | -------- | ------- | --------------------------------------- |
| `className` | `string` | —       | Layout/spacing only, merged via `cn()`. |

## Variants

One fixed axis, declared on `Command.Root`/`Command.Dialog` and propagated by context — no per-part overrides.

- **`size`** — `"sm" | "md"` (default **`"md"`**). Drives item/heading density only.
  - `sm`: `--text-sm`, 16px icons, `gap-1.5`, tighter item padding, `--radius-sm`.
  - **`md`**: `--text-sm`, 20px icons, `gap-2`, default item padding, `--radius-sm`.

There is **no `lg`/`xl`** size (matching Select / DropdownMenu), and **no width variant** — the dialog surface is one fixed width regardless of `size`.

The surface itself has no visual variants: one fixed look (`--color-bg`, `--color-border` hairline, `--shadow-lg`, `--radius-xl`), a single fixed width (~640px, capped to the viewport with side gutters on small screens), positioned toward the top of the viewport.

## States

- **open** (Dialog): mount transition — backdrop fades in; popup fades + scales 96%→100% + slight slide-down via Base UI `data-[starting-style]` / `data-[ending-style]` (`data-open` / `data-closed`). Exit reverses. Surface `--color-bg`; scrim `--color-gray-950` at reduced opacity. (Matches Dialog's transition language.)
- **input focus**: the search field has **no separate focus ring** — it is the always-focused field inside the modal. A `--color-border` bottom hairline separates the input row from the list; the whole popup is the visible focus container.
- **highlighted / active** (Item — pointer hover or keyboard): background `--color-bg-subtle`, label `--color-fg` (`data-selected` / `aria-selected`). Exactly one item is highlighted at a time; cmdk auto-highlights the top match as the query changes.
- **disabled** (Item): label/icon `--color-fg-disabled`, no pointer events, skipped by arrow nav (`data-disabled`, `aria-disabled`).
- **loading**: `Command.Loading` region is shown (e.g. skeleton/spinner); `Command.Empty` is suppressed while loading.
- **empty**: `Command.Empty` is shown when the filter matches nothing and not loading.
- **placeholder**: input placeholder text uses `--color-fg-subtle`.

There is no persistent multi-select / checked state — selection is a one-shot `onSelect`, not a stored value.

## Tokens used

- Surfaces: `--color-bg` (popup), `--color-bg-subtle` (highlighted item)
- Backdrop: `--color-gray-950` (scrim, applied at reduced opacity)
- Foreground: `--color-fg` (item label + input text), `--color-fg-muted` (leading icon, shortcut hint, loading text), `--color-fg-subtle` (placeholder + group heading), `--color-fg-disabled` (disabled item)
- Borders: `--color-border` (popup hairline, input/list divider, separator)
- Radii: `--radius-xl` (popup), `--radius-sm` (items)
- Shadows: `--shadow-lg` (popup elevation)
- Typography: `--font-sans`, `--font-weight-medium` (item labels), `--font-weight-semibold` (group heading), `--text-sm` (+ `--text-sm--line-height`) (input + item text), `--text-xs` (+ `--text-xs--line-height`) (group heading + shortcut hint)

## Accessibility

**From cmdk (free):** the combobox/listbox model — `Command.Input` is `role="combobox"` with `aria-expanded`, `aria-controls`, and `aria-activedescendant` pointing at the active option; `Command.List` is `role="listbox"`; each `Command.Item` is `role="option"` with `aria-selected` on the active item and `aria-disabled` on disabled ones; `Command.Group` is `role="group"` labelled by its heading. Full keyboard model: type to filter + rank, Up/Down to move (Home/End to jump, optional `loop` wrap), `Enter` to fire `onSelect`, and fuzzy matching across `value` + `keywords`. `Command.Loading` exposes a `role="progressbar"` live region.

**From Base UI Dialog (free, in `Command.Dialog`):** `role="dialog"` + `aria-modal`, focus trap while open, focus restored to the opener on close, `Esc` + outside/backdrop dismissal (when `dismissible`), page scroll-lock, and an inert background.

**We add:** the visible styling (highlight, focus-container surface, scrim), the fixed leading **search icon** and decorative leading item icons (both `aria-hidden`), the trailing **shortcut slot**, the `size` context, and the `aria-label` wiring from the **required** `label` prop (names both the dialog and the listbox). The `shortcut` string is **display only** — it does not bind the key; wire any real global shortcut yourself (as the `⌘K` `useEffect` shows). Disabled items keep their DOM position so screen-reader counts stay stable while being excluded from navigation.

## Fixed by design (what we deliberately do NOT expose)

- **No style props / no per-part recoloring** — appearance comes solely from the `size` enum and theme tokens; `className` is layout/spacing only on every part.
- **Fixed surface + fixed width** — one popup look (`--color-bg`, `--color-border` hairline, `--shadow-lg`, `--radius-xl`) at a single fixed width. No `maxWidth`/width prop, no radius/shadow/background knobs.
- **No positioning offsets** — the popup's top-anchored placement and trigger-free model are fixed; no `side`/`align`/`sideOffset` props.
- **One fixed open transition** — no animation duration/easing knobs (matches Dialog).
- **No `lg`/`xl` size** — `sm | md` only, and `size` affects item density only (never width).
- **Backdrop is fixed and non-restyleable** — no custom scrim color, opacity, or blur prop.
- **No built-in trigger** — `Command.Dialog` ships no trigger button or `⌘K` chip; you own the keydown wiring.
- **No fixed search icon swap, no per-item check/selected styling** — the search glyph is fixed and items are one-shot (no checkbox/radio items).
- **`shortcut` is a hint, not a binding** — it renders the keys but never registers a handler.
- **No polymorphic `as` prop** — structure is the compound API only.

## Do / Don't

- ✅ Wire the global `⌘K` / `Ctrl+K` keydown in a `useEffect` and drive `open` / `onOpenChange`.
- ✅ Group results with `Command.Group heading="…"` and split clusters with `Command.Separator`; lead with a **Recent/Suggested** group for the empty-query screen.
- ✅ Always render a `Command.Empty` so a no-match query has a clear message.
- ✅ Use `keywords` for synonyms (e.g. `["create", "add"]` on "New document") to make fuzzy search forgiving.
- ✅ For async sources, set `shouldFilter={false}`, rank server-side, and show `Command.Loading` while results stream in.
- ✅ Close the palette (`setOpen(false)`) inside `onSelect` before running navigation/actions.
- ❌ Don't pass color/background utilities through `className` to recolor the surface, items, or scrim.
- ❌ Don't expect the `shortcut` string to bind a key — register the real shortcut yourself.
- ❌ Don't try to widen or restyle the dialog via `size` or `className` — width and surface are fixed.
- ❌ Don't nest interactive controls (buttons, links) inside a `Command.Item` — use `onSelect`.
- ❌ Don't reach for this when you need a form field with options — that's `Select`; Command is a global action/navigation launcher.
