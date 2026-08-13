# SidebarNavigation

> The app's primary navigation column — a data-driven tree of destinations with one current row, titled groups, recursive nesting, hover-revealed row actions, and an icon-rail collapsed mode.

- **Status:** ready
- **Primitive:** none for the column itself — it is our own `<nav>` + `<ul>` + a hand-wired disclosure. Behaviour it does need, it **composes** rather than reimplements: `Tooltip` (Base UI `Tooltip`) labels a collapsed row, and `DropdownMenu` (Base UI `Menu`) is both the collapsed flyout for a row with children and the popup for a row `action`. SidebarNavigation owns no popup, no focus management, and no overlay of its own.
- **Import:** `import { SidebarNavigation, SidebarProvider, SidebarTrigger, useSidebar } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Migration — renamed from `Sidebar`

This component shipped as `Sidebar` until the app top-nav (`HeaderNavigation`) arrived; both describe the
same tree, so the family is now named after the reference's own vocabulary. **No aliases** — the package is
pinned by tag (`docs/install.md`), so bump the tag and rename:

| Was                                                                 | Now                                                      |
| ------------------------------------------------------------------- | -------------------------------------------------------- |
| `Sidebar`                                                           | `SidebarNavigation`                                      |
| `SidebarProps`                                                      | `SidebarNavigationProps`                                 |
| `SidebarAccent` / `SidebarGuide`                                    | `SidebarNavigationAccent` / `SidebarNavigationGuide`     |
| `SidebarItem` / `SidebarLink` / `SidebarGroup` / `SidebarSeparator` | `NavItem` / `NavLink` / `NavGroup` / `NavSeparator`      |
| `SidebarMatch` / `SidebarRowAction` / `SidebarActionReveal`         | `NavMatch` / `NavRowAction` / `NavActionReveal`          |
| `SidebarSeparatorVariant` / `NavSeparatorVariant`, field `variant`  | `RuleTexture` (`jenosize-ui/separator`), field `texture` |
| `jenosize-ui/sidebar`                                               | `jenosize-ui/sidebar-navigation`                         |

The item model and the active-row matcher now live in `src/lib/nav.ts` under the neutral `Nav*` names,
because `HeaderNavigation` describes the same tree and needs the same longest-prefix resolution — two
copies would be two spellings of one contract. They are still re-exported from this component, so the
import path is unchanged.

**Unchanged on purpose:** `SidebarProvider` / `SidebarTrigger` / `useSidebar`. They carry _this_
component's collapse + mobile state; `HeaderNavigation` does not use them (its mobile sheet is a
`<Drawer trigger>` that owns its own state).

## Anatomy

`SidebarNavigation` is flat and data-driven, like `DropdownMenu` and `Tabs`. Its rows are **destinations, not a value selection**, so its data prop is `items` rather than `options` (AGENTS §11).

```
<SidebarNavigation>
  brand        →  logo + product name; collapsed, only the logo survives
  header       →  node slot — a search <Input>
  items        →  the navigation tree (rows · separators · titled groups)
  footerItems  →  pinned ROWS — Support, Settings; same recipe, still route-matched
  footer       →  node slot — an <AvatarLabelGroup> account card, a plan chip
  toggle       →  the built-in collapse handle on the trailing edge
```

`header` and `footer` are deliberately node slots rather than bespoke props. The account card is `AvatarLabelGroup` + `DropdownMenu` and the search field is `Input` + a `Badge` chip — all components that already exist. Untitled UI grew `showAccountCard` / `avatarRounded` props because it ships five copy-paste sidebar files; we ship one component, so composition covers it.

`footerItems` is the exception, and it earns it: Support and Settings are _destinations_, so they must render with the row recipe **and enter route matching**. A raw node in `footer` can do neither — it cannot light up at `/support/tickets`.

### `brand` — the one slot the component owns

A logo lockup is the second exception, for a reason a node slot cannot cover: **it has to change shape at 64px.** A caller who put `<Logo /> AJT CRM & Loyalty` in `header` got it sliced mid-word, because the rail's only tool for an oversized node is `overflow-hidden`. Dropping the wordmark is not a matter of taste — it is what every collapsed sidebar does — so the component does it.

| Field     | Type              | Notes                                                                                                  |
| --------- | ----------------- | ------------------------------------------------------------------------------------------------------ |
| `logo`    | `ReactNode`       | The mark. Always rendered, centred in the rail. A bare `<svg>` auto-sizes to 32px.                     |
| `name`    | `string`          | The wordmark. **Removed** when collapsed — not hidden, not truncated.                                  |
| `href`    | `string`          | Makes the lockup a link home.                                                                          |
| `onClick` | `(event) => void` | Without `href` this renders a `<button>`: an `<a>` with no destination has no role and takes no focus. |

When the lockup is interactive, `name` becomes its `aria-label` while collapsed — the text is gone but the destination is not, so the accessible name has to come from somewhere. Expanded, the visible wordmark is the better name and no override is set.

### `header` / `footer` swap themselves

Both take `ReactNode` **or** `({ collapsed }) => ReactNode`. A 280px search field and a name+email card have no meaningful rendering at 64px, so the function form is how they become a `ButtonUtility` and a bare `<Avatar>`:

```tsx
<SidebarNavigation
  brand={{ logo: <HexagonIcon />, name: "Acme Platform", href: "/" }}
  header={({ collapsed }) => (collapsed ? <ButtonUtility icon={<SearchIcon />} tooltip="Search" /> : <Input size="sm" aria-label="Search" placeholder="Search" leading={<SearchIcon />} />)}
  footer={({ collapsed }) => (collapsed ? <Avatar size="sm" name="Olivia Rhye" /> : <AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />)}
  items={[...]}
