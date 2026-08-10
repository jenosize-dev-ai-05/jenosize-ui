# Changelog

## Unreleased

### Features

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
