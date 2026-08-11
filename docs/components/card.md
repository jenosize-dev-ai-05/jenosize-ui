# Card

> The in-flow panel surface — one recipe for every bordered/rounded box that sits in the document flow.

- **Status:** ready
- **Primitive:** none (pure styled `<div>`) — a surface has no behaviour to borrow.
- **Import:** `import { Card } from "jenosize-ui"`
- **Peer deps:** none extra

## Anatomy

```
<Card>
 ├─ header                        (rendered only when any of the four is set)
 │   ├─ leading                   (caller node — <Avatar>, icon)
 │   ├─ title                     (the headline; pass a heading element for outline semantics)
 │   ├─ description               (one supporting line)
 │   └─ trailing                  (caller node — <Badge>, menu trigger, action)
 ├─ children                      (the body)
 └─ footer                        (the action row)
```

**Two layout modes, decided by whether any chrome is present.**

| Chrome                                                     | The Card is…                                                                                                         |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| none — `children` only                                     | **purely a box.** It imposes no `display` and no `gap`, so the caller's layout `className` governs children directly |
| any of `title`/`description`/`leading`/`trailing`/`footer` | the owner of a `[header][body][footer]` stack and the rhythm between them                                            |

This is why `<Card className="grid gap-6 sm:grid-cols-[1fr_280px]">` works: with no chrome there is
no imposed `flex` for the caller's `grid` to fight.

## Usage

```tsx
import { Badge, Button, Card } from "jenosize-ui";

<Card title="Team plan" description="Billed annually" trailing={<Badge color="success">Active</Badge>} footer={<Button size="sm">Upgrade</Button>}>
  Your workspace has 8 members.
</Card>;
```

A bare surface, and a full-bleed one:

```tsx
<Card padding="lg">…</Card>
<Card padding="none" className="overflow-hidden">{/* a table, a media header */}</Card>
```

## Props

### `Card`

Extends `Omit<React.ComponentPropsWithoutRef<"div">, "title">` — the DOM's `title` is a `string`
tooltip attribute and ours is a `ReactNode`, so it is replaced rather than shadowed.

| Prop          | Type                                                      | Default      | Description                                                                                                                                                                              |
| ------------- | --------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`     | `"outlined" \| "subtle"`                                  | `"outlined"` | Edge + fill — **not** the lift. See [Variants](#variants).                                                                                                                               |
| `shadow`      | `"none" \| "xs" \| "sm" \| "md" \| "lg" \| "xl" \| "2xl"` | `"none"`     | How far the card lifts, over the design system's published scale. Any step but `none` also raises `outlined`'s fill one stop. See [Variants](#variants).                                 |
| `padding`     | `"none" \| "sm" \| "md" \| "lg"`                          | `"md"`       | Inner gutter. `none` hands ALL spacing to the caller — for full-bleed content that must reach the radius.                                                                                |
| `dividers`    | `"line" \| "dot" \| "dashed" \| "none"`                   | `"none"`     | Full-bleed rule between the header and body, and the body and footer, in the library-wide texture vocabulary ([rule-policy](../rule-policy.md)). All three textures draw the same token. |
| `title`       | `React.ReactNode`                                         | —            | The headline. Pass a heading element (`<h3>`) when the card should sit in the document outline.                                                                                          |
| `description` | `React.ReactNode`                                         | —            | One supporting line under the title.                                                                                                                                                     |
| `leading`     | `React.ReactNode`                                         | —            | Leading header node — an `<Avatar>`, an icon. The node keeps its own a11y semantics.                                                                                                     |
| `trailing`    | `React.ReactNode`                                         | —            | Trailing header node — a `<Badge>`, a `<DropdownMenu>` trigger, an action `<Button>`.                                                                                                    |
| `footer`      | `React.ReactNode`                                         | —            | Footer row, below the body.                                                                                                                                                              |
| `className`   | `string`                                                  | —            | Layout/spacing only (width, margin, grid/flex), merged via `cn()`. Never restyles the surface.                                                                                           |
| `children`    | `React.ReactNode`                                         | —            | The body.                                                                                                                                                                                |

## Variants

- **`variant`** — **`outlined`** (default) · `subtle`. Edge + fill, and **the two differ by FILL**,
  at every `shadow` step and in both themes:

  | Value      | Recipe                                        | Use it for                                                                                             |
  | ---------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
  | `outlined` | `bg-primary ring-1 ring-secondary ring-inset` | the ordinary card — flush with the page, and the base a `shadow` lifts (was the `bordered` option row) |
  | `subtle`   | `bg-sunken ring-1 ring-secondary ring-inset`  | a recessed well that reads as background, not as an object (a control panel, a detail block)           |

  |            | light        | dark                          |
  | ---------- | ------------ | ----------------------------- |
  | `outlined` | `#FFF`, flat | gray-950, flush with the page |
  | `subtle`   | neutral-50   | pure black, one stop **down** |