/>
```

A static node still works and is still clipped rather than allowed to bleed over the page — that containment is the backstop, not the answer.

### The right edge

The `<nav>` draws `border-r border-secondary` against the page, unconditionally — the same single structural seam its sibling `HeaderNavigation` draws along its bottom. There is no prop: to drop it (a nav nested in a `<Drawer side="left">`, which draws its own edge) pass `className="border-r-0"`, which wins through `tailwind-merge`.

### Scrolling

Both scroll regions — the main row list and the `footerItems` cluster — use the library's overlay scrollbar (`src/lib/scroll-area.tsx`, on Base UI's `ScrollArea`), so the bar looks the same on macOS, Windows and Linux and appears on hover or scroll. It sits **flush against the right edge**: the column's horizontal gutter is on the scroll viewport, not on the `<nav>`, because a scrollbar paints at the edge of the box that scrolls and a gutter on the parent pushes it inward.

### The item tree — recursive

A `NavLink` carries more `NavLink`s, so the tree goes as deep as the app's information architecture actually does. This is the same shape `DropdownMenuItem` already uses, which is why a collapsed section can be handed to `DropdownMenu` wholesale and come back as nested submenus.

```ts
type NavItem = NavSeparator | NavGroup | NavLink;

interface NavSeparator {
  separator: true;
  texture?: "line" | "dot" | "dashed"; // @default "line"
}
interface NavGroup {
  group: ReactNode;
  items: NavLink[];
}
interface NavLink {
  /* … */
  items?: NavLink[]; // ← recursive
}
```

Depth is expressed **structurally, never as a number**: each level renders its children inside a nested `<ul>` that carries the indent and the guide line. There is no `depth` prop to thread and no per-level style table to keep in sync, so a third level needs no new code. Separators and titled groups stay top-level only — a rule inside a nested cluster has nothing to separate.

Items are discriminated **structurally**, in the same order `DropdownMenu`'s `ItemList` uses, so the library's two data-driven nav components read identically: `"separator" in item` → `"group" in item` → `"items" in item` (a disclosure) → else a leaf.

A separator's `texture` picks its **ink, not its color** — all three draw the same `--color-border-secondary`, so a nav can mark a major seam with `line` and a minor one with `dot` or `dashed` without introducing a second color. It is the **library-wide texture vocabulary**, the same one `<Separator>` and a panel's `dividers` take, drawn from the shared paint in `src/lib/rule.ts`; the full policy is [rule-policy.md](../rule-policy.md). Never `border-dotted` / `border-dashed`: at hairline weight a dotted border is 1px _squares_ with 1px gaps, which renders as a fuzzy dash at fractional device pixels and never as dots. The gradient pins the geometry — 2px round dots on a 5px pitch, or 3px on / 3px off.

| `NavLink` field | Type                  | Notes                                                                                                                                                                                                            |
| --------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`         | `string`              | Row text, the accessible name, and the tooltip label when `collapsed`.                                                                                                                                           |
| `href`          | `string`              | Renders the row as an `<a>`. Omit for a pure `onClick` row (renders a `<button>`).                                                                                                                               |
| `match`         | `"exact" \| "prefix"` | How `href` is compared to `activeHref`. Default `"prefix"`.                                                                                                                                                      |
| `leading`       | `ReactNode`           | Icon / `<Indicator>` / `<Avatar size="xxs">`. Caller owns its size and a11y.                                                                                                                                     |
| `trailing`      | `ReactNode`           | Display-only. A count is `<Badge seamless>N</Badge>` — it inherits the row's color.                                                                                                                              |
| `action`        | `NavRowAction`        | Interactive; hover-revealed by default. See below.                                                                                                                                                               |
| `items`         | `NavLink[]`           | Nested rows. Turns the row into a disclosure (or a rail flyout).                                                                                                                                                 |
| `defaultOpen`   | `boolean`             | Start the section expanded even with no current row inside it.                                                                                                                                                   |
| `disabled`      | `boolean`             | Renders inert: not a link, not focusable, faded.                                                                                                                                                                 |
| `onClick`       | `(event) => void`     | Fires after `SidebarNavigation.onNavigate`.                                                                                                                                                                      |
| `render`        | `React.ReactElement`  | Render the row as THIS element — the router escape hatch (`render={<Link href="/x" />}`). Wins over `href` and over the app-wide `link` on `<JenosizeUIProvider>`. See [`../link-policy.md`](../link-policy.md). |
| `className`     | `string`              | Layout/spacing for this row only.                                                                                                                                                                                |

