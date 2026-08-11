import * as React from "react";

import { Card, LineChart, NumberInput, cn, token } from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav, type SectionNavItem } from "../ui/SectionNav";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

import { clampCount, QUARTERS, seriesList, seriesRows, STATUS_ROWS, STATUS_SERIES, STATUS_SERIES_COLORED } from "./chart-series";

import type { ChartPalette, ColorToken } from "../../src";

/* ── The palettes this control offers ────────────────────────────────────────────────────────────
 *
 * `palette` is an ordered list of CSS colours now, not a named ramp — so the demo has to SHOW a
 * list. `default` is `[]`, the house brand ramp looping. `custom` is nine colours and is MOSTLY
 * house hues spelled with {@link token}, plus three hexes: `theme.css` declares six `utility-*`
 * hues, so a nine-colour list HAS to reach past them — which is exactly the capability the old
 * closed union did not have. They interleave so a two-series chart already shows one of each.
 *
 * ONE source table drives both the rendered chart and the shown snippet, because the two spell a
 * colour differently: `token("utility-blue-600")` is what a reader copies, `var(--color-…)` is
 * what it resolves to, and printing the resolved value would teach the wrong thing.
 *
 * Transcribed into all six chart pages rather than shared, for the same reason `cell` is:
 * `snippet:check` resolves a shown snippet against its OWN file, so an imported const reads as
 * empty and fails the gate. */
const CUSTOM_SPEC: readonly (ColorToken | `#${string}`)[] = [
  "utility-brand-600",
  "#e11d48",
  "utility-blue-600",
  "utility-green-600",
  "#8b5cf6",
  "utility-amber-600",
  "utility-red-600",
  "#14b8a6",
  "utility-neutral-600",
];

const isHex = (c: ColorToken | `#${string}`): c is `#${string}` => c.startsWith("#");

const CUSTOM: ChartPalette = CUSTOM_SPEC.map((c) => (isHex(c) ? c : token(c)));

type PaletteChoice = "default" | "custom";

const PALETTES: Record<PaletteChoice, ChartPalette> = { default: [], custom: CUSTOM };

const PALETTE_OPTIONS = [
  { value: "default", label: "default" },
  { value: "custom", label: "custom" },
] as const;

/** The `const PALETTE = …` preamble a shown snippet needs so it stands on its own — in SOURCE
 *  spelling, so what a reader copies is the `token()` call and not its resolved `var(--color-…)`. */
const paletteConst = (choice: PaletteChoice): string =>
  choice === "default" ? "" : `const PALETTE = [\n${CUSTOM_SPEC.map((c) => (isHex(c) ? `  "${c}",` : `  token("${c}"),`)).join("\n")}\n];\n\n`;

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[300px] items-stretch p-4", stageClassName)} {...props} />;
}

const SECTIONS: readonly SectionNavItem[] = [
  { id: "playground", label: "Playground" },
  { id: "capabilities", label: "Capabilities" },
  { id: "why", label: "Why it's built this way" },
  { id: "scenes", label: "Real screens" },
  { id: "reference", label: "Reference" },
];

/* No `new Date()` anywhere — static labels keep this slug off the visual spec's clock pin. */

const THROUGHPUT = [
  { week: "W1", api: 120, worker: 64 },
  { week: "W2", api: 268, worker: 112 },
  { week: "W3", api: 205, worker: 88 },
  { week: "W4", api: 392, worker: 165 },
  { week: "W5", api: 330, worker: 140 },
  { week: "W6", api: 476, worker: 198 },
];

const THROUGHPUT_SERIES = [
  { key: "api", label: "API" },
  { key: "worker", label: "Worker" },
] as const;

const DATA_LITERAL = `const THROUGHPUT = [
  { week: "W1", api: 120, worker: 64 },
  { week: "W2", api: 268, worker: 112 },
  { week: "W3", api: 205, worker: 88 },
  { week: "W4", api: 392, worker: 165 },
  { week: "W5", api: 330, worker: 140 },
  { week: "W6", api: 476, worker: 198 },
];

const SERIES = [
  { key: "api", label: "API" },
  { key: "worker", label: "Worker" },
];`;

/** `tooltipTone` — the SAME union `<Tooltip>` takes; both members are correct in BOTH themes.
 *  Flip the page theme with either selected to see that this is a surface axis, not a theme switch. */
