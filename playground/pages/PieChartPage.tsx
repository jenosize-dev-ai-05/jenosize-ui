import * as React from "react";

import { Card, cn, NumberInput, PieChart } from "../../src";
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

import { clampCount, sliceData, STATUS_DATUMS, STATUS_DATUMS_COLORED } from "./chart-series";

import type { ChartPalette, ChartSize, PieDonut } from "../../src";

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

const SOURCES = [
  { label: "Direct", value: 200 },
  { label: "Organic search", value: 350 },
  { label: "Referral", value: 100 },
  { label: "Social", value: 120 },
];

const DATA_LITERAL = `const SOURCES = [
  { label: "Direct", value: 200 },
  { label: "Organic search", value: 350 },
  { label: "Referral", value: 100 },
  { label: "Social", value: 120 },
];`;

const SIZES: readonly ChartSize[] = ["xs", "sm", "md", "lg"];

/** The `donut` union, with the band each member draws at `size="xs"` (outer radius 80). */
const DONUT_STEPS: readonly { value: PieDonut; label: string; band: string }[] = [
  { value: "thin", label: 'donut="thin"', band: "28px band" },
  { value: "regular", label: "donut default", band: "40px band" },
  { value: "thick", label: 'donut="thick"', band: "52px band" },
  { value: false, label: "donut={false}", band: "solid disc" },
];

/** `tooltipTone` — the SAME union `<Tooltip>` takes; both members are correct in BOTH themes.
 *  Flip the page theme with either selected to see that this is a surface axis, not a theme switch. */
const TOOLTIP_TONES = ["surface", "inverse"] as const;

/* ------------------------------------------------------------- 1 · playground */

type SinkConfig = {
  donut: PieDonut;
  size: ChartSize;
  palette: ChartPalette;
  legend: "top" | "right" | "bottom" | "left" | "none";
  tooltip: boolean;
  tooltipTone: "surface" | "inverse";
};

const SINK_DEFAULTS: SinkConfig = { donut: "regular", size: "md", palette: "brand", legend: "bottom", tooltip: true, tooltipTone: "surface" };

/**
 * The `donut` union as a segmented row. `false` rides in the SAME control as the three widths —
 * the prop is one union, so two controls here would re-invent the contradiction the type forbids.
 * Serialised through `"disc"` because a segmented value has to be a string.
 */
const DONUT_OPTIONS = [
  { value: "thin", label: "thin" },
  { value: "regular", label: "regular" },
  { value: "thick", label: "thick" },
  { value: "disc", label: "disc" },
] as const;