### `NavRowAction` — the row's own control

`trailing` is display-only; `action` is interactive. It renders as a **sibling** of the row, never inside it: a `<button>` nested in an `<a>` is invalid HTML and the browser silently drops one of the two activations.

| Field     | Type                  | Notes                                                   |
| --------- | --------------------- | ------------------------------------------------------- |
| `label`   | `string`              | Required — the accessible name and the tooltip.         |
| `icon`    | `ReactNode`           | The glyph.                                              |
| `onClick` | `(event) => void`     | Plain-button behaviour. Ignored when `items` is set.    |
| `items`   | `DropdownMenuItem[]`  | Turns the action into a `DropdownMenu` trigger instead. |
| `reveal`  | `"hover" \| "always"` | When the control is visible. Default `"hover"`.         |

With the default `reveal: "hover"` it is hidden until the row is hovered, but **always** visible while focused or while its own menu is open — otherwise keyboard users get an invisible focus ring, and the control vanishes underneath its own popup.

`reveal: "always"` pins it down for a sidebar whose actions are the point (a "+" per section you should see without hunting) or a touch surface where there is no hover at all; the focus and open-menu escapes simply become inert. Either way the row reserves the slot (`pr-8`), so switching modes shifts no layout — only the fade goes away. It is a per-action field, so one sidebar can pin the "+" on a section while its "⋯" row menus stay quiet.

## Usage

```tsx
import { SidebarNavigation, Badge } from "jenosize-ui";
import { Home, Users, Settings, Plus } from "lucide-react";

export function AppNav({ pathname }: { pathname: string }) {
  return (
    <SidebarNavigation
      aria-label="Main"
      activeHref={pathname}
      items={[
        { label: "Dashboard", href: "/", match: "exact", leading: <Home /> },
        {
          label: "Employee",
          href: "/employee",
          leading: <Users />,
          action: { label: "Add employee", icon: <Plus />, onClick: openCreate },
          items: [
            { label: "All employees", href: "/employee", leading: <Users /> },
            { label: "Create", href: "/employee/create", leading: <Plus /> },
          ],
        },
        { separator: true },
        { label: "Settings", href: "/settings", leading: <Settings />, trailing: <Badge seamless>2</Badge> },
      ]}
    />
  );
}
```

### Collapse state — `SidebarProvider`

The toggle almost never lives inside the sidebar: it is a hamburger in the page header, a keyboard shortcut, or a viewport breakpoint. Threading a `collapsed` boolean from the app root down to whichever button owns it is exactly the prop-drilling a context exists to kill.

```tsx
import { SidebarNavigation, SidebarProvider, SidebarTrigger, useSidebar } from "jenosize-ui";
import { readSidebarState } from "jenosize-ui/sidebar-state";

<SidebarProvider state={readSidebarState(document.cookie, { key: "app-sidebar" })} collapseBelow="md">
  <div className="flex h-dvh">
    <SidebarNavigation toggle items={items} activeHref={pathname} />
    <main>
      <header>
        <SidebarTrigger />
      </header>
      {children}
    </main>
  </div>
</SidebarProvider>;
```

Three independent affordances drive one state: the built-in edge handle (`toggle`), the external `<SidebarTrigger />`, and ⌘B. `useSidebar()` exposes `{ collapsed, setCollapsed, toggle }` for anything else — a command palette, a router effect.

### Remembering the choice — `state`, and why it is a cookie

`state` is the **only** way to persist the rail, and `readSidebarState()` is the only way to produce one. The key travels inside the value, so the name the read used is the name every later write goes back to — there is no second place to spell it and get it wrong.

**Server-rendered app** — read it where the HTML is made, and the first byte is already right:

```tsx
// app/(admin)/layout.tsx — a server component
import { cookies } from "next/headers";
import { readSidebarState } from "jenosize-ui/sidebar-state";

export default async function Layout({ children }) {
  const sidebar = readSidebarState(await cookies(), { key: "app-sidebar" });
  return <SidebarProvider state={sidebar}>{children}</SidebarProvider>;
}
```

`jenosize-ui/sidebar-state` carries **no client boundary** on purpose — it is one of two entries (with `theme-script`) importable from a server component. Reading a cookie makes that route segment dynamic, which is the price of the HTML being right for the visitor rather than for nobody.

**Client-only app** (Vite, CRA) — the same call, synchronously, off `document.cookie`. Reading during render rather than in an effect is what keeps the rail from painting wide and snapping.

