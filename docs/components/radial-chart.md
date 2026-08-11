# RadialChart

> A progress ring, or a concentric activity gauge — the same tree at a different data length. `data[0]` is the innermost ring, and the centre readout is the one exception to this family's plot-only chrome.

- **Status:** ready
- **Primitive:** [recharts](https://recharts.org) 3.x — **fully hidden**, reached through one file and with no prop passthrough. See [the family overview](./chart.md#the-engine-is-hidden).
- **Import:** `import { RadialChart } from "jenosize-ui"`
- **Peer deps:** none. `recharts` is a plain dependency, never a peer.

Part of the [chart family](./chart.md), which owns the shared concepts: the palette, formatting, the
accessibility model and the token table.

## Anatomy

```
<figure aria-label>              ← names the chart
 ├─ plot wrapper  aria-hidden     ← the engine's <svg>
 │   ├─ angle axis (domain 0..max)← what maps a VALUE to an arc length
 │   ├─ rings                     ← data[0] innermost, stepping outward
 │   └─ <text>                    ← the centre readout: description above, label below
 └─ <div class="sr-only">         ← the data table
     └─ <table>
```

The angle axis is load-bearing: without a `[0, max]` domain the engine spreads the bars over the full
circle regardless of value, and the gauge means nothing.

## Usage

```tsx
import { Card, RadialChart } from "jenosize-ui";

<Card>
  <p className="text-sm font-medium text-secondary">Seats in use</p>
  <RadialChart data={[{ label: "Seats in use", value: 68 }]} max={100} label="68%" description="of 250 seats" legend="none" aria-label="Seats in use" />
</Card>;
```

## Props

| Prop           | Type                                               | Default                     | Description                                                                                                                                                                                                                                                                                         |
| -------------- | -------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`         | `readonly ChartDatum[]`                            | —                           | One entry reads as a progress ring; N entries as a concentric gauge. **`data[0]` is the INNERMOST ring**, each entry stepping outward — so the legend read top-down matches the rings read inside-out.                                                                                              |
| `size`         | `"xs" \| "sm" \| "md" \| "lg"`                     | **`"md"`**                  | The radius ladder. Also sets the height and the centre readout's type step, so there is no `height`.                                                                                                                                                                                                |
| `palette`      | `readonly string[]`                                | **`[]`**                    | Colours the rings with no explicit `color`. An ordered list of CSS colours; `[]` is the house brand ramp. `token("utility-blue-600")` spells a house colour as a value. See [the family overview](./chart.md#the-palette).                                                                          |
| `label`        | `string`                                           | `undefined`                 | The big centre figure, e.g. `"40%"`. See Fixed by design — this is the plot-only exception.                                                                                                                                                                                                         |
| `description`  | `string`                                           | `undefined`                 | The small centre caption above it, e.g. `"Active users"`.                                                                                                                                                                                                                                           |
| `max`          | `number \| "auto"`                                 | **`"auto"`**                | Arc domain. `"auto"` takes the largest value present; a fixed value is what turns a number into a proportion.                                                                                                                                                                                       |
| `track`        | `boolean`                                          | `true`                      | The neutral ring behind each bar.                                                                                                                                                                                                                                                                   |
| `legend`       | `"top" \| "right" \| "bottom" \| "left" \| "none"` | **`"bottom"`**              | Placement, in normal flow beside the plot. ONE union, never a `showLegend`+`legendPosition` pair — and every member names the side it actually uses.                                                                                                                                                |
| `formatValue`  | `(value: number) => string`                        | `(v) => v.toLocaleString()` | Formats the tooltip and the data table.                                                                                                                                                                                                                                                             |
| `tooltip`      | `boolean`                                          | `true`                      | Show the hover tooltip.                                                                                                                                                                                                                                                                             |
| `tooltipTone`  | `"surface" \| "inverse"`                           | `"surface"`                 | The hover tooltip's surface — the SAME union `<Tooltip>` takes. Both members are correct in **both themes** (the light/dark split lives in the tokens); this picks the tooltip's relationship to the page. `surface` is a raised panel, `inverse` the always-dark chip for a dark stage or imagery. |
| `emptyMessage` | `string`                                           | `"No data to display"`      | Shown when `data` is empty; the engine is not mounted.                                                                                                                                                                                                                                              |
| `aria-label`   | `string`                                           | `undefined`                 | Names the `<figure>` and captions the data table.                                                                                                                                                                                                                                                   |
| `labels`       | `ChartLabels`                                      | —                           | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                                 |
| `className`    | `string`                                           | `undefined`                 | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                         |

## Variants

**One entry vs N** — the data length is the only difference between a progress ring and a gauge, which is why they are one component rather than two.

**`max`** — on `"auto"` a single ring is always full, because its own value is the largest present. That says nothing; a fixed `max` is what makes an arc mean "this much _of_ something".

**`track`** — the neutral backing ring is what makes a short arc read as a measurement against a whole rather than a floating stroke.

**`size`** — sets radius, height and the centre readout's type step together, so the small steps stay legible.

## States

| State                   | Treatment                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **hover**               | The tooltip follows the cursor, and the mark shows an active dot **in the series' own colour** (the reference hardcodes brand on every series — a bug at more than one). |
| **empty** (`data` `[]`) | `emptyMessage`, centred in the plot box. **The engine is never mounted** — a chart over `[]` renders axes with no domain and looks broken rather than empty.             |
| **too many series**     | A series list longer than the palette cycles, and a dev warning names the count, once per mount.                                                                         |
| **narrow container**    | The container re-measures and the axis thins its ticks (`preserveStartEnd` keeps the first and last).                                                                    |
| **mount**               | No animation, deliberately.                                                                                                                                              |

## Tokens used

See [the family overview](./chart.md#tokens-used) — the whole family draws from one table, and zero
new tokens were added for it.

## Accessibility

The plot is `aria-hidden`; the screen-reader data table beside it is the whole accessible story,
formatted by the same `formatX` / `formatValue`. **Always pass `aria-label`** — it names the
`<figure>` and captions the table. Full reasoning, including why `accessibilityLayer` is not used:
[the family overview](./chart.md#accessibility).

## Fixed by design (what we deliberately do NOT expose)

The [family-wide list](./chart.md#fixed-by-design--the-whole-family) applies in full: not `seamless`,
no header props, no mount animation, no arbitrary colours, no compound parts, no engine passthrough,
no `useChart()` hook, no aggregation. Specific to this component:

- **`label` / `description` ARE allowed here**, and they are the family's one exception to plot-only chrome. The reason is structural rather than stylistic: they are SVG `<text>` painted inside the ring, not card chrome, and the space they occupy belongs to the plot — a caller cannot compose that from outside. A gauge without its centre readout is not a gauge.
- **No `height`.** `size` sets it, as on the pie.
- **No legend `reversed` option.** The reference's legend carries one for this chart. Measured, `data[0]` is the innermost ring (radii 91 · 110 · 130 in data order), so rows read top-down already match rings read inside-out and the flag had nothing to do.

## Do / Don't

**Do** set an explicit `max` on a single-ring gauge — on `"auto"` it is always full.

**Do** put the denominator in `description` (`"of 250 seats"`), so the proportion in `label` has a referent.

**Don't** stack more than three or four rings; concentric arcs get hard to attribute.

**Don't** reach for a `height` prop. `size` is the knob, as on the pie.