const TOOLTIP_TONES = ["surface", "inverse"] as const;

/* ------------------------------------------------------------- 1 · playground */

type SinkConfig = {
  curve: "monotone" | "linear" | "step";
  dashed: boolean;
  dots: boolean;
  palette: PaletteChoice;
  legend: "top" | "right" | "bottom" | "left" | "none";
  grid: boolean;
  tooltip: boolean;
  tooltipTone: "surface" | "inverse";
};

const SINK_DEFAULTS: SinkConfig = {
  curve: "monotone",
  dashed: false,
  dots: false,
  palette: "default",
  legend: "right",
  grid: true,
  tooltip: true,
  tooltipTone: "surface",
};

/** Serialised from the SAME config object the preview renders from, so the two cannot drift. */
function buildSinkCode(cfg: SinkConfig): string {
  const props = [`  data={THROUGHPUT}`, `  x="week"`, `  series={SERIES}`];
  if (cfg.curve !== "monotone") props.push(`  curve="${cfg.curve}"`);
  if (cfg.dashed) props.push(`  dashed`);
  if (cfg.dots) props.push(`  dots`);
  if (cfg.palette !== "default") props.push(`  palette={PALETTE}`);
  if (cfg.legend !== "right") props.push(`  legend="${cfg.legend}"`);
  if (!cfg.grid) props.push(`  grid={false}`);
  if (!cfg.tooltip) props.push(`  tooltip={false}`);
  if (cfg.tooltipTone !== "surface") props.push(`  tooltipTone="${cfg.tooltipTone}"`);
  props.push(`  aria-label="Requests per minute by service"`);
  return `${DATA_LITERAL}\n\n${paletteConst(cfg.palette)}<LineChart\n${props.join("\n")}\n/>`;
}

function KitchenSink() {
  const [cfg, setCfg] = React.useState<SinkConfig>(SINK_DEFAULTS);
  const set = <K extends keyof SinkConfig>(key: K, value: SinkConfig[K]) => setCfg((c) => ({ ...c, [key]: value }));

  return (
    <section id="playground" className="flex scroll-mt-28 flex-col gap-6">
      <Category
        divider="bottom"
        title="Playground"
        description="Every prop on the surface, live. The code is generated from the same config object the preview renders from."
      />

      <StoryPlayground
        title="LineChart"
        description="An unfilled trend over a category axis — a real <Line>, not an area with the fill switched off."
        preview={
          <LineChart
            data={THROUGHPUT}
            x="week"
            series={THROUGHPUT_SERIES}
            curve={cfg.curve}
            dashed={cfg.dashed}
            dots={cfg.dots}
            palette={PALETTES[cfg.palette]}
            legend={cfg.legend}
            grid={cfg.grid}
            tooltip={cfg.tooltip}
            tooltipTone={cfg.tooltipTone}
            aria-label="Requests per minute by service"
          />
        }
        controls={
          <ControlPanel>
            <ControlSelect
              label="curve"
              value={cfg.curve}
              options={[
                { value: "monotone", label: "monotone" },
                { value: "linear", label: "linear" },
                { value: "step", label: "step" },
              ]}
              onChange={(v) => set("curve", v)}
            />
            <Field label="palette">
              <SegmentedControl value={cfg.palette} options={PALETTE_OPTIONS} onChange={(v) => set("palette", v)} />
            </Field>
            <Field label="legend">
              <SegmentedControl
                value={cfg.legend}
                options={[
                  { value: "top", label: "top" },
                  { value: "right", label: "right" },
                  { value: "bottom", label: "bottom" },
                  { value: "left", label: "left" },
                  { value: "none", label: "none" },
                ]}
                onChange={(v) => set("legend", v)}
              />
            </Field>
            <ControlToggle label="dots" checked={cfg.dots} onChange={(v) => set("dots", v)} hint="a marker at every point" />
            <ControlToggle label="dashed" checked={cfg.dashed} onChange={(v) => set("dashed", v)} hint="a dashed stroke, for a target or a forecast" />
            <ControlToggle label="grid" checked={cfg.grid} onChange={(v) => set("grid", v)} />
            <ControlToggle label="tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
            <ControlSelect label="tooltipTone" value={cfg.tooltipTone} options={TOOLTIP_TONES} onChange={(v) => set("tooltipTone", v)} />
          </ControlPanel>
        }
        footer={<CodeBlock code={buildSinkCode(cfg)} />}
      />
    </section>
  );
}

