import * as React from "react";

import { Card, cn, NumberInput, RadialChart } from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav, type SectionNavItem } from "../ui/SectionNav";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

import { clampCount, ringData, STATUS_DATUMS, STATUS_DATUMS_COLORED } from "./chart-series";

import type { ChartPalette, ChartSize } from "../../src";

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

const RINGS = [
  { label: "Mobile", value: 320 },
  { label: "Tablet", value: 610 },
  { label: "Desktop", value: 880 },
];

const RINGS_LITERAL = `const RINGS = [
  { label: "Mobile", value: 320 },
  { label: "Tablet", value: 610 },
  { label: "Desktop", value: 880 },
];`;

const SIZES: readonly ChartSize[] = ["xs", "sm", "md", "lg"];

/* ------------------------------------------------------------- 1 · playground */

/** `tooltipTone` — the SAME union `<Tooltip>` takes; both members are correct in BOTH themes.
 *  Flip the page theme with either selected to see that this is a surface axis, not a theme switch. */
const TOOLTIP_TONES = ["surface", "inverse"] as const;

type SinkConfig = {
  size: ChartSize;
  tooltipTone: "surface" | "inverse";
  palette: ChartPalette;
  legend: "top" | "right" | "bottom" | "left" | "none";
  track: boolean;
  fixedMax: boolean;
  label: string;
  description: string;
  single: boolean;
};

const SINK_DEFAULTS: SinkConfig = {
  size: "md",
  tooltipTone: "surface",
  palette: "brand",
  legend: "bottom",
  track: true,
  fixedMax: true,
  label: "1,810",
  description: "Sessions",
  single: false,
};

/** Serialised from the SAME config object the preview renders from, so the two cannot drift. */
function buildSinkCode(cfg: SinkConfig): string {
  const data = cfg.single ? `  data={[{ label: "Active users", value: 40 }]}` : `  data={RINGS}`;
  const props = [data];
  if (cfg.size !== "md") props.push(`  size="${cfg.size}"`);
  if (cfg.palette !== "brand") props.push(`  palette="${cfg.palette}"`);
  if (cfg.fixedMax) props.push(`  max={${cfg.single ? 100 : 1000}}`);
  if (!cfg.track) props.push(`  track={false}`);
  if (cfg.tooltipTone !== "surface") props.push(`  tooltipTone="${cfg.tooltipTone}"`);
  if (cfg.label) props.push(`  label="${cfg.label}"`);
  if (cfg.description) props.push(`  description="${cfg.description}"`);
  if (cfg.legend !== "bottom") props.push(`  legend="${cfg.legend}"`);
  props.push(`  aria-label="Sessions by device"`);
  return `${cfg.single ? "" : `${RINGS_LITERAL}\n\n`}<RadialChart\n${props.join("\n")}\n/>`;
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
        title="RadialChart"
        description="One entry reads as a progress ring; N entries as a concentric activity gauge. The same tree with a different data length, which is why they are not two components."
        preview={
          <RadialChart
            data={cfg.single ? [{ label: "Active users", value: 40 }] : RINGS}
            size={cfg.size}
            palette={cfg.palette}
            tooltipTone={cfg.tooltipTone}
            max={cfg.fixedMax ? (cfg.single ? 100 : 1000) : "auto"}
            track={cfg.track}
            label={cfg.label || undefined}
            description={cfg.description || undefined}
            legend={cfg.legend}
            aria-label="Sessions by device"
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
            <ControlTextInput label="label" value={cfg.label} onChange={(v) => set("label", v)} placeholder="the centre figure" />
            <ControlTextInput label="description" value={cfg.description} onChange={(v) => set("description", v)} placeholder="the caption above it" />
            <ControlToggle label="one ring" checked={cfg.single} onChange={(v) => set("single", v)} hint="a progress ring instead of a gauge" />
            <ControlToggle label="fixed max" checked={cfg.fixedMax} onChange={(v) => set("fixedMax", v)} hint="off = auto" />
            <ControlToggle label="track" checked={cfg.track} onChange={(v) => set("track", v)} />
            <Field label="tooltipTone">
              <SegmentedControl value={cfg.tooltipTone} options={TOOLTIP_TONES.map((t) => ({ value: t, label: t }))} onChange={(v) => set("tooltipTone", v)} />
            </Field>
          </ControlPanel>
        }
        footer={<CodeBlock code={buildSinkCode(cfg)} />}
      />
    </section>
  );
}

/* ----------------------------------------------------------- 2 · capabilities */

