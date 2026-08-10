# AreaChart

> A filled trend over a category axis. Wide-row `data` plus an ordered `series[]`; the band under each line is a gradient, a flat wash, or nothing at all.

- **Status:** ready
- **Primitive:** [recharts](https://recharts.org) 3.x — **fully hidden**, reached through one file and with no prop passthrough. See [the family overview](./chart.md#the-engine-is-hidden).
- **Import:** `import { AreaChart } from "jenosize-ui"`
- **Peer deps:** none. `recharts` is a plain dependency, never a peer.

Part of the [chart family](./chart.md), which owns the shared concepts: the palettes, formatting, the
accessibility model and the token table.

## Anatomy

```
<figure aria-label>              ← names the chart; legal inside a <Card>, which is a <div>
 ├─ plot wrapper  aria-hidden     ← the engine's <svg>
 │   └─ <defs>                    ← ONE <linearGradient> per filled series, id scoped by React.useId()
 └─ <div class="sr-only">         ← the data table: every value, formatted identically
     └─ <table>
```

The gradient scoping matters: the reference hardcodes `id="gradient"` and reuses it for every series,
which paints series 2 in series 1's colour and lets a second chart on the page steal the first's
fill.

## Usage

```tsx
import { AreaChart, Card } from "jenosize-ui";

<Card>
  <p className="text-sm font-medium text-secondary">Monthly revenue</p>
  <AreaChart
    data={[
      { month: "Jan", revenue: 42 },
      { month: "Feb", revenue: 51 },
      { month: "Mar", revenue: 48 },
    ]}
    x="month"
    series={[{ key: "revenue", label: "Revenue" }]}
    legend="none"
    formatValue={(v) => `$${v}k`}
    aria-label="Monthly revenue"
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
| `fill`         | `"gradient" \| "solid" \| "none"`                  | **`"gradient"`**            | How the band under each line is painted. ONE union, never a `gradient`+`solid` boolean pair. `"none"` is an outline.                                                                                                                                                                                |
| `band`         | `"detached" \| "flush"`                            | **`"detached"`**            | Where the band sits relative to its own line. `detached` is the reference's 6px seam; `flush` removes it. Applies to `gradient` and `solid` alike, so it is not part of `fill`.                                                                                                                     |
| `stacked`      | `boolean`                                          | `false`                     | Stack instead of overlay. **Forces `fill` to `"solid"` when it would be `"none"`** — a stacked outline is unreadable, so it is a derived cascade rather than a warning about a state the type allows.                                                                                               |
| `curve`        | `"monotone" \| "linear" \| "step"`                 | **`"monotone"`**            | Interpolation between points.                                                                                                                                                                                                                                                                       |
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

**`fill`** — `gradient` fades to nothing at the axis; `solid` is a flat wash that reads better stacked; `none` is an outline, which is how the reference draws its secondary series.

**`band`** — `detached` shoves the fill 6px down so a hairline of background separates it from its own line (the reference's look, and what keeps the wash off the axis rule — the shove and the matching bottom clip are one recipe). `flush` drops both halves and the wash starts at the stroke. Reach for `flush` when the bands are `stacked`, where a seam per member reads as missing data, or on a short plot where 6px is a visible slice of the value axis.

**`stacked`** — overlaid, each series is read against the axis; stacked, each is read against the one below and the top edge becomes the total. A different question, so choose it deliberately.

**`curve`** — every interpolation is a claim about data you do not have. `monotone` smooths without overshooting, `linear` is honest when readers measure between points, `step` says the value held until it changed.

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

- **No per-series `fill`.** The fill is the chart's treatment, not a series' identity; a mixed chart is what `fill="none"` on the whole chart plus one emphasised colour already covers.
- **The area clip is not configurable.** A translate plus `clip-path: inset(0 0 6px 0)` keeps the gradient's bottom edge off the axis rule. It looks like a hack because it is one, and removing it puts a grey band on the x-axis.

## Do / Don't

**Do** use `stacked` when the total is the point, and leave it off when the comparison is.

**Do** wrap it in a `<Card>` and write the header yourself — that is the intended composition, not a workaround.

**Don't** ask for `stacked` with `fill="none"`; it is silently promoted to `"solid"`, because a stacked outline has no readable rendering.

**Don't** plot more than six series. The ramp cycles, and two identical colours in one legend is not a chart.
