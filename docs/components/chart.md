# Chart family — shared concepts

> **This is not a component spec.** It is the overview the six chart specs share: the hidden engine, the palette, formatting, the accessibility model, and the tokens. Each component's own props live in its own spec — [area-chart](./area-chart.md) · [bar-chart](./bar-chart.md) · [line-chart](./line-chart.md) · [pie-chart](./pie-chart.md) · [radar-chart](./radar-chart.md) · [radial-chart](./radial-chart.md).

Six components, one engine:

| Component                          | Data channel                         | For                                                          |
| ---------------------------------- | ------------------------------------ | ------------------------------------------------------------ |
| [`AreaChart`](./area-chart.md)     | wide rows ＋ `series[]`              | a filled trend over a category axis                          |
| [`BarChart`](./bar-chart.md)       | wide rows ＋ `series[]`              | discrete quantities, grouped · stacked · horizontal · banded |
| [`LineChart`](./line-chart.md)     | wide rows ＋ `series[]`              | an unfilled trend                                            |
| [`PieChart`](./pie-chart.md)       | `ChartDatum[]`                       | part-to-whole                                                |
| [`RadarChart`](./radar-chart.md)   | wide rows ＋ `series[]` over `angle` | multi-axis comparison                                        |
| [`RadialChart`](./radial-chart.md) | `ChartDatum[]`                       | a progress ring or a concentric gauge                        |

## The engine is hidden

