# BarChart

> Discrete quantities over a category axis — grouped, stacked, horizontal, or banded under a second tier. Bar width and the rounded cap are geometry, not caller choice.

- **Status:** ready
- **Primitive:** [recharts](https://recharts.org) 3.x — **fully hidden**, reached through one file and with no prop passthrough. See [the family overview](./chart.md#the-engine-is-hidden).
- **Import:** `import { BarChart } from "jenosize-ui"`
- **Peer deps:** none. `recharts` is a plain dependency, never a peer.

Part of the [chart family](./chart.md), which owns the shared concepts: the palettes, formatting, the
accessibility model and the token table.

## Anatomy

```
<figure aria-label>              ← names the chart
 ├─ plot wrapper  aria-hidden     ← the engine's <svg>
 │   ├─ category axis             ← x, or y when layout="bars"
 │   └─ band axis (xGroup only)   ← a SECOND tier on the same categories and the same scale
 └─ <div class="sr-only">         ← the data table; `xGroup` appears as a real column
     └─ <table>
```

The band tier reuses tier 1's scale rather than collapsing the group values into their own domain.
That is what makes a label centre over its own run when groups are unequal in size — see Variants.

## Usage

```tsx
import { BarChart, Card } from "jenosize-ui";

<Card>
  <p className="text-sm font-medium text-secondary">Signups by channel</p>
  <BarChart
    data={[
      { half: "H1", quarter: "Q1", organic: 120, paid: 80 },
      { half: "H1", quarter: "Q2", organic: 145, paid: 96 },
      { half: "H2", quarter: "Q3", organic: 138, paid: 110 },
    ]}
    x="quarter"
    xGroup="half"
    series={[
      { key: "organic", label: "Organic" },
      { key: "paid", label: "Paid" },
    ]}
    stacked
    aria-label="Signups by channel"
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
| `stacked`      | `boolean`                                          | `false`                     | Stack instead of grouping side by side. The rounded cap then goes on the **topmost member only**.                                                                                                                                                                                                   |
| `layout`       | `"columns" \| "bars"`                              | **`"columns"`**             | `columns` = upright, `bars` = horizontal. Ours, not the engine's, which spells upright bars "vertical". Switching it also swaps the axis roles.                                                                                                                                                     |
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

**`stacked`** — grouped compares a series across categories; stacked gives you the total and takes away every comparison except the bottom band, whose baseline is the only flat one.

**`layout`** — `bars` is for prose category labels, which read along a row rather than under one. It swaps the axis roles as well as the orientation; getting only half of that right renders an empty chart with no error.

**`xGroup`** — a second tier under the category axis. Bands are **runs in data order**: two non-adjacent runs of the same label render as two bands, because that is what the data says. Each label centres over its **own** run, so unequal groups (two months, then four) still line up — the obvious implementation spreads collapsed groups evenly and silently puts every label over the wrong bars.

**Negative values** — bars grow downward from zero and a zero rule appears, but only when the domain actually crosses zero. It is computed from the data, never a prop.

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

- **No `maxBarSize` / `barGap` / `barCategoryGap`.** Bar width is geometry derived from the size step; exposing it would hand the engine's layout API to callers and make it ours to preserve.
- **`xGroup` is a KEY, not a nested structure.** The grouping already lives in a column of these wide rows — a nested `{ label, categories }` prop would be a second copy of the same fact, able to disagree with the data.
- **`xGroup` never aggregates or re-sorts.** It is not `groupBy`; the chart plots the rows it is given, in the order it is given them.

## Do / Don't

**Do** reach for `layout="bars"` when the category labels are prose.

**Do** sort your rows before passing them if you want one band per label — the chart will not reorder them for you.

**Don't** use `stacked` to compare anything but the bottom series; only its baseline is flat.

**Don't** expect `xGroup` to sum anything. It bands an axis; it does not aggregate.
