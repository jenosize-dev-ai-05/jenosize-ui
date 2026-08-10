import * as React from "react";

import { Card, cn, NumberInput, RadarChart } from "../../src";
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

import { CHECKS, clampCount, seriesList, seriesRows, STATUS_SERIES, STATUS_SERIES_COLORED, STATUS_SPOKES } from "./chart-series";

import type { ChartPalette } from "../../src";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[340px] items-stretch p-4", stageClassName)} {...props} />;
}

const SECTIONS: readonly SectionNavItem[] = [
  { id: "playground", label: "Playground" },
  { id: "capabilities", label: "Capabilities" },
  { id: "why", label: "Why it's built this way" },
  { id: "scenes", label: "Real screens" },
  { id: "reference", label: "Reference" },
];

const SKILLS = [
  { area: "Speed", thisYear: 80, lastYear: 55 },
  { area: "Coverage", thisYear: 62, lastYear: 71 },
  { area: "Accuracy", thisYear: 90, lastYear: 74 },
  { area: "Cost", thisYear: 48, lastYear: 66 },
  { area: "Support", thisYear: 73, lastYear: 60 },
];

const SKILL_SERIES = [
  { key: "thisYear", label: "This year" },
  { key: "lastYear", label: "Last year" },
] as const;

const DATA_LITERAL = `const SKILLS = [
  { area: "Speed", thisYear: 80, lastYear: 55 },
  { area: "Coverage", thisYear: 62, lastYear: 71 },
  { area: "Accuracy", thisYear: 90, lastYear: 74 },
  { area: "Cost", thisYear: 48, lastYear: 66 },
  { area: "Support", thisYear: 73, lastYear: 60 },
];

const SERIES = [
  { key: "thisYear", label: "This year" },
  { key: "lastYear", label: "Last year" },
];`;

/** `tooltipTone` — the SAME union `<Tooltip>` takes; both members are correct in BOTH themes.
 *  Flip the page theme with either selected to see that this is a surface axis, not a theme switch. */
const TOOLTIP_TONES = ["surface", "inverse"] as const;

/* ------------------------------------------------------------- 1 · playground */

type SinkConfig = {
  palette: ChartPalette;
  legend: "top" | "right" | "bottom" | "left" | "none";
  tooltip: boolean;
  tooltipTone: "surface" | "inverse";
  fixedMax: boolean;
  twoSeries: boolean;
  gridRings: number;
};

const SINK_DEFAULTS: SinkConfig = {
  palette: "categorical",
  legend: "bottom",
  tooltip: true,
  tooltipTone: "surface",
  fixedMax: true,
  twoSeries: true,
  gridRings: 4,
};

/** `gridRings` is a TARGET, so the honest control is a small ladder rather than a free number. */
const GRID_RING_COUNTS = ["3", "4", "5", "6"] as const;