**Why not `localStorage`?** Because a server cannot read it. A preference kept there can only be applied _after_ hydration — i.e. after the browser has already painted whatever the server guessed. For a returning visitor that is a visible 240px→64px snap, animated by the nav's own width transition. And unlike the theme, no pre-paint script can rescue it: collapsed is a **different tree** (an icon rail, a tooltip per row, a flyout menu), not a class on a wrapper, so there is nothing for a script or a stylesheet to flip. The server has to render the right one, which means the server has to be told. That is the whole reason this prop exists. _(This replaces `storageKey`, removed in 0.3.0 — see the migration note in `CHANGELOG.md`.)_

**`state` and `collapseBelow` compose.** Below the breakpoint the viewport wins — there is no room for a full rail, whatever was chosen on a desktop, and that collapse is never written to the cookie. Above it the responsive rule has no opinion at all, so the stored choice stands; crossing back up hands back exactly what the narrow viewport took, which means a rail the user chose themself stays a rail. (Until 0.2.2 the rule committed "expanded" on every mount above the breakpoint, so the stored value was written on every toggle and honoured on none — the two could not be used together.)

**One honest limit.** `collapseBelow` is measured in the browser, and a server cannot measure a viewport. So between that breakpoint and the next width up, a visitor whose stored choice is _expanded_ still sees the rail corrected just after hydration. A width cookie does not fix it — stale on a first visit, stale on every new device. Everything above the breakpoint, which is where the stored choice actually decides, is exact.

`<SidebarNavigation>` works with **no provider at all**, falling back to its own `collapsed` prop. The provider is opt-in capability, not a requirement. This is a provider in the shape of `ThemeProvider` / `useTheme` / `ThemeToggle` — **not** a compound part namespace, so `SidebarNavigation` stays flat and callable and the `TIER_B` allowlist stays empty (AGENTS §11).

### Mobile

Mobile is **not** SidebarNavigation's job — wrap it in a `Drawer`. Owning a breakpoint would make the component un-composable and duplicate the overlay `Drawer` already gets from its primitive:

```tsx
<Drawer side="left" showClose={false} aria-label="Navigation" trigger={<ButtonUtility icon={<Menu />} tooltip="Open navigation" />} className="p-0 md:p-0">
  <SidebarNavigation items={items} activeHref={pathname} />
</Drawer>
```

`collapseBelow` and this are different answers to different questions: `collapseBelow` narrows the column to a rail that is still on the page; `Drawer` takes it off-canvas entirely.

## Props

| Prop          | Type                             | Default   | Description                                                                                                                                         |
| ------------- | -------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`       | `NavItem[]`                      | —         | The navigation tree: rows, separators, and titled groups. Rows nest recursively.                                                                    |
| `activeHref`  | `string`                         | —         | The current route. Matched against each row's `href` by longest prefix — see [States](#states). Not constrained to the hrefs in `items`.            |
| `onNavigate`  | `(item: NavLink, event) => void` | —         | Fires when any row is activated, before that row's own `onClick`.                                                                                   |
| `accent`      | `"brand" \| "neutral"`           | `"brand"` | How the current row is coloured. See [Variants](#variants).                                                                                         |
| `guide`       | `"line" \| "dot" \| "none"`      | `"line"`  | How a nested level is marked in the gutter. See [Variants](#variants).                                                                              |
| `brand`       | `SidebarNavigationBrand`         | —         | Logo + product name, pinned above everything. Collapsed, only the mark survives — see [Anatomy](#anatomy).                                          |
| `header`      | `SidebarNavigationSlot`          | —         | Pinned under `brand` — a search `Input`. A function `({ collapsed }) => node` swaps it for a rail-sized node.                                       |
| `footerItems` | `NavLink[]`                      | —         | Rows pinned at the bottom, above `footer` — Support, Settings. Same recipe, and they compete for `activeHref`.                                      |
| `footer`      | `SidebarNavigationSlot`          | —         | Pinned below everything — an `AvatarLabelGroup` account card, a plan chip. Same function form as `header`.                                          |
| `collapsed`   | `boolean`                        | `false`   | Collapse to a 64px icon rail. Omit to inherit from a `SidebarProvider`; passing it explicitly always wins.                                          |
| `toggle`      | `boolean`                        | `false`   | Render the built-in collapse handle on the trailing edge. Requires a `SidebarProvider`.                                                             |
| `loading`     | `boolean`                        | `false`   | Replace the rows with placeholder bars while the menu is being fetched.                                                                             |
| `aria-label`  | `string`                         | `"Main"`  | Accessible name for the `<nav>` landmark. Give each nav on a page a distinct one.                                                                   |
| `labels`      | `SidebarNavigationLabels`        | —         | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`. |
| `className`   | `string`                         | —         | Layout/spacing overrides for the `<nav>` only (merged via `cn()`). Cannot restyle rows. `border-r-0` drops the right edge.                          |

