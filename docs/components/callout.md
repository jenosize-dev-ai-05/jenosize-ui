# Callout

> The full-panel state block — the final, intended UI for a region that has no content.

- **Status:** ready
- **Primitive:** none (pure styled composition over `Button`) — a state panel has no behaviour to borrow.
- **Import:** `import { Callout } from "jenosizeui"`
- **Peer deps:** none extra

## Anatomy

```
<Callout>
 ├─ icon container   (aria-hidden — raised square on `neutral`, tone-tinted circle otherwise)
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

> **Naming.** `Callout` is the **full-panel** block. A future _inline_ banner or alert (a form-level
> notice, a docs admonition) is a different component and must take a different name — `Banner` or
> `Notice`. Do not overload this one.

## Usage

```tsx
import { Callout } from "jenosizeui";

<Callout
  icon={<InboxIcon />}
  title="No approvals waiting"
  description="New requests will show up here."
  actions={[{ label: "Refresh", onClick: refetch, variant: "primary" }]}
/>;
```

## Props

### `Callout`

| Prop          | Type                                                                                                                               | Default     | Description                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `title`       | `React.ReactNode`                                                                                                                  | —           | The headline. Say what is true, not what is missing — "No approvals waiting" beats "Empty". |
| `description` | `React.ReactNode`                                                                                                                  | —           | One line explaining what would put content here, or what to do next.                        |
| `icon`        | `React.ReactNode`                                                                                                                  | —           | A glyph, shown in the icon container. Sized by the component.                               |
| `tone`        | `SemanticColor`                                                                                                                    | `"neutral"` | Drives the icon container's treatment AND its tint.                                         |
| `size`        | `"sm" \| "md" \| "lg"`                                                                                                             | `"md"`      | `sm` inside a card, `md` the default, `lg` for a full page. Scales the action buttons too.  |
| `actions`     | `readonly { label: string; onClick?: () => void; href?: string; leading?: React.ReactNode; variant?: "primary" \| "secondary" }[]` | —           | Bounded action rows. Deliberately not a node slot.                                          |
| `className`   | `string`                                                                                                                           | —           | Layout/spacing only, merged via `cn()`. Never restyles internals.                           |

## Variants

- **`tone`** — `neutral` (**default**) · `brand` · `success` · `warning` · `error` · `info`.
  Reaches **only** the icon container; the copy stays neutral so the message, not the colour,
  carries the meaning. It picks the container's **treatment** as well as its tint:
  - **`neutral` → a raised rounded square** (`bg-bg-raised` + `shadow-skeuomorphic` + a hairline ring
    — `Button`'s `secondary` box, the house's one raised-neutral surface). A tone with no colour to
    carry carries **elevation** instead; a flat gray disc reads as a hole.
  - **every colour → the soft tinted circle** (`SUBTLE` fill + `FG` glyph from `src/lib/color.ts`),
    where the wash itself is the signal.
- **`size`** — `sm` · **`md`** · `lg`. Scales padding, the icon container, the title/description type
  ramp, **and the action buttons** (`sm`→`sm`, `md`→`md`, `lg`→`lg`) together.

## States

The component has no interactive state of its own. Its `actions` are `Button`s and carry the
button hover / focus-visible / active / disabled treatments unchanged.

## Tokens used

- `bg-bg-*-soft` / `bg-bg-muted` (coloured icon container fill, via `SUBTLE`)
- `text-fg-*` (icon glyph, via `FG`)
- `bg-bg-raised` · `shadow-skeuomorphic` · `ring-border-strong` · `text-fg-secondary` (the raised
  `neutral` container — the `secondary` `Button` box, on the lifting surface rather than `bg`:
  a Callout usually sits ON a `bg` surface, and in dark an equal fill under an invisible black
  shadow left the box merely outlined)
- `text-fg` (title) · `text-fg-muted` (description)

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
- **No `iconTreatment` prop.** Elevation and colour are alternatives, not axes — a raised container
  has nowhere for a tone to land. A prop could spell `raised` + `error`, and would then owe a
  dev-warn to police a state the type invented (AGENTS §4). Deriving it from `tone` makes the
  contradiction unspellable. (Untitled UI's `FeaturedIcon` ships the prop, and its `modern` /
  `modern-neue` themes carry **empty class strings for every colour but gray** — the same
  conclusion, reached after the fact.)
- No decorative background patterns, avatar rings, or marquee grids (Untitled UI ships these as
  onboarding flourish; they are not a state primitive).
- No `as` / polymorphism.
- **Seamless: no.** A full-panel block is never placed inside another control's slot, so there is
  no host box to take anything from.

## Do / Don't

- ✅ Distinguish "no data" from "nothing matched" — only the second can offer "Clear filters".
- ✅ Give a next step when one exists; an empty state with no way forward is a dead end.
- ❌ Don't use it for an inline banner or a form-level error — that is a different component.
- ❌ Don't put a form, a table, or arbitrary JSX in it.
