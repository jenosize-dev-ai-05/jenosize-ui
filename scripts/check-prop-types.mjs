#!/usr/bin/env node
// jenosize-ui prop type-safety gate.
//
//   pnpm props:check   — fail on an unexplained open prop, or a list control whose `value`
//                        ignores its own `options`/`items` (CI / pre-commit)
//   pnpm props:audit   — survey mode: print offenders, exit 0
//
// WHY: a prop must not be looser than the thing it describes. `TagInput.separators` was `string[]`
// when its value set was five names, and the loose type hid a dead code path for months — paste
// splitting was derived from `s.length === 1`, so `["Enter"]` silently disabled it. `string` is for
// text a human wrote, never for a vocabulary we own. (House rules — AGENTS.md §4 `Typing`; full
// policy in docs/type-safety-policy.md.)
//
// SUBSTRATE: this reads the committed `api-snapshot.md` rather than the sources. That file already
// lists every public export's members with their DECLARED types and is kept fresh by `api:check`, so
// the gate sees exactly the public surface — no false positives from internal style maps like
// `Record<K, { root: string; icon?: string }>`, which a source regex reports as eleven "open string
// props" that aren't props at all. A gate with false positives is a gate people learn to bypass.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { parseSnapshotInterfaces, SNAPSHOT } from "./snapshot-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/* ------------------------------------------------------------------ allowlist */