/** Serialised from the SAME config object the preview renders from, so the two cannot drift. */
function buildSinkCode(cfg: SinkConfig): string {
  const props = [`  data={SKILLS}`, `  angle="area"`, cfg.twoSeries ? `  series={SERIES}` : `  series={[{ key: "thisYear", label: "This year" }]}`];
  if (cfg.palette !== "brand") props.push(`  palette="${cfg.palette}"`);
  if (cfg.fixedMax) props.push(`  max={100}`);
  if (cfg.gridRings !== 4) props.push(`  gridRings={${cfg.gridRings}}`);
  if (cfg.legend !== "bottom") props.push(`  legend="${cfg.legend}"`);
  if (!cfg.tooltip) props.push(`  tooltip={false}`);
  if (cfg.tooltipTone !== "surface") props.push(`  tooltipTone="${cfg.tooltipTone}"`);
  props.push(`  aria-label="Capability comparison"`);
  return `${DATA_LITERAL}\n\n<RadarChart\n${props.join("\n")}\n/>`;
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
        title="RadarChart"
        description="Wide rows plus an ordered series[], exactly like the cartesian trio — a radar IS a multi-series chart over a category axis, and only the projection differs."
        preview={
          <RadarChart
            data={SKILLS}
            angle="area"
            series={cfg.twoSeries ? SKILL_SERIES : [{ key: "thisYear", label: "This year" }]}
            palette={cfg.palette}
            max={cfg.fixedMax ? 100 : "auto"}
            gridRings={cfg.gridRings}
            legend={cfg.legend}
            tooltip={cfg.tooltip}
            tooltipTone={cfg.tooltipTone}
            aria-label="Capability comparison"
          />
        }
        controls={
          <ControlPanel>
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
            <Field label="gridRings" hint="a target — a small domain renders fewer, and 4 trades round labels for spacing">
              <SegmentedControl
                value={String(cfg.gridRings)}
                options={GRID_RING_COUNTS.map((n) => ({ value: n, label: n }))}
                onChange={(v) => set("gridRings", Number(v))}
              />
            </Field>
            <ControlToggle label="two series" checked={cfg.twoSeries} onChange={(v) => set("twoSeries", v)} />
            <ControlToggle label="max={100}" checked={cfg.fixedMax} onChange={(v) => set("fixedMax", v)} hint="off = auto" />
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

const PALETTE_CODE = `const ROWS = [
  { category: "Latency", healthy: 82, degraded: 41, down: 12 },
  { category: "Errors", healthy: 91, degraded: 34, down: 8 },
  { category: "Saturation", healthy: 74, degraded: 52, down: 24 },
  { category: "Traffic", healthy: 88, degraded: 37, down: 15 },
  { category: "Cost", healthy: 69, degraded: 58, down: 31 },
];

const SERIES = [
  { key: "healthy", label: "Healthy" },
  { key: "degraded", label: "Degraded" },
  { key: "down", label: "Down" },
];

{/* brand — a monochrome ramp. On a radar the polygons overlap at 20% fill, so two shades of
    one hue stop being separable the moment they cross — which is what a radar is for. */}
<RadarChart data={ROWS} angle="category" series={SERIES} max={100} legend="bottom" aria-label="Checks by state" />

{/* categorical — six distinct hues, and usually the right answer here for that reason. */}
<RadarChart data={ROWS} angle="category" series={SERIES} palette="categorical" max={100} legend="bottom" aria-label="Checks by state" />

{/* an explicit per-series color, which wins over either palette. Six names only —
    brand, blue, green, amber, red, neutral — never a hex, never a class string. */}
<RadarChart
  data={ROWS}
  angle="category"
  series={[
    { key: "healthy", label: "Healthy", color: "green" },
    { key: "degraded", label: "Degraded", color: "amber" },
    { key: "down", label: "Down", color: "red" },
  ]}
  max={100}
  legend="bottom"
  aria-label="Checks by state"
/>`;

type SeriesCfg = { count: number; palette: ChartPalette };

const SERIES_DEFAULTS: SeriesCfg = { count: 7, palette: "categorical" };

/** Typed loosely so `value={String(cfg.count)}` off a preset simply highlights nothing. */
const COUNT_PRESETS: readonly string[] = ["1", "6", "7", "20"];

/** Serialised from the SAME config the preview renders from. The generator is INLINE because a
 *  shown snippet may only reference library exports or things it defines itself. */
function buildSeriesCode(cfg: SeriesCfg): string {
  const props = [`  data={DATA}`, `  angle="category"`, `  series={SERIES}`];
  if (cfg.palette !== "brand") props.push(`  palette="${cfg.palette}"`);
  props.push(`  max={100}`, `  legend="bottom"`, `  height={320}`, `  aria-label="${cfg.count} series"`);

  return `// The series are generated, so the count is one number. Past six the ramp cycles —
// series 7 wears series 1's colour — and <RadarChart> logs one dev warning per mount saying so.
const CATEGORIES = ["Latency", "Errors", "Saturation", "Traffic", "Cost"];

const DATA = CATEGORIES.map((category, r) => {
  const row = { category };
  for (let s = 0; s < ${cfg.count}; s += 1) row[\`s\${s + 1}\`] = 30 + ((r * 17 + s * 29) % 55);
  return row;
});

const SERIES = Array.from({ length: ${cfg.count} }, (_, i) => ({ key: \`s\${i + 1}\`, label: \`Series \${i + 1}\` }));

<RadarChart\n${props.join("\n")}\n/>`;
}

function SeriesCountStory() {
  const [cfg, setCfg] = React.useState<SeriesCfg>(SERIES_DEFAULTS);
  const set = <K extends keyof SeriesCfg>(key: K, value: SeriesCfg[K]) => setCfg((c) => ({ ...c, [key]: value }));

  /* Memoised on the count alone: this data feeds `useSeriesColors`, which memoises on identity. */
  const data = React.useMemo(() => seriesRows(CHECKS, cfg.count), [cfg.count]);
  const series = React.useMemo(() => seriesList(cfg.count), [cfg.count]);

  return (
    <StoryPlayground
      title="How many series — and what happens past six"
      description="Both ramps have six steps. The seventh series repeats the first — the ramp cycles rather than clamping or inventing a hue, because an undeclared token emits no class at all and would paint nothing. The component logs one dev warning per mount naming the count (not one per series); open the console. This is the shape that degrades fastest: radar polygons overlap by design, so two are a comparison and twenty are a smear — the categorical ramp only delays that to seven."
      preview={
        <RadarChart
          data={data}
          angle="category"
          series={series}
          palette={cfg.palette}
          max={100}
          legend="bottom"
          height={320}
          aria-label={`${cfg.count} series`}
        />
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

const MAX_CODE = `const TEAM_A = [
  { area: "Speed", score: 80 },
  { area: "Coverage", score: 62 },
  { area: "Accuracy", score: 90 },
  { area: "Cost", score: 48 },
  { area: "Support", score: 73 },
];

const TEAM_B = [
  { area: "Speed", score: 40 },
  { area: "Coverage", score: 31 },
  { area: "Accuracy", score: 45 },
  { area: "Cost", score: 24 },
  { area: "Support", score: 36 },
];

// max="auto" scales each chart to ITS OWN largest value, so these two look identical
// despite B scoring half of A. A fixed max is what makes two radars comparable — which
// is the actual use for the prop.
<RadarChart data={TEAM_A} angle="area" series={[{ key: "score", label: "Team A" }]} max={100} aria-label="Team A" />
<RadarChart data={TEAM_B} angle="area" series={[{ key: "score", label: "Team B" }]} max={100} aria-label="Team B" />`;

const TEAM_A = [
  { area: "Speed", score: 80 },
  { area: "Coverage", score: 62 },
  { area: "Accuracy", score: 90 },
  { area: "Cost", score: 48 },
  { area: "Support", score: 73 },
];

const TEAM_B = [
  { area: "Speed", score: 40 },
  { area: "Coverage", score: 31 },
  { area: "Accuracy", score: 45 },
  { area: "Cost", score: 24 },
  { area: "Support", score: 36 },
];

const SPOKES_CODE = `// Spoke count is just the row count. The labels are placed from each spoke's own angle,
// so 5, 7 and 9 all read correctly.
const WEEK = [
  { day: "Mon", load: 62 },
  { day: "Tue", load: 71 },
  { day: "Wed", load: 48 },
  { day: "Thu", load: 55 },
  { day: "Fri", load: 83 },
  { day: "Sat", load: 34 },
  { day: "Sun", load: 27 },
];

<RadarChart data={WEEK} angle="day" series={[{ key: "load", label: "Load" }]} max={100} legend="none" aria-label="Load by day" />`;

const WEEK = [
  { day: "Mon", load: 62 },
  { day: "Tue", load: 71 },
  { day: "Wed", load: 48 },
  { day: "Thu", load: 55 },
  { day: "Fri", load: 83 },
  { day: "Sat", load: 34 },
  { day: "Sun", load: 27 },
];

function Capabilities() {
  return (
    <section id="capabilities" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Capabilities" description="One block per prop axis — what each one is actually for." />

      <ExampleBlock
        title="max — what makes two radars comparable"
        description="Team B scores about half of Team A. On `auto` each chart scales to its own largest value and the two look the same — a fixed max is the only thing that keeps them honest side by side."
        code={MAX_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card padding="sm">
            <p className="text-xs font-medium text-quaternary">max={100} — comparable</p>
            <div className="grid grid-cols-2 gap-2">
              <RadarChart
                data={TEAM_A}
                angle="area"
                series={[{ key: "score", label: "Team A" }]}
                max={100}
                height={220}
                legend="none"
                aria-label="Team A fixed"
              />
              <RadarChart
                data={TEAM_B}
                angle="area"
                series={[{ key: "score", label: "Team B" }]}
                max={100}
                height={220}
                legend="none"
                aria-label="Team B fixed"
              />
            </div>
          </Card>
          <Card padding="sm">
            <p className="text-xs font-medium text-quaternary">max=&quot;auto&quot; — each to its own scale</p>
            <div className="grid grid-cols-2 gap-2">
              <RadarChart data={TEAM_A} angle="area" series={[{ key: "score", label: "Team A" }]} height={220} legend="none" aria-label="Team A auto" />
              <RadarChart data={TEAM_B} angle="area" series={[{ key: "score", label: "Team B" }]} height={220} legend="none" aria-label="Team B auto" />
            </div>
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Any spoke count"
        description="Five above, seven here. Labels come from each spoke's own angle rather than a hardcoded per-index nudge, so nothing has to be retuned when the row count changes."
        code={SPOKES_CODE}
      >
        <Card className="w-full max-w-lg">
          <RadarChart data={WEEK} angle="day" series={[{ key: "load", label: "Load" }]} max={100} legend="none" aria-label="Load by day" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="palette — and an explicit per-series colour"
        description="`brand` is a monochrome ramp for series that are steps of one thing; `categorical` is six distinct hues for series that genuinely are separate categories — and on a radar that is usually the right answer, because the polygons overlap at 20% fill and two shades of one hue stop being separable the moment they cross. A per-series `color` beats both, and it is a closed union of six names — never a hex, never a class string."
        code={PALETTE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='palette="brand"'>
            <RadarChart data={STATUS_SPOKES} angle="category" series={STATUS_SERIES} max={100} legend="bottom" height={260} aria-label="brand" />
          </RefCell>
          <RefCell label='palette="categorical"'>
            <RadarChart
              data={STATUS_SPOKES}
              angle="category"
              series={STATUS_SERIES}
              palette="categorical"
              max={100}
              legend="bottom"
              height={260}
              aria-label="categorical"
            />
          </RefCell>
          <RefCell label="explicit color per series">
            <RadarChart
              data={STATUS_SPOKES}
              angle="category"
              series={STATUS_SERIES_COLORED}
              max={100}
              legend="bottom"
              height={260}
              aria-label="explicit colors"
            />
          </RefCell>
        </div>
      </ExampleBlock>

      <SeriesCountStory />
    </section>
  );
}

/* ----------------------------------------------------- 3 · why it's built this way */

const ANGLE_CODE = `${DATA_LITERAL}

// The category column is called \`angle\`, not \`x\`. There is no x on a radar — the categories
// are directions, and naming the prop \`x\` would be a lie that survives into every call site.
<RadarChart data={SKILLS} angle="area" series={SERIES} max={100} aria-label="Capabilities" />`;

const NUDGE_CODE = `${DATA_LITERAL}

// The reference nudges its spoke labels by INDEX (index === 0 ? y - 14 : index === 3 || index === 4 ? y + 10 : y),
// which is tuned for its own 7-spoke weekday radar and silently wrong at any other count.
// Ours derives placement from the angle instead, so a 5-spoke and a 9-spoke chart both work.
<RadarChart data={SKILLS} angle="area" series={SERIES} max={100} aria-label="Capabilities" />`;

function WhyBuiltThisWay() {
  return (
    <section id="why" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Why it's built this way" description="Two naming and placement decisions that carry further than they look." />

      <ExampleBlock
        title="The column is `angle`, not `x`"
        description="A radar has no x axis. Reusing the cartesian name would put a lie in every call site, so the prop says what the column actually is."
        code={ANGLE_CODE}
      >
        <Card className="w-full max-w-lg">
          <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} palette="categorical" max={100} aria-label="Capabilities" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Spoke labels are placed by angle, not by index"
        description="The reference hardcodes a per-index vertical nudge for its seven weekdays. That is invisible until someone passes five rows — so it is not reproduced."
        code={NUDGE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card padding="sm">
            <p className="text-xs font-medium text-quaternary">5 spokes</p>
            <RadarChart
              data={SKILLS}
              angle="area"
              series={[{ key: "thisYear", label: "This year" }]}
              max={100}
              height={240}
              legend="none"
              aria-label="five spokes"
            />
          </Card>
          <Card padding="sm">
            <p className="text-xs font-medium text-quaternary">7 spokes</p>
            <RadarChart data={WEEK} angle="day" series={[{ key: "load", label: "Load" }]} max={100} height={240} legend="none" aria-label="seven spokes" />
          </Card>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------ 4 · real screens */

const COMPARE_CODE = `${DATA_LITERAL}

<Card>
  <p className="text-sm font-medium text-secondary">Capability review</p>
  <RadarChart data={SKILLS} angle="area" series={SERIES} palette="categorical" max={100} formatValue={(v) => \`\${v}/100\`} aria-label="Capability review" />
</Card>`;

function RealScreens() {
  return (
    <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Real screens" description="The same props, composed the way a product actually uses them." />

      <ExampleBlock
        title="A year-over-year capability review"
        description="Two series on a fixed domain, categorical so the overlap stays readable, with the score formatted out of its maximum."
        code={COMPARE_CODE}
      >
        <Card className="w-full max-w-2xl">
          <p className="text-sm font-medium text-secondary">Capability review</p>
          <RadarChart
            data={SKILLS}
            angle="area"
            series={SKILL_SERIES}
            palette="categorical"
            max={100}
            formatValue={(v) => `${v}/100`}
            aria-label="Capability review"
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
<RadarChart data={SKILLS} angle="area" series={SERIES} legend="top" max={100} aria-label="legend top" />
<RadarChart data={SKILLS} angle="area" series={SERIES} legend="right" max={100} aria-label="legend right" />
<RadarChart data={SKILLS} angle="area" series={SERIES} legend="bottom" max={100} aria-label="legend bottom" />
<RadarChart data={SKILLS} angle="area" series={SERIES} legend="left" max={100} aria-label="legend left" />
<RadarChart data={SKILLS} angle="area" series={SERIES} legend="none" max={100} aria-label="no legend" />

{/* one series */}
<RadarChart data={SKILLS} angle="area" series={[{ key: "thisYear", label: "This year" }]} max={100} aria-label="one series" />

{/* auto domain */}
<RadarChart data={SKILLS} angle="area" series={SERIES} max="auto" aria-label="auto domain" />

{/* the monochrome ramp */}
<RadarChart data={SKILLS} angle="area" series={SERIES} palette="brand" max={100} aria-label="brand" />`;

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

      <ExampleBlock title="Legend, series count, domain, palette" code={REF_CODE}>
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='legend="top"'>
            <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} legend="top" max={100} height={230} aria-label="legend top" />
          </RefCell>
          <RefCell label='legend="right"'>
            <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} legend="right" max={100} height={230} aria-label="legend right" />
          </RefCell>
          <RefCell label='legend="bottom"'>
            <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} legend="bottom" max={100} height={230} aria-label="legend bottom" />
          </RefCell>
          <RefCell label='legend="left"'>
            <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} legend="left" max={100} height={230} aria-label="legend left" />
          </RefCell>
          <RefCell label='legend="none"'>
            <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} legend="none" max={100} height={230} aria-label="no legend" />
          </RefCell>
          <RefCell label="one series">
            <RadarChart
              data={SKILLS}
              angle="area"
              series={[{ key: "thisYear", label: "This year" }]}
              legend="none"
              max={100}
              height={230}
              aria-label="one series"
            />
          </RefCell>
          <RefCell label='max="auto"'>
            <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} legend="none" height={230} aria-label="auto domain" />
          </RefCell>
          <RefCell label='palette="brand"'>
            <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} palette="brand" legend="none" max={100} height={230} aria-label="brand" />
          </RefCell>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------------- page */

export function RadarChartPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Radar chart"
        description="A multi-series comparison over a shared set of spokes. Wide rows plus series[], like the cartesian trio — only the projection differs, and the category column is called `angle` because there is no x."
        importLine='import { RadarChart } from "jenosize-ui"'
      />

      <SectionNav sections={SECTIONS} />

      <KitchenSink />
      <Capabilities />
      <WhyBuiltThisWay />
      <RealScreens />
      <Reference />
    </div>
  );
}
