# Separator

> The visible rule between two peer contents — horizontal or vertical, in one of three textures (`line` · `dot` · `dashed`). The public face of the shared paint every divider, nav separator and step connector in the library already draws with.

- **Status:** ready
- **Primitive:** Base UI `Separator` — it is the piece that mints `role="separator"` + `aria-orientation` and carries the `render` polymorphism. Best-in-slot because the semantics are the only behaviour a rule has, and hand-rolling them means hand-rolling the one thing a screen reader reads.
- **Import:** `import { Separator } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Separator` is **one element**. It owns the box; the paint comes from the library-wide rule vocabulary in `src/lib/rule.ts` (policy: [rule-policy.md](../rule-policy.md)).

```
<Separator>
  orientation  →  which way the rule runs (and therefore which axis it separates)
  texture      →  the ink: line · dot · dashed — never the colour
  tone         →  the COLOUR weight: the library hairline, or the emphatic edge
  weight       →  the INK: hairline (1px) · thick (2px) — a compile error on a dot
  length       →  VERTICAL only — how tall the rule stands (a compile error on a horizontal one)
  decorative   →  hide it from AT, for a rule that punctuates one line rather than splitting two regions
```

Three properties (`--rule-image`, `--rule-size`, `--rule`) and one reader class (`rule-y` / `rule-x`) are the whole mechanism. They are **custom properties rather than classes** because the same paint has to serve a real element, a pseudo-element and an absolutely-positioned connector, and custom properties inherit into a `::after` where a variant-prefixed class cannot be composed.

## Usage

```tsx
import { Button, Separator } from "jenosize-ui";

// between two stacked regions
<section>
  <h2>Profile</h2>
  <Separator className="my-4" />
  <p>Notification settings…</p>
</section>

// a quieter secondary break
<Separator texture="dot" className="my-3" />
<Separator texture="dashed" className="my-3" />

// vertical, in a toolbar — `length="full"` takes the row's height
<div className="flex items-center gap-2">
  <Button variant="tertiary" size="sm">
    Copy
  </Button>
  <Separator orientation="vertical" length="full" />
  <Button variant="tertiary" size="sm">
    Delete
  </Button>
</div>

// punctuating one line of meta text — decorative, so AT reads the sentence, not "separator".
// render={<span />} because a Separator is a <div>, which is not legal inside a <p>.
<p className="flex items-center gap-2 text-sm text-tertiary">
  2.4 MB
  <Separator orientation="vertical" length="sm" tone="strong" decorative render={<span />} />
  Complete
</p>

// where the host's markup demands a specific element
<ul>
  <li>Inbox</li>
  <Separator render={<li />} />
  <li>Archive</li>
</ul>
```

## Props