### `SidebarProvider`

| Prop                | Type                           | Default | Description                                                                                                                                                  |
| ------------------- | ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `collapsed`         | `boolean`                      | —       | Controlled state. Omit to let the provider own it.                                                                                                           |
| `state`             | `SidebarState`                 | —       | The remembered choice, from `readSidebarState()`. The only way to persist the rail — and the only correct first byte under SSR. Excludes `defaultCollapsed`. |
| `defaultCollapsed`  | `boolean`                      | `false` | Where an **unpersisted** rail starts. Excludes `state`, which carries its own default.                                                                       |
| `onCollapsedChange` | `(collapsed: boolean) => void` | —       | Fires on every change, including the responsive and keyboard ones.                                                                                           |
| `shortcut`          | `boolean`                      | `true`  | Bind ⌘B (⌃B off macOS) to the toggle.                                                                                                                        |
| `collapseBelow`     | `"sm" \| "md" \| "lg" \| "xl"` | —       | Collapse automatically below this viewport width. Omit to never auto-collapse. Composes with `state` — see above.                                            |
| `children`          | `ReactNode`                    | —       | The subtree that can read and drive collapse state.                                                                                                          |

`state` and `defaultCollapsed` are **mutually exclusive** in the type, not by convention: they are two answers to "what does the rail start as", so passing both would make one of them silently dead.

### `readSidebarState` — `jenosize-ui/sidebar-state`

