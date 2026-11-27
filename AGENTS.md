# AGENTS.md — jenosize-ui

House rules for any AI agent (Claude Code, Codex, Cursor, …) working in this repo. This is
the always-loaded **static context**. Heavy, task-specific procedures live in **skills**
(loaded on demand) — see [Static vs dynamic context](#static-vs-dynamic-context).

> Human docs are the source these rules are lifted from: `docs/README.md`,
> `docs/IMPLEMENTATION-PLAN.md`, `docs/theme.md`, `docs/components/_TEMPLATE.md`. If a rule here
> and a human doc ever disagree, the human doc wins — fix this file.

---

## 1. What this repo is — the one golden rule

`jenosize-ui` is a **personal, me-only, opinionated React component library**. Its shape is
**styled-on-headless**: behavior + accessibility come from a headless primitive (almost always
[Base UI](https://base-ui.com) — `@base-ui/react`); **the visuals are 100% ours**.

> **Golden rule:** keep Base UI for behavior/a11y; write our own Tailwind visuals on top.
> It is **original code** — NOT a copy-paste registry, NOT shadcn or Untitled UI used as a base.

Opinionated, not flexible: few fixed variants, strong defaults, no arbitrary color/style props.
Distributed as a **git dependency pinned by tag**, and **MIT-licensed for public npm** (`LICENSE` ＋
`THIRD-PARTY-NOTICES.md`, both packed). The first `npm publish` is gated on written owner sign-off —
see `docs/icon-policy.md` § Licensing. **Never put "Untitled UI" in the package `name`, `keywords`,
`description`, README title, or any tagline** — factual attribution in comments and docs is required
by the MIT sources and stays; brand positioning does not. Enforced by `pnpm license:check`.

## 2. Tech stack & toolchain

- React 19 (`react` / `react-dom` peer `>=19`), `@base-ui/react` 1.6. The range says 19 because 19 is
  the only version that is ever installed or tested — no React-18-only run exists, and a peer range is
  a claim about what was proven, not a guess. Nothing here actually uses a 19-only API (every provider
  is `<Context.Provider>`, there is no `use()`, and the one inline ref callback returns no cleanup), so
  widening it back to `>=18` is a test run away, not a port.
- **Tailwind CSS v4, CSS-first** — tokens in `src/styles/theme.css` via `@theme`. There is **NO
  `tailwind.config.js`** and there must never be one.
- `tsup` → `dist/index.js` + `.d.ts` (ESM; react/react-dom/@base-ui externalized).
- Vite + `@tailwindcss/vite` for the `playground/` dev app. `cn()` = `clsx` + `tailwind-merge`.
- **pnpm**, Node 22, TypeScript 5.6 (strict; `verbatimModuleSyntax`, `noUncheckedIndexedAccess`).

## 3. Commands

| Command                                                              | What                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                                           | Vite playground (http://localhost:5173)                                                                                                                                                                                                                                                                                                                                     |
| `pnpm typecheck`                                                     | `tsc --noEmit`                                                                                                                                                                                                                                                                                                                                                              |
| `pnpm build`                                                         | `tsup` + `build:css` → `dist/`                                                                                                                                                                                                                                                                                                                                              |
| `pnpm lint` / `pnpm format:check`                                    | eslint / prettier gates                                                                                                                                                                                                                                                                                                                                                     |
| `pnpm test:run`                                                      | Vitest (unit + a11y — an axe assertion per component is gated, see §10)                                                                                                                                                                                                                                                                                                     |
| `pnpm test:visual`                                                   | Playwright pixel gate: 63 ready pages × 2 themes `fullPage` ＋ `table` clipped per section (FULL-only — boots Vite, ~4.5m). See §9: a `fullPage` capture has a silent raster ceiling and `table`'s 66 megapixels were over it                                                                                                                                               |
| `pnpm coverage`                                                      | coverage report, deliberately NOT gated (no threshold — see §10)                                                                                                                                                                                                                                                                                                            |
| `pnpm gen:component <name> --primitive <x>`                          | scaffold a component (see the `new-component` skill)                                                                                                                                                                                                                                                                                                                        |
| `pnpm check:component <name>`                                        | the deterministic component gate                                                                                                                                                                                                                                                                                                                                            |
| `pnpm docs:check`                                                    | docs↔source prop-drift gate (bespoke props documented)                                                                                                                                                                                                                                                                                                                      |
| `pnpm play:check`                                                    | playground "always show the code" gate                                                                                                                                                                                                                                                                                                                                      |
| `pnpm snippet:check`                                                 | playground "code is self-contained" gate (no opaque refs shown)                                                                                                                                                                                                                                                                                                             |
| `pnpm changed:check`                                                 | change-tag gate: the sidebar's dev-only `new`/`updated` chips stay DERIVED from `git status` (never written down, so never committable) and stay out of the 126 pixel baselines                                                                                                                                                                                             |
| `pnpm surface:check`                                                 | playground "no hand-rolled card surface" gate (every in-flow panel is `<Card>`)                                                                                                                                                                                                                                                                                             |
| `pnpm anchor:check`                                                  | permalink gate: every anchored block's `#` id (DERIVED from its title) is unique per page — including the shared blocks a page renders but never typed                                                                                                                                                                                                                      |
| `pnpm compound:check`                                                | opinionated-compound-API gate (flat default + dotted displayName)                                                                                                                                                                                                                                                                                                           |
| `pnpm slots:check`                                                   | slot-naming gate (`leading`/`trailing`, never `*Icon`)                                                                                                                                                                                                                                                                                                                      |
| `pnpm seamless:check`                                                | seamless-affordance gate (boxless `seamless` prop; bans the hack)                                                                                                                                                                                                                                                                                                           |
| `pnpm rule:check`                                                    | rule-vocabulary gate (one paint for every divider/separator/connector; bans `border-dotted`)                                                                                                                                                                                                                                                                                |
| `pnpm i18n:check`                                                    | copy gate (no hard-coded user-facing string in a component — it comes from a `labels.ts`)                                                                                                                                                                                                                                                                                   |
| `pnpm field:check`                                                   | Field-family parity gate (every Field control ships the whole frame chrome)                                                                                                                                                                                                                                                                                                 |
| `pnpm props:check`                                                   | prop type-safety gate (no open `string`/`number` prop without a written reason)                                                                                                                                                                                                                                                                                             |
| `pnpm state:check`                                                   | one-state-owner gate (a `Use*Result` prop is required, and excludes its options)                                                                                                                                                                                                                                                                                            |
| `pnpm spread:check`                                                  | post-spread-overwrite gate (no attribute written after `{...rest}` may DISCARD the caller's value)                                                                                                                                                                                                                                                                          |
| `pnpm gen:map-plan`                                                  | regenerate the showcase's warehouse floor plan (`playground/public/map/warehouse-l1.{svg,png}`) — the `raster`/`image` story's fixture                                                                                                                                                                                                                                      |
| `pnpm gen:map-ground`                                                | cut the showcase's basemap geometry from Natural Earth (`playground/public/ground/<frame>/*.json`) — neighbours, coastline, lakes, rivers, borders and ranked place labels, five frames. Public domain; sources cached in `.cache/`                                                                                                                                         |
| `pnpm gen:map-fonts`                                                 | vendor the SDF glyph atlas (`playground/public/fonts/`) so the demo draws map LABELS with no third-party request — MapLibre fetches text atlases, so without this the pixel gate had a network dependency                                                                                                                                                                   |
| `pnpm gen:icons`                                                     | regenerate the Tier-2 icon catalogue (see the `icons` rule below)                                                                                                                                                                                                                                                                                                           |
| `pnpm icons:check`                                                   | icon naming + generation-freshness + no-stray-glyph gate                                                                                                                                                                                                                                                                                                                    |
| `pnpm token:check`                                                   | house-colour-as-a-VALUE gate: a `var(--color-…)` used as a value must come from `token()`, and every `--color-*` we name must exist                                                                                                                                                                                                                                         |
| `pnpm tokens` / `pnpm tokens:check`                                  | regenerate `docs/theme.md` §1–§2 from `theme.css` (never hand-edit it) + its gate                                                                                                                                                                                                                                                                                           |
| `pnpm treeshake:check`                                               | proves one icon imports one icon, ＋ that `jenosize-ui/button` ships neither ProseMirror nor Embla — each with its own positive control (FULL-only — reads `dist/`)                                                                                                                                                                                                         |
| `pnpm engine:check`                                                  | engine-containment gate: `@tiptap/*` / `prosemirror-*` only in `rich-text-editor/engine.ts`; `lowlight` / `highlight.js` only in `rich-text-editor/highlighter.ts`; `embla-carousel*` only in `carousel/engine.ts`; `maplibre-gl*` only in `data-map/engine.ts`                                                                                                             |
| `pnpm teardown:check`                                                | editor-teardown gate: a test that builds a ProseMirror view tears it down in an `afterEach` hook (an inline `destroy()` is skipped when an assertion throws, and a leaked view's error is blamed on the NEXT file)                                                                                                                                                          |
| `pnpm pack:check`                                                    | packaging gate: every `exports` target exists ＋ every dist import is declared (FULL-only)                                                                                                                                                                                                                                                                                  |
| `pnpm dist-types:check`                                              | cross-entry type interop, against the BUILT `dist/*.d.ts` — what `typecheck` structurally cannot see (FULL-only)                                                                                                                                                                                                                                                            |
| `pnpm index:check`                                                   | docs-index gate: every spec is linked from `docs/README.md`; `README.md`'s count is right                                                                                                                                                                                                                                                                                   |
| `pnpm gates fast` / `pnpm gates full`                                | the suites the git hooks run — the single source of truth for "what must pass"                                                                                                                                                                                                                                                                                              |
| `pnpm release <patch\|minor\|major> --push [--npm] [--npm-tag next]` | cut + PUBLISH a version (gates → bump → dist committed on the tag → push → **GitHub Release** → optional `npm publish`). No CI does this. **Every released version has a GitHub Release** (owner rule) — `--push` refuses to start without a working `gh`. `--npm` is refused with `--skip-checks` or without `--push`; `--npm-tag next` publishes without moving `latest`. |
| `pnpm release:notes <tag> [--publish]` / `--all --publish`           | print a tag's release notes, or create/update its GitHub Release (the retry + backfill path). Conventional-changelog format, DERIVED from commits — `scripts/release-notes.mjs` renders CHANGELOG.md and the Release body alike, so a commit subject IS the release note.                                                                                                   |

## 4. LOCKED conventions (verbatim from `docs/IMPLEMENTATION-PLAN.md`)

Every component follows these — do not deviate:

- **Styling:** Tailwind utilities over `@theme` semantic-role tokens only (`bg-brand-solid`,
  `text-primary`, `ring-focus-ring`, …); **no raw ramp stops in components**; no `tailwind.config.js`.
- **Variants:** small `cva`-like map keyed by concrete unions; default in the type.
- **`className`:** layout/spacing only, merged via `cn()`; **never restyles internals.**
- **Validity:** `invalid?: boolean` (+ `error?: string`) wired through Base UI `Field`.
- **Polymorphism:** Base UI `render` prop via `useRender` — **no `as` string prop.**
- **Links: the library never owns the router.** A component that renders an `href` must let the
  caller choose the element, in **two layers that compose**: an app-wide
  **`<JenosizeUIProvider link={Link}>`** (a COMPONENT — the library renders it with
  `createElement`, because `next/link` and React Router's `Link` are `forwardRef` OBJECTS and a
  direct call throws) and a **per-item `render`**
  (`NavLink.render`, `BreadcrumbItem.render`), which wins because it is the more specific
  statement. With neither, every site renders the plain `<a href>` it always did — the provider is
  **optional and changes nothing by default**. This is not a preference: in a client-routed app a
  bare anchor is a FULL DOCUMENT navigation, so a nav row resets the whole shell (measured: a
  34-row rail's scroll position snaps to 0 on every click), and a page cannot fix it from outside
  because the library builds the `<a>`. **Thirteen sites, eight components** — SidebarNavigation (row ·
  rail row · brand), HeaderNavigation (row · **brand lockup**, the site the first rollout missed —
  it stayed a hand-written `<a href>`, so a header's wordmark, the most-clicked control on the page,
  was a full document load in every client-routed app), DropdownMenu, Toast (**both** its `primary`
  Button and its `secondary` text link), Callout, **InlineBanner**, Table's row actions, Breadcrumb — all through
  **`src/lib/link.tsx`** (`useLinkElement` for one link, `useLinkResolver` for links built in a
  `.map()`, `LinkOrButton` for a nav row). Never hand-write `<a href={x}>` in a component again.
  Three invariants a change must keep: **`aria-current` survives the swap** (colour says "you are
  here" to nobody), **`target`/`rel` survive it** (a new tab without `rel` leaks the referrer), and
  **no destination ⇒ no link** — a row with only `onClick`, or a disabled one, stays a `<button>`,
  because an `<a>` has no role without `href` and no disabled state at all. The modifier-key guard
  (`metaKey || ctrlKey || shiftKey || button !== 0`) belongs to the CALLER's element, not to us —
  `next/link` already implements it. And a destination the router **does not own** stays a plain
  `<a>` even when a `link` is configured: `target="_blank"` (a new tab is a fresh document, so
  there is no client transition to make), and anything carrying a scheme or a bare fragment
  (`https://`, `//cdn`, `mailto:`, `tel:`, `#top`) — Next's `<Link>` degrades to an anchor for
  those but **React Router's `<Link to>` resolves them as a PATH**, so `mailto:a@b.com` would
  navigate to `/mailto:a@b.com`, silently and only in production. Full doc:
  **`docs/link-policy.md`**.
- **Copy: the library never owns the words.** Twenty-two components author ~110 strings the caller
  never passes in — `aria-label="Select row"`, a `sr-only` "Actions", the live region's
  `"Move cancelled. Card returned to Backlog."` Every one of them is reachable, in the **same two layers that
  compose** as `link`: an app-wide **`<JenosizeUIProvider labels={{ table: {…} }}>`** and a
  **per-instance `labels` prop**, which wins because it is the more specific statement. With
  neither, every site renders the exact English it always did — **every default is byte-identical to
  the literal it replaced**, which is what left all 116 pixel baselines untouched by a 22-component
  change, and it is why _a diff that changes an English string is a bug in this pass_. This is not a
  new mechanism: **`src/form/messages.tsx` already shipped it** for validation copy ("app-level IS
  i18n, field-level IS the one-off"); this generalises that cascade from 24 rule names to the whole
  library, through **`src/lib/labels.ts`** (`useLabels` for a component, `usePublishedLabels` where
  the parts sit below a portal). A key is a plain **string**, or a **`Label<Ctx>` function** when the
  sentence has a hole in it — never a `{token}` grammar, because that cannot express a plural and
  `Intl.PluralRules` belongs to the app. **A ctx carries already-FORMATTED display strings**, never a
  `Date`, a node or a domain object: formatting is the component's decision (it owns locale, zone and
  era) and the label only reorders words. **Per-instance CONTENT is not a label and still wins** —
  `placeholder`, `emptyMessage`, `label`, `aria-label`, `removeLabel`, `dismissLabel` stay props and
  the table only supplies what they default to, which is what makes the pass non-breaking.
  **Defaults are passed INTO `useLabels`, never held in a central registry** — one importing all 22
  components would drag Table and Calendar into a `Badge`-only bundle. `dev-warn` copy is out of
  scope: it addresses whoever is writing the code. **`locale`/`timeZone`/`era`/`weekStartsOn` ride
  the same provider** (`src/lib/locale.ts`, `prop ?? provider ?? default` — never a default
  PARAMETER, which fires on `undefined` and would shadow the provider); `weekStartsOn` still defaults
  to Monday in every locale. Full doc: **`docs/i18n-policy.md`**. Enforced by `pnpm i18n:check`,
  which found two announcements a manual sweep of the same files had missed.
- **Sizing:** bar controls (Input/Select/Button/…) are `sm` (h-9) · **`md` (h-10, default)** · `lg` (h-11).
  The **toggle family** (Checkbox, RadioGroup, Switch) has its own two-step ladder — **`md`** (16px
  box / 20×36 track, **default**) · **`lg`** (20px box / 24×44 track) — and **no `sm`**. Both values
  came from Untitled UI's ladder (their `sm`/`md`, whose default is the 16px step); only the NAMES shift
  one step so that **the default size is always called `md`** across the whole library. `sm` stays
  unclaimed on toggles — don't mint a smaller step without a reason. Source: `src/components/field/option-row.tsx`.
- **Slots:** a leading/trailing content slot is **always** named **`leading` / `trailing`** (never
  `leadingIcon`/`trailingIcon`/`startIcon`/`endIcon`) and is **node-typed** (`React.ReactNode`) — the
  caller composes the node (`<Avatar>`/`<Badge>`/icon/dot) and owns **its size AND its a11y
  semantics**; the component just places it through the ONE shared wrapper **`src/lib/slot.tsx`**
  (`<Slot>` — `shrink-0`, plus the host's own cap so a bare `<svg>` auto-sizes via **direct-child**
  `[&>svg]:size-*`, never a blanket `[&_svg]` on the shell). This is **one name across the whole
  library** so callers + code-gen never guess. **A slot NEVER `aria-hidden`s the caller's node**
  (that is a one-way door — the caller can't un-hide, and it silently dropped count chips from the
  accessible name): a count `<Badge>` must be announced, while decorative nodes hide themselves
  (`<Indicator>`) or have no name (a bare `<svg>`). Where the composed name reads poorly, the host
  offers an override (`TabItem.ariaLabel`, which wins whenever set). A component's **own** fixed
  glyph (chevron, spinner, ✕, password eye) is NOT a slot — it keeps `aria-hidden` and must not go
  through `<Slot>`. A **text affix** is not a separate slot — pass a **string** to
  `leading`/`trailing` (renders as muted affix text, e.g. Input `leading="https://"`, and it IS
  `aria-hidden` — `tone="text"`); there is no `prefix`/`suffix`. Full doc:
  **`docs/slot-policy.md`**. Enforced by `pnpm slots:check` (bans the `*Icon`/start/end/prefix/suffix
  names; requires the `lib/slot` import; fails an `aria-hidden` wrapper around a caller slot).
  Genuinely out of scope (different concepts, keep their names): a single-icon control's `icon` (e.g.
  `ButtonUtility`) and interactive bordered `leadingAddon`/`trailingAddon`. `supporting` is a
  listbox-only field (Select/Combobox), not a universal slot.
- **Seamless:** a component that gets placed **inside another control's slot**, where something of its own
  would fight the host, exposes a boolean **`seamless`** prop meaning **"take that from the host, not from
  me"** — never a hand-rolled `rounded-none border-0 shadow-none ring-0` className pile, and never spelled
  `borderless`/`bare`/`flush`/`unstyled`/`naked`. **What it drops is per component:**
  **Button/Select/NativeSelect** drop their **box** (radius/shadow/ring/border/bg + the offset focus
  outline) to sit flush in an `<Input>` add-on — inside a slot they auto-derive divider + size-matched
  bleed + `self-stretch` from the host context (`src/lib/seamless.tsx`) and defer focus to the host
  (standalone keeps an inset ring); field-wrapped ones bypass `FieldFrame` (no `label`/`hint` — use
  `aria-label`). **Badge** drops its **color** _and its vertical box_: `color`/`variant` are ignored and the
  fill/hairline derive from the inherited text color, so a count chip in a tab/tag slot tracks the host's
  variant + active state by **plain CSS inheritance — no context** (`<Badge seamless shape="pill"
size="sm">8</Badge>` is the tab chip, `<Badge seamless size="sm">` the tag one). **A chip sits in the host's
  LINE, so the height is the host's to give** — it emits NO `py-*`, floors to a square at its own line box
  (`SEAMLESS_CHIP`: 18px at `sm`, 20px at `md`/`lg`) and takes `tabular-nums`. **The corner is NOT the
  host's** — a seamless chip renders its own `shape`'s radius (`rounded-sm` · `rounded-md` at `lg` ·
  `rounded-full` on `pill`), same as standalone; a hidden tighter radius made one `shape` render two
  different corners. Emit `py-*` there and the CHIP sets the host's height: that is what pushed a
  `<Tag>` with a count to 26px against 24px for its plain siblings (and a SidebarNavigation row to 40 vs 36). The
  HORIZONTAL **scale** stays the caller's (`size`/`shape` at the call site — CSS inheritance can't hand over a
  padding step), but the slot-less **padding** goes one step tighter for `shape="badge"` (`SEAMLESS_CHIP_PX`:
  `px-1`/`px-1.25`/`px-1.5`), because UUI ships **two** count elements and we clone both from one chip: a tag's
  is that tight bespoke span, a tab's is a real `pill-color` Badge at `px-2` — so `shape="pill"` keeps the
  standalone row, which already matches it. (That is also what makes the floor bite: a digit at the roomier
  padding was already wider than the line box, so `min-w` never engaged.) Padding may key on `seamless`
  because it is **derived**; `shape`/`size` may not, because they **name** what they set. Capable today:
  **Button, Select, NativeSelect** (box-strip) ＋
  **Badge** (color-inherit). **Both recipes live in `src/lib/seamless.tsx`** (`SEAMLESS_COLOR`/`SEAMLESS_CHIP` ·
  `SEAMLESS_CONTROL`/`SEAMLESS_BOX`/`addonSlotClasses`) — never inline a third one; the gate requires the
  import. Full doc: **`docs/seamless-policy.md`**. Enforced by `pnpm seamless:check`.
- **Rules: ONE vocabulary — `line` · `dot` · `dashed` — and ONE paint (`src/lib/rule.ts`).** Every
  divider, separator and connector draws from that table; nobody hand-spells `h-px bg-border-secondary`
  again. The public face is **`<Separator>`**; the same three textures are `dividers` on
  Card/Dialog/AlertDialog/Drawer/Popover ＋ **DropdownMenu** (its `header`/`footer` seams) ＋ **Table**
  (its CHROME bands — `treatment` still owns the body rows) ＋ **HeaderNavigation** (its bottom and
  tier seams), `connector` on ProgressSteps, and `texture` on a nav's `{ separator: true }` row.
  **A band seam is `ruleEdge(texture, edge)`** from `src/lib/rule.ts` — six components share that one
  recipe; never retype the transparent-border + `::after` string. Those props are **`RuleTexture | "none"`, never `boolean | RuleTexture`** —
  `true` and `"line"` would be two spellings of one answer, so the off state gets a real name (the
  `OverflowMode` precedent). **Never `border-dotted`/`border-dashed` for a rule:** at hairline weight a
  dotted border is 1px SQUARES with 1px gaps and renders as fuzz at fractional DPR, so the paint is a
  gradient with pinned geometry. A dashed **box** (a bounds affordance) is a different thing and keeps
  its border. **`dot`'s box is 3px — one px MORE than its own 2px dot — and that spare px is
  load-bearing**: it shipped as an exact 2px fit, and an exact fit has nothing to give when the browser
  snaps the paint rect to device pixels, so an edge came off every dot at DPR 1 (a 1×2 bar, never
  round), 1.25 (one edge solid, one faint, flipping with the element's sub-pixel `y` — the reported
  "the bottom is cut") and 1.5, while DPR 2 stayed correct and hid it. Shrinking the DOT instead was
  measured and does not fix it — the clipping is the BOX snapping, not the circle overflowing. A host
  that brings its own geometry needs **≥ 3px on the thin axis to wear `dot`** (ProgressSteps'
  `CONNECTOR_WEIGHT` is per texture for exactly this: 2px for `line`/`dashed`, 3px for `dot`). **The paint travels on three INHERITING custom properties** (`--rule-image`/`--rule-size`/
  `--rule`) plus one reader class (`rule-y`/`rule-x`, `@utility` in `theme.css`), because the same table
  must serve a real element, a `::after` and a positioned connector — and a variant prefix cannot be
  interpolated. Set all three or none; they inherit, so a half-set leaks. **Tone is STRUCTURAL**
  (`default`/`strong`); a rule carrying STATUS (a done-connector, a drop cursor) publishes `--rule` from
  its own table. **A texture is a `background-image`, so a gradient cannot follow a radius or turn a
  corner** — perimeters, grid tessellations, curved guides (Tree's elbow) and `box-shadow` baselines
  (Tabs) are permanently out, and the register says so per site. To texture a rule that is currently a
  border, keep the border box `transparent` (the layout is measured against its 1px) and paint an
  `::after` inside it. Full doc: **`docs/rule-policy.md`**. Enforced by `pnpm rule:check`.
- **Icons: ONE source — `lucide-react` (ISC), reached through ONE tier.** The generated public
  catalogue is the whole surface: `jenosize-ui/icons` (2,007 core) ＋ `/payment` `/app` `/integration`
  `/flag`, 2,643 exports across five families. **The library's own chrome imports from it too**
  (`../icons/core`), so a glyph has ONE drawing and there is no private set to drift against. _(This
  REPLACES the former two-tier arrangement. `src/components/icons/house.tsx` — 35 Lucide aliases ＋ 8
  hand-drawn glyphs — is deleted: the aliases were a second name for a catalogue glyph, and each
  hand-drawn one was substituted from core. Three of those substitutions were accepted as deliberate
  changes, not equivalences: `DotIcon`→`CircleIcon` at `size-1.5 fill-current` (Lucide's own `Dot` is
  r=1 on a 24 grid, so it renders sub-pixel in a badge), and both spinners→`LoaderCircleIcon` ＋
  `animate-spin` at the call site, which loses the two-layer dimmed-track design.)_ **A component must
  not hand-draw a glyph** — `pnpm icons:check` fails an inline `<svg>` in `src/`, and the escape hatch
  is `NOT_A_GLYPH` in that gate, for component GEOMETRY (an arrow wedge, a seal mark) rather than an
  icon. **`lucide-react` is a plain `dependency`, never a peer** — that is what lets the chrome draw
  from it at all; the previous `@untitledui/icons` was an OPTIONAL peer, so a consumer who installed
  only `jenosize-ui` would have got a chevron-less `<Select>`. **Naming:** `-Icon` suffix ALWAYS (a bare
  noun collides — `Input` vs `InputIcon`), which is Lucide's own convention, so core names are theirs
  unchanged; the **family is a name prefix** (`PaymentVisaIcon`, `FlagThRectIcon`) because upstream
  ships `Figma` and `GitHub` in BOTH its social and integration sets; the **source is a subpath,
  never an identifier prefix**, so a second source later is `jenosize-ui/icons/<source>` and nothing
  is renamed. **Props are the narrow `IconProps`** (`className` ＋ `strokeWidth`) — no `size` number,
  no `color` string, no SVG spread, though Lucide ships all three, because §4/§7 forbid them; that
  narrowing is the only thing the catalogue adds, and it is why nothing outside `icons/core/index.ts`
  may `import … from "lucide-react"` directly. **Licence:** Lucide is ISC ＋ Feather MIT — genuinely
  redistributable, unlike `@untitledui/icons`, whose npm metadata says MIT while its shipped LICENSE
  forbids "distributing the icons in modified form" and "derivative icon libraries"; that package and
  `@untitledui/file-icons` (which ships NO licence text at all) are both gone, along with the
  `/icons/file` subpath. payment/app/integration still come from `.refs` (genuinely MIT) and flags
  from `flag-icons` (MIT), and those ARE vendored — with their notices in `THIRD-PARTY-NOTICES.md`.
  Full doc: **`docs/icon-policy.md`**. Enforced by `pnpm icons:check` ＋ `pnpm treeshake:check`.
- **Typing:** **a prop must not be looser than the thing it describes** — `string` is for text a human
  wrote, never for a vocabulary we own. Four cases: a **closed** set is a **named union** (and the
  member owns EVERY behaviour derived from it, in ONE table — never re-derive a second behaviour from
  the string's shape, which is how `separators?: string[]` hid a dead paste path for months); a set
  **defined by a sibling prop** is a **generic** threaded from it (every list control's `value` is
  checked against its `options`/`items` — `NoInfer` on the value props and `readonly` option lists are
  both load-bearing, and a widened annotation degrades to `string`); a **genuinely open** set
  (free text, a grammar, a range) stays `string`/`number` but **must** be listed in `OPEN_BY_DESIGN`
  with a written reason **and** owes a dev-mode warning via `src/lib/dev-warn.ts` wherever a bad value
  is otherwise absorbed silently (a clamp hides the mistake — `Math.max(0, maxDigits)` did; a warning
  reports it); anything the house rules **forbid** stays out of the type (`imageProps` excludes
  `src`/`alt`). `style` is the one deliberate escape hatch, accepted everywhere — but a component that
  applies its own `style` must **merge** (`{...rest} style={{ ...rest.style, ...ours }}`), never let
  either side silently replace the other. Full doc: **`docs/type-safety-policy.md`**. Enforced by
  `pnpm props:check` ＋ the `*.test-d.tsx` files (`pnpm typecheck`).
- **A value written AFTER a spread must merge or fall back — never overwrite.** The `style` rule
  above is one instance of a general one, and stating it only for `style` is what let the same bug
  ship elsewhere: `Switch` wrote `aria-labelledby={hasLabel ? labelId : undefined}` after `{...rest}`,
  so a standalone `<Switch aria-labelledby="…">` — the exact call `warnNeedsName` tells you to make —
  had its value **ERASED** rather than kept, leaving no accessible name at all. Silent, and
  browser-only: jsdom tests passed because none of them passed the prop. **The fix is always the
  same shape** — the ternary's else branch reads the spread instead of `undefined`
  (`aria-labelledby={hasLabel ? labelId : rest["aria-labelledby"]}`), or the write moves ABOVE the
  spread so the caller wins outright. Which one is a real decision: **ours-wins-with-fallback** where
  the component genuinely owns the value when it has one (a rendered `label` beats a caller's id),
  **caller-wins** where the prop is an override. What is never right is a bare `: undefined`, because
  that is not a default — it is a delete. Applies to every attribute a component both accepts and
  emits: `aria-*`, `id`, `role`, `tabIndex`, `className` (which is why `cn()` takes `className`
  LAST). **And for the three ACCESSIBLE-NAME attributes — `aria-label`, `aria-labelledby`,
  `aria-describedby` — an UNCONDITIONAL write after the spread is wrong too**, which is the one place
  this rule is stricter than "only the conditional delete counts". For most attributes a component
  that always owns the value is making a real claim; those three exist ONLY so a caller can say what
  an element is called, so overwriting one is not ownership — it is deleting the single thing the
  attribute is for. Two shipped that way and neither was conditional: `Tooltip` wrote
  `aria-describedby={describedById}` — a `useId()`, so always truthy — onto its trigger, and
  `AvatarAddButton` wrote `aria-label={title}` where `title` has a default, so a caller's own name
  reverted to "Add user" while the visible tooltip stayed theirs. `aria-describedby` is an id
  **LIST**, so its answer is a JOIN rather than a choice. Enforced by `pnpm spread:check` — three
  rules, each with its own canary, and the escape hatch is `/* post-spread-ok: <reason> */` on the
  line or the one above (what a merge computed in a `const` needs, since the scan reads one line).
- **Mutually exclusive ⇒ ONE union, never N booleans.** The closed-set rule above applies to
  **behaviours that override each other**, not just to strings. When two-or-more boolean props answer
  the **same question** and only one can win, they are a union spelled wrong: the boolean form can
  express the contradiction (`<Badge wrap truncate>`), so the component ends up shipping a **dev-warn
  to police a state the type invented** — and a warning is not a guarantee. Collapse them into one
  prop whose members are the answers (`overflow?: "truncate" | "wrap" | "visible"`), put every derived
  class in ONE table (`src/lib/overflow.ts`, beside `color.ts`/`seamless.tsx`), and **delete the
  warning** — there is nothing left to warn about. Two more things the union buys, both of which the
  boolean pair cannot: the **"neither" state gets a name** (`visible`) instead of being an unspellable
  default, and **the default can be a real member** (`Button` defaults to `truncate`; a
  `truncate?: boolean = true` would need `wrap` to silently cancel it). The tell that you have this
  case: a `@default false` on every member, a "mutually exclusive — X wins" sentence in the TSDoc, or
  an `a && b` dev-warn. Booleans stay correct for **independent** switches (`disabled`, `fullWidth`,
  `loading`) — the test is whether setting both is meaningful, not whether both are booleans.
- **A preference the SERVER must render is a COOKIE, and it arrives as a prop.** `localStorage` is
  invisible to `renderToString`, so anything read from it can only be applied AFTER hydration — i.e.
  after the browser has painted whatever the server guessed. Where the difference is a **class on a
  wrapper**, a pre-paint inline script fixes it and that is what `<ThemeScript>` is for. Where it is a
  **different TREE**, nothing can: `SidebarNavigation` collapsed is an icon rail with a tooltip per row
  and a flyout menu, and its slots are FUNCTIONS called with `{ collapsed }`, so no script and no
  stylesheet can turn one into the other. Those states are read from a cookie **by the server**, through
  a **server-safe entry** (no `"use client"`, built by tsup's `SERVER` config so it shares no chunk):
  today `theme-script` ＋ **`sidebar-state`** (`readSidebarState(cookieSource, { key })` →
  `<SidebarProvider state=…>`). Three things that pass make it hard to get wrong: the **key travels
  inside the returned value** (so the name read and the name written cannot drift), the value is
  **branded** (so it cannot be hand-rolled), and the branded marker is a **string key, never a
  `unique symbol`** — tsup inlines a non-exported type per entry, and two `unique symbol` declarations
  are two types, so a symbol brand makes the library's own prescribed call not type-check for
  consumers while every in-repo gate stays green. Full reasoning:
  `src/components/sidebar-navigation/state.ts`. Enforced by `pnpm boundary:check` ＋
  **`pnpm dist-types:check`**.

## 5. Component file pattern

Each component is `src/components/<name>/<Name>.tsx`, exported from `src/index.ts`. Visual
classes live in small `const` maps composed by `cn()`:

```ts
const BASE = "…shared classes…";
const VARIANT: Record<Variant, string> = { … };
const SIZE: Record<Size, string> = { … };
const className_ = cn(BASE, VARIANT[variant], SIZE[size], className); // className = layout only
```

Canonical exemplars — read these instead of guessing:

- **`src/components/button/Button.tsx`** — `useRender` + `mergeProps` polymorphism (no `as`); BASE/VARIANT/SIZE.
- **`src/components/input/Input.tsx`** — the `Field` validity contract.
- **`src/components/badge/Badge.tsx`** — pure styled `<span>` (no primitive).
- **`src/components/avatar/Avatar.tsx` + `shared.ts`** — compound (Base UI Root/parts + internal style-map).

## 6. Field / validity contract

`Field`-based controls (Input, Textarea, Select, Combobox, Checkbox, Radio, NumberInput,
DateInput, PaymentInput, TagInput, **ColorInput** — plus the **RadioGroup / CheckboxGroup** groups) wire
validity through Base UI `Field`: `invalid?: boolean`; a **non-empty** `error?: string` **implies**
`invalid`; the error message renders via `Field.Error` and the hint (`Field.Description`) is hidden
while an error shows. (**Switch** is the one form control with **no** validity — it is a setting
toggle, never "invalid".)

This contract is **centralized — do NOT copy Input's JSX.** Use `useFieldValidity(invalid, error)`
with one of the two internal scaffolds from `src/components/field/` (like `avatar/shared.ts`):

- **`FieldFrame`** — a **single** control. Owns `Field.Root` + label (+ required `*`) + optional help
  tooltip + hint + error; the control tree is its `children`. Pass `labelId` when the trigger/input
  wires `aria-labelledby` itself (Select / Combobox / DateInput). Bar geometry from `control-size.ts`
  (`BAR_SIZE` / `SHELL_SIZE` / `CONTROL_TEXT` / …).
- **`FieldGroupFrame`** — a **group** of controls (RadioGroup, CheckboxGroup). Identical chrome, but
  the label is a plain element named via `aria-labelledby={labelId}` (**never** a `<label>` — a group
  has many controls and a `<label>` would activate one). The caller generates `labelId` and sets the
  same id as `aria-labelledby` on the Base UI group root.

**Width is the COLUMN's, and it fills by default.** `fullWidth` defaults to **`true`** on every Field
control (Button is the exception and keeps `false`). It is only ever **observable** where the parent
would otherwise let the column shrink-to-fit — a flex row, a grid cell — because a `w-auto`
BLOCK-level column already fills its containing block; `false` was never a "hug" switch, and reading
it as one is how `<Select className="min-w-40">` shipped at 103px. **To BOUND a field, put a width in
`className`** (`w-64`, `max-w-56`); `fullWidth={false}` is the opt-out for the toolbar case, several
fields inline in one row. **Never give the column a flat `min-w-*`** — a flex item's `min-width: auto`
ALREADY floors it at min-content, and an explicit `min-width` REPLACES that, so a "floor" like
`min-w-28` lets the column shrink BELOW its own content (measured: Input 205→112, PaymentInput
243→112). CSS cannot express `max(7rem, min-content)` (intrinsic keywords are illegal in math
functions), so a control that hugs too small must raise **min-content** instead: a **CLOSED-SET**
control (Select's labels; DatePicker's value, bounded by its `format`) stacks every value it can
display into one hidden grid cell via **`src/lib/intrinsic-width.tsx`**, so it sizes to the WIDEST
member rather than the current one and stops reflowing on every change. That layer is **hug-mode
only** — in a filled column it would raise min-content for nothing and stop the field shrinking in a
narrow grid cell. `Textarea` is the one hand-written floor (`min-w-48`): its content is wrapped
prose, so there is no set to enumerate and its min-content is genuinely degenerate (77px, narrower
than its own placeholder). Enforced by `field-parity.test.tsx`.

**The frame chrome is ONE contract — no per-component subsets (enforced by `pnpm field:check`).**
A control that renders a frame exposes **every** shared frame prop: `label`, `tooltip`,
`tooltipDescription`, `hint`, `required`, `hideRequiredIndicator`, `invalid`, `error`, `disabled`,
`fullWidth`. Callers move between fields in one form and must not discover that a prop exists on
`<Input>` but not `<Textarea>`. So **adding a prop to `FieldFrame` is a fan-out across the whole
family**, not a one-component feature — the gate lists every control that still owes it. (`invalid` is
declaration-only: the frame consumes the derived `isInvalid`/`showError` from `useFieldValidity`
instead. A genuine, reasoned exception goes in `EXCEPTIONS` in `scripts/check-field-parity.mjs`.)

Toggle-style rows (Checkbox / Radio item / Switch) lay out via **`OptionRow`** (control beside a
label+hint column, whole-row clickable, optional `bordered` card) — NOT a frame. Their `required` is
**aria-only**: no visible `*` (the `*` is a field/group-label convention, matching UUI). Compose a
marker into the `label` node if a lone toggle needs a visible indicator.

**Boolean controls are invalid only while `required && !checked`.** A Checkbox / Radio item / Switch
that is checked has satisfied its requirement, so it can **never** be invalid — the form layer drives
`invalid`/`error` onto the _unchecked_ state only. The checked brand ring deliberately covers the
error ring (so a "checked + invalid" state renders no red — correct, because it must not exist); never
author that contradictory combination in code or demos.

## 7. Token discipline — `theme.css` is the source of truth

`src/styles/theme.css` declares the **primitive ramps** (`gray/brand/success/warning/error`
`25`–`950`) and the **semantic roles**. Components use **semantic roles only**:

The role names are **Untitled UI v8's, 1:1** — `bg-primary`, `text-secondary`, `border-secondary`,
`fg-quaternary`, `focus-ring`, `utility-<hue>-<stop>`, with the `_hover` / `_alt` / `_subtle` suffix
grammar. A class string read off `.refs/untitledui-react` transfers **verbatim** for colour and type.
House extensions keep a hyphen (`bg-ghost-hover`, `bg-selected-hover`) so the grammar itself says
which roles are ours. The full generated table is `docs/theme.md` §2.

- Surfaces `bg-primary`, `bg-primary_alt` (reads as sitting ABOVE a `bg-primary` host — plain white in
  light, one stop up in dark, because a black shadow is invisible there), `bg-sunken` (its mirror —
  reads as sitting BELOW; `bg-secondary`'s gray in light, one stop DOWN in dark to pure black, because `neutral-950` IS the page. **It is
  not an alias of `bg-secondary`:** that role is the hover/highlight wash at ~21 call sites, and a
  hover in dark must go lighter while a well must go darker — one token cannot do both), `bg-secondary`,
  `bg-tertiary`, `bg-quaternary`, `bg-ghost-hover` (a **ghost**'s hover wash — the one deliberately
  TRANSLUCENT surface role, because a ghost rests with no fill so its wash must step relative to an
  unknown host: a card, a hovered row, a stripe, a hovered stripe, a selected row. Every fixed ramp
  stop collides with one of those — `bg-tertiary` was a striped row's hover exactly),
  `bg-brand-solid`(`_hover`) / `bg-brand-primary` (the brand wash),
  solid fills `bg-secondary-solid` / `bg-success-solid` / `bg-warning-solid` / `bg-error-solid` (each `_hover`),
  scrim `bg-overlay`.
- Type `text-primary`, `text-secondary`(`_hover`), `text-tertiary`, `text-quaternary`,
  `text-brand-secondary`(`_hover`), `text-brand-tertiary`, feedback
  `text-success-primary` / `text-warning-primary` / `text-error-primary`.
- Non-text foreground (icons, dots, bars) `text-fg-quaternary`(`_hover`), `text-fg-disabled`,
  `text-fg-white`, `text-fg-brand-secondary`(`_hover`), `text-fg-error-secondary`, `text-fg-success-secondary`.
- Borders `border-secondary` (the default edge) · `border-primary` (the STRONG box edge) ·
  `border-strong` (the EMPHATIC one — neutral-400 / dark neutral-600, a WEIGHT word because the
  tertiary→secondary→primary rank has no name above `primary`; it is what `<Separator tone="strong">`
  and the rule vocabulary's `--rule` draw. It exists because `strong` used to BE `border-primary`, one
  ramp stop off the default — ΔL 5.2 in light, which at 1px the eye cannot resolve, so the tone axis
  promised two weights and shipped one) · `border-tertiary` ·
  `border-secondary_alt` · `border-brand` · `border-error_subtle` / `-success` / `-warning`;
  focus ring `outline-focus-ring` / `ring-focus-ring-error`.
- Washes `bg-success-primary` / `bg-warning-primary` / `bg-error-primary`, and the per-hue badge ramp
  `bg-utility-<hue>-50` … `text-utility-<hue>-700`.

> **`text-*` and `fg-*` are two families, and the property prefix does not tell you which.** `text-*`
> is TYPE (headings, labels, hints); `fg-*` is NON-TEXT FOREGROUND (icons, dots, bars). An icon
> coloured with `text-fg-quaternary` belongs to `fg-*` — `text-` is the property, `fg-quaternary` is
> the role. This is a colour fact, not a preference: the two families carry the same value at the same
> rank in LIGHT and diverge in DARK, so a mis-filed site is invisible in the light baseline and wrong
> in the dark one.

> **The border rank INVERTS relative to text.** `border-primary` is the STRONGEST edge (gray-300) and
> `border-secondary` is the library default (neutral-200) — the ramp number falls as the rank falls,
> opposite to `text-primary` → `text-quaternary`. Read as backwards in a diff; it is not.

> **Two spellings, one value.** `--color-bg-primary` emits the long `bg-bg-primary`; a property-scoped
> mirror layer (`--background-color-*`, `--text-color-*`, `--border-color-*`/`--ring-color-*`/
> `--outline-color-*`) emits the short `bg-primary`. Use the short one where it exists. `fg-*`,
> `utility-*` and the component tokens have **no mirror on purpose** — their long spelling IS the
> idiom. One hazard: `ring-primary` (the EDGE) and `ring-bg-primary` (the SURFACE) are different
> values in the same tailwind-merge group, so `cn("ring-bg-primary", "ring-primary")` collapses to the
> edge. The 3 live `ring-bg-primary` sites are the Avatar/Indicator halo; `className` being
> layout-only is what keeps this theoretical.

**A colour as a VALUE comes from `token()`, never a hand-written `var(--color-…)`.** Almost everything
is coloured by a class over a semantic role, and that is still the answer wherever a class reaches. A
few places take a colour as a _value_ — a chart `palette`, an SVG `fill`/`stroke`, a ProseMirror option,
a `<ColorPicker>` swatch, a caller's own `style` — and there `token("brand-600")` returns the identical
string from a **generated closed union** (`src/lib/token.ts`, emitted by `pnpm tokens`). The difference is
the whole point: **`var(--color-nope)` is valid CSS.** It throws nothing, warns nothing, fails no gate —
the declaration is invalid at computed-value time and the element keeps its INHERITED colour, so the
mistake ships silently. Hand-written, nothing checks the name; through `token()`, a typo is a compile
error. A **class** is the exception and is not asked to change: Tailwind v4 finds candidates by scanning
source text, so an interpolated class name is invisible to it and the literal
(`[--rule-image:…var(--color-border-secondary)…]`) is the only thing that works. Enforced by
`pnpm token:check`, whose second rule checks that every `--color-*` we name is actually declared —
including inside those classes, where `token()` cannot reach and nothing else would catch a typo. Escape
hatch, same shape as the others: `/* token-ok: <reason> */` (the three live waivers are all on
`HelperPage`, which RENDERS an undeclared token on purpose so a reader can watch it not paint).

**Forbidden in `src/components/**`:** raw ramp stops (`bg-gray-600`, `text-brand-500`, …), hex/oklch
literals, and a `tailwind.config.js`. If a needed color has no semantic role, **add the role to
`theme.css`** (with a `.dark` pairing if it isn't a constant scrim) — never reach past the token layer.

## 8. Visual contract — our own look, references on request

**There is no standing 1:1 contract with any other library.** The house look is defined by what
already ships here: `src/components/**` + `src/styles/theme.css`. _(This REVERSES the former "every
component must visually clone Untitled UI 1:1" rule. Untitled UI is now one reference among others,
consulted only when a task explicitly points at it — the older parts of `docs/` and the audit notes
still read as if the 1:1 contract were live; it is not.)_

- **The house style is the shipped library.** Before inventing geometry for a new component, read
  the closest shipped sibling and match ITS bar height / padding / radius / shadow / type scale /
  state treatment (`src/components/field/control-size.ts` is the bar-control source of truth).
  Consistency **inside** the library outranks resemblance to anything outside it.
- **Both themes and every state are still owed** — hover / focus-visible / active / disabled /
  open / selected, in light AND `.dark`. That was never a fidelity rule; it is a completeness rule
  and it stands.
- **Tokens, always.** Whatever the source of a value, it lands as a semantic `@theme` role (§7) —
  never a raw ramp stop, never a hex. This is the one part of the old contract that was doing the
  real work.
- **A reference applies only when it is named.** When a task DOES point at one (a screenshot, a
  Figma frame, a URL, "match Untitled UI's tabs"), the porting discipline applies **for that task
  only**: read it for **values**, re-express them as our tokens on our Base UI structure, and never
  paste another library's component code or class strings. Then it is back to house style. Do not
  open a reference unprompted, and do not "fix" a shipped component toward one.
- **The Untitled UI checkout stays available for that.** `pnpm ref:uui` syncs a gitignored read-only
  clone into `.refs/untitledui-react/`: simple components under `components/base/<folder>/`, composed
  ones under `components/application/<folder>/`, classic pre-v8 ramps in `.storybook/colors.css`,
  tokens in `styles/theme.css`. The whole checkout is MIT (its README scopes the licence to the
  entire open-source repo, `application/` included), so anything inside `.refs/` is fair to read.
  PRO is a separate paid tier that was never synced — don't pull PRO components or page examples in
  from the web, and for a PRO-only component its public demo page is a **look** reference only,
  never its code.
- The porting workflow + a raw-class→semantic-token cheat-sheet live in the **`new-component`
  skill** (`.claude/skills/new-component/`), loaded on demand.

## 9. Playground conventions

`playground/` is a hash-router app driven by `playground/components-registry.ts`
(`RegistryEntry{slug,title,page,status:'ready'|'todo'}`). **`playground/pages/AvatarPage.tsx` is
the exemplar `ready` page** (live playgrounds with code-gen + `ExampleBlock`s + `PageHeader`).

**Every `ready` page is STORY-FIRST — it sells the component, then documents it.** The locked
structure (exemplar: `AvatarPage.tsx`):

1. **Kitchen-sink playground** — one all-in-one live Playground (a control for every prop + code-gen).
2. **Stories** — the headline. Lead with **real-context compositions** (the component doing its actual
   job in a believable UI fragment, ideally with a focused mini-playground), then **behavioral stories**
   from the generic rubric — the behaviours a variant grid never shows: empty/fallback, media resilience
   (broken image, non-square/oversized source), loading, overflow/quantity, error-in-context.
3. **The family** — a focused playground per sibling component, if any.
4. **Reference** (appendix) — the exhaustive matrix: **every variant · size · applicable state · slot ·
   public prop**, all in **light AND dark**. Coverage lives here so the stories stay focused — it is
   NOT dropped.

Lead with what the component is FOR and how it behaves under real conditions; keep exhaustive coverage
as the appendix. To finish a component: build that story-first page, then flip its registry entry
`todo`→`ready`. (Full structure + generic behavioral rubric: `.claude/skills/new-component/references/eval-rubric.md`.)

**Always show the code (enforced).** Every interactive playground — the kitchen-sink AND each
behavioral/story mini-playground — must render the **source that reproduces its preview**: a
`<CodeBlock code={build…Code(state)} />` (code-gen reflecting the live controls; put it in
`StoryPlayground`'s `footer` prop) or an enclosing `<ExampleBlock>` (its built-in Preview/Code
toggle). A preview with controls but no code is half a doc. `pnpm play:check` gates this
(`scripts/check-playground-code.mjs`): controls present ⇒ code present.

**Show self-contained code (enforced).** "Shows code" is not enough — the shown source must be
**copy-pasteable and faithful to the preview**. Two rules: (a) a snippet must reference **only symbols
the reader can see** — library components/icons a reader can import, or things defined **inline in the
same snippet** — **never** a page-local data const (`items={MANY_TABS}`) or a phantom/local component
(`content: <Preview/>`); inline the real data or define an in-snippet helper. (b) code generated from
live controls (`build…Code`) must **serialize from the SAME config the preview renders from**, so the
two can't drift (a status dot, exact label, placeholder present in the preview must appear in the code).
`pnpm snippet:check` gates rule (a) deterministically (`scripts/check-playground-snippets.mjs`); rule
(b) — render↔code parity — is a review concern a static gate can't prove, so keep the single-source
discipline. Idiomatic doc abstractions (a generic `onClick={() => {}}`, a lowercase stand-in var,
elided surrounding layout) are fine — they don't misrepresent the component's own props.

**Never hand-roll the card surface (enforced).** Every in-flow bordered/rounded panel a demo page
draws — a story's stage, a well behind a control, a repeated list row, a code/output dump, a link tile
— is a **`<Card>`**, never a hand-spelled `rounded-lg border border-secondary bg-primary p-4`. The recipe lives
in **`src/lib/surface.ts`** and `<Card variant="outlined|subtle" shadow="none|xs…2xl" padding="none|sm|md|lg">` is
its public face; a hand-rolled box teaches the wrong thing twice, because it renders an edge the
library doesn't use (`border` grows the box 2px where `ring-1 ring-inset` doesn't — the defect that
deleted Badge's `modern`) and a corner it doesn't use (`rounded-lg` vs `rounded-xl`), **and** it ships
that string as source a reader will copy. For a **non-`<div>`** element — a `<pre>`, `<dl>`, `<li>`, or
a router `<Link>` — **wrap it rather than replace it**: `padding="none"` hands the gutter to the child,
so the Card owns the edge + fill while the child keeps its semantics (`<Card>` is a `<div>`, and a
`<div>` is not a legal child of `<ul>`). Not a card, and so not covered: a control's own box
(`<button>`/`<a>`/`<label>`), a boxed inline run (a chip, a key cap, an icon tile — Badge/Indicator/Tag
territory), a `border-dashed` bounds affordance, and a semantic-colour edge (that is `<Callout>`).
`pnpm surface:check` gates this (`scripts/check-playground-surfaces.mjs`), reading composed classNames
(`cn()`, template, `"a " + (c ? "b" : "c")`) and code-gen strings as well as live JSX. Genuinely
irreducible? Annotate it **`/* surface-ok: <reason> */`**, same shape as `/* raw-ramp-ok: … */`.

**Readable, not a wall (convention).** A shown snippet that presents **multiple sibling examples** must
not read as one undifferentiated cluster: separate each distinct example with a **blank line** and a
short comment naming it (`{/* solid — emphasis */}` for JSX, `// …` for imperative), mirroring the
block's description. Exemplar: `BadgePage.tsx` `GLANCE_CODE`. **Exception:** a uniform one-prop grid
(a sizes row `sm/md/lg`, a tones row) needs only blank-line separation — don't comment every
identical-shape item. Note that a `<CodeBlock>`/`<ExampleBlock>` whose children are wrapped in one
`<div>` still auto-serializes to a single wall, so such blocks need an explicit `code={…}` to be
readable. This is a review concern (not gated) — the serializer (`playground/ui/childrenToCode.ts`)
only blank-line-separates top-level siblings.

**Dev server + screenshots (avoid the theme/port traps):** the dev server is pinned to
**`:5173`** (`strictPort` — a second `pnpm dev` errors instead of hopping to 5174/5176; reuse the
running one). **The playground is a PATH router** (`playground/router.tsx`) — the route is
**`/components/<slug>`** and a deep link to one story is an ordinary fragment,
`/components/<slug>#<story-slug>` (`playground/ui/anchor.tsx`; the slug is derived from the title).
_(This REPLACES the hash router. `#/components/<slug>` bought refresh-safety with no SPA-fallback
config, which Vite's dev server and `vite preview` both do anyway — and it cost a URL no human could
paste: several clients percent-encode the fragment, so `…-editor#story` arrives as
`…-editor%23story`, one unmatched path segment and a Not found. `repairEncodedFragment()` puts it
back, so a mangled link still lands — but the path is what stops it being mangled.)_

> **A LINK FOR THE READER IS `http://localhost:5173/components/<slug>`, PLUS THE STORY'S FRAGMENT
> WHENEVER THERE IS ONE TO NAME.** Never the bare `/components/<slug>`, never a naked
> `http://localhost:5173`, and **never a query string**: `?theme=` and `?changed=` are the SCREENSHOT
> harness's, they override what the person already chose in the app, and a terminal, a chat client
> and Slack all stop linkifying at the `?` — so the reader gets half a URL and a theme they did not
> ask for. Pin the theme in the agent's own `navigate` call and leave it out of the sentence. A link
> that has to be hand-edited before it works is a link nobody clicks.
>
> **Link the DEEPEST thing you changed.** _(This clause exists because the sentence above used to end
> "AND NOTHING ELSE", which contradicted the deep-link form two paragraphs up and read as "never
> append a fragment" — so a report on one new story handed over the bare page link.)_ These pages run
> to tens of thousands of pixels, so a page link where a story link exists asks the reader to go
> hunting for the very thing being reported: the divider-strip story sits at **y = 15,958px**, about
> sixteen screens down. One story built or changed ⇒
> `http://localhost:5173/components/<slug>#<story-slug>`, where the slug is `slugify(title)` from
> `playground/ui/anchor.tsx`. A page rebuilt ⇒ the page. **Nothing gates this and nothing can** —
> `pnpm anchor:check` proves an anchor id is unique and resolvable, i.e. it guards the link's TARGET;
> no gate can read the prose an agent writes, so this rule is the only thing standing behind it.

Theme itself is a **global** `.dark` class + `localStorage["jz-theme"]`, so for ANY visual screenshot
(MCP/manual) **pin the theme via the `?theme=light|dark` URL override** and full-reload — e.g.
`http://localhost:5173/components/switch?theme=dark` — and **capture both**; never trust the
tab's current toggle state. The `test:visual` harness already pins theme in an isolated headless
context, so a human toggling elsewhere can't corrupt its baselines.

**Change tags — the sidebar tells you what to manual-test (dev only).** A sidebar row carries a
**`new`** chip when its component is not in `HEAD` at all, **`updated`** when its files differ from
`HEAD`, and every tagged row is also pinned into a **`Changed (N)`** group at the top of the nav, so
the test list is one glance. The scope is `src/components/<slug>/**` ＋
`playground/pages/<Slug>Page.tsx`. **Nothing is written down** — a dev-only Vite plugin
(`playground/dev/changed-components.ts`, `apply: "serve"`) shells `git status` per request and the
client hook (`playground/dev/useChangedComponents.ts`) polls it, so **committing is what erases a
tag**; there is no flag in the registry to remember to delete, and adding one fails
`pnpm changed:check`. Two consequences: the tags are **`HEAD`-relative, not branch-relative** (commit
mid-feature and they go quiet — that is the contract, not a bug), and **any screenshot must pin
`?changed=off`** the same way it pins `?theme=` (`playground/index.html` reads both). `test:visual`
already sets `localStorage["jz-changed"] = "off"` before first paint, because the sidebar sits inside
every `fullPage` baseline (and inside `table head`) and a dirty tree would otherwise fail all of them.

**Every ready page is pixel-gated (`pnpm test:visual`, in the FULL suite).** 63 of the 64 ready pages ×
2 themes = 126 `fullPage` baselines — `table` is the ONE exception and is clipped instead, see below —
plus the map's 12 element-clipped story shots, the table's 20 section shots, and the calendar-drag,
dropzone-drop, QR decode/download, scroll-overscroll, RTE-popover-overflow, RTE-read-only-task,
RTE-prose-parity, RTE-fullscreen and carousel-gesture specs — **232 tests across 14 spec files, 158
baselines**, run by `pre-push` and by `pnpm release`. Derive these numbers rather than trusting them
(`ls tests/visual/__screenshots__ | wc -l`, `pnpm exec playwright test --list | tail -1`); they go
stale on every page that ships — they were written as 58/116/151, then 61/122/170, then 62/124/180,
then 63/126/185, then 63/126/200, then 64/144/218, then 63/126/228, and were three pages behind within
days each time.

**A `fullPage` capture has a SILENT raster ceiling, and `table` was over it.** A `fullPage` capture is
not "a picture of the page": Chromium's `captureBeyondViewport` does not scroll, so it must composite
the WHOLE document as one surface at one instant. `table` is 1280 × 51,870px — **66.4 million pixels,
~265 MB of raster, 57 viewports tall and 13× the median baseline** — and a renderer's raster budget is
shared across every page open in the process. Over budget, Chromium does not throw: it leaves those
tiles unrastered and the readback returns flat background. Measured, with two workers: both PNGs
1280 × 51,870 (so LAYOUT ran), zero ink in the actual from y≈4,000 down where the baseline has
thousands of marks, and a diff ratio of 0.02 — because the page is mostly background, losing 47,000px
of it reads as a 2% diff against a 1% budget tuned for antialiasing noise. Both safety nets pass it:
Playwright screenshots twice and waits for the two to MATCH, and two equally blank captures match.
`--workers=1` was tried and was NOT the fix: it passed once (200/200, 7.8m against 4.0m) and failed the
very next run, in the release gates. Serialising removes contention between two captures; it does
nothing about a single 265 MB allocation that is already at the ceiling.

**The fix, shipped: stop asking for 66 megapixels in one allocation.**
**`tests/visual/table-stories.spec.ts`** covers that page instead — one **element-clipped** shot per
top-level `<section id>` (nine of them; the biggest, `toolbar`, is 952 × 9,876 = **9.4 MP, seven times
under what broke**) plus one **viewport** shot of the head, which is where the shell chrome (sidebar,
topbar, page header, section nav) is still gated now that `pages.spec.ts` skips the slug via its
`CLIPPED_ELSEWHERE` set. Same coverage, never in one allocation, and a failure names the section it is
in instead of being an unpainted region somewhere in 51,870px. Two things that file keeps and a copy
of it must too: it **scrolls the section's top to y=140 by hand** before capturing (the `Topbar` is
`sticky top-0 h-14` and `SectionNav` is `sticky top-14`, and a sticky bar paints at the SCROLLPORT's
top — a section's box starting at y=0 gets its first 140px covered INSIDE the clip; the section's own
`scroll-mt-28` is 112px, 28px short), and it **asserts a `CLIP_CEILING`** so a section that grows into
a second table page fails by name rather than quietly spending the raster this file reclaimed. The
suite went 8m → 4.5m WITH the map's own eight shots added, and stopped being load-flaky. `--workers=2` stays in the script because it is
faster, not because it is the ceiling.
`CLIPPED_ELSEWHERE` is a last resort, not a knob: a page that lands there loses its whole-page
baseline (block order, page height, the sidebar beside it) and owes a replacement spec in the same
commit. Nothing else is near — the next tallest ready page is under a fifth of `table`.

**The map is the one page whose `fullPage` baseline is mostly POSTERS, and that is deliberate.**
Chromium's `fullPage: true` uses `captureBeyondViewport` and does **not scroll**, so the
`IntersectionObserver` that mounts each map below the fold never fires during that capture — the
baseline therefore holds deterministic SVG projected from the same fixture, plus one real canvas at
the top. That is _more_ stable than a dozen WebGL canvases, and it is why real map rendering lives in
`tests/visual/map-stories.spec.ts` as element-clipped VIEWPORT shots, which do scroll. That spec also
carries the only enforceable statement of the WebGL context budget (**≤ 4 live contexts**), because a
browser silently discards the oldest past ~16 and an unenforced budget is a comment.
Flipping a page to `ready` enrolls it automatically, and its first run FAILS (a missing baseline is
never quietly created): generate that one page's pair with
`pnpm exec playwright test -g "<slug> —" --update-snapshots=all` (`=all`, because a bare
`--update-snapshots` only writes on FAILURE and therefore no-ops under the 1% tolerance; the trailing
em-dash scopes to the two `pages.spec.ts` tests). **Never** bare `test:visual:update` —
it rewrites all 158. **And never `--update-snapshots=all` beyond the one page you meant**: that flag
rewrites a baseline whether or not it differs, so a map-only change came back as 122 changed PNGs with
the three that actually moved invisible among them. A bare `--update-snapshots` writes only on
FAILURE, which is what you want once a diff is real. Only the macOS `*-darwin.png` set exists; there is no Linux set and no container
to make one.

## 10. Guardrails

The "no raw ramp" and "no `as` prop" rules are enforced at three layers sharing one vocabulary:

- **Edit-time** (advisory): a Claude Code hook (`.claude/hooks/guard-visual-contract.mjs`) warns on
  raw ramps and blocks an `as=` prop inside `src/components`.
- **Commit-time** (blocking): the eslint rule in `eslint.config.mjs` (`no-restricted-syntax`), run by
  `pnpm lint` in the FAST suite.
- **Scaffold gate** (blocking): `pnpm check:component`, also in FAST.

> **The blocking layer is the GIT HOOKS. CI exists, and it does not gate anything.**
> `.githooks/pre-commit` runs `run-gates.mjs fast`, `.githooks/pre-push` runs `full`, and
> `pnpm release` runs `full` again. Those three are what stop bad code, because they run BEFORE the
> work leaves the machine.
>
> `.github/workflows/ci.yml` runs `pnpm gates ci` after the fact. `origin` is GitLab
> (`gitlab.jenosize.io`), so it only fires at all through a GitHub push **mirror** — no mirror, no
> CI — and a mirror mirrors what is already pushed, so by the time it runs the merge has happened.
> Treat it as a second opinion, never as the gate. (This REPLACES the older "there is no CI" rule.
> The three workflows deleted before it were a different thing: they hand-copied a subset of the
> gate list, and 8 contract gates therefore ran nowhere while `test:visual` left 80 committed
> baselines uncompared for months. `ci.yml` names no gates — it calls the one list.)
>
> **`pnpm gates ci` is FULL minus `test:visual`, derived by SUBTRACTION** in `scripts/run-gates.mjs`,
> never hand-listed. The pixel gate compares against `*-darwin.png` baselines and there is no
> `*-linux.png` set and no container to make one, so on `ubuntu-latest` every one of its tests fails
> as a missing baseline. It stays a LOCAL pre-push proof; CI is not a superset of the hooks.
>
> Two consequences to keep in mind: `--no-verify` is the whole bypass surface, so use it knowing
> that, and **a proof that is not in `scripts/run-gates.mjs` does not happen** — adding a check means
> adding it to that list, which is now also what makes it reach CI.

Escape hatch for a genuinely irreducible raw ramp: annotate the line `/* raw-ramp-ok: <reason> */`.
Prefer adding a semantic token instead (that's what `bg-overlay` / `bg-*-solid` are).

**Prop typing** (§4 `Typing`) is guarded the same way, and the escape hatch is the same shape — an
annotated decision rather than a silent one:

- **Type-level** (blocking): the `*.test-d.tsx` files beside each list control run under
  `pnpm typecheck`; every `@ts-expect-error` in them MUST error, so a guarantee that regresses fails.
- **Gate** (blocking): `pnpm props:check` — a public prop typed bare `string`/`string[]`/`number` must
  appear in `OPEN_BY_DESIGN` (`scripts/check-prop-types.mjs`) with a reason, and a control exposing
  `options`/`items` must not leave its `value` bare.
- **Runtime** (dev only): `src/lib/dev-warn.ts` for the values a type cannot reject.

**a11y is a gate, not a habit.** `pnpm check:component` requires every component to CALL
`toHaveNoViolations` in some `*.test.tsx` in its folder (both the `vitest-axe` import and the call —
matched by regex, because `includes()` accepts `toHaveNoViolationsXX`). 64 of 64 registry entries
pass; `icons` is waived with the rest of its entry. Derive that count (`pnpm check:components` prints
it) rather than trusting it — it read 55 for six components after it stopped being true. Adding the component and its axe test is one step, not two.

**Coverage is measured and deliberately NOT gated.** `pnpm coverage` prints the map (currently ~91%
statements / ~94% lines); `vitest.config.ts` sets **no `thresholds`** and coverage is in no suite. A
floor would block changes that are fine — deleting a well-tested component or adding a large generated
module drops the global number, v8 instrumentation perturbs the `requestAnimationFrame` and
`document.fonts.ready` paths, and jsdom caps the honest ceiling well below 100. The reasoning is
written out in `vitest.config.ts`; the gated proxies are the axe rule above, the `*.test-d.tsx` files,
and `pnpm test:visual`.

## 11. List API policy — data-first, flat-only

Full doc: **`docs/api-policy.md`** (source of truth; this section is the summary).

**Decision rule:** a list-driven component is **data-first, flat-only** (its whole public API is a
canonical `options` prop + bounded props, with **no exported compound parts**) **iff** every item =
`value + label + fixed display metadata` **and** items are homogeneous. Else **compound-first** (a bare
parts-namespace, no `options`).

- **Tier A · data-first, flat-only** (`options` prop, **zero public parts**): **Select, Combobox,
  RadioGroup, CheckboxGroup, TagGroup**. `<Select options=…/>` renders the whole control from data; there
  is no `Object.assign` parts-namespace, no trailing `children`, and no "omit `options` = alias of `.Root`"
  mode (all removed). Capabilities the old parts held are bounded props: `actions={[{label,onClick,icon?}]}`
  (pinned footer action rows) ＋ `meta` (muted footer status line), `emptyMessage` / `loading` /
  `loadingMessage`, `filter={null}`+`onInputChange` (async search), the root `selectionIndicatorAlign`
  enum, `selectAllLabel`/`allValues` (CheckboxGroup), and the fixed option metadata.
- **DropdownMenu + Tabs · data-first, flat-only too** — but their data channel is **`items`**:
  DropdownMenu takes a recursive union of _actions_ (action / separator / group / submenu / checkbox /
  radio) plus a `trigger` element and `header` / `footer` node slots; Tabs takes `TabItem[]`
  (`value` + `label` + `leading`/`trailing` + `content`, a node or a lazily-evaluated thunk) and renders
  strip ＋ panels itself. NOT value-`options`: their rows are actions / panels, not a value selection, so
  they are the two flat controls whose prop is `items`.
- **Table · data-first, flat-only, on a THIRD channel — `columns` ＋ `rows`.** A table's rows are the
  caller's own domain objects (they are not `Option`s and have no `value`/`label`), so the enumerable
  thing is the **column set**: `{ key, header, cell?, sortable?, align?, pin?, overflow?, filter? }`.
  A column's **`cell: (row) => ReactNode` is a function of DATA → NODE**, exactly the category
  `TabItem.content`'s lazy thunk already occupies — it is **not** structural freedom: the caller
  chooses what a cell _says_, never how the table is _built_ (no row, cell, header or body part is
  public, and there is no `children`). The same rule licenses the other two per-row functions,
  `expansion: (row) => {children} | {detail} | null` and `rowActions: (row) => RowActionSlot[]`;
  every other capability is a bounded prop (`toolbar`, `bulkActions`, `pagination`, `loading`,
  `empty`, `treatment`, `selection`, `responsive`). **`Pagination` and `Callout` are flat too** —
  plain prop-driven components with no parts. Banded headers nest ONE level
  (`{ header, columns }`) and group-by is deliberately not offered. **All three data channels reach
  it through `useTable()`, never through `<Table>`** — see _one state owner_ below.
- **One state owner — a hook instance is EXCLUSIVE, not additive.** Flat-only applied to state
  instead of structure: a component that takes a hook instance (`useTable()`, `useForm()`) takes
  **only** that, and the prop is **required**. `src/form/index.ts` has said it from the start
  ("ONE shape: `const [form, Form] = useForm({…})` … there is no `<Form defaultValues onSubmit>`
  mode"), and `<Table>` holds the same line: it takes **no** `rows`/`columns`/`getRowId`/`manual` of
  its own, because a second channel means props that are silently dead and duplicates that can
  disagree. A dev-warn is the wrong fix — it polices a state the type invented (§4). Instead the
  instance echoes back whatever the view needs (`UseTableResult` carries
  `columns`/`expansion`/`disabledRows`/`getRowId`/`isTree`) and there is nothing to reconcile.
  **Applies inside a prop too:** a switch and its settings travel as ONE object, so
  `useTable({ paginate: false })` cannot carry a `pageSize` nobody reads
  (`paginate?: false | AtLeastOne<TablePaginateOptions>` — `src/lib/at-least-one.ts` is what makes
  `{}` a type error, since an empty object is a second spelling of the default). Where engine and
  view genuinely both have a say, keep the names **distinct and honest**: `paginate` (hook) slices
  rows, `pagination` (view) styles the footer, and presence follows the engine — a table currently
  hiding rows always shows its pager. The cost, paid deliberately: two statements instead of one, and
  a child component to render tables in a `.map()`. Full doc: **`docs/api-policy.md`** § one state
  owner. Enforced by `pnpm state:check`.
- **Tier B · compound-first** (no `options`): **currently NONE.** Tabs was the last member and is now flat,
  so the `TIER_B` allowlist is empty. (Dialog / AlertDialog are FLAT too — `trigger`/`title`/`description`/
  `footer` props + a `close()` render-fn.)
- **Tier C · single control**: Checkbox, Switch.

**Rules:** for value-selection lists the prop is always `options` (never `items` — that channel was
removed; **the exceptions are DropdownMenu and Tabs, whose data is `items`** because their rows are
actions / panels, not selectable values, **and `Slider`, whose closed set is `stops`** because that
component carries a SECOND list-shaped prop — `anchors`, the boundaries of an UNEVEN numeric scale —
and a generic name beside a specific one says nothing about which list is the closed one; the two are
different value contracts, `stops` emitting a member of a checked union that may be a string
(`"unlimited"`) and `anchors` emitting an open number); groups use nested
`{ label, options }[]` (Select, Combobox, **and RadioGroup** titled clusters; CheckboxGroup and TagGroup
are flat rows);
each component extends the shared base in `src/components/field/options.ts` (`Option` / `ListboxOption`)
rather than one universal type — `SelectOption`/`ComboboxOption = ListboxOption` (`supporting` +
`leading`/`trailing` nodes), `RadioOption`/`CheckboxGroupOption`
re-declare `label: string` (+ `hint?` / `className?`), `TagOption` adds `leading?`/`trailing?` node slots
(a count is `trailing={<Badge seamless>N</Badge>}`, a status dot is `leading={<Indicator/>}`, an avatar is
`leading={<Avatar size="xxs"/>}` — like Tabs; a `<Badge seamless>` in `trailing` inherits the pill's color as the count chip) `+ className?`.
Playground pages + docs **lead with `options`**; there are no compound examples to demo.

**Compound APIs — the generalized rule (enforced by `pnpm compound:check`):** expose the SIMPLEST
form that is still fully expressive. A component may ship a raw parts-namespace (`X.Root`/`X.Trigger`/…)
**only** when the compound genuinely unlocks capability a flat call cannot — the **`TIER_B`** allowlist,
which is **empty today** (nothing in the library has earned it; Tabs, its last member, is now flat).
Everything else is **flat with no public parts**: the Tier-A list controls (**`TIER_A`** allowlist —
Select/Combobox/RadioGroup/CheckboxGroup/TagGroup/**DropdownMenu**/**Tabs**/**Breadcrumb**/**Table**/
**Pagination**/**Callout**/**InlineBanner**), **`Tooltip`**
(`<Tooltip content=… side=…>{trigger}</Tooltip>`, only `Tooltip.Provider` is a sub-export), and
**`Dialog`/`AlertDialog`** (flat `trigger`/`title`/`description`/`footer` props + a `close()` render-fn).
`DropdownMenu` and `Tabs` are flat too (a `trigger`/strip + an `items` array — recursive action union for
the menu, `TabItem[]` with `content` for tabs). Shipping a redundant compound gives two inconsistent ways
to write the same thing. Where a Tier-B compound (or `Tooltip.Provider`) _does_ expose a part, that part
must set `displayName` to its public dotted name so generated code / devtools never leak internal names.
The gate cross-checks both allowlists: a `TIER_A` name that ships any part **fails**; a bare namespace not
in `TIER_B` **fails**.

## Static vs dynamic context

- **Static (this file):** always loaded. The rules above — they shape every edit.
- **Dynamic (skills):** loaded only when a task matches. `new-component` (scaffold a component, plus
  the opt-in port-a-reference workflow + token cheat-sheet) lives in
  `.claude/skills/new-component/` and its `references/`. Keep heavy procedures there, not here, so
  this file stays dense and cheap.

## Where things live

```
src/components/<name>/<Name>.tsx   components (barrel: src/index.ts)
src/components/field/              internal Field scaffold: useFieldValidity + FieldFrame + control-size tokens
src/entries/<name>.ts              per-component subpath entry barrels (import { X } from "jenosize-ui/<name>")
src/components/icons/shared.ts     the narrow prop contract (IconProps / GlyphProps / BrandIconProps)
src/components/icons/{core,payment,app,integration,flag}/        the catalogue — GENERATED, do not hand-edit
src/styles/theme.css               @theme tokens — source of truth for color/radius/shadow/type
src/lib/cn.ts                      cn() = clsx + tailwind-merge
src/lib/link.tsx                   the ONE link layer — useLinkElement / useLinkResolver / LinkOrButton
src/lib/labels.ts                  the ONE copy layer — useLabels / usePublishedLabels (+ a labels.ts per component)
src/lib/locale.ts                  app-wide locale / timeZone / era / weekStartsOn defaults
src/provider/                      JenosizeUIProvider — app-level config (subpath: jenosize-ui/provider)
src/theme/                         ThemeProvider / useTheme (shipped theming)
src/form/                          form layer (subpath: jenosize-ui/form) — `const [form, Form] = useForm<Values>()`; see docs/form-api-v2.md
playground/                        Vite dev app (registry-driven)
docs/components/_TEMPLATE.md       spec contract shape
.claude/skills/new-component/      authoring skill (dynamic context)
scripts/gen-component.mjs          scaffold generator
scripts/gen-icons.mjs              icon catalogue generator (pnpm gen:icons)
scripts/check-component.mjs        deterministic component gate
```
