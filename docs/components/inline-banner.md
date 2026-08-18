# InlineBanner

> The compact in-flow notice — a message ABOUT the content beside it, where `Callout` replaces content that isn't there.

- **Status:** ready
- **Primitive:** none (pure styled composition over `Button`) — a notice has no behaviour to borrow.
- **Import:** `import { InlineBanner } from "jenosize-ui"`
- **Peer deps:** none extra

## Anatomy

```
<InlineBanner>
 ├─ glyph        (aria-hidden — the tone's default icon, or the caller's `icon`; sized by the host)
 ├─ title        (the message)
 ├─ description  (one line: what to do about it)
 └─ actions[]    (bounded label + onClick/href rows, each with an optional `leading` node)
```

One strip covers the situations that share a shape and differ in urgency:

| Situation                               | Tone      | Announces |
| --------------------------------------- | --------- | --------- |
| A form-level failure ("Sign-in failed") | `error`   | assertive |
| A possible duplicate found as you type  | `warning` | polite    |
| A saved / imported confirmation         | `success` | polite    |
| "This is still a proposal"              | `info`    | polite    |
| A product announcement                  | `brand`   | polite    |
| An FYI with no hue to carry             | `neutral` | polite    |

> **Not a `Callout`.** `Callout` is the full-panel block that stands IN for absent content, so it
> centres everything and offers a `size` up to page scale. A banner sits BESIDE content that is
> present: one size, left-aligned, tinted. Reaching for `Callout` here is what put ~250px of centred
> empty-state above a sign-in form.
>
> **Not a `toast` either.** A toast leaves; these notices must stay while the condition holds — a
> duplicate is still a duplicate after eight seconds — and several carry an action that has to remain
> reachable.

## Usage

```tsx
import { InlineBanner } from "jenosize-ui";

<InlineBanner
  tone="warning"
  title="Possible duplicate found"
  description="A customer with this phone number already exists."
  actions={[{ label: "Review and merge", href: "/customers/812/merge" }]}
/>;
```

## Props

### `InlineBanner`

| Prop          | Type                                                                                                                                             | Default          | Description                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `title`       | `React.ReactNode`                                                                                                                                | —                | The message. Say what is true, then what to do about it.                                                                  |
| `description` | `React.ReactNode`                                                                                                                                | —                | One line. Longer than that and it wants to be a panel, not a strip.                                                       |
| `icon`        | `React.ReactNode`                                                                                                                                | the tone's glyph | Replaces the tone's default glyph. Sized by the component, so a bare `<Icon />` needs no class.                           |
| `tone`        | `SemanticColor`                                                                                                                                  | `"info"`         | Tints the whole strip and its glyph; the copy stays neutral. Also picks the default glyph and the live-region politeness. |
| `announce`    | `"polite" \| "assertive" \| "off"`                                                                                                               | from `tone`      | Overrides the derived live-region politeness. `off` renders no role at all.                                               |
| `bordered`    | `boolean`                                                                                                                                        | `false`          | Draws the tone's 1px inset hairline around the strip. Off in every tone, `neutral` included.                              |
| `actions`     | `readonly { label: string; onClick?: () => void; href?: string; leading?: React.ReactNode; variant?: "primary" \| "secondary" \| "tertiary" }[]` | —                | Bounded action rows. Deliberately not a node slot.                                                                        |
| `className`   | `string`                                                                                                                                         | —                | Layout/spacing only, merged via `cn()`. Never restyles internals.                                                         |

## Variants

- **`tone`** — `neutral` · `brand` · `success` · `warning` · **`info`** · `error`. It drives three
  things from ONE lookup and nothing else: the strip's fill, the glyph's colour (by plain CSS
  inheritance — the fill and the foreground are one `WASH` cell), and the default glyph.
  The copy does **not** take the tone: `title` stays `text-primary` and `description` stays
  `text-tertiary`, the rule `Callout` and `Toast` both state — the message, not the colour, carries
  the meaning.

  **The surface is `WASH` from `src/lib/color.ts`, not a table of this component's own.** That table
  exists for exactly this: "a soft status FILL carrying a non-interactive glyph, no ring … when the
  container's own shape already delineates it, a hairline would be a second edge."

- **`bordered`** — `false` (default) · `true`. Draws the tone's hairline, one complete cell of
  `WASH_RING` (`src/lib/color.ts`), the table that used to be baked into `WASH.neutral`.

  **It is an inset `ring-*`, never a `border-*`.** A border grows the box by 2px — the defect that
  deleted Badge's `modern` — which here would push the copy off the grid a ringless sibling in the
  same column sits on.

  **The edge follows the fill, so it mints no new role.** The five hues take their
  `utility-<hue>-200` stop: that is `SUBTLE`'s edge verbatim, and `SUBTLE` already says "a `-50` tint
  takes a `-200` hairline" over the same soft tints. `neutral` is the one cell that is not from the
  utility ramp because its fill is not either — `bg-secondary` is a surface role, so its edge is
  `border-secondary`, the hairline every outlined `Card` draws. The alternative (`border-brand` /
  `border-success` / `border-warning` / `border-error_subtle`, plus a blue with no role at all) is
  five values from three rank systems and one gap.

  **Off in every tone, `neutral` included.** The tint carries the tone and `rounded-xl` carries the
  bounds. `neutral` shipped with a forced ring — it is the one tone with no hue, at 1.05:1 against
  `bg-primary` — but that made the edge a property of the TONE and unreachable from a call site, in
  the tone where it is most often unwanted: an FYI inside an already-outlined `Card` drew two
  hairlines 16px apart. So reach for `bordered` where the strip sits on a surface its fill barely
  clears, and expect a plain `neutral` strip to read as a tint rather than a box.