const COUNT_CODE = `{/* one entry — a progress ring. \`max\` is what turns a raw value into a proportion. */}
<RadialChart data={[{ label: "Active users", value: 40 }]} max={100} label="40%" description="Active users" legend="none" aria-label="Active users" />

{/* N entries — a concentric gauge. data[0] is the INNERMOST ring, so the legend read
    top-down matches the rings read inside-out. */}
<RadialChart
  data={[
    { label: "Mobile", value: 320 },
    { label: "Tablet", value: 610 },
    { label: "Desktop", value: 880 },
  ]}
  max={1000}
  label="1,810"
  description="Sessions"
  aria-label="Sessions by device"
/>`;

const MAX_CODE = `// max="auto" scales to the largest value PRESENT, so a lone ring is always full — which
// says nothing. A fixed max is what makes a gauge mean "this much OF something".
<RadialChart data={[{ label: "Done", value: 25 }]} max="auto" label="25" legend="none" aria-label="auto" />
<RadialChart data={[{ label: "Done", value: 25 }]} max={100} label="25%" legend="none" aria-label="fixed" />`;

const TRACK_CODE = `${RINGS_LITERAL}

{/* track — the neutral ring behind each bar, so an empty arc still reads as a track */}
<RadialChart data={RINGS} max={1000} aria-label="Sessions" />

{/* without it the rings float, which reads as decoration rather than measurement */}
<RadialChart data={RINGS} max={1000} track={false} aria-label="Sessions" />`;

const SIZE_CODE = `${RINGS_LITERAL}

{/* size sets the radius, the HEIGHT, and the centre readout's type step together */}
<RadialChart data={RINGS} size="xs" max={1000} label="1,810" description="Sessions" aria-label="Sessions" />
<RadialChart data={RINGS} size="sm" max={1000} label="1,810" description="Sessions" aria-label="Sessions" />
<RadialChart data={RINGS} size="md" max={1000} label="1,810" description="Sessions" aria-label="Sessions" />
<RadialChart data={RINGS} size="lg" max={1000} label="1,810" description="Sessions" aria-label="Sessions" />`;

const PALETTE_CODE = `const RINGS_BY_STATE = [
  { label: "Healthy", value: 340 },
  { label: "Degraded", value: 43 },
  { label: "Down", value: 12 },
];

{/* brand — a monochrome ramp. Correct when the rings are steps of one thing. */}
<RadialChart data={RINGS_BY_STATE} max={400} legend="bottom" aria-label="Instances by state" />

{/* categorical — six distinct hues, for rings that genuinely are separate categories. */}
<RadialChart data={RINGS_BY_STATE} max={400} palette="categorical" legend="bottom" aria-label="Instances by state" />

{/* an explicit per-datum color, which wins over either palette. Six names only —
    brand, blue, green, amber, red, neutral — never a hex, never a class string. */}
<RadialChart
  data={[
    { label: "Healthy", value: 340, color: "green" },
    { label: "Degraded", value: 43, color: "amber" },
    { label: "Down", value: 12, color: "red" },
  ]}
  max={400}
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
  props.push(`  max={100}`, `  size="md"`, `  legend="bottom"`, `  aria-label="${cfg.count} rings"`);

  return `// The rings are generated, so the count is one number. Past six the ramp cycles —