// Props allowed to stay `string` / `string[]` / `number`, each with the REASON it is open. Keyed by
// prop name because the shared frame props (`label`, `error`, `tooltip`, …) repeat across 14 controls
// and the reason is identical every time. Categories are documented in docs/type-safety-policy.md:
//
//   free-text        — any string a human writes is valid; nothing to enumerate
//   caller-data      — the caller's own values/keys, not a vocabulary we own
//   url              — a URL or path
//   class-hook       — the deliberate styling escape hatch (AGENTS §4)
//   identifier       — a DOM id / storage key / nonce
//   platform-grammar — an open web-platform grammar (owes a dev-mode warning)
//   dsl              — our own token grammar (owes a dev-mode warning)
//   scalar           — an unbounded count/size (owes a positive-integer warning)
//   a11y             — an accessible name or description
//
// Adding a name here is a DECISION someone has to write down. That is the whole mechanism: a new open
// prop fails this gate until it is either typed properly or justified on one line.
const OPEN_BY_DESIGN = {
  // free-text
  label: "free-text",
  hint: "free-text",
  error: "free-text",
  brandError: "free-text",
  luhnError: "free-text",
  placeholder: "free-text",
  emptyMessage: "free-text — the sentence a chart shows in place of a plot when `data` is empty",
  xLabel: 'free-text — the chart axis TITLE a human writes, e.g. "Month"',
  yLabel: 'free-text — the chart axis TITLE a human writes, e.g. "Active users"',
  tooltip: "free-text",
  tooltipDescription: "free-text",
  title: "free-text",
  description: "free-text",
  dismissLabel: "free-text",
  removeLabel: "free-text",
  shortcut: "free-text: a display hint (⌘K), not a key binding we interpret",
  meta: "free-text: a supporting status line the caller writes (a relative timestamp, a channel) — no vocabulary we own, and nothing derives from its shape",
  addonText: "free-text",
  fileName: "free-text: a download basename the caller writes, no extension — the format supplies it",
  // a11y
  ariaLabel: "a11y: an accessible name",
  "aria-label": "a11y: an accessible name",
  "aria-labelledby": "identifier: an element id",
  // caller-data — the values themselves. Their SHAPE is checked by the value↔options generic
  // (rule 2 below); the strings inside are the caller's own domain.
  //
  // `RichTextEditor` is the one member of this pair the generic does NOT cover, and it is worth
  // naming rather than letting the entry above imply otherwise: it exposes no `options`/`items`, so
  // rule 2 never fires on it, and its `value` is an HTML DOCUMENT — a grammar, not a vocabulary we
  // own, and not a member of any enumerable set. There is no union that could describe it. What
  // makes it safe is not the type but the SCHEMA: ProseMirror drops any node or mark it does not
  // know at parse time, so an unknown tag cannot survive into the document. See
  // `docs/components/rich-text-editor.md` § Fixed by design for why Markdown and ProseMirror-JSON
  // were both rejected as narrower alternatives.
  value: "caller-data — or, for RichTextEditor, an HTML document string: a grammar, sanitized by the schema rather than by the type",
  defaultValue: "caller-data — or, for RichTextEditor, an HTML document string (see `value`)",
  query: "caller-data",
  // `GradientStop.color` and `ColorSwatch.color` are the two `color`s in the library that are a VALUE
  // rather than a tone: each is a CSS colour (or a `var()` reference to one) the caller supplied, and
  // there is no union that could describe it. Entered here knowing the allowlist is keyed by NAME
  // globally — which is exactly why every OTHER colour prop in this family is called `baseColor` or
  // `swatches` instead.
  color:
    "caller-data: a gradient stop's, a swatch's or a map CATEGORY's CSS colour — a VALUE the caller supplied, not the semantic `color` tone axis (that one is a named union and is not in this list). The colour-picker family accepts a `var()` reference; `MapCategory.color` does NOT and dev-warns on one, because a MapLibre paint property is JSON handed to WebGL and drops a custom property silently — same open type, opposite engine",
  // The one entry here that is an OUTPUT rather than an input: `ColorPickMeta.token` is the caller's
  // own `swatches` string handed straight back, so it is exactly as open as `swatches` is and no
  // narrower type is available to us. The tripwire the policy asks for exists and fires on the way IN,
  // not out — `useResolvedColors` warns when a `var()` resolves to nothing real, which is the only way
  // a bad value could otherwise be absorbed silently.
  token: "caller-data: the `var()` reference a swatch was declared with, echoed back — a custom property in the APP's namespace, which we cannot enumerate",
  // `swatches` no longer needs an entry and deliberately does not have one: it is
  // `readonly (string | ColorSwatch)[]`, which is not a bare open type, so the gate stopped flagging it
  // the moment the object form landed. What IS open is the colour inside it, and that is the `color`
  // entry above. A dead allowlist entry excuses a future regression, so it is pruned rather than kept
  // "for documentation" — the reasoning it held is now on `color`. (The value is still NOT narrowed to
  // the swatch set: the value row types any CSS colour, so a `NoInfer<S[number]>` generic here would
  // make the component's own documented behaviour a type error.)
  baseColor:
    "caller-data: the colour an alpha ramp fades. Named `baseColor` rather than `color` on purpose — this allowlist is keyed by prop NAME globally, so a `color` entry would excuse every future `color` prop in the library",
  offset: "caller-data: a gradient stop's 0–1 position along the ramp — a continuous range, not an enumerable set",
  angle:
    "caller-data: a gradient's direction in degrees — a continuous range, not an enumerable set. Wrapped into [0, 360) rather than clamped (359° and 361° are both meaningful), and `warnRange` reports a non-finite one",

  appliedQuery: "caller-data: `useTable`'s query once `searchDebounce` has elapsed — the same free text `query` holds, read back out",
  activeThumbIndex:
    "scalar: a READOUT — which thumb a `Slider` change belonged to, an index into the values the caller passed. The library PRODUCES it and nothing sets it, so there is no bad value to reject and no warning to owe (same category as `ProgressSteps`' `index`)",
  form: "identifier: the `id` of a `<form>` elsewhere in the document, so a control rendered outside it still submits with it — the caller's own DOM, and nothing here could enumerate it. Native `form` attribute, forwarded verbatim",
  minStepsBetweenValues:
    "scalar (warnNonNegativeInt): how many STEPS a range's thumbs must keep between them. `0` is a real answer (thumbs may touch), and the ceiling is the scale's own step count — which depends on `min`/`max`/`step`, so no absolute union could express it. `Slider` also dev-warns when the declared gap needs more room than the scale has",
  name: "caller-data: a form field name — and a `ProseColorSlot`'s colour name, which is a CSS class fragment plus a custom-property suffix that only the consuming app's own stylesheet defines, so nothing here could enumerate it. Both owe the dev-warn this allowlist requires: `resolveProseColors` refuses a name no rule could match rather than rendering a chip that paints nothing",
  // identifier
  id: "identifier: a DOM id, or a list row's own identity — a `DropdownMenu` item's `id` is its React key, and there is nothing to derive one from (`label` is a ReactNode)",
  storageKey: "identifier: a localStorage key",
  nonce: "identifier: a CSP nonce",
  // url
  src: "url",
  href: "url",
  // SidebarNavigation's current route. Deliberately NOT narrowed to the hrefs in `items`
  // the way every list control's `value` is narrowed to its `options` — the whole
  // feature is that a live route need not appear in the menu (`/employee/create`
  // must light up a `/employee` row), so a union of item hrefs would reject the
  // primary case. Longest-prefix matching, not equality, is the guarantee here.
  activeHref: "url: a live route, matched by prefix against `items` — see docs/components/sidebar-navigation.md",
  logoHref: "url: HeaderNavigation's home destination — an app route we cannot enumerate",
  /* `imageSrc` (url) and `imageAlt` (free-text) used to sit beside these two. They are PRUNED, not
   * kept for documentation: both died with Badge's collapse to one node-typed `leading` slot, and
   * this file already states the rule on `swatches` — a dead allowlist entry excuses a future
   * regression. A new `imageSrc` tomorrow should have to argue for itself. The gate reports a stale
   * entry on every run, which is how these two were found. */
  alt: "free-text: alternative text",
  // class-hook (AGENTS §4 — layout/spacing only, by convention not by type)
  className: "class-hook",
  // platform-grammar / dsl — open by necessity, and each owes a dev-mode tripwire
  accept: "platform-grammar: the HTML accept attribute (warns on an entry that matches nothing)",
  format: "dsl: date-fns tokens; everything else is a literal separator (warns on an unparseable format)",
  // The date family's SECOND format prop, and the reason there are two: `format` above is date-fns'
  // full DISPLAY vocabulary (what a picker's trigger prints, `MMM` included), while this is the closed
  // SEGMENT table `DateInput` can actually render as spinbuttons — where `MMM` is a parse error,
  // because a month name would be a listbox. One string cannot be both. Each owes a tripwire and each
  // has one: `parseFormat` warns on an unparseable segment format, and `warnFormatMismatch` warns when
  // the pair disagrees about whether this picker has a time.
  dateInputFormat:
    "dsl: the closed segment-token table from date-input's parseFormat (warns on an unparseable format, and when it disagrees with `format` about time)",
  // scalar — TypeScript has no positive-integer type; `src/lib/dev-warn.ts` warns instead
  rows: "scalar (warnPositiveInt)",
  maxRows: "scalar (warnPositiveInt)",
  lines: "scalar (warnPositiveInt): how many placeholder lines <SkeletonText> draws — a count with no ceiling to enumerate",
  // NB: this allowlist is keyed by prop NAME, so one entry has to cover every interface that uses
  // it — here both `Breadcrumb.maxItems` (a collapse threshold) and `rules.ts`'s array bound.
  maxItems: "scalar (warnPositiveInt; Breadcrumb also warns below the 3-crumb minimum a collapse needs) / a validation bound",
  maxDigits: "scalar (warnPositiveInt)",
  perView:
    "scalar (warnPositiveInt): how many slides — or thumbnails — a Carousel viewport shows at once. Any positive integer is a real layout, and the set belongs to the caller\'s grid, not to us; `breakpoints` was refused precisely so this stays a plain number the caller drives from their own media query",
  step: "scalar (warnPositiveInt): slides advanced per arrow press or snap. Independent of `perView` on purpose — advancing one card of a three-up rail is the common case — so it cannot be derived and has no closed set",
  // Deliberately NOT the union `3 | 4 | 5` it looks like. Recharts' tickCount is a TARGET fed to a
  // nice-number stepper, so the rendered count depends on the caller's own domain: `gridRings={5}` on
  // `[0, 5]` returns 4 ticks, `{6}` on `[0, 7]` returns 5, and anything under 2 floors to 2. A named
  // union must own every behaviour derived from it (AGENTS §4) and this one cannot — it would
  // promise counts the engine declines to render. Open, with a tripwire for the values that ARE
  // absorbed silently (non-integer, and the sub-2 floor).
  gridRings: "scalar (devWarn: integer >= 2): RadarChart's concentric grid rings — a TARGET the engine may round down, never a closed set",
  limit: "scalar (warnPositiveInt)",
  height:
    "scalar (warnPositiveInt): a chart's plot height in px — a free layout dimension with no ladder to enumerate (the POLAR charts have no `height`: their box is their diameter, so `size` sets it)",
  max: "scalar: a numeric bound",
  min: "scalar: a numeric bound",
  // The range grids' night bounds. Genuinely open — any positive integer is a real booking rule and the
  // set is not ours to name — and each owes a tripwire, because react-day-picker ABSORBS a bad one
  // silently: `addToRange` guards its minimum with `min > 1`, so `minNights={0}` and a negative both
  // disable the bound entirely rather than erroring, and a fractional one can never be met by an
  // integer day difference. `warnPositiveInt` reports what a clamp would have hidden.
  minNights: "scalar (warnPositiveInt; a NIGHT count — rdp silently ignores 0/negative and can never satisfy a fraction)",
  maxNights: "scalar (warnPositiveInt; a NIGHT count, same absorption)",
  smallStep: "scalar (warnPositiveNumber; a step SIZE — its own default is 0.1)",
  largeStep: "scalar (warnPositiveNumber; a step SIZE)",
  pixelSize:
    "scalar (warnPositiveInt): the raster edge in px for a downloaded QR — a print resolution with no ladder to enumerate (1024px is ~87mm at 300dpi), snapped DOWN to a whole number of pixels per module at the call site because a fractional module edge is what a scanner misreads",
  maxLength: "scalar: a character count",
  maxWidth:
    "scalar (warnPositiveInt): the `RichTextEditor` document column's cap in px — a LENGTH, which is a genuinely open range with no ladder to enumerate, and the one geometry a caller cannot reach from outside (`className` bounds the FIELD, and in full screen there is no outer column left to bound). `null` is the named uncapped state; a bad value is reported rather than clamped, because a `Math.max(320, …)` would absorb `maxWidth={4}` silently",
  count: "scalar: a display count",
  total: "scalar: a display count",
  duration: "scalar: milliseconds",
  delay: "scalar: milliseconds",
  closeDelay: "scalar: milliseconds",
  timeout: "scalar: milliseconds",
  searchDebounce:
    "scalar: milliseconds (warnNonNegativeInt — `0` is the default and means apply/emit every keystroke, so the positive-int guard would fire on the documented default; a negative or fractional delay is a caller bug, and a clamp would hide it)",

  // scalar — Table / Pagination. A page index, a row total and a pixel bound are all genuinely
  // open: any positive integer is meaningful and the set is not ours to name. Each owes a
  // dev-mode warning (`warnPositiveInt`) because a clamp would otherwise hide the caller's
  // mistake — the exact failure `Math.max(0, maxDigits)` had.
  page: "scalar (warnPositiveInt; 1-based — a 0 or negative page is a caller bug, not a clamp)",
  pageCount: "scalar (warnPositiveInt)",
  pageSize: "scalar (warnPositiveInt)",
  rowCount: "scalar (warnPositiveInt; server-side total when `manual`)",
  totalItems: "scalar: a display count",
  siblingCount: "scalar (warnNonNegativeInt; pages shown either side of the current one — 0 is the legitimate compact window)",
  loadingRows: "scalar (warnPositiveInt; skeleton row count)",
  // KanbanBoard's one open scalar. Genuinely open — the whole finite pixel range is meaningful — and
  // it owes a tripwire because it is otherwise ABSORBED: a non-finite `rootMargin` reaches the
  // IntersectionObserver constructor as "NaNpx" and throws. (`wipLimit` was the second and is gone:
  // the cap left with the header count chip it displayed, and a capacity rule is now the caller's,
  // written in `canMove` against the public `board.columnCount`.)
  rootMargin:
    "scalar: a CSS pixel bound for the paging observer, where the whole finite range is meaningful (0 fires only when visible, negative shrinks the root and fires later) — so no union and no clamp; a non-finite value warns and falls back",
  defaultPageSize: "scalar (warnPositiveInt; uncontrolled seed for the page size)",
  defaultPage: "scalar (warnPositiveInt; uncontrolled seed for the 1-based page)",
  defaultQuery: "free-text: the uncontrolled seed for the toolbar search box",
  defaultSelectedRows: "free-text: row ids, whose shape is the caller's `getRowId` and not ours to constrain",
  defaultExpanded: "free-text: row ids, same as `defaultSelectedRows`",
  displayName: "free-text: React's own component-name channel, typed by React as `string`",
  maxHeight: "scalar: a CSS pixel bound for the scroller",
  // Popover's two positioning offsets. A CSS pixel gap has no closed set and no wrong value: the
  // whole range is meaningful (0 flush against the trigger, negative to overlap it deliberately),
  // and Base UI never absorbs one silently — an offset that pushes the surface off screen is
  // corrected by the same collision handling that flips `side`, and `data-side`/`data-align`
  // report where it landed. So no tripwire is owed here; there is nothing to warn about.
  // `useCalendar`'s two open config values. Both owe a dev-mode tripwire, and both have one.
  timeZone: "iana: a zone identifier from the IANA registry we do not own; `resolveTimeZone` devWarns once per bad value and falls back to the local zone",
  // NB: `useCalendar`'s `hours` is NOT here, and the plan expected it to be. It is typed
  // `[number, number]`, and a tuple is not one of the bare shapes this gate reads — so an entry
  // for it was dead text, which is precisely what the allowlist's own prune check reports. The
  // devWarn it owes still exists (`clampToHours`, once per out-of-window event); the reason lives
  // on the prop's TSDoc rather than here.
  sideOffset: "scalar: a CSS pixel gap between the anchor and the surface",
  alignOffset: "scalar: a CSS pixel shift along the alignment axis",
  // (`width` used to live here as a bare `number`. Collapsing `grow` into it made it
  // `number | "grow" | "fit"` — a partly-named union, so it is no longer an open prop at all and
  // the entry was pruned. The rationale for the open `number` half lives on its TSDoc in
  // `src/components/table/columns.ts`: it is a PROPORTION, not a pixel.)
  // `useTree`'s two open config values, plus three READOUTS.
  //
  // The readouts are the interesting entry, because they are the first members here that the caller
  // never sets: `depth` / `index` are handed OUT — to a `leading`/`trailing` slot function, and on
  // `VisibleTreeNode` — so there is no value for anyone to get wrong and no tripwire is owed. They
  // are listed rather than exempted structurally because this gate reads the public surface and must
  // not guess at direction from a name; the reason is the honest thing to record.
  depth: "scalar: a READOUT — the row's 0-based depth, handed to a slot function. Nothing sets it, so there is no bad value to warn about",
  index: "scalar: a READOUT — a node's position among its RENDERED siblings, which is what `*` and a drop position count against",
  currentIndex:
    "scalar: a READOUT — the current step's position in `items` (`-1` only for an empty list). The library PRODUCES it and nothing sets it, so there is no bad value to reject and no warning to owe; the value it indexes is `current`, which IS a checked union",
  filter: "free-text: a search query is text a human typed, not a vocabulary we own. Matching is `match`'s job, and its default reads the label",
  filterDelay:
    "scalar: milliseconds (warnNonNegativeInt — `0` means apply every keystroke and is a real answer, so the positive-int guard would fire on a legitimate value; a negative or fractional delay is a caller bug and a clamp would hide it)",
  caption: "free-text: the table's accessible caption",
  display: "free-text: the human-readable summary a filter chip reads out",
  totalRows: "scalar: a display count (rows after filtering, before pagination)",
  selectionOnPage:
    "scalar: a READOUT the engine computes (selected ids ∩ the current page) — nothing is passed IN, so there is no bad value to reject or warn about",
  caret: "scalar: a caret offset in the input's text",
  digits: "caller-data: the emitted digits of the card number",
  // Form validation bounds (`src/form/rules.ts`). Open scalars, but a bad one is NOT silent — it
  // makes the rule reject everything, which the caller sees immediately as a stuck form. No tripwire.
  minLength: "scalar: a validation bound",
  minItems: "scalar: a validation bound",
  minFiles: "scalar: a validation bound",
  maxFiles: "scalar: a validation bound",
  batchSize: "scalar (warnPositiveInt) — files per upload request; a count, and any positive integer is legal",
  concurrency: "scalar (warnPositiveInt) — upload requests in flight; a count, and any positive integer is legal",
  activeCount: "scalar — a DERIVED count returned by useUploads, not a value the caller sets",
  maxSize: "scalar: a validation bound, in bytes",
  multipleOf: "scalar: a validation divisor",

  // The Dropzone family. `maxSize`/`maxFiles` reuse the validation-bound entries above (same
  // meaning, same absence of a set to name); these five are its own.
  //
  // The two COUNT props owe a tripwire, because a bad value is genuinely absorbed: `maxFiles`'s
  // room is `ceiling - existingCount`, so a NEGATIVE count silently GRANTS extra room and the
  // bound reads as broken with nothing in the console.
  fileCount: "scalar (warnNonNegativeInt): how many files the caller already holds, so `maxFiles` bounds the LIST — a negative silently grants extra room",
  existingCount: "scalar (warnNonNegativeInt): `fileCount` on the pure `bucketFiles` rules bag — same absorption",
  // `UploadFile` is a DATA row (the `TabItem` category), not a component's prop bag.
  size: 'scalar: a byte count, read straight off `File.size` — the platform\'s own number, and `formatFileSize` is total (a degenerate input returns "0 B", never "NaN undefined")',
  progress:
    "scalar (warnRange 0–100): the row's percentage. The paint clamps so an out-of-range fill stays inside its track, and the warning reports the value the clamp hid — the two are not alternatives",
  type: "platform-grammar: a MIME type (`application/pdf`) or a bare extension (`pdf`) — BOTH are accepted, it drives the glyph only, and an unknown one falls to the `neutral` tone by design",
  // `WireDates` — the calendar's wire boundary. Deliberately open, and NOT a union of the two
  // shapes: the whole job of `serializeEvent` is to pick between an instant (`toISOString()`) and a
  // date (`"YYYY-MM-DD"`), so the type a caller receives is "whatever the semantics demanded". A
  // union here would push that choice back onto the caller, which is the bug the pair exists to
  // prevent. `isWireDate()` is the exported discriminator, and `parseEvent` applies it.
  // Two derived READ-ONLY values the calendar echoes back. Neither is an input, so there is nothing
  // for a union to guard: a caller cannot pass a wrong one.
  /* This list is keyed by NAME, globally — so one reason has to cover every prop that wears the name,
   * and both entries below used to describe only the first one found. That is worse than no reason:
   * a reader checking whether an open `string` is justified reads a justification about a different
   * prop and moves on. */
  key: "identifier: TWO props, one open reason. Calendar's is a `YYYY-MM-DD` day bucket DERIVED by `dayKey()` in the configured zone and never passed in; the map's `MapTimeFrame.key` / `MapLevel.key` are the CALLER's own opaque vocabulary for a time frame or an admin level (`province`, `tambon`), which nothing here can enumerate. Neither is a set the library owns",
  periodLabel:
    'free-text: the heading a caller prints, DERIVED from view + locale + era + zone ("August 2026" / "Aug 3 – 9, 2026") — read-only, never passed in',
  rangeLabel: "free-text: the same DERIVED heading family as `periodLabel` — the span line for the focused view, read-only, never passed in",
  monthLabel: "free-text: the same DERIVED heading family as `periodLabel` — the month name above `rangeLabel`, read-only, never passed in",
  weekLabel: "free-text: the same DERIVED heading family as `periodLabel` — the week name for the focused view, read-only, never passed in",
  start: "caller-data: an ISO instant OR a `YYYY-MM-DD` date, per the event's own semantics (see serialize.ts; `isWireDate` discriminates)",

  /* The map family. Its geometry and its engine are both the caller's or MapLibre's, so most of what
   * is open here is a READOUT or a coordinate — but the two colour/credit props are real inputs and
   * each carries the tripwire this list demands. */
  attribution:
    "free-text: the credit line for the CALLER's own data, printed beside the basemap's. OSM/ODbL attribution is legally required and cannot be turned off — the type deliberately cannot express that violation, so this prop only ADDS",

  /* ── The `type`-alias arms this gate could not see until `snapshot-lib.mjs` learned to parse them ──
   *
   * Every entry below was open on the public surface with no recorded reason and a green tick, because
   * the parser read `interface` declarations only. A shape declared `type X = { … }` — or as a UNION of
   * object literals, which is what `MapTileSource`, `MapFallback` and `MapScale` are — was invisible.
   * These are the props that fell out; they are genuinely open, and now they say so. */
  url: "caller-data: a tile or TileJSON ENDPOINT — someone else's service, so nothing here can enumerate it",
  tiles:
    "caller-data: raw `{z}/{x}/{y}` URL templates, for a service with no TileJSON. A grammar rather than a set, and the placeholders are MapLibre's, not ours",
  minzoom:
    "scalar: the lowest zoom a tile service serves — MapLibre's continuous 0–24 scale, and the SERVICE's fact rather than ours. Lowercase because it is the engine's own source-spec field name, kept verbatim so a reader can match it against MapLibre's docs",
  maxzoom: "scalar: the highest zoom a tile service serves — see `minzoom`. Above it the engine overzooms the last level rather than failing",
  image:
    "caller-data: a URL for the poster a map falls back to when there is no WebGL. Theirs, and unenumerable — the sibling `alt` is the copy that goes with it",
  center:
    "scalar: a DIVERGING scale's midpoint, in the caller's own units — the value that means 'no change'. Any real number is meaningful (0 for a delta, 100 for an index), which is the whole reason the member exists rather than being assumed",
  aspect: "scalar: a logo's width÷height ratio, so a non-square mark is not stretched. A continuous positive measure",
  disabledReason:
    "free-text: why a row action is unavailable, shown to the reader. A sentence about their data, so the library can neither enumerate nor default it",
  from: "caller-data: the lower bound a reader TYPED into a range filter — their own units, and open for the same reason the column's values are",
  to: "caller-data: a range filter's upper bound — see `from`",
  values:
    "caller-data: the SET a reader ticked in a column filter, drawn from that column's own distinct values. Bounded by the data rather than by us, so nothing here can enumerate it",
  gradient:
    "caller-data: a CSS `linear-gradient()`/`radial-gradient()` the reader composed in the picker. A grammar, not a set — and it is the one prose colour that cannot be a token, which is why it travels as a string beside the enumerable ones",
  percent:
    "scalar (warnRange 0–100): upload progress, continuous — the whole range is meaningful and it is the CALLER's number, reported from their own transport. It is CLAMPED so the bar cannot overrun its track, and AGENTS §4 is explicit that a clamp hides the mistake where a warning reports it: a transport that gzips the body it is measuring reports 103, and without the warning nobody learns that",
  maxZoom:
    "scalar: the zoom above which a points layer stops clustering — MapLibre's continuous 0–24 scale, on which fractional values are meaningful, so no union could express it. `warnCamera` reports a value outside that range, which is the one way a bad one would otherwise be absorbed silently (the engine CLAMPS it and reports nothing)",
  radius:
    "scalar (warnPositiveInt): the cluster grid cell, in CSS pixels — a SCREEN measure whose whole positive range is meaningful, so no union could express it (two pins 40px apart at z6 are 400km apart and must merge; the same two at z14 must not). The engine ABSORBS a bad one: a radius of 0 produces one cluster per point and reports nothing, which is why it owes the warning rather than a clamp",
  settledDepth:
    "scalar: a READOUT — how deep the drill data has actually been applied, versus how deep the stack claims to be. The machine writes it from a stack it owns, so there is no bad value to reject; it is open because a hierarchy has no bounded depth",
  renderedCount:
    "scalar: a READOUT — how many features a layer is currently PROJECTING (15,000 clustered points render ~60 bubbles). Written by the projection, never supplied",
  featureId:
    "caller-data: the join key of a feature, in the caller's own vocabulary (`TH-10`, `1042`) — nothing here can enumerate it. Always paired with a `layerId`, because with N layers a bare feature id is ambiguous",
  defaultFrame:
    "caller-data: one of the caller's own `frames[i].key` values — an opaque string they chose, and the map never parses it. A key that matches no frame falls back to the first rather than filtering every layer down to nothing, which reads as a broken map rather than a stale one",
  frame: "caller-data: a READOUT — which of the caller's own frame keys is active. Same vocabulary as `defaultFrame`",
  ramp: "caller-data: a heat ramp — an OPEN colour list, the same chart-`palette` precedent as `scale`, since a resolved CSS colour is not an enumerable set. The default is the generated multi-hue house ramp and `token()` is how a house colour is spelled as a value",
  level:
    "caller-data: a `levels[i].key` — the caller's own vocabulary for their admin hierarchy (`province`, `tambon`), which nothing here can enumerate. A READOUT on `DrillFrame`: the machine writes it from the `levels` it was given, so there is no bad value to reject",
  parentId:
    "caller-data: a READOUT — the join key of the feature that was drilled INTO, the caller's own `joinOn.feature` value handed back so their `load` can ask for its children",
  parentLabel:
    "free-text: a READOUT — the breadcrumb word captured AT DRILL TIME from the caller's own `featureName`, because a bounded cache may have evicted the parent collection by the time the crumb renders",
  top: "scalar: one edge of a chrome-aware padding box, in CSS pixels — a continuous measure. Four edges rather than one number because `fitBounds` must clear the legend and the breadcrumb independently",
  right: "scalar: see `top` — the same padding box",
  bottom: "scalar: see `top` — the same padding box",
  left: "scalar: see `top` — the same padding box",
  layerId:
    "identifier: BOTH directions, despite what this reason used to claim. On `RenderedFeature` it is a READOUT — the engine's own layer id on a hit-tested feature, so a caller can tell our data layer from a basemap layer, produced by MapLibre. On `MapFeatureRef` it is passed IN (`selection.selected`, `drillInto`, `fitTo({ refs })`) and is the caller's own `MapLayer.id`. Open in both cases for the same reason: a layer id is a string the caller minted, and no type here can enumerate it",
  /* The three camera scalars. Each is BOTH a readout (`getCamera()`) and an input (`setCamera()`), and
   * each range is MapLibre's, continuous, and fractional — no union could express any of them. The
   * engine CLAMPS an out-of-range value, which is exactly the "absorbed silently" case this list
   * demands a tripwire for: `warnCamera()` in `camera.ts` reports one instead of letting a caller
   * wonder why `pitch: 120` looked like 85. */
  zoom: "scalar (warnCamera): MapLibre's continuous 0–24 zoom — fractional zooms are meaningful, and `minZoom`/`maxZoom` bound the same scale",
  bearing:
    "scalar (warnCamera): the map's rotation in degrees. WRAPS rather than clamps (361° and 1° are the same heading), so the warning is for a non-finite value only",
  pitch:
    "scalar (warnCamera): the camera's tilt in degrees, 0–85 by MapLibre's own ceiling — clamped by the engine, so a larger number is absorbed rather than rejected",
  sourceId: "identifier: a READOUT — the engine's source id on the same hit-tested feature (see `layerId`)",
  end: "caller-data: an ISO instant OR a `YYYY-MM-DD` date, per the event's own semantics (see serialize.ts; `isWireDate` discriminates)",
};

