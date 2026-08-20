import * as React from "react";

import { Badge, Button, Card, cn, NumberInput, Slider, type SliderBand, type SliderOrientation, type SliderSize, type SliderValuePosition } from "../../src";
import { Volume2Icon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ================================================================= shared data */

const SIZE_OPTIONS: ReadonlyArray<{ label: string; value: SliderSize }> = [
  { label: "sm", value: "sm" },
  { label: "md", value: "md" },
  { label: "lg", value: "lg" },
];

const POSITION_OPTIONS: ReadonlyArray<{ label: string; value: SliderValuePosition }> = [
  { label: "none", value: "none" },
  { label: "bottom", value: "bottom" },
  { label: "top-floating", value: "top-floating" },
];

const ORIENTATION_OPTIONS: ReadonlyArray<{ label: string; value: SliderOrientation }> = [
  { label: "horizontal", value: "horizontal" },
  { label: "vertical", value: "vertical" },
];

type MarksPreset = "none" | "ends" | "custom";

const MARKS_OPTIONS: ReadonlyArray<{ label: string; value: MarksPreset }> = [
  { label: "none", value: "none" },
  { label: '"ends"', value: "ends" },
  { label: "custom ticks", value: "custom" },
];

const BAND_OPTIONS: ReadonlyArray<{ label: string; value: SliderBand }> = [
  { label: "labels", value: "labels" },
  { label: "ticks", value: "ticks" },
  { label: "both", value: "both" },
];

/**
 * A labelled cell inside a reference block.
 *
 * No `roomFor="bubble"` escape hatch, unlike `ProgressPage`'s: `Slider` RESERVES the floating
 * bubble's 40px itself (`FLOAT_CLEARANCE`), because it is a Field control whose `label` sits 6px
 * above the track and an unreserved bubble lands on the label near `min`.
 */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-2">
      <p className="font-mono text-xs text-tertiary">{label}</p>
      {children}
    </div>
  );
}

/* ==================================================== kitchen-sink playground */

interface SliderCfg {
  size: SliderSize;
  orientation: SliderOrientation;
  position: SliderValuePosition;
  range: boolean;
  editable: boolean;
  marks: MarksPreset;
  band: SliderBand;
  min: number;
  max: number;
  step: number;
  currency: boolean;
  label: boolean;
  hint: boolean;
  required: boolean;
  invalid: boolean;
  disabled: boolean;
  fullWidth: boolean;
}

/* `format` is a FUNCTION, so a currency scale writes the `Intl.NumberFormat` call itself. Hoisted
 * because the formatter is stable and the call is not free — but the SHOWN snippets inline it, so a
 * reader can paste one (`snippet:check` and AGENTS §9 rule (a) both want that). */
const MONEY = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const money = (value: number) => MONEY.format(value);
const CUSTOM_MARKS = [{ value: 0, label: "Off" }, { value: 50 }, { value: 100, label: "Max" }] as const;

function buildSliderCode(c: SliderCfg): string {
  const p: string[] = [];
  if (c.label) p.push(`  label="Budget"`);
  else p.push(`  aria-label="Budget"`);
  if (c.hint) p.push(`  hint="Approximate is fine — you can refine it later."`);
  if (c.required) p.push(`  required`);
  if (c.invalid) p.push(`  error="Pick something inside your plan."`);
  if (c.disabled) p.push(`  disabled`);
  p.push(
    c.range
      ? `  defaultValue={[${Math.round(c.min + (c.max - c.min) * 0.25)}, ${Math.round(c.min + (c.max - c.min) * 0.7)}]}`
      : `  defaultValue={${Math.round(c.min + (c.max - c.min) * 0.4)}}`
  );
  if (c.min !== 0) p.push(`  min={${c.min}}`);
  if (c.max !== 100) p.push(`  max={${c.max}}`);
  if (c.step !== 1) p.push(`  step={${c.step}}`);
  if (c.size !== "md") p.push(`  size="${c.size}"`);
  if (c.orientation !== "horizontal") p.push(`  orientation="vertical"`);
  if (c.position !== "none") p.push(`  valuePosition="${c.position}"`);
  if (c.editable) p.push(`  editable`);
  if (c.marks === "ends") p.push(`  marks="ends"`);
  else if (c.marks === "custom") p.push(`  marks={[{ value: 0, label: "Off" }, { value: 50 }, { value: 100, label: "Max" }]}`);
  if (c.band !== "labels") p.push(`  band="${c.band}"`);
  if (c.currency) {
    p.push(`  format={(v) =>`, `    new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v)`, `  }`);
  }
  if (!c.fullWidth) p.push(`  fullWidth={false}`);
  if (c.orientation === "vertical") p.push(`  className="h-56"`);
  return `<Slider\n${p.join("\n")}\n/>`;
}

