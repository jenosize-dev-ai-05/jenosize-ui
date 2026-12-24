# Changelog

## [v0.3.4](https://github.com/jenosize-dev-ai-05/jenosize-ui/compare/v0.3.3...v0.3.4) — 2026-12-24

### Bug Fixes

- **date-picker:** a typed row emptied to DD/MM/YYYY is a CLEARED value — Apply commits null, instant emits it ([472b6fe](https://github.com/jenosize-dev-ai-05/jenosize-ui/commit/472b6fe6c5b88c14ac7441d1cbaa097c8ef8fca0))

### Build

- **release:** every released version gets a GitHub Release — one renderer for it and the CHANGELOG ([410e1df](https://github.com/jenosize-dev-ai-05/jenosize-ui/commit/410e1dfbae45656ebe308797cf0ba6df2303ec04))

## v0.3.3 — 2026-11-27

### Bug Fixes

- while the field reports a problem, ITS message wins over the caller's `error`
- month, year, time and min/max are REPORTED too — nothing typed is rewritten

## v0.3.2 — 2026-11-26

### Bug Fixes

- an impossible day is REPORTED, never repaired — 29/02/2027 stays 29 and says why

## v0.3.1 — 2026-11-26

### Features

- the DataMap page — twelve stories, and a WebGL budget that holds
- six layer kinds on ONE canvas, from one flat data prop

### Bug Fixes

- a half-typed year is not a value — typed Feb 29 no longer commits Mar 1
- warn as well as clamp an out-of-range upload percent
- a stand-in stands in its CARD's column — the overlay hangs off a different box

### Docs

- the spec, and the registers that count it

### Build

- five generators cut the demo's ground, glyphs, floor plan and style colours

### CI

- prove every push in a CLEAN CHECKOUT, not just in this working tree
- stop `lint` resolving imports against a `dist/` that does not exist yet

## v0.3.0 — 2026-08-21

### Features

- publish the server as the `jenosize-ui-mcp` bin
- a deploy base, so GitHub Pages can serve the path router
- the page-counting indicator, the two-layer fade, and a `band` axis
- the RichTextEditor page — an HTML tab, the table stories, full screen
- full screen, a reading measure, and the table ops on the band
- the table gets marks, grips, a two-level menu and four style axes
- a slide track over a contained Embla engine
- a value on a track — numeric, ordinal, and an uneven anchored scale
- an on-color surface, a slider handle, and the table's own paints
- the editor, on a contained Tiptap engine
- a QR code we draw
- the colour family
- the in-flow counterpart to Callout
- prose and syntax palettes, on-color roles, and jz-prose
- a permalink on every block
- a panel size, a bare anchor, and a padding axis

### Bug Fixes

- ~~a stand-in inherits the VIEWPORT's origin, not the container's~~ — **reverted before the tag and
  NOT in v0.3.0.** The fix is correct; it was held back only because it spent raster the pixel gate
  did not have while the `table` page was still captured `fullPage`. It re-lands in the next version,
  alongside the clipped table spec that freed that raster.
- a colour mark's RANK decides how many elements a range emits
- a post-spread write must merge or fall back
- read the collapsed rail where the HTML is made

### Refactors

- the emoji surface is gone; the trigger read learns inline code
- the grid is the primitive; the picker composes it
- one control-cell shape, and the hint as a label tooltip
- a path router replaces the hash router

### Docs

- the Unreleased section IS v0.3.0
- rewrite the README, register with Context7, write down the gate's ceiling

### ⚠ BREAKING

- **`SidebarProvider`'s `storageKey` is gone; persistence is `state={readSidebarState(…)}`.** One
  mechanical change per app:

  ```diff
  + import { readSidebarState } from "jenosize-ui/sidebar-state";
  - <SidebarProvider storageKey="app-sidebar">
  + <SidebarProvider state={readSidebarState(document.cookie, { key: "app-sidebar" })}>

  // …or, in a server component, the version that is the point of the change:
  + <SidebarProvider state={readSidebarState(await cookies(), { key: "app-sidebar" })}>
  ```

  The store moves from `localStorage` to a cookie, so a returning user's rail resets **once**. There
  is deliberately no migration shim: adopting the old value client-side would re-introduce exactly
  one flash to save re-clicking one toggle.

### Bug Fixes

- **The rail no longer paints expanded and then snaps to 64px on every load.** A server cannot read
  `localStorage`, so a preference kept there could only be applied _after_ hydration — after the
  browser had already painted the HTML the server guessed. Measured on a real Next app: the served
  markup said `w-60` for every visitor, including the ones who collapsed the rail months ago, and the
  correction then rode the nav's own `transition-[width]` as a visible 240px→64px animation.

  This was the **third** defect on this code path and the first two hid it: 0.2.1 removed the
  hydration _mismatch_ (the console went quiet) and 0.2.2 stopped `collapseBelow` _overwriting_ the
  stored value (the settled screenshot went right). Neither touched the paint, and the file's own
  comment argued the correction was invisible — true for a client-only mount, where the first paint
  IS the React one, and false under SSR.

  Unlike the theme there is no script that can fix it after the fact: collapsed is a **different
  tree** (an icon rail, a tooltip per row, a flyout menu), not a class on a wrapper. So the value now
  arrives as a prop the _server_ can compute, read from a cookie by the new server-safe
  `jenosize-ui/sidebar-state` entry. Both renders start from it, and the restore layout effect is
  **deleted** — which is also what puts both earlier defects out of reach rather than merely fixed.

### Features

- **`jenosize-ui/sidebar-state`** — `readSidebarState(source, { key, defaultCollapsed })`, the second
  entry (with `theme-script`) importable from a React Server Component. Takes a raw cookie string or
  any jar with `.get()`, so no framework is imported to parse `a=1; b=2`. The returned `SidebarState`
  is **branded**: it cannot be hand-written, so the name the server reads and the name the client
  writes back cannot drift apart.
- `state` and `defaultCollapsed` are mutually exclusive **in the type** — two answers to "what does
  the rail start as", so one would always be silently dead (AGENTS §11).

#### Six new components — 55 → 61

- **`RichTextEditor` ＋ `RichTextContent`** (`jenosize-ui/rich-text-editor`) — a Field-family editor
  whose value is an **HTML document**. Tiptap v3 / ProseMirror behaviour, house visuals: three
  toolbar tiers, markdown input rules, a slash menu, a bubble toolbar, mentions, emoji, a drag
  handle, find & replace, counts, paste cleanup, tables, images with layout attributes, and colour ＋
  highlight where a run stores a **name** in a class (`jz-color--blue`) whose paint is late-bound
  through a custom property, so the stylesheet keeps the declaration and dark mode comes free.
  `RichTextContent` renders the same document server-side over the new `@utility jz-prose`.
  Two more server-safe entries ship with it: **`jenosize-ui/rich-text-sanitize`** and
  **`jenosize-ui/rich-text-highlight`** — the highlighter is owned by `highlighter.ts` rather than
  `engine.ts` precisely so a publish-time bake can reach it without dragging the editor into a route
  handler. The engine is **contained to one file** and that containment is now a gate (below);
  `jenosize-ui/button` is proven to ship no ProseMirror.
- **`ColorPicker`, `ColorInput`, `GradientPicker`, `ColorSwatchPicker`, `ColorPalettePicker`,
  `ColorSlider`** (`jenosize-ui/color-picker`, `jenosize-ui/color-input`) — six flat siblings over
  one hand-written maths module (`src/lib/color-value.ts`; no `colord`, no `culori` — the exact
  rounding is the feature). The value is a **discriminated union, not a CSS string**, so a gradient's
  stops survive a reopen; `toCss` / `parseCss` are the opt-in boundary for anyone who wants the
  string. A swatch may be a `var()` **reference**, so a pick reports which token it came from on
  `onValueChange`'s second argument while the value stays canonical hex. `ColorInput` lives in its
  own folder because it is a **Field control first**: the whole eleven-prop frame contract that
  `pnpm field:check` gates, plus a `Form.ColorInput` binding.
- **`QrCode` ＋ `qrToSvgString` / `qrToPngBlob`** (`jenosize-ui/qr-code`) — a QR code we **draw**, as
  an SVG, with an optional centre mark and a PNG/SVG download. `uqr` hands over the module matrix and
  nothing else, quarantined to `encode.ts` the way recharts is to `chart/primitives.ts`. Two layers
  because the two call sites need different ones: the component when there is a centre mark (only a
  node inside our own `<svg>` survives a download), the utils when there is a page of batch codes and
  no DOM to spare.
- **`InlineBanner`** (`jenosize-ui/inline-banner`) — the compact in-flow notice, and the other half
  of the split `Callout`'s own naming note predicted: `Callout` **replaces** a region with no content,
  `InlineBanner` sits **beside** content that is present. It is the thirteenth link site.
- **`DateCalendar` ＋ `DateRangeCalendar`** (`jenosize-ui/date-calendar`) — the bare month grid, split
  out of `date-picker/` into its own component. The grid is the primitive and the picker composes it
  (`DatePicker` IS this grid behind a trigger); the import always ran one way, and a bare grid has no
  label, no `commit`, no footer and no error, so the two contracts shared a folder without sharing
  anything else. The shared engine moves to `src/lib/` (`day-grid.tsx`, `date-types.ts`) so neither
  folder has to name the other. **No import breaks** — the named exports are unchanged and
  `jenosize-ui/date-picker` still re-exports them; what is new is the `date-calendar` subpath.

#### The playground is a PATH router, and every block has a permalink

- The route is **`/components/<slug>`** and a deep link to one story is an ordinary fragment,
  `/components/<slug>#<story-slug>`. `#/components/<slug>` bought refresh-safety with no SPA-fallback
  config — which Vite's dev server and `vite preview` both do anyway — and it cost a URL no human
  could paste: several clients percent-encode the fragment, so `…-editor#story` arrived as
  `…-editor%23story`, one unmatched segment and a Not found.
- Every `ExampleBlock` / `StoryPlayground` / `Category` now carries an anchor **derived from its
  title**, which is what puts a permalink on all ~1,115 blocks without anyone authoring an id — and
  is why they can collide, hence the gate below.

#### Five new gates (all FAST — see `scripts/run-gates.mjs`)

- **`pnpm token:check`** — a house colour used as a **value** must come from `token()`, and every
  `--color-*` we name must exist. `var(--color-nope)` is valid CSS: it throws nothing, warns nothing
  and the element simply keeps its inherited colour, so the one thing `src/lib/token.ts` was built to
  prevent was unenforced and 23 hand-written values had accumulated.
- **`pnpm spread:check`** — no attribute written after `{...rest}` may DISCARD the caller's value.
  Three rules, each with its own canary. It found `Switch` erasing a standalone `aria-labelledby`
  (the exact call its own dev-warn tells you to make), and the accessible-name rule then found two
  more: **`Tooltip`** overwrote a caller's `aria-describedby` on its trigger with its own `useId()`,
  and **`AvatarAddButton`** overwrote a caller's `aria-label` with the `title` default. All three are
  fixed — the tooltip's answer is a **join**, since `aria-describedby` is an id list.
- **`pnpm anchor:check`** — an anchor id is unique per page, including the shared blocks a page
  renders but never typed (`LabelsBlock` ships one to 28 pages).
- **`pnpm engine:check`** — `@tiptap/*` / `prosemirror-*` may be named only in
  `rich-text-editor/engine.ts`, and `lowlight` / `highlight.js` only in `highlighter.ts`. The rule
  had been written as a grep inside a TSDoc block, where nothing ran it.
- **`pnpm teardown:check`** — a test that builds a ProseMirror view tears it down in a **hook**. An
  inline `destroy()` is skipped whenever an assertion above it throws, and the leaked `DOMObserver`
  timer then fires after vitest tears jsdom down, failing the run while every test reports passed and
  blaming whichever file ran next.

#### Also

- **New theme roles:** `fg-on-color` / `border-on-color`, a 16-strong `prose-*` family and a
  5-strong `prose-syntax-*` one, plus the `@utility jz-prose` renderer — 128 → 151 tokens.
- **`Popover` gains `size="panel"`, `anchor` and `padding`** (including `"none"`), which is what the
  colour panel and the editor's five popovers are placed with.
- **The playground's control panel is one cell shape**, with the hint moved from under the control to
  a help tooltip on its label, and `ControlToggle`/`ControlSelect` now genuinely named. That is what
  moved 110 of the 122 pixel baselines.

## v0.2.2 — 2026-08-13

### Bug Fixes

- let collapseBelow and storageKey coexist
- contain only the axis a viewport can actually scroll

## v0.2.1 — 2026-08-11

### Features

- app-level provider for links, copy and locale; split a Card's fill from its lift

### CI

- measure tree-shaking through esbuild's JS API, not a .bin path

### Highlights

- **The library stops owning three things it was never in a position to decide: the router, the
  words, and the calendar's locale.** All three now reach the caller through the **same two layers
  that compose** — an app-wide **`<JenosizeUIProvider>`** (new, on the `jenosize-ui/provider`
  subpath) and a **per-instance prop**, which wins because it is the more specific statement. With
  neither configured, every site renders exactly what it rendered before; that byte-identical-default
  discipline is why a change touching twenty-two components moved no pixel baseline that a real
  visual change did not move.
- **Copy: `labels`.** Twenty-two components authored ~110 strings the caller could never pass in —
  `aria-label="Select row"`, a `sr-only` "Actions", a live region's
  `"Move cancelled. Card returned to Backlog."` All of it is now reachable, through
  **`src/lib/labels.ts`** (`useLabels`, plus `usePublishedLabels` where the parts sit below a
  portal) and a `labels.ts` per component — 25 scopes. A key is a plain **string**, or a
  **`Label<Ctx>` function** when the sentence has a hole in it; never a `{token}` grammar, because
  that cannot express a plural and `Intl.PluralRules` belongs to the app. **A ctx carries
  already-FORMATTED display strings**, never a `Date`, a node or a domain object: formatting is the
  component's decision (it owns locale, zone and era) and the label only reorders words.
  Per-instance CONTENT is not a label and still wins — `placeholder`, `emptyMessage`, `label`,
  `aria-label` stay props, which is what makes the pass non-breaking. Defaults are passed **into**
  `useLabels`, never held in a central registry: one importing all 22 components would drag Table
  and Calendar into a `Badge`-only bundle. This generalises the cascade `src/form/messages.tsx` has
  shipped from the start, from 24 rule names to the whole library. New gate `pnpm i18n:check`, which
  found two announcements a manual sweep of the same files had missed. Full doc:
  **`docs/i18n-policy.md`**.
- **Links: `link`.** Twelve sites across seven components — SidebarNavigation (row · rail row ·
  brand), HeaderNavigation (row · brand lockup), DropdownMenu, Toast, Callout, Table's row actions,
  Breadcrumb — go through **`src/lib/link.tsx`**. This is not a preference: in a client-routed app a
  bare anchor is a FULL DOCUMENT navigation, so a nav row resets the whole shell, and a page cannot
  fix it from outside because the library builds the `<a>`. The provider takes a **component** (the
  library renders it with `createElement`, because `next/link` and React Router's `Link` are
  `forwardRef` objects and a direct call throws). Three invariants survive the swap: `aria-current`
  (colour says "you are here" to nobody), `target`/`rel` (a new tab without `rel` leaks the
  referrer), and **no destination ⇒ no link** — a row with only `onClick`, or a disabled one, stays
  a `<button>`. A destination the router does not own stays a plain `<a>` even when a `link` is
  configured: `target="_blank"`, and anything carrying a scheme or a bare fragment — Next's `<Link>`
  degrades for those but React Router's `<Link to>` resolves them as a PATH, so `mailto:a@b.com`
  would navigate to `/mailto:a@b.com`, silently and only in production. Full doc:
  **`docs/link-policy.md`**.
- **Locale.** `locale` / `timeZone` / `era` / `weekStartsOn` ride the same provider through
  **`src/lib/locale.ts`**, resolved `prop ?? provider ?? default` — never a default PARAMETER, which
  fires on `undefined` and would shadow the provider. `weekStartsOn` still defaults to Monday in
  every locale.
- **Two new reference pages** (`provider`, `helper`) and a `labels` block on every scope's page, so
  the keys a component owns are documented where the component is.

### Fixes

- **`HeaderNavigation`'s `secondary="tabs"` tier is a real link again.** It navigated with
  `globalThis.location.assign()`, the one navigation in the library that rendered no anchor: no
  ⌘-click, no middle-click, no "open in new tab", no status-bar URL, no `aria-current`, and nothing
  the app's router or a per-item `render` could reach. Because the tab list sets `activateOnFocus`,
  **arrow-keying the strip fired a full document navigation on the first keypress**, so the tier could
  not be traversed by keyboard at all — and `onNavigate` was handed `{} as React.MouseEvent`, so the
  documented interception pattern threw `TypeError: event.preventDefault is not a function`.

  **New: `TabItem.render`** — the router escape hatch, same shape and name as `NavLink.render` and
  `BreadcrumbItem.render`. The tier now resolves each row through the shared link layer, and
  `onNavigate` receives the real event from the element the user pressed.

- **`JenosizeUIProvider` no longer erases an outer `link` when nested.** `labels` and `locale` both
  merged with the outer context; `link` replaced it. So nesting a provider to translate one table —
  the documented, tested pattern — reverted every nav row, crumb, toast action, menu row and table row
  action in that subtree to a plain `<a href>`, i.e. a full document navigation. Production-only, and
  invisible to every pixel baseline.

- **A disabled row is inert at every width.** A **collapsed** `SidebarNavigation` rail row with
  `disabled: true` rendered a focusable, clickable, Enter-activatable link, while the same row
  expanded was correctly inert — one nav, two answers, decided by whether the column was collapsed.
  A disabled **`DropdownMenu`** row likewise kept its `href` in the DOM: Base UI blocks the click, so
  right-click → "Open link in new tab" still worked on a forbidden action.

- **New: `DropdownMenuActionItem.render`**, and a collapsed `SidebarNavigation` branch now forwards
  each row's own `render` into its flyout. A row carrying a hand-picked `<Link>` used to fall back to
  the provider's link the moment the rail collapsed, breaking the "per item wins" promise at the one
  site where the row is built by us.

- **The link layer answers "is there a destination?" once.** An empty-string `href` was a `<button>`
  in a Callout, an inert lockup in a header and an `<a href="">` (a link that reloads the page) in a
  sidebar brand and every nav row; it is now uniformly no destination. Two browser-external forms that
  were classified as routes are fixed too — `\\evil.com` (browsers normalise the backslashes to `//`)
  and a leading space — either of which React Router would have resolved as a path.

- **Kanban:** a dragging bordered column painted its 1px inset ring under its own 2px dashed
  placeholder rim — 3px of doubled edge where the placeholder means one.

### BREAKING

- **A `<Card>`'s fill and its lift are two axes, not one `variant`.** `surfaceBox()` in
  `src/lib/surface.ts` is now the one entry point, and the fused vocabulary is gone: `CardVariant` is
  `"outlined" | "subtle"` (the `"elevated"` member is **removed**), the shadow moves to its own
  `shadow?: "none" | "xs" … "2xl"` prop, and the exported `SurfaceVariant` / `SURFACE_VARIANTS` are
  replaced by `CardSurfaceVariant` / `CARD_SURFACE_VARIANTS` / `SurfaceShadow` / `SURFACE_SHADOWS`.

  **The default changed, so this one is not only a compile error.** `variant` now defaults to
  `"outlined"` where it was `"elevated"`, which means **every un-annotated `<Card>` loses
  `bg-primary_alt` + `shadow-sm`** — and in the dark theme that fill was the only thing rendering the
  lift at all, because a black shadow is invisible against a near-black page. Migration:
  `<Card>` → `<Card variant="outlined" shadow="sm">` to keep exactly what you had; `variant="elevated"`
  → `variant="outlined" shadow="sm"`; `SurfaceVariant` → `CardSurfaceVariant`.

- **`<KanbanBoard>`'s two surface props collapse into one boolean.** `surface` and `cardSurface` are
  **removed** in favour of `bordered`, and the public types `KanbanSurface` / `KanbanCardSurface` (both
  reachable through the root barrel's `export *`) are gone with them. The board's own surfaces are now
  FIXED rather than caller-chosen — a column well and a card are structural, not themeable, and two
  props that could disagree with each other was the API inventing a state. Migration:
  `surface="outlined" cardSurface="outlined"` → `bordered`; any other combination → `bordered` or drop
  it, then style the column/card content yourself.

- **A chart `palette` is an ordered list of CSS colours, not a named ramp.** `ChartColor` is now any
  CSS colour string and `ChartPalette` a `readonly ChartColor[]`; the named ramps `"brand"` and
  `"categorical"` are removed, and `palette="categorical"` is a compile error. **`[]` is the default**
  and means the house brand ramp — `utility-brand-700 → -200`, six steps, cycling past six with one
  dev warning per mount. Migration: `palette="brand"` → drop the prop; `palette="categorical"` →
  `palette={[token("utility-brand-600"), token("utility-blue-600"), …]}`, as long a list as the
  series list needs. A `color` on a series or datum takes the same values.

  The ceiling was mechanical, never aesthetic: the colour used to travel as a Tailwind **class**
  (`text-utility-blue-600`) resolved by `fill="currentColor"`, and Tailwind's scanner cannot see a
  computed class — so six hues was the largest set that could be written as literals. It now travels
  as `style={{ color }}`, which a scanner never has to see. What replaced the type guarantee: **`token()`**
  (a generated closed union over every `--color-*` role, so a typo is a compile error) and a dev-mode
  tripwire that warns on a non-colour value **and by name on the six old hues** — `"green"`, `"red"`
  and `"blue"` are valid CSS colours, so they would otherwise silently paint the CSS colour instead
  of the house token.

## v0.2.0 — 2026-08-10

### Features

- derive the new/updated change tags from git status
- a chart core and six chart components
- <Dropzone> + <FileList>, and Form.Dropzone / Form.Uploads
- a drag-and-drop board
- the step rail
- the OTP field
- a tone axis — surface | inverse
- share the glyph and box colour tables, and give ButtonUtility a tone
- rowActions becomes a flat slot array
- one vocabulary — line · dot · dashed — and <Separator>

### Refactors

- adopt the rule, scroll and skeleton layers — and ship <Skeleton>
- move every scroller onto <ScrollView>, and ship <ScrollArea>
- add the shared scroll, drag-ghost, drop-line and tooltip-surface layers

### CI

- restore the .refs reference checkout before the gate suite

### Highlights

- **Fourteen new components** — six charts, `Dropzone`, `FileList`, `KanbanBoard`, `ProgressSteps`,
  `Separator`, `Skeleton`, `ScrollArea` and `VerificationCodeInput`. `README.md` goes 36 → 49.
- **Six charts over one shared core** — `AreaChart`, `BarChart`, `LineChart`, `PieChart`,
  `RadarChart`, `RadialChart`, all on an internals-only `src/components/chart/` core that owns the
  frame, the axes, the legend, the tooltip and the palette, so the six agree by construction rather
  than by review. The palette has **six** steps: past six it cycles and dev-warns, because a seventh
  series is a chart that should have been two, and silently reusing a colour is how two series come
  to look like one. `recharts` joins `dependencies` — the charts' only new runtime dep.
- **`Dropzone` ＋ `FileList`, and `Form.Dropzone` / `Form.Uploads`.** `<Dropzone>` is the drop
  target, `<FileList>` the rendered queue, `useUploads()` drives the transfers. The two form fields
  split on **when** the bytes leave: `Form.Dropzone` holds files and uploads them at submit, while
  `Form.Uploads` uploads at pick and the form waits. That wait is why `rules.ts` gains
  `guard?: () => string | undefined` — "an upload is still running" is true of the world, not of the
  field's contents, so it cannot be a `check` and instead outranks `required`. Progress is
  CLIENT-side and the component says so: `xhr.upload.onprogress` reaches 100% when the last byte
  leaves the browser, which is not acceptance, so the row holds at "uploading" until the response
  lands. `FileTypeGlyph` colours an extension from one table.
- **`KanbanBoard`** — `useKanban()` holds the board state and `<KanbanBoard>` renders it: one state
  owner, the same shape as `useTable()`. `card: (item) => ReactNode` is the DATA → NODE slot, so the
  caller chooses what a card says and never how the board is built. `paging` is per-cell and holds
  no fetched cards (`loadMore` resolves once the caller has appended them to `items`; a rejection
  marks the cell failed so the loader row becomes a retry), and `total()` is what the header count
  reads rather than the loaded length. A gesture that BEGINS on a button, link or input belongs to
  that control — `data-kanban-nodrag` is the opt-out for anything the default selector misses.
- **`ProgressSteps` ＋ `useSteps()` ＋ `StepPanel`** — a read-only rail of steps with four markers
  (`dot`, `number`, `icon`, `bar`), both orientations, and its connector drawn from the rule
  vocabulary. The rail REPORTS progress; it does not navigate — there is no clickable step, and
  `goTo` validates forward unconditionally, because a rail that lets you skip a required step is not
  showing you where you are.
- **`VerificationCodeInput`** — one code, N slots, on Base UI `OTPField`. It wears the **whole**
  Field frame (label, tooltip, hint, required, invalid, error, disabled, fullWidth), because the
  frame chrome is one contract and a caller moving between fields must not discover that a prop
  exists on `<Input>` but not here. Arrow keys stop at the first EMPTY slot — you cannot arrow past
  a gap you have not filled — while Backspace always steps back, filled or not.
  `controlBoxClasses({ size, invalid, disabled, focus })` is extracted from `field/shell.tsx`: a
  slot is a bar control's box without a bar control inside it.
- **`Skeleton`** — the public loading placeholder. `SkeletonBar` is deleted with it, because a
  private bar and a public component drawing the same thing is the fork this exists to prevent.
  Table, the card stack, Tree and the nav all move onto the component and keep sharing one width
  set, so a loading table and a loading nav shimmer at the same rhythm. `AvatarLabelGroup` and
  `AvatarProfilePhoto` gain a real `loading` with a per-size lockup.
- **`ScrollArea`** — the house overlay scrollbar plus edge-fade mask around a caller's own content.
  Internally `<ScrollView>` is now the one scrolling region: nine places each owned an
  `overflow-y-auto` box, a local `useScrollFade` ref and a mask style spliced onto the element, and
  now own none of the three. The panel scaffold loses `bodyRef`/`bodyMask` entirely.
- **A `tone` axis on `Tooltip`** — `surface` sits on the page's own palette, `inverse` is the dark
  chip over light content. Both come from `src/lib/tooltip-surface.ts`, so a chart's hover card
  (which IS a tooltip, and had been drawing its own) cannot drift from `<Tooltip>`. The arrow is why
  this needed a shared table rather than a variant map: it paints a second edge that must agree with
  the surface on both the fill and the hairline.
- **`ButtonUtility` gains `color`**, which tints the GLYPH only and leaves the box alone — a utility
  button is a bare icon in a hover well, so a destructive one has to say so through the icon, and
  filling its box would make it a solid button wearing the wrong size. The tints are `fg-*`, not
  `text-*`: the two families carry the same value in LIGHT and diverge in DARK, so a glyph mis-filed
  under `text-*` passes the light baseline and fails the dark one. `Button`'s private `GLOSS` and
  `BOX_RING` tables move to `src/lib/color.ts` (joined by `SOLID_BOX`, `BOXED_BOX` and
  `SKEUOMORPHIC_LAYERS`) — the 72 classNames were diffed identical, so this is an extraction, not a
  restyle.
- **`SidebarNavigation` gains `brand`** — a pinned identity lockup that `header` could not be, since
  `header` is an opaque caller node and a 64px collapsed rail simply CLIPS it, slicing a wordmark
  mid-word. It also finally draws its own `border-r`: its sibling `HeaderNavigation` always had a
  seam, so on a white page this column and the content read as one undivided sheet.
- **The playground's sidebar now tells you what to manual-test** — a row carries a dev-only `new`
  chip when its component is not in `HEAD` at all and `updated` when its files differ, and every
  tagged row is pinned into a `Changed (N)` group at the top. Nothing is written down: a dev-only
  Vite plugin shells `git status` per request, so **committing** is what erases a tag, and adding a
  registry flag fails the new `pnpm changed:check`. The playground sidebar is itself rebuilt on the
  library's own `SidebarNavigation`.
- **Four shared layers so nothing drifts** — `lib/scroll-area.tsx`, `lib/drag-ghost.ts`,
  `lib/drop-line.ts` and `lib/tooltip-surface.ts`. `useAutoScroll` gains an `axis`
  (`"y" | "x" | "both"`) and `scrollport` gains `nearestScrollableOn(el, axis)`, which is what lets
  a horizontal board auto-scroll while dragging — the old helper only ever answered with the nearest
  vertical scroller.
- **CI exists, and it gates nothing.** `.github/workflows/ci.yml` runs `pnpm gates ci` on push and
  PR and deploys the playground to Pages from `main`. `gates ci` is FULL minus `test:visual`,
  derived by **subtraction** rather than hand-listed (the pixel baselines are macOS-only, so every
  one of those tests fails on a Linux runner). The git hooks remain the blocking layer: `origin` is
  GitLab, so CI only fires through a push mirror, and a mirror runs after the merge.
- **`ProgressSteps` gains two reference variants.** `marker="bar"` draws no marker at all — a 4px
  square-ended rule across the top of each cell (down its left, vertically) with the label beneath
  it, left-aligned; being its own track it ignores `connector`, and the cells take a real gap.
  `labels={false}` is the compact rail: markers only, hugging and centred, with the text column
  dropped from the LAYOUT but never from the accessible name — a screen reader still hears
  "&lt;label&gt;, step N of M", and a visible "Step 2 of 4" caption stays the caller's to write
  (`useSteps()` already returns `currentIndex` and `items`).
- **`Separator`** — the visible rule between two peer contents, on Base UI `Separator`.
  `orientation` · `texture` · `tone` · `length` · `decorative`, plus `render` for the element the
  host's markup demands (`<hr>` in a flow, `<li>` in a list, `<span>` inside a `<p>`).
- **One rule vocabulary — `line` · `dot` · `dashed`.** The paint lives once in `src/lib/rule.ts`
  and travels on three inheriting custom properties, so the same table serves a real element, a
  pseudo-element and an absolutely-positioned connector. Full policy + the register of what is
  deliberately NOT in the system: `docs/rule-policy.md`.
- `SidebarNavigation`, `DropdownMenu`, `Pagination` and `FileList` now draw their rules from that
  one table rather than four hand-spelled hairlines.
- **Every band seam in the library is configurable.** `dividers` arrives on **`DropdownMenu`** (the
  `header`/`footer` seams), **`Table`** (the CHROME bands — toolbar, header, pagination footer and
  the card stack's own; `treatment` still owns the body rows) and **`HeaderNavigation`**. All six
  takers share one recipe, `ruleEdge()`.
- The playground no longer hand-rolls rules in shown source — `ButtonPage` had grown a local
  `const Divider`, teaching readers to rebuild the component the library ships. `pnpm rule:check`
  now scans `playground/` too, so shown code cannot drift back.

### Breaking

- **`ProgressSteps` no longer takes `align`** — and the `StepAlign` type is gone with it. Where the
  label sits is DERIVED: centred under the marker when horizontal, beside it when vertical, left
  under the rule when `marker="bar"`. The deleted `leading` member named a horizontal layout no
  reference ships and the only one whose connector could not be absolutely positioned — with the
  label beside the marker there is no band left at marker height, so the line ran through its own
  label and read as a strikethrough, which is why it needed a second in-flow geometry to exist at
  all.

  ```diff
  - <ProgressSteps steps={steps} align="center" />   + <ProgressSteps steps={steps} />
  - <ProgressSteps steps={steps} align="leading" />  + <ProgressSteps steps={steps} orientation="vertical" />
  ```

  Measured against the reference at the same time, so a `md` rail moves by a few pixels: the status
  glyph is 12px (was 14), the marker's number sizes against the MARKER rather than the label (12px,
  was 14), the centred marker→label gap is 12px (was 8) and a vertical row's pitch is 64px (was 72).

- **The connector runs centre to centre, with no end gap** — in BOTH orientations. It shipped with a
  symmetric 4px gap and a second table clearing the current step's halo; the marker is opaque in
  every status and the step body sits at `z-1` over the line's `z-0`, so both ends (and the halo,
  which is an outer shadow painting in the body's stacking level) simply cover it. What the gap
  bought was two ragged joints per current step.

- **`marker="featured"` now wears the house secondary-control box** — the same
  `bg-primary shadow-skeuomorphic ring-1 ring-inset` that `ButtonUtility.secondary`,
  `Pagination`'s arrow and `Callout`'s raised surface already spell (was a flat `ring-[1.5px]` box).
  It reads as a button, which is the reference's own treatment and the one place this component
  argues with its read-only rule. The SURFACE is now the same in every ordinary status and the RING
  carries the state — brand on `current`, error on `error`, neutral otherwise — because the surface
  is the caller icon's background and a brand fill would force that glyph white.

- **`Table`'s `rowActions` is a flat slot array, not a config object.** It was
  `{ variant, items, max }` — three knobs that could contradict each other, and no way to say "two
  icon buttons and then a menu", which is what every real table wants. It is now
  `(row) => RowActionSlot[]`, each slot carrying its own required `display`
  (`"icon" | "link" | "menu"`), so the row is described rather than configured: mixed rows are
  expressible and the overflow-collapse logic is deleted along with `max`. The per-row function is
  the same DATA → NODE category the API policy already licenses for `cell` and `expansion` — the
  caller chooses what an action IS, never how the table is built.

  ```diff
  - rowActions={{ variant: "icons", items: [edit, remove], max: 2 }}
  + rowActions={(row) => [
  +   { display: "icon", label: "Edit", icon: <PencilIcon />, onClick: () => edit(row) },
  +   { display: "menu", label: "More", items: [...] },
  + ]}
  ```

- **`dividers` is a texture union, not a boolean** — on `Card`, `Dialog`, `AlertDialog`, `Drawer`
  and `Popover`. `boolean | RuleTexture` would have been two spellings of one answer (AGENTS §4),
  so the "off" state gets a real name instead:

  ```diff
  - <Card dividers />                    + <Card dividers="line" />
  - <Dialog dividers={false} />          + <Dialog dividers="none" />
  - <Drawer dividers={cond} />           + <Drawer dividers={cond ? "line" : "none"} />
  ```

  Defaults are unchanged in behaviour: `Card`/`Popover` `"none"`, `Dialog`/`AlertDialog`/`Drawer`
  `"line"`. `dividers="line"` is pixel-identical to the border it replaces — the border box stays
  (transparent) so the panel rhythm keeps its 1px, and a `::after` paints inside it.

- **A nav separator's `variant` is now `texture`**, widened to the shared vocabulary. The
  `NavSeparatorVariant` type is gone; use `RuleTexture`.

  ```diff
  - { separator: true, variant: "dot" }  + { separator: true, texture: "dot" }
  ```

- **`HeaderNavigation`'s `divider?: boolean` is now `dividers?: PanelDividers`** — renamed to the
  plural every other band seam uses, and widened for the same §4 reason as the others.

  ```diff
  - <HeaderNavigation divider={false} />  + <HeaderNavigation dividers="none" />
  ```

## v0.1.0 — 2026-08-07

### Features

- publish to npm as jenosizeui
- lucide-react as a plain dependency — no optional peers, no restrictive terms
- Colors + Typography foundations pages, generated from theme.css
- the Untitled UI type ladder — display steps, 2xs, and a tracking reversal
- repalette onto Tailwind's stock ramps — every pixel moves
- the public catalogue — 1,867 icons on six subpaths
- the date family, on a contained react-day-picker
- a scheduling view, with drag to move and resize
- a size ladder, and a second line for the detail
- searchDebounce — lag the emission, never the typing
- the column fills by default, and a closed set sizes to its widest member
- one state owner — `<Table table={useTable()}>` is the only shape
- content slots, an action row, and a countdown that pauses
- sticky — the offset and the backdrop are CSS vars
- a color axis, a goto field, and arrows it draws itself
- the horizontal sibling of SidebarNavigation
- determinate only — `value` is required
- four drawings, and a Callout that shows one instead of a glyph
- anchored and non-modal — Dialog's prop shape minus the modality
- full-bleed rows, the md/lg ladder, a grip, and an expandAll that only opens
- three translucent surface roles — a ghost's wash, and a neutral selection
- ship — story-first page, spec doc, doctrine, baselines
- reorder — drag, Alt+arrow, and the drop that must be refused
- filter — ancestor chains, highlight, and a restore that is free
- lazy children — one fetch per branch, and a failure you can leave
- selection — single, multiple, and the branch-id cascade
- the APG keyboard model — one tab stop, two-step arrows, typeahead
- `<Tree>` renders — structural nesting, three guides, two sizes
- the node model + `useTree()`'s expansion engine
- commit the Table · Pagination · Callout sources
- ownership policy + Toast positions + the toggle md·lg ladder
- a chip sits in the host's LINE, so the height is the host's
- one overflow union replaces the wrap/truncate booleans
- Drawer, and the Sidebar-in-a-Drawer composition
- recursive nav + provider + brand-accented active row
- flat nav trail
- brand marks — Discover out, unknown gets its own
- FileInput becomes FileTrigger
- field-parity gate — the frame chrome is ONE contract
- FieldShell — affix + addon across all 9 bar controls
- prop type-safety sweep + props:check gate
- form layer v2 — useForm · Form · FormArray · rules · messages
- the boxless affordance for controls flush inside an Input add-on
- node-typed leading/trailing everywhere + host-badge inheritance
- one semantic color axis (6 tones) across Badge · Button · Indicator
- first-class Indicator — shape × color × content
- snippet · slots · seamless gates + gate-suite wiring
- docs-drift, playground-code & compound-API gates
- story-first pages + Badge/Tag wrap·truncate + AvatarGroup reveal
- "Always show" toggle in the kitchen-sink playground
- count in the shared indicator slot + AvatarGroup total/reveal
- story-first playground pilot + imageProps escape hatch
- local git-hook enforcement (pre-commit + pre-push)
- pnpm release ritual (version bump + changelog + tag)
- revive visual-regression baselines (platform-suffixed) + CI
- public-API / contrast / dep-graph gates + a11y token fixes
- curated hero shots — distinct variants, not the playground
- visual gallery + screenshot_component tool
- jenosizeui MCP server over the consumption catalog
- consumption catalog foundation + jenosizeui/tag subpath
- complete per-component pages + new-control pages
- extend RHF + Zod adapter for new controls
- barrel + per-component subpath entries
- component enhancements + new sub-components (1:1 UUI fidelity)
- new form controls (NumberInput, DateInput, FileInput, PaymentInput, Tag, TagInput)
- shared overlay motion primitives
- centralized Field scaffold
- expand semantic-role tokens + ThemeProvider fix
- Phase 4 — display & feedback pages + Badge 1:1 fidelity; all 16 components ready
- Phase 3 — overlay & navigation playground pages
- Phase 2 — form-control playground pages + UUI 1:1 fidelity
- Phase 4 — display & feedback (badge/avatar/toast); 16/16 components
- Phase 3 — overlays & navigation (dialog/dropdown-menu/tooltip/tabs/command)
- Phase 2 — form controls (textarea/select/combobox/checkbox/radio/switch)
- Phase 1 foundation — theme.css, cn(), Button + Input pilots

### Bug Fixes

- make the tag actually installable — publish locally, declare the engines
- restore theme.css to its intended layout, and finish the contrast gate
- a blur owner for every bound control, and a narrower RHF surface
- anchor the popup to the field box, size it to its content
- a ghost's hover wash must be translucent
- isDev probed only `process` — every warning was dead in Vite
- per-app motion tokens, and a scrim that cancelled its own exit
- expose `pageSizeOptions`; document what Toast's `onClose` really does
- the badge dismiss ✕ failed WCAG 1.4.11 in 11 of 14 tone×theme pairs
- zebra parity, an invisible hover, and the card stack's missing states
- declare the React client boundary, and give ThemeScript a server-safe subpath
- a framed popup put a focusable control inside role="menu"
- Escape cleared the selection from anywhere on the page
- clearing the go-to-page box jumped to page 1
- the free `oneOf` rejected correct values from a paged option list
- the documented async pattern destroyed the focused input
- a hint was swallowed into a toggle row's accessible name
- the dark primary CTA hover label was sub-AA, and the gate had no hover pair
- selection="single" was N radio groups of one, not one group
- a clickable row was unreachable by keyboard (WCAG 2.1.1)
- the selection live region could never announce a selection
- a facet column sorted by its facet values, not its own
- a raw Date cell rendered a different day per timezone
- dismissible={false} was defeated by the Android back gesture
- `<Button seamless>` on the default variant was invisible
- dismissible={false} was defeated by swipe and the back gesture
- retyping the year turned Feb 29 into Feb 28
- a focused segment announced neither the hint nor the error
- a disabled first tab opened selected
- rows keyed by array index moved state to the wrong row
- a valid 16-digit Visa was flagged red at digit 13
- a low `total` silently dropped avatars from the group
- a disabled password field could still be revealed
- a disabled field kept its ring but lost the ring COLOUR
- guard steps as SIZES, and guard `step` at all
- put white content on a fill that can hold it
- stop ThemeToggle mismatching on hydration
- validate the stored value in the no-flash script
- a hash route is a route, not a fragment to discard
- refcount subscribers, so one unmount cannot mute the app
- make `ariaLabel` work on the current crumb, where it was inert
- cap slot icons on the slot, not with a blanket rule on the shell
- size a caller's icon by direct child, not by descendant
- a pinned action's icon is the caller's, so stop hiding it
- announce `required`, which it painted but never wired
- stop scaffolding the repealed 1:1 contract into every component
- selection agrees with itself, and a date range includes its end day
- stop eating the trigger's props, and describe it to AT
- confirm bulk actions, stop hiding rows, drop the treegrid claim
- five rules that gave the wrong answer
- scan src/lib, so the shipped stylesheet has the colour axis
- make the harness fail when it cannot read its input
- no focus bounce on outside-press (+ shell affix/addon wiring)
- overlap arrow 1px into popup to kill the hairline seam
- render controlled error message via Field.Error match

### Performance

- the global filter re-swept every column on every call — 10x

### Refactors

- retire the bespoke radius ladder — re-spell, keep every pixel
- adopt Untitled UI v8's role names 1:1 — zero pixels
- drop lucide-react — demos import the house catalogue
- one definition per glyph — the house set is Tier 1
- one StoryPlayground, and every panel is a <Card>
- Sidebar → SidebarNavigation, and the nav model moves to lib/nav
- one panel chrome and one card surface — <Card> ships
- one dev-warning guard and one layout-effect hook, not fifteen
- one shared `Category`, not 28 copies
- delete the verified orphans — 60 tokens, 28 dead allowlist entries, ScrollFade
- shared skeleton + colour/motion/icon polish from the sweep
- story-first sweep + self-contained, readable snippets
- `modern` deleted, outline absorbs it + seamless count chip
- story-first sweep across all 22 pages + readable snippets
- flat-only everywhere — DropdownMenu + Tabs join, Tier-B is now empty
- story-first InputPage — Field-family pattern-setter
- flat-only opinionated API (drop public compound)
- story-first playground page + collisionBoundary passthrough
- every behavioral story is now its own playground
- story-first page revision from the pilot review (A)
- shared internal icon module — end XIcon/Chevron/Check drift
- drop the Command component

### Docs

- delete two finished reports, and stop citing a contract that was repealed
- `min`/`max` bound the year, not the date — say so
- document `density`, the one prop with no table row
- correct claims that would make a consumer ship something broken
- repeal the Untitled UI 1:1 contract
- ordered story-first rollout prompts for the 21 remaining pages
- sync component specs with implementation
- jenosizeui design-system specs + audit remediation baseline

### Build

- make the proofs actually run — there is no CI
- the two gates package.json already calls, and one shared snapshot reader

### CI

- the pixel gate could never bootstrap, so it never compared a pixel