/* ----------------------------------------------------------- 2 · capabilities */

const STROKE_CODE = `${DATA_LITERAL}

{/* solid — the default */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} aria-label="Requests per minute" />

{/* dots — a marker at every point, not only the hovered one. Use it when readers
    need to see WHERE the samples are, not just the shape between them. */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} dots aria-label="Requests per minute" />

{/* dashed — for a target, a forecast or a projection */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} dashed aria-label="Requests per minute" />`;

const CURVE_CODE = `${DATA_LITERAL}

{/* monotone — smooth, and never overshoots a data point */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} curve="monotone" aria-label="Requests per minute" />

{/* linear — straight segments; the honest choice when readers measure between points */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} curve="linear" aria-label="Requests per minute" />

{/* step — holds a value until it changes; for states and prices, not trends */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} curve="step" aria-label="Requests per minute" />`;

const SPARSE_CODE = `{/* one point — still draws a mark rather than an empty box, provided \`dots\` is on:
    a single point has no line to be, so the dot IS the chart */}
<LineChart data={[{ week: "W1", api: 120 }]} x="week" series={[{ key: "api", label: "API" }]} dots aria-label="Requests per minute" />

{/* no points — the message, and no engine at all */}
<LineChart data={[]} x="week" series={[{ key: "api", label: "API" }]} emptyMessage="No runs yet" aria-label="Requests per minute" />`;

const BAND_CODE = `const LATENCY = [
  { half: "H1", quarter: "Q1", p95: 240 },
  { half: "H1", quarter: "Q2", p95: 168 },
  { half: "H2", quarter: "Q3", p95: 284 },
  { half: "H2", quarter: "Q4", p95: 132 },
];

// xGroup bands the category axis; the runs come from data order.
<LineChart data={LATENCY} x="quarter" xGroup="half" series={[{ key: "p95", label: "p95 latency" }]} dots legend="none" aria-label="p95 latency" />`;

const LATENCY = [
  { half: "H1", quarter: "Q1", p95: 240 },
  { half: "H1", quarter: "Q2", p95: 168 },
  { half: "H2", quarter: "Q3", p95: 284 },
  { half: "H2", quarter: "Q4", p95: 132 },
];

const PALETTE_CODE = `const ROWS = [
  { category: "Q1", healthy: 82, degraded: 12, down: 3 },
  { category: "Q2", healthy: 88, degraded: 9, down: 2 },
  { category: "Q3", healthy: 79, degraded: 15, down: 6 },
  { category: "Q4", healthy: 91, degraded: 7, down: 1 },
];

const SERIES = [
  { key: "healthy", label: "Healthy" },
  { key: "degraded", label: "Degraded" },
  { key: "down", label: "Down" },
];

{/* no palette — the default [], a monochrome brand ramp, right when the series are steps of one thing
    (this year / last year / forecast), where a hue would invent a category. */}
<LineChart data={ROWS} x="category" series={SERIES} legend="bottom" aria-label="Instances by state" />

{/* distinct hues, for series that genuinely are separate categories. token() spells a house
    colour as a VALUE; the list is as long as the series list needs. */}
<LineChart
  data={ROWS}
  x="category"
  series={SERIES}
  palette={[token("utility-brand-600"), token("utility-blue-600"), token("utility-green-600")]}
  legend="bottom"
  aria-label="Instances by state"
/>

{/* an explicit per-series color, which wins over the palette. Any CSS colour — a hex, an
    oklch(), or token("…") for one of ours. The other real use is demotion:
    token("utility-neutral-600") pushes a target or a baseline behind the actual. */}
<LineChart
  data={ROWS}
  x="category"
  series={[
    { key: "healthy", label: "Healthy", color: token("utility-green-600") },
    { key: "degraded", label: "Degraded", color: token("utility-amber-600") },
    { key: "down", label: "Down", color: token("utility-red-600") },
  ]}
  legend="bottom"
  aria-label="Instances by state"
/>`;

type SeriesCfg = { count: number; palette: PaletteChoice };

const SERIES_DEFAULTS: SeriesCfg = { count: 7, palette: "default" };

/** Typed loosely so `value={String(cfg.count)}` off a preset simply highlights nothing. */
const COUNT_PRESETS: readonly string[] = ["1", "6", "7", "20"];