/* --------------------------------------------------- allowlist self-integrity */

// An object literal silently keeps the LAST of a duplicated key, which is how `maxItems` carried
// two reasons for months with the more accurate one dead. The literal cannot see that after it is
// built, so read this file's own source and count the keys.
{
  const selfSrc = readFileSync(new URL(import.meta.url), "utf8");
  const block = selfSrc.slice(selfSrc.indexOf("const OPEN_BY_DESIGN = {"), selfSrc.indexOf("\n};", selfSrc.indexOf("const OPEN_BY_DESIGN = {")));
  const seen = new Map();
  for (const m of block.matchAll(/^\s{2}"?([\w-]+)"?:\s/gm)) seen.set(m[1], (seen.get(m[1]) ?? 0) + 1);
  const dupes = [...seen].filter(([, n]) => n > 1).map(([k]) => k);
  if (dupes.length > 0) {
    console.error(`✖ OPEN_BY_DESIGN has duplicate key(s): ${dupes.join(", ")}`);
    console.error("  JS keeps only the last one, so the other reason is dead text. Merge them into a single entry.\n");
    process.exit(1);
  }
}

/* ---------------------------------------------------- snapshot → prop entries */

/** A bare `string` / `string[]` / `number` member type — the shapes this gate is about. */
const OPEN_TYPE = /^(string|string\[\]|number|readonly string\[\])$/;

