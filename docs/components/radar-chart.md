# RadarChart

> A multi-series comparison over a shared set of spokes. Wide rows plus `series[]`, exactly like the cartesian trio — only the projection differs, and the category column is called `angle` because there is no x.

- **Status:** ready
- **Primitive:** [recharts](https://recharts.org) 3.x — **fully hidden**, reached through one file and with no prop passthrough. See [the family overview](./chart.md#the-engine-is-hidden).
- **Import:** `import { RadarChart } from "jenosize-ui"`
- **Peer deps:** none. `recharts` is a plain dependency, never a peer.

Part of the [chart family](./chart.md), which owns the shared concepts: the palette, formatting, the
accessibility model and the token table.

## Anatomy

```
<figure aria-label>              ← names the chart
 ├─ plot wrapper  aria-hidden     ← the engine's <svg>
 │   ├─ angle axis                ← one spoke per row, labels placed from each spoke's own angle
 │   └─ radius axis               ← `gridRings` pill-backed ticks (4 by default), measured with getBBox and guarded
 └─ <div class="sr-only">         ← the data table
     └─ <table>
```

The radius tick measures its own text and resizes its pill to fit. `getBBox()` does not exist in
jsdom, so the measurement is guarded and falls back to a fixed rect — the visual gate proves the
measured path, and the unit suite only needs it not to crash.

## Usage

```tsx
import { Card, RadarChart, token } from "jenosize-ui";

<Card>
  <p className="text-sm font-medium text-secondary">Capability review</p>
  <RadarChart
    data={[
      { area: "Speed", thisYear: 80, lastYear: 55 },
      { area: "Coverage", thisYear: 62, lastYear: 71 },
      { area: "Accuracy", thisYear: 90, lastYear: 74 },
    ]}
    angle="area"
    series={[
      { key: "thisYear", label: "This year" },
      { key: "lastYear", label: "Last year" },
    ]}
    palette={[token("utility-brand-600"), token("utility-blue-600")]}
    max={100}
    aria-label="Capability review"
  />
</Card>;
```

## Props

| Prop           | Type                                               | Default                     | Description                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------- | -------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`         | `readonly T[]`                                     | —                           | One row per spoke, with a column per series.                                                                                                                                                                                                                                                                                                                                                             |
| `angle`        | `keyof T & string`                                 | —                           | The category column — one spoke per row. Named `angle` rather than `x` because there is no x here.                                                                                                                                                                                                                                                                                                       |
| `series`       | `readonly ChartSeries<NoInfer<T>>[]`               | —                           | `{ key, label, color? }` per plotted column. **Order drives colour order.**                                                                                                                                                                                                                                                                                                                              |
| `palette`      | `readonly string[]`                                | **`[]`**                    | An ordered list of CSS colours; `[]` is the house brand ramp. A multi-series radar wants distinct hues — see Variants. `token("utility-blue-600")` spells a house colour as a value. See [the family overview](./chart.md#the-palette).                                                                                                                                                                  |
| `max`          | `number \| "auto"`                                 | **`"auto"`**                | Radius domain. A fixed value is what makes two radars comparable side by side.                                                                                                                                                                                                                                                                                                                           |
| `gridRings`    | `number`                                           | `4`                         | Concentric grid rings — **and therefore the pill values**, since a ring IS a labelled tick. A **target, not a guarantee**: the engine rounds the domain into whole steps, so a small one yields fewer (`gridRings={5}` on `[0,5]` renders 4) and anything under 2 floors to 2. Round labels are arithmetic — on `[0,100]`, 3 → `0/50/100` and 5 → `0/25/50/75/100`, while the default 4 → `0/35/70/100`. |
| `height`       | `number`                                           | `320`                       | Plot height in px.                                                                                                                                                                                                                                                                                                                                                                                       |
| `legend`       | `"top" \| "right" \| "bottom" \| "left" \| "none"` | **`"bottom"`**              | Placement, in normal flow beside the plot. ONE union, never a `showLegend`+`legendPosition` pair — and every member names the side it actually uses.                                                                                                                                                                                                                                                     |
| `formatValue`  | `(value: number) => string`                        | `(v) => v.toLocaleString()` | Formats the tooltip and the data table.                                                                                                                                                                                                                                                                                                                                                                  |
| `tooltip`      | `boolean`                                          | `true`                      | Show the hover tooltip.                                                                                                                                                                                                                                                                                                                                                                                  |
| `tooltipTone`  | `"surface" \| "inverse"`                           | `"surface"`                 | The hover tooltip's surface — the SAME union `<Tooltip>` takes. Both members are correct in **both themes** (the light/dark split lives in the tokens); this picks the tooltip's relationship to the page. `surface` is a raised panel, `inverse` the always-dark chip for a dark stage or imagery.                                                                                                      |
| `emptyMessage` | `string`                                           | `"No data to display"`      | Shown when `data` is empty; the engine is not mounted.                                                                                                                                                                                                                                                                                                                                                   |
| `aria-label`   | `string`                                           | `undefined`                 | Names the `<figure>` and captions the data table.                                                                                                                                                                                                                                                                                                                                                        |
| `labels`       | `ChartLabels`                                      | —                           | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                                                                                                                                      |
| `className`    | `string`                                           | `undefined`                 | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                                                                                                                              |

## Variants

**`palette`** — radar polygons overlap and are filled at 20%, so two shades of one hue stop being separable exactly where the chart is most interesting. Distinct hues are usually right here; the default `[]` brand ramp is not.

**`max`** — on `"auto"` each chart scales to its own largest value, so two radars of very different magnitudes look identical. A fixed `max` is the only thing that keeps a side-by-side honest, which is the actual use for the prop.

**Spoke count** is just the row count. Labels are placed from each spoke's own angle, so 5, 7 and 9 all read correctly with nothing to retune.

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

- **The column is `angle`, not `x`.** A radar has no x axis; reusing the cartesian name would put a lie in every call site.
- **No per-index label nudging.** The reference nudges its spoke labels by index, tuned for its own 7-spoke weekday radar and silently wrong at any other count. Placement here derives from the angle instead.
- **No `xGroup`.** There is no category axis to band — the categories are directions.
- **`gridRings` is a `number`, not the union `3 | 4 | 5` it looks like.** A named union must own every behaviour derived from it, and this one cannot: the engine's tick count is a target fed to a nice-number stepper, so the rendered count depends on the caller's own domain (`gridRings={5}` on `[0,5]` returns 4; anything under 2 floors to 2). It would promise counts the engine declines to draw. Open by design, with a dev-mode tripwire for the values that are otherwise absorbed silently.
- **The ring size is bound by `height`, never by width.** The radius is `min(width − 128, height − 64) / 2`, and the margin those constants come from IS the band the spoke labels are painted in. A wider card adds side air, not a bigger ring — to grow the plot, raise `height`.

## Do / Don't

**Do** set a fixed `max` whenever two radars will be seen together.

**Do** pass distinct hues for more than one series.

**Don't** put more than three series on one radar; overlapping filled polygons stop being readable fast.

**Don't** use a radar when the categories have a natural order — that is a line chart.
