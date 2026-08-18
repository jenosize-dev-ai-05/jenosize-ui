# Rule policy — every divider, separator and connector in the library

> One vocabulary (`line` · `dot` · `dashed`), one paint (`src/lib/rule.ts`), and a written register of
> every rule the library draws — including the ones that are deliberately **not** in the system, with
> the reason. Enforced by `pnpm rule:check`.

Companion docs: [slot-policy](./slot-policy.md) · [seamless-policy](./seamless-policy.md) ·
[type-safety-policy](./type-safety-policy.md) · [api-policy](./api-policy.md).

---

## 1. The vocabulary

Three textures, spelled the same way everywhere:

| Texture  | What it draws                 | Thin axis |
| -------- | ----------------------------- | --------- |
| `line`   | a solid rule                  | 1px       |
| `dot`    | 2px round dots on a 5px pitch | **3px**   |
| `dashed` | 3px on, 3px off               | 1px       |

`dot`'s box is **one px taller than its own dot**, and that spare px is load-bearing. It shipped as an
exact 2px fit, and an exact fit has nothing to give when the browser snaps the paint rect to device
pixels — measured across four DPRs and four sub-pixel offsets, that cost an edge off every dot:

| DPR  | 2px dot in a 2px box (shipped)                                          | in a 3px box        |
| ---- | ----------------------------------------------------------------------- | ------------------- |
| 1    | a 1×2 **vertical bar** — never round, at any offset                     | one clean 1×1 dot   |
| 1.25 | 3 rows, one edge solid + one faint, flipping with the element's `y`     | 2 symmetric rows    |
| 1.5  | 3 or 4 rows depending on the offset — the dot changed shape down a page | round, graded edges |
| 2    | correct — which is why it survived review on a retina display           | **pixel-identical** |

Shrinking the dot instead (r = 0.8/0.9px inside the same 2px box) was measured and does **not** fix
it: the clipping is the box snapping, not the circle overflowing, so the asymmetry survives and the
dot loses ~⅔ of its ink for nothing. A host that brings its own geometry therefore needs **≥ 3px on
the thin axis to wear `dot`**. The difference only lands when a caller opts in.

**Never a CSS `border-dotted` / `border-dashed`.** At hairline weight a dotted border is 1px
_squares_ with 1px gaps, which renders as a fuzzy dash at fractional device pixels and never as dots;
a dashed one is engine-defined, does not tile evenly and clips at both ends. The gradient pins the
geometry, so it looks the same at any DPR and any length. (The recipe was proven in
`SidebarNavigation`, which is where it was first written down.)

**Texture changes the ink, never the colour.** That is what lets a nav mark a major seam with `line`
and a minor one with `dot` without introducing a second token.

### Who takes it

