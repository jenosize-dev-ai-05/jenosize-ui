# Pagination

> Page navigation for a table, a card grid, or any paged list — responsive to its container, not the viewport.

- **Status:** ready
- **Primitive:** none — paging is a handful of buttons and a number, all rendered here (the arrows
  were `ButtonUtility`s until `color` needed to reach them; see **States**).
- **Import:** `import { Pagination } from "jenosize-ui"`
- **Peer deps:** none extra

## Anatomy

```
<Pagination>
 ├─ metadata (left), hairline-separated
 │   ├─ "Page [3] of 24"      (@[46rem] and wider, with `goto`)
 │   │  │                     ← a rule appears only BETWEEN two present members,
 │   ├─ rows-per-page select  (@[30rem] and wider)     at the LATER of their tiers
 │   │  │
 │   └─ total readout         (@[42rem] and wider)
 └─ controls (right)                                    ← 6px between these members
     ├─ first / previous          — boxed, 4px apart
     ├─ number strip + ellipsis   (@[46rem] and wider) — bare, 2px apart
     ├─ "Page [3] of 24"          (below @[46rem], or always in compact)
     └─ next / last               — boxed, 4px apart
```

**Container queries, not viewport breakpoints.** The footer usually sits inside a card whose width
has nothing to do with the window — a table beside a sidebar is narrow on a wide screen. A viewport
breakpoint gets that backwards.

**The separators are derived, not placed.** Every metadata member is optional and each appears at its
own tier, so a hand-written rule would have to answer "is something on both sides of me?" across
eight combinations. The row is built as a list and the rules are interleaved, each taking the later
tier of the pair it sits between — so a rule with nothing beside it is unspellable.

## Usage

```tsx
import { Pagination } from "jenosize-ui";

const [page, setPage] = useState(1);

<Pagination page={page} pageCount={24} onPageChange={setPage} pageSize={10} onPageSizeChange={setPageSize} totalItems={240} />;
```

`<Table pagination>` renders one in its card footer, wired to `useTable` — you rarely place it by
hand for a table. Use it directly for a card grid or a list.

## Props

### `Pagination`

| Prop               | Type                                        | Default             | Description                                                                                                                                         |
| ------------------ | ------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page`             | `number`                                    | —                   | The current page, **1-based**.                                                                                                                      |
| `pageCount`        | `number`                                    | —                   | Total number of pages. Floored at 1.                                                                                                                |
| `onPageChange`     | `(page: number) => void`                    | —                   | Fires with the clamped target page.                                                                                                                 |
| `pageSize`         | `number`                                    | —                   | Rows per page. Renders the select when paired with `onPageSizeChange`.                                                                              |
| `pageSizeOptions`  | `readonly number[]`                         | `[10, 25, 50, 100]` | The steps offered in the rows-per-page select.                                                                                                      |
| `onPageSizeChange` | `(size: number) => void`                    | —                   | Fires with the chosen page size.                                                                                                                    |
| `totalItems`       | `number`                                    | —                   | Renders the "240 results" readout.                                                                                                                  |
| `variant`          | `"numbered" \| "compact" \| "minimal"`      | `"numbered"`        | Full strip · arrows plus "Page X of Y" · arrows only.                                                                                               |
| `align`            | `"start" \| "center" \| "end" \| "between"` | `"between"`         | Horizontal distribution.                                                                                                                            |
| `color`            | `"brand" \| "neutral"`                      | `"brand"`           | Tints the whole strip — current-page fill plus every hover, arrows included.                                                                        |
| `goto`             | `boolean`                                   | `false`             | Turns the page readout into an editable jump field. Independent of `variant`.                                                                       |
| `siblingCount`     | `number`                                    | `1`                 | Pages shown either side of the current one. Window width is `siblingCount * 2 + 5`.                                                                 |
| `disabled`         | `boolean`                                   | `false`             | Disables every control (used while a table is loading).                                                                                             |
| `labels`           | `PaginationLabels`                          | —                   | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`. |
| `className`        | `string`                                    | —                   | Layout/spacing only, merged via `cn()`.                                                                                                             |

## Variants

- **`variant`** — **`numbered`** (full strip + first/last) · `compact` (arrows + "Page X of Y",
  no strip) · `minimal` (arrows only).
- **`align`** — `start` · `center` · `end` · **`between`**. `between` is what a card footer wants:
  metadata left, controls right.
- **`color`** — **`brand`** · `neutral`. ONE table for the current page's fill AND the hover state
  of every number, arrow and first/last button — `color` can never tint half the control. Two
  members, not the library's six `SemanticColor` tones: a page strip is navigation, so
  `success`/`warning`/`error` would state a condition it cannot have. Same pair and default as
  `SidebarNavigation`'s `accent`.
