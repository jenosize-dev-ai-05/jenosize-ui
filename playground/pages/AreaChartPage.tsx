import * as React from "react";

import { AreaChart, Card, NumberInput, cn, token } from "../../src";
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

/* Module-level: `SectionNav` re-subscribes on identity, and an inline array changes every render. */
const SECTIONS: readonly SectionNavItem[] = [
  { id: "playground", label: "Playground" },
  { id: "capabilities", label: "Capabilities" },
  { id: "why", label: "Why it's built this way" },
  { id: "scenes", label: "Real screens" },
  { id: "reference", label: "Reference" },
];

/* No `new Date()` anywhere on this page — static labels keep the slug off the visual spec's clock pin. */

const TRAFFIC = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
  { month: "Apr", desktop: 273, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "Jun", desktop: 314, mobile: 240 },
];

const TRAFFIC_SERIES = [
  { key: "desktop", label: "Desktop" },
  { key: "mobile", label: "Mobile" },
] as const;

const DATA_LITERAL = `const DATA = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
  { month: "Apr", desktop: 273, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "Jun", desktop: 314, mobile: 240 },
];

const SERIES = [
  { key: "desktop", label: "Desktop" },
  { key: "mobile", label: "Mobile" },
];`;

/** `tooltipTone` — the SAME union `<Tooltip>` takes; both members are correct in BOTH themes.
 *  Flip the page theme with either selected to see that this is a surface axis, not a theme switch. */
const TOOLTIP_TONES = ["surface", "inverse"] as const;

/* ------------------------------------------------------------- 1 · playground */

type SinkConfig = {
  fill: "gradient" | "solid" | "none";
  band: "detached" | "flush";
  stacked: boolean;
  curve: "monotone" | "linear" | "step";
  palette: PaletteChoice;
  legend: "top" | "right" | "bottom" | "left" | "none";
  grid: boolean;
  tooltip: boolean;
  tooltipTone: "surface" | "inverse";
  height: "200" | "240" | "320";
};

const SINK_DEFAULTS: SinkConfig = {
  fill: "gradient",
  band: "detached",
  stacked: false,
  curve: "monotone",
  palette: "default",
  legend: "right",
  grid: true,
  tooltip: true,
  tooltipTone: "surface",
  height: "240",
};