/** Serialised from the SAME config the preview renders from. The generator is INLINE because a
 *  shown snippet may only reference library exports or things it defines itself. */
function buildSeriesCode(cfg: SeriesCfg): string {
  const props = [`  data={DATA}`, `  x="category"`, `  series={SERIES}`];
  if (cfg.palette !== "default") props.push(`  palette={PALETTE}`);
  props.push(`  legend="bottom"`, `  height={300}`, `  aria-label="${cfg.count} series"`);

  return `// The series are generated, so the count is one number. Past the palette's own length
// the colours cycle, and <LineChart> logs one dev warning per mount naming the count.
const CATEGORIES = ["Q1", "Q2", "Q3", "Q4"];

const DATA = CATEGORIES.map((category, r) => {
  const row = { category };
  for (let s = 0; s < ${cfg.count}; s += 1) row[\`s\${s + 1}\`] = 30 + ((r * 17 + s * 29) % 55);
  return row;
});

const SERIES = Array.from({ length: ${cfg.count} }, (_, i) => ({ key: \`s\${i + 1}\`, label: \`Series \${i + 1}\` }));

${paletteConst(cfg.palette)}<LineChart\n${props.join("\n")}\n/>`;
}

function SeriesCountStory() {
  const [cfg, setCfg] = React.useState<SeriesCfg>(SERIES_DEFAULTS);
  const set = <K extends keyof SeriesCfg>(key: K, value: SeriesCfg[K]) => setCfg((c) => ({ ...c, [key]: value }));

  /* Memoised on the count alone: this data feeds `useSeriesColors`, which memoises on identity. */
  const data = React.useMemo(() => seriesRows(QUARTERS, cfg.count), [cfg.count]);
  const series = React.useMemo(() => seriesList(cfg.count), [cfg.count]);

  return (
    <StoryPlayground
      title="How many series — and what happens past six"
      description="The DEFAULT palette (`[]`) has six steps, so the seventh series repeats the first — the list cycles rather than clamping. That is no longer a ceiling: switch the palette to `custom` and nine distinct colours plot without repeating. The component logs one dev warning per mount naming the count (not one per series); open the console. Lines survive a higher count than fills do — but colour is the only channel here, because `dashed` is per chart, not per series (below). Two repeated hues at 7 and 13 are two lines a reader cannot name."
      preview={
        <LineChart data={data} x="category" series={series} palette={PALETTES[cfg.palette]} legend="bottom" height={300} aria-label={`${cfg.count} series`} />
      }
      controls={
        <ControlPanel>
          <NumberInput
            label="series"
            value={cfg.count}
            onValueChange={(v) => set("count", clampCount(v))}
            min={1}
            max={20}
            step={1}
            hint="1–20. The default palette has six steps; `custom` has nine."
          />
          <Field label="jump to">
            <SegmentedControl
              value={String(cfg.count)}
              options={COUNT_PRESETS.map((n) => ({ value: n, label: n }))}
              onChange={(v) => set("count", Number(v))}
            />
          </Field>
          <Field label="palette">
            <SegmentedControl value={cfg.palette} options={PALETTE_OPTIONS} onChange={(v) => set("palette", v)} />
          </Field>
        </ControlPanel>
      }
      footer={<CodeBlock code={buildSeriesCode(cfg)} />}
    />
  );
}