| Argument                   | Type                                                       | Description                                                                                      |
| -------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `source`                   | `string \| { get(name): { value?: string } \| undefined }` | A raw `Cookie:` header / `document.cookie`, or any jar with `.get()` (Next's `await cookies()`). |
| `options.key`              | `string`                                                   | Cookie name. Used for the read **and** every later write.                                        |
| `options.defaultCollapsed` | `boolean` (`false`)                                        | What a first-ever visitor gets, before anything is stored.                                       |

`SidebarTrigger` takes only `className`.

## Variants

**`accent`** — how the current row is coloured.

| Value                 | Current row                                                                     |
| --------------------- | ------------------------------------------------------------------------------- |
| **`brand`** (default) | `--color-bg-brand-primary` fill, `--color-text-brand-secondary` label and icon. |
| `neutral`             | Untitled UI's exact recipe: `--color-bg-secondary` fill, gray label.            |

`brand` is a **deliberate divergence from Untitled UI**, which marks the current row with a neutral `bg-secondary` — at sidebar scale that is a one-step ramp move, and in dark mode (gray-900 on gray-950) very nearly invisible. `neutral` keeps UUI's recipe verbatim for a quieter admin shell. (There is no standing 1:1 contract to deviate FROM — see AGENTS §8; the house look is the shipped library. This is a choice between two recipes, not an exception to a rule.)

**`guide`** — how a nested level is marked in the gutter beside it.

| Value                | Mark                                                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **`line`** (default) | A continuous hairline (`--color-border-secondary`) down the whole level.                                                            |
| `dot`                | A 4px dot per nested row, in the row's own colour — the current child's dot lights up with its label, and the row's fill covers it. |
| `none`               | Nothing. The indent alone carries the nesting.                                                                                      |

**No row's content moves when you switch.** Nesting is one **icon column (28px)** per level, so a child's icon lands exactly on its parent's label — the ladder is `8 → 36 → 64`. The guide sits on the **parent's icon centre** (`p-2` 8 + half of a 20px icon = **18px**), so it runs down the icon column instead of floating in the gutter, and `line` and `dot` draw that same 18px axis. Depth is structural — each level nests another indent — so a third level needs no new number.

The one thing `dot` does change is the **fill box**: a dotted row reaches back over its own mark (`-ml-7` to pay back the level's indent, `pl-9` to put the content straight back on the ladder), so hover and the current fill **cover the dot** rather than stopping short and leaving it stranded outside its own pill. It recurses for free — at depth 2 the fill starts at 28 and the content at 64, one column in from depth 1 — and the side effect is deliberate: a nested row's pill lines up with its **parent's** pill, so the fills form one column instead of stair-stepping. `line` deliberately does **not** do this: that rule is continuous and belongs to the level, not to any one row, so a fill reaching over it would slice it into segments.

One union rather than a `guideLine`/`guideDots` pair: they answer the same question and only one can win, so booleans could express a contradiction the component would then have to police at runtime (AGENTS §4). It also lets the "neither" case have a name (`none`) and the default be a real member.

`dot` is the shape to reach for when nested rows are **text-only** — the dot fills the icon column the children don't use, and their labels stay on the parent's label column. With `line`, one caveat that is easy to hit: the border is part of the box, so the level's padding must pay for the rule (`pl-[calc(0.5rem+1px)]`), not the indent — otherwise every level lands 1px left of its column and the stagger grows with the tree.

The dot is a **component-owned glyph**, not a slot: it never goes through `<Slot>` and stays `aria-hidden`, since the nesting is already in the `<ul>` tree. It is only ever drawn on a **nested** row — a top-level row carries no mark, which is what keeps the dot meaning "this row is inside something".

**`collapsed`** — the layout axis. There is no `size` prop; row geometry is fixed (36px tall, `p-2`, 20px icon), matching Untitled UI's single nav-item size.

| Value                 | Width          | Rows                                                                             |
| --------------------- | -------------- | -------------------------------------------------------------------------------- |
| **`false`** (default) | 280px (`w-70`) | Icon + label + trailing slot. A row with children is an inline disclosure.       |
| `true`                | 64px (`w-16`)  | Icon only, label as a `Tooltip`. A row with children is a `DropdownMenu` flyout. |

Both widths are **`shrink-0`** — declared, not negotiable. A sidebar is a flex child of the app shell, and the page beside it is a flex item with the default `min-width: auto`; one unbreakable token over there (a long path, a URL, a wide table) would otherwise make that sibling demand its min-content width and take it out of the nav. The symptom is "the menu got narrower when I opened a different page": rows shrink, labels truncate early, and the column stops matching the 280px design. The page absorbs its own content (`min-w-0` + a wrap rule on the sibling); the nav does not pay for it.

Group subheadings have no rail equivalent, so a collapsed group degrades to a short separator: the clustering still reads as clustering. On the rail, a row that owns children carries a small corner caret — without it a parent and a leaf are the same 36px square and you would have to click to find out.

The current mark travels **into** the flyout: the current child renders as an `active` menu row (brand fill + `aria-current="page"`), and a branch on the trail is marked the same way minus the `aria-current`, so a nested submenu still says which way the current row lies. Collapsed, that menu is the branch's **only** visible form — without it the rail would say "you are somewhere in Employee" while the one surface that could say _which row_ said nothing, and the same tree would lose its current mark purely by being collapsed. The flyout's mark is always **brand**, even under `accent="neutral"`: a menu's own hover highlight already owns the neutral fill, so a neutral current row there would be indistinguishable from the row the pointer is over.

## States

### Active row — longest-prefix matching

This is the whole reason `SidebarNavigation` isn't a styled `<ul>`. **A nav menu lists sections, but a router reports the exact route** — different granularities. A menu with `/employee` on it must still light up that row at `/employee/create`, a URL it has never heard of.

The rule, applied over every row at every depth (including `footerItems`):

1. Query, hash, and a trailing slash are stripped from both sides.
2. A row matches when `activeHref === href`, or — unless `match: "exact"` — when it starts with `href + "/"`.
3. Among all matches, **the longest `href` wins**. That single row gets `aria-current="page"`.
4. Every **ancestor** of the winner takes a _trail_ state: auto-expanded and **accent-coloured but unfilled**, so the whole path down to the current row is legible — but **not** `aria-current` (only one element on a page may carry it).

Two consequences worth knowing:

- The boundary is `href + "/"`, never a bare `startsWith` — that is what stops `/employee` from swallowing `/employees-archive`.
- Adding a more specific row later takes over automatically. Put `/employee/create` in the menu and it wins; `/employee` quietly demotes to trail state. No config change.

A bare `/` row is **exact-only by construction**, with no special case: `normalize("/")` is `"/"`, so the prefix test becomes `startsWith("//")`, which nothing matches. (Deriving a second behaviour from a string's _shape_ is exactly what AGENTS §4 `Typing` forbids — hence `match` is an explicit union rather than a hidden `href === "/"` branch.)

Where a section repeats its own href on a child (`Employee` → `All employees`, exactly how Untitled UI's sidebars are authored), the **child wins the tie**: a parent with children renders as a disclosure, which is not a destination and cannot carry `aria-current`.

### Visual states

- **rest → hover → current → current+hover** — transparent, then `--color-bg-secondary` on hover; the current row takes the accent fill (`--color-bg-brand-primary`, or `--color-bg-secondary` under `accent="neutral"`) and one step up on hover.
- **label** — `--color-text-secondary` → `--color-text-secondary_hover`; the current row takes `--color-text-brand-secondary`. Always `font-semibold`: no weight reflow between states.
- **icon (and the caret, and the `dot` guide's bullet)** — `--color-fg-quaternary` → `--color-fg-quaternary_hover`, on the same trigger as the label, and the accent colour when current. Deliberately **not** the `line` guide's `--color-border-primary`, which Tree _does_ spend on its chevron and dot: a nav row's leading icon is often the only way to tell two rows apart at a glance, and it is the sole content of a collapsed rail row, so it is closer to content than to furniture. At `border-strong` (1.47:1 on white) the column washed out.
- **trailing slot** — inherits the **row's** text colour, not the page's. A `<Badge seamless>` derives its fill from inherited colour, so this is what makes a count chip track hover and the current state the way the same chip does in Tabs and Tag.
- **trailing placement** — the chip sits **directly after the label**, one `gap-2` (the row's own icon gap) away — it is **not** pushed to the row's far edge. Label + `trailing` are one run inside a `flex-1` wrapper (`ROW_MAIN`), and that wrapper eats the slack, so the **caret** still sits at the trailing edge. A count belongs to the thing it counts; right-aligned across a variable-width column it reads as a second, unrelated column (this is a deliberate deviation from Untitled UI's `nav-item.tsx`, which puts `flex-1` on the label). The label is still the only thing that gives way: it keeps `min-w-0 truncate` while the chip stays `shrink-0`.
- **trail (an ancestor of the current row)** — the **accent colour on label and icon**, but **no fill** while the section is open; the fill returns the moment the section is collapsed, since the header is then the only thing that can say "you are in here". The two signals are split on purpose: the **fill is exclusive** (one row is current), the **colour is not** (the whole path down to it is active). A trail row carries no `aria-current` — only one element on a page may.
- **focus-visible** — the locked outset outline: 2px `--color-focus-ring` at 2px offset, plus `focus-visible:z-10` so the ring is never clipped by the next row.
- **disabled** — `opacity-50` and `cursor-not-allowed`; the row renders as a `<span aria-disabled="true">`, so it is not a link and not focusable. A disabled row drops its `action`.
- **row action** — `opacity-0` until the row is hovered; always shown while focused or while its menu is open. Under `reveal: "always"` the fade is dropped entirely (the row reserves the slot either way, so nothing moves), and the control keeps its own hover: `--color-bg-tertiary` fill + `--color-text-secondary` glyph.

### Motion

- **collapse** — the column's width transitions over 200ms `ease-out`. It is the only animated dimension: everything inside swaps structure at the same moment (a rail row is a tooltip'd icon, not a squeezed row), so the width carries the motion and the content lands where it settles.
- **disclosure** — `grid-template-rows: 0fr → 1fr` over 200ms `ease-out`, with `visibility` on the same transition so collapsed content leaves the tab order **after** the rows have finished sliding, not on the first frame. This is why the disclosure is hand-wired rather than a native `<details>`, which cannot animate its height — Untitled UI's own sidebar snaps open for exactly that reason.
- **chevron** — flips 180° (`-scale-y-100`) on open **with no transition**: the caret snaps to the new state on click rather than trailing the disclosure. Only its colour animates (200ms, with the row's tone).

## Tokens used

- `--color-bg-primary` — the column surface
- `--color-bg-secondary` — row hover, and the current row under `accent="neutral"`
- `--color-bg-tertiary` — a neutral current row on hover, and the skeleton bars
- `--color-bg-ghost-hover` — the row action's hover wash. Translucent on purpose: the action only appears while the row is hovered, so its wash has to clear the row's HOVER fill — and that fill is `bg-tertiary` on a neutral current row, which a named stop cannot beat
- `--color-bg-brand-primary` / `--color-utility-brand-100` — the current row under `accent="brand"`, rest / hover
- `--color-text-brand-secondary` — label and icon of the current row **and of its trail ancestors**, under `accent="brand"`
- `--color-text-secondary` / `--color-text-secondary_hover` — row label rest / hover (and both current and trail under `accent="neutral"`)
- `--color-fg-quaternary` / `--color-fg-quaternary_hover` — row icon, chevron, rail caret, the `dot` guide's bullet, and the row action
- `--color-border-primary` — the `line` guide's trunk
- `--color-text-quaternary` — group subheading
- `--color-border-secondary` — separator hairline and the collapse handle grip. **Not** the nesting guide: that is `border-strong`, so the trunk reads as part of the row rather than as a container edge
- `--color-focus-ring` — focus-visible outline
- `rounded-lg` (8px) — row corner radius
- `--text-sm`, `--text-sm--line-height` — row label
- `--text-xs`, `--text-xs--line-height` — group subheading
- `--font-weight-semibold` — row label
- `font-semibold` (600) — group subheading
- `--font-sans` — inherited family

## Accessibility

- Renders a `<nav>` landmark named by `aria-label` (default `"Main"`). Give each nav on a page a distinct name.
- Exactly **one** element carries `aria-current="page"` — the deepest matching row. Ancestors highlighted because a descendant is current do not also claim it.
- A row with children is a `<button aria-expanded aria-controls>` paired with its content region, so expanded/collapsed state is announced. Each disclosure gets its own `useId`, so nested sections never collide.
- Collapsed content carries `visibility: hidden`, which removes it from both the accessibility tree and the tab order — a CSS-only height collapse would leave invisible focusable links behind.
- Collapsed rows are icon-only but keep `aria-label={label}`, so the rail never ships a nameless control. The same label is the visible `Tooltip`.
- A collapsed row with children is a `DropdownMenu` trigger and gets `aria-haspopup="menu"` / `aria-expanded` from the primitive. It is passed as a **raw `<button>` element** — a wrapping component or `Tooltip` would absorb those cloned props and silently ship an unannounced trigger. The same rule applies to a row `action` with `items`.
- A row `action` is a sibling of the row, so both are independently reachable; it stays visible while focused so its ring is never invisible.
- A caller's `leading` / `trailing` node is **never** `aria-hidden` by the slot, so a `<Badge seamless>8</Badge>` count is announced as part of the row's name (`"Inbox 8"`). See `docs/slot-policy.md`.
- Disabled rows are `<span aria-disabled="true">` — out of the tab order, with no link semantics to mislead.
- `loading` sets `aria-busy` on the landmark and marks the placeholder bars `aria-hidden`.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts** — the API is flat; there is no `SidebarNavigation.Item` / `SidebarNavigation.Group` namespace. `SidebarProvider` / `SidebarTrigger` / `useSidebar` are separate top-level exports (the `ThemeProvider` pattern), not a parts namespace. Untitled UI factors out `nav-item` / `nav-list` / `nav-button` / `nav-account-card` because it ships **five copy-paste sidebar files** that all need the same row; one component with props collapses that factoring, and two of the five already exist here as `ButtonUtility` and `AvatarLabelGroup`.
- **No `seamless`** — a sidebar is a layout region that hosts other controls; it is never placed inside another control's slot, so there is nothing to inherit. (Required consideration per `docs/seamless-policy.md`.)
- **No `leading`/`trailing` on the component** — those belong to each row. The column's own chrome is `header` / `footer`. (Required consideration per `docs/slot-policy.md`.)
- **No `size` prop** — one row geometry, matching Untitled UI.
- **No configurable skeleton count** — `loading` renders a fixed six bars. A `rows` number is a knob nobody tunes.
- **No built-in breakpoint that hides the column** — `collapseBelow` narrows to the rail; going off-canvas is `<Drawer side="left"><SidebarNavigation/></Drawer>`. A component that hides itself at a width can't be reused inside anything else.
- **No hover-expanding secondary panel** (Untitled UI's `dual-tier` / `slim` two-column mode) — it needs spring width animation; we have no animation dependency and a CSS-only re-derivation is its own component.
- **No internal routing** — rows are plain `<a href>`. Intercept via `onNavigate` for a client-side router; we never call `preventDefault` for you.
- **No drag-to-resize** — the edge handle toggles; it does not set an arbitrary width. Two widths is the opinionated answer.
- **`activeHref` is not narrowed to the hrefs in `items`** — every list control's `value` is checked against its own `options`, but this one deliberately isn't: the primary case is a live route that appears in no row. Recorded in `OPEN_BY_DESIGN` (`scripts/check-prop-types.mjs`) so a type-safety sweep doesn't "fix" it.
- **`className` is layout/spacing only** — it reaches the `<nav>`, never a row. Per-row overrides are `item.className`.

## Do / Don't

- ✅ Feed `activeHref` straight from your router's pathname — deep routes resolve on their own.
- ✅ Use `match: "exact"` on a row that must not own its descendants (a dashboard root, or a section whose children are separate top-level rows).
- ✅ Put a count in `trailing` as `<Badge seamless>` so it tracks the row's color and stays announced; put anything clickable in `action` instead.
- ✅ Put Support / Settings in `footerItems`, not in a `footer` node — only `footerItems` rows participate in route matching.
- ✅ Reach for `SidebarProvider` the moment more than one thing can collapse the column; pass `state={readSidebarState(…)}` so the choice survives a reload — and, under SSR, so the first paint is already the rail the visitor left behind.
- ✅ Wrap in `<Drawer side="left">` for mobile, and render the plain `<SidebarNavigation>` at desktop widths.
- ✅ Give every row a `leading` icon if any row has one — a collapsed rail is unusable otherwise (a missing icon falls back to a dot, which carries no meaning).
- ✅ Pass `header` / `footer` as a **function** so they swap when you collapse: a search `Input` becomes a `ButtonUtility`, an `AvatarLabelGroup` becomes a bare `Avatar`. A static node sized for a 280px column is clipped rather than allowed to bleed over the page, but clipped chrome is still broken chrome. A logo needs no swap — that is what `brand` is for.
- ❌ Don't nest deeper than the app's actual hierarchy just because the type allows it — every level costs 26px of indent, and the collapsed rail flattens to submenus that get unwieldy fast.
- ❌ Don't use `Tabs orientation="vertical"` for page navigation: tabs swap panels within a view, and carry `role="tab"`, not `<nav>` + `aria-current`.
- ❌ Don't restyle rows through `className` — it lands on the `<nav>`.
- ❌ Don't hand-roll a hamburger inside the sidebar; that is the `Drawer`'s `trigger`.