/** Serialised from the SAME config object the preview renders from, so the two cannot drift. */
function buildSinkCode(cfg: SinkConfig): string {
  const props = [`  data={DATA}`, `  x="month"`, `  series={SERIES}`];
  if (cfg.fill !== "gradient") props.push(`  fill="${cfg.fill}"`);
  if (cfg.band !== "detached") props.push(`  band="${cfg.band}"`);
  if (cfg.stacked) props.push(`  stacked`);
  if (cfg.curve !== "monotone") props.push(`  curve="${cfg.curve}"`);
  if (cfg.palette !== "default") props.push(`  palette={PALETTE}`);
  if (cfg.legend !== "right") props.push(`  legend="${cfg.legend}"`);
  if (!cfg.grid) props.push(`  grid={false}`);
  if (!cfg.tooltip) props.push(`  tooltip={false}`);
  if (cfg.tooltipTone !== "surface") props.push(`  tooltipTone="${cfg.tooltipTone}"`);
  if (cfg.height !== "240") props.push(`  height={${cfg.height}}`);
  props.push(`  aria-label="Visitors by device"`);
  return `${DATA_LITERAL}\n\n${paletteConst(cfg.palette)}<AreaChart\n${props.join("\n")}\n/>`;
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
        title="AreaChart"
        description="Wide-row data plus an ordered series[]. Series order drives colour order, and every key is checked against the data at compile time."
        preview={
          <AreaChart
            data={TRAFFIC}
            x="month"
            series={TRAFFIC_SERIES}
            fill={cfg.fill}
            band={cfg.band}
            stacked={cfg.stacked}
            curve={cfg.curve}
            palette={PALETTES[cfg.palette]}
            legend={cfg.legend}
            grid={cfg.grid}
            tooltip={cfg.tooltip}
            tooltipTone={cfg.tooltipTone}
            height={Number(cfg.height)}
            aria-label="Visitors by device"
          />
        }
        controls={
          <ControlPanel>
            <Field label="fill">
              <SegmentedControl
                value={cfg.fill}
                options={[
                  { value: "gradient", label: "gradient" },
                  { value: "solid", label: "solid" },
                  { value: "none", label: "none" },
                ]}
                onChange={(v) => set("fill", v)}
              />
            </Field>
            <Field label="band">
              <SegmentedControl
                value={cfg.band}
                options={[
                  { value: "detached", label: "detached" },
                  { value: "flush", label: "flush" },
                ]}
                onChange={(v) => set("band", v)}
              />
            </Field>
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
            <Field label="height">
              <SegmentedControl
                value={cfg.height}
                options={[
                  { value: "200", label: "200" },
                  { value: "240", label: "240" },
                  { value: "320", label: "320" },
                ]}
                onChange={(v) => set("height", v)}
              />
            </Field>
            <ControlToggle label="stacked" checked={cfg.stacked} onChange={(v) => set("stacked", v)} hint="fill=none is promoted to solid" />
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

const FILL_CODE = `${DATA_LITERAL}

{/* gradient — the default: a wash that fades to nothing at the axis */}
<AreaChart data={DATA} x="month" series={SERIES} fill="gradient" aria-label="Visitors" />

{/* solid — a flat band, which reads better when areas are stacked */}
<AreaChart data={DATA} x="month" series={SERIES} fill="solid" aria-label="Visitors" />

{/* none — an outline. The reference's own line treatment, kept here so ONE series
    in an area chart can be de-emphasised without switching component. */}
<AreaChart data={DATA} x="month" series={SERIES} fill="none" aria-label="Visitors" />`;

const BAND_FIT_CODE = `${DATA_LITERAL}

{/* detached — the default: the wash is shoved 6px down, so a hairline of the
    background separates it from its own line */}
<AreaChart data={DATA} x="month" series={SERIES} aria-label="Visitors" />

{/* flush — no seam; the wash starts at the stroke. What a stack wants, since a
    gap per member reads as a gap in the DATA rather than as a style. */}
<AreaChart data={DATA} x="month" series={SERIES} band="flush" aria-label="Visitors" />

{/* it is not part of fill — a solid wash detaches the same way, and flushes the same way */}
<AreaChart data={DATA} x="month" series={SERIES} fill="solid" stacked band="flush" aria-label="Visitors" />`;

const STACK_CODE = `${DATA_LITERAL}

{/* overlaid — each series is read against the axis */}
<AreaChart data={DATA} x="month" series={SERIES} aria-label="Visitors" />

{/* stacked — each series is read against the one below, and the top edge is the TOTAL */}
<AreaChart data={DATA} x="month" series={SERIES} stacked aria-label="Visitors" />`;

const CURVE_CODE = `${DATA_LITERAL}

{/* monotone — the default. Smooth, and never overshoots a data point. */}
<AreaChart data={DATA} x="month" series={SERIES} curve="monotone" aria-label="Visitors" />

{/* linear — straight segments; the honest choice when readers measure between points */}
<AreaChart data={DATA} x="month" series={SERIES} curve="linear" aria-label="Visitors" />

{/* step — holds a value until it changes; for states and prices, not trends */}
<AreaChart data={DATA} x="month" series={SERIES} curve="step" aria-label="Visitors" />`;

const BAND_CODE = `const REVENUE = [
  { quarter: "Q1", month: "Jan", revenue: 40 },
  { quarter: "Q1", month: "Feb", revenue: 52 },
  { quarter: "Q2", month: "Mar", revenue: 47 },
  { quarter: "Q2", month: "Apr", revenue: 61 },
  { quarter: "Q2", month: "May", revenue: 55 },
  { quarter: "Q2", month: "Jun", revenue: 68 },
];

// xGroup adds a SECOND tier under the category axis. Bands are runs in DATA order —
// note Q1 has two months and Q2 has four, and each label still centres over its own run.
<AreaChart
  data={REVENUE}
  x="month"
  xGroup="quarter"
  series={[{ key: "revenue", label: "Revenue" }]}
  legend="none"
  aria-label="Revenue by month, grouped by quarter"
/>`;

const BANDED_REVENUE = [
  { quarter: "Q1", month: "Jan", revenue: 40 },
  { quarter: "Q1", month: "Feb", revenue: 52 },
  { quarter: "Q2", month: "Mar", revenue: 47 },
  { quarter: "Q2", month: "Apr", revenue: 61 },
  { quarter: "Q2", month: "May", revenue: 55 },
  { quarter: "Q2", month: "Jun", revenue: 68 },
];

const FORMAT_CODE = `const SPEND = [
  { month: "Jan", spend: 1204 },
  { month: "Feb", spend: 1876 },
  { month: "Mar", spend: 1542 },
  { month: "Apr", spend: 2310 },
];

// ONE function reaches the value axis, the tooltip rows AND the screen-reader table.
// A tooltip showing 1204 beside an axis showing 1.2k is the drift this prevents.
<AreaChart
  data={SPEND}
  x="month"
  series={[{ key: "spend", label: "Spend" }]}
  formatValue={(v) => \`$\${(v / 1000).toFixed(1)}k\`}
  yLabel="Spend"
  legend="none"
  aria-label="Monthly spend"
/>`;

const SPEND = [
  { month: "Jan", spend: 1204 },
  { month: "Feb", spend: 1876 },
  { month: "Mar", spend: 1542 },
  { month: "Apr", spend: 2310 },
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
<AreaChart data={ROWS} x="category" series={SERIES} stacked legend="bottom" aria-label="Instances by state" />

{/* distinct hues, for series that genuinely are separate categories. token() spells a house
    colour as a VALUE; the list is as long as the series list needs. */}
<AreaChart
  data={ROWS}
  x="category"
  series={SERIES}
  stacked
  palette={[token("utility-brand-600"), token("utility-blue-600"), token("utility-green-600")]}
  legend="bottom"
  aria-label="Instances by state"
/>

{/* an explicit per-series color, which wins over the palette. Any CSS colour — a hex, an
    oklch(), or token("…") for one of ours. */}
<AreaChart
  data={ROWS}
  x="category"
  series={[
    { key: "healthy", label: "Healthy", color: token("utility-green-600") },
    { key: "degraded", label: "Degraded", color: token("utility-amber-600") },
    { key: "down", label: "Down", color: token("utility-red-600") },
  ]}
  stacked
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
// the colours cycle, and <AreaChart> logs one dev warning per mount naming the count.
const CATEGORIES = ["Q1", "Q2", "Q3", "Q4"];

const DATA = CATEGORIES.map((category, r) => {
  const row = { category };
  for (let s = 0; s < ${cfg.count}; s += 1) row[\`s\${s + 1}\`] = 30 + ((r * 17 + s * 29) % 55);
  return row;
});

const SERIES = Array.from({ length: ${cfg.count} }, (_, i) => ({ key: \`s\${i + 1}\`, label: \`Series \${i + 1}\` }));

${paletteConst(cfg.palette)}<AreaChart\n${props.join("\n")}\n/>`;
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
      description="The DEFAULT palette (`[]`) has six steps, so the seventh series repeats the first — the list cycles rather than clamping. That is no longer a ceiling: switch the palette to `custom` and nine distinct colours plot without repeating. The component logs one dev warning per mount naming the count (not one per series); open the console. Then take it to 20: overlaid fills composite, and each one is a separate gradient. Past about four series an area chart is a stack or it is nothing."
      preview={
        <AreaChart data={data} x="category" series={series} palette={PALETTES[cfg.palette]} legend="bottom" height={300} aria-label={`${cfg.count} series`} />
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
      <Category divider="bottom" title="Capabilities" description="One block per prop axis — what each one is actually for, not just what it looks like." />

      <ExampleBlock
        title="fill — gradient, solid, outline"
        description="ONE union, never a gradient + solid boolean pair: they answer the same question and only one can win. `none` is an outline, which is how the reference draws its secondary series."
        code={FILL_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} legend="none" height={170} aria-label="gradient" />
          </Card>
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} fill="solid" legend="none" height={170} aria-label="solid" />
          </Card>
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} fill="none" legend="none" height={170} aria-label="outline" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="band — is the wash attached to its line?"
        description="`detached` is the reference's look: the fill is pushed 6px down and clipped 6px at the bottom, which opens a hairline under the line and keeps the wash off the axis rule. `flush` drops both halves at once. A union rather than a `gap` boolean, because both are a deliberate look — and a separate prop from `fill`, because a solid wash detaches exactly the same way a gradient does."
        code={BAND_FIT_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='band="detached" (default)'>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} legend="none" height={170} aria-label="detached band" />
          </RefCell>
          <RefCell label='band="flush"'>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} band="flush" legend="none" height={170} aria-label="flush band" />
          </RefCell>
          <RefCell label='stacked + fill="solid" + band="flush"'>
            <AreaChart
              data={TRAFFIC}
              x="month"
              series={TRAFFIC_SERIES}
              fill="solid"
              stacked
              band="flush"
              legend="none"
              height={170}
              aria-label="stacked flush band"
            />
          </RefCell>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="stacked — a total, not two trends"
        description="Overlaid, each series is read against the axis. Stacked, each is read against the one below and the top edge becomes the total — a different question, so pick it deliberately."
        code={STACK_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} height={200} aria-label="overlaid" />
          </Card>
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} stacked height={200} aria-label="stacked" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="curve — how the gap between points is drawn"
        description="Every interpolation is a claim about data you do not have. `monotone` smooths without overshooting; `linear` is the honest one when readers measure between points; `step` says the value held until it changed."
        code={CURVE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={[{ key: "desktop", label: "Desktop" }]} legend="none" height={170} aria-label="monotone" />
          </Card>
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={[{ key: "desktop", label: "Desktop" }]} curve="linear" legend="none" height={170} aria-label="linear" />
          </Card>
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={[{ key: "desktop", label: "Desktop" }]} curve="step" legend="none" height={170} aria-label="step" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="xGroup — a banded category axis"
        description="A second column groups adjacent categories into bands. Bands are runs in DATA order, never a re-sort — and each label centres over its OWN run, so unequal groups (two months, then four) still line up."
        code={BAND_CODE}
      >
        <Card className="w-full">
          <AreaChart
            data={BANDED_REVENUE}
            x="month"
            xGroup="quarter"
            series={[{ key: "revenue", label: "Revenue" }]}
            legend="none"
            aria-label="Revenue by month, grouped by quarter"
          />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="formatValue — one function, three readouts"
        description="A function, never a format string. It reaches the value axis, the tooltip rows and the screen-reader table from one prop, so they cannot disagree."
        code={FORMAT_CODE}
      >
        <Card className="w-full">
          <AreaChart
            data={SPEND}
            x="month"
            series={[{ key: "spend", label: "Spend" }]}
            formatValue={(v) => `$${(v / 1000).toFixed(1)}k`}
            yLabel="Spend"
            legend="none"
            aria-label="Monthly spend"
          />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="palette — and an explicit per-series colour"
        description="`palette` is an ordered list of CSS colours. Leave it off — or pass `[]` — and you get the house brand ramp, a monochrome ladder that is right when the series are steps of one thing. Pass distinct hues when they genuinely are separate categories; `token('utility-blue-600')` is how a house colour is spelled as a value, and a hex is just as valid. A per-series `color` beats the palette, and the list is as long as you make it — the six-hue ceiling is gone. These are stacked: three overlaid fills would bury the smallest series under the largest."
        code={PALETTE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label="palette={[]} — the brand ramp">
            <AreaChart data={STATUS_ROWS} x="category" series={STATUS_SERIES} stacked legend="bottom" height={200} aria-label="brand" />
          </RefCell>
          <RefCell label="palette={[token(…)]} — distinct house hues">
            <AreaChart
              data={STATUS_ROWS}
              x="category"
              series={STATUS_SERIES}
              stacked
              palette={[token("utility-brand-600"), token("utility-blue-600"), token("utility-green-600")]}
              legend="bottom"
              height={200}
              aria-label="distinct hues"
            />
          </RefCell>
          <RefCell label="explicit color per series">
            <AreaChart data={STATUS_ROWS} x="category" series={STATUS_SERIES_COLORED} stacked legend="bottom" height={200} aria-label="explicit colors" />
          </RefCell>
        </div>
      </ExampleBlock>

      <SeriesCountStory />
    </section>
  );
}

/* ----------------------------------------------------- 3 · why it's built this way */

const GRADIENT_WHY_CODE = `${DATA_LITERAL}

// Each filled series gets its OWN <linearGradient>, and the id is scoped per chart instance
// with React.useId(). The reference hardcodes id="gradient" and reuses it for every series —
// which paints series 2 in series 1's colour, and lets a second chart on the page steal the
// first one's fill. Nothing to configure here; it is just what this component does.
<AreaChart data={DATA} x="month" series={SERIES} aria-label="First" />
<AreaChart data={DATA} x="month" series={SERIES} palette={[token("utility-brand-600"), token("utility-blue-600")]} aria-label="Second" />`;

const STACK_WHY_CODE = `${DATA_LITERAL}

// stacked + fill="none" is silently promoted to fill="solid" — a stacked OUTLINE is unreadable,
// because the bands have no edges to tell them apart. A dev warning would police a state the
// type allows; a derived cascade removes it instead.
<AreaChart data={DATA} x="month" series={SERIES} stacked fill="none" aria-label="Promoted to solid" />`;

const EMPTY_WHY_CODE = `// data={[]} renders the message and mounts NO engine at all. A recharts tree over an empty
// array draws axes with no domain, which looks broken rather than empty.
<AreaChart data={[]} x="month" series={[{ key: "v", label: "Value" }]} emptyMessage="No traffic yet" aria-label="Traffic" />`;

function WhyBuiltThisWay() {
  return (
    <section id="why" className="flex scroll-mt-28 flex-col gap-10">
      <Category
        divider="bottom"
        title="Why it's built this way"
        description="Three decisions that look arbitrary until you try the other thing. Each is a mistake the type cannot catch for you."
      />

      <ExampleBlock
        title="Every filled series owns its gradient"
        description="Two charts, different palettes, on one page. The gradient ids are scoped per instance, so neither steals the other's fill and no series borrows its neighbour's colour."
        code={GRADIENT_WHY_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} height={180} aria-label="First" />
          </Card>
          <Card>
            <AreaChart
              data={TRAFFIC}
              x="month"
              series={TRAFFIC_SERIES}
              palette={[token("utility-brand-600"), token("utility-blue-600")]}
              height={180}
              aria-label="Second"
            />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="stacked wins over fill=none"
        description="Asking for a stacked outline gets you a solid fill. The combination has no readable rendering, so it is resolved by the component rather than warned about — a warning cannot stop the render."
        code={STACK_WHY_CODE}
      >
        <Card className="w-full max-w-xl">
          <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} stacked fill="none" height={200} aria-label="Promoted to solid" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Empty means empty"
        description="No axes with no domain, no zero-length gradient — just the sentence. The engine is never mounted, which is also why an empty chart costs nothing."
        code={EMPTY_WHY_CODE}
      >
        <Card className="w-full max-w-xl">
          <AreaChart data={[]} x="month" series={[{ key: "v", label: "Value" }]} emptyMessage="No traffic yet" height={180} aria-label="Traffic" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------ 4 · real screens */

const METRIC_CODE = `const REVENUE = [
  { month: "Jan", revenue: 42 },
  { month: "Feb", revenue: 51 },
  { month: "Mar", revenue: 48 },
  { month: "Apr", revenue: 63 },
  { month: "May", revenue: 71 },
  { month: "Jun", revenue: 84 },
];

// Chrome is plot-only: the Card and the header are yours, the plot is the chart's.
// There is no title / description / value prop, deliberately — that would be a second
// way to write a header, and <Card> plus a heading already is one.
<Card>
  <div className="flex flex-col gap-1">
    <p className="text-sm font-medium text-secondary">Monthly revenue</p>
    <p className="text-display-xs font-semibold text-primary">$84,200</p>
    <p className="text-sm text-success-primary">+18.4% vs last month</p>
  </div>

  <AreaChart
    data={REVENUE}
    x="month"
    series={[{ key: "revenue", label: "Revenue" }]}
    legend="none"
    height={180}
    formatValue={(v) => \`$\${v}k\`}
    aria-label="Monthly revenue"
  />
</Card>`;

const REVENUE = [
  { month: "Jan", revenue: 42 },
  { month: "Feb", revenue: 51 },
  { month: "Mar", revenue: 48 },
  { month: "Apr", revenue: 63 },
  { month: "May", revenue: 71 },
  { month: "Jun", revenue: 84 },
];

const SPLIT_CODE = `${DATA_LITERAL}

// A two-series split, stacked so the top edge reads as total sessions.
<Card>
  <p className="text-sm font-medium text-secondary">Sessions by device</p>
  <AreaChart data={DATA} x="month" series={SERIES} stacked fill="solid" aria-label="Sessions by device" />
</Card>`;

function RealScreens() {
  return (
    <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Real screens" description="The same props, composed the way a product actually uses them." />

      <ExampleBlock
        hero
        title="A metric card"
        description="The composition this family is designed for — a number the caller owns, with the chart drawing only the plot beneath it."
        code={METRIC_CODE}
      >
        <Card className="w-full max-w-md">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-secondary">Monthly revenue</p>
            <p className="text-display-xs font-semibold text-primary">$84,200</p>
            <p className="text-sm text-success-primary">+18.4% vs last month</p>
          </div>
          <AreaChart
            data={REVENUE}
            x="month"
            series={[{ key: "revenue", label: "Revenue" }]}
            legend="none"
            height={180}
            formatValue={(v) => `$${v}k`}
            aria-label="Monthly revenue"
          />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Sessions by device"
        description="Stacked and solid, so the silhouette is the total and each band is a share of it."
        code={SPLIT_CODE}
      >
        <Card className="w-full">
          <p className="text-sm font-medium text-secondary">Sessions by device</p>
          <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} stacked fill="solid" aria-label="Sessions by device" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* --------------------------------------------------------------- 5 · reference */

const REF_CODE = `${DATA_LITERAL}

{/* legend placement — ONE union, never showLegend + legendPosition. Every member names the
    side it actually uses: "right" is the vertical stack, and the cartesian default. */}
<AreaChart data={DATA} x="month" series={SERIES} legend="top" aria-label="legend top" />
<AreaChart data={DATA} x="month" series={SERIES} legend="right" aria-label="legend right" />
<AreaChart data={DATA} x="month" series={SERIES} legend="bottom" aria-label="legend bottom" />
<AreaChart data={DATA} x="month" series={SERIES} legend="left" aria-label="legend left" />
<AreaChart data={DATA} x="month" series={SERIES} legend="none" aria-label="no legend" />

{/* grid off — the rules go, the axes stay */}
<AreaChart data={DATA} x="month" series={SERIES} grid={false} aria-label="no grid" />

{/* axis titles */}
<AreaChart data={DATA} x="month" series={SERIES} xLabel="Month" yLabel="Visitors" aria-label="axis titles" />

{/* distinct hues, for series that are separate categories rather than steps */}
<AreaChart data={DATA} x="month" series={SERIES} palette={[token("utility-brand-600"), token("utility-blue-600")]} aria-label="distinct hues" />`;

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
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} legend="top" height={160} aria-label="legend top" />
          </RefCell>
          <RefCell label='legend="right"'>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} legend="right" height={160} aria-label="legend right" />
          </RefCell>
          <RefCell label='legend="bottom"'>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} legend="bottom" height={160} aria-label="legend bottom" />
          </RefCell>
          <RefCell label='legend="left"'>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} legend="left" height={160} aria-label="legend left" />
          </RefCell>
          <RefCell label='legend="none"'>
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} legend="none" height={160} aria-label="no legend" />
          </RefCell>
          <RefCell label="grid={false}">
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} grid={false} legend="none" height={160} aria-label="no grid" />
          </RefCell>
          <RefCell label="xLabel + yLabel">
            <AreaChart data={TRAFFIC} x="month" series={TRAFFIC_SERIES} xLabel="Month" yLabel="Visitors" legend="none" height={160} aria-label="axis titles" />
          </RefCell>
          <RefCell label="palette={[token(…)]} — distinct house hues">
            <AreaChart
              data={TRAFFIC}
              x="month"
              series={TRAFFIC_SERIES}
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

const CHART_LABELS_CODE = `import { AreaChart, JenosizeUIProvider } from "jenosize-ui";

{/* ONE scope for all six charts — they share ChartFrame, so they share this sentence. */}
<JenosizeUIProvider labels={{ chart: { empty: "ไม่มีข้อมูล" } }}>{children}</JenosizeUIProvider>

{/* \`emptyMessage\` is per-instance CONTENT and outranks the table, which only supplies the
    default it falls back to. */}
<AreaChart data={[]} series={series} emptyMessage="ไม่มีข้อมูลในช่วงนี้" />`;

export function AreaChartPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Area chart"
        description="A filled trend over a category axis. Wide-row data plus an ordered series[]; the chart draws plot, axes, grid, legend and tooltip, and the header and the card are yours."
        importLine='import { AreaChart } from "jenosize-ui"'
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
