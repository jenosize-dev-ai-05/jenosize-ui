# Callout

> The full-panel state block — the final, intended UI for a region that has no content.

- **Status:** ready
- **Primitive:** none (pure styled composition over `Button`) — a state panel has no behaviour to borrow.
- **Import:** `import { Callout } from "jenosize-ui"`
- **Peer deps:** none extra

## Anatomy

```
<Callout>
 ├─ icon container   (aria-hidden — one raised rounded square; `color` tints the glyph inside it)
 │   …or illustration (aria-hidden — the page-scale drawing; `icon` XOR `illustration`, and no `color`)
 ├─ title            (the headline)
 ├─ description      (one line: what would put content here)
 └─ actions[]        (bounded label + onClick/href rows, each with an optional `leading` node)
```

One shape covers four situations that look identical and read differently:

| Situation                       | Tone                | Typical action       |
| ------------------------------- | ------------------- | -------------------- |
| Nothing matched a search/filter | `neutral`           | Clear filters        |
| No data yet (onboarding)        | `neutral` / `brand` | Create the first one |
| The request failed              | `error`             | Try again            |
| You are offline                 | `warning`           | Refresh              |

> **Naming.** `Callout` is the **full-panel** block. The _inline_ banner or alert (a form-level
> notice, a docs admonition) is a different component, and it exists:
> [`InlineBanner`](./inline-banner.md). Do not overload this one. Keep the distinction — it is the
> reason both ship: a `Callout` stands IN for content that is absent, so it centres everything and
> scales up to a page; an `InlineBanner` sits BESIDE content that is present, so it is one
> left-aligned tinted strip at one size.

## Usage

```tsx
import { Callout } from "jenosize-ui";

<Callout
  icon={<InboxIcon />}
  title="No approvals waiting"
  description="New requests will show up here."
  actions={[{ label: "Refresh", onClick: refetch, variant: "primary" }]}
/>;
```

## Props

### `Callout`

| Prop           | Type                                                                                                                               | Default     | Description                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------- |
| `title`        | `React.ReactNode`                                                                                                                  | —           | The headline. Say what is true, not what is missing — "No approvals waiting" beats "Empty".         |
| `description`  | `React.ReactNode`                                                                                                                  | —           | One line explaining what would put content here, or what to do next.                                |
| `icon`         | `React.ReactNode`                                                                                                                  | —           | A glyph, shown in the icon container. Sized and tinted by the component. Excludes `illustration`.   |
| `illustration` | `"box" \| "cloud" \| "credit-card" \| "documents"`                                                                                 | —           | A page-scale drawing instead of a glyph. Takes the block's own `size`. Excludes `icon` AND `color`. |
| `color`        | `SemanticColor`                                                                                                                    | `"neutral"` | Tints the icon container's GLYPH. Available only beside `icon`.                                     |
| `size`         | `"sm" \| "md" \| "lg"`                                                                                                             | `"md"`      | `sm` inside a card, `md` the default, `lg` for a full page. Scales the action buttons too.          |
| `actions`      | `readonly { label: string; onClick?: () => void; href?: string; leading?: React.ReactNode; variant?: "primary" \| "secondary" }[]` | —           | Bounded action rows. Deliberately not a node slot.                                                  |
| `className`    | `string`                                                                                                                           | —           | Layout/spacing only, merged via `cn()`. Never restyles internals.                                   |

## Variants

- **`color`** — `neutral` (**default**) · `brand` · `success` · `warning` · `error` · `info`.
  Reaches **only** the icon container; the copy stays neutral so the message, not the colour,
  carries the meaning. Inside that container it reaches **only the glyph** — the box itself is
  **one treatment for every colour**: Untitled UI's `FeaturedIcon` **`modern`**, a raised rounded
  square (`bg-primary_alt` + `shadow-skeuomorphic` + a hairline `ring-primary`). The shape is
  **not** a function of `color`. It was once — `neutral` took this box and the five colours took a
  soft tinted circle — and two silhouettes in one six-cell colour grid read as two different kinds of
  object. UUI ships no soft-wash-on-square theme (`light` is the circle, `modern` the square), so
  unifying on the square means unifying on `modern`, where colour lands on the glyph.

  Two deliberate value-level deviations from the reference (AGENTS §8 — port the values, keep our
  tokens, never fork the axis):
  - **`bg-primary_alt`, not UUI's `bg-primary`** (= our `bg-primary`). A Callout usually sits ON a `bg`
    surface, and in dark an equal fill plus an invisible black shadow left the box merely outlined.
  - **the glyph runs on the shared `FG` axis** (`src/lib/color.ts`, -700 light / -300 dark) rather
    than UUI's -600/-500. `FG.error` is already error-600, i.e. 1:1; `neutral` is
    `text-secondary` (gray-700/300), which IS UUI `modern`'s gray.

