import * as React from "react";

import { BarChart, Card, cn, NumberInput } from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav, type SectionNavItem } from "../ui/SectionNav";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

import { clampCount, QUARTERS, seriesList, seriesRows, STATUS_ROWS, STATUS_SERIES, STATUS_SERIES_COLORED } from "./chart-series";

import type { ChartPalette } from "../../src";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[300px] items-stretch p-4", stageClassName)} {...props} />;
}

/* Module-level: `SectionNav` re-subscribes on identity, and an inline array changes every render. */
const SECTIONS: readonly SectionNavItem[] = [
  { id: "playground", label: "Playground" },
  { id: "grouping", label: "Grouping" },
  { id: "capabilities", label: "Capabilities" },
  { id: "why", label: "Why it's built this way" },
  { id: "scenes", label: "Real screens" },
  { id: "reference", label: "Reference" },
];

/* No `new Date()` anywhere — static labels keep this slug off the visual spec's clock pin. */

const CHANNELS = [
  { quarter: "Q1", organic: 120, paid: 80, referral: 40 },
  { quarter: "Q2", organic: 145, paid: 96, referral: 52 },
  { quarter: "Q3", organic: 138, paid: 110, referral: 47 },
  { quarter: "Q4", organic: 172, paid: 124, referral: 61 },
];

const CHANNEL_SERIES = [
  { key: "organic", label: "Organic" },
  { key: "paid", label: "Paid" },
  { key: "referral", label: "Referral" },
] as const;

const CHANNEL_LITERAL = `const CHANNELS = [
  { quarter: "Q1", organic: 120, paid: 80, referral: 40 },
  { quarter: "Q2", organic: 145, paid: 96, referral: 52 },
  { quarter: "Q3", organic: 138, paid: 110, referral: 47 },
  { quarter: "Q4", organic: 172, paid: 124, referral: 61 },
];

const SERIES = [
  { key: "organic", label: "Organic" },
  { key: "paid", label: "Paid" },
  { key: "referral", label: "Referral" },
];`;

/** `tooltipTone` — the SAME union `<Tooltip>` takes; both members are correct in BOTH themes.
 *  Flip the page theme with either selected to see that this is a surface axis, not a theme switch. */
const TOOLTIP_TONES = ["surface", "inverse"] as const;

/* ------------------------------------------------------------- 1 · playground */

type SinkConfig = {
  stacked: boolean;
  layout: "columns" | "bars";
  palette: ChartPalette;
  legend: "top" | "right" | "bottom" | "left" | "none";
  grid: boolean;
  tooltip: boolean;
  tooltipTone: "surface" | "inverse";
  banded: boolean;
};

const SINK_DEFAULTS: SinkConfig = {
  stacked: false,
  layout: "columns",
  palette: "brand",
  legend: "right",
  grid: true,
  tooltip: true,
  tooltipTone: "surface",
  banded: false,
};

/** Serialised from the SAME config object the preview renders from, so the two cannot drift. */
function buildSinkCode(cfg: SinkConfig): string {
  const props = [`  data={CHANNELS}`, `  x="quarter"`];
  if (cfg.banded) props.push(`  xGroup="half"`);
  props.push(`  series={SERIES}`);
  if (cfg.stacked) props.push(`  stacked`);
  if (cfg.layout !== "columns") props.push(`  layout="${cfg.layout}"`);
  if (cfg.palette !== "brand") props.push(`  palette="${cfg.palette}"`);
  if (cfg.legend !== "right") props.push(`  legend="${cfg.legend}"`);
  if (!cfg.grid) props.push(`  grid={false}`);
  if (!cfg.tooltip) props.push(`  tooltip={false}`);
  if (cfg.tooltipTone !== "surface") props.push(`  tooltipTone="${cfg.tooltipTone}"`);
  props.push(`  aria-label="Signups by channel"`);

  const data = cfg.banded
    ? `const CHANNELS = [
  { half: "H1", quarter: "Q1", organic: 120, paid: 80, referral: 40 },
  { half: "H1", quarter: "Q2", organic: 145, paid: 96, referral: 52 },
  { half: "H2", quarter: "Q3", organic: 138, paid: 110, referral: 47 },
  { half: "H2", quarter: "Q4", organic: 172, paid: 124, referral: 61 },
];

const SERIES = [
  { key: "organic", label: "Organic" },
  { key: "paid", label: "Paid" },
  { key: "referral", label: "Referral" },
];`
    : CHANNEL_LITERAL;

  return `${data}\n\n<BarChart\n${props.join("\n")}\n/>`;
}