[recharts](https://recharts.org) 3.x does the rendering, reached through exactly **one** file
(`src/components/chart/primitives.ts`). No recharts vocabulary appears in a public type, a prop, a doc
example or a playground snippet, and there is **no prop passthrough** — the same containment
`useTable` holds over @tanstack/react-table and `day-picker.tsx` holds over react-day-picker.

The grep that keeps it honest:

```bash
grep -rn "recharts" src/ --include='*.ts' --include='*.tsx' \
  | grep -v "src/components/chart/primitives.ts"
# must return nothing but comments
```

`recharts` is a plain **dependency**, never a peer: an unmet optional peer installs nothing, and a
consumer would get a chart-less build with no error.

`src/components/chart/` is an **unregistered internals directory** — the `src/components/field/`
pattern. It holds the shared renderer, frame, tooltip, legend, palette, band maths and data table.
Nothing in it is exported.

## Data shape

**Wide rows.** One object per x-value with a column per series, and an ordered `series[]` naming
which columns to plot:

```tsx
<BarChart
  data={[
    { month: "Jan", desktop: 186, mobile: 80 },
    { month: "Feb", desktop: 305, mobile: 200 },
  ]}
  x="month"
  series={[
    { key: "desktop", label: "Desktop" },
    { key: "mobile", label: "Mobile" },
  ]}
  aria-label="Visitors by device"
/>
```

`series[].key` is `keyof T & string`, threaded from `data` with `NoInfer`, so a typo is a compile
error rather than an empty chart. **Series order drives colour order** — a keyed record could not
promise that, because object key order is not a language guarantee.

The polar pair takes a flat `ChartDatum[]` instead (`{ label, value, color? }`), because a slice or a
ring has no category axis to key against.

```ts
type ChartColor = string; // any CSS colour value
type ChartPalette = readonly ChartColor[]; // `[]` — the default — is the house brand ramp
type ChartCurve = "monotone" | "linear" | "step";
type ChartSize = "xs" | "sm" | "md" | "lg";
type ChartLegendPlacement = "top" | "right" | "bottom" | "left" | "none";

interface ChartSeries<T> {
  key: keyof T & string;
  label: string;
  color?: ChartColor;
}
interface ChartDatum {
  label: string;
  value: number;
  color?: ChartColor;
}
```

## The palette

`palette` is an **ordered list of CSS colours**. Series with no explicit `color` take them in order,
and past the list's length it cycles.

```tsx
import { token } from "jenosize-ui";

<BarChart data={rows} series={series} palette={[token("utility-blue-600"), token("utility-green-600"), "#e11d48"]} />;
```

**`[]` is the default, and it means the house brand ramp** — `utility-brand-700 → -200`, six steps.
That is correct for **ordinal** series (this year / last year / forecast), where a hue would imply a
category that isn't there: a three-series revenue trend rendered green/amber/red reads as _semantic
state_ when it isn't. For series that genuinely are separate categories — a pie's slices, a radar's
overlapping polygons — pass distinct hues.

A palette shorter than the series list cycles and emits **one** dev warning per mount, naming the
count. A silent wrap would hide the caller's mistake, and seven copies of the same warning is noise
nobody reads. The warning counts **this** palette's steps, so a five-colour list warns at six series.

### Any CSS colour — and why it wasn't always

`ChartColor` is `string`: `"#e11d48"`, `"oklch(62% .21 25)"`, `"var(--color-utility-blue-600)"`, or
`token("utility-blue-600")`. It used to be a closed union over the six hues `theme.css` declares, and
the reason was mechanical rather than aesthetic — **the colour travelled as a Tailwind class**
(`text-utility-blue-600`) resolved by `fill="currentColor"`. Tailwind scans source text, so an
undeclared or computed class emits nothing at all: no warning, no error, no gate, just an unpainted
mark. Six hues was not a design ceiling, it was the largest set that could be written as literals.

The colour now travels as `style={{ color }}` (`src/components/chart/palette.ts`), which a scanner
never has to see, so the ceiling is gone — nine series get nine distinct colours.

**What replaced the type guarantee.** Two things, because a `string` prop cannot carry one:

- **`token()`** (`jenosize-ui` / `jenosize-ui/helper`) takes a **generated closed union** of every
  `--color-*` role `theme.css` declares and returns `var(--color-…)`. A typo is a compile error.
  Reach for it for any house colour; hand-writing `var(--color-…)` works but nothing checks it.
- **A dev-mode tripwire** warns when a value is not a CSS colour at all (a stray class string), and
  warns by NAME on the six old hues — `"green"`, `"red"` and `"blue"` are valid CSS colours, so they
  would otherwise silently paint the CSS colour instead of the house token.

Neither catches a misspelled `var(--nope)`: that is valid CSS, invalid at computed-value time, and
falls back to the inherited colour in silence. `token()` exists precisely so you never write one.

> **`@theme static` in `theme.css` is load-bearing for this.** Tailwind tree-shakes `@theme` vars
> nothing references out of `:root`; measured, that pruned 9 of 127 — harmless for a token read
> through a class, silent light-mode-only breakage for one read as a value. `pnpm styles:check`
> asserts every declared colour token reaches the shipped `:root`.

## Formatting

`formatValue?: (value: number) => string` reaches the **value ticks, the tooltip rows and the
screen-reader table** from one prop, so a tooltip showing `1204` beside an axis showing `1.2k` cannot
happen. `formatX` does the same for the category tick, the tooltip title and the table's row headers.

Both are **functions**, never format strings — the same lesson as `formatValue` elsewhere in the
library.

## Accessibility

**The plot is `aria-hidden`, and the screen-reader data table is the whole accessible story.** Every
chart renders a `<table>` inside a `sr-only` wrapper beside the plot: a `<caption>` from `aria-label`,
a `<th scope="col">` per series, a `<th scope="row">` per x-value — formatted by the same
`formatX` / `formatValue` the plot uses, so the two can never disagree.

An SVG is unreadable to a screen reader no matter how many ARIA attributes it carries, so shipping
the numbers as a real table is the honest version rather than a fallback.

**`accessibilityLayer` is deliberately not used.** It buys keyboard tooltip traversal, but measured it
puts `role="application"` and `tabindex="0"` on the `<svg>`. Axe passes that, but `role="application"`
instructs a screen reader to hand every keystroke to the widget — a large claim for a static plot.
Leaving the SVG merely _exposed_ is worse than either option: its axis and legend text would be
announced as loose fragments around the table, so the same numbers get read twice, once meaninglessly.

> The `sr-only` class goes on a wrapping `<div>`, not on the `<table>`. Table layout treats
> `width`/`height` as minimums, so a `sr-only` table keeps its full intrinsic size (measured 336×167)
> — hidden, but not collapsed.

**Always pass `aria-label`.** Without it the `<figure>` has no accessible name and the table has no
caption. Colour is never the only channel: every series is named in the legend and in the table.

All six components carry a gated `toHaveNoViolations` assertion in their own folder's test file.

## Tokens used

| Token                                                            | Where                                                                    |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `utility-brand-200…700`                                          | the `brand` series ramp, and the gradient stops under a filled area      |
| `utility-{brand,blue,green,amber,red,neutral}-600`               | what `token("utility-<hue>-600")` reaches to spell a house palette value |
| `utility-neutral-100`                                            | grid rules, the polar grid, the radial track ring                        |
| `utility-neutral-200`                                            | the rule between two bands of a banded axis                              |
| `utility-neutral-200/20`                                         | the bar chart's hover cursor wash                                        |
| `utility-neutral-300`                                            | the zero baseline                                                        |
| `utility-neutral-50` · `border-secondary_alt`                    | the radar's pill-backed radius tick                                      |
| `utility-neutral-700`                                            | radar spoke labels                                                       |
| `text-quaternary`                                                | axis ticks and band labels — the named axis-label role                   |
| `text-tertiary`                                                  | the inherited default, legend rows, the gauge's centre caption           |
| `text-primary`                                                   | the gauge's centre figure                                                |
| `bg-primary-solid` · `text-fg-white` · `tooltip-supporting-text` | the tooltip surface, title and rows — **the same recipe as `<Tooltip>`** |
| `border-secondary_alt` (as `ring-secondary_alt`)                 | the legend swatch's hairline                                             |
| `bg-primary` (as `fill-bg-primary`)                              | the active dot's centre                                                  |

**Zero new tokens** were added for this family. Five leftover categorical ramps once sat unread in
`theme.css` and were deleted for exactly that reason; `utility-*` already covers it, with no new
contrast pairs.

## Fixed by design — the whole family

Each spec repeats only what is specific to it; these hold for all six.

- **Not `seamless`.** A plot has no box to strip and never sits in an `<Input>` add-on. The chart
  draws no border, ring, shadow or background at all — the surface beneath it is the caller's `<Card>`.
- **No `title` / `description` / `value` header props.** Chrome is plot-only: the caller wraps the
  chart in a `<Card>` and writes their own header. Built-in header props would duplicate `<Card>` plus
  a heading and create two ways to write one thing. _(`RadialChart`'s `label` / `description` are the
  exception that proves it — SVG text painted inside the ring, not card chrome.)_
- **No mount animation, and no `animate` prop.** The reference ships none, the look has none, and a
  mount animation is exactly what would make two pixel baselines flake under a 1% diff ratio.
- **The tooltip is the exception, and it is not an `animate` prop either — the library owns the
  timing.** The readout **appears at the pointer** and **glides** from one x-position to the next; the
  glide is what makes it read as one object moving rather than four tooltips blinking, so it is kept.
  What is removed is recharts' idea of _when_ to animate. Its wrapper stays mounted at
  `translate(0, 0)`, hidden by `visibility`, and a chart's first hover renders it TWICE — once with an
  unmeasured content box, which resolves to the plot's top-left corner, then again at the pointer once
  measured. With the engine's own transition on, the first hover therefore **flies in from the corner**
  and catches up 400ms later. `isAnimationActive` is all-or-nothing and there is no "skip the first
  transition", so every chart passes `NO_ANIMATION` to `<Tooltip>` and `usePointerFollow`
  (`ChartTooltip.tsx`) applies `TOOLTIP_FOLLOW` — recharts' own 400ms ease, so the glide is unchanged —
  two animation frames after the tooltip appears. It yields to `prefers-reduced-motion`.
- **No colour surface beyond `palette` and `color`.** There is no `className` on a mark, no
  `fill`/`stroke` passthrough and no theme override. The VALUES inside those two props are open —
  any CSS colour, `token()` for a house one — but where a colour may be applied is not.
- **No compound parts.** Tier A, flat-only: no `Chart.Tooltip`, no `Chart.Legend`, not even
  internally exported. A compound here unlocks nothing a prop cannot say.
- **No `<Legend>` in any chart's tree — the legend is laid out in normal flow, on all four sides.**
  Recharts lays its own out in space it subtracts from the PLOT AREA. That is survivable for the
  cartesian trio, whose marks are drawn relative to that area and simply shrink, and wrong for the
  polar three, whose radius is a fixed pixel ladder (`PIE_SIZE` / `RADIAL_SIZE`) that cannot shrink
  into it: a horizontal legend was drawn straight over the arcs — `PIE_SIZE`'s `height` **is**
  `2 × outer`, so a four-item legend printed on the donut at the shipped default — and a vertical
  one sat ~180px away at 1440px, pinned to the container's right edge while the plot re-centred in
  the remainder. Even where the reservation "worked", the resulting gap was a residue of the
  engine's box arithmetic rather than a number anyone chose. `ChartFrame` therefore owns the layout
  for the whole family: one flex direction per side, one `LEGEND_GAP`, and the legend is
  `aria-hidden` like the plot (the data table remains the whole accessible story). Two consequences:
  **`height` is the PLOT's height**, not the plot-plus-legend box, and `left`/`right` cost a flex
  direction rather than a second engine code path.
- **Every `legend` member names the side it actually uses.** The first cut shipped `"top"` for the
  reference's desktop layout — a vertical stack pinned to the RIGHT. A member that lies about its
  own side is the §4 failure exactly, so that layout is now `"right"`, it is still the cartesian
  default (the pixels did not move), and `"top"` means a horizontal row above the plot.
- **A polar chart's box IS its drawing.** `RADIAL_SIZE.height` is `2 × outer` at every step, like
  `PIE_SIZE`; the reference's own heights ran 24px taller than the gauge, and that slack is
  invisible until something has to sit next to the plot — a legend 8px from the box measured ~40px
  from the ink. The radar reaches the same place from the other side: `MARGIN.radar` reserves the
  band its spoke labels are painted in, and `outerRadius="100%"` then grows the ring until the
  labels touch the box. The pair it replaced (zero margin, a `72%` guess) was wrong at both ends —
  45px of dead space above and below when wide, and clipped labels the moment a side legend
  narrowed the plot.
- **No engine prop passthrough.** No `margin`, no `maxBarSize`, no `innerRadius`, no `barGap`. Those
  are geometry derived from the size step, and passing them through would make recharts' API ours to
  keep compatible forever.
- **No `useChart()` hook.** Charts are stateless and hover/active state belongs to the engine, so an
  exclusive-hook API would be ceremony with nothing in it. `state:check` therefore has nothing to
  check here, and that is intended.
- **No aggregation.** `xGroup` bands an axis; it never sums, averages or re-sorts. The chart plots the
  rows it is given, in the order it is given them.