function SliderPlayground() {
  const [cfg, setCfg] = React.useState<SliderCfg>({
    size: "md",
    orientation: "horizontal",
    position: "top-floating",
    range: false,
    editable: false,
    marks: "ends",
    band: "labels",
    min: 0,
    max: 100,
    step: 1,
    currency: false,
    label: true,
    hint: false,
    required: false,
    invalid: false,
    disabled: false,
    fullWidth: true,
  });

  const set = <K extends keyof SliderCfg>(key: K, value: SliderCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  const span = cfg.max - cfg.min;
  const single = Math.round(cfg.min + span * 0.4);
  const pair: [number, number] = [Math.round(cfg.min + span * 0.25), Math.round(cfg.min + span * 0.7)];

  const shared = {
    label: cfg.label ? "Budget" : undefined,
    "aria-label": cfg.label ? undefined : "Budget",
    hint: cfg.hint ? "Approximate is fine — you can refine it later." : undefined,
    required: cfg.required,
    error: cfg.invalid ? "Pick something inside your plan." : undefined,
    disabled: cfg.disabled,
    min: cfg.min,
    max: cfg.max,
    step: cfg.step,
    size: cfg.size,
    orientation: cfg.orientation,
    valuePosition: cfg.position,
    editable: cfg.editable,
    marks: cfg.marks === "none" ? undefined : cfg.marks === "ends" ? ("ends" as const) : CUSTOM_MARKS,
    band: cfg.band,
    format: cfg.currency ? money : undefined,
    fullWidth: cfg.fullWidth,
    className: cfg.orientation === "vertical" ? "h-56" : undefined,
  };

  return (
    <StoryPlayground
      title="Every prop, live"
      description='Start with the readout: drag with valuePosition="top-floating" and watch the bubble hold its width instead of growing as the digits do — an auto-width readout widens, the track shrinks, and the thumb slides out from under your pointer mid-drag. Then flip editable and type a number straight into it. Set min/max/step to something coarse to watch the snap, and switch marks between the min/max shorthand and a custom tick list.'
      layout="stack"
      controlColumns={4}
      stageClassName={cfg.orientation === "vertical" ? "min-h-[320px] items-center px-8" : "min-h-[180px] items-center px-8"}
      preview={
        <div className={cn("flex w-full items-center justify-center", cfg.orientation === "horizontal" && "max-w-md")}>
          {cfg.range ? <Slider {...shared} defaultValue={pair} /> : <Slider {...shared} defaultValue={single} />}
        </div>
      }
      controls={
        <>
          <SegmentedControl aria-label="size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          <ControlSelect label="Orientation" value={cfg.orientation} options={ORIENTATION_OPTIONS} onChange={(v) => set("orientation", v)} />
          <ControlSelect label="Value position" value={cfg.position} options={POSITION_OPTIONS} onChange={(v) => set("position", v)} />
          <ControlToggle label="Range" hint="An array value renders one thumb per member" checked={cfg.range} onChange={(v) => set("range", v)} />
          <ControlToggle
            label="Editable"
            hint={cfg.position === "top-floating" ? "Type into the bubble" : 'Needs valuePosition="top-floating"'}
            disabled={cfg.position !== "top-floating"}
            checked={cfg.editable}
            onChange={(v) => set("editable", v)}
          />
          <ControlSelect label="Marks" value={cfg.marks} options={MARKS_OPTIONS} onChange={(v) => set("marks", v)} />
          <ControlSelect
            label="Band"
            value={cfg.band}
            options={BAND_OPTIONS}
            onChange={(v) => set("band", v)}
            hint={cfg.marks === "none" ? "Needs marks — there are no positions to show" : "What each mark position shows"}
          />
          <NumberInput label="Min" value={cfg.min} onValueChange={(v) => set("min", v ?? 0)} step={1} />
          <NumberInput label="Max" value={cfg.max} onValueChange={(v) => set("max", v ?? 100)} step={1} />
          <NumberInput label="Step" value={cfg.step} onValueChange={(v) => set("step", v ?? 1)} min={1} step={1} />
          <ControlToggle label="Currency format" checked={cfg.currency} onChange={(v) => set("currency", v)} />
          <ControlToggle label="Label" hint="Off falls back to aria-label" checked={cfg.label} onChange={(v) => set("label", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Error" hint="A non-empty error implies invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle
            label="Full width"
            hint="Only observable where the parent lets the column shrink"
            checked={cfg.fullWidth}
            onChange={(v) => set("fullWidth", v)}
          />
        </>
      }
      footer={<CodeBlock code={buildSliderCode(cfg)} />}
    />
  );
}

/* ============================================================== story: tiers */

const TIER_CODE = `{/* An ORDINAL slider: the stops are the scale. The track is an index slider
    underneath, which is why the last stop can be UNBOUNDED — "500+" is
    expressible as a label and never as a numeric max. */}
<Slider
  label="Team size"
  stops={[
    { value: 150, label: "150 Users" },
    { value: 300, label: "300 Users" },
    { value: 400, label: "400 Users" },
    { value: 500, label: "500 Users" },
    { value: "unlimited", label: "500+" },
  ]}
  defaultValue={300}
  valuePosition="top-floating"
  band="both"
  onValueChange={(seats) => setSeats(seats)}
/>`;

const TIERS = [
  { value: 150, label: "150 Users" },
  { value: 300, label: "300 Users" },
  { value: 400, label: "400 Users" },
  { value: 500, label: "500 Users" },
  { value: "unlimited", label: "500+" },
] as const;

/** The stop union, read off the table — so the state cannot hold a tier the slider has no stop for. */
type Tier = (typeof TIERS)[number]["value"];

const TIER_PRICE: Record<string, string> = {
  "150": "$149",
  "300": "$279",
  "400": "$349",
  "500": "$419",
  unlimited: "Let’s talk",
};

function PricingTierStory() {
  const [seats, setSeats] = React.useState<Tier>(300);

  return (
    <ExampleBlock
      hero
      title="Pricing tier"
      description='The case that makes ordinal mode worth having. Five stops in equal segments — not a numeric range with a step of 100, because the last tier has no number. “500+” is a LABEL, and a numeric max cannot say it. onValueChange emits the stop&apos;s own value (150, 300, … or the string "unlimited"), never the index. band="both" puts a notch above each stop label, so a reader can map the label to the position it marks.'
      code={TIER_CODE}
    >
      <Card variant="outlined" padding="lg" className="flex w-full max-w-md flex-col gap-6">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium text-secondary">Growth plan</p>
          <p className="text-display-xs font-semibold text-primary tabular-nums">{TIER_PRICE[String(seats)]}</p>
        </div>

        <Slider label="Team size" stops={TIERS} value={seats} onValueChange={(value) => setSeats(value as Tier)} valuePosition="top-floating" band="both" />

        <div className="flex items-center gap-3">
          <Button variant="primary" size="sm">
            {seats === "unlimited" ? "Contact sales" : "Start free trial"}
          </Button>
          {seats === "unlimited" ? <Badge color="brand">Custom</Badge> : null}
        </div>
      </Card>
    </ExampleBlock>
  );
}

/* ====================================================== story: uneven bands */

type TailStep = "1" | "100" | "500";

const TAIL_OPTIONS: ReadonlyArray<{ label: string; value: TailStep }> = [
  { label: "1 — continuous", value: "1" },
  { label: "100", value: "100" },
  { label: "500 — a snapped cap", value: "500" },
];

interface UnevenCfg {
  value: number;
  tail: TailStep;
  labels: boolean;
}

const SEAT_LABELS: Record<number, string> = { 10: "10 Users", 150: "150 Users", 300: "300 Users", 400: "400 Users", 500: "500 Users", 1000: "500+" };

/** ONE source for the preview and its code — the anchors are built here and serialized below, so
 *  the two cannot drift (AGENTS §9 rule (b)). */
function seatAnchors(c: UnevenCfg) {
  const edge = (value: number) => ({
    value,
    label: c.labels ? SEAT_LABELS[value] : undefined,
    // A band's grid is declared on the anchor that OPENS it — 500, never 1000.
    step: value === 500 && c.tail !== "1" ? Number(c.tail) : undefined,
  });
  return [edge(10), edge(150), edge(300), edge(400), edge(500), edge(1000)] as const;
}

function buildUnevenCode(c: UnevenCfg): string {
  const rows = seatAnchors(c).map((anchor) => {
    const parts = [`value: ${anchor.value}`];
    if ("label" in anchor && anchor.label !== undefined) parts.push(`label: "${anchor.label}"`);
    if ("step" in anchor && anchor.step !== undefined) parts.push(`step: ${anchor.step}`);
    return `    { ${parts.join(", ")} },`;
  });
  return [
    "<Slider",
    '  label="Seats"',
    "  step={1}",
    "  anchors={[",
    ...rows,
    "  ]}",
    `  value={${c.value}}`,
    "  onValueChange={setSeats}",
    '  valuePosition="top-floating"',
    "/>",
  ].join("\n");
}

function UnevenBandsStory() {
  const [cfg, setCfg] = React.useState<UnevenCfg>({ value: 186, tail: "500", labels: true });
  const set = <K extends keyof UnevenCfg>(key: K, value: UnevenCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  return (
    <StoryPlayground
      title="Uneven bands, one step apart"
      description="A tier filter whose stops are unevenly spaced in VALUE and evenly spaced on the TRACK. Six anchors draw five bands of 20% each, so 10…150 and 300…400 occupy the same width while holding 140 and 100 values — the grid is uniform, the geometry is not. Drag slowly through the first band and then the third: the same pixel travel buys you fewer numbers in the wider one. Arrow keys move one step wherever you are, which no single Base UI step could do, so this mode owns its keyboard. Then set the tail's step to 500 and watch 500…1000 collapse to its two boundaries — that is how a “500+” cap is written, without inventing a number for it."
      layout="stack"
      controlColumns={3}
      stageClassName="min-h-[180px] items-center px-8"
      preview={
        <div className="flex w-full max-w-md items-center justify-center">
          <Slider
            label="Seats"
            step={1}
            anchors={seatAnchors(cfg)}
            value={cfg.value}
            onValueChange={(value) => set("value", value)}
            valuePosition="top-floating"
          />
        </div>
      }
      controls={
        <>
          <NumberInput label="Value" value={cfg.value} onValueChange={(v) => set("value", v ?? 10)} min={10} max={1000} step={1} />
          <ControlSelect label="The tail's step" value={cfg.tail} options={TAIL_OPTIONS} onChange={(v) => set("tail", v)} />
          <ControlToggle label="Labels" hint="An anchor with no label is a bare notch" checked={cfg.labels} onChange={(v) => set("labels", v)} />
        </>
      }
      footer={<CodeBlock code={buildUnevenCode(cfg)} />}
    />
  );
}

/* ================================================ story: format vs option label */

const EXCLUSIVE_CODE = `{/* NUMERIC — one \`format\` function prints every value on a continuous scale.
    It cannot say "500+": there is no number for it, so the top stop reads 500. */}
<Slider
  label="Team size — numeric"
  min={150}
  max={500}
  step={50}
  defaultValue={300}
  valuePosition="bottom"
  format={(v) => \`\${v} Users\`}
/>

{/* ORDINAL — each stop carries its own \`label\`, so the top one can be anything.
    There is no \`format\` here, and there is no precedence rule to learn:
    passing one is a TYPE ERROR, not a prop that quietly loses.

    <Slider stops={[...]} format={(v) => \`\${v} Users\`} />
             ^ Type error: 'format' does not exist on the stops branch */}
<Slider
  label="Team size — ordinal"
  stops={[
    { value: 150, label: "150 Users" },
    { value: 300, label: "300 Users" },
    { value: 400, label: "400 Users" },
    { value: 500, label: "500 Users" },
    { value: "unlimited", label: "500+" },
  ]}
  defaultValue={300}
  valuePosition="bottom"
/>`;

function ExclusiveStory() {
  return (
    <ExampleBlock
      title="format vs a stop's label — they never meet"
      description="The same slider, twice, printing the same five readouts two different ways. Above, a numeric scale runs every value through one format function. Below, an ordinal one echoes each stop's own label. They are not layered and there is no precedence rule to remember: format does not exist on the stops branch at all — passing it is a compile error, not a prop that silently loses. Watch the top stop to see why. The numeric track has to say 500, because “500+” is not a number and no (value: number) => string can return it; the ordinal track just says it. That is the whole reason ordinal mode exists — and the reason a stop's label is required rather than derived."
      code={EXCLUSIVE_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-10">
        <Row label="numeric · one format function · top stop reads 500">
          <Slider label="Team size — numeric" min={150} max={500} step={50} defaultValue={300} valuePosition="bottom" format={(v) => `${v} Users`} />
        </Row>
        <Row label="ordinal · each stop's own label · top stop reads 500+">
          <Slider label="Team size — ordinal" stops={TIERS} defaultValue={300} valuePosition="bottom" />
        </Row>
      </div>
    </ExampleBlock>
  );
}

/* ============================================================= story: budget */

const BUDGET_CODE = `{/* Where editing earns its place: typing 2500 beats dragging for it.
    Enter or blur commits (clamped and snapped), Escape reverts. */}
<Slider
  label="Budget"
  min={0}
  max={10_000}
  step={100}
  defaultValue={[1500, 6000]}
  format={(v) =>
    new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v)
  }
  valuePosition="top-floating"
  editable
  marks="ends"
  minStepsBetweenValues={5}
/>`;

function BudgetStory() {
  const [range, setRange] = React.useState<readonly number[]>([1500, 6000]);
  return (
    <StoryPlayground
      title="A budget filter you can type into"
      description='A range plus an editable bubble. Click or Tab into either bubble and it becomes an input seeded with the raw number — commit on Enter or blur, revert on Escape, and the value is clamped to the bounds, snapped to step, and on a range additionally held minStepsBetweenValues clear of its neighbour. marks="ends" prints the bounds through the same format function the bubbles use, so there is no second formatting prop.'
      layout="stack"
      stageClassName="min-h-[180px] items-center px-8"
      preview={
        <div className="w-full max-w-md">
          <Slider
            label="Budget"
            min={0}
            max={10_000}
            step={100}
            minStepsBetweenValues={5}
            value={range}
            onValueChange={setRange}
            format={money}
            valuePosition="top-floating"
            editable
            marks="ends"
          />
        </div>
      }
      controls={
        <Card variant="subtle" className="w-full">
          <p className="text-sm text-tertiary">
            Filtering{" "}
            <span className="font-medium text-primary tabular-nums">
              {money(range[0] ?? 0)} – {money(range[1] ?? 0)}
            </span>
          </p>
          <p className="mt-1 text-xs text-quaternary">
            Two bubbles OVERLAP when the thumbs converge; minStepsBetweenValues is what keeps them apart. See the range-collision block below.
          </p>
        </Card>
      }
      footer={<CodeBlock code={BUDGET_CODE} />}
    />
  );
}

/* ============================================================ story: toolbar */

const TOOLBAR_CODE = `{/* size="sm" in a toolbar row: fullWidth={false} stops the column
    filling the flex line, and a width in className bounds it. */}
<div className="flex items-end gap-4">
  <Slider aria-label="Opacity" size="sm" defaultValue={80} fullWidth={false} className="w-36" />
  <Button variant="secondary" size="sm">
    Reset
  </Button>
</div>`;

function ToolbarStory() {
  const [opacity, setOpacity] = React.useState(80);

  return (
    <ExampleBlock
      title="The small step, inline in a toolbar"
      description="sm exists for this and not for symmetry: a 4px rail beside other controls in one row, with no label of its own and no readout — the panel already says what the number is. Note the hit band stays 24px even though the paint is 12px, so the target never drops below the WCAG minimum."
      code={TOOLBAR_CODE}
    >
      <Card variant="outlined" className="flex w-full max-w-md flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-primary text-brand-secondary">
            <Volume2Icon className="size-5" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="text-sm font-medium text-primary">Layer opacity</p>
            <p className="text-sm text-tertiary tabular-nums">{opacity}%</p>
          </div>
        </div>
        <div className="flex items-end gap-4">
          <Slider aria-label="Opacity" size="sm" value={opacity} onValueChange={setOpacity} fullWidth={false} className="w-36" />
          <Button variant="secondary" size="sm" onClick={() => setOpacity(100)}>
            Reset
          </Button>
        </div>
      </Card>
    </ExampleBlock>
  );
}

/* ========================================================= behaviour stories */

const KEYBOARD_CODE = `{/* Every key comes from the primitive. largeStep is the only knob:
    it is what Shift+Arrow and PageUp/PageDown move by. */}
<Slider label="Level" defaultValue={50} step={5} largeStep={20} valuePosition="bottom" />`;

function KeyboardStory() {
  return (
    <ExampleBlock
      title="Keyboard"
      description="Tab to the thumb, then: Arrow moves by step · Shift+Arrow and PageUp/PageDown move by largeStep · Home and End jump to min and max. All of it is Base UI's; what we add is the focus outline — which hangs off the visually-hidden input[type=range] inside the thumb, not the thumb itself, so a pointer press never leaves a ring behind."
      code={KEYBOARD_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-6">
        <Slider label="Level" defaultValue={50} step={5} largeStep={20} valuePosition="bottom" />
        <Card variant="subtle" className="w-full">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="font-mono text-xs text-tertiary">← →</dt>
            <dd className="text-tertiary">±5 (step)</dd>
            <dt className="font-mono text-xs text-tertiary">⇧ ← →</dt>
            <dd className="text-tertiary">±20 (largeStep)</dd>
            <dt className="font-mono text-xs text-tertiary">PgUp PgDn</dt>
            <dd className="text-tertiary">±20 (largeStep)</dd>
            <dt className="font-mono text-xs text-tertiary">Home End</dt>
            <dd className="text-tertiary">0 / 100</dd>
          </dl>
        </Card>
      </div>
    </ExampleBlock>
  );
}

const SNAP_CODE = `{/* A coarse step is watchable: the thumb lands on multiples of 25
    measured FROM min, never between them. */}
<Slider label="Rating" min={0} max={100} step={25} defaultValue={50} valuePosition="bottom" marks={[{ value: 0 }, { value: 25 }, { value: 50 }, { value: 75 }, { value: 100 }]} />`;

function SnapStory() {
  return (
    <ExampleBlock
      title="Step snapping"
      description="step is measured from min, not from zero — so min={10} step={25} lands on 10, 35, 60 … A press anywhere on the 24px band moves the nearest thumb to the nearest step, which is why the band is the press target rather than the painted rail."
      code={SNAP_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-8">
        <Row label="min={0} step={25}">
          <Slider
            label="Rating"
            min={0}
            max={100}
            step={25}
            defaultValue={50}
            valuePosition="bottom"
            marks={[{ value: 0 }, { value: 25 }, { value: 50 }, { value: 75 }, { value: 100 }]}
          />
        </Row>
        <Row label="min={10} step={25} — the grid starts at min">
          <Slider label="Offset scale" min={10} max={110} step={25} defaultValue={60} valuePosition="bottom" marks="ends" />
        </Row>
      </div>
    </ExampleBlock>
  );
}

/* =================================================== story: track resolution */

/** The budget the component's own tripwire uses (`src/lib/dev-warn.ts`) — ten steps per pixel of
 *  travel. Restated here rather than imported: the panel exists to say the arithmetic out loud, and
 *  reading a private constant would put a number on screen the reader cannot find in the snippet. */
const STEPS_PER_PIXEL_BUDGET = 10;

const RESOLUTION_MAX = 1_000_000;

type StepPreset = "1" | "500" | "25000";

const STEP_PRESETS: ReadonlyArray<{ value: StepPreset; label: string }> = [
  { value: "1", label: "1" },
  { value: "500", label: "500" },
  { value: "25000", label: "25,000" },
];

/** Grouped for the panel's own prose. Pinned to en-US because these are the demo's captions, not the
 *  component's readout — that one stays locale-aware, which is the point of `format` below. */
const COUNT = new Intl.NumberFormat("en-US");

/** `1_000_000`, not `1000000` — the snippet has to read like the source a person would have typed. */
const underscored = (n: number) => (n >= 1000 ? n.toLocaleString("en-US").replaceAll(",", "_") : String(n));

function buildResolutionCode(step: number, narrow: boolean) {
  return `{/* A million-wide scale. The width is load-bearing, not decoration: a step grid is only
    as reachable as the track is long${narrow ? ", and 144px of travel addresses very little of it" : ""}. */}
<div className="${narrow ? "w-36" : "w-full max-w-md"}">
  <Slider
    label="Monthly impressions"
    min={0}
    max={1_000_000}
    step={${underscored(step)}}
    defaultValue={425_000}
    valuePosition="top-floating"
    editable
    marks="ends"
    format={(v) => new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(v)}
  />
</div>`;
}

function ResolutionStory() {
  const [preset, setPreset] = React.useState<StepPreset>("1");
  const [narrow, setNarrow] = React.useState(false);
  const [value, setValue] = React.useState(425_000);
  const [travel, setTravel] = React.useState(0);
  const trackRef = React.useRef<HTMLDivElement | null>(null);

  /* Measured, not assumed — the same reason the warning in `dev-warn.ts` measures. Read in a LAYOUT
     effect so the panel never paints a 0px track for a frame, and observed after that so the numbers
     track a window resize as well as the toggle. */
  React.useLayoutEffect(() => {
    const el = trackRef.current;
    if (el === null) return;
    const measure = () => setTravel(Math.round(el.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const step = Number(preset);
  const steps = RESOLUTION_MAX / step;
  const perPixel = travel === 0 ? 0 : steps / travel;
  const warns = travel > 0 && steps > travel * STEPS_PER_PIXEL_BUDGET;

  return (
    <StoryPlayground
      title="The range is wider than the track"
      description="The answer to “can step={1} cross a million?” — yes arithmetically, no by pointer. Base UI snaps to the grid whatever its size, so nothing is broken: arrows still move by 1, Shift+Arrow by largeStep, and the editable bubble commits an exact typed number. What breaks is the claim, because a 448px track has 448 pointer positions and the grid has a million — so the readout prints values a drag can never produce again, and the thumb crosses ~2,200 of them per pixel. Watch the step presets: the value stops being a number nobody asked for. Then narrow the track with identical props — the component measures its own travel and the console warning follows the pixels, not the props."
      layout="stack"
      stageClassName="min-h-[180px] items-center px-8"
      preview={
        <div ref={trackRef} className={narrow ? "w-36" : "w-full max-w-md"}>
          <Slider
            label="Monthly impressions"
            min={0}
            max={RESOLUTION_MAX}
            step={step}
            value={value}
            onValueChange={setValue}
            valuePosition="top-floating"
            editable
            marks="ends"
            format={(v) => new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(v)}
          />
        </div>
      }
      controls={
        <>
          <SegmentedControl
            label="Step"
            hint="Same min/max every time — only the grid changes"
            value={preset}
            options={STEP_PRESETS}
            onChange={(next) => {
              const size = Number(next);
              setPreset(next);
              // Snap the live value onto the new grid, so switching presets never leaves a
              // controlled value between two stops the slider would refuse to return to.
              setValue((current) => Math.round(current / size) * size);
            }}
          />
          <ControlToggle label="Narrow the track" hint="w-36 — identical props, a third of the travel" checked={narrow} onChange={setNarrow} />
          <Card variant="subtle" className="w-full">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-tertiary">steps</dt>
              <dd className="font-medium text-primary tabular-nums">{COUNT.format(steps)}</dd>
              <dt className="text-tertiary">travel</dt>
              <dd className="font-medium text-primary tabular-nums">{travel}px</dd>
              <dt className="text-tertiary">steps / pixel</dt>
              <dd className="font-medium text-primary tabular-nums">{COUNT.format(Math.round(perPixel))}</dd>
              <dt className="text-tertiary">value</dt>
              <dd className="font-medium text-primary tabular-nums">{COUNT.format(value)}</dd>
            </dl>
            <p className="mt-3 flex items-center gap-2 text-xs text-quaternary">
              {warns ? <Badge color="error">console warns</Badge> : <Badge color="success">addressable</Badge>}
              <span>
                {warns
                  ? `over ${STEPS_PER_PIXEL_BUDGET} steps per pixel — the console names a coarser step`
                  : `at most ${STEPS_PER_PIXEL_BUDGET} steps per pixel, so the pointer can reach the grid`}
              </span>
            </p>
            <p className="mt-2 text-xs text-quaternary">
              Keyboard is exact and unaffected — but at step={"{1}"} it is 1,000,000 arrow presses across, and 100,000 at the default largeStep of 10. Home and
              End still jump the ends.
            </p>
          </Card>
        </>
      }
      footer={<CodeBlock code={buildResolutionCode(step, narrow)} />}
    />
  );
}

const COLLISION_CODE = `{/* minStepsBetweenValues={0} — the thumbs may touch, and two
    floating bubbles then OVERLAP. That is a v1 limitation, not a look. */}
<Slider label="Touching" defaultValue={[48, 52]} valuePosition="top-floating" />

{/* minStepsBetweenValues={15} — the gap is enforced, so the bubbles stay legible */}
<Slider label="Held apart" defaultValue={[30, 70]} minStepsBetweenValues={15} valuePosition="top-floating" />`;

function CollisionStory() {
  return (
    <ExampleBlock
      title="Range collision, and the bubble overlap we did not fix"
      description="Base UI's collision behaviour is push: drag one thumb into the other and it shoves it along. minStepsBetweenValues declares a gap the pair must keep. Called out honestly: when two thumbs converge, their floating bubbles overlap — v1 does not merge them into a single “48 – 52” chip, because merging is a real feature with its own geometry rather than a detail to sneak in. Set the gap if the readout has to stay legible."
      code={COLLISION_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-8">
        <Row label="minStepsBetweenValues={0} (default) — bubbles overlap">
          <Slider label="Touching" defaultValue={[48, 52]} valuePosition="top-floating" />
        </Row>
        <Row label="minStepsBetweenValues={15}">
          <Slider label="Held apart" defaultValue={[30, 70]} minStepsBetweenValues={15} valuePosition="top-floating" />
        </Row>
      </div>
    </ExampleBlock>
  );
}

const DISABLED_CODE = `{/* One recipe, from Switch — the other track-shaped control here */}
<Slider label="Locked" defaultValue={40} disabled hint="Included in your plan." />

{/* A refused ORDINAL stop is different: an arrow steps OVER it, a drag holds until it clears */}
<Slider
  label="Tier"
  stops={[
    { value: "free", label: "Free" },
    { value: "team", label: "Team", disabled: true },
    { value: "scale", label: "Scale" },
  ]}
  defaultValue="free"
/>`;

function DisabledStory() {
  return (
    <ExampleBlock
      title="Disabled, and a refused stop"
      description="A disabled slider fades the whole band and blocks every interaction — the same opacity-50 / cursor-not-allowed recipe Switch already uses, rather than a fourth disabled treatment. A disabled ORDINAL stop is a different thing: the track stays live and the thumb simply never rests there. Base UI cannot skip a stop, so the move is corrected here — and the correction reads the reason, because an arrow key carries only a direction (so it steps OVER) while a pointer names the position (so the value HOLDS until the pointer reaches an enabled stop). Dragging across it used to flip between the two neighbours once per pointermove: the direction was read from the value the correction had itself just written."
      code={DISABLED_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-8">
        <Row label="disabled">
          <Slider label="Locked" defaultValue={40} disabled hint="Included in your plan." />
        </Row>
        <Row label="a disabled stop — drag across it, and arrow across it">
          <Slider
            label="Tier"
            stops={[
              { value: "free", label: "Free" },
              { value: "team", label: "Team", disabled: true },
              { value: "scale", label: "Scale" },
            ]}
            defaultValue="free"
          />
        </Row>
      </div>
    </ExampleBlock>
  );
}

const INVALID_CODE = `{/* A non-empty error IMPLIES invalid, and the hint hides while it shows */}
<Slider label="Budget" defaultValue={95} hint="Anything up to your plan ceiling." error="That is above your plan ceiling." />

{/* invalid on its own — the styling with no message */}
<Slider label="Budget" defaultValue={95} invalid hint="Anything up to your plan ceiling." />`;

function InvalidStory() {
  return (
    <ExampleBlock
      title="Invalid, and where validity comes from"
      description="Validity is EXTERNALLY driven here. A slider cannot produce an out-of-range value on its own — the bounds are the track — so nothing inside sets invalid; the form layer does. What the component owns is the §6 contract: a non-empty error implies invalid, and the hint hides while the error shows."
      code={INVALID_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-8">
        <Row label="error — the hint is replaced">
          <Slider label="Budget" defaultValue={95} hint="Anything up to your plan ceiling." error="That is above your plan ceiling." />
        </Row>
        <Row label="invalid — no message, so the hint stays">
          <Slider label="Budget" defaultValue={95} invalid hint="Anything up to your plan ceiling." />
        </Row>
      </div>
    </ExampleBlock>
  );
}

const VERTICAL_CODE = `{/* Height comes from className; fullWidth={false} stops the column
    filling a flex row. The mark band moves to the right of the track. */}
<div className="flex items-stretch gap-10">
  <Slider aria-label="Low" orientation="vertical" defaultValue={25} className="h-56" fullWidth={false} />
  <Slider aria-label="Mid" orientation="vertical" defaultValue={60} className="h-56" fullWidth={false} marks="ends" />
  <Slider aria-label="Pair" orientation="vertical" defaultValue={[30, 80]} className="h-56" fullWidth={false} valuePosition="top-floating" />
</div>`;

function VerticalStory() {
  return (
    <ExampleBlock
      title="Vertical"
      description="orientation mirrors the whole geometry table — the band becomes 24px WIDE, the rail takes its thickness on the cross axis, and the mark band and the readout both move to the right of the track. A vertical slider has no intrinsic height, so it takes one from className."
      code={VERTICAL_CODE}
    >
      <div className="flex items-stretch gap-10 py-4 pl-2">
        <Slider aria-label="Low" orientation="vertical" defaultValue={25} className="h-56" fullWidth={false} />
        <Slider aria-label="Mid" orientation="vertical" defaultValue={60} className="h-56" fullWidth={false} marks="ends" />
        <Slider aria-label="Pair" orientation="vertical" defaultValue={[30, 80]} className="h-56" fullWidth={false} valuePosition="top-floating" />
      </div>
    </ExampleBlock>
  );
}

const COMMIT_CODE = `{/* onValueChange fires per drag frame; onValueCommitted fires ONCE on
    release. Anything expensive belongs on the second one. */}
<Slider
  label="Quality"
  defaultValue={70}
  valuePosition="bottom"
  onValueChange={(v) => setPreview(v)}
  onValueCommitted={(v, { reason }) => save(v, reason)}
/>`;

function CommitStory() {
  const [changes, setChanges] = React.useState(0);
  const [commits, setCommits] = React.useState<{ value: number; reason: string } | null>(null);

  return (
    <ExampleBlock
      title="change vs commit"
      description="Drag the thumb and watch the two counters diverge: onValueChange fires on every frame of the drag, onValueCommitted once when you let go. Both carry a reason — drag, keyboard, track-press, input-change — so a caller can tell a pointer drag from an arrow key without guessing."
      code={COMMIT_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-4">
        <Slider
          label="Quality"
          defaultValue={70}
          valuePosition="bottom"
          onValueChange={() => setChanges((n) => n + 1)}
          onValueCommitted={(value, details) => setCommits({ value, reason: details.reason })}
        />
        <Card variant="subtle" className="w-full">
          <p className="text-sm text-tertiary tabular-nums">
            onValueChange: <span className="font-medium text-primary">{changes}</span> · onValueCommitted:{" "}
            <span className="font-medium text-primary">{commits ? `${commits.value} (${commits.reason})` : "—"}</span>
          </p>
        </Card>
      </div>
    </ExampleBlock>
  );
}

/* ================================================================= reference */

const SIZES_CODE = `<Slider aria-label="Small" size="sm" defaultValue={60} />

<Slider aria-label="Medium" size="md" defaultValue={60} />

<Slider aria-label="Large" size="lg" defaultValue={60} />`;

const POSITIONS_CODE = `<Slider aria-label="No readout" defaultValue={62} />

<Slider aria-label="Bottom" defaultValue={62} valuePosition="bottom" />

<Slider aria-label="Floating" defaultValue={62} valuePosition="top-floating" />`;

const MARKS_CODE = `{/* "ends" — the min/max shorthand, formatted */}
<Slider
  aria-label="Ends"
  min={0}
  max={10_000}
  step={50}
  marks="ends"
  defaultValue={4000}
  format={(v) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v)}
/>

{/* a labelled pair plus a bare notch */}
<Slider aria-label="Mixed" marks={[{ value: 0, label: "Off" }, { value: 50 }, { value: 100, label: "Max" }]} defaultValue={50} />

{/* every mark labelled */}
<Slider aria-label="Named" marks={[{ value: 0, label: "None" }, { value: 33, label: "Low" }, { value: 66, label: "High" }, { value: 100, label: "All" }]} defaultValue={33} />`;

/** The four stops the `band` block renders. The SHOWN snippet inlines them verbatim (AGENTS §9
 *  rule (a) — a reader can only paste what they can see), so preview and code cannot drift. */
const BAND_TIERS = [
  { value: 150, label: "150 Users" },
  { value: 300, label: "300 Users" },
  { value: 500, label: "500 Users" },
  { value: "unlimited", label: "500+" },
] as const;

const BAND_CODE = `{/* "labels" — the default. A position with a label shows it; one
    without shows a bare notch. */}
<Slider
  aria-label="Labels"
  stops={[
    { value: 150, label: "150 Users" },
    { value: 300, label: "300 Users" },
    { value: 500, label: "500 Users" },
    { value: "unlimited", label: "500+" },
  ]}
  defaultValue={300}
/>

{/* "ticks" — the labels are suppressed. The only way ORDINAL mode can draw a
    bare ruler: a stop's label is required, so it cannot omit its way to one. */}
<Slider
  aria-label="Ticks"
  stops={[
    { value: 150, label: "150 Users" },
    { value: 300, label: "300 Users" },
    { value: 500, label: "500 Users" },
    { value: "unlimited", label: "500+" },
  ]}
  defaultValue={300}
  band="ticks"
/>

{/* "both" — a notch AND its label. The END notch centres on its own label,
    because the first and last label stay flush so the band cannot overflow. */}
<Slider
  aria-label="Both"
  stops={[
    { value: 150, label: "150 Users" },
    { value: 300, label: "300 Users" },
    { value: 500, label: "500 Users" },
    { value: "unlimited", label: "500+" },
  ]}
  defaultValue={300}
  band="both"
/>

{/* It reads whichever channel the mode has — here numeric marks, and the
    anchors of an uneven scale behave the same way. */}
<Slider aria-label="Numeric" marks={[{ value: 0, label: "Off" }, { value: 50, label: "Half" }, { value: 100, label: "Max" }]} defaultValue={50} band="both" />

{/* Vertical mirrors it — the notch sits beside its label, not above it. */}
<Slider aria-label="Vertical" orientation="vertical" marks="ends" defaultValue={62} band="both" className="h-48" />`;

const ANCHORS_CODE = `{/* An UNEVEN scale. The list answers min, max AND marks, so none of the three
    exists here: the first anchor IS the minimum, the last IS the maximum, and
    every boundary is drawn. An anchor with no label is a bare notch. */}
<Slider aria-label="Seats" step={1} anchors={[{ value: 0 }, { value: 150, label: "150 Users" }, { value: 1000, label: "500+" }]} defaultValue={186} />

{/* No labels at all — six notches, still five equal bands */}
<Slider aria-label="Bare" step={1} anchors={[{ value: 0 }, { value: 150 }, { value: 300 }, { value: 400 }, { value: 500 }, { value: 1000 }]} defaultValue={186} />

{/* A band's own grid is declared on the anchor that OPENS it — 500, never 1000.
    A step as wide as its band leaves only the two boundaries, which is a cap. */}
<Slider
  aria-label="Capped"
  step={1}
  anchors={[{ value: 0, step: 50 }, { value: 500, label: "500 Users", step: 500 }, { value: 1000, label: "500+" }]}
  defaultValue={250}
  valuePosition="bottom"
/>`;

const FORMAT_CODE = `{/* no format at all — the default is still locale-grouped */}
<Slider aria-label="Plain" min={0} max={20_000} step={100} defaultValue={12_500} valuePosition="bottom" />

{/* format — ONE prop, a function of value → string */}
<Slider aria-label="Seats" min={1} max={20} defaultValue={7} valuePosition="bottom" format={(v) => \`\${v} seat\${v === 1 ? "" : "s"}\`} />

{/* anything Intl can do is one call inside that function */}
<Slider
  aria-label="Percent"
  max={1}
  step={0.01}
  defaultValue={0.62}
  valuePosition="bottom"
  format={(v) => new Intl.NumberFormat(undefined, { style: "percent" }).format(v)}
/>`;

const CHROME_CODE = `<Slider label="Label only" defaultValue={40} />

<Slider label="With a hint" hint="Anything between 0 and 100." defaultValue={40} />

<Slider label="Required" required defaultValue={40} />

<Slider label="With a tooltip" tooltip="What this controls" tooltipDescription="The extra line under the title." defaultValue={40} />

<Slider label="Hidden indicator" required hideRequiredIndicator hint="Still required, no asterisk." defaultValue={40} />`;

const RANGE_CODE = `{/* one thumb */}
<Slider aria-label="Single" defaultValue={40} />

{/* two — an array value is the whole difference */}
<Slider aria-label="Pair" defaultValue={[25, 75]} />

{/* three; the code path is identical */}
<Slider aria-label="Trio" defaultValue={[20, 50, 85]} />`;

const SLIDER_LABELS_NOTE =
  "A range's two thumbs are named “Minimum” and “Maximum”, and the editable bubble's input is named “Edit value”. All three are accessible names a screen reader reads out and nothing on the page shows — a single-thumb slider needs none of them, because it takes its name from the field label.";

const SLIDER_LABELS_CODE = `import { JenosizeUIProvider, Slider } from "jenosize-ui";

{/* App-wide — where an i18n runtime plugs in. Every key is optional. */}
<JenosizeUIProvider labels={{ slider: { minimum: "ต่ำสุด", maximum: "สูงสุด", editValue: "แก้ไขค่า" } }}>
  {children}
</JenosizeUIProvider>

{/* One instance, which outranks the provider because it is the more specific statement. */}
<Slider label="งบประมาณ" defaultValue={[20, 80]} labels={{ minimum: "ขั้นต่ำ", maximum: "ขั้นสูง" }} />

{/* \`label\`, \`hint\`, \`error\` and \`aria-label\` are CONTENT, not labels: they stay props and
    win over both tiers. The table only supplies what the component says on its own. */}`;

/* ====================================================================== page */

export function SliderPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Slider"
        description="A value on a track. Two modes on one chrome: a numeric scale with optional ticks and an optionally editable readout, and an ordinal one whose stops are a closed set — which is how a tier slider's last stop can be “500+”. Behaviour and a11y are Base UI's; every pixel is ours."
        importLine='import { Slider } from "jenosize-ui"'
      />

      <SliderPlayground />

      <Category divider="top" title="Stories" description="What the two modes are for, and how the track behaves under real conditions." />
      <PricingTierStory />
      <UnevenBandsStory />
      <ExclusiveStory />
      <BudgetStory />
      <ToolbarStory />
      <CommitStory />
      <KeyboardStory />
      <SnapStory />
      <ResolutionStory />
      <CollisionStory />
      <DisabledStory />
      <InvalidStory />
      <VerticalStory />

      <Category divider="top" title="Reference" description="Every axis and every value, in light and dark." />

      <ExampleBlock
        title="Size"
        description="Rail thickness and thumb diameter, on the reference's own 3:1 ratio at every step — lg IS the reference. The HIT BAND stays 24px at all three, which is what keeps sm's 12px paint from becoming a 12px target."
        code={SIZES_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <Row label='size="sm" — 4px rail / 12px thumb'>
            <Slider aria-label="Small" size="sm" defaultValue={60} />
          </Row>
          <Row label='size="md" — 6px / 18px (default)'>
            <Slider aria-label="Medium" size="md" defaultValue={60} />
          </Row>
          <Row label='size="lg" — 8px / 24px'>
            <Slider aria-label="Large" size="lg" defaultValue={60} />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Value position"
        description="Where the value reads. none is a real member, for a host whose own copy already states the number. The floating bubble takes the shared overlay recipe — the same one Progress's bubble uses, so the library has one bubble."
        code={POSITIONS_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-8">
          <Row label='valuePosition="none" (default)'>
            <Slider aria-label="No readout" defaultValue={62} />
          </Row>
          <Row label='valuePosition="bottom"'>
            <Slider aria-label="Bottom" defaultValue={62} valuePosition="bottom" />
          </Row>
          <Row label='valuePosition="top-floating"'>
            <Slider aria-label="Floating" defaultValue={62} valuePosition="top-floating" />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="One thumb, two, three"
        description="A range is not a variant — an array value is the whole difference, and the fill, the collision handling and the readouts all run the same code path."
        code={RANGE_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <Row label="defaultValue={40}">
            <Slider aria-label="Single" defaultValue={40} />
          </Row>
          <Row label="defaultValue={[25, 75]}">
            <Slider aria-label="Pair" defaultValue={[25, 75]} />
          </Row>
          <Row label="defaultValue={[20, 50, 85]}">
            <Slider aria-label="Trio" defaultValue={[20, 50, 85]} />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Marks"
        description="One prop feeds the label band, so there is no endLabels: “ends” is a member of the marks vocabulary and expands to the min/max pair, formatted through the same formatter the readout uses. A mark with no label of its own renders a bare notch."
        code={MARKS_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-8">
          <Row label='marks="ends" — with a currency format'>
            <Slider aria-label="Ends" min={0} max={10_000} step={50} marks="ends" format={money} defaultValue={4000} />
          </Row>
          <Row label="a labelled pair plus a bare notch at 50">
            <Slider aria-label="Mixed" marks={[{ value: 0, label: "Off" }, { value: 50 }, { value: 100, label: "Max" }]} defaultValue={50} />
          </Row>
          <Row label="every mark labelled — the ends align inward so they cannot overflow">
            <Slider
              aria-label="Named"
              marks={[
                { value: 0, label: "None" },
                { value: 33, label: "Low" },
                { value: 66, label: "High" },
                { value: 100, label: "All" },
              ]}
              defaultValue={33}
            />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="The band"
        description="The band's positions come from whichever channel the mode has — the stops, the anchors, or numeric marks — and band says what each one SHOWS. It is a union, not a pair of booleans: “notches only” gets the name ticks, and the default is a real member. ticks is the only bare ruler ordinal mode can draw, since a stop's label is required. At both, an END notch centres on its own label rather than on the exact 0% / 100%, because the first and last label keep the flush alignment that stops the band overflowing the track — every interior notch is on its true percentage."
        code={BAND_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-8">
          <Row label='band="labels" — the default'>
            <Slider aria-label="Labels" stops={BAND_TIERS} defaultValue={300} />
          </Row>
          <Row label='band="ticks" — the labels drop; the readout still says them'>
            <Slider aria-label="Ticks" stops={BAND_TIERS} defaultValue={300} band="ticks" />
          </Row>
          <Row label='band="both" — a notch above each label, the ends centred on theirs'>
            <Slider aria-label="Both" stops={BAND_TIERS} defaultValue={300} band="both" />
          </Row>
          <Row label='band="both" on numeric marks — the same prop, a different channel'>
            <Slider
              aria-label="Numeric"
              marks={[
                { value: 0, label: "Off" },
                { value: 50, label: "Half" },
                { value: 100, label: "Max" },
              ]}
              defaultValue={50}
              band="both"
            />
          </Row>
          <Row label='band="both" vertical — the notch sits beside its label'>
            <Slider aria-label="Vertical" orientation="vertical" marks="ends" defaultValue={62} band="both" className="h-48" />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="An uneven scale"
        description="Six anchors, five bands of 20% each — equal on the track, unequal in value. The list answers min, max and marks together, so this mode adds exactly one prop rather than four: the first anchor is the scale's minimum, the last is its maximum, and every boundary is drawn (unlabelled ones as the same bare notch an unlabelled mark renders). A band's own step rides the anchor that opens it, and a step as wide as its band leaves nothing between the two boundaries — which is how a cap is written without inventing a number for it."
        code={ANCHORS_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-8">
          <Row label="two labels, three anchors — the left end is labellable like any other">
            <Slider
              aria-label="Seats"
              step={1}
              anchors={[{ value: 0 }, { value: 150, label: "150 Users" }, { value: 1000, label: "500+" }]}
              defaultValue={186}
            />
          </Row>
          <Row label="no labels at all — six bare notches, still five equal bands">
            <Slider
              aria-label="Bare"
              step={1}
              anchors={[{ value: 0 }, { value: 150 }, { value: 300 }, { value: 400 }, { value: 500 }, { value: 1000 }]}
              defaultValue={186}
            />
          </Row>
          <Row label="a per-band step — 50 below, then a snapped cap above 500">
            <Slider
              aria-label="Capped"
              step={1}
              anchors={[
                { value: 0, step: 50 },
                { value: 500, label: "500 Users", step: 500 },
                { value: 1000, label: "500+" },
              ]}
              defaultValue={250}
              valuePosition="bottom"
            />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Formatting the readout"
        description="ONE prop, a function of value → string. It feeds the readout, the marks=“ends” labels and aria-valuetext from the same call, so what you see and what a screen reader says cannot drift. Leave it off and the default is still locale-grouped — bare Intl.NumberFormat, so 12500 reads 12,500 in en and 12.500 in de."
        code={FORMAT_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-8">
          <Row label="no format — the default is locale-grouped">
            <Slider aria-label="Plain" min={0} max={20_000} step={100} defaultValue={12_500} valuePosition="bottom" />
          </Row>
          <Row label="format — a unit that pluralises">
            <Slider aria-label="Seats" min={1} max={20} defaultValue={7} valuePosition="bottom" format={(v) => `${v} seat${v === 1 ? "" : "s"}`} />
          </Row>
          <Row label="format — Intl, one call inside the function">
            <Slider
              aria-label="Percent"
              defaultValue={0.62}
              max={1}
              step={0.01}
              valuePosition="bottom"
              format={(v) => new Intl.NumberFormat(undefined, { style: "percent" }).format(v)}
            />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="The field chrome"
        description="Every Field control ships the WHOLE frame contract — label, tooltip, tooltipDescription, hint, required, hideRequiredIndicator, invalid, error, disabled, fullWidth — because callers move between fields in one form and must not discover that a prop exists on <Input> but not here."
        code={CHROME_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <Slider label="Label only" defaultValue={40} />
          <Slider label="With a hint" hint="Anything between 0 and 100." defaultValue={40} />
          <Slider label="Required" required defaultValue={40} />
          <Slider label="With a tooltip" tooltip="What this controls" tooltipDescription="The extra line under the title." defaultValue={40} />
          <Slider label="Hidden indicator" required hideRequiredIndicator hint="Still required, no asterisk." defaultValue={40} />
        </div>
      </ExampleBlock>

      <LabelsBlock note={SLIDER_LABELS_NOTE} code={SLIDER_LABELS_CODE} />
    </div>
  );
}