function Capabilities() {
  return (
    <section id="capabilities" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Capabilities" description="One block per prop axis — what each one is actually for." />

      <ExampleBlock
        title="Stroke treatments"
        description="Solid is the measurement. Dots say where the samples are. Dashed says this line is not measured — a target, a forecast, a projection."
        code={STROKE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <Card>
            <LineChart data={THROUGHPUT} x="week" series={[{ key: "api", label: "API" }]} legend="none" height={170} aria-label="solid" />
          </Card>
          <Card>
            <LineChart data={THROUGHPUT} x="week" series={[{ key: "api", label: "API" }]} dots legend="none" height={170} aria-label="dots" />
          </Card>
          <Card>
            <LineChart data={THROUGHPUT} x="week" series={[{ key: "worker", label: "Worker" }]} dashed legend="none" height={170} aria-label="dashed" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="curve — how the gap between points is drawn"
        description="Every interpolation is a claim about data you do not have. `step` in particular says something specific: the value held until it changed."
        code={CURVE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <Card>
            <LineChart data={THROUGHPUT} x="week" series={[{ key: "api", label: "API" }]} legend="none" height={170} aria-label="monotone" />
          </Card>
          <Card>
            <LineChart data={THROUGHPUT} x="week" series={[{ key: "api", label: "API" }]} curve="linear" legend="none" height={170} aria-label="linear" />
          </Card>
          <Card>
            <LineChart data={THROUGHPUT} x="week" series={[{ key: "api", label: "API" }]} curve="step" legend="none" height={170} aria-label="step" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="One point, and none"
        description="A single sample has no line to be, so the dot is the chart. An empty one shows a sentence and mounts no engine."
        code={SPARSE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card>
            <LineChart
              data={[{ week: "W1", api: 120 }]}
              x="week"
              series={[{ key: "api", label: "API" }]}
              dots
              legend="none"
              height={180}
              aria-label="one point"
            />
          </Card>
          <Card>
            <LineChart data={[]} x="week" series={[{ key: "api", label: "API" }]} emptyMessage="No runs yet" height={180} aria-label="empty" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="xGroup — a banded category axis"
        description="The same second tier the bar chart has: a column that groups adjacent categories, in data order."
        code={BAND_CODE}
      >
        <Card className="w-full">
          <LineChart data={LATENCY} x="quarter" xGroup="half" series={[{ key: "p95", label: "p95 latency" }]} dots legend="none" aria-label="p95 latency" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="palette — and an explicit per-series colour"
        description="`palette` is an ordered list of CSS colours. Leave it off — or pass `[]` — and you get the house brand ramp, a monochrome ladder that is right when the series are steps of one thing. Pass distinct hues when they genuinely are separate categories; `token('utility-blue-600')` is how a house colour is spelled as a value, and a hex is just as valid. A per-series `color` beats the palette, and the list is as long as you make it — the six-hue ceiling is gone. Its other real use is demotion — an explicit `neutral` is what pushes the target line behind the actual one in Real screens."
        code={PALETTE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label="palette={[]} — the brand ramp">
            <LineChart data={STATUS_ROWS} x="category" series={STATUS_SERIES} legend="bottom" height={200} aria-label="brand" />
          </RefCell>
          <RefCell label="palette={[token(…)]} — distinct house hues">
            <LineChart
              data={STATUS_ROWS}
              x="category"
              series={STATUS_SERIES}
              palette={[token("utility-brand-600"), token("utility-blue-600"), token("utility-green-600")]}
              legend="bottom"
              height={200}
              aria-label="distinct hues"
            />
          </RefCell>
          <RefCell label="explicit color per series">
            <LineChart data={STATUS_ROWS} x="category" series={STATUS_SERIES_COLORED} legend="bottom" height={200} aria-label="explicit colors" />
          </RefCell>
        </div>
      </ExampleBlock>

      <SeriesCountStory />
    </section>
  );
}

/* ----------------------------------------------------- 3 · why it's built this way */

const REAL_LINE_CODE = `${DATA_LITERAL}

// This renders a real <Line>. The reference draws both its area and its line charts from ONE
// area chart with fill="none" — which works, but then every line carries the area's clip hack
// (a translate plus a clip-path that exists only to keep a gradient off the axis rule).
// Two components, two honest primitives.
<LineChart data={THROUGHPUT} x="week" series={SERIES} aria-label="Requests per minute" />`;

const NO_PER_SERIES_CODE = `${DATA_LITERAL}

// There is no PER-SERIES \`dashed\`. One dashed line among solid ones is a distinction the
// legend cannot express, because the swatch is a filled dot — the reader would see two
// identical dots and two different lines. If it is ever needed, that is the signal to add a
// \`variant\` to ChartSeries deliberately, and to give the swatch a shape.
<LineChart data={THROUGHPUT} x="week" series={SERIES} dashed aria-label="Requests per minute" />`;

function WhyBuiltThisWay() {
  return (
    <section id="why" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Why it's built this way" description="Two decisions that separate this from the area chart." />

      <ExampleBlock
        title="A real <Line>, not an area with no fill"
        description="Sharing one chart for both would mean every line carried the area's clip hack. Splitting them keeps each primitive honest."
        code={REAL_LINE_CODE}
      >
        <Card className="w-full max-w-xl">
          <LineChart data={THROUGHPUT} x="week" series={THROUGHPUT_SERIES} height={200} aria-label="real line" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="`dashed` is per chart, not per series"
        description="The legend swatch is a filled dot. It can carry a colour but not a stroke pattern — so a mixed chart would show two identical swatches over two different lines."
        code={NO_PER_SERIES_CODE}
      >
        <Card className="w-full max-w-xl">
          <LineChart data={THROUGHPUT} x="week" series={THROUGHPUT_SERIES} dashed height={200} aria-label="all dashed" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------ 4 · real screens */

const SLO_CODE = `const SLO = [
  { week: "W1", actual: 148, target: 300 },
  { week: "W2", actual: 342, target: 300 },
  { week: "W3", actual: 214, target: 300 },
  { week: "W4", actual: 121, target: 300 },
];

// The target is a separate chart layer in most libraries. Here it is just another series —
// and because \`dashed\` is per chart, the honest way to show it is a flat target series
// drawn in its own colour.
<Card>
  <p className="text-sm font-medium text-secondary">p95 latency</p>
  <LineChart
    data={SLO}
    x="week"
    series={[
      { key: "actual", label: "Actual" },
      { key: "target", label: "Budget", color: token("utility-neutral-600") },
    ]}
    dots
    formatValue={(v) => \`\${v} ms\`}
    aria-label="p95 latency against budget"
  />
</Card>`;

const SLO = [
  { week: "W1", actual: 148, target: 300 },
  { week: "W2", actual: 342, target: 300 },
  { week: "W3", actual: 214, target: 300 },
  { week: "W4", actual: 121, target: 300 },
];

const TILE_CODE = `const TREND = [
  { week: "W1", signups: 120 },
  { week: "W2", signups: 145 },
  { week: "W3", signups: 138 },
  { week: "W4", signups: 172 },
];

// A compact trend tile: no legend, no grid, short. The number is the headline and the
// line is the context.
<Card>
  <p className="text-sm font-medium text-secondary">Weekly signups</p>
  <p className="text-display-xs font-semibold text-primary">172</p>
  <LineChart data={TREND} x="week" series={[{ key: "signups", label: "Signups" }]} legend="none" grid={false} height={120} aria-label="Weekly signups" />
</Card>`;

const TREND = [
  { week: "W1", signups: 120 },
  { week: "W2", signups: 145 },
  { week: "W3", signups: 138 },
  { week: "W4", signups: 172 },
];

function RealScreens() {
  return (
    <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Real screens" description="The same props, composed the way a product actually uses them." />

      <ExampleBlock
        title="Actual against target"
        description="The target is just another series, given its own colour. A flat line reads as a threshold without needing a second chart layer."
        code={SLO_CODE}
      >
        <Card className="w-full">
          <p className="text-sm font-medium text-secondary">p95 latency</p>
          <LineChart
            data={SLO}
            x="week"
            series={[
              { key: "actual", label: "Actual" },
              { key: "target", label: "Budget", color: token("utility-neutral-600") },
            ]}
            dots
            formatValue={(v) => `${v} ms`}
            aria-label="p95 latency against budget"
          />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="A compact trend tile"
        description="No legend, no grid, short — the number is the headline and the line is the context."
        code={TILE_CODE}
      >
        <Card className="w-full max-w-sm">
          <p className="text-sm font-medium text-secondary">Weekly signups</p>
          <p className="text-display-xs font-semibold text-primary">172</p>
          <LineChart
            data={TREND}
            x="week"
            series={[{ key: "signups", label: "Signups" }]}
            legend="none"
            grid={false}
            height={120}
            aria-label="Weekly signups"
          />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* --------------------------------------------------------------- 5 · reference */

const REF_CODE = `${DATA_LITERAL}

{/* legend placement — ONE union, never showLegend + legendPosition. Every member names the
    side it actually uses: "right" is the vertical stack, and the cartesian default. */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} legend="top" aria-label="legend top" />
<LineChart data={THROUGHPUT} x="week" series={SERIES} legend="right" aria-label="legend right" />
<LineChart data={THROUGHPUT} x="week" series={SERIES} legend="bottom" aria-label="legend bottom" />
<LineChart data={THROUGHPUT} x="week" series={SERIES} legend="left" aria-label="legend left" />
<LineChart data={THROUGHPUT} x="week" series={SERIES} legend="none" aria-label="no legend" />

{/* grid off — the rules go, the axes stay */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} grid={false} aria-label="no grid" />

{/* axis titles */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} xLabel="Week" yLabel="Req/min" aria-label="axis titles" />

{/* distinct hues, for series that are separate categories rather than steps */}
<LineChart data={THROUGHPUT} x="week" series={SERIES} palette={[token("utility-brand-600"), token("utility-blue-600")]} aria-label="distinct hues" />`;

/** One labelled cell of the reference matrix. */
function RefCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Card padding="sm">
      <p className="text-xs font-medium text-quaternary">{label}</p>
      {children}
    </Card>
  );
}

function Reference() {
  return (
    <section id="reference" className="flex scroll-mt-28 flex-col gap-8">
      <Category
        divider="bottom"
        title="Reference"
        description="Every remaining axis in one place. Toggle the block to dark — all of it is owed in both themes."
      />

      <ExampleBlock title="Legend, grid, axis titles, palette" code={REF_CODE}>
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='legend="top"'>
            <LineChart data={THROUGHPUT} x="week" series={THROUGHPUT_SERIES} legend="top" height={160} aria-label="legend top" />
          </RefCell>
          <RefCell label='legend="right"'>
            <LineChart data={THROUGHPUT} x="week" series={THROUGHPUT_SERIES} legend="right" height={160} aria-label="legend right" />
          </RefCell>
          <RefCell label='legend="bottom"'>
            <LineChart data={THROUGHPUT} x="week" series={THROUGHPUT_SERIES} legend="bottom" height={160} aria-label="legend bottom" />
          </RefCell>
          <RefCell label='legend="left"'>
            <LineChart data={THROUGHPUT} x="week" series={THROUGHPUT_SERIES} legend="left" height={160} aria-label="legend left" />
          </RefCell>
          <RefCell label='legend="none"'>
            <LineChart data={THROUGHPUT} x="week" series={THROUGHPUT_SERIES} legend="none" height={160} aria-label="no legend" />
          </RefCell>
          <RefCell label="grid={false}">
            <LineChart data={THROUGHPUT} x="week" series={THROUGHPUT_SERIES} grid={false} legend="none" height={160} aria-label="no grid" />
          </RefCell>
          <RefCell label="xLabel + yLabel">
            <LineChart
              data={THROUGHPUT}
              x="week"
              series={THROUGHPUT_SERIES}
              xLabel="Week"
              yLabel="Req/min"
              legend="none"
              height={160}
              aria-label="axis titles"
            />
          </RefCell>
          <RefCell label="palette={[token(…)]} — distinct house hues">
            <LineChart
              data={THROUGHPUT}
              x="week"
              series={THROUGHPUT_SERIES}
              palette={[token("utility-brand-600"), token("utility-blue-600")]}
              legend="none"
              height={160}
              aria-label="distinct hues"
            />
          </RefCell>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------------- page */

const CHART_LABELS_NOTE =
  "One key, and one scope for all six charts — they share ChartFrame, so they share the sentence it renders in place of a plot. The per-instance `emptyMessage` prop still wins over it.";

const CHART_LABELS_CODE = `import { LineChart, JenosizeUIProvider } from "jenosize-ui";

{/* ONE scope for all six charts — they share ChartFrame, so they share this sentence. */}
<JenosizeUIProvider labels={{ chart: { empty: "ไม่มีข้อมูล" } }}>{children}</JenosizeUIProvider>

{/* \`emptyMessage\` is per-instance CONTENT and outranks the table, which only supplies the
    default it falls back to. */}
<LineChart data={[]} series={series} emptyMessage="ไม่มีข้อมูลในช่วงนี้" />`;

export function LineChartPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Line chart"
        description="An unfilled trend over a category axis — a real <Line>, so it never carries an area's clip hack. Stroke treatments say what a line IS: measured, sampled, or projected."
        importLine='import { LineChart } from "jenosize-ui"'
      />

      <SectionNav sections={SECTIONS} />

      <KitchenSink />
      <Capabilities />
      <WhyBuiltThisWay />
      <RealScreens />
      <Reference />
      <LabelsBlock note={CHART_LABELS_NOTE} code={CHART_LABELS_CODE} />
    </div>
  );
}
