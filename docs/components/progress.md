# Progress

> A determinate progress bar — how far along a known-length operation is.

- **Status:** ready
- **Primitive:** none (pure styled `<div>` + ARIA) — a determinate bar has no behaviour to borrow, only a value to report.
- **Import:** `import { Progress } from "jenosize-ui"`
- **Peer deps:** none extra

## Anatomy

```
<Progress>
 ├─ wrapper      (only when `valuePosition` ≠ "none" — owns the bar↔readout layout)
 ├─ track        (role="progressbar" + the value trio; clips the fill)
 │   ├─ fill     (translateX, never width)
 │   └─ notch    (only under `overage`, past `max` — a hairline mark where `max` fell)
 └─ readout      (a muted percentage, inline or in a floating bubble)
```

**Determinate only.** An indeterminate bar — "this is running, we don't know for how long" — is a
different component: a different animation, and an a11y contract with _no_ `aria-valuenow`. It is
not this one with `value` omitted, which is why `value` is required. For an unknown-length wait, use
a spinner (`Button`'s `loading`) or a skeleton.

## Usage

```tsx
import { Progress } from "jenosize-ui";

// Bare bar — the surrounding copy already says what it measures.
<Progress value={75} aria-label="Upload progress" />

// With the percentage beside it.
<Progress value={75} valuePosition="right" aria-label="Upload progress" />

// Named from copy that already exists on the page.
<h3 id="upload-heading">Uploading 3 files</h3>
<Progress value={40} valuePosition="bottom" aria-labelledby="upload-heading" />

// A custom readout — the string also becomes `aria-valuetext`.
<Progress value={3} max={12} valuePosition="right" formatValue={(v, p) => `${v} of 12 · ${Math.round(p)}%`} aria-label="Files processed" />

// Over the limit on purpose: the bar fills, a notch marks the 50 GB plan, the readout says 120%.
<Progress value={60} max={50} overage valuePosition="right" formatValue={(v, p) => `${v} GB · ${Math.round(p)}% of plan`} aria-label="Storage used" />
```

## Props

### `Progress`

| Prop              | Type                                                                   | Default             | Description                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`           | `number`                                                               | — (**required**)    | How far along, in `min`…`max` units. Required — an omitted value would mean _indeterminate_, a different component.                                                                                                                                                                                                                                                                               |
| `min`             | `number`                                                               | `0`                 | Low end of the scale.                                                                                                                                                                                                                                                                                                                                                                             |
| `max`             | `number`                                                               | `100`               | High end of the scale. Must be greater than `min` (dev-warned).                                                                                                                                                                                                                                                                                                                                   |
| `overage`         | `boolean`                                                              | `false`             | Renders a value ABOVE `max` instead of reporting it: the scale stretches to the value, the fill goes full, and a notch marks where `max` fell. Also lets the readout pass 100%. For a quota or a budget — not for a task, which cannot be 120% done.                                                                                                                                              |
| `valuePosition`   | `"none" \| "right" \| "bottom" \| "top-floating" \| "bottom-floating"` | `"none"`            | Where the value reads. `none` is a real member — for a host that already states the progress in words. Named for the VALUE, not a "label": the printed `75%` is a readout of `aria-valuenow`, while the label is the accessible name.                                                                                                                                                             |
| `formatValue`     | `(value: number, percent: number) => string`                           | `` `${percent}%` `` | Turns the numbers into the value's text. Supplying it also sets `aria-valuetext` — so it is worth passing even at `valuePosition="none"`. Verb-first because a bare `format` already means a pattern string (`DateInput`) and an options bag (`NumberInput`).                                                                                                                                     |
| `size`            | `"sm" \| "md"`                                                         | `"md"`              | Track height — `sm` (6px) for a bar nested in another component's card, `md` (8px) standalone.                                                                                                                                                                                                                                                                                                    |
| `color`           | `SemanticColor`                                                        | `"brand"`           | The FILL's tone, on the library's shared 6-tone axis — the same prop `Button`/`Badge`/`Indicator` take. Paints the fill only; the track is always `--color-bg-tertiary`. The CALLER's statement, never derived: a bar cannot know whether 90% is nearly done or nearly out. Drawn from `lib/color.ts`'s `FILL`, so it matches a `Toast` countdown of the same tone. `overage` does not change it. |
| `aria-label`      | `string`                                                               | —                   | The bar's accessible name. One of this or `aria-labelledby` is required (dev-warned).                                                                                                                                                                                                                                                                                                             |
| `aria-labelledby` | `string`                                                               | —                   | Names the bar from existing copy — the id of the heading that already says what this measures.                                                                                                                                                                                                                                                                                                    |
| `className`       | `string`                                                               | —                   | **Layout/spacing only**, merged via `cn()`. Lands on the track when `valuePosition="none"`, on the wrapper otherwise.                                                                                                                                                                                                                                                                             |

### `ProgressValuePosition`

```ts
type ProgressValuePosition = "none" | "right" | "bottom" | "top-floating" | "bottom-floating";
```

## Variants

Two axes, both tight.

- **`valuePosition`** — `**none**` · `right` · `bottom` · `top-floating` · `bottom-floating`.
  `none` renders the track alone. `right` puts a `text-sm` muted percentage beside it on one line;
  `bottom` right-aligns the same text underneath. The two `*-floating` members put it in an elevated
  bubble (`--color-bg-primary_alt` + `--color-border-secondary_alt` + `shadow-lg`) that tracks the fill's leading
  edge via `left: <percent>%`.
  A floating readout is positioned off the **track**, not off the wrapper, so it overflows its own box
  by roughly 44px — give it that much vertical room or it will land on whatever sits directly above
  (or below) the bar.
- **`size`** — `sm` (`h-1.5`) · `**md**` (`h-2`). Height only; the corner stays a pill at both steps.

- **`color`** — the library's shared 6-tone axis (`neutral` · **`brand`** · `success` · `warning` ·
  `error` · `info`), the same prop `Button`, `Badge` and `Indicator` take. It paints the fill only;
  the track is always `--color-bg-tertiary`.

  The value comes from `src/lib/color.ts`'s `FILL` — the table for a solid fill with **nothing printed
  on it** — so a bar and a `Toast` countdown of the same tone are the same colour, and neither owes a
  text-contrast pair. (That is also why `info` here is the `-500` seal blue rather than `SOLID`'s
  label-safe `-600`.)

  It is the **caller's statement, never derived.** A bar cannot know whether 90% is nearly done or
  nearly out: 90% of an upload is `brand`, 90% of a storage quota is `warning`. **`overage` does not
  change it** — the fill is one colour on both sides of the notch and the notch's position is the
  signal; an over-quota bar may well be `error`, but because the caller said so.

  Progress is still not a status _readout_: a failed operation is a `Callout` or an error `toast`, not
  a red bar that stopped moving.

## States

- **Filling** — the fill's `transform` transitions over `75ms` `ease-linear`. Deliberately
  transform-based: `width` animates layout on every frame, and a `transition` that covers
  `background-color` makes `getComputedStyle` return the _previous_ fill mid-flight.
- **Empty (`value === min`)** — `translateX(-100%)`; the fill is fully outside the clip, so only the
  track shows.
- **Full (`value === max`)** — `translateX(-0%)`; the fill covers the track exactly.
- **Out of range** — the _paint_ clamps to the track, but `aria-valuenow` still reports what was
  passed and a dev warning names the value. A clamp alone would hide the mistake.
  The visible readout follows the **paint**, not the raw value: `value={150}` renders a full bar
  reading "100%", because a readout saying "150%" beside a bar that cannot go further would describe
  something the reader is not looking at. `formatValue` therefore never receives a percent outside
  0–100. The truth is in `aria-valuenow` and in the console.
- **Over `max`, on purpose (`overage`)** — the state above stops being a mistake. Once `value`
  exceeds `max` the scale's right edge becomes the value, so the fill paints full and a hairline
  **notch** marks where `max` fell: `max={100} value={120}` puts it 83% along (`100 / 120`), and it
  slides further left as the overage grows, on the fill's own 75ms linear curve. The notch is painted
  in the **track's** token, so it reads as the track showing through — no third colour. A 1% overage
  really does land the mark inside the rounded end cap, where the pill clip trims it to a nick; that
  is the honest render, not a bug. Only the ceiling moves: `value < min` and a non-finite value are
  still warned, and `overage` costs nothing at all while the value is within range.
- No hover / focus / active / disabled states: a progress bar is a readout, not a control.

## Tokens used

- `--color-bg-tertiary` — the track.
- `--color-bg-primary` — the overage notch. Deliberately the page surface and **not** `--color-bg-tertiary`,
  which is what "the track showing through" would literally mean: that pairing measures **2.96:1**
  against the brand fill in dark (`gray-800` vs `brand-600`), under the 3:1 WCAG 1.4.11 asks of a
  non-text indicator. `--color-bg-primary` clears both themes — 4.96:1 light, 3.80:1 dark.
- The fill, on both sides of the notch — `color`'s row in `FILL`: `--color-bg-brand-solid` (default),
  `--color-bg-secondary-solid`, `--color-bg-success-solid`, `--color-bg-warning-solid`,
  `--color-bg-error-solid`, `--color-utility-blue-500`.
- `--color-text-tertiary` — the readout text (inline and in the bubble).
- `--color-bg-primary_alt` — the floating bubble's surface.
- `--color-border-secondary_alt` — the floating bubble's hairline (the overlay-family edge, per `src/lib/surface.ts`).

## Accessibility

- **What we render:** `role="progressbar"` on the track with the full value trio —
  `aria-valuenow` / `aria-valuemin` / `aria-valuemax`.
- **The name is required.** A `progressbar` with no accessible name announces as a bare number, so
  `aria-label` or `aria-labelledby` must be set; omitting both is a dev warning
  (`warnNeedsName`). Prefer `aria-labelledby` when a heading already says what is loading.
- **`aria-valuetext` when `formatValue` is supplied — or while an `overage` bar is over `max`.** A
  custom string ("3 of 12 files") carries information `aria-valuenow` cannot; a bare "75%" is already
  implied by the trio, and repeating it just makes the announcement longer. Past `max` it is no longer
  implied: `aria-valuemax` deliberately still reports what _full_ is (announcing the stretched edge
  would say "100%" for a bar that is 20% over), so the trio reads 120-of-100 and the text carries the
  answer rather than leaving anything to derive it.
- The readout text is **not** `aria-hidden` — it is the same information, and hiding it would be a
  one-way door for a caller who wants it announced.
- **An `overage` bar wants a readout.** The notch clears 3:1 against the fill in both themes, but it
  is a 4px mark that is at its least legible exactly when the overage begins (just past `max` it lands
  inside the rounded end cap). Treat it as reinforcement of a number, not as the number: pair `overage`
  with a `valuePosition` other than `none`, so "120%" is carried textually too.

## Fixed by design (what we deliberately do NOT expose)

- **No indeterminate mode** — that is a different component (different animation, no `aria-valuenow`).
  Not reachable by omitting `value`.
- **No colour or tone axis** — the fill is always brand. Progress is not a status readout; a failure
  is a `Callout` or an error `toast`.
- **No circular/gauge shape here** — a ring is a different geometry with different readout mechanics.
  If it is ever needed it arrives as `ProgressCircle`, not as a `shape` prop on this one.
- **No buffered/secondary value** (the "loaded vs played" two-tone bar) — one value, one fill. The
  `overage` notch is not one: it marks a bound the caller already passed as `max`, not a second value.
- **No tick labels or scale marks.** `overage` draws the `max` notch and nothing else — no "100%"
  caption over it, no minor ticks, no `threshold` prop for an arbitrary mark. The value's own readout
  is `valuePosition`'s job.
- **No `striped` / `animated` decoration**, and `className` cannot restyle the track or the fill.
- **Seamless:** not seamless — a readout has no box to strip and is not interactive, so it never sits
  in an `<Input>` add-on.

## Do / Don't

- ✅ Name it: `aria-label`, or `aria-labelledby` pointing at the heading that already says what is loading.
- ✅ Use `valuePosition="none"` when the surrounding copy already states the progress — don't say it twice.
- ✅ Use `formatValue` when a count reads better than a percentage ("3 of 12 files").
- ✅ Use `size="sm"` inside another component's card; `md` when the bar stands on its own.
- ❌ Don't fake an indeterminate bar by animating `value` in a loop — use a spinner or a skeleton.
- ❌ Don't reach for a red or green bar to signal outcome; that is `Callout` / `toast` territory.
- ✅ Use `overage` when going over is a real outcome — a quota, a budget, a rate limit — and pair it
  with a readout, ideally a `formatValue` that names the bound ("60 GB · 120% of plan").
- ❌ Don't ship `overage` with `valuePosition="none"` — the notch would be the only signal that
  anything is over, and it is smallest right when it starts to matter.
- ❌ Don't pass a `value` outside `min`…`max` and rely on the clamp — it warns, and the number still
  reaches assistive tech. If over-`max` is a state you mean to show, that is what `overage` is for.
- ❌ Don't reach for `overage` on a task bar (an upload, an install) to absorb a rounding error — fix
  the arithmetic; the warning is the point.