// The member splitter itself lives in `snapshot-lib.mjs` — shared with `state:check` so a fix to it
// cannot land in one gate and miss the other.
const { interfaces, unreadable } = parseSnapshotInterfaces();

/* ---------------------------------------------------------------- rule 1 + 2 */

const unexplained = [];
const looseValues = [];

for (const [iface, { props }] of interfaces) {
  for (const { name, type } of props) {
    // Rule 1 — an open scalar prop must be a recorded decision.
    if (OPEN_TYPE.test(type) && !(name in OPEN_BY_DESIGN)) {
      unexplained.push({ iface, name, type });
    }
  }

  // Rule 2 — a control that exposes a data prop must not type its value as a bare string. This is
  // the invariant the whole value↔options sweep established; without it, the next list control ships
  // with `value?: string` and nobody notices until a typo silently selects nothing.
  const hasData = props.some((p) => p.name === "options" || p.name === "items");
  if (!hasData) continue;
  for (const { name, type } of props) {
    if ((name === "value" || name === "defaultValue") && OPEN_TYPE.test(type)) {
      looseValues.push({ iface, name, type });
    }
  }
}

/* ---------------------------------------------------------------------- report */

const check = process.argv.includes("--check");
const total = unexplained.length + looseValues.length + unreadable.length;