// ring 7 wears ring 1's colour — and <RadialChart> logs one dev warning per mount saying so.
const DATA = Array.from({ length: ${cfg.count} }, (_, i) => ({
  label: \`Ring \${i + 1}\`,
  value: 10 + ((i * 29) % 85),
}));

<RadialChart\n${props.join("\n")}\n/>`;
}

function SeriesCountStory() {
  const [cfg, setCfg] = React.useState<SeriesCfg>(SERIES_DEFAULTS);
  const set = <K extends keyof SeriesCfg>(key: K, value: SeriesCfg[K]) => setCfg((c) => ({ ...c, [key]: value }));

  /* Memoised on the count alone: this data feeds `usePolarData`, which memoises on identity. */
  const data = React.useMemo(() => ringData(cfg.count), [cfg.count]);

  return (
    <StoryPlayground
      title="How many rings — and what happens past six"
      description="Both ramps have six steps. The seventh ring repeats the first — the ramp cycles rather than clamping or inventing a hue, because an undeclared token emits no class at all and would paint nothing. The component logs one dev warning per mount naming the count (not one per ring); open the console. A gauge also divides ONE radial band between its rings, so the geometry gives out before the colour does: past about six the band per ring falls under the corner radius and the rings stop reading as measurements."
      preview={<RadialChart data={data} palette={cfg.palette} max={100} size="md" legend="bottom" aria-label={`${cfg.count} rings`} />}
      controls={
        <ControlPanel>
          <NumberInput
            label="rings"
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
        title="One ring, or many"
        description="The data length is the only difference. One entry is a progress ring; three are a gauge whose rings run inside-out in data order."
        code={COUNT_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card>
            <RadialChart
              data={[{ label: "Active users", value: 40 }]}
              max={100}
              label="40%"
              description="Active users"
              legend="none"
              size="sm"
              aria-label="Active users"
            />
          </Card>
          <Card>
            <RadialChart data={RINGS} max={1000} label="1,810" description="Sessions" size="sm" aria-label="Sessions by device" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="max — what makes an arc mean anything"
        description="On `auto` a single ring is always full, because its own value is the largest present. A fixed max is what turns a number into a proportion of something."
        code={MAX_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card padding="sm">
            <p className="text-xs font-medium text-quaternary">max=&quot;auto&quot; — always full</p>
            <RadialChart data={[{ label: "Done", value: 25 }]} max="auto" label="25" legend="none" size="xs" aria-label="auto" />
          </Card>
          <Card padding="sm">
            <p className="text-xs font-medium text-quaternary">max={100} — a quarter</p>
            <RadialChart data={[{ label: "Done", value: 25 }]} max={100} label="25%" legend="none" size="xs" aria-label="fixed" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="track — the ring behind the ring"
        description="The track is what makes a short arc read as a measurement against a whole rather than a floating stroke."
        code={TRACK_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <Card>
            <RadialChart data={RINGS} max={1000} size="xs" legend="none" aria-label="with track" />
          </Card>
          <Card>
            <RadialChart data={RINGS} max={1000} track={false} size="xs" legend="none" aria-label="no track" />
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="size — radius, height and the centre type step together"
        description="Like the pie, a gauge's box is its diameter, so there is no `height`. The centre readout steps with it, which is why the small sizes stay legible."
        code={SIZE_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SIZES.map((size) => (
            <Card key={size} padding="sm">
              <p className="text-xs font-medium text-quaternary">size=&quot;{size}&quot;</p>
              <RadialChart data={RINGS} size={size} max={1000} label="1,810" description="Sessions" legend="none" aria-label={size} />
            </Card>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="palette — and an explicit per-ring colour"
        description="`brand` is a monochrome ramp for rings that are steps of one thing; `categorical` is six distinct hues for rings that genuinely are separate categories. A per-datum `color` beats both, and it is a closed union of six names — never a hex, never a class string — so a chart can never leave the token layer."
        code={PALETTE_CODE}
      >
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='palette="brand"'>
            <RadialChart data={STATUS_DATUMS} max={400} size="xs" legend="bottom" aria-label="brand" />
          </RefCell>
          <RefCell label='palette="categorical"'>
            <RadialChart data={STATUS_DATUMS} max={400} palette="categorical" size="xs" legend="bottom" aria-label="categorical" />
          </RefCell>
          <RefCell label="explicit color per ring">
            <RadialChart data={STATUS_DATUMS_COLORED} max={400} size="xs" legend="bottom" aria-label="explicit colors" />
          </RefCell>
        </div>
      </ExampleBlock>

      <SeriesCountStory />
    </section>
  );
}

/* ----------------------------------------------------- 3 · why it's built this way */

const CENTRE_CODE = `// \`label\` and \`description\` are the ONE exception to this family's plot-only chrome, and the
// reason is structural rather than stylistic: they are SVG <text> painted INSIDE the ring, not
// card chrome. A gauge without its centre readout is not a gauge — you cannot compose that from
// the outside, because the space it occupies belongs to the plot.
<RadialChart data={[{ label: "Uptime", value: 99.2 }]} max={100} label="99.2%" description="Uptime" legend="none" aria-label="Uptime" />`;

const ORDER_CODE = `${RINGS_LITERAL}

// data[0] is the INNERMOST ring — measured, not assumed: a three-entry gauge renders at
// radius 91 / 110 / 130 in data order. The legend therefore needs no \`reversed\` option,
// because rows read top-down already match rings read inside-out.
<RadialChart data={RINGS} max={1000} aria-label="Sessions by device" />`;

function WhyBuiltThisWay() {
  return (
    <section id="why" className="flex scroll-mt-28 flex-col gap-10">
      <Category
        divider="bottom"
        title="Why it's built this way"
        description="The one place this family breaks its own rule, and the convention that removed a prop."
      />

      <ExampleBlock
        title="The centre readout is the exception to plot-only chrome"
        description="Every other chart refuses title and description props. This one accepts them because they are painted inside the ring — the caller cannot compose that from outside, since the space belongs to the plot."
        code={CENTRE_CODE}
      >
        <Card className="w-full max-w-sm">
          <RadialChart data={[{ label: "Uptime", value: 99.2 }]} max={100} label="99.2%" description="Uptime" legend="none" size="sm" aria-label="Uptime" />
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Rings run inside-out, so the legend needs no reverse"
        description="The reference's own legend carries a `reversed` flag for this. Measured, data[0] is the innermost ring — so rows read top-down already match rings read inside-out, and the flag had nothing to do."
        code={ORDER_CODE}
      >
        <Card className="w-full max-w-md">
          <RadialChart data={RINGS} max={1000} size="sm" aria-label="Sessions by device" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------ 4 · real screens */

const KPI_CODE = `<Card>
  <p className="text-sm font-medium text-secondary">Seats in use</p>
  <RadialChart
    data={[{ label: "Seats in use", value: 68 }]}
    max={100}
    label="68%"
    description="of 250 seats"
    legend="none"
    size="sm"
    aria-label="Seats in use"
  />
</Card>`;

const GAUGE_CODE = `${RINGS_LITERAL}

<Card>
  <p className="text-sm font-medium text-secondary">Sessions by device</p>
  <RadialChart data={RINGS} max={1000} label="1,810" description="Sessions" formatValue={(v) => \`\${v} sessions\`} aria-label="Sessions by device" />
</Card>`;

function RealScreens() {
  return (
    <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
      <Category divider="bottom" title="Real screens" description="The same props, composed the way a product actually uses them." />

      <ExampleBlock
        title="A single KPI"
        description="One ring on a fixed domain, with the proportion in the middle and the denominator in the caption."
        code={KPI_CODE}
      >
        <Card className="w-full max-w-sm">
          <p className="text-sm font-medium text-secondary">Seats in use</p>
          <RadialChart
            data={[{ label: "Seats in use", value: 68 }]}
            max={100}
            label="68%"
            description="of 250 seats"
            legend="none"
            size="sm"
            aria-label="Seats in use"
          />
        </Card>
      </ExampleBlock>

      <ExampleBlock title="A three-metric activity gauge" description="Three rings, ordered inside-out, with the total in the centre." code={GAUGE_CODE}>
        <Card className="w-full max-w-md">
          <p className="text-sm font-medium text-secondary">Sessions by device</p>
          <RadialChart data={RINGS} max={1000} label="1,810" description="Sessions" formatValue={(v) => `${v} sessions`} aria-label="Sessions by device" />
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* --------------------------------------------------------------- 5 · reference */

const REF_CODE = `${RINGS_LITERAL}

{/* legend placement — ONE union, never showLegend + legendPosition. Every member names the
    side it actually uses: "right" is the vertical stack, and the cartesian default. */}
<RadialChart data={RINGS} legend="top" max={1000} aria-label="legend top" />
<RadialChart data={RINGS} legend="right" max={1000} aria-label="legend right" />
<RadialChart data={RINGS} legend="bottom" max={1000} aria-label="legend bottom" />
<RadialChart data={RINGS} legend="left" max={1000} aria-label="legend left" />
<RadialChart data={RINGS} legend="none" max={1000} aria-label="no legend" />

{/* no centre readout */}
<RadialChart data={RINGS} max={1000} aria-label="no readout" />

{/* no track */}
<RadialChart data={RINGS} max={1000} track={false} aria-label="no track" />

{/* the categorical ramp */}
<RadialChart data={RINGS} max={1000} palette="categorical" aria-label="categorical" />`;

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

      <ExampleBlock title="Legend, readout, track, palette" code={REF_CODE}>
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <RefCell label='legend="top"'>
            <RadialChart data={RINGS} legend="top" max={1000} size="xs" aria-label="legend top" />
          </RefCell>
          <RefCell label='legend="right"'>
            <RadialChart data={RINGS} legend="right" max={1000} size="xs" aria-label="legend right" />
          </RefCell>
          <RefCell label='legend="bottom"'>
            <RadialChart data={RINGS} legend="bottom" max={1000} size="xs" aria-label="legend bottom" />
          </RefCell>
          <RefCell label='legend="left"'>
            <RadialChart data={RINGS} legend="left" max={1000} size="xs" aria-label="legend left" />
          </RefCell>
          <RefCell label='legend="none"'>
            <RadialChart data={RINGS} legend="none" max={1000} size="xs" aria-label="no legend" />
          </RefCell>
          <RefCell label="no centre readout">
            <RadialChart data={RINGS} legend="none" max={1000} size="xs" aria-label="no readout" />
          </RefCell>
          <RefCell label="track={false}">
            <RadialChart data={RINGS} legend="none" max={1000} track={false} size="xs" aria-label="no track" />
          </RefCell>
          <RefCell label='palette="categorical"'>
            <RadialChart data={RINGS} legend="none" max={1000} palette="categorical" size="xs" aria-label="categorical" />
          </RefCell>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------------- page */

export function RadialChartPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Radial chart"
        description="A progress ring, or a concentric activity gauge — the same tree at a different data length. data[0] is the innermost ring, and the centre readout is the one exception to this family's plot-only chrome."
        importLine='import { RadialChart } from "jenosize-ui"'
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
