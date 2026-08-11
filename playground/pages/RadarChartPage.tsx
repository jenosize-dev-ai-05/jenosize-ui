import * as React from "react";

import { Card, NumberInput, RadarChart, cn, token } from "../../src";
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

import { CHECKS, clampCount, seriesList, seriesRows, STATUS_SERIES, STATUS_SERIES_COLORED, STATUS_SPOKES } from "./chart-series";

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
  palette: PaletteChoice;
  legend: "top" | "right" | "bottom" | "left" | "none";
  tooltip: boolean;
  tooltipTone: "surface" | "inverse";
  fixedMax: boolean;
  twoSeries: boolean;
  gridRings: number;
};

const SINK_DEFAULTS: SinkConfig = {
  palette: "custom",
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
  if (cfg.palette !== "default") props.push(`  palette={PALETTE}`);
  if (cfg.fixedMax) props.push(`  max={100}`);
  if (cfg.gridRings !== 4) props.push(`  gridRings={${cfg.gridRings}}`);
  if (cfg.legend !== "bottom") props.push(`  legend="${cfg.legend}"`);
  if (!cfg.tooltip) props.push(`  tooltip={false}`);
  if (cfg.tooltipTone !== "surface") props.push(`  tooltipTone="${cfg.tooltipTone}"`);
  props.push(`  aria-label="Capability comparison"`);
  return `${DATA_LITERAL}\n\n${paletteConst(cfg.palette)}<RadarChart\n${props.join("\n")}\n/>`;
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
            palette={PALETTES[cfg.palette]}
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

{/* distinct hues, and usually the right answer here for that reason. token() spells a house
    colour as a VALUE; the list is as long as the series list needs. */}
<RadarChart
  data={ROWS}
  angle="category"
  series={SERIES}
  palette={[token("utility-brand-600"), token("utility-blue-600"), token("utility-green-600")]}
  max={100}
  legend="bottom"
  aria-label="Checks by state"
/>

{/* an explicit per-series color, which wins over the palette. Any CSS colour — a hex, an
    oklch(), or token("…") for one of ours. */}
<RadarChart
  data={ROWS}
  angle="category"
  series={[
    { key: "healthy", label: "Healthy", color: token("utility-green-600") },
    { key: "degraded", label: "Degraded", color: token("utility-amber-600") },
    { key: "down", label: "Down", color: token("utility-red-600") },
  ]}
  max={100}
  legend="bottom"
  aria-label="Checks by state"
/>`;

type SeriesCfg = { count: number; palette: PaletteChoice };

const SERIES_DEFAULTS: SeriesCfg = { count: 7, palette: "default" };

/** Typed loosely so `value={String(cfg.count)}` off a preset simply highlights nothing. */
const COUNT_PRESETS: readonly string[] = ["1", "6", "7", "20"];

/** Serialised from the SAME config the preview renders from. The generator is INLINE because a
 *  shown snippet may only reference library exports or things it defines itself. */
function buildSeriesCode(cfg: SeriesCfg): string {
  const props = [`  data={DATA}`, `  angle="category"`, `  series={SERIES}`];
  if (cfg.palette !== "default") props.push(`  palette={PALETTE}`);
  props.push(`  max={100}`, `  legend="bottom"`, `  height={320}`, `  aria-label="${cfg.count} series"`);

  return `// The series are generated, so the count is one number. Past the palette's own length
// the colours cycle, and <RadarChart> logs one dev warning per mount naming the count.
const CATEGORIES = ["Latency", "Errors", "Saturation", "Traffic", "Cost"];

const DATA = CATEGORIES.map((category, r) => {
  const row = { category };
  for (let s = 0; s < ${cfg.count}; s += 1) row[\`s\${s + 1}\`] = 30 + ((r * 17 + s * 29) % 55);
  return row;
});

const SERIES = Array.from({ length: ${cfg.count} }, (_, i) => ({ key: \`s\${i + 1}\`, label: \`Series \${i + 1}\` }));

${paletteConst(cfg.palette)}<RadarChart\n${props.join("\n")}\n/>`;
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
      description="The DEFAULT palette (`[]`) has six steps, so the seventh series repeats the first — the list cycles rather than clamping. That is no longer a ceiling: switch the palette to `custom` and nine distinct colours plot without repeating. The component logs one dev warning per mount naming the count (not one per series); open the console. This is the shape that degrades fastest: radar polygons overlap by design, so two are a comparison and twenty are a smear — a longer palette only delays that."
      preview={
        <RadarChart
          data={data}
          angle="category"
          series={series}
          palette={PALETTES[cfg.palette]}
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
        description="`palette` is an ordered list of CSS colours. Leave it off — or pass `[]` — and you get the house brand ramp, a monochrome ladder. On a radar that is usually the WRONG answer: the polygons overlap at 20% fill, so two shades of one hue stop being separable the moment they cross. Pass distinct hues; `token('utility-blue-600')` is how a house colour is spelled as a value, and a hex is just as valid. A per-series `color` beats the palette, and the list is as long as you make it."
        code={PALETTE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label="palette={[]} — the brand ramp">
            <RadarChart data={STATUS_SPOKES} angle="category" series={STATUS_SERIES} max={100} legend="bottom" height={260} aria-label="brand" />
          </RefCell>
          <RefCell label="palette={[token(…)]} — distinct house hues">
            <RadarChart
              data={STATUS_SPOKES}
              angle="category"
              series={STATUS_SERIES}
              palette={[token("utility-brand-600"), token("utility-blue-600"), token("utility-green-600")]}
              max={100}
              legend="bottom"
              height={260}
              aria-label="distinct hues"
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
          <RadarChart
            data={SKILLS}
            angle="area"
            series={SKILL_SERIES}
            palette={[token("utility-brand-600"), token("utility-blue-600")]}
            max={100}
            aria-label="Capabilities"
          />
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
  <RadarChart data={SKILLS} angle="area" series={SERIES} palette={[token("utility-brand-600"), token("utility-blue-600")]} max={100} formatValue={(v) => \`\${v}/100\`} aria-label="Capability review" />
</Card>`;

function RealScreens() {
  return (
    <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Real screens" description="The same props, composed the way a product actually uses them." />

      <ExampleBlock
        title="A year-over-year capability review"
        description="Two series on a fixed domain, in distinct hues so the overlap stays readable, with the score formatted out of its maximum."
        code={COMPARE_CODE}
      >
        <Card className="w-full max-w-2xl">
          <p className="text-sm font-medium text-secondary">Capability review</p>
          <RadarChart
            data={SKILLS}
            angle="area"
            series={SKILL_SERIES}
            palette={[token("utility-brand-600"), token("utility-blue-600")]}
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
<RadarChart data={SKILLS} angle="area" series={SERIES} palette={[]} max={100} aria-label="brand" />`;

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
          <RefCell label="palette={[]} — the brand ramp">
            <RadarChart data={SKILLS} angle="area" series={SKILL_SERIES} palette={[]} legend="none" max={100} height={230} aria-label="brand" />
          </RefCell>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------------- page */

const CHART_LABELS_NOTE =
  "One key, and one scope for all six charts — they share ChartFrame, so they share the sentence it renders in place of a plot. The per-instance `emptyMessage` prop still wins over it.";

const CHART_LABELS_CODE = `import { RadarChart, JenosizeUIProvider } from "jenosize-ui";

{/* ONE scope for all six charts — they share ChartFrame, so they share this sentence. */}
<JenosizeUIProvider labels={{ chart: { empty: "ไม่มีข้อมูล" } }}>{children}</JenosizeUIProvider>

{/* \`emptyMessage\` is per-instance CONTENT and outranks the table, which only supplies the
    default it falls back to. */}
<RadarChart data={[]} series={series} emptyMessage="ไม่มีข้อมูลในช่วงนี้" />`;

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
      <LabelsBlock note={CHART_LABELS_NOTE} code={CHART_LABELS_CODE} />
    </div>
  );
}