| Surface                                                  | Prop        | Off state              |
| -------------------------------------------------------- | ----------- | ---------------------- |
| `<Separator>`                                            | `texture`   | — (don't render one)   |
| `Card` / `Dialog` / `AlertDialog` / `Drawer` / `Popover` | `dividers`  | `"none"`               |
| `ProgressSteps`                                          | `connector` | `"none"`               |
| `SidebarNavigation` — `{ separator: true }`              | `texture`   | — (don't add the item) |

**One axis is NOT shared: `weight`.** `<Separator>` alone exposes `weight` (`hairline` 1px · `thick` 2px
— the texture at 2×); `dividers`, `connector` and a nav row's `texture` are **hairline-only**.

This is recorded rather than fixed, and it is the one place this policy's "one vocabulary" claim is
knowingly incomplete. Two consequences to keep in mind:

- A reader who learns `weight` on a `<Separator>` will look for it on a `Card` divider and not find it
  — the §6 "a prop must not exist on `<Input>` but not `<Textarea>`" objection, applied to rules. The
  trade was taken because a divider inside a panel has never wanted 2px, while a standalone rule
  between two regions can.
- **All three textures have both steps**, `dot` included. An earlier draft made `dot` a compile error
  on the grounds that its ink was "already 2px" — which confused the rule's BOX with its INK. For a dot
  the ink IS the dot, so `thick` is a bigger dot (4px) and its **pitch doubles with it** (5px → 10px),
  exactly as `dashed` doubles both its dash and its gap. The dot's box goes 3px → **5px**, not 6: a 4px
  dot in a 4px box measured clipped flat at DPR 1, so the thick step keeps the same one-spare-pixel rule
  the hairline dot needed.

Widening `weight` to the other surfaces later is additive — thread the prop — not a re-plumbing: the `thick` cells live beside the hairline ones in `src/lib/rule.ts`
(`RULE_WEIGHT_THICK` / `RULE_TEXTURE_THICK`, read through `ruleBox()` and `rulePaint({ weight })`), and
every existing caller omits `weight` and gets a byte-identical string.

`dividers` and `connector` are `RuleTexture | "none"`, **not** `boolean | RuleTexture`: `true` and
`"line"` would be two spellings of one answer (AGENTS §4), so the "neither" state gets a real name.

### Tones

`RuleTone` is **structural** and has two members: `default` (`--color-border-secondary`, the library
hairline) and `strong` (`--color-border-strong`, for a rule inside a dense inline run where the
default disappears against the text beside it). The rank inverts against `text-*` — see AGENTS §7.

A rule that carries **status** rather than structure publishes `--rule` from its own table instead: a
`ProgressSteps` done-connector is brand, a drop cursor is brand. Those are statuses, and a table of
two neutral weights is the wrong place for a brand colour.

---

## 2. The mechanism — paint on custom properties, one reader class

Three consumer shapes need the same paint and cannot share one class string:

- **(a) a real element** — `<Separator>`, a nav's `<hr>`
- **(b) a pseudo-element** — a panel header's `::after`, a table row's `[&>td]:after:*`
- **(c) an absolutely-positioned connector that brings its own geometry** — `ProgressSteps`, a nav guide

A variant prefix cannot be interpolated, and Tailwind's JIT scans source **text**, so no class may be
built from fragments. But **custom properties inherit into pseudo-elements**. So texture and tone are
property _setters_ — prefix-free by construction — and only a tiny reader class ever needs a prefix.

```
--rule-image   the texture's gradient  (or `initial`, which opts into the reader's solid fallback)
--rule-size    its tile                (`auto` for line/dashed, a pitch for dot)
--rule         the colour
rule-y / rule-x  the READER (@utility in src/styles/theme.css) — the only thing `after:` ever prefixes
```

```tsx
// (a) real element
cn(RULE_WEIGHT[texture][axis], "w-full", rulePaint({ texture, axis, tone }))

// (b) pseudo — setters on the host (they inherit in), reader on the ::after
cn("relative", rulePaintAfter({ texture }), RULE_WEIGHT_AFTER[texture].y,
   "after:absolute after:inset-x-0 after:-bottom-px")

// (c) positioned connector — host supplies geometry, takes paint only
cn(CONNECTOR_BASE, GEOMETRY[…], RULE_PAINT[axis], RULE_TEXTURE[texture][axis], statusTone)
```

**The axis is the one a rule SEPARATES, not the dimension it sets** — `y` is a horizontal rule between
stacked rows, `x` a vertical one between side-by-side columns. Same convention as `drop-line.ts`.
Read the other way, a vertical dotted rule tiles across its own 3px width and paints one clipped dot.

**Why not `currentColor`.** On a pseudo, `bg-current` resolves against the host's `color` — near-black
— so it would need a paired `after:text-border-secondary`, filing a _border_ role into the `text-*`
family (the mis-file AGENTS §7 exists to prevent). The repo has already ruled against `bg-current`
twice on the same grounds (`date-picker/shared.ts`, `Tree`'s guide dot).

### The invariant: all three properties, or none

A rule site sets `--rule-image` **and** `--rule-size` **and** `--rule` together. All three inherit, so
a `dot` header inside a `line` panel would otherwise leak `5px 3px` into every descendant rule. That
is why `RULE_TEXTURE.line` spells `[--rule-size:auto]` explicitly rather than leaning on the reader's
fallback, and why `rulePaint()` always emits a tone.

### `rule.ts` owns the paint, never the placement

A connector's offsets, a pseudo's `absolute inset-x-0`, a separator's margins — all stay the host's.
Same boundary `src/lib/drop-line.ts` draws and justifies.

---

## 3. A border cannot be textured

A texture is a `background-image`. Two consequences that decide most of the register below:

1. **A gradient cannot follow a border-radius and cannot turn a corner.** Anything that traces a
   _perimeter_ or an _L_ is permanently ineligible for `dot`/`dashed` — not by policy, by CSS.
2. **A `box-shadow` has no image at all**, so a shadow standing in for a line can never be textured.

Where a rule genuinely needs a texture and is currently a border, the fix is **not** to delete the
border — a pseudo takes no layout height, and panel/table rhythm is measured against a real 1px.
Keep the border box and make it transparent:

```
"relative border-b border-transparent  after:absolute after:inset-x-0 after:-bottom-px after:h-px"
```

An absolutely-positioned pseudo is placed against the **padding** box, so `-bottom-px` + `h-px` lands
exactly in the border strip. Verified: with `dividers="line"` the header computes
`border-bottom: 1px solid rgba(0,0,0,0)` and an `::after` of `height: 1px; bottom: -1px`, painting the
same `oklch(0.922)` the border used to — pixel-identical to what it replaced.

**That recipe is `ruleEdge(texture, edge, tone?)`, not a string to retype.** It takes any of the four
edges and returns `""` for `"none"`, so a component passes its prop straight through:

```tsx
cn("flex items-center px-4 py-3", ruleEdge(dividers, "bottom"));
```

Six components share it — `panel.tsx` (for Card / Dialog / AlertDialog / Drawer / Popover),
`DropdownMenu`, `Table`, `Table`'s toolbar and card stack, and `HeaderNavigation`. It was worked out
inside `panel.tsx` and moved out the moment the second consumer appeared. `dot` gets its own offset
there (`-2px`, not `-1px`) because its box is 3px: centred on the same axis a 1px rule occupies.

---

## 4. The register — every rule in the library

### In the system

| Site                                                          | Shape | Notes                                                                                                                                      |
| ------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `Separator`                                                   | (a)   | The public face.                                                                                                                           |
| `SidebarNavigation` — collapsed-group `<hr>`, separator row   | (a)   | Both `<Separator render={<hr />}>`; an `<hr>` is the right element for a thematic break.                                                   |
| `DropdownMenu` — `Menu.Separator`                             | (a)   | Keeps Base UI's **menu-scoped** part (only items/groups/separators may live in `role="menu"`) and takes the paint only.                    |
| `Dropzone`/`FileList` — meta tick                             | (a)   | Vertical, `tone="strong"`, `decorative`.                                                                                                   |
| `Pagination` — metadata rule                                  | (a)   | Vertical, `decorative`, tier-gated by `className`.                                                                                         |
| `Card`/`Dialog`/`AlertDialog`/`Drawer`/`Popover` — `dividers` | (b)   | Via `src/lib/panel.tsx`; transparent border box + `::after`.                                                                               |
| `ProgressSteps` — `connector`                                 | (c)   | The one host where all three textures read at full strength (a 2px bar, not a hairline — 3px for `dot`, per `CONNECTOR_WEIGHT`).           |
| `DropdownMenu` — `dividers`                                   | (b)   | The seams under `header` / above `footer`. Same prop name and type as a panel's, because it is the same band seam.                         |
| `Table` — `dividers`                                          | (b)   | The CHROME bands: toolbar, header band, pagination footer, and the card stack's own bands. **Not** the body rows — those stay `treatment`. |
| `HeaderNavigation` — `dividers`                               | (b)   | The bar's bottom seam and the tier-1/tier-2 seam. Was a `divider?: boolean`; now the shared union.                                         |
| `jz-prose` — the authored `<hr>`                              | (a)   | **Retyped in CSS, and the only member that is.** See below.                                                                                |

### Deliberately NOT in the system

| Site                                                                                                                            | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tabs baseline** — `Tabs.tsx` `shadow-[inset_…]`                                                                               | A `box-shadow` has no image, so it is untexturable. A `::after` _would_ fit inside the clip box but paints after the last child, covering `Tabs.Indicator`. Its own comment records why a real `border-b` is wrong (it sits below the clip box, so the indicator can't cover it). A dotted tab baseline is not a thing.                                                                                                                                                                                                                                                                                                                                                                                           |
| **Calendar grid** — `GRID_LINE` / `GRID_LINE_SUBTLE` (~15 sites), `ALL_DAY_ROW`, `NOW_LINE`                                     | A _tessellation_ of collapsing shared cell edges, not a divider. Texturing means a pseudo per cell, and dotted grid lines are a different visual language. `NOW_LINE` is a value indicator (the drop-cursor category). **`ALL_DAY_ROW` is the one judgement call here:** it IS a band seam, but it is the grid's own top boundary — texturing it while the ~15 hour lines below stayed solid would read as a rendering fault, not a choice. So Calendar gets no `dividers` prop, and this line keeps the grid's token.                                                                                                                                                                                            |
| **Tree guides** — `GUIDE_ELBOW` / `GUIDE_RULE` / `GUIDE_STUB`                                                                   | `GUIDE_ELBOW` is a `rounded-bl-md border-b border-l` **L with a curve** — a gradient cannot draw it, so a dashed Tree guide could never match its own `line` mode. `Tree.test-d.tsx` keeps `guide="dashed"` as a `@ts-expect-error`; that is the reason.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **SidebarNavigation `NEST.line`**                                                                                               | Its `pl-[calc(0.5rem+1px)]` pays for the border explicitly; the comment there records the 2px-per-level stagger that returns without it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Surface edges** — Drawer `SIDE_EDGE`, Card's ring, SidebarNavigation's column `border-r`, Dropzone's ring                     | Perimeters, not dividers. Drawer's own comment already calls it a boundary.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **`border-dashed` affordances** — `AvatarAddButton`, KanbanBoard's card/column placeholders                                     | Dashed **boxes** on rounded rects and circles. `dashed`-the-texture and `border-dashed`-the-affordance are different things and must never be conflated (AGENTS §9 already names the second).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Table** — `ROW_DIVIDER` / `HEAD_DIVIDER` / `HEAD_DIVIDER_CELL`                                                                | Already pseudo-elements, deliberately (a pseudo takes no layout height). Re-plumbing 1 class into 3 buys identical pixels and zero capability. **`<Table>` must not get a texture prop** — `treatment="divided" \| "striped"` already owns that question, and 200 dotted rules is noise.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Card-list row rules** — `Table`'s `cards.tsx` `divide-y divide-border-secondary`                                              | The card view's BODY row divider, i.e. `treatment`'s territory rather than `dividers`'. `divide-y` is a border on each child, so it cannot carry a texture at all; making it one would mean re-plumbing every `<li>` to a pseudo for zero capability the desktop table's `ROW_DIVIDER` does not also lack.                                                                                                                                                                                                                                                                                                                                                                                                        |
| **Drop cursors** — `src/lib/drop-line.ts` (Tree, KanbanBoard)                                                                   | A drop line is a **cursor**, not a divider: transient, brand-coloured, solid by construction, and its whole job is to advertise where a dragged thing lands. It shares "thin bar" with `rule.ts` and nothing else.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Control-internal segment rules** — `seamlessDivider`, `field/shell.tsx`, `NumberInput`'s stepper, `DatePicker`'s `PresetRail` | Rules inside one control's box, with written placement reasons of their own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Structural band borders** — `KanbanBoard` only                                                                                | Genuinely `texture: line, tone: default` — already correct, just rendered by the mechanism its host requires. **The unification is of the vocabulary, not the mechanism**; converting a border to a pseudo trades 1px of layout for a capability nobody asked for. **Table's bands/toolbar/cards and `HeaderNavigation` used to be listed here and have since been MIGRATED** — both now draw their seams with `ruleEdge()` (`Table.tsx`, `toolbar.tsx`, `cards.tsx`, `HeaderNavigation.tsx`). Leaving them in this row told a future author that two in-system hosts hand-roll their seams, which licenses a third one that `rule:check` cannot see — the gate matches `h-px` + `bg-border-*`, not a `border-b`. |

### The one member painted in CSS — the authored `<hr>`

`@utility jz-prose` paints a `RichTextEditor` document's `<hr>`, and it is the only rule in the
library whose paint is **retyped rather than imported**. That is forced, not sloppy:

- **It cannot import `rule.ts`.** That module is a table of Tailwind CLASS strings; `jz-prose` is a
  stylesheet. There is no expression that reaches one from the other.
- **It cannot live in React instead.** `jz-prose` IS the deliverable — a stored document paints in
  Astro, Go, Hugo, an RSC or plain PHP with zero JavaScript, so a texture that existed only as a
  className would vanish everywhere the editor is not.

So the gradients are written twice, exactly as `sanitize.ts` rewrites `color.ts`'s `CSS_COLOR`, and
they take the same guard: **`hr.test.ts` reads `theme.css` and compares the declarations to
`rulePaint()`'s own cells as source text**, plus the box against `ruleBox()`. Retyped and unchecked is
drift; retyped and compared cannot rot.

Two things this member is allowed that no other rule is, both because it is **authored content**
rather than chrome:

- **A `weight`.** `thick` is otherwise `<Separator>`-only (see §1). A divider a person put in a
  document is a Separator in every sense, and offering "solid vs dotted" without "thin vs thick"
  would be half a vocabulary at the one site where a human is choosing.
- **An arbitrary colour.** A rule's `--rule` is otherwise a structural `tone`. Here it is handed to
  the document's own colour cascade (`hr.jz-color { --rule: var(--jz-color) }`), so an authored rule
  takes the same palette a coloured run does. A **gradient** is still refused — a gradient paints
  through `background-image`, which on a rule is where the texture lives.

The storage is two closed `data-*` sets plus that class, and the reasoning is in
`src/components/rich-text-editor/hr.ts`.

---

## 5. Enforcement

`pnpm rule:check` (`scripts/check-rules.mjs`, in the **FAST** suite):

1. **No hand-rolled hairline.** A `h-px`/`w-px` beside a `bg-border-*` in `src/components/**` must go
   through the shared paint — or carry an annotated `EXCEPTIONS` entry.
2. **`border-dotted` is banned outright**, and a single-edge `border-dashed` must be annotated
   `/* rule-ok: <reason> */`. Perimeter affordances (a `rounded-*` box) pass untouched.
3. **Self-test:** `theme.css` must still declare both `@utility rule-y` and `rule-x`. A rename would
   otherwise blank every rule in the library silently — a class naming a non-existent utility emits
   nothing and fails no other gate.

Plus `src/lib/rule.test.ts`, which asserts every table cell is a **complete literal** (Tailwind's JIT
scans source text, so a class built from fragments compiles to nothing — silently) and that every
texture sets both of its properties.