/** Serialised from the SAME config object the preview renders from, so the two cannot drift. */
function buildSinkCode(cfg: SinkConfig): string {
  const props = [`  data={SOURCES}`];
  if (cfg.donut === false) props.push(`  donut={false}`);
  else if (cfg.donut !== "regular") props.push(`  donut="${cfg.donut}"`);
  if (cfg.size !== "md") props.push(`  size="${cfg.size}"`);
  if (cfg.palette !== "brand") props.push(`  palette="${cfg.palette}"`);
  if (cfg.legend !== "bottom") props.push(`  legend="${cfg.legend}"`);
  if (!cfg.tooltip) props.push(`  tooltip={false}`);
  if (cfg.tooltipTone !== "surface") props.push(`  tooltipTone="${cfg.tooltipTone}"`);
  props.push(`  aria-label="Traffic sources"`);
  return `${DATA_LITERAL}\n\n<PieChart\n${props.join("\n")}\n/>`;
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
        title="PieChart"
        description="A part-to-whole breakdown from a flat ChartDatum[] — label, value, and an optional colour. Slices sweep clockwise from 12 o'clock in data order."
        preview={
          <PieChart
            data={SOURCES}
            donut={cfg.donut}
            size={cfg.size}
            palette={cfg.palette}
            legend={cfg.legend}
            tooltip={cfg.tooltip}
            tooltipTone={cfg.tooltipTone}
            aria-label="Traffic sources"
          />
        }
        controls={
          <ControlPanel>
            <Field label="size">
              <SegmentedControl value={cfg.size} options={SIZES.map((s) => ({ value: s, label: s }))} onChange={(v) => set("size", v)} />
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
            <Field label="donut">
              <SegmentedControl
                value={cfg.donut === false ? "disc" : cfg.donut}
                options={DONUT_OPTIONS}
                onChange={(v) => set("donut", v === "disc" ? false : v)}
              />
            </Field>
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

const SIZE_CODE = `${DATA_LITERAL}

{/* size sets the RADIUS and the HEIGHT together — a donut's box is its diameter, so there
    is no height prop here. Sizing it by pixels would only letterbox the ring. */}
<PieChart data={SOURCES} size="xs" aria-label="Traffic sources" />
<PieChart data={SOURCES} size="sm" aria-label="Traffic sources" />
<PieChart data={SOURCES} size="md" aria-label="Traffic sources" />
<PieChart data={SOURCES} size="lg" aria-label="Traffic sources" />`;

const DONUT_CODE = `${DATA_LITERAL}

{/* thin — a supporting ring. Reads as a frame around whatever sits in the hole. */}
<PieChart data={SOURCES} donut="thin" aria-label="Traffic sources" />

{/* regular — the default, and the reference's only pie. The hole gives the shape a centre
    that is not a wedge, which makes the slices easier to compare by arc than by area. */}
<PieChart data={SOURCES} aria-label="Traffic sources" />

{/* thick — the arcs are the subject. Nearly a disc, but still compared by arc. */}
<PieChart data={SOURCES} donut="thick" aria-label="Traffic sources" />

{/* false — a solid disc. The off switch lives INSIDE the union, so donut={false} plus a
    width is not a state you can spell. */}
<PieChart data={SOURCES} donut={false} aria-label="Traffic sources" />`;

const PALETTE_CODE = `const SLICES = [
  { label: "Healthy", value: 340 },
  { label: "Degraded", value: 43 },
  { label: "Down", value: 12 },
];

{/* brand — a monochrome ramp. Correct when the slices are steps of one thing. */}
<PieChart data={SLICES} legend="bottom" aria-label="Instances by state" />

{/* categorical — six distinct hues. Usually right for a pie, whose slices genuinely are
    separate categories rather than an ordered series. */}
<PieChart data={SLICES} palette="categorical" legend="bottom" aria-label="Instances by state" />

{/* an explicit per-datum color, which wins over either palette. Six names only —
    brand, blue, green, amber, red, neutral — never a hex, never a class string. */}
<PieChart
  data={[
    { label: "Healthy", value: 340, color: "green" },
    { label: "Degraded", value: 43, color: "amber" },
    { label: "Down", value: 12, color: "red" },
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
  const props = [`  data={DATA}`];
  if (cfg.palette !== "brand") props.push(`  palette="${cfg.palette}"`);
  props.push(`  size="md"`, `  legend="bottom"`, `  aria-label="${cfg.count} slices"`);

  return `// The slices are generated, so the count is one number. Past six the ramp cycles —
// slice 7 wears slice 1's colour — and <PieChart> logs one dev warning per mount saying so.
const DATA = Array.from({ length: ${cfg.count} }, (_, i) => ({
  label: \`Slice \${i + 1}\`,
  value: 30 + ((i * 29) % 55),
}));

<PieChart\n${props.join("\n")}\n/>`;
}

function SeriesCountStory() {
  const [cfg, setCfg] = React.useState<SeriesCfg>(SERIES_DEFAULTS);
  const set = <K extends keyof SeriesCfg>(key: K, value: SeriesCfg[K]) => setCfg((c) => ({ ...c, [key]: value }));

  /* Memoised on the count alone: this data feeds `usePolarData`, which memoises on identity. */
  const data = React.useMemo(() => sliceData(cfg.count), [cfg.count]);

  return (
    <StoryPlayground
      title="How many slices — and what happens past six"
      description="Both ramps have six steps. The seventh slice repeats the first — the ramp cycles rather than clamping or inventing a hue, because an undeclared token emits no class at all and would paint nothing. The component logs one dev warning per mount naming the count (not one per slice); open the console. A pie has no axis, so a repeated hue in two non-adjacent slices is unrecoverable: the legend is the only thing left telling them apart."
      preview={<PieChart data={data} palette={cfg.palette} size="md" legend="bottom" aria-label={`${cfg.count} slices`} />}
      controls={
        <ControlPanel>
          <NumberInput
            label="slices"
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
      <Category divider="bottom" title="Capabilities" description="One block per prop axis — what each one is actually for." />

      <ExampleBlock
        title="size — the radius ladder, which also sets the height"
        description="This is the one chart in the family with no `height`. A donut's box is its diameter, so a pixel height could only letterbox it."
        code={SIZE_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SIZES.map((size) => (
            <Card key={size} padding="sm">
              <p className="text-xs font-medium text-quaternary">size=&quot;{size}&quot;</p>
              <PieChart data={SOURCES} size={size} legend="none" aria-label={size} />
            </Card>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="donut — how fat the ring is, or no ring at all"
        description='ONE union, never a boolean plus a separate `thickness`: that pair can spell `donut={false} thickness="thick"`, and policing a state the type invented is what a dev-warn would be for. The band is a fraction of the radius (65% / 50% / 35% inner), so it stays proportional as `size` moves. The hole is not decoration — it pushes the eye to compare arcs rather than wedge areas, which people read badly.'
        code={DONUT_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DONUT_STEPS.map(({ value, label, band }) => (
            <Card key={label} padding="sm">
              <p className="text-xs font-medium text-quaternary">{label}</p>
              <p className="text-xs text-quaternary">{band}</p>
              <PieChart data={SOURCES} donut={value} size="xs" legend="none" aria-label={label} />
            </Card>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="palette — and an explicit per-slice colour"
        description="`brand` is a monochrome ramp for slices that are steps of one thing; `categorical` is six distinct hues — usually the right default for a pie, whose slices genuinely are separate categories rather than an ordered series. A per-datum `color` beats both, and it is a closed union of six names — never a hex, never a class string — so a chart can never leave the token layer."
        code={PALETTE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='palette="brand"'>
            <PieChart data={STATUS_DATUMS} size="xs" legend="bottom" aria-label="brand" />
          </RefCell>
          <RefCell label='palette="categorical"'>
            <PieChart data={STATUS_DATUMS} palette="categorical" size="xs" legend="bottom" aria-label="categorical" />
          </RefCell>
          <RefCell label="explicit color per slice">
            <PieChart data={STATUS_DATUMS_COLORED} size="xs" legend="bottom" aria-label="explicit colors" />
          </RefCell>
        </div>
      </ExampleBlock>

      <SeriesCountStory />
    </section>
  );
}

/* ----------------------------------------------------- 3 · why it's built this way */

const SWEEP_CODE = `${DATA_LITERAL}

// Slices sweep CLOCKWISE from 12 o'clock, in data order. The engine's own default starts at
// 3 o'clock and runs counter-clockwise, which no reader expects — so the start/end angle pair
// that fixes it is load-bearing rather than cosmetic.
<PieChart data={SOURCES} aria-label="Traffic sources" />`;

const COLOUR_CODE = `${DATA_LITERAL}

// Each slice carries its own resolved colour class, and the legend reads from the SAME
// resolution. There is no colour context and no threading — which is why a swatch and its
// sector cannot drift apart, even as slices reorder.
<PieChart data={SOURCES} palette="categorical" aria-label="Traffic sources" />`;

const EMPTY_CODE = `// data={[]} renders the message and mounts NO engine. A pie over an empty array otherwise
// draws a ring of nothing, which reads as a loading state that never resolves.
<PieChart data={[]} emptyMessage="No traffic yet" aria-label="Traffic sources" />`;

function WhyBuiltThisWay() {
  return (
    <section id="why" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Why it's built this way" description="Three decisions behind a shape that looks like it has no decisions." />

      <ExampleBlock
        title="Clockwise from twelve"
        description="The engine's default is 3 o'clock, counter-clockwise. Every reader expects the other thing, so the angles that correct it are load-bearing."
        code={SWEEP_CODE}
      >
        <Card className="w-full max-w-md">
          <PieChart data={SOURCES} size="sm" aria-label="clockwise from twelve" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Legend and sector read the same resolution"
        description="Per-slice colour rides on the datum itself, so there is no context to thread and nothing to fall out of sync when the data reorders."
        code={COLOUR_CODE}
      >
        <Card className="w-full max-w-md">
          <PieChart data={SOURCES} palette="categorical" size="sm" aria-label="matched legend" />
        </Card>
      </ExampleBlock>

      <ExampleBlock title="Empty means empty" description="No ring of nothing — a sentence, and no engine at all." code={EMPTY_CODE}>
        <Card className="w-full max-w-md">
          <PieChart data={[]} emptyMessage="No traffic yet" aria-label="Traffic sources" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------ 4 · real screens */

const BREAKDOWN_CODE = `${DATA_LITERAL}

<Card>
  <p className="text-sm font-medium text-secondary">Traffic sources</p>
  <PieChart data={SOURCES} palette="categorical" formatValue={(v) => \`\${v} sessions\`} aria-label="Traffic sources" />
</Card>`;

const TILE_CODE = `<Card>
  <p className="text-sm font-medium text-secondary">Storage used</p>
  <p className="text-display-xs font-semibold text-primary">742 GB</p>
  <PieChart
    data={[
      { label: "Documents", value: 320 },
      { label: "Media", value: 280 },
      { label: "Backups", value: 142 },
    ]}
    size="xs"
    palette="categorical"
    formatValue={(v) => \`\${v} GB\`}
    aria-label="Storage by type"
  />
</Card>`;

const STORAGE = [
  { label: "Documents", value: 320 },
  { label: "Media", value: 280 },
  { label: "Backups", value: 142 },
];

function RealScreens() {
  return (
    <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Real screens" description="The same props, composed the way a product actually uses them." />

      <ExampleBlock title="A breakdown card" description="The header is yours; the chart draws the plot and its legend." code={BREAKDOWN_CODE}>
        <Card className="w-full max-w-lg">
          <p className="text-sm font-medium text-secondary">Traffic sources</p>
          <PieChart data={SOURCES} palette="categorical" formatValue={(v) => `${v} sessions`} aria-label="Traffic sources" />
        </Card>
      </ExampleBlock>

      <ExampleBlock title="A small donut beside a number" description="At `xs` the ring is a supporting detail rather than the subject." code={TILE_CODE}>
        <Card className="w-full max-w-sm">
          <p className="text-sm font-medium text-secondary">Storage used</p>
          <p className="text-display-xs font-semibold text-primary">742 GB</p>
          <PieChart data={STORAGE} size="xs" palette="categorical" formatValue={(v) => `${v} GB`} aria-label="Storage by type" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* --------------------------------------------------------------- 5 · reference */

const REF_CODE = `${DATA_LITERAL}

{/* legend placement — ONE union, never showLegend + legendPosition. Every member names the
    side it actually uses: "right" is the vertical stack, and the cartesian default. */}
<PieChart data={SOURCES} legend="top" aria-label="legend top" />
<PieChart data={SOURCES} legend="right" aria-label="legend right" />
<PieChart data={SOURCES} legend="bottom" aria-label="legend bottom" />
<PieChart data={SOURCES} legend="left" aria-label="legend left" />
<PieChart data={SOURCES} legend="none" aria-label="no legend" />

{/* the ring band — ONE union, and donut={false} is the disc */}
<PieChart data={SOURCES} donut="thin" aria-label="thin" />
<PieChart data={SOURCES} donut="thick" aria-label="thick" />
<PieChart data={SOURCES} donut={false} aria-label="disc" />

{/* a single slice — the tooltip inverts, showing the value as its title */}
<PieChart data={[{ label: "All traffic", value: 770 }]} aria-label="one slice" />`;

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

      <ExampleBlock title="Legend, ring band, single slice" code={REF_CODE}>
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='legend="top"'>
            <PieChart data={SOURCES} legend="top" size="xs" aria-label="legend top" />
          </RefCell>
          <RefCell label='legend="right"'>
            <PieChart data={SOURCES} legend="right" size="xs" aria-label="legend right" />
          </RefCell>
          <RefCell label='legend="bottom"'>
            <PieChart data={SOURCES} legend="bottom" size="xs" aria-label="legend bottom" />
          </RefCell>
          <RefCell label='legend="left"'>
            <PieChart data={SOURCES} legend="left" size="xs" aria-label="legend left" />
          </RefCell>
          <RefCell label='legend="none"'>
            <PieChart data={SOURCES} legend="none" size="xs" aria-label="no legend" />
          </RefCell>
          <RefCell label='donut="thin"'>
            <PieChart data={SOURCES} donut="thin" legend="none" size="xs" aria-label="thin" />
          </RefCell>
          <RefCell label='donut="thick"'>
            <PieChart data={SOURCES} donut="thick" legend="none" size="xs" aria-label="thick" />
          </RefCell>
          <RefCell label="donut={false}">
            <PieChart data={SOURCES} donut={false} legend="none" size="xs" aria-label="disc" />
          </RefCell>
          <RefCell label='palette="categorical"'>
            <PieChart data={SOURCES} palette="categorical" legend="none" size="xs" aria-label="categorical" />
          </RefCell>
          <RefCell label="one slice">
            <PieChart data={[{ label: "All traffic", value: 770 }]} legend="none" size="xs" aria-label="one slice" />
          </RefCell>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------------- page */

export function PieChartPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Pie chart"
        description="A part-to-whole breakdown from a flat ChartDatum[]. Slices sweep clockwise from twelve in data order, and `size` sets the height because a donut's box is its diameter."
        importLine='import { PieChart } from "jenosize-ui"'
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