const CHANNELS_BANDED = [
  { half: "H1", quarter: "Q1", organic: 120, paid: 80, referral: 40 },
  { half: "H1", quarter: "Q2", organic: 145, paid: 96, referral: 52 },
  { half: "H2", quarter: "Q3", organic: 138, paid: 110, referral: 47 },
  { half: "H2", quarter: "Q4", organic: 172, paid: 124, referral: 61 },
];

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
        title="BarChart"
        description="Discrete quantities over a category axis. Bar width, the rounded cap and the gap are geometry rather than caller choice — they derive from the size step."
        preview={
          cfg.banded ? (
            <BarChart
              data={CHANNELS_BANDED}
              x="quarter"
              xGroup="half"
              series={CHANNEL_SERIES}
              stacked={cfg.stacked}
              layout={cfg.layout}
              palette={cfg.palette}
              legend={cfg.legend}
              grid={cfg.grid}
              tooltip={cfg.tooltip}
              tooltipTone={cfg.tooltipTone}
              aria-label="Signups by channel"
            />
          ) : (
            <BarChart
              data={CHANNELS}
              x="quarter"
              series={CHANNEL_SERIES}
              stacked={cfg.stacked}
              layout={cfg.layout}
              palette={cfg.palette}
              legend={cfg.legend}
              grid={cfg.grid}
              tooltip={cfg.tooltip}
              tooltipTone={cfg.tooltipTone}
              aria-label="Signups by channel"
            />
          )
        }
        controls={
          <ControlPanel>
            <Field label="layout">
              <SegmentedControl
                value={cfg.layout}
                options={[
                  { value: "columns", label: "columns" },
                  { value: "bars", label: "bars" },
                ]}
                onChange={(v) => set("layout", v)}
              />
            </Field>
            <Field label="palette">
              <SegmentedControl
                value={cfg.palette}
                options={[
                  { value: "brand", label: "brand" },
                  { value: "categorical", label: "categorical" },
                ]}
                onChange={(v) => set("palette", v)}
              />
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
            <ControlToggle label="stacked" checked={cfg.stacked} onChange={(v) => set("stacked", v)} hint="grouped otherwise" />
            <ControlToggle label="xGroup (banded axis)" checked={cfg.banded} onChange={(v) => set("banded", v)} hint="adds a half-year tier" />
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

/* --------------------------------------------------------------- 2 · grouping */

const GROUPED_CODE = `${CHANNEL_LITERAL}

{/* grouped — the default. Bars sit side by side, so each series is compared ACROSS categories. */}
<BarChart data={CHANNELS} x="quarter" series={SERIES} aria-label="Signups by channel" />

{/* stacked — bars sit on each other, so the column height is the TOTAL and each band is a share.
    You gain the total and lose the ability to compare anything but the bottom series. */}
<BarChart data={CHANNELS} x="quarter" series={SERIES} stacked aria-label="Signups by channel" />`;

const BAND_CODE = `// xGroup names a SECOND column of the same rows. Adjacent rows sharing a value form a band.
const REVENUE = [
  { half: "H1", quarter: "Q1", revenue: 120 },
  { half: "H1", quarter: "Q2", revenue: 145 },
  { half: "H2", quarter: "Q3", revenue: 138 },
  { half: "H2", quarter: "Q4", revenue: 172 },
];

<BarChart
  data={REVENUE}
  x="quarter"
  xGroup="half"
  series={[{ key: "revenue", label: "Revenue" }]}
  legend="none"
  aria-label="Revenue by quarter, grouped by half"
/>`;

const REVENUE_BANDED = [
  { half: "H1", quarter: "Q1", revenue: 120 },
  { half: "H1", quarter: "Q2", revenue: 145 },
  { half: "H2", quarter: "Q3", revenue: 138 },
  { half: "H2", quarter: "Q4", revenue: 172 },
];

const UNEQUAL_CODE = `// Bands are RUNS in data order, and each label centres over its OWN run. Here Q1 has two
// months and Q2 has four — the labels still sit over their own bars rather than at the
// quarter marks an evenly-split group axis would produce.
const MONTHS = [
  { quarter: "Q1", month: "Jan", revenue: 40 },
  { quarter: "Q1", month: "Feb", revenue: 52 },
  { quarter: "Q2", month: "Mar", revenue: 47 },
  { quarter: "Q2", month: "Apr", revenue: 61 },
  { quarter: "Q2", month: "May", revenue: 55 },
  { quarter: "Q2", month: "Jun", revenue: 68 },
];

<BarChart data={MONTHS} x="month" xGroup="quarter" series={[{ key: "revenue", label: "Revenue" }]} legend="none" aria-label="Revenue by month" />`;

const UNEQUAL_MONTHS = [
  { quarter: "Q1", month: "Jan", revenue: 40 },
  { quarter: "Q1", month: "Feb", revenue: 52 },
  { quarter: "Q2", month: "Mar", revenue: 47 },
  { quarter: "Q2", month: "Apr", revenue: 61 },
  { quarter: "Q2", month: "May", revenue: 55 },
  { quarter: "Q2", month: "Jun", revenue: 68 },
];

const RUNS_CODE = `// Two NON-ADJACENT runs of the same label render as two bands. That is not a bug: the
// grouping follows data order, so this is exactly what the rows say. Sort the data first
// if you wanted one band.
const SPLIT = [
  { site: "EU", city: "Berlin", load: 62 },
  { site: "EU", city: "Paris", load: 71 },
  { site: "US", city: "Austin", load: 48 },
  { site: "EU", city: "Madrid", load: 55 },
];

<BarChart data={SPLIT} x="city" xGroup="site" series={[{ key: "load", label: "Load" }]} legend="none" aria-label="Load by city" />`;

const SPLIT_RUNS = [
  { site: "EU", city: "Berlin", load: 62 },
  { site: "EU", city: "Paris", load: 71 },
  { site: "US", city: "Austin", load: 48 },
  { site: "EU", city: "Madrid", load: 55 },
];

function Grouping() {
  return (
    <section id="grouping" className="flex scroll-mt-28 flex-col gap-10">
      <Category
        divider="bottom"
        title="Grouping"
        description="Three ways to say 'these belong together' — side by side, stacked on each other, or banded under a shared label. They answer different questions."
      />

      <ExampleBlock
        title="Grouped or stacked"
        description="Grouped compares a series across categories. Stacked gives you the total and takes away every comparison except the bottom band, whose baseline is the only flat one."
        code={GROUPED_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card>
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} height={220} aria-label="grouped" />
          </Card>
          <Card>
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} stacked height={220} aria-label="stacked" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="xGroup — a banded category axis"
        description="A second column groups adjacent categories into a tier below the axis. It is a KEY rather than a nested structure because the grouping already lives in the data — a nested prop would be a second copy of the same fact, able to disagree with it."
        code={BAND_CODE}
      >
        <Card className="w-full">
          <BarChart
            data={REVENUE_BANDED}
            x="quarter"
            xGroup="half"
            series={[{ key: "revenue", label: "Revenue" }]}
            legend="none"
            aria-label="Revenue by quarter, grouped by half"
          />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Unequal groups still line up"
        description="Two months in Q1, four in Q2. Each label centres over its own run — the obvious implementation spreads the groups evenly instead, which silently puts every label over the wrong bars."
        code={UNEQUAL_CODE}
      >
        <Card className="w-full">
          <BarChart
            data={UNEQUAL_MONTHS}
            x="month"
            xGroup="quarter"
            series={[{ key: "revenue", label: "Revenue" }]}
            legend="none"
            aria-label="Revenue by month, unequal quarters"
          />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Bands follow data order, never a re-sort"
        description="EU appears twice here, so it draws twice. The chart never reorders your rows to tidy that up — if one band was wanted, the data is what says so."
        code={RUNS_CODE}
      >
        <Card className="w-full">
          <BarChart data={SPLIT_RUNS} x="city" xGroup="site" series={[{ key: "load", label: "Load" }]} legend="none" aria-label="Load by city" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ----------------------------------------------------------- 3 · capabilities */

const LAYOUT_CODE = `const REGIONS = [
  { region: "North America", revenue: 420 },
  { region: "Europe", revenue: 310 },
  { region: "Asia Pacific", revenue: 285 },
  { region: "Latin America", revenue: 140 },
];

{/* columns — upright, the default */}
<BarChart data={REGIONS} x="region" series={[{ key: "revenue", label: "Revenue" }]} legend="none" aria-label="Revenue by region" />

{/* bars — horizontal. This also swaps the axis ROLES, which is what gives long
    category labels the room they need. */}
<BarChart data={REGIONS} x="region" series={[{ key: "revenue", label: "Revenue" }]} layout="bars" legend="none" aria-label="Revenue by region" />`;

const REGIONS = [
  { region: "North America", revenue: 420 },
  { region: "Europe", revenue: 310 },
  { region: "Asia Pacific", revenue: 285 },
  { region: "Latin America", revenue: 140 },
];

const NEGATIVE_CODE = `const FLOW = [
  { month: "Jan", net: 42 },
  { month: "Feb", net: -18 },
  { month: "Mar", net: 26 },
  { month: "Apr", net: -34 },
  { month: "May", net: 58 },
];

// Bars grow downward from zero and a zero rule appears — but ONLY because this domain
// crosses zero. It is computed from the data, never a prop, so a non-negative chart
// draws no redundant line.
<BarChart data={FLOW} x="month" series={[{ key: "net", label: "Net cash" }]} legend="none" aria-label="Net cash flow" />`;

const FLOW = [
  { month: "Jan", net: 42 },
  { month: "Feb", net: -18 },
  { month: "Mar", net: 26 },
  { month: "Apr", net: -34 },
  { month: "May", net: 58 },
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

{/* brand — the default. A monochrome ramp, right when the series are steps of one thing
    (this year / last year / forecast), where a hue would invent a category. */}
<BarChart data={ROWS} x="category" series={SERIES} legend="bottom" aria-label="Instances by state" />

{/* categorical — six distinct hues, for series that genuinely are separate categories. */}
<BarChart data={ROWS} x="category" series={SERIES} palette="categorical" legend="bottom" aria-label="Instances by state" />

{/* an explicit per-series color, which wins over either palette. Six names only —
    brand, blue, green, amber, red, neutral — never a hex, never a class string. */}
<BarChart
  data={ROWS}
  x="category"
  series={[
    { key: "healthy", label: "Healthy", color: "green" },
    { key: "degraded", label: "Degraded", color: "amber" },
    { key: "down", label: "Down", color: "red" },
  ]}
  legend="bottom"
  aria-label="Instances by state"
/>`;

type SeriesCfg = { count: number; palette: ChartPalette };

const SERIES_DEFAULTS: SeriesCfg = { count: 7, palette: "categorical" };

/** Typed loosely so `value={String(cfg.count)}` off a preset simply highlights nothing. */
const COUNT_PRESETS: readonly string[] = ["1", "6", "7", "20"];

/** Serialised from the SAME config the preview renders from. The generator is INLINE because a
 *  shown snippet may only reference library exports or things it defines itself. */
function buildSeriesCode(cfg: SeriesCfg): string {
  const props = [`  data={DATA}`, `  x="category"`, `  series={SERIES}`];
  if (cfg.palette !== "brand") props.push(`  palette="${cfg.palette}"`);
  props.push(`  legend="bottom"`, `  height={300}`, `  aria-label="${cfg.count} series"`);

  return `// The series are generated, so the count is one number. Past six the ramp cycles —
// series 7 wears series 1's colour — and <BarChart> logs one dev warning per mount saying so.
const CATEGORIES = ["Q1", "Q2", "Q3", "Q4"];

const DATA = CATEGORIES.map((category, r) => {
  const row = { category };
  for (let s = 0; s < ${cfg.count}; s += 1) row[\`s\${s + 1}\`] = 30 + ((r * 17 + s * 29) % 55);
  return row;
});

const SERIES = Array.from({ length: ${cfg.count} }, (_, i) => ({ key: \`s\${i + 1}\`, label: \`Series \${i + 1}\` }));

<BarChart\n${props.join("\n")}\n/>`;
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
      description="Both ramps have six steps. The seventh series repeats the first — the ramp cycles rather than clamping or inventing a hue, because an undeclared token emits no class at all and would paint nothing. The component logs one dev warning per mount naming the count (not one per series); open the console. Then take it to 20: a grouped bar chart divides each category band by the series count, so twenty bars per quarter are hairlines. That is where a bar chart stops being one."
      preview={<BarChart data={data} x="category" series={series} palette={cfg.palette} legend="bottom" height={300} aria-label={`${cfg.count} series`} />}
      controls={
        <ControlPanel>
          <NumberInput
            label="series"
            value={cfg.count}
            onValueChange={(v) => set("count", clampCount(v))}
            min={1}
            max={20}
            step={1}
            hint="1–20. Both ramps have six steps."
          />
          <Field label="jump to">
            <SegmentedControl
              value={String(cfg.count)}
              options={COUNT_PRESETS.map((n) => ({ value: n, label: n }))}
              onChange={(v) => set("count", Number(v))}
            />
          </Field>
          <Field label="palette">
            <SegmentedControl
              value={cfg.palette}
              options={[
                { value: "brand", label: "brand" },
                { value: "categorical", label: "categorical" },
              ]}
              onChange={(v) => set("palette", v)}
            />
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
      <Category divider="bottom" title="Capabilities" description="The rest of the surface, one block per axis." />

      <ExampleBlock
        title="layout — columns and bars"
        description="Ours, not the engine's: recharts spells upright bars 'vertical', which reads backwards to every human. Switching it swaps the axis roles too — get only half of that right and the chart renders empty with no error."
        code={LAYOUT_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card>
            <BarChart data={REGIONS} x="region" series={[{ key: "revenue", label: "Revenue" }]} legend="none" height={220} aria-label="columns" />
          </Card>
          <Card>
            <BarChart data={REGIONS} x="region" series={[{ key: "revenue", label: "Revenue" }]} layout="bars" legend="none" height={220} aria-label="bars" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Negative values"
        description="The zero rule is drawn only when the domain actually crosses zero. Non-negative data draws none, because there is nothing to disambiguate and a second flat line is noise."
        code={NEGATIVE_CODE}
      >
        <Card className="w-full">
          <BarChart data={FLOW} x="month" series={[{ key: "net", label: "Net cash" }]} legend="none" aria-label="Net cash flow" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="palette — and an explicit per-series colour"
        description="`brand` is a monochrome ramp for series that are steps of one thing; `categorical` is six distinct hues for series that genuinely are separate categories. A per-series `color` beats both, and it is a closed union of six names — never a hex, never a class string — so a chart can never leave the token layer."
        code={PALETTE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='palette="brand"'>
            <BarChart data={STATUS_ROWS} x="category" series={STATUS_SERIES} legend="bottom" height={200} aria-label="brand" />
          </RefCell>
          <RefCell label='palette="categorical"'>
            <BarChart data={STATUS_ROWS} x="category" series={STATUS_SERIES} palette="categorical" legend="bottom" height={200} aria-label="categorical" />
          </RefCell>
          <RefCell label="explicit color per series">
            <BarChart data={STATUS_ROWS} x="category" series={STATUS_SERIES_COLORED} legend="bottom" height={200} aria-label="explicit colors" />
          </RefCell>
        </div>
      </ExampleBlock>

      <SeriesCountStory />
    </section>
  );
}

/* ----------------------------------------------------- 4 · why it's built this way */

const CAP_CODE = `${CHANNEL_LITERAL}

// The rounded cap goes on the TOPMOST stack member only — the stack has one top, so it gets
// one corner. A cap on every member makes the stack read as separate floating bars, which is
// the single detail most easily missed when porting a bar chart.
<BarChart data={CHANNELS} x="quarter" series={SERIES} stacked aria-label="Signups by channel" />`;

const GEOMETRY_CODE = `${CHANNEL_LITERAL}

// There is no maxBarSize / barGap / barCategoryGap prop. Bar width is GEOMETRY, derived from
// the size step — exposing it would make the engine's layout API ours to keep compatible
// forever, and every value a caller could pass is either the one we already use or worse.
<BarChart data={CHANNELS} x="quarter" series={SERIES} aria-label="Signups by channel" />`;

function WhyBuiltThisWay() {
  return (
    <section id="why" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Why it's built this way" description="Two decisions that look arbitrary until you try the other thing." />

      <ExampleBlock
        title="One cap per stack"
        description="A stack has a single top edge, so it gets a single rounded corner. Cap every member and the bands stop reading as one column."
        code={CAP_CODE}
      >
        <Card className="w-full max-w-xl">
          <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} stacked height={220} aria-label="one cap per stack" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Bar width is geometry, not a prop"
        description="No maxBarSize, no barGap. Those come from the size step; exposing them would hand the engine's layout API to callers and make it ours to preserve."
        code={GEOMETRY_CODE}
      >
        <Card className="w-full max-w-xl">
          <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} height={220} aria-label="fixed geometry" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------ 5 · real screens */

const SIGNUPS_CODE = `const CHANNELS = [
  { half: "H1", quarter: "Q1", organic: 120, paid: 80, referral: 40 },
  { half: "H1", quarter: "Q2", organic: 145, paid: 96, referral: 52 },
  { half: "H2", quarter: "Q3", organic: 138, paid: 110, referral: 47 },
  { half: "H2", quarter: "Q4", organic: 172, paid: 124, referral: 61 },
];

<Card>
  <p className="text-sm font-medium text-secondary">Signups by channel</p>
  <BarChart
    data={CHANNELS}
    x="quarter"
    xGroup="half"
    series={[
      { key: "organic", label: "Organic" },
      { key: "paid", label: "Paid" },
      { key: "referral", label: "Referral" },
    ]}
    stacked
    yLabel="Signups"
    aria-label="Signups by channel"
  />
</Card>`;

const RANKING_CODE = `const REGIONS = [
  { region: "North America", revenue: 420 },
  { region: "Europe", revenue: 310 },
  { region: "Asia Pacific", revenue: 285 },
  { region: "Latin America", revenue: 140 },
];

// A ranking wants horizontal bars: the labels are prose, and prose reads along a row.
<Card>
  <p className="text-sm font-medium text-secondary">Revenue by region</p>
  <BarChart data={REGIONS} x="region" series={[{ key: "revenue", label: "Revenue" }]} layout="bars" legend="none" formatValue={(v) => \`$\${v}k\`} aria-label="Revenue by region" />
</Card>`;

function RealScreens() {
  return (
    <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Real screens" description="The same props, composed the way a product actually uses them." />

      <ExampleBlock
        title="Signups by channel and half"
        description="Stacked for the total, banded so the four quarters read as two halves without a second chart."
        code={SIGNUPS_CODE}
      >
        <Card className="w-full">
          <p className="text-sm font-medium text-secondary">Signups by channel</p>
          <BarChart data={CHANNELS_BANDED} x="quarter" xGroup="half" series={CHANNEL_SERIES} stacked yLabel="Signups" aria-label="Signups by channel" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="A ranking"
        description="Horizontal, because the category labels are prose and prose reads along a row rather than under one."
        code={RANKING_CODE}
      >
        <Card className="w-full">
          <p className="text-sm font-medium text-secondary">Revenue by region</p>
          <BarChart
            data={REGIONS}
            x="region"
            series={[{ key: "revenue", label: "Revenue" }]}
            layout="bars"
            legend="none"
            formatValue={(v) => `$${v}k`}
            aria-label="Revenue by region"
          />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* --------------------------------------------------------------- 6 · reference */

const REF_CODE = `${CHANNEL_LITERAL}

{/* legend placement — ONE union, never showLegend + legendPosition. Every member names the
    side it actually uses: "right" is the vertical stack, and the cartesian default. */}
<BarChart data={CHANNELS} x="quarter" series={SERIES} legend="top" aria-label="legend top" />
<BarChart data={CHANNELS} x="quarter" series={SERIES} legend="right" aria-label="legend right" />
<BarChart data={CHANNELS} x="quarter" series={SERIES} legend="bottom" aria-label="legend bottom" />
<BarChart data={CHANNELS} x="quarter" series={SERIES} legend="left" aria-label="legend left" />
<BarChart data={CHANNELS} x="quarter" series={SERIES} legend="none" aria-label="no legend" />

{/* grid off — the rules go, the axes stay */}
<BarChart data={CHANNELS} x="quarter" series={SERIES} grid={false} aria-label="no grid" />

{/* axis titles */}
<BarChart data={CHANNELS} x="quarter" series={SERIES} xLabel="Quarter" yLabel="Signups" aria-label="axis titles" />

{/* the categorical ramp, for series that are separate categories rather than steps */}
<BarChart data={CHANNELS} x="quarter" series={SERIES} palette="categorical" aria-label="categorical" />`;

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
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} legend="top" height={160} aria-label="legend top" />
          </RefCell>
          <RefCell label='legend="right"'>
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} legend="right" height={160} aria-label="legend right" />
          </RefCell>
          <RefCell label='legend="bottom"'>
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} legend="bottom" height={160} aria-label="legend bottom" />
          </RefCell>
          <RefCell label='legend="left"'>
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} legend="left" height={160} aria-label="legend left" />
          </RefCell>
          <RefCell label='legend="none"'>
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} legend="none" height={160} aria-label="no legend" />
          </RefCell>
          <RefCell label="grid={false}">
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} grid={false} legend="none" height={160} aria-label="no grid" />
          </RefCell>
          <RefCell label="xLabel + yLabel">
            <BarChart
              data={CHANNELS}
              x="quarter"
              series={CHANNEL_SERIES}
              xLabel="Quarter"
              yLabel="Signups"
              legend="none"
              height={160}
              aria-label="axis titles"
            />
          </RefCell>
          <RefCell label='palette="categorical"'>
            <BarChart data={CHANNELS} x="quarter" series={CHANNEL_SERIES} palette="categorical" legend="none" height={160} aria-label="categorical" />
          </RefCell>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------------- page */

export function BarChartPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Bar chart"
        description="Discrete quantities over a category axis — grouped, stacked, horizontal, or banded under a second tier. Bar width and the rounded cap are geometry, not caller choice."
        importLine='import { BarChart } from "jenosize-ui"'
      />

      <SectionNav sections={SECTIONS} />

      <KitchenSink />
      <Grouping />
      <Capabilities />
      <WhyBuiltThisWay />
      <RealScreens />
      <Reference />
    </div>
  );
}