// A gate that cannot read its input must FAIL, not report success. The member splitter used to
// swallow 45% of the surface silently; this is the tripwire that makes that impossible to repeat.
if (unreadable.length > 0) {
  console.error("✖ member(s) this gate could not parse — it must not report success on a partial read:\n");
  for (const u of unreadable) console.error(`  ${u.iface} — ${u.text.slice(0, 120)}`);
  console.error("\n  Fix the parser in this script (or extend NOT_A_PROP if the member genuinely is not a prop).");
  console.error("  Do NOT leave it skipped: an unread member is an unchecked prop.\n");
}

if (total === 0) {
  const open = new Set();
  for (const { props } of interfaces.values()) for (const p of props) if (OPEN_TYPE.test(p.type)) open.add(p.name);
  const propCount = [...interfaces.values()].reduce((n, i) => n + i.props.length, 0);
  console.log(
    `✓ prop types OK — ${interfaces.size} public interfaces, ${propCount} props read; ${open.size} open prop name(s), every one with a recorded reason`
  );
  // Info, never blocking: an entry nothing exercises is a decision recorded about a prop that no
  // longer exists. Left unswept it makes the allowlist read as bigger coverage than it has.
  const dead = Object.keys(OPEN_BY_DESIGN).filter((k) => !open.has(k));
  if (dead.length > 0) console.log(`ℹ ${dead.length} OPEN_BY_DESIGN entr(ies) no longer match any open prop — prune: ${dead.join(", ")}`);
  process.exit(0);
}

