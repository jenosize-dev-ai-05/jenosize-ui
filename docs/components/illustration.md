# Illustration

> The large, wordless drawing at the top of a state block — the page-scale alternative to a glyph.

- **Status:** ready
- **Primitive:** none (inline SVG artwork) — a drawing has no behaviour to borrow.
- **Import:** `import { Illustration } from "jenosize-ui"`
- **Peer deps:** none extra

## Anatomy

```
<Illustration>
 └─ box (aria-hidden, sized per type × size, binds --art-1…--art-4 — the whole palette)
     └─ <svg>   the drawing — fills read the four variables, hairlines read `border-alt`
```

Four drawings, and deliberately only four:

| Type          | What it says                           | Typical Callout                        |
| ------------- | -------------------------------------- | -------------------------------------- |
| `cloud`       | Nothing matched / you are offline      | "No results", "Can't reach the server" |
| `box`         | Nothing here yet — put something in it | "No projects", "Drop a file to upload" |
| `documents`   | No records / no files                  | "No invoices yet"                      |
| `credit-card` | Billing, payment, no method on file    | "No payment method"                    |

> **Illustration vs icon.** A `Callout`'s `icon` says "this region is empty"; an illustration says it
> at page scale. Use the drawing on a first-run screen, a 404 body, or a whole-page empty state.
> Keep the glyph inside a card or a table body, where artwork out-shouts the surrounding UI.

## Usage

```tsx
import { Callout, Illustration } from "jenosize-ui";

// Inside a state block — the Callout hands over its own size.
<Callout illustration="cloud" title="No results" description="Try a different search." />;

// Standalone — a 404 body, an onboarding step.
<Illustration type="documents" size="lg" />;
```

## Props

### `Illustration`

| Prop        | Type                                               | Default | Description                                                       |
| ----------- | -------------------------------------------------- | ------- | ----------------------------------------------------------------- |
| `type`      | `"box" \| "cloud" \| "credit-card" \| "documents"` | —       | Which drawing.                                                    |
| `size`      | `"sm" \| "md" \| "lg"`                             | `"md"`  | The drawing's own box. Each step is separately drawn, not scaled. |
| `className` | `string`                                           | —       | Layout/spacing only, merged via `cn()`. Never restyles internals. |

## Variants

- **`type`** — `box` · `cloud` · `credit-card` · `documents`. Each has its own aspect ratio; they are
  not one ladder, and the confetti sits at hand-placed offsets that only hold at those proportions.
- **`size`** — `sm` · **`md`** · `lg`. **Separately drawn, not scaled:** `sm` has a smaller viewBox,
  fewer confetti dots, and tighter shadow radii than `lg`. Inside a `<Callout>` this maps straight
  off the block's own `size` (`sm`→`sm`, `md`→`md`, `lg`→`lg`), so the drawing grows with the block.
- **No tone axis, by design.** The drawing is always the reference gray. The artwork carries no
  colour of its own — it paints from `--art-1`…`--art-4`, bound once in `Illustration.tsx` to the
  four `--color-illustration-gray-*` stops, which is what makes the dark flip a four-line edit
  rather than four re-drawn files. See _Fixed by design_ for why there is no `tone`.

## States

The component has no interactive state. It renders identically at rest, on hover, and on focus —
nothing about it is focusable.

## Tokens used

- `--color-illustration-gray-{1,2,3,4}` — the four opaque fill steps, bound to `--art-1`…`--art-4`.
  Step 1 is the lit face, 2 the backdrop disc and confetti, 3 the shaded face, 4 the deepest detail
  (a card's chip, a text rule). Gray is the only family: there is no tone axis.
- `border-alt` — every hairline (`stroke` and, on `cloud` `lg`, `fill`). Not toned: an edge is an edge.

**Why a dedicated ramp and not `utility-gray-*`, which inverts the same way.** Two reasons: that
layer is the badge WASH and is translucent in dark, while a drawing cannot be — its shapes overlap
(a box's front face over its side face, over the backdrop disc), so a translucent fill lets the
layer beneath show through and the object stops reading as solid. And it carries only three steps
where a drawing needs four. See the comment block in `src/styles/theme.css`.

## Accessibility

- The root is **always `aria-hidden="true"`** and there is no `alt` / `label` prop. The drawing is
  decoration; the heading beside it carries the message — the same rule as a component's own fixed
  glyph (AGENTS §4). Nothing inside is focusable and no `<title>` is emitted.
- Every `<filter>` / `<linearGradient>` / `<mask>` id is namespaced per render via `useId()`. SVG ids
  are document-global, so two of the same drawing on one page would otherwise share a filter — which
  is exactly what the reference does, and what its own gallery collides on.

## Fixed by design (what we deliberately do NOT expose)

- **No `children` / overlay badge.** The source renders a frosted circular badge over the artwork
  holding a default glyph. Dropped: `Callout` cannot supply one (`icon` and `illustration` are
  mutually exclusive), and a hardcoded default glyph is an opinion the caller can't change. **This is
  the one deviation from a pixel-exact port.**
- **No `tone`.** The drawing is always gray, as the source is. A coloured ramp shipped here briefly
  and was reverted: a drawing is not a status signal — the tone belongs to the copy and the actions
  beside it, and a red cloud says the same thing twice. `Callout` therefore excludes `tone` from its
  illustration branch at the type level, rather than accepting a prop with nothing to colour
  (AGENTS §4).
- **No custom artwork.** `type` is a closed union of drawings we author, not a node slot. Artwork is
  authored, not composed — a caller passing arbitrary SVG would get none of the size system.
- **No `alt`.** See Accessibility: naming it would announce decoration.
- **No dark-specific drawing.** One drawing reads in both themes because the ramp inverts
  (50/100/200/300 ↔ 900/800/700/600). The one thing that does not adapt is the SVG drop-shadow
  filter, whose tint is a hardcoded near-black and so goes invisible in dark — the same trade
  `bg-raised` documents. The shape still reads from its own fills.
- **No `size="xl"`.** The source ships three drawings per type; a fourth step would have to be
  invented, not ported.
- No `as` / polymorphism. **Seamless: no** — it is never placed inside another control's slot.

## Do / Don't

- ✅ Use it for page-scale emptiness — a first run, a 404, a whole-tab blank state.
- ✅ Let `<Callout illustration=…>` drive the size; it already maps its own ladder across.
- ❌ Don't put a drawing inside a table body or a card-sized panel — that is what `icon` is for.
- ❌ Don't reach for a drawing to signal a failure. Colour is what says "this broke", and a drawing
  has none — that is `<Callout icon={…} tone="error">`.
