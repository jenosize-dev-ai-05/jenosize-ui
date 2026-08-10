import * as React from "react";

import { Card, cn, Button, Input, Tooltip, type TooltipAlign, type TooltipSide, type TooltipSize, type TooltipTone } from "../../src";
import {
  BoldIcon,
  HelpCircleIcon,
  InfoIcon,
  ItalicIcon,
  LinkIcon,
  Undo2Icon,
  Redo2Icon,
  SettingsIcon,
  TrashIcon,
  UnderlineIcon,
} from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[220px] p-0", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

const SIDES = ["top", "right", "bottom", "left"] as const;
const ALIGNS = ["start", "center", "end"] as const;
const SIZES = ["md", "lg"] as const;
const TONES = ["surface", "inverse"] as const;

/** Open-delay presets. `"default"` emits no `delay` prop — our Trigger defaults
 *  to UUI's 300ms (Base UI's own 600ms is overridden). */
const DELAY_OPTIONS = [
  { value: "default", label: "300ms (default · UUI)" },
  { value: "0", label: "0ms (instant)" },
  { value: "600", label: "600ms" },
  { value: "1000", label: "1000ms" },
] as const;

/** Close-delay presets. `"default"` emits no `closeDelay` prop (0ms — closes
 *  as soon as the pointer leaves, matching UUI). */
const CLOSE_DELAY_OPTIONS = [
  { value: "default", label: "0ms (default)" },
  { value: "150", label: "150ms" },
  { value: "500", label: "500ms" },
] as const;

/** UUI's full 8-placement set: top/bottom × start/center/end + left/right. */
const PLACEMENTS: ReadonlyArray<{ side: TooltipSide; align: TooltipAlign }> = [
  { side: "top", align: "start" },
  { side: "top", align: "center" },
  { side: "top", align: "end" },
  { side: "left", align: "center" },
  { side: "right", align: "center" },
  { side: "bottom", align: "start" },
  { side: "bottom", align: "center" },
  { side: "bottom", align: "end" },
];

const placementLabel = (p: { side: TooltipSide; align: TooltipAlign }) => (p.align === "center" ? p.side : `${p.side} · ${p.align}`);

/* ---------------------------------------------------------------- category heading */

/* Shared shell so every behavioral story reads as ONE thing: a live preview + the controls
 * that drive it (+ an optional note/code). Mirrors AvatarPage's StoryPlayground. */
/* ---------------------------------------------------------------- kitchen-sink playground */

type Cfg = {
  size: TooltipSize;
  tone: TooltipTone;
  side: TooltipSide;
  align: TooltipAlign;
  showArrow: boolean;
  disabled: boolean;
  pin: boolean;
  content: string;
  description: string;
  delay: string;
  closeDelay: string;
};

/** Emit a JSX string attribute, escaping to a `{"…"}` expression only when the
 *  value itself contains a double quote (so the emitted code stays valid). */
function jsxStringAttr(name: string, value: string): string {
  return value.includes('"') ? `${name}={${JSON.stringify(value)}}` : `${name}="${value}"`;
}

function buildTooltipCode(c: Cfg): string {
  const props: string[] = [];
  // Mirror the preview's `open={openProp}` (see TooltipPlayground): pinning drives the
  // CONTROLLED `open` prop, so the snippet has to carry it or it renders nothing.
  if (c.pin && !c.disabled) props.push("open");
  if (c.size !== "md") props.push(`size="${c.size}"`);
  if (c.tone !== "surface") props.push(`tone="${c.tone}"`);
  if (c.side !== "top") props.push(`side="${c.side}"`);
  if (c.align !== "center") props.push(`align="${c.align}"`);
  if (c.description) props.push(jsxStringAttr("description", c.description));
  if (c.showArrow) props.push("showArrow");
  if (c.delay !== "default") props.push(`delay={${c.delay}}`);
  if (c.closeDelay !== "default") props.push(`closeDelay={${c.closeDelay}}`);
  if (c.disabled) props.push("disabled");
  props.push(jsxStringAttr("content", c.content || "Tooltip"));

  return [`<Tooltip ${props.join(" ")}>`, `  <Button variant="secondary">Hover me</Button>`, `</Tooltip>`].join("\n");
}

function TooltipPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    tone: "surface",
    side: "top",
    align: "center",
    showArrow: false,
    disabled: false,
    pin: true,
    content: "This is a tooltip",
    description: "",
    delay: "default",
    closeDelay: "default",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const delayMs = cfg.delay === "default" ? undefined : Number(cfg.delay);
  const closeDelayMs = cfg.closeDelay === "default" ? undefined : Number(cfg.closeDelay);

  // Two preview modes. PINNED: force it open with CONTROLLED `open` so placement /
  // arrow / two-line stay put for inspection — Base UI coordinates tooltips
  // document-wide (opening one closes the others), and only a controlled root is
  // immune to that steal. LIVE (pin off): leave it uncontrolled so real hover/focus
  // drives it — the only way the delay / closeDelay knobs actually show their effect.
  // `disabled` overrides both (never opens).
  const openProp = cfg.disabled ? undefined : cfg.pin ? true : undefined;
  const preview = (
    <Tooltip
      key={`${cfg.size}|${cfg.tone}|${cfg.side}|${cfg.align}|${cfg.showArrow}|${cfg.disabled}|${cfg.pin}|${cfg.delay}|${cfg.closeDelay}`}
      open={openProp}
      size={cfg.size}
      tone={cfg.tone}
      disabled={cfg.disabled}
      delay={delayMs}
      closeDelay={closeDelayMs}
      side={cfg.side}
      align={cfg.align}
      showArrow={cfg.showArrow}
      description={cfg.description || undefined}
      content={cfg.content || "Tooltip"}
    >
      <Button variant="secondary">Hover me</Button>
    </Tooltip>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Tooltip playground</h3>
        <p className="text-sm text-tertiary">
          Configure one tooltip and copy the code. <strong>Always show</strong> pins it open for inspection; turn it off to drive it by real hover/focus — the
          only way the <code className="font-mono">delay</code> knobs show their effect. <code className="font-mono">Disabled</code> never opens.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[220px] items-center justify-center">
          {preview}
        </Card>

        <ControlPanel>
          <ControlToggle label="Always show (pin open)" checked={cfg.pin} onChange={(v) => set("pin", v)} />
          <ControlSelect label="Size" value={cfg.size} options={SIZES} onChange={(v) => set("size", v)} />
          <ControlSelect label="Tone" value={cfg.tone} options={TONES} onChange={(v) => set("tone", v)} />
          <ControlSelect label="Side" value={cfg.side} options={SIDES} onChange={(v) => set("side", v)} />
          <ControlSelect label="Align" value={cfg.align} options={ALIGNS} onChange={(v) => set("align", v)} />
          <ControlTextInput label="Title" value={cfg.content} onChange={(v) => set("content", v)} />
          <ControlTextInput label="Description" value={cfg.description} onChange={(v) => set("description", v)} placeholder="Optional supporting text" />
          <ControlSelect label="Open delay" value={cfg.delay} options={DELAY_OPTIONS} onChange={(v) => set("delay", v)} />
          <ControlSelect label="Close delay" value={cfg.closeDelay} options={CLOSE_DELAY_OPTIONS} onChange={(v) => set("closeDelay", v)} />
          <ControlToggle label="Show arrow" checked={cfg.showArrow} onChange={(v) => set("showArrow", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildTooltipCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- STORY · truncated label */

const TRUNCATE_NAMES = ["Untitled UI Design System — Foundations", "Q3 Growth & Retention Working Group", "photosynthesis-field-notes-final-v3.pdf"] as const;

function buildTruncatedLabelCode(name: string, width: "narrow" | "wide"): string {
  return [
    `<Card variant="outlined" padding="none" className="flex ${width === "narrow" ? "w-56" : "w-full"} items-center gap-3 px-3 py-2">`,
    `  <Tooltip side="top" ${jsxStringAttr("content", name)}>`,
    `    <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-medium text-primary">`,
    `      ${name}`,
    `    </button>`,
    `  </Tooltip>`,
    `  <Button variant="tertiary" size="sm" iconOnly aria-label="Delete" leading={<TrashIcon />} />`,
    `</Card>`,
  ].join("\n");
}

/** A file/label row whose text is clipped with an ellipsis; the full string lives in the
 *  tooltip. The single most common real reason to reach for a tooltip. */
function TruncatedLabelStory() {
  const [name, setName] = React.useState<string>(TRUNCATE_NAMES[0]);
  const [width, setWidth] = React.useState<"narrow" | "wide">("narrow");

  const row = (
    <Card variant="outlined" padding="none" className={`flex items-center gap-3 px-3 py-2 ${width === "narrow" ? "w-56" : "w-full"}`}>
      <Tooltip side="top" content={name}>
        <button
          type="button"
          className="min-w-0 flex-1 cursor-default truncate text-left text-sm font-medium text-primary outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {name}
        </button>
      </Tooltip>
      <Button variant="tertiary" size="sm" iconOnly aria-label="Delete" leading={<TrashIcon />} />
    </Card>
  );

  return (
    <StoryPlayground
      title="Truncated label → full text on hover"
      description={
        <>
          A label clipped by <code className="rounded bg-tertiary px-1 text-xs">truncate</code> is unreadable — attach the full string to a tooltip so hover (or
          keyboard focus) reveals it. Widen the row and the tooltip becomes redundant but harmless.
        </>
      }
      preview={row}
      controls={
        <>
          <ControlSelect label="Label" value={name} options={TRUNCATE_NAMES} onChange={setName} />
          <Field label="Row width">
            <SegmentedControl
              aria-label="Row width"
              value={width}
              options={[
                { value: "narrow", label: "Narrow" },
                { value: "wide", label: "Wide" },
              ]}
              onChange={setWidth}
            />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">Hover the clipped text, or Tab to it — the tooltip carries the part the ellipsis hides.</p>
          <CodeBlock code={buildTruncatedLabelCode(name, width)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- STORY · icon-button toolbar */

const EDITOR_TOOLBAR = [
  { label: "Bold", shortcut: "⌘B", icon: <BoldIcon /> },
  { label: "Italic", shortcut: "⌘I", icon: <ItalicIcon /> },
  { label: "Underline", shortcut: "⌘U", icon: <UnderlineIcon /> },
  { label: "Insert link", shortcut: "⌘K", icon: <LinkIcon /> },
  { label: "Undo", shortcut: "⌘Z", icon: <Undo2Icon /> },
] as const;

const EDITOR_TOOLBAR_CODE = `<Tooltip.Provider delay={300} closeDelay={100} timeout={400}>
  <Card variant="outlined" padding="none" className="flex items-center gap-1 p-1">
    <Tooltip content="Bold" description="⌘B">
      <Button variant="tertiary" iconOnly aria-label="Bold" leading={<BoldIcon />} />
    </Tooltip>
    {/* … Italic ⌘I · Underline ⌘U · Insert link ⌘K · Undo ⌘Z … */}
    {/* Disabled buttons swallow pointer events — wrap in a focusable span. */}
    <Tooltip content="Nothing to redo">
      <span tabIndex={0} className="inline-block rounded-lg outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2">
        <Button variant="tertiary" iconOnly aria-label="Redo" disabled className="pointer-events-none" leading={<Redo2Icon />} />
      </span>
    </Tooltip>
  </Card>
</Tooltip.Provider>`;

/* ---------------------------------------------------------------- page */

export function TooltipPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tooltip"
        description="A small, text-only hint shown on hover or keyboard focus of a trigger. Dark inverse surface with an optional title + supporting line, eight placements (side × align), an optional pointer arrow, and a tunable (per-trigger or grouped) open delay — behavior and a11y from Base UI, visuals fixed by us."
        importLine={'import { Tooltip } from "jenosize-ui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <TooltipPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="Tooltip doing real work — the contexts it actually ships in (naming what an icon means, revealing clipped text, explaining a form field), and how it behaves when reality gets messy."
      />

      {/* ---- Real-context: icon-button toolbar ---- */}
      <ExampleBlock
        title="Icon-button toolbar"
        description="Icon-only buttons have no visible label — the tooltip IS the label. Wrap the region in Tooltip.Provider (delay / closeDelay / timeout) and the tooltips act as a group: hovering the first waits 300ms, then sweeping across opens each neighbor instantly (moving within the 400ms timeout window skips the re-delay). Each pairs a name with its shortcut. The disabled Redo button still gets a tooltip via the focusable-wrapper technique."
        code={EDITOR_TOOLBAR_CODE}
      >
        <Tooltip.Provider delay={300} closeDelay={100} timeout={400}>
          <Card variant="outlined" padding="none" className="flex items-center gap-1 p-1">
            {EDITOR_TOOLBAR.map((t) => (
              <Tooltip key={t.label} content={t.label} description={t.shortcut}>
                <Button variant="tertiary" iconOnly aria-label={t.label} leading={t.icon} />
              </Tooltip>
            ))}
            <Tooltip content="Nothing to redo">
              <span tabIndex={0} className="inline-block rounded-lg outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2">
                <Button variant="tertiary" iconOnly aria-label="Redo" disabled className="pointer-events-none" leading={<Redo2Icon />} />
              </span>
            </Tooltip>
          </Card>
        </Tooltip.Provider>
      </ExampleBlock>

      {/* ---- Real-context: help-circle on a form field ---- */}
      <ExampleBlock
        title="Help-circle on a form field"
        description="Field controls consume this exact component: the label's help-circle (tooltip + tooltipDescription on Input, Select, …) renders a Tooltip with the content + description slots — the canonical spot for a hint too long for the label."
        code={`<Input
  label="API key"
  required
  tooltip="Keep this secret"
  tooltipDescription="Rotates every 90 days."
  placeholder="sk-live-…"
/>`}
      >
        <div className="w-80">
          <Input label="API key" required tooltip="Keep this secret" tooltipDescription="Rotates every 90 days." placeholder="sk-live-…" />
        </div>
      </ExampleBlock>

      {/* ---- Real-context: truncated label (mini-playground) ---- */}
      <TruncatedLabelStory />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a placement grid never shows: long content wrapping, the open/close interaction driven live, an edge collision auto-flipping, and a disabled trigger that would otherwise go silent."
      />

      <OverflowStory />
      <InteractionStory />
      <CollisionStory />
      <DisabledTriggerStory />

      {/* ================================ THE FAMILY ==================================== */}
      <Category
        title="The family"
        description="Tooltip.Provider — the component's only sibling. It scopes a region so its tooltips share one open delay instead of each waiting alone."
      />

      <ProviderStory />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — both tones, every placement, the arrow, the two-line variant, and the delay knobs. Coverage lives here so the stories above stay focused. Each tooltip is pinned open."
      />

      <ExampleBlock
        title="Tone"
        description="surface (default) is a raised panel — the same recipe as Progress's value bubble and the drag ghost, so a tooltip reads as the same kind of object. inverse is the always-dark chip: reach for it over an image, a video frame, or a bg-primary-solid stage, where a raised light panel competes with the content instead of annotating it. Neither is a theme switch — both are correct in light AND dark, so flip the page theme and check both."
        align="center"
        code={`<Tooltip open side="top" showArrow content="Copied to clipboard" description="Paste it anywhere">
  <Button variant="secondary">surface (default)</Button>
</Tooltip>

<Tooltip open side="top" showArrow tone="inverse" content="Copied to clipboard" description="Paste it anywhere">
  <Button variant="secondary">inverse</Button>
</Tooltip>`}
      >
        <div className="flex w-full flex-wrap items-center justify-center gap-x-16 gap-y-12 py-16">
          <div>
            <Tooltip open side="top" showArrow content="Copied to clipboard" description="Paste it anywhere">
              <Button variant="secondary">surface (default)</Button>
            </Tooltip>
          </div>
          <div>
            <Tooltip open side="top" showArrow tone="inverse" content="Copied to clipboard" description="Paste it anywhere">
              <Button variant="secondary">inverse</Button>
            </Tooltip>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        hero
        title="Placement"
        description="side (top / right / bottom / left) × align (start / center / end) — UUI's eight placements. Corner alignments carry UUI's 12px outward balance offset so the trigger sits slightly inside the popup edge. Base UI auto-flips on collision. Each shown open."
        align="center"
        code={`<Tooltip open side="top" align="start" content="Tooltip · top · start">
  <Button variant="secondary">top · start</Button>
</Tooltip>

<Tooltip open side="top" content="Tooltip · top">
  <Button variant="secondary">top</Button>
</Tooltip>

<Tooltip open side="top" align="end" content="Tooltip · top · end">
  <Button variant="secondary">top · end</Button>
</Tooltip>

<Tooltip open side="left" content="Tooltip · left">
  <Button variant="secondary">left</Button>
</Tooltip>

<Tooltip open side="right" content="Tooltip · right">
  <Button variant="secondary">right</Button>
</Tooltip>

<Tooltip open side="bottom" align="start" content="Tooltip · bottom · start">
  <Button variant="secondary">bottom · start</Button>
</Tooltip>

<Tooltip open side="bottom" content="Tooltip · bottom">
  <Button variant="secondary">bottom</Button>
</Tooltip>

<Tooltip open side="bottom" align="end" content="Tooltip · bottom · end">
  <Button variant="secondary">bottom · end</Button>
</Tooltip>`}
      >
        <div className="grid w-full max-w-2xl grid-cols-3 place-items-center gap-x-12 gap-y-20 px-8 py-16">
          {PLACEMENTS.slice(0, 3).map((p) => (
            <div key={placementLabel(p)}>
              <Tooltip open side={p.side} align={p.align} content={`Tooltip · ${placementLabel(p)}`}>
                <Button variant="secondary">{placementLabel(p)}</Button>
              </Tooltip>
            </div>
          ))}
          <div>
            <Tooltip open side="left" content="Tooltip · left">
              <Button variant="secondary">left</Button>
            </Tooltip>
          </div>
          <div aria-hidden="true" />
          <div>
            <Tooltip open side="right" content="Tooltip · right">
              <Button variant="secondary">right</Button>
            </Tooltip>
          </div>
          {PLACEMENTS.slice(5).map((p) => (
            <div key={placementLabel(p)}>
              <Tooltip open side={p.side} align={p.align} content={`Tooltip · ${placementLabel(p)}`}>
                <Button variant="secondary">{placementLabel(p)}</Button>
              </Tooltip>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Arrow"
        description='The canonical UUI tooltip is arrowless — showArrow defaults to false. Opt in with showArrow for the small pointer toward the trigger. Its fill (and, at tone="surface", its hairline edge) comes from the tone, so the arrow can never disagree with the popup.'
        align="center"
        code={`<Tooltip open side="top" content="No arrow (default)">
  <Button variant="secondary">Default</Button>
</Tooltip>

<Tooltip open side="top" showArrow content="showArrow">
  <Button variant="secondary">With arrow</Button>
</Tooltip>`}
      >
        <div className="flex w-full flex-wrap items-center justify-center gap-x-16 gap-y-12 py-12">
          <div>
            <Tooltip open side="top" content="No arrow (default)">
              <Button variant="secondary">Default</Button>
            </Tooltip>
          </div>
          <div>
            <Tooltip open side="top" showArrow content="showArrow">
              <Button variant="secondary">With arrow</Button>
            </Tooltip>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Size"
        description="size is a geometry ladder — padding only. md (default) is px-2.5 / py-1.5, giving a 30px-tall title-only tooltip; lg is px-3 / py-2 for 34px. Text stays text-xs and the corner stays rounded-lg at both, so lg is a roomier box rather than a second look. Adding a description bumps the vertical padding by 4px at either step. There is no sm — that would need a type token below --text-xs, the smallest one in theme.css."
        align="center"
        code={`{/* md — the default: 30px tall, the compact label chip every call site gets */}
<Tooltip open side="top" content="Tooltip title">
  <Button variant="secondary">md</Button>
</Tooltip>

{/* lg — 2px more padding on each axis, for a tooltip carrying real weight */}
<Tooltip open side="top" size="lg" content="Tooltip title">
  <Button variant="secondary">lg</Button>
</Tooltip>

{/* md + description — the two-line form, +4px vertical */}
<Tooltip open side="top" description="Supporting line at the md step." content="Tooltip title">
  <Button variant="secondary">md + description</Button>
</Tooltip>

{/* lg + description — same +4px bump from the roomier base */}
<Tooltip open side="top" size="lg" description="Supporting line at the lg step." content="Tooltip title">
  <Button variant="secondary">lg + description</Button>
</Tooltip>`}
      >
        <div className="grid w-full grid-cols-1 gap-x-8 gap-y-4 py-16 sm:grid-cols-2">
          <div className="flex items-center justify-center py-10">
            <Tooltip open side="top" content="Tooltip title">
              <Button variant="secondary">md</Button>
            </Tooltip>
          </div>
          <div className="flex items-center justify-center py-10">
            <Tooltip open side="top" size="lg" content="Tooltip title">
              <Button variant="secondary">lg</Button>
            </Tooltip>
          </div>
          <div className="flex items-center justify-center py-10">
            <Tooltip open side="top" description="Supporting line at the md step." content="Tooltip title">
              <Button variant="secondary">md + description</Button>
            </Tooltip>
          </div>
          <div className="flex items-center justify-center py-10">
            <Tooltip open side="top" size="lg" description="Supporting line at the lg step." content="Tooltip title">
              <Button variant="secondary">lg + description</Button>
            </Tooltip>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With supporting text"
        description="Pass description for the two-line tooltip — a semibold title over a muted supporting line, with 4px more vertical padding than the same size's title-only form (py-2.5 at md, py-3 at lg)."
        align="center"
        code={`<Tooltip open side="top" content="Tooltip title" description="This is a supporting text that explains the title in a little more detail.">
  <Button variant="secondary">Title + description</Button>
</Tooltip>`}
      >
        <div className="flex w-full items-center justify-center py-16">
          <Tooltip open side="top" description="This is a supporting text that explains the title in a little more detail." content="Tooltip title">
            <Button variant="secondary">Title + description</Button>
          </Tooltip>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Uncontrolled first open (defaultOpen)"
        description="Every other example here pins its tooltip with the CONTROLLED open prop. defaultOpen is the uncontrolled twin: it opens once at mount and then behaves like any tooltip — hover away, press Esc, or open another tooltip and it closes for good (defaultOpen only applies at mount, so the demo remounts it)."
        align="center"
        code={`// \`defaultOpen\` applies at mount only — remount to see the first open again.
const [nonce, setNonce] = React.useState(0);

<div className="flex items-center gap-3">
  <Tooltip key={nonce} defaultOpen side="top" content="Open at mount — dismiss it and it stays closed">
    <Button variant="secondary">defaultOpen</Button>
  </Tooltip>
  <Button variant="tertiary" size="sm" onClick={() => setNonce((n) => n + 1)}>
    Show again
  </Button>
</div>`}
      >
        <DefaultOpenExample />
      </ExampleBlock>

      <ExampleBlock
        title="Delays"
        description="Per-trigger timing on Tooltip: delay (hover wait before opening — defaults to UUI's 300ms) and closeDelay (linger after the pointer leaves — defaults to 0). For a whole region, set them once on Tooltip.Provider instead (see the icon-button toolbar above). These respond to real hover — the delay is the point."
        code={`<Tooltip delay={0} content="delay={0}">
  <Button variant="secondary">Instant</Button>
</Tooltip>

<Tooltip content="Opens after 300ms — the UUI default">
  <Button variant="secondary">Default (300ms)</Button>
</Tooltip>

<Tooltip delay={1000} content="delay={1000}">
  <Button variant="secondary">Slow (1s)</Button>
</Tooltip>

<Tooltip closeDelay={500} content="closeDelay={500} — stays half a second after the pointer leaves">
  <Button variant="secondary">Lingers on leave</Button>
</Tooltip>`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <Tooltip delay={0} content="delay={0}">
            <Button variant="secondary">Instant</Button>
          </Tooltip>
          <Tooltip content="Opens after 300ms — the UUI default">
            <Button variant="secondary">Default (300ms)</Button>
          </Tooltip>
          <Tooltip delay={1000} content="delay={1000}">
            <Button variant="secondary">Slow (1s)</Button>
          </Tooltip>
          <Tooltip closeDelay={500} content="closeDelay={500} — stays half a second after the pointer leaves">
            <Button variant="secondary">Lingers on leave</Button>
          </Tooltip>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Triggers"
        description="Attach the tooltip to any focusable element via the Trigger render prop — a button, an icon button, an inline dotted-underline term, or (with the focusable-wrapper technique) a disabled control."
        code={`{/* bare help-circle icon button */}
<Tooltip content="What is an API key?" description="Used to authenticate requests from your server.">
  <button
    type="button"
    aria-label="Help"
    className="flex cursor-pointer rounded-full text-fg-quaternary outline-focus-ring transition duration-100 ease-linear hover:text-fg-quaternary_hover focus-visible:outline-2 focus-visible:outline-offset-2"
  >
    <HelpCircleIcon className="size-4 stroke-[2.25px]" aria-hidden="true" />
  </button>
</Tooltip>

{/* labeled secondary button */}
<Tooltip content="Open settings">
  <Button variant="secondary" leading={<SettingsIcon />}>
    Settings
  </Button>
</Tooltip>

{/* icon-only tertiary button */}
<Tooltip content="More information">
  <Button variant="tertiary" iconOnly aria-label="More information" leading={<InfoIcon />} />
</Tooltip>

{/* inline dotted-underline term */}
<p className="text-sm text-tertiary">
  Your{" "}
  <Tooltip content="A secret token used to authenticate requests">
    <button
      type="button"
      className="cursor-help rounded-sm font-medium text-primary underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      API key
    </button>
  </Tooltip>{" "}
  is required.
</p>`}
      >
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <Tooltip content="What is an API key?" description="Used to authenticate requests from your server.">
              <button
                type="button"
                aria-label="Help"
                className="flex cursor-pointer rounded-full text-fg-quaternary outline-focus-ring transition duration-100 ease-linear hover:text-fg-quaternary_hover focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <HelpCircleIcon className="size-4 stroke-[2.25px]" aria-hidden="true" />
              </button>
            </Tooltip>
          </div>

          <Tooltip content="Open settings">
            <Button variant="secondary" leading={<SettingsIcon />}>
              Settings
            </Button>
          </Tooltip>

          <Tooltip content="More information">
            <Button variant="tertiary" iconOnly aria-label="More information" leading={<InfoIcon />} />
          </Tooltip>

          <p className="text-sm text-tertiary">
            Your{" "}
            <Tooltip content="A secret token used to authenticate requests">
              <button
                type="button"
                className="cursor-help rounded-sm font-medium text-primary underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                API key
              </button>
            </Tooltip>{" "}
            is required.
          </p>
        </div>
      </ExampleBlock>
    </div>
  );
}

/* ---------------------------------------------------------------- BEHAVIORAL · overflow */

const OVERFLOW_OPTIONS = [
  { value: "short", label: "Short (one line)" },
  { value: "wrap", label: "Long sentence (wraps)" },
  { value: "token", label: "Unbroken token" },
  { value: "wide", label: "Long + wider max-w" },
] as const;

type OverflowScenario = (typeof OVERFLOW_OPTIONS)[number]["value"];

const OVERFLOW_BODY: Record<OverflowScenario, { title: string; description?: string; className?: string; note: React.ReactNode }> = {
  short: {
    title: "Copy link",
    note: "Short text sits on a single line, hugging its content up to the max-w-xs ceiling.",
  },
  wrap: {
    title: "This tooltip holds a longer sentence, so it wraps onto several lines once it reaches its maximum width.",
    note: (
      <>
        Past <code className="rounded bg-tertiary px-1 text-xs">max-w-xs</code> the text wraps onto multiple lines — no truncation, the whole hint stays
        readable.
      </>
    ),
  },
  token: {
    title: "Secret key",
    description: "sk_live_51JXk2hFqT9v0aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789abcd",
    className: "break-all",
    note: (
      <>
        An unbroken token has no spaces to wrap at — add <code className="rounded bg-tertiary px-1 text-xs">break-all</code> via className so it breaks
        mid-string instead of overflowing.
      </>
    ),
  },
  wide: {
    title: 'className="max-w-sm" widens the wrap width for this longer single-line-ish hint before it needs to break.',
    className: "max-w-sm",
    note: (
      <>
        className is layout-only — <code className="rounded bg-tertiary px-1 text-xs">max-w-sm</code> widens the wrap point without touching the surface or
        type.
      </>
    ),
  },
};

function buildOverflowCode(scenario: OverflowScenario): string {
  const body = OVERFLOW_BODY[scenario];
  const props: string[] = ["open", `side="bottom"`];
  if (body.description) props.push(jsxStringAttr("description", body.description));
  if (body.className) props.push(jsxStringAttr("className", body.className));
  props.push(jsxStringAttr("content", body.title));
  return [`<Tooltip ${props.join(" ")}>`, `  <Button variant="secondary">Trigger</Button>`, `</Tooltip>`].join("\n");
}

function OverflowStory() {
  const [scenario, setScenario] = React.useState<OverflowScenario>("wrap");
  const body = OVERFLOW_BODY[scenario];
  return (
    <StoryPlayground
      title="Overflow & long content"
      description="A tooltip is text-only and caps at max-w-xs. Pick how the content stresses that width and watch it wrap — or, for an unbroken token, break-all."
      stageClassName="pt-24 pb-6"
      preview={
        <Tooltip key={scenario} open side="bottom" description={body.description} className={body.className} content={body.title}>
          <Button variant="secondary">Trigger</Button>
        </Tooltip>
      }
      controls={<ControlSelect label="Content" value={scenario} options={OVERFLOW_OPTIONS} onChange={setScenario} />}
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{body.note}</p>
          <CodeBlock code={buildOverflowCode(scenario)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- BEHAVIORAL · interaction */

const INTERACTION_OPTIONS = [
  { value: "hover", label: "Hover (pointer)" },
  { value: "focus", label: "Keyboard focus (Tab)" },
] as const;

type InteractionMode = (typeof INTERACTION_OPTIONS)[number]["value"];

const INTERACTION_NOTE: Record<InteractionMode, React.ReactNode> = {
  hover: "Point at the trigger — it opens after the delay and closes when the pointer leaves. The badge mirrors the live open state.",
  focus:
    "Click elsewhere, then Tab to the trigger — focus-visible opens the tooltip instantly (no delay) and shows the focus ring. Tab away or press Esc to close.",
};

/** Interaction is inherently live, so this playground is NOT pinned open — it reflects the
 *  real hover/focus machinery. onOpenChange mirrors the state into a readout so the reader
 *  can see exactly when Base UI opens and closes it. */
function buildInteractionCode(mode: InteractionMode): string {
  const label = mode === "hover" ? "Hover or focus me" : "Tab to me";
  const opener = mode === "hover" ? "hover" : "keyboard focus";
  return [`<Tooltip side="top" content="Opened by ${opener}">`, `  <Button variant="secondary">${label}</Button>`, `</Tooltip>`].join("\n");
}

function InteractionStory() {
  const [mode, setMode] = React.useState<InteractionMode>("hover");
  const [open, setOpen] = React.useState(false);
  return (
    <StoryPlayground
      title="Interaction — hover, focus & keyboard"
      description="Tooltips open on pointer hover AND on keyboard focus-visible, and close on Esc or blur — all from Base UI. This one is live (not pinned): drive it and watch the open state."
      preview={
        <div className="flex flex-col items-center gap-4">
          <Tooltip open={open} onOpenChange={setOpen} side="top" content={`Opened by ${mode === "hover" ? "hover" : "keyboard focus"}`}>
            <Button variant="secondary">{mode === "hover" ? "Hover or focus me" : "Tab to me"}</Button>
          </Tooltip>
          <span className="font-sans text-sm text-tertiary">
            open state: <span className="font-medium text-primary tabular-nums">{open ? "true" : "false"}</span>
          </span>
        </div>
      }
      controls={
        <Field label="Try it via">
          <SegmentedControl aria-label="Interaction mode" value={mode} options={INTERACTION_OPTIONS} onChange={setMode} />
        </Field>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{INTERACTION_NOTE[mode]}</p>
          <CodeBlock code={buildInteractionCode(mode)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- BEHAVIORAL · collision */

const COLLISION_CORNERS = [
  { value: "top-left", label: "Top-left", place: "items-start justify-start", side: "left" },
  { value: "top-right", label: "Top-right", place: "items-start justify-end", side: "right" },
  { value: "bottom-left", label: "Bottom-left", place: "items-end justify-start", side: "left" },
  { value: "bottom-right", label: "Bottom-right", place: "items-end justify-end", side: "bottom" },
] as const;

type CollisionCorner = (typeof COLLISION_CORNERS)[number]["value"];

/** Collision is normally computed against the viewport (the portaled popup's only clipping
 *  ancestor). We pass the preview box as `collisionBoundary` so the auto-flip is CONTAINED
 *  and deterministic: park the trigger in a corner, request a side that points off the box's
 *  edge, and Base UI flips it back inside. */
function buildCollisionCode(active: (typeof COLLISION_CORNERS)[number]): string {
  return [
    `<div ref={boxRef} className="relative flex size-full ${active.place}">`,
    `  <Tooltip open side="${active.side}" collisionBoundary={boxRef.current} collisionPadding={8} content="Requested ${active.side} → flipped to fit">`,
    `    <Button variant="secondary" size="sm">${active.label}</Button>`,
    `  </Tooltip>`,
    `</div>`,
  ].join("\n");
}

function CollisionStory() {
  const boxRef = React.useRef<HTMLDivElement>(null);
  const [ready, setReady] = React.useState(false);
  const [corner, setCorner] = React.useState<CollisionCorner>("top-left");
  const active = COLLISION_CORNERS.find((c) => c.value === corner) ?? COLLISION_CORNERS[0];

  // The boundary is an element that only exists after mount — flip `ready` post-mount so the
  // pinned-open tooltip re-runs positioning with a real boundary instead of the viewport.
  React.useEffect(() => setReady(true), []);

  return (
    <StoryPlayground
      title="Placement collision (auto-flip)"
      description={
        <>
          When there's no room on the requested side, Base UI flips the tooltip to the opposite side so it stays visible. Park the trigger in a corner of the
          bounded box below — the tooltip requests the side pointing <em>off</em> the edge, so it flips back inside. Contained via{" "}
          <code className="rounded bg-tertiary px-1 text-xs">collisionBoundary</code>.
        </>
      }
      preview={
        <div ref={boxRef} className={`relative flex size-full min-h-[260px] rounded-lg border border-dashed border-primary p-3 ${active.place}`}>
          <Tooltip
            key={`${corner}-${ready}`}
            open
            side={active.side}
            collisionBoundary={ready ? (boxRef.current ?? undefined) : undefined}
            collisionPadding={8}
            content={`Requested ${active.side} → flipped to fit`}
          >
            <Button variant="secondary" size="sm">
              {active.label}
            </Button>
          </Tooltip>
        </div>
      }
      controls={
        <ControlSelect
          label="Trigger position"
          value={corner}
          options={COLLISION_CORNERS.map((c) => ({ value: c.value, label: c.label }))}
          onChange={setCorner}
        />
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            The tooltip requests <code className="rounded bg-tertiary px-1 text-xs">side=&quot;{active.side}&quot;</code>, but the dashed box leaves no room
            there — so it flips inward. Remove the boundary and the same flip happens against the viewport edge.
          </p>
          <CodeBlock code={buildCollisionCode(active)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- BEHAVIORAL · disabled trigger */

const DISABLED_OPTIONS = [
  { value: "naive", label: "Naive (disabled button)" },
  { value: "wrapped", label: "Focusable wrapper" },
] as const;

type DisabledApproach = (typeof DISABLED_OPTIONS)[number]["value"];

const DISABLED_NOTE: Record<DisabledApproach, React.ReactNode> = {
  naive: (
    <>
      A native <code className="rounded bg-tertiary px-1 text-xs">disabled</code> button emits no pointer or focus events, so the tooltip never opens — the “why
      is this off?” hint is exactly what the user can't reach. Broken.
    </>
  ),
  wrapped: (
    <>
      Wrap the disabled button in a focusable <code className="rounded bg-tertiary px-1 text-xs">span</code> (
      <code className="rounded bg-tertiary px-1 text-xs">tabIndex=0</code>) and use that as the trigger, with{" "}
      <code className="rounded bg-tertiary px-1 text-xs">pointer-events-none</code> on the button so hover reaches the span. Now the reason surfaces on hover
      and focus.
    </>
  ),
};

const DISABLED_CODE: Record<DisabledApproach, string> = {
  naive: `{/* ✗ disabled button swallows hover + focus — tooltip never opens */}
<Tooltip content="Publishing unavailable" description="Add at least one section before publishing.">
  <Button disabled>Publish</Button>
</Tooltip>`,
  wrapped: `{/* ✓ focusable wrapper keeps the tooltip reachable */}
<Tooltip content="Publishing unavailable" description="Add at least one section before publishing.">
  <span tabIndex={0} className="inline-block rounded-lg outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2">
    <Button disabled className="pointer-events-none">Publish</Button>
  </span>
</Tooltip>`,
};

function DisabledTriggerStory() {
  const [approach, setApproach] = React.useState<DisabledApproach>("naive");
  return (
    <StoryPlayground
      title="Disabled-trigger handling"
      description="A disabled control is the moment you MOST want a tooltip (“why can't I click this?”) — but a native disabled element fires no events. Compare the naive attempt with the focusable-wrapper fix."
      preview={
        <div>
          {approach === "naive" ? (
            <Tooltip content="Publishing unavailable" description="Add at least one section before publishing.">
              <Button disabled>Publish</Button>
            </Tooltip>
          ) : (
            <Tooltip content="Publishing unavailable" description="Add at least one section before publishing.">
              <span tabIndex={0} className="inline-block rounded-lg outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2">
                <Button disabled className="pointer-events-none">
                  Publish
                </Button>
              </span>
            </Tooltip>
          )}
        </div>
      }
      controls={
        <Field label="Approach">
          <SegmentedControl aria-label="Approach" value={approach} options={DISABLED_OPTIONS} onChange={setApproach} />
        </Field>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{DISABLED_NOTE[approach]}</p>
          <CodeBlock code={DISABLED_CODE[approach]} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- FAMILY · Tooltip.Provider */

/** The triggers the Provider playground renders. `icon` drives the live preview, `iconName`
 *  lets the generated snippet inline the very same icon element (no page-local refs). */
const PROVIDER_TOOLS = [
  { label: "Bold", iconName: "BoldIcon", icon: <BoldIcon /> },
  { label: "Italic", iconName: "ItalicIcon", icon: <ItalicIcon /> },
  { label: "Underline", iconName: "UnderlineIcon", icon: <UnderlineIcon /> },
  { label: "Insert link", iconName: "LinkIcon", icon: <LinkIcon /> },
] as const;

/** Grouped open delay — the wait before the FIRST tooltip of the region opens. */
const PROVIDER_DELAY_OPTIONS = [
  { value: "0", label: "0ms (instant)" },
  { value: "300", label: "300ms (UUI default)" },
  { value: "700", label: "700ms" },
] as const;

const PROVIDER_CLOSE_DELAY_OPTIONS = [
  { value: "default", label: "0ms (default)" },
  { value: "100", label: "100ms" },
  { value: "500", label: "500ms" },
] as const;

/** `timeout` widens the window after a tooltip closes in which the NEXT trigger still
 *  opens instantly — the grouped-sweep feel. 0 ends the group the moment one closes. */
const PROVIDER_TIMEOUT_OPTIONS = [
  { value: "default", label: "0ms (default)" },
  { value: "400", label: "400ms" },
  { value: "1500", label: "1500ms" },
] as const;

type ProviderCfg = { enabled: boolean; delay: string; closeDelay: string; timeout: string };

const indentBlock = (block: string, spaces: number) =>
  block
    .split("\n")
    .map((line) => (line ? `${" ".repeat(spaces)}${line}` : line))
    .join("\n");

function buildProviderCode(c: ProviderCfg): string {
  const tools = PROVIDER_TOOLS.map((t) =>
    [`<Tooltip content="${t.label}">`, `  <Button variant="tertiary" iconOnly aria-label="${t.label}" leading={<${t.iconName} />} />`, `</Tooltip>`].join("\n")
  ).join("\n\n");
  const row = [`<Card variant="outlined" padding="none" className="flex items-center gap-1 p-1">`, indentBlock(tools, 2), `</Card>`].join("\n");

  if (!c.enabled) {
    return [`{/* No provider — every trigger waits out its own 300ms delay, every time */}`, row].join("\n");
  }

  const props = [`delay={${c.delay}}`];
  if (c.closeDelay !== "default") props.push(`closeDelay={${c.closeDelay}}`);
  if (c.timeout !== "default") props.push(`timeout={${c.timeout}}`);
  return [`{/* One grouped delay for the whole region */}`, `<Tooltip.Provider ${props.join(" ")}>`, indentBlock(row, 2), `</Tooltip.Provider>`].join("\n");
}

/** Live by design — NOT pinned open: grouped delay is a timing behaviour, so the only way to
 *  feel it is to hover the first trigger and sweep across its neighbours. */
function ProviderStory() {
  const [cfg, setCfg] = React.useState<ProviderCfg>({ enabled: true, delay: "300", closeDelay: "default", timeout: "400" });

  function set<K extends keyof ProviderCfg>(key: K, value: ProviderCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const row = (
    <Card variant="outlined" padding="none" className="flex items-center gap-1 p-1">
      {PROVIDER_TOOLS.map((t) => (
        <Tooltip key={t.label} content={t.label}>
          <Button variant="tertiary" iconOnly aria-label={t.label} leading={t.icon} />
        </Tooltip>
      ))}
    </Card>
  );

  return (
    <StoryPlayground
      title="Tooltip.Provider — one grouped delay for a region"
      description={
        <>
          Standalone, every trigger waits out its own delay — sweeping a toolbar means waiting again at each icon. Wrap the region in{" "}
          <code className="rounded bg-tertiary px-1 text-xs">Tooltip.Provider</code> and they act as a group: the first opens after{" "}
          <code className="rounded bg-tertiary px-1 text-xs">delay</code>, then neighbours open instantly while the group stays active (
          <code className="rounded bg-tertiary px-1 text-xs">timeout</code> is how long that lasts after one closes).
        </>
      }
      preview={
        cfg.enabled ? (
          <Tooltip.Provider
            key={`on|${cfg.delay}|${cfg.closeDelay}|${cfg.timeout}`}
            delay={Number(cfg.delay)}
            closeDelay={cfg.closeDelay === "default" ? undefined : Number(cfg.closeDelay)}
            timeout={cfg.timeout === "default" ? undefined : Number(cfg.timeout)}
          >
            {row}
          </Tooltip.Provider>
        ) : (
          <React.Fragment key="off">{row}</React.Fragment>
        )
      }
      controls={
        <>
          <ControlToggle label="Wrap in Tooltip.Provider" checked={cfg.enabled} onChange={(v) => set("enabled", v)} />
          <ControlSelect label="Grouped delay" value={cfg.delay} options={PROVIDER_DELAY_OPTIONS} onChange={(v) => set("delay", v)} />
          <ControlSelect label="Grouped close delay" value={cfg.closeDelay} options={PROVIDER_CLOSE_DELAY_OPTIONS} onChange={(v) => set("closeDelay", v)} />
          <ControlSelect label="Timeout (instant window)" value={cfg.timeout} options={PROVIDER_TIMEOUT_OPTIONS} onChange={(v) => set("timeout", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {cfg.enabled
              ? "Hover the first icon, wait for it to open, then sweep across the others — each neighbour opens with no wait. Turn the provider off to feel the difference."
              : "No provider: hover each icon in turn and every one of them makes you wait the full 300ms again. Turn it back on to group them."}{" "}
            The three knobs only apply while the provider wraps the region.
          </p>
          <CodeBlock code={buildProviderCode(cfg)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- REFERENCE · defaultOpen */

/** `defaultOpen` opens the tooltip once at mount and then hands it back to the user (hover
 *  away, Esc, or another tooltip opening dismisses it for good — unlike the controlled `open`
 *  every other Reference block uses). It only applies at mount, hence the remount button. */
function DefaultOpenExample() {
  const [nonce, setNonce] = React.useState(0);
  return (
    <div className="flex w-full items-center justify-center gap-3 py-16">
      <Tooltip key={nonce} defaultOpen side="top" content="Open at mount — dismiss it and it stays closed">
        <Button variant="secondary">defaultOpen</Button>
      </Tooltip>
      <Button variant="tertiary" size="sm" onClick={() => setNonce((n) => n + 1)}>
        Show again
      </Button>
    </div>
  );
}