if (unexplained.length > 0) {
  console.error("✖ open prop(s) with no recorded reason — a prop must not be looser than the thing it describes (AGENTS.md §4 `Typing`):\n");
  for (const o of unexplained) console.error(`  ${o.iface}.${o.name}: ${o.type}`);
  console.error("\n  Pick one:");
  console.error('   · the value set is CLOSED      → a named union (`"enter" | "comma"`), the member owning every derived behaviour');
  console.error("   · it is defined by `options`   → thread the value generic (see SelectProps), with `NoInfer` on the value prop");
  console.error("   · it is GENUINELY open         → add it to OPEN_BY_DESIGN in this script with a one-line reason,");
  console.error("                                    and a dev-mode warning (src/lib/dev-warn.ts) if a bad value is absorbed silently");
  console.error("  Full policy: docs/type-safety-policy.md");
}

if (looseValues.length > 0) {
  console.error("\n✖ a control exposing `options`/`items` still types its value as a bare string:\n");
  for (const o of looseValues) console.error(`  ${o.iface}.${o.name}: ${o.type}  ✗ not tied to the data prop beside it`);
  console.error("\n  Thread the value generic so a typo is a compile error instead of a silently empty selection:");
  console.error("    interface XProps<V extends string = string> { options?: OptionList<XOption<V>>; value?: NoInfer<V> }");
  console.error("  `NoInfer` is load-bearing (without it the union widens to admit the typo) and a widened");
  console.error("  `options` annotation still degrades to `string`. See docs/type-safety-policy.md §2.");
}

if (check) process.exit(1);
console.log(`\n(survey — ${total} issue(s); run with --check to gate)`);