| Prop          | Type                                | Default        | Description                                                                                                                                                               |
| ------------- | ----------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orientation` | `"horizontal" \| "vertical"`        | `"horizontal"` | Which way the rule runs. Horizontal fills its line; vertical takes its height from `length`.                                                                              |
| `texture`     | `"line" \| "dot" \| "dashed"`       | `"line"`       | The ink. All three draw the same token — texture, never colour. See [Variants](#variants).                                                                                |
| `tone`        | `"default" \| "strong"`             | `"default"`    | The rule's COLOUR weight. `strong` is the emphatic edge (`border-strong`), for a rule inside a dense inline run.                                                          |
| `weight`      | `"hairline" \| "thick"`             | `"hairline"`   | The ink: the whole texture at 2×, dots and dashes included (a thick dot is 4px on a 10px pitch). Independent of `tone` (colour). The one axis no other rule consumer has. |
| `length`      | `"sm" \| "md" \| "full"`            | `"md"`         | **Vertical only — a compile error on a horizontal rule.** `sm` a 12px tick · `md` the `text-sm` line box · `full` `self-stretch` (needs a flex parent).                   |
| `decorative`  | `boolean`                           | `false`        | Hide from assistive tech. For a rule that punctuates one line of content rather than separating two regions.                                                              |
| `className`   | `string`                            | —              | Layout/spacing only (the margins around the rule), merged via `cn()`.                                                                                                     |
| `render`      | `ReactElement \| ComponentRenderFn` | —              | Base UI polymorphism — render as `<hr />`, `<li />`, … where the host's markup requires it. There is no `as` prop.                                                        |

## Variants

- **`orientation`** — **`horizontal`** · `vertical`. Also picks the paint axis: a horizontal rule is drawn on the `y` axis (the axis it _separates_, per `src/lib/drop-line.ts`'s convention), a vertical one on `x`. That is what makes a vertical `dot` rule dot _down_ its length instead of across its 3px width.
- **`texture`** — **`line`** · `dot` · `dashed`. Driven by `--rule-image` / `--rule-size` from `RULE_TEXTURE`. Never a CSS `border-dotted`/`border-dashed`: at hairline weight a dotted border is 1px _squares_ with 1px gaps and renders as fuzz at fractional DPR. The gradient pins the geometry — 2px round dots on a 5px pitch, or 3px on / 3px off. **`dot` is 3px on its thin axis** where the other two are 1px — one px MORE than its own 2px dot, and that spare px is load-bearing. It shipped as an exact 2px fit, and an exact fit has nothing to give when the browser snaps the paint rect to device pixels: an edge came off every dot at DPR 1, 1.25 and 1.5, while DPR 2 stayed correct and hid it.
- **`tone`** — **`default`** (`--color-border-secondary`, the library hairline) · `strong` (`--color-border-strong`, neutral-400 / dark neutral-600). Two _weights_ of one rule, never two colours. It is deliberately NOT `--color-border-primary`: that is one ramp stop off the default (ΔL 5.2 in light), which at 1px the eye cannot resolve, so the tone axis promised two weights and shipped one. A rule carrying _status_ rather than structure (a done-connector, a drop cursor) publishes `--rule` from its own table instead of widening this union.
- **`weight`** — **`hairline`** (1px) · `thick` (2px). The **whole texture scales, not just the box**, and all three textures have both steps:

  | texture  | hairline                    | thick                            | why                                                                                                                                                     |
  | -------- | --------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `line`   | 1px box                     | 2px box                          | No gradient of its own — it paints through the reader's solid-fill fallback, which scales to any box height.                                            |
  | `dashed` | 1px box, `3px on / 3px off` | 2px box, `6px on / 6px off`      | The dash **and** the gap double. Left alone, a 3px dash in a 2px box keeps its duty cycle and loses its 3:1 **aspect** — it reads as a coarse dot rule. |
  | `dot`    | 3px box, 2px dot, 5px pitch | **5px box, 4px dot, 10px pitch** | For a dot the ink IS the dot, so `thick` is a bigger dot — and the **pitch doubles with it**, or a 4px dot on a 5px stride is nearly a solid line.      |

  **The dot's box is 5px, not 6.** Measured in Chromium at DPR 1 / 1.25 / 1.5 / 2 × four sub-pixel offsets: a 4px dot in a **4px** box renders clipped flat top and bottom (`[2, 4, 4, 2]` of per-row ink at DPR 1), while 4px-in-5px is symmetric and offset-stable (`[0, 4, 4, 4, 0]`). That is the same exact-fit failure the hairline dot hit at 2px-in-2px, so the thick step inherits the same rule: one spare pixel on the thin axis.

  **This is the one axis `<Separator>` has that the rest of the rule vocabulary does not** — `dividers`, `connector` and a nav row's `texture` are hairline-only. That asymmetry cuts against "one vocabulary" and is recorded deliberately in [rule-policy.md](../rule-policy.md); it is not an oversight.

  `weight` and `tone` are **independent** — ink and colour. A heavy structural break is `weight="thick"`; a rule that must survive dense text beside it is `tone="strong"`; a rule that needs both takes both.

- **`length`** (vertical) — `sm` (`h-3`) · **`md`** (`h-5`) · `full` (`self-stretch`). **Unreachable on a horizontal rule, at the type level:** `SeparatorProps<O>` threads a generic from `orientation` (AGENTS §4's "a set defined by a sibling prop is a generic threaded from it"), so `<Separator length="sm" />` is a compile error rather than a prop that is silently dropped — the same rule `useTable({ paginate: false })` follows in refusing to carry a `pageSize` nobody reads. A generic interface rather than a discriminated union because `scripts/check-docs-props.mjs` only reads `interface *Props`, so an alias would have quietly removed this component from the docs↔source gate. A caller whose `orientation` is a RUNTIME value infers the whole union and may still pass `length`; the component ignores it, which `Separator.test.tsx` covers. To bound a horizontal rule, put a width in `className` (`w-12`).

## States

A separator is non-interactive and has no hover, focus, active or disabled state — it takes no pointer and no focus. Its only axes are the variants above, and all of them render identically in light and `.dark` because the tokens carry the theme.

- **default:** a 1px solid hairline in `--color-border-secondary`, filling its line.
- **decorative:** visually identical; `aria-hidden="true"` removes it from the a11y tree.
- **rendered as `<hr>`:** identical too — `border-none` cancels Tailwind preflight's `border-top-width: 1px` so the paint comes from the shared rule rather than from a border, which could not carry a texture.

## Tokens used

- `--color-border-secondary` — `tone="default"`, the library hairline
- `--color-border-strong` — `tone="strong"`, the emphatic edge
- `--rule` / `--rule-image` / `--rule-size` — the three inheriting custom properties the paint travels on
- `rule-y` / `rule-x` — the two `@utility` readers in `src/styles/theme.css`

## Accessibility

- Renders Base UI's `Separator`: `role="separator"` plus `aria-orientation`, so a screen reader announces the break and its direction.
- **`decorative` is the right call more often than it looks.** A rule between two _regions_ is structure and should be announced. A rule _inside_ one line — `2.4 MB · Complete`, a pager's metadata strip — is punctuation, and announcing "separator" mid-sentence is noise. Both shipped vertical rules in this library are decorative.
- `aria-hidden` is applied on top of the role rather than replacing it: a hidden element leaves the a11y tree entirely, so the role is moot and the component keeps one code path.
- **Why a `decorative` prop and not the raw attribute.** There is no `...rest` spread here (§4 — the same reason icons take a narrow `IconProps` rather than an SVG spread), so `aria-hidden` has no channel of its own. The prop names the INTENT and lets the component own the mechanism, which is not the obvious one: `aria-hidden` sits _on top of_ the role, `aria-hidden="false"` does not reliably un-hide, and `role="presentation"`/`"none"` — the usual alternative — would have to fight Base UI for the role and still leaves the element in the tree. The escape hatch does exist for a caller who wants raw ARIA: `render` merges the element's own attributes (`render={<div aria-hidden />}` produces the identical DOM), it just comes with no guardrail, while `decorative` is typed, tested and axe-checked.
- A separator is never focusable and never a tab stop. `role="separator"` is only focusable in its `aria-valuenow` (splitter) form, which this component deliberately is not — see below.

## Fixed by design (what we deliberately do NOT expose)

- **Not seamless** (see [seamless policy](../seamless-policy.md)) — `seamless` means "take your chrome from the host", and a separator has no box, no fill, no radius and no focus ring to take. There is nothing to strip.
- **No `color` prop, and no free `thickness`.** Colour comes from `tone`; thickness is the two-step `weight` ladder crossed with `texture` (each texture scales its own way — see [Variants](#variants)), never a number. An arbitrary thickness could contradict the texture: a `dot` needs its box to carry one spare pixel over the dot's diameter or device-pixel snapping clips it flat, which is a constraint a caller cannot be expected to know. §4 forbids arbitrary style props.
- **No labelled separator** (the centred "OR" divider). That is text plus two rules with its own layout question — a different component, not a prop on this one.
- **No splitter.** `role="separator"` with `aria-valuenow` is a focusable, draggable pane divider. That is a resize control with keyboard semantics, not a rule.
- **No auto-sizing to siblings.** A vertical rule takes `length`, not the tallest neighbour. `Pagination` records why: a 36px rule against 20px text stops reading as punctuation and starts reading as a table border. `length="full"` is the explicit opt-in.
- **`texture` has no `"none"`.** A rule that should not be drawn is not rendered; there is no invisible separator.
- **It does not draw perimeters, grid lines or drop cursors.** A gradient cannot follow a border-radius or turn a corner, so a box's edge stays a `ring`/`border`, a grid's cell edges stay borders, and a drag landing indicator is `src/lib/drop-line.ts`. The full register is in [rule-policy.md](../rule-policy.md).

## Do / Don't

- ✅ Use it for a rule between two peer regions, or between items in an inline run.
- ✅ Pass `decorative` when the rule punctuates one line rather than splitting two regions.
- ✅ Put margins in `className` (`my-4`) — spacing around a rule is the caller's layout, not the rule's.
- ✅ Use `render={<li />}` inside a `<ul>`, `render={<span />}` inside a `<p>`, and `render={<hr />}` in a document flow, so the markup stays valid. **The `<p>` case is the easy one to miss** — a separator is a `<div>` by default, and React will log a nesting error rather than fail loudly. A flex parent blockifies the span, so the box is identical.
- ❌ Don't hand-roll `<div className="h-px bg-border-secondary" />` — that ships an untextured rule the library can no longer restyle in one place.
- ❌ Don't reach for it to draw a box's edge, a table's grid, or a drag target. Those are `ring`/`border` and `drop-line.ts`.
- ❌ Don't use `className` to recolor or re-weight the rule — that is `tone` and `texture`.
