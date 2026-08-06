import * as React from "react";

import { Badge, Button, Card, cn, NumberInput, Progress, type ProgressValuePosition, type ProgressSize } from "../../src";
import { CheckIcon, File02Icon, Upload01Icon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

const POSITION_OPTIONS: ReadonlyArray<{ label: string; value: ProgressValuePosition }> = [
  { label: "none", value: "none" },
  { label: "right", value: "right" },
  { label: "bottom", value: "bottom" },
  { label: "top-floating", value: "top-floating" },
  { label: "bottom-floating", value: "bottom-floating" },
];

const SIZE_OPTIONS: ReadonlyArray<{ label: string; value: ProgressSize }> = [
  { label: "sm", value: "sm" },
  { label: "md", value: "md" },
];

/**
 * A labelled cell inside a reference block.
 *
 * `roomFor="bubble"` reserves the ~41px a floating readout needs. The bubble is positioned off the
 * TRACK (`-top-2` then `-translate-y-full`), not off the row, so the space has to come from the
 * caption↔bar GAP — outer padding on the row moves both together and changes nothing. `pb-8` covers
 * the mirror case, where a `bottom-floating` bubble reaches down into the next row's caption.
 */
function Row({ label, children, roomFor }: { label: string; children: React.ReactNode; roomFor?: "bubble" }) {
  return (
    <div className={cn("flex w-full flex-col", roomFor === "bubble" ? "gap-12 pb-8" : "gap-2")}>
      <p className="font-mono text-xs text-tertiary">{label}</p>
      {children}
    </div>
  );
}

/* ───────────────────────────────────────────────────── kitchen-sink playground */

interface ProgressCfg {
  value: number;
  min: number;
  max: number;
  overage: boolean;
  position: ProgressValuePosition;
  size: ProgressSize;
  customFormat: boolean;
}

const COUNT_FORMAT = "(v, p) => `${v} of 12 files · ${Math.round(p)}%`";

function buildProgressCode(c: ProgressCfg): string {
  const opts: string[] = [`  value={${c.value}}`];
  if (c.min !== 0) opts.push(`  min={${c.min}}`);
  if (c.max !== 100) opts.push(`  max={${c.max}}`);
  if (c.overage) opts.push(`  overage`);
  if (c.position !== "none") opts.push(`  valuePosition="${c.position}"`);
  if (c.size !== "md") opts.push(`  size="${c.size}"`);
  if (c.customFormat) opts.push(`  formatValue={${COUNT_FORMAT}}`);
  opts.push(`  aria-label="Upload progress"`);
  return `<Progress\n${opts.join("\n")}\n/>`;
}

const countFormat = (v: number, p: number) => `${v} of 12 files · ${Math.round(p)}%`;

function ProgressPlayground() {
  const [cfg, setCfg] = React.useState<ProgressCfg>({
    value: 62,
    min: 0,
    max: 100,
    overage: false,
    position: "right",
    size: "md",
    customFormat: false,
  });

  const set = <K extends keyof ProgressCfg>(key: K, value: ProgressCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  return (
    <StoryPlayground
      title="Every prop, live"
      description="Drag the value past its bounds to see the difference between what the bar PAINTS and what it reports: the fill clamps to the track, aria-valuenow still says what you passed, and a dev warning names the mistake in the console. A clamp on its own would hide it. Then flip overage and drag past max again — the same numbers stop being a mistake, the scale stretches to the value, and a notch marks where max fell."
      stageClassName="min-h-[140px] items-center px-8"
      preview={
        <div className="w-full max-w-md">
          <Progress
            value={cfg.value}
            min={cfg.min}
            max={cfg.max}
            overage={cfg.overage}
            valuePosition={cfg.position}
            size={cfg.size}
            formatValue={cfg.customFormat ? countFormat : undefined}
            aria-label="Upload progress"
          />
        </div>
      }
      controls={
        <ControlPanel>
          <NumberInput label="value" value={cfg.value} onValueChange={(v) => set("value", v ?? 0)} step={1} />
          <NumberInput label="min" value={cfg.min} onValueChange={(v) => set("min", v ?? 0)} step={1} />
          <NumberInput label="max" value={cfg.max} onValueChange={(v) => set("max", v ?? 0)} step={1} />
          <ControlToggle label="overage" hint="Renders a value above max instead of reporting it" checked={cfg.overage} onChange={(v) => set("overage", v)} />
          <ControlSelect label="valuePosition" value={cfg.position} options={POSITION_OPTIONS} onChange={(v) => set("position", v)} />
          <SegmentedControl aria-label="size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          <ControlToggle label="Custom format" checked={cfg.customFormat} onChange={(v) => set("customFormat", v)} />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildProgressCode(cfg)} />}
    />
  );
}

/* ──────────────────────────────────────────────────────────────────── stories */

const UPLOAD_CODE = `{/* the heading already says what is loading, so the bar borrows it
    rather than repeating itself in an aria-label */}
<h3 id="upload-heading" className="text-sm font-semibold text-primary">
  Uploading website-FINAL06.fig
</h3>
<p className="text-sm text-tertiary">Please wait while we upload your file.</p>

<Progress value={percent} valuePosition="right" aria-labelledby="upload-heading" />

<Button variant="secondary" size="sm" onClick={cancel}>
  Cancel
</Button>`;

function UploadStory() {
  const [percent, setPercent] = React.useState(0);
  const [running, setRunning] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = React.useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setRunning(false);
  }, []);

  React.useEffect(() => stop, [stop]);

  const start = () => {
    stop();
    setPercent(0);
    setRunning(true);
    timer.current = setInterval(() => {
      setPercent((p) => {
        if (p >= 100) {
          stop();
          return 100;
        }
        return p + 4;
      });
    }, 120);
  };

  const done = percent >= 100;

  return (
    <ExampleBlock
      hero
      title="A file upload, start to finish"
      description="The job progress bars are actually for: a known length, a percentage that means something, and a cancel next to it. Note the bar takes its name from the heading via aria-labelledby — the copy is already on screen, so saying it twice would only make the announcement longer."
      code={UPLOAD_CODE}
    >
      <Card variant="outlined" className="flex w-full max-w-md flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-primary text-brand-secondary">
            {done ? <CheckIcon className="size-5" /> : <File02Icon className="size-5" />}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h3 id="upload-heading" className="text-sm font-semibold text-primary">
              Uploading website-FINAL06.fig
            </h3>
            <p className="text-sm text-tertiary">{done ? "Upload complete." : "Please wait while we upload your file."}</p>
          </div>
        </div>

        <Progress value={percent} valuePosition="right" aria-labelledby="upload-heading" />

        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={running ? stop : start}>
            {running ? "Cancel" : done ? "Upload again" : "Start upload"}
          </Button>
          {done ? <Badge color="success">Done</Badge> : null}
        </div>
      </Card>
    </ExampleBlock>
  );
}

const COUNT_CODE = `{/* a count reads better than a percentage when the unit is meaningful —
    and the same string becomes aria-valuetext, so it is announced too */}
<Progress
  value={7}
  max={12}
  valuePosition="right"
  formatValue={(v, p) => \`\${v} of 12 · \${Math.round(p)}%\`}
  aria-label="Files processed"
/>`;

function CountStory() {
  const [done, setDone] = React.useState(7);

  return (
    <StoryPlayground
      title="When a count beats a percentage"
      description="“58%” tells you less than “7 of 12”. formatValue receives both the raw value and the derived percent, so the readout can say either — and because a custom string carries information aria-valuenow cannot, supplying it also sets aria-valuetext."
      layout="stack"
      stageClassName="min-h-[120px] items-center px-8"
      preview={
        <div className="w-full max-w-md">
          <Progress value={done} max={12} valuePosition="right" formatValue={(v, p) => `${v} of 12 · ${Math.round(p)}%`} aria-label="Files processed" />
        </div>
      }
      controls={<NumberInput label="Files done" value={done} onValueChange={(v) => setDone(v ?? 0)} min={0} max={12} step={1} />}
      footer={<CodeBlock code={COUNT_CODE} />}
    />
  );
}

const NESTED_CODE = `{/* size="sm" inside another component's card — the 6px track keeps the
    row dense; "md" is for a bar that stands on its own */}
<Progress value={45} size="sm" aria-label="Storage used" />`;

function NestedStory() {
  return (
    <ExampleBlock
      title="Nested in a dense row"
      description="size is height only, and it exists for exactly this: a bar that lives inside someone else's card should not set that card's rhythm. sm is 6px, md is 8px, and the corner stays a pill at both."
      code={NESTED_CODE}
    >
      <Card variant="outlined" className="flex w-full max-w-md flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium text-primary">Storage</p>
          <p className="text-sm text-tertiary tabular-nums">4.5 GB of 10 GB</p>
        </div>
        <Progress value={45} size="sm" aria-label="Storage used" />
        <p className="text-xs text-tertiary">Upgrade for another 40 GB.</p>
      </Card>
    </ExampleBlock>
  );
}

interface QuotaCfg {
  used: number;
  overage: boolean;
}

function buildQuotaCode(c: QuotaCfg): string {
  const note = c.overage
    ? c.used > 10
      ? `{/* over the plan: the scale stretches to 12.8, so the fill paints FULL and the
    notch marks where the 10 GB plan fell — and the readout says the real 128% */}`
      : `{/* still inside the plan — overage costs nothing here: no notch, and the
    readout is the same percentage it would be without the prop */}`
    : `{/* without overage the same numbers collapse: the fill clamps to a full bar
    reading 100%, and the console warns that the value is out of range */}`;

  const overageProp = c.overage ? "\n  overage" : "";

  return `${note}
<Progress
  value={${c.used}}
  max={10}${overageProp}
  valuePosition="right"
  formatValue={(v, p) => \`\${v} GB of 10 GB · \${Math.round(p)}%\`}
  aria-label="Storage used"
/>`;
}

function QuotaStory() {
  const [cfg, setCfg] = React.useState<QuotaCfg>({ used: 12.8, overage: true });

  const set = <K extends keyof QuotaCfg>(key: K, value: QuotaCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  return (
    <StoryPlayground
      title="A quota that went over"
      description="An upload cannot be 120% uploaded — but a storage quota, a budget, or a rate limit can, and there the overage IS the information. Turn overage off to watch the same numbers collapse into a full bar reading 100%, which describes something the reader is not looking at. The fill stays brand on both sides of the notch: its position is the signal, not its colour. And once the value is past max the fill stops moving, so every further gigabyte slides the notch alone."
      stageClassName="min-h-[140px] items-center px-8"
      preview={
        <div className="w-full max-w-md">
          <Progress
            value={cfg.used}
            max={10}
            overage={cfg.overage}
            valuePosition="right"
            formatValue={(v, p) => `${v} GB of 10 GB · ${Math.round(p)}%`}
            aria-label="Storage used"
          />
        </div>
      }
      controls={
        <ControlPanel>
          <NumberInput label="GB used" value={cfg.used} onValueChange={(v) => set("used", v ?? 0)} min={0} max={30} smallStep={0.1} />
          <ControlToggle label="overage" hint="Off, an over-plan value is a reported mistake" checked={cfg.overage} onChange={(v) => set("overage", v)} />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildQuotaCode(cfg)} />}
    />
  );
}

/**
 * How much room each placement asks for, measured off the live page.
 *
 * The two floating members are the interesting ones: their wrapper box is the TRACK (8px at `md`),
 * because the bubble is `absolute` — 34px of bubble plus the 8px gap, 42px in total, hangs entirely
 * outside the box, in the direction the member names. Nothing in the stack knows it is there.
 */
const FLOAT_RESERVE = { "top-floating": "pt-12", "bottom-floating": "pb-12" } as const;

type FloatingPosition = keyof typeof FLOAT_RESERVE;

const isFloating = (position: ProgressValuePosition): position is FloatingPosition => position === "top-floating" || position === "bottom-floating";

/** The reserve class for a floating member, `""` for the in-flow ones — narrows at the lookup. */
const floatReserve = (position: ProgressValuePosition) => (isFloating(position) ? FLOAT_RESERVE[position] : "");

interface NeighbourCfg {
  position: ProgressValuePosition;
  value: number;
  reserve: boolean;
}

function buildNeighbourCode(c: NeighbourCfg): string {
  const floating = isFloating(c.position);
  const positionProp = c.position === "none" ? "" : ` valuePosition="${c.position}"`;
  const bar = `<Progress value={${c.value}}${positionProp} aria-labelledby="reindex-heading" />`;

  const note = floating
    ? c.reserve
      ? `{/* ${c.position} hangs 42px ${c.position === "top-floating" ? "ABOVE" : "BELOW"} a box only as tall as the
    8px track, so the room is reserved HERE, on the bar's own container —
    padding that wrapped the heading too would move both and change nothing */}`
      : `{/* nothing reserves the bubble's 42px, so it lands on the ${c.position === "top-floating" ? "heading" : "caption"} */}`
    : `{/* in flow: the box IS the content (${c.position === "none" ? "8px, the bare track" : c.position === "right" ? "20px" : "36px"}), so the
    stack spaces itself and there is nothing to reserve */}`;

  // Narrowed at the call, not through `floating` — an aliased condition does not carry the guard
  // into the index expression once it has been `&&`-ed with something else.
  const reserve = isFloating(c.position) && c.reserve ? ` ${FLOAT_RESERVE[c.position]}` : "";

  return `<h3 id="reindex-heading" className="text-sm font-semibold text-primary">
  Rebuilding search index
</h3>

${note}
{/* the dashed outline is this doc's own — it draws the bar's real layout box,
    and an outline (not a border) is what keeps that box honest */}
<div className="outline-1 outline-dashed outline-primary${reserve}">
  ${bar}
</div>

<p className="text-sm text-tertiary">Started 4 minutes ago · 12 shards</p>`;
}

function NeighbourStory() {
  const [cfg, setCfg] = React.useState<NeighbourCfg>({ position: "top-floating", value: 64, reserve: false });

  const set = <K extends keyof NeighbourCfg>(key: K, value: NeighbourCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  const floating = isFloating(cfg.position);

  return (
    <StoryPlayground
      title="A floating readout takes no space — so its neighbours matter"
      description="Switch the placement with something directly above AND below the bar. none, right and bottom are boxes that hold their own content (8px · 20px · 36px) and the stack spaces itself. The two floating members are not: their box is the 8px track, and 42px of bubble hangs outside it — up into the heading, or down into the caption. Reserve the room on the bar's own container, never on a wrapper that holds the neighbour too. Drag value to 0 or 100 to see the bubble run off the ends sideways as well."
      stageClassName="min-h-[240px] items-center px-8"
      preview={
        <div className="flex w-full max-w-md flex-col gap-2">
          <h3 id="reindex-heading" className="text-sm font-semibold text-primary">
            Rebuilding search index
          </h3>
          <div className={cn("outline-1 outline-primary outline-dashed", floating && cfg.reserve && floatReserve(cfg.position))}>
            <Progress value={cfg.value} valuePosition={cfg.position} aria-labelledby="reindex-heading" />
          </div>
          <p className="text-sm text-tertiary">Started 4 minutes ago · 12 shards</p>
        </div>
      }
      controls={
        <ControlPanel>
          <ControlSelect label="valuePosition" value={cfg.position} options={POSITION_OPTIONS} onChange={(v) => set("position", v)} />
          <NumberInput label="value" value={cfg.value} onValueChange={(v) => set("value", v ?? 0)} min={0} max={100} step={1} />
          <ControlToggle
            label="Reserve room for the bubble"
            hint={floating ? undefined : "Only a floating position needs it"}
            checked={floating && cfg.reserve}
            disabled={!floating}
            onChange={(v) => set("reserve", v)}
          />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildNeighbourCode(cfg)} />}
    />
  );
}

const EDGE_CODE = `{/* empty: the fill sits fully outside the clip, so only the track shows */}
<Progress value={0} valuePosition="right" aria-label="Not started" />

{/* full */}
<Progress value={100} valuePosition="right" aria-label="Complete" />

{/* out of range — the PAINT clamps, aria-valuenow still reports 150,
    and a dev warning names the value in the console */}
<Progress value={150} valuePosition="right" aria-label="Over" />

{/* the same 150 with overage — not a mistake now: the scale stretches to the
    value, so the fill goes full and the notch marks max at 100/150 = 67% */}
<Progress value={150} overage valuePosition="right" aria-label="Over quota" />

{/* barely over: the notch lands inside the track's rounded cap, where the pill
    clip trims it to a nick — the honest render of a 1% overage */}
<Progress value={101} overage valuePosition="right" aria-label="Just over quota" />

{/* a degenerate scale warns rather than filling backwards — overage changes
    nothing here, because a scale with no span has no percentage to extend */}
<Progress value={5} min={10} max={10} aria-label="Broken scale" />`;

function EdgeStory() {
  return (
    <ExampleBlock
      title="Empty, full, over, and wrong"
      description="The two ends are unremarkable; the middle pair is the one worth looking at, because they are the same 150. Open the console: without overage the value clamps its fill so it cannot slide out of the track, still reports the number it was given, and warns — a clamp on its own would have hidden the bug. With overage the identical call is no longer a bug at all. Only the ceiling moves, though: a degenerate scale still warns, and so does a negative value."
      code={EDGE_CODE}
      align="start"
    >
      <div className="flex w-full max-w-md flex-col gap-6">
        <Row label="value={0}">
          <Progress value={0} valuePosition="right" aria-label="Not started" />
        </Row>
        <Row label="value={100}">
          <Progress value={100} valuePosition="right" aria-label="Complete" />
        </Row>
        <Row label="value={150} — clamps the paint, warns, still reports 150">
          <Progress value={150} valuePosition="right" aria-label="Over" />
        </Row>
        <Row label="value={150} overage — stretches the scale, notches max, reads 150%">
          <Progress value={150} overage valuePosition="right" aria-label="Over quota" />
        </Row>
        <Row label="value={101} overage — the notch lands in the end cap">
          <Progress value={101} overage valuePosition="right" aria-label="Just over quota" />
        </Row>
        <Row label="min={10} max={10} — degenerate scale, warns">
          <Progress value={5} min={10} max={10} valuePosition="right" aria-label="Broken scale" />
        </Row>
      </div>
    </ExampleBlock>
  );
}

/* ────────────────────────────────────────────────────────────────── reference */

const POSITIONS_CODE = `<Progress value={60} aria-label="Progress" />

<Progress value={60} valuePosition="right" aria-label="Progress" />

<Progress value={60} valuePosition="bottom" aria-label="Progress" />

<Progress value={60} valuePosition="top-floating" aria-label="Progress" />

<Progress value={60} valuePosition="bottom-floating" aria-label="Progress" />`;

const SIZES_CODE = `<Progress value={60} size="sm" aria-label="Progress" />

<Progress value={60} size="md" aria-label="Progress" />`;

const VALUES_CODE = `<Progress value={0} aria-label="Progress" />

<Progress value={25} aria-label="Progress" />

<Progress value={50} aria-label="Progress" />

<Progress value={75} aria-label="Progress" />

<Progress value={100} aria-label="Progress" />`;

const OVERAGE_CODE = `{/* inside the range, overage costs nothing at all — no notch */}
<Progress value={80} overage valuePosition="right" aria-label="Progress" />

{/* 110% — the notch sits at 100/110 = 91% */}
<Progress value={110} overage valuePosition="right" aria-label="Progress" />

{/* 150% — 100/150 = 67% */}
<Progress value={150} overage valuePosition="right" aria-label="Progress" />

{/* 400% — the mark keeps sliding left as the overage grows */}
<Progress value={400} overage valuePosition="right" aria-label="Progress" />

{/* the notch is placed on the min…value axis, not on 0…value: max (110) is 100
    of this scale's 120-unit span, so it lands at the same 83% */}
<Progress value={130} min={10} max={110} overage valuePosition="right" aria-label="Progress" />`;

const SCALE_CODE = `{/* the scale is the caller's — a 1-5 step counter, not a percentage */}
<Progress value={3} min={1} max={5} valuePosition="right" formatValue={(v) => \`Step \${v} of 5\`} aria-label="Setup" />

{/* a byte count */}
<Progress value={4.5} max={10} valuePosition="right" formatValue={(v, p) => \`\${v} GB · \${Math.round(p)}%\`} aria-label="Storage" />`;

const A11Y_CODE = `{/* named directly */}
<Progress value={40} aria-label="Upload progress" />

{/* named from copy already on the page — prefer this */}
<h3 id="job-name">Rebuilding search index</h3>
<Progress value={40} aria-labelledby="job-name" />

{/* NO name — this dev-warns; a progressbar with no name announces as a bare number */}
<Progress value={40} />`;

/* ─────────────────────────────────────────────────────────────────────── page */

export function ProgressPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Progress"
        description="A determinate bar — how far along a known-length operation is. One value, one brand fill, four places the percentage can read. Deliberately not a status: a failure is a Callout or an error toast, never a red bar."
        importLine='import { Progress } from "jenosizeui"'
      />

      <ProgressPlayground />

      <Category divider="top" title="Stories" description="What the bar is for, and how it behaves when the numbers are wrong." />
      <UploadStory />
      <CountStory />
      <NestedStory />
      <QuotaStory />
      <NeighbourStory />
      <EdgeStory />

      <Category divider="top" title="Reference" description="Every prop and every value, in light and dark." />

      <ExampleBlock
        title="Value position"
        description="Where the value reads. `none` is a real member — for a host whose copy already states the progress."
        code={POSITIONS_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-8">
          <Row label='valuePosition="none" (default)'>
            <Progress value={60} aria-label="Progress" />
          </Row>
          <Row label='valuePosition="right"'>
            <Progress value={60} valuePosition="right" aria-label="Progress" />
          </Row>
          <Row label='valuePosition="bottom"'>
            <Progress value={60} valuePosition="bottom" aria-label="Progress" />
          </Row>
          <Row label='valuePosition="top-floating"' roomFor="bubble">
            <Progress value={60} valuePosition="top-floating" aria-label="Progress" />
          </Row>
          <Row label='valuePosition="bottom-floating"' roomFor="bubble">
            <Progress value={60} valuePosition="bottom-floating" aria-label="Progress" />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Size" description="Track height only — the corner stays a pill at both steps." code={SIZES_CODE} align="start">
        <div className="flex w-full max-w-md flex-col gap-6">
          <Row label='size="sm" — 6px'>
            <Progress value={60} size="sm" aria-label="Progress" />
          </Row>
          <Row label='size="md" — 8px (default)'>
            <Progress value={60} size="md" aria-label="Progress" />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="The fill, across the range"
        description="translateX, never width — the fill is a full-size bar slid out of an overflow-hidden track."
        code={VALUES_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <Row label="0%">
            <Progress value={0} aria-label="Progress" />
          </Row>
          <Row label="25%">
            <Progress value={25} aria-label="Progress" />
          </Row>
          <Row label="50%">
            <Progress value={50} aria-label="Progress" />
          </Row>
          <Row label="75%">
            <Progress value={75} aria-label="Progress" />
          </Row>
          <Row label="100%">
            <Progress value={100} aria-label="Progress" />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Over the limit — overage"
        description="Past max the scale's right edge becomes the value, so the fill is always full and the notch is what carries the number. It is drawn in the page surface rather than the track's own token: the track's gray measures 2.96:1 against the brand fill in dark, under the 3:1 that a non-text indicator owes."
        code={OVERAGE_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <Row label="value={80} — inside the range, no notch">
            <Progress value={80} overage valuePosition="right" aria-label="Progress" />
          </Row>
          <Row label="value={110} — notch at 91%">
            <Progress value={110} overage valuePosition="right" aria-label="Progress" />
          </Row>
          <Row label="value={150} — notch at 67%">
            <Progress value={150} overage valuePosition="right" aria-label="Progress" />
          </Row>
          <Row label="value={400} — notch at 25%">
            <Progress value={400} overage valuePosition="right" aria-label="Progress" />
          </Row>
          <Row label="min={10} max={110} value={130} — the axis is min…value, so still 83%">
            <Progress value={130} min={10} max={110} overage valuePosition="right" aria-label="Progress" />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="A custom scale and readout"
        description="min/max set the units; formatValue turns them into words. The formatted string is also what lands in aria-valuetext."
        code={SCALE_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <Row label="min={1} max={5} — a step counter">
            <Progress value={3} min={1} max={5} valuePosition="right" formatValue={(v) => `Step ${v} of 5`} aria-label="Setup" />
          </Row>
          <Row label="max={10} — gigabytes">
            <Progress value={4.5} max={10} valuePosition="right" formatValue={(v, p) => `${v} GB · ${Math.round(p)}%`} aria-label="Storage" />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Naming the bar"
        description="A role=progressbar with no accessible name announces as a bare number, so one of aria-label / aria-labelledby is required — omitting both dev-warns. Prefer aria-labelledby when a heading already says what is running."
        code={A11Y_CODE}
        align="start"
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <Row label='aria-label="Upload progress"'>
            <Progress value={40} valuePosition="right" aria-label="Upload progress" />
          </Row>
          <Row label="aria-labelledby — borrows the heading">
            <div className="flex flex-col gap-2">
              <h3 id="job-name" className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Upload01Icon className="size-4 text-tertiary" aria-hidden="true" />
                Rebuilding search index
              </h3>
              <Progress value={40} valuePosition="right" aria-labelledby="job-name" />
            </div>
          </Row>
        </div>
      </ExampleBlock>
    </div>
  );
}
