# PieChart

> A part-to-whole breakdown from a flat `ChartDatum[]`. Slices sweep clockwise from twelve in data order, and `size` sets the height because a donut's box is its diameter.

- **Status:** ready
- **Primitive:** [recharts](https://recharts.org) 3.x — **fully hidden**, reached through one file and with no prop passthrough. See [the family overview](./chart.md#the-engine-is-hidden).
- **Import:** `import { PieChart } from "jenosize-ui"`
- **Peer deps:** none. `recharts` is a plain dependency, never a peer.

Part of the [chart family](./chart.md), which owns the shared concepts: the palette, formatting, the
accessibility model and the token table.

## Anatomy

```
<figure aria-label>              ← names the chart
 ├─ plot wrapper  aria-hidden     ← the engine's <svg>; each sector carries its OWN colour class
 └─ <div class="sr-only">         ← the data table: label / value
     └─ <table>
```

Per-slice colour rides on the datum itself and the legend reads the same resolution, so a swatch and
its sector cannot drift apart — no colour context, no threading, and nothing to re-sync when the data
reorders.

## Usage

```tsx
import { Card, PieChart, token } from "jenosize-ui";

<Card>
  <p className="text-sm font-medium text-secondary">Traffic sources</p>
  <PieChart
    data={[
      { label: "Direct", value: 200 },
      { label: "Organic search", value: 350 },
      { label: "Referral", value: 100 },
    ]}
    palette={[token("utility-brand-600"), token("utility-blue-600"), token("utility-green-600")]}
    formatValue={(v) => `${v} sessions`}
    aria-label="Traffic sources"
  />
</Card>;
```

## Props

| Prop           | Type                                               | Default                     | Description                                                                                                                                                                                                                                                                                         |
| -------------- | -------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`         | `readonly ChartDatum[]`                            | —                           | `{ label, value, color? }` per slice. Slice order is data order, sweeping **clockwise from 12 o'clock**.                                                                                                                                                                                            |
| `donut`        | `false \| "thin" \| "regular" \| "thick"`          | **`"regular"`**             | How fat the ring is, or `false` for a solid disc. The band is a fraction of the radius (65% / 50% / 35% inner), so it stays proportional across `size`.                                                                                                                                             |
| `size`         | `"xs" \| "sm" \| "md" \| "lg"`                     | **`"md"`**                  | The radius ladder. **Also sets the height** — a donut's box is its diameter, so this is the one chart with no `height` prop.                                                                                                                                                                        |
| `palette`      | `readonly string[]`                                | **`[]`**                    | Colours the slices with no explicit `color`. An ordered list of CSS colours; `[]` is the house brand ramp. `token("utility-blue-600")` spells a house colour as a value. See [the family overview](./chart.md#the-palette).                                                                         |
| `legend`       | `"top" \| "right" \| "bottom" \| "left" \| "none"` | **`"bottom"`**              | Placement, in normal flow beside the plot. ONE union, never a `showLegend`+`legendPosition` pair — and every member names the side it actually uses.                                                                                                                                                |
| `formatValue`  | `(value: number) => string`                        | `(v) => v.toLocaleString()` | Formats the tooltip and the data table.                                                                                                                                                                                                                                                             |
| `tooltip`      | `boolean`                                          | `true`                      | Show the hover tooltip. A one-slice tooltip inverts: the value is the title, the label the caption.                                                                                                                                                                                                 |
| `tooltipTone`  | `"surface" \| "inverse"`                           | `"surface"`                 | The hover tooltip's surface — the SAME union `<Tooltip>` takes. Both members are correct in **both themes** (the light/dark split lives in the tokens); this picks the tooltip's relationship to the page. `surface` is a raised panel, `inverse` the always-dark chip for a dark stage or imagery. |
| `emptyMessage` | `string`                                           | `"No data to display"`      | Shown when `data` is empty; the engine is not mounted.                                                                                                                                                                                                                                              |
| `aria-label`   | `string`                                           | `undefined`                 | Names the `<figure>` and captions the data table.                                                                                                                                                                                                                                                   |
| `labels`       | `ChartLabels`                                      | —                           | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                                 |
| `className`    | `string`                                           | `undefined`                 | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                         |

## Variants

**`donut`** — the hole is not decoration. It pushes the eye to compare arcs rather than wedge areas, which people read badly.

It is **ONE union, not a `donut: boolean` + `thickness` pair.** That pair can spell
`donut={false} thickness="thick"` — a contradiction whose only possible fix is a dev-warn policing a
state the type invented (AGENTS §4). So the off switch lives inside the union, exactly as `"none"`
does in `ChartLegendPlacement`.

The members are `thin` / `regular` / `thick` and deliberately **not** the `sm`/`md`/`lg` ladder:
`size` already owns that vocabulary on this component, and `<PieChart size="sm" donut="md">` would
read as two size scales fighting. This is a weight axis, so it takes weight words.

The band is stored as the inner radius' **fraction** of the outer (`PIE_DONUT` in
`src/components/chart/shared.ts` — `0.65` / `0.5` / `0.35`), never a per-size pixel column: `size` is
a radius ladder, so a fixed band would read as thick at `xs` and hairline at `lg`. `regular` is
`0.5`, which reproduces the old fixed `inner` column exactly at every step, so adding the union moved
no pixels.

| `donut`     | inner | `xs` band  | `md` band  | `lg` band  |
| ----------- | ----- | ---------- | ---------- | ---------- |
| `"thin"`    | 65%   | 28px       | 42px       | 49px       |
| `"regular"` | 50%   | 40px       | 60px       | 70px       |
| `"thick"`   | 35%   | 52px       | 78px       | 91px       |
| `false`     | 0     | solid disc | solid disc | solid disc |

**`size`** — `xs` · `sm` · `md` · `lg`, setting radius and height together.

**`palette`** — a pie's slices genuinely are separate categories, so distinct hues are usually right here, unlike on a trend where hue would imply a category that isn't there. `[]` (the default) is the monochrome brand ramp. A per-datum `color` wins over the palette.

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

- **No `height`.** `size` sets it; a pixel height could only letterbox a shape whose box is its diameter.
- **No start-angle prop.** Slices sweep clockwise from twelve because that is what every reader expects; the engine's own default (3 o'clock, counter-clockwise) is the thing being corrected.
- **No label callouts or leader lines.** The legend and the tooltip carry the names.

## Do / Don't

**Do** pass distinct hues — a pie's slices are categories, not steps of one thing, so the default brand ramp is the wrong tool here.

**Do** keep the slice count low; a pie with ten slices is a table.

**Don't** look for a `height` prop. `size` is the knob.

**Don't** use a pie to compare two wholes — that is two pies, and readers cannot do it. Use bars.