- **`goto`** — `false` by default. An **independent** boolean, not a variant member: it answers
  "can I type a page number?", not "how is the strip shaped". `numbered` keeps its strip and gains
  the field at every tier · `compact` swaps its static number for the field · `minimal` renders the
  bare field with no words. Without it, `numbered`'s narrow tier reads exactly like `compact`.
  At the strip tier the field **leads the metadata row** as `Page [3] of 24` (its own accessible name
  stays "Go to page"); below that tier the same words sit between the arrows instead, so exactly one
  copy is ever visible.

## States

| State           | Treatment                                                                                                                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| current page    | `bg-brand-primary` + `text-brand-secondary` + `aria-current="page"`                                                                                                                           |
| arrow (rest)    | the house outlined-control box — `bg-primary` + `shadow-skeuomorphic` + `ring-1 ring-inset ring-primary`, the same recipe as `Button` `secondary`                                             |
| hover           | idle takes the translucent `bg-ghost-hover` wash in **both** tones, tinting the text (`text-brand-secondary` / `text-secondary`); the current page darkens one step and never reverts to gray |
| focus-visible   | 2px `outline-focus-ring` at `offset-2`, raised `z-index` so it is never clipped                                                                                                               |
| disabled (ends) | `opacity-50` + `shadow-xs` (the skeuomorphic falls flat), **disabled not hidden** — hiding would reflow the strip                                                                             |

**Only the four arrows are boxed** — the numbers stay bare. They are different kinds of thing: a
number is a value you pick, an arrow is a control you press. The box is a **ring, never a border**: a
border adds to the box, and the strip's whole promise is that every square measures the same 36px so
the arrows do not move as you page. It is also **rest-state only** — every other spelling of that
recipe in the library carries `hover:bg-secondary`, which would collapse the tone's wash and take
`color` away from the arrows, which is exactly why they stopped being `ButtonUtility`s.

**The soft fill is the current page's alone.** `brand`'s idle hover used to be `bg-brand-primary` —
byte-identical to the current page's resting look — so pointing at any number painted "you are here"
and two identical chips showed at once. A hover previews; it does not impersonate. So `color` moves
the hover's **text** (`text-brand-secondary`) and both tones share the ghost wash, which is the right fill
for an idle square anyway: it has no fill at rest, so its wash must step off an unknown host.

**Spacing grows with the distance between neighbours** — 2px inside the strip (bare ↔ bare), 4px
between two arrows (boxed ↔ boxed), 6px across the boundary. One flat gap was wrong at both ends: it
left two 36px ringed arrows reading as a single double-box, with a focus outline (which sits 2–4px
outside the square) overlapping the box beside it, while the bare numbers never needed more than 2px.
The three values live on three nested flex boxes, one gap each — never an `mx-*` faking a wider gap.

## Tokens used

- `bg-primary` (fields, the arrow box) · `bg-ghost-hover` (the idle hover fill in **both** tones — translucent, so it steps off whatever the pager sits on) · `bg-tertiary` (a neutral current page) · `bg-brand-primary` / `bg-utility-brand-100` (current page)
- `text-primary` · `text-tertiary` · `text-fg-quaternary` · `text-secondary` · `text-brand-secondary`
- `ring-secondary` (field hairlines) · `ring-primary` + `shadow-skeuomorphic` (the arrow box) · `bg-border-secondary` (the metadata separators) · `outline-focus-ring` (focus)

## Accessibility

- Rendered as `<nav aria-label="Pagination">`.
- The current page carries `aria-current="page"`; every page button is labelled `Page N`.
- Arrows are labelled First / Previous / Next / Last, not left to their glyphs.
- The ellipsis is `aria-hidden` — it is a spacer, not a destination. So are the metadata separators:
  they are a visual rule, and a screen reader already has the members as separate elements.
- The go-to-page field is a labelled textbox that commits on Enter or blur. Its accessible name stays
  **"Go to page"** even where the visible words read `Page [3] of 24` — the name says what the field
  does, and it still contains the visible label, so _Label in Name_ holds.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts** — no `Pagination.Item` / `.Prev` / `.Ellipsis`. The window is computed, not
  authored.
- **No dot / line (carousel) variants.** Those are a carousel indicator, not page navigation.
- No `as` / polymorphism, no per-internal `className` hooks.
- Out-of-range input is **clamped, never rejected** — an error message for "you typed a letter in a
  page box" is noise.
- **Seamless: no.** It is a standalone footer control, never placed inside an `<Input>` add-on.

## Do / Don't

- ✅ Let `useTable` own the state and spread it in, so the page-reset and clamp invariants apply.
- ✅ Use `compact` when the container is genuinely narrow and a strip would never show anyway.
- ❌ Don't hide the disabled end arrows — the strip will jump every time you reach an edge.
- ❌ Don't feed it a `page` you have not clamped; it will clamp, but the mismatch will confuse your
  own state.