- **`size`** — `sm` · **`md`** · `lg`. Scales padding, the icon container, the title/description type
  ramp, **and the action buttons** (`sm`→`sm`, `md`→`md`, `lg`→`lg`) together. The container's radius
  follows its **box size**, 1:1 with UUI `modern` — `rounded-lg`/`lg`/`xl` (8/10/12px) at 40/48/56px.

## States

The component has no interactive state of its own. Its `actions` are `Button`s and carry the
button hover / focus-visible / active / disabled treatments unchanged.

## Tokens used

- `bg-primary_alt` · `shadow-skeuomorphic` · `ring-primary` (the icon container, for **every**
  tone — the `secondary` `Button` box, on the lifting surface rather than `bg`: a Callout usually
  sits ON a `bg` surface, and in dark an equal fill under an invisible black shadow left the box
  merely outlined)
- `text-fg-*` (the icon glyph, via `FG`) · `text-secondary` (the `neutral` glyph)
- `text-primary` (title) · `text-tertiary` (description)

## Accessibility

- The icon container is `aria-hidden` — it is the component's **own** chrome, not a caller slot, so
  it does not go through `<Slot>` and the title carries the accessible message.
- `title` and `description` are plain text; the block is not a landmark and announces in document
  order. Inside a `<Table>` it renders in a `colSpan` cell so the table structure stays valid.
- Actions are real `<button>` / `<a>` elements, reachable and labelled by their text.

## Fixed by design (what we deliberately do NOT expose)

- **No `children`.** The content is `title` / `description` / `icon` / `actions` — a state panel is
  not a layout surface.
- **`actions` is a bounded array, not a node slot** — same reasoning as `Select`'s `actions`. Its
  `leading` field is a bounded node **inside** that array, handed straight to the `Button`'s own
  slot; `Callout` never renders it, so the caller keeps its size and its a11y semantics.
- **No `iconTreatment` prop.** There is exactly **one** container treatment, so there is nothing for
  a prop to pick. (Untitled UI's `FeaturedIcon` ships the axis as a `theme` prop with six members —
  `light` · `gradient` · `dark` · `modern` · `modern-neue` · `outline`. We take `modern` and stop:
  an empty state is not a place to spend a styling choice, and six themes × six tones is thirty-six
  cells nobody audits. Note `modern` carries real per-colour classes for all five of its colours;
  only `modern-neue` leaves them empty.)
- **`icon` and `illustration` are ONE choice, spelled as an exclusive union.** There is one slot
  above the title and only one thing can occupy it, so `<Callout icon={…} illustration="cloud" />`
  does not compile (each prop is `never` in the other's branch — same move as `AtLeastOne` in
  `src/lib/at-least-one.ts`). A component that can be handed a contradiction ends up shipping a
  dev-warn to police a state the TYPE invented (AGENTS §4); here there is nothing to warn about.
  They are not collapsible into one prop: `icon` is a caller-supplied NODE, `illustration` a member
  of a closed set we author, and a `ReactNode | IllustrationType` union would swallow the union
  whole (a string is a valid `ReactNode`) and take the autocomplete with it.
- **`color` rides in that union too, and only on the icon side.** Its one job is tinting the glyph,
  and an illustration has no colour axis at all (see `docs/components/illustration.md`: a drawing is
  not a status signal, so a coloured ramp was shipped and then reverted). Under `illustration` there
  is nothing for it to colour, so `<Callout illustration="cloud" color="error" />` does not compile —
  the same rule, applied to the same union, rather than a prop that sits there doing nothing.
- No decorative background patterns, avatar rings, marquee grids, or file-type icons (Untitled UI
  ships these alongside the illustration as onboarding flourish; only the illustration is a state
  primitive). See `docs/components/illustration.md` for what the drawing does and does not offer.
- No `as` / polymorphism.
- **Seamless: no.** A full-panel block is never placed inside another control's slot, so there is
  no host box to take anything from.

## Do / Don't

- ✅ Distinguish "no data" from "nothing matched" — only the second can offer "Clear filters".
- ✅ Give a next step when one exists; an empty state with no way forward is a dead end.
- ✅ Reach for `illustration` at page scale (a first run, a 404, a whole empty tab) and `icon`
  inside a card or a table body, where a drawing out-shouts the surrounding UI.
- ❌ Don't use it for an inline banner or a form-level error — that is [`InlineBanner`](./inline-banner.md).
- ❌ Don't put a form, a table, or arbitrary JSX in it.
