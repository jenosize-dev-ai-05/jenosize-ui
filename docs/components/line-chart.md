# LineChart

> An unfilled trend over a category axis. Renders a real `<Line>`, so it never carries an area's clip hack — and its stroke treatments say what a line IS: measured, sampled, or projected.

- **Status:** ready
- **Primitive:** [recharts](https://recharts.org) 3.x — **fully hidden**, reached through one file and with no prop passthrough. See [the family overview](./chart.md#the-engine-is-hidden).
- **Import:** `import { LineChart } from "jenosize-ui"`
- **Peer deps:** none. `recharts` is a plain dependency, never a peer.

Part of the [chart family](./chart.md), which owns the shared concepts: the palettes, formatting, the
accessibility model and the token table.

## Anatomy

```
<figure aria-label>              ← names the chart
 ├─ plot wrapper  aria-hidden     ← the engine's <svg>, with no <defs> — a line has no gradient
 └─ <div class="sr-only">         ← the data table
     └─ <table>
```

The reference renders both its area and its line charts from ONE area chart with `fill="none"`. That
works, but every line then carries the area's clip hack — a translate plus a clip-path that exists
only to keep a gradient off the axis rule. Two components, two honest primitives.

## Usage

```tsx
import { Card, LineChart } from "jenosize-ui";

<Card>
  <p className="text-sm font-medium text-secondary">p95 latency</p>
  <LineChart
    data={[
      { week: "W1", actual: 148, target: 300 },
      { week: "W2", actual: 342, target: 300 },
      { week: "W3", actual: 214, target: 300 },
    ]}
    x="week"
    series={[
      { key: "actual", label: "Actual" },
      { key: "target", label: "Budget", color: "neutral" },
    ]}
    dots
    formatValue={(v) => `${v} ms`}
    aria-label="p95 latency against budget"
  />
</Card>;
```

## Props

| Prop           | Type                                               | Default                     | Description                                                                                                                                                                                                                                                                                         |
| -------------- | -------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`         | `readonly T[]`                                     | —                           | One row per x-value, with a column per series.                                                                                                                                                                                                                                                      |
| `x`            | `keyof T & string`                                 | —                           | The category-axis column.                                                                                                                                                                                                                                                                           |
| `xGroup`       | `keyof T & string`                                 | `undefined`                 | A SECOND column that groups adjacent categories into bands — a two-tier category axis. Bands are runs in **data order**, never a re-sort. Nests one level.                                                                                                                                          |
| `series`       | `readonly ChartSeries<NoInfer<T>>[]`               | —                           | `{ key, label, color? }` per plotted column. **Order drives colour order.**                                                                                                                                                                                                                         |
| `curve`        | `"monotone" \| "linear" \| "step"`                 | **`"monotone"`**            | Interpolation between points.                                                                                                                                                                                                                                                                       |
| `dashed`       | `boolean`                                          | `false`                     | A dashed stroke (`6 4`, butt cap). Applies to every series — there is no per-series `dashed`.                                                                                                                                                                                                       |
| `dots`         | `boolean`                                          | `false`                     | A dot at every point, not only the hovered one.                                                                                                                                                                                                                                                     |
| `palette`      | `"brand" \| "categorical"`                         | **`"brand"`**               | Colours the series with no explicit `color`. See [the family overview](./chart.md#the-two-palettes).                                                                                                                                                                                                |
| `height`       | `number`                                           | `240`                       | Plot height in px. The one genuinely open scalar here; a non-positive value dev-warns.                                                                                                                                                                                                              |
| `legend`       | `"top" \| "right" \| "bottom" \| "left" \| "none"` | **`"right"`**               | Placement, in normal flow beside the plot. ONE union, never a `showLegend`+`legendPosition` pair — and every member names the side it actually uses.                                                                                                                                                |
| `grid`         | `boolean`                                          | `true`                      | Rules across the value axis.                                                                                                                                                                                                                                                                        |
| `xLabel`       | `string`                                           | `undefined`                 | Category-axis title. Also names the data table's row-header column.                                                                                                                                                                                                                                 |
| `yLabel`       | `string`                                           | `undefined`                 | Value-axis title.                                                                                                                                                                                                                                                                                   |
| `formatX`      | `(value: T[keyof T]) => string`                    | `String(value)`             | Formats the category tick, the tooltip title and the table's row headers.                                                                                                                                                                                                                           |
| `formatValue`  | `(value: number) => string`                        | `(v) => v.toLocaleString()` | Formats the value ticks, the tooltip rows **and** the table, from ONE prop. A function, never a format string.                                                                                                                                                                                      |
| `tooltip`      | `boolean`                                          | `true`                      | Show the hover tooltip.                                                                                                                                                                                                                                                                             |
| `tooltipTone`  | `"surface" \| "inverse"`                           | `"surface"`                 | The hover tooltip's surface — the SAME union `<Tooltip>` takes. Both members are correct in **both themes** (the light/dark split lives in the tokens); this picks the tooltip's relationship to the page. `surface` is a raised panel, `inverse` the always-dark chip for a dark stage or imagery. |
| `emptyMessage` | `string`                                           | `"No data to display"`      | Shown in the plot box when `data` is empty; the engine is not mounted.                                                                                                                                                                                                                              |
| `aria-label`   | `string`                                           | `undefined`                 | Names the `<figure>` and captions the screen-reader data table.                                                                                                                                                                                                                                     |
| `className`    | `string`                                           | `undefined`                 | **Layout/spacing only**, merged via `cn()`. Never restyles an axis, a mark or the tooltip.                                                                                                                                                                                                          |

## Variants

**`dots`** — use it when readers need to see _where_ the samples are, not just the shape between them. A single-point dataset needs it, because one point has no line to be.

**`dashed`** — for a line that is not measured: a target, a forecast, a projection.

**`curve`** — as on the area chart. `step` in particular makes a specific claim: the value held until it changed.

## States

| State                   | Treatment                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **hover**               | The tooltip follows the cursor, and the mark shows an active dot **in the series' own colour** (the reference hardcodes brand on every series — a bug at more than one). |
| **empty** (`data` `[]`) | `emptyMessage`, centred in the plot box. **The engine is never mounted** — a chart over `[]` renders axes with no domain and looks broken rather than empty.             |
| **too many series**     | The palette cycles past six and a dev warning names the count, once per mount.                                                                                           |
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

- **No per-series `dashed`.** One dashed series among solid ones is a distinction the legend cannot express, because the swatch is a filled dot — the reader would see two identical dots over two different lines. If it is ever needed, that is the signal to add a `variant` to `ChartSeries` deliberately, and to give the swatch a shape.
- **No area fill.** That is `<AreaChart>`; the split is what keeps this component free of the clip hack.

## Do / Don't

**Do** turn on `dots` for sparse data — and always for a single point.

**Do** model a threshold as another series with its own `color`, rather than looking for a reference-line prop.

**Don't** reach for `dashed` to distinguish one series from another; it applies to the whole chart.

**Don't** use `curve="monotone"` when readers will measure between points — `linear` is the honest one.