- **`announce`** — `polite` (`role="status"`) · `assertive` (`role="alert"`) · `off` (no role, no
  live region). Unset, it is **derived from `tone`**: `error` is assertive, every other tone is
  polite. The prop wins when set, resolved as `announce ?? ROLE[tone]` — never a default parameter,
  which would fire on `undefined` and shadow the table.

- **No `size`.** A banner that can be page-scale is a `Callout`.

## States

The strip has no interactive state of its own. Its `actions` are `Button`s and carry the button
hover / focus-visible / active / disabled treatments unchanged.

## Tokens used

- the strip's fill + the glyph's colour: `WASH` (`src/lib/color.ts`) — `bg-secondary` ·
  `bg-brand-primary` · `bg-success-primary` · `bg-warning-primary` · `bg-error-primary` ·
  `bg-utility-blue-50`, each with its paired foreground (`error` takes `utility-red-700`, not
  `text-error-primary`, because the -600 step does not clear AA on the soft error wash)
- the `bordered` hairline: `WASH_RING` (same file) — `ring-1 ring-inset` ＋ `ring-secondary`
  (neutral) · `ring-utility-brand-200` · `ring-utility-green-200` · `ring-utility-amber-200` ·
  `ring-utility-red-200` · `ring-utility-blue-200`
- `text-primary` (title) · `text-tertiary` (description)
- the corner is `rounded-xl`, the library's one panel radius (`SURFACE_BASE`, `src/lib/surface.ts`)

**The muted description survives the tint, measured rather than assumed.** Putting NEUTRAL copy on a
coloured wash is a combination this library had never measured — every existing wash row in
`scripts/check-contrast.mjs` puts a TONE foreground on its own tint. Ten new TEXT pairs now gate it,
and `text-tertiary` clears the 4.5 AA floor on all five hues in both themes; the worst case is
**5.65:1** (the brand wash in dark), against 7.14–7.54 across the board in light. So the description
keeps the muted role `Callout` and `Toast` both use, rather than stepping to `text-secondary` — and
if a future palette move breaks that, the gate names the pair instead of leaving it to an eyeball.

## Accessibility

- The glyph is `aria-hidden` — it is the component's **own** chrome, not a caller slot, so it does
  not go through `<Slot>` and the title carries the message. A tone icon that announces itself makes
  a screen reader say "warning" twice.
- The strip is a live region: `role="status"` by default, `role="alert"` at `tone="error"`, and
  nothing at all under `announce="off"`. Content present at first paint is read in document order
  regardless; the role matters for a banner that appears later, which is the duplicate-warning case.
- Actions are real `<button>` / `<a>` elements, reachable and labelled by their text. An action with
  an `href` renders through the app's configured `link` component (`docs/link-policy.md`), so a nav
  inside a client-routed app is not a full document load.

## Fixed by design (what we deliberately do NOT expose)

- **No `children`.** The content is `title` / `description` / `icon` / `actions` — a notice is not a
  layout surface.
- **No `size`.** One geometry. A page-scale block is a `Callout`; `size="sm"` on a banner was the
  tell that the wrong component was in use.
- **No `illustration`.** Same reason.
- **`actions` is a bounded array, not a node slot** — same reasoning as `Callout`'s and `Select`'s.
  It is what lets an `href` reach `useLinkResolver`, which a caller-supplied node cannot be made to do.
  Its `leading` field is a bounded node **inside** that array, handed straight to the `Button`'s own
  slot; this component never renders it, so the caller keeps its size and its a11y semantics.
- **No dismiss ✕.** A banner states a condition that is still true; when the condition ends, the
  caller unmounts it. A ✕ would also be the first string this component authors, which is a
  `labels.ts` and an i18n surface for a capability nothing asks for yet.
- **No new `border-*` role for the hairline.** `bordered` reaches the existing `utility-<hue>-200`
  stops through `WASH_RING`; `border-error` / `border-info` still do not exist and are still not being
  minted. See _Variants_.
- No `as` / polymorphism.
- **Seamless: no.** A notice is never placed inside another control's slot, so there is no host box
  to take a box or a colour from.

## Do / Don't

- ✅ Reach for it when the message is ABOUT content that is present — a form-level failure, a
  validation summary above a table, a "this is still a proposal" strip.
- ✅ Let `tone` pick the glyph. Pass `icon` only when a specific one says more than the tone's
  (`<CopyIcon />` on a duplicate warning, `<MailIcon />` on "we sent you a link").
- ✅ Keep `description` to one line. Join a list with `·` rather than wrapping to a paragraph.
- ✅ Use `announce="off"` for a strip that is page furniture rather than news.
- ✅ Add `bordered` when the fill alone doesn't hold the strip together — a `neutral` FYI on a plain
  page, or a column of banners whose extents need to read separately. Leave it off inside a `<Card>`,
  where the panel's own edge is 16px away.
- ❌ Don't reach for `Callout` for this — that is the mistake this component exists to end.
- ❌ Don't use it for a message that should leave on its own; that is a `toast`.
- ❌ Don't restyle the tint through `className`; if a tone is wrong for the message, the tone is wrong.
