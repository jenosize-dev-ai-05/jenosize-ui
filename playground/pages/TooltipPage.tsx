import { Bold, CircleHelp, Info, Italic, Link2, Redo2, Settings, Trash2, Underline, Undo2 } from "lucide-react";
import * as React from "react";

import { Button, Input, Tooltip, type TooltipAlign, type TooltipSide } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

const SIDES = ["top", "right", "bottom", "left"] as const;
const ALIGNS = ["start", "center", "end"] as const;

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

function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/* Shared shell so every behavioral story reads as ONE thing: a live preview + the controls
 * that drive it (+ an optional note/code). Mirrors AvatarPage's StoryPlayground. */
function StoryPlayground({
  title,
  description,
  preview,
  controls,
  footer,
  previewClassName,
}: {
  title: string;
  description: React.ReactNode;
  preview: React.ReactNode;
  controls: React.ReactNode;
  footer?: React.ReactNode;
  previewClassName?: string;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className={`flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg ${previewClassName ?? ""}`}>{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/* ---------------------------------------------------------------- kitchen-sink playground */

type Cfg = {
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
  if (c.side !== "top") props.push(`side="${c.side}"`);
  if (c.align !== "center") props.push(`align="${c.align}"`);
  if (c.description) props.push(`description="${c.description}"`);
  if (c.showArrow) props.push("showArrow");
  if (c.delay !== "default") props.push(`delay={${c.delay}}`);
  if (c.closeDelay !== "default") props.push(`closeDelay={${c.closeDelay}}`);
  if (c.disabled) props.push("disabled");
  props.push(jsxStringAttr("content", c.content || "Tooltip"));

  return [`<Tooltip ${props.join(" ")}>`, `  <Button variant="secondary">Hover me</Button>`, `</Tooltip>`].join("\n");
}

function TooltipPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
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
      key={`${cfg.side}|${cfg.align}|${cfg.showArrow}|${cfg.disabled}|${cfg.pin}|${cfg.delay}|${cfg.closeDelay}`}
      open={openProp}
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
        <h3 className="text-lg font-semibold text-fg">Tooltip playground</h3>
        <p className="text-sm text-fg-muted">
          Configure one tooltip and copy the code. <strong>Always show</strong> pins it open for inspection; turn it off to drive it by real hover/focus — the
          only way the <code className="font-mono">delay</code> knobs show their effect. <code className="font-mono">Disabled</code> never opens.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>

        <ControlPanel>
          <ControlToggle label="Always show (pin open)" checked={cfg.pin} onChange={(v) => set("pin", v)} />
          <ControlSelect label="Side" value={cfg.side} options={SIDES} onChange={(v) => set("side", v)} />
          <ControlSelect label="Align" value={cfg.align} options={ALIGNS} onChange={(v) => set("align", v)} />
          <ControlTextInput label="Title" value={cfg.content} onChange={(v) => set("content", v)} />
          <ControlTextInput label="Description" value={cfg.description} onChange={(v) => set("description", v)} placeholder="Optional supporting text" />
          <ControlSelect label="Open delay" value={cfg.delay} options={DELAY_OPTIONS} onChange={(v) => set("delay", v)} />
          <ControlSelect label="Close delay" value={cfg.closeDelay} options={CLOSE_DELAY_OPTIONS} onChange={(v) => set("closeDelay", v)} />
          <ControlToggle label="Show arrow" checked={cfg.showArrow} onChange={(v) => set("showArrow", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildTooltipCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- STORY · truncated label */

const TRUNCATE_NAMES = ["Untitled UI Design System — Foundations", "Q3 Growth & Retention Working Group", "photosynthesis-field-notes-final-v3.pdf"] as const;

function buildTruncatedLabelCode(name: string, width: "narrow" | "wide"): string {
  return [
    `<div className="flex ${width === "narrow" ? "w-56" : "w-full"} items-center gap-3 rounded-lg border border-border bg-bg px-3 py-2">`,
    `  <Tooltip side="top" ${jsxStringAttr("content", name)}>`,
    `    <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-medium text-fg">`,
    `      ${name}`,
    `    </button>`,
    `  </Tooltip>`,
    `  <Button variant="tertiary" size="sm" iconOnly aria-label="Delete" leadingIcon={<Trash2 />} />`,
    `</div>`,
  ].join("\n");
}

/** A file/label row whose text is clipped with an ellipsis; the full string lives in the
 *  tooltip. The single most common real reason to reach for a tooltip. */
function TruncatedLabelStory() {
  const [name, setName] = React.useState<string>(TRUNCATE_NAMES[0]);
  const [width, setWidth] = React.useState<"narrow" | "wide">("narrow");

  const row = (
    <div className={`flex items-center gap-3 rounded-lg border border-border bg-bg px-3 py-2 ${width === "narrow" ? "w-56" : "w-full"}`}>
      <Tooltip side="top" content={name}>
        <button
          type="button"
          className="min-w-0 flex-1 cursor-default truncate text-left text-sm font-medium text-fg outline-none focus-visible:rounded-xs focus-visible:ring-2 focus-visible:ring-ring"
        >
          {name}
        </button>
      </Tooltip>
      <Button variant="tertiary" size="sm" iconOnly aria-label="Delete" leadingIcon={<Trash2 />} />
    </div>
  );

  return (
    <StoryPlayground
      title="Truncated label → full text on hover"
      description={
        <>
          A label clipped by <code className="rounded bg-bg-muted px-1 text-xs">truncate</code> is unreadable — attach the full string to a tooltip so hover (or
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
          <p className="text-sm text-fg-muted">Hover the clipped text, or Tab to it — the tooltip carries the part the ellipsis hides.</p>
          <CodeBlock code={buildTruncatedLabelCode(name, width)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- STORY · icon-button toolbar */

const EDITOR_TOOLBAR = [
  { label: "Bold", shortcut: "⌘B", icon: <Bold /> },
  { label: "Italic", shortcut: "⌘I", icon: <Italic /> },
  { label: "Underline", shortcut: "⌘U", icon: <Underline /> },
  { label: "Insert link", shortcut: "⌘K", icon: <Link2 /> },
  { label: "Undo", shortcut: "⌘Z", icon: <Undo2 /> },
] as const;

const EDITOR_TOOLBAR_CODE = `<Tooltip.Provider delay={300} closeDelay={100} timeout={400}>
  <div className="flex items-center gap-1 rounded-lg border border-border bg-bg p-1">
    <Tooltip content="Bold" description="⌘B">
      <Button variant="tertiary" iconOnly aria-label="Bold" leadingIcon={<Bold />} />
    </Tooltip>
    {/* … Italic ⌘I · Underline ⌘U · Insert link ⌘K · Undo ⌘Z … */}
    {/* Disabled buttons swallow pointer events — wrap in a focusable span. */}
    <Tooltip content="Nothing to redo">
      <span tabIndex={0} className="inline-block rounded-md outline-ring focus-visible:outline-2 focus-visible:outline-offset-2">
        <Button variant="tertiary" iconOnly aria-label="Redo" disabled className="pointer-events-none" leadingIcon={<Redo2 />} />
      </span>
    </Tooltip>
  </div>
</Tooltip.Provider>`;

/* ---------------------------------------------------------------- page */

export function TooltipPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tooltip"
        description="A small, text-only hint shown on hover or keyboard focus of a trigger. Dark inverse surface with an optional title + supporting line, eight placements (side × align), an optional pointer arrow, and a tunable (per-trigger or grouped) open delay — behavior and a11y from Base UI, visuals fixed by us."
        importLine={'import { Tooltip } from "jenosizeui"'}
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
          <div className="flex items-center gap-1 rounded-lg border border-border bg-bg p-1" data-fidelity="editor-toolbar">
            {EDITOR_TOOLBAR.map((t) => (
              <Tooltip key={t.label} content={t.label} description={t.shortcut}>
                <Button variant="tertiary" iconOnly aria-label={t.label} leadingIcon={t.icon} />
              </Tooltip>
            ))}
            <Tooltip content="Nothing to redo">
              <span tabIndex={0} className="inline-block rounded-md outline-ring focus-visible:outline-2 focus-visible:outline-offset-2">
                <Button variant="tertiary" iconOnly aria-label="Redo" disabled className="pointer-events-none" leadingIcon={<Redo2 />} />
              </span>
            </Tooltip>
          </div>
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
        <div className="w-80" data-fidelity="help-circle-field">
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

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every placement, the arrow, the two-line variant, and the delay knobs. Coverage lives here so the stories above stay focused. Each tooltip is pinned open."
      />

      <ExampleBlock
        hero
        title="Placement"
        description="side (top / right / bottom / left) × align (start / center / end) — UUI's eight placements. Corner alignments carry UUI's 12px outward balance offset so the trigger sits slightly inside the popup edge. Base UI auto-flips on collision. Each shown open."
        align="center"
      >
        <div className="grid w-full max-w-2xl grid-cols-3 place-items-center gap-x-12 gap-y-20 px-8 py-16">
          {PLACEMENTS.slice(0, 3).map((p) => (
            <div key={placementLabel(p)} data-fidelity={placementLabel(p)}>
              <Tooltip open side={p.side} align={p.align} content={`Tooltip · ${placementLabel(p)}`}>
                <Button variant="secondary">{placementLabel(p)}</Button>
              </Tooltip>
            </div>
          ))}
          <div data-fidelity="left">
            <Tooltip open side="left" content="Tooltip · left">
              <Button variant="secondary">left</Button>
            </Tooltip>
          </div>
          <div aria-hidden="true" />
          <div data-fidelity="right">
            <Tooltip open side="right" content="Tooltip · right">
              <Button variant="secondary">right</Button>
            </Tooltip>
          </div>
          {PLACEMENTS.slice(5).map((p) => (
            <div key={placementLabel(p)} data-fidelity={placementLabel(p)}>
              <Tooltip open side={p.side} align={p.align} content={`Tooltip · ${placementLabel(p)}`}>
                <Button variant="secondary">{placementLabel(p)}</Button>
              </Tooltip>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Arrow"
        description="The canonical UUI tooltip is arrowless — showArrow defaults to false. Opt in with showArrow for the small dark pointer toward the trigger."
        align="center"
      >
        <div className="flex w-full flex-wrap items-center justify-center gap-x-16 gap-y-12 py-12">
          <div data-fidelity="no-arrow">
            <Tooltip open side="top" content="No arrow (default)">
              <Button variant="secondary">Default</Button>
            </Tooltip>
          </div>
          <div data-fidelity="with-arrow">
            <Tooltip open side="top" showArrow content="showArrow">
              <Button variant="secondary">With arrow</Button>
            </Tooltip>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With supporting text"
        description="Pass description for UUI's two-line tooltip — a semibold title over a muted supporting line, with taller padding (py-3 instead of py-2)."
        align="center"
      >
        <div className="flex w-full items-center justify-center py-16" data-fidelity="supporting">
          <Tooltip open side="top" description="This is a supporting text that explains the title in a little more detail." content="Tooltip title">
            <Button variant="secondary">Title + description</Button>
          </Tooltip>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Delays"
        description="Per-trigger timing on Tooltip: delay (hover wait before opening — defaults to UUI's 300ms) and closeDelay (linger after the pointer leaves — defaults to 0). For a whole region, set them once on Tooltip.Provider instead (see the icon-button toolbar above). These respond to real hover — the delay is the point."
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
      >
        <div className="flex flex-wrap items-center gap-6">
          <div data-fidelity="help-icon">
            <Tooltip content="What is an API key?" description="Used to authenticate requests from your server.">
              <button
                type="button"
                aria-label="Help"
                className="flex cursor-pointer rounded-full text-fg-quaternary outline-ring transition duration-100 ease-linear hover:text-fg-quaternary-hover focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <CircleHelp className="size-4 stroke-[2.25px]" aria-hidden="true" />
              </button>
            </Tooltip>
          </div>

          <Tooltip content="Open settings">
            <Button variant="secondary" leadingIcon={<Settings />}>
              Settings
            </Button>
          </Tooltip>

          <Tooltip content="More information">
            <Button variant="tertiary" iconOnly aria-label="More information" leadingIcon={<Info />} />
          </Tooltip>

          <p className="text-sm text-fg-muted">
            Your{" "}
            <Tooltip content="A secret token used to authenticate requests">
              <button
                type="button"
                className="cursor-help rounded-xs font-medium text-fg underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
        Past <code className="rounded bg-bg-muted px-1 text-xs">max-w-xs</code> the text wraps onto multiple lines — no truncation, the whole hint stays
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
        An unbroken token has no spaces to wrap at — add <code className="rounded bg-bg-muted px-1 text-xs">break-all</code> via className so it breaks
        mid-string instead of overflowing.
      </>
    ),
  },
  wide: {
    title: 'className="max-w-sm" widens the wrap width for this longer single-line-ish hint before it needs to break.',
    className: "max-w-sm",
    note: (
      <>
        className is layout-only — <code className="rounded bg-bg-muted px-1 text-xs">max-w-sm</code> widens the wrap point without touching the surface or
        type.
      </>
    ),
  },
};

function buildOverflowCode(scenario: OverflowScenario): string {
  const body = OVERFLOW_BODY[scenario];
  const props: string[] = ["open", `side="bottom"`];
  if (body.description) props.push(`description="${body.description}"`);
  if (body.className) props.push(`className="${body.className}"`);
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
      previewClassName="pt-24 pb-6"
      preview={
        <Tooltip key={scenario} open side="bottom" description={body.description} className={body.className} content={body.title}>
          <Button variant="secondary">Trigger</Button>
        </Tooltip>
      }
      controls={<ControlSelect label="Content" value={scenario} options={OVERFLOW_OPTIONS} onChange={setScenario} />}
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{body.note}</p>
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
          <span className="font-sans text-sm text-fg-muted">
            open state: <span className="font-medium text-fg tabular-nums">{open ? "true" : "false"}</span>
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
          <p className="text-sm text-fg-muted">{INTERACTION_NOTE[mode]}</p>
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
          <code className="rounded bg-bg-muted px-1 text-xs">collisionBoundary</code>.
        </>
      }
      preview={
        <div ref={boxRef} className={`relative flex size-full min-h-[260px] rounded-md border border-dashed border-border-strong p-3 ${active.place}`}>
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
          <p className="text-sm text-fg-muted">
            The tooltip requests <code className="rounded bg-bg-muted px-1 text-xs">side=&quot;{active.side}&quot;</code>, but the dashed box leaves no room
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
      A native <code className="rounded bg-bg-muted px-1 text-xs">disabled</code> button emits no pointer or focus events, so the tooltip never opens — the “why
      is this off?” hint is exactly what the user can't reach. Broken.
    </>
  ),
  wrapped: (
    <>
      Wrap the disabled button in a focusable <code className="rounded bg-bg-muted px-1 text-xs">span</code> (
      <code className="rounded bg-bg-muted px-1 text-xs">tabIndex=0</code>) and use that as the trigger, with{" "}
      <code className="rounded bg-bg-muted px-1 text-xs">pointer-events-none</code> on the button so hover reaches the span. Now the reason surfaces on hover
      and focus.
    </>
  ),
};

const DISABLED_CODE: Record<DisabledApproach, string> = {
  naive: `{/* ✗ disabled button swallows hover + focus — tooltip never opens */}
<Tooltip content="Add at least one section before publishing.">
  <Button disabled>Publish</Button>
</Tooltip>`,
  wrapped: `{/* ✓ focusable wrapper keeps the tooltip reachable */}
<Tooltip content="Publishing unavailable" description="Add at least one section before publishing.">
  <span tabIndex={0} className="inline-block rounded-md outline-ring focus-visible:outline-2 focus-visible:outline-offset-2">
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
        <div data-fidelity={`disabled-${approach}`}>
          {approach === "naive" ? (
            <Tooltip content="Publishing unavailable" description="Add at least one section before publishing.">
              <Button disabled>Publish</Button>
            </Tooltip>
          ) : (
            <Tooltip content="Publishing unavailable" description="Add at least one section before publishing.">
              <span tabIndex={0} className="inline-block rounded-md outline-ring focus-visible:outline-2 focus-visible:outline-offset-2">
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
          <p className="text-sm text-fg-muted">{DISABLED_NOTE[approach]}</p>
          <CodeBlock code={DISABLED_CODE[approach]} />
        </div>
      }
    />
  );
}