- **`shadow`** — **`none`** (default) · `xs` · `sm` · `md` · `lg` · `xl` · `2xl`. The design system's
  published scale, read straight off `theme.css`'s `--shadow-*` (which match it 1:1 — this prop
  imported no new value, it opened an existing scale to callers). `none` is a real member, not an
  unspellable default: it names the flat state a nested or densely repeated card wants.

  **A step other than `none` also raises `outlined`'s fill one stop, to `bg-primary_alt`** — and that
  is not decoration, it is the only thing that renders in dark:

  |                        | light                                        | dark                                                                         |
  | ---------------------- | -------------------------------------------- | ---------------------------------------------------------------------------- |
  | `outlined` ＋ `none`   | `#FFF`, flat                                 | gray-950, flush with the page                                                |
  | `outlined` ＋ any step | `#FFF` ＋ the shadow — the shadow carries it | neutral-900, one stop **up** — a black shadow is invisible on a dark surface |
  | `subtle` ＋ any step   | neutral-50 ＋ the shadow                     | pure black, unchanged — a well does not lift                                 |

  > **Why does a shadow move the fill at all?** Because a shadow alone is one box drawn twice.
  > `shadow-xs` is `0 1px 2px 0 oklch(0 0 0 / 0.05)`: against white its darkest pixel is `#F2F2F2`,
  > _lighter_ than the card's own `#EAECF0` hairline sitting 1px above it; against dark it composites
  > gray-950 `rgb(12,17,29)` to `rgb(11,16,28)`, a 1/255 step, on a host of the identical color. A
  > lifted and a flat card were indistinguishable in both themes. Every member of the scale is
  > invisible in dark, so the fill step is what carries the lift there.

  > **`subtle` never takes the lifted fill.** It is a well; `bg-primary_alt` would render it as a
  > lifted `outlined` card, which is the same defect from the other direction. It still draws the
  > `box-shadow` (visible in light), so a `subtle` card at any step is the same card in dark.

- **`padding`** — `none` (`p-0`) · `sm` (`p-3`) · **`md`** (`p-4`, default) · `lg` (`p-6`).
  It scales the gutter **only** — never the type ramp, which is why the prop is `padding` and not
  `size`. A card must not resize the caller's content.

- **`dividers`** bleeds each rule to the radius (`-mx-* px-*`) and puts the row's gutter to its
  hairline at **2/3 of the inter-row gap** (24:16 at `lg` — Dialog's locked 1.5:1). Proximity is
  the only cue for what a rule belongs to; at equal gutters each hairline reads as a fence between
  three co-equal rows instead of as the header's bottom edge.

## States

The surface has no interactive state of its own — it is not focusable, hoverable, or selectable
(see [Fixed by design](#fixed-by-design-what-we-deliberately-do-not-expose)). Whatever the caller
puts in `children` / `footer` keeps its own states unchanged.

## Tokens used

- `bg-primary` (`outlined`) · `bg-primary_alt` (`outlined` once it lifts) · `bg-sunken` (`subtle`) — surface fill
- `ring-secondary` — the inset hairline, at every variant
- `shadow-xs` … `shadow-2xl` — the `shadow` scale (it does the work in light only; dark lifts by fill)
- `border-secondary` — the `dividers` hairlines
- `text-primary` (title, body) · `text-tertiary` (description)
- `rounded-xl` — the corner, constant across variants and paddings

## Accessibility

- A Card is a generic container and takes **no role** — it adds nothing to the accessibility tree.
  Pass `aria-label` + `role="region"` yourself if a particular card is a genuine landmark.
- `title` renders in a `<div>`, never a `<p>`, so passing `<h3>Billing</h3>` stays valid HTML and
  puts the card in the document outline. The component does not choose a heading level for you —
  only the page knows its own outline.
- `leading` / `trailing` route through `<Slot>` and are **never** `aria-hidden`: the caller composed
  those nodes, so they own their semantics (a count `<Badge>` must be announced; a bare `<svg>` has
  no name anyway). See `docs/slot-policy.md`.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts.** No `Card.Header` / `Card.Body` / `Card.Footer`. The whole surface is
  prop-driven, exactly like `Dialog` — a Card is Dialog minus the portal. See `docs/api-policy.md`.
- **Not interactive.** No `href`, `onClick`-as-a-variant, `selected`, or hover treatment. A clickable
  card is a button that happens to be card-shaped, and it owes focus-visible, a role, and keyboard
  activation that this component does not ship. Compose one, or open it as its own component.
- **No `overflow-hidden` by default** — clipping would cut off a child's focus ring or a popup.
  Add it at the call site (`padding="none" className="overflow-hidden"`) when the content needs it.
- **No radius prop.** The corner is constant across variants, shadow steps and paddings. (There
  **is** a `shadow` prop — the lift used to be welded into `variant="elevated"`, which could only ever
  offer one step of a seven-step scale and made that step the default. Fill and lift are now two
  props, and `shadow` is bounded to the published scale, not an open string.)
- **No `as` / polymorphism.**
- **Seamless: no.** A Card is never placed inside another control's slot, so there is no host box to
  take anything from.

## Do / Don't

- ✅ Reach for `<Card>` instead of hand-rolling `rounded-xl border border-secondary bg-primary p-6 shadow-xs`
  — that string had drifted into ~14 padding/shadow combinations before this component existed.
- ✅ Use `padding="none"` for content that must reach the radius, and clip at the call site.
- ✅ Nest a `subtle` card inside a lifted one for a well; don't lift a card that already sits inside
  a lifted one — nest the fill, not the shadow.
- ❌ Don't use it for an overlay. Dialog / Drawer / Toast / popups are a **separate** recipe
  (`ring-secondary_alt` + `shadow-lg`/`xl`) — floating elevation is a different concern.
- ❌ Don't restyle the surface through `className`. It is layout/spacing only; if a colour is
  missing, add a semantic role to `theme.css`.
