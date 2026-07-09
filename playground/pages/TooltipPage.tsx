import { Bold, CircleHelp, Info, Italic, Link2, Redo2, Underline, Undo2 } from "lucide-react";
import * as React from "react";

import { Button, Input, Tooltip, type TooltipAlign, type TooltipSide } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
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

/* ---------------------------------------------------------------- playground */

type Cfg = {
  side: TooltipSide;
  align: TooltipAlign;
  showArrow: boolean;
  disabled: boolean;
  content: string;
  description: string;
  delay: string;
  closeDelay: string;
};

function buildTooltipCode(c: Cfg): string {
  const triggerProps: string[] = [];
  if (c.delay !== "default") triggerProps.push(`delay={${c.delay}}`);
  if (c.closeDelay !== "default") triggerProps.push(`closeDelay={${c.closeDelay}}`);
  const triggerAttrs = triggerProps.length > 0 ? ` ${triggerProps.join(" ")}` : "";

  const contentProps: string[] = [];
  if (c.side !== "top") contentProps.push(`side="${c.side}"`);
  if (c.align !== "center") contentProps.push(`align="${c.align}"`);
  if (c.description) contentProps.push(`description="${c.description}"`);
  if (c.showArrow) contentProps.push("showArrow");
  const contentAttrs = contentProps.length > 0 ? ` ${contentProps.join(" ")}` : "";
  const rootAttrs = c.disabled ? " disabled" : "";
  const body = c.content || "Tooltip";

  return [
    `<Tooltip.Root${rootAttrs}>`,
    `  <Tooltip.Trigger${triggerAttrs} render={<Button variant="secondary">Hover me</Button>} />`,
    `  <Tooltip.Content${contentAttrs}>${body}</Tooltip.Content>`,
    `</Tooltip.Root>`,
  ].join("\n");
}

function TooltipPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    side: "top",
    align: "center",
    showArrow: false,
    disabled: false,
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

  // Pin the preview open with CONTROLLED `open` — Base UI coordinates tooltips
  // document-wide (opening one closes the others), and only a controlled root is
  // immune to that steal. Toggling `disabled` drops the pin so nothing ever opens.
  // (The delays only bite on a real hover; the preview is pinned open anyway.)
  const preview = (
    <Tooltip.Root
      key={`${cfg.side}|${cfg.align}|${cfg.showArrow}|${cfg.disabled}|${cfg.delay}|${cfg.closeDelay}`}
      open={cfg.disabled ? undefined : true}
      disabled={cfg.disabled}
    >
      <Tooltip.Trigger delay={delayMs} closeDelay={closeDelayMs} render={<Button variant="secondary">Hover me</Button>} />
      <Tooltip.Content side={cfg.side} align={cfg.align} showArrow={cfg.showArrow} description={cfg.description || undefined}>
        {cfg.content || "Tooltip"}
      </Tooltip.Content>
    </Tooltip.Root>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Tooltip playground</h3>
        <p className="text-sm text-fg-muted">
          Configure one tooltip and copy the code. The preview opens by default; toggle <code className="font-mono">disabled</code> and it never opens.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>

        <ControlPanel>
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

/* ---------------------------------------------------------------- states: controlled */

function ControlledDemo() {
  const [open, setOpen] = React.useState(false);
  return (
    // Controlled / observable: the hover-or-focus interaction still drives the
    // tooltip (Base UI fires onOpenChange), and we mirror that state into a live
    // readout. We drive the tooltip THROUGH its own trigger rather than a rival
    // button — an external toggle fighting Base UI's hover state can't reliably
    // hold the popup open, so this shows the real value of open/onOpenChange:
    // reading and reflecting the state.
    <div className="flex flex-wrap items-center gap-3" data-fidelity="controlled">
      <Tooltip.Root open={open} onOpenChange={setOpen}>
        <Tooltip.Trigger render={<Button variant="secondary">Hover or focus me</Button>} />
        <Tooltip.Content side="top">Its open state is mirrored in the badge →</Tooltip.Content>
      </Tooltip.Root>
      <span className="font-sans text-sm text-fg-muted">
        open state: <span className="font-medium text-fg tabular-nums">{open ? "true" : "false"}</span>
      </span>
    </div>
  );
}

const STATES_CODE = `{/* disabled — never opens, even on hover/focus */}
<Tooltip.Root disabled>
  <Tooltip.Trigger render={<Button variant="secondary">Disabled — no tooltip</Button>} />
  <Tooltip.Content>You will never see me</Tooltip.Content>
</Tooltip.Root>

{/* controlled / observable — hover/focus drives it via onOpenChange; the state is
    mirrored into a live readout */}
const [open, setOpen] = React.useState(false);

<Tooltip.Root open={open} onOpenChange={setOpen}>
  <Tooltip.Trigger render={<Button variant="secondary">Hover or focus me</Button>} />
  <Tooltip.Content side="top">Its open state is mirrored in the badge</Tooltip.Content>
</Tooltip.Root>
<span>open state: {open ? "true" : "false"}</span>

{/* keyboard focus — opens instantly on focus-visible, no delay */}
<Tooltip.Root>
  <Tooltip.Trigger render={<Button variant="secondary">Focus me (Tab)</Button>} />
  <Tooltip.Content>Opens instantly on keyboard focus</Tooltip.Content>
</Tooltip.Root>`;

/* ---------------------------------------------------------------- killer demo */

const EDITOR_TOOLBAR = [
  { label: "Bold", shortcut: "⌘B", icon: <Bold /> },
  { label: "Italic", shortcut: "⌘I", icon: <Italic /> },
  { label: "Underline", shortcut: "⌘U", icon: <Underline /> },
  { label: "Insert link", shortcut: "⌘K", icon: <Link2 /> },
  { label: "Undo", shortcut: "⌘Z", icon: <Undo2 /> },
] as const;

const EDITOR_TOOLBAR_CODE = `<Tooltip.Provider delay={300} closeDelay={100} timeout={400}>
  <div className="flex items-center gap-1 rounded-lg border border-border bg-bg p-1">
    <Tooltip.Root>
      <Tooltip.Trigger render={<Button variant="tertiary" iconOnly aria-label="Bold" leadingIcon={<Bold />} />} />
      <Tooltip.Content description="⌘B">Bold</Tooltip.Content>
    </Tooltip.Root>
    {/* … Italic ⌘I · Underline ⌘U · Insert link ⌘K · Undo ⌘Z … */}
    {/* Disabled buttons swallow pointer events — wrap in a focusable span. */}
    <Tooltip.Root>
      <Tooltip.Trigger
        render={<span tabIndex={0} className="inline-block rounded-md outline-ring focus-visible:outline-2 focus-visible:outline-offset-2" />}
      >
        <Button variant="tertiary" iconOnly aria-label="Redo" disabled className="pointer-events-none" leadingIcon={<Redo2 />} />
      </Tooltip.Trigger>
      <Tooltip.Content>Nothing to redo</Tooltip.Content>
    </Tooltip.Root>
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

      <TooltipPlayground />

      {/* ---- Killer demo: grouped instant tooltips over a realistic toolbar ---- */}
      <ExampleBlock
        title="Editor toolbar — grouped instant tooltips"
        description="Wrap a region in Tooltip.Provider (delay / closeDelay / timeout) and tooltips act as a group: hovering the first button waits 300ms, then sweeping across the toolbar opens each neighbor instantly — moving to an adjacent trigger within the 400ms timeout window skips the re-delay. Each tooltip pairs a title with a shortcut-hint description. The disabled Redo button still gets a tooltip via the focusable-wrapper technique."
        code={EDITOR_TOOLBAR_CODE}
      >
        <Tooltip.Provider delay={300} closeDelay={100} timeout={400}>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-bg p-1" data-fidelity="editor-toolbar">
            {EDITOR_TOOLBAR.map((t) => (
              <Tooltip.Root key={t.label}>
                <Tooltip.Trigger render={<Button variant="tertiary" iconOnly aria-label={t.label} leadingIcon={t.icon} />} />
                <Tooltip.Content description={t.shortcut}>{t.label}</Tooltip.Content>
              </Tooltip.Root>
            ))}
            <Tooltip.Root>
              <Tooltip.Trigger
                render={<span tabIndex={0} className="inline-block rounded-md outline-ring focus-visible:outline-2 focus-visible:outline-offset-2" />}
              >
                <Button variant="tertiary" iconOnly aria-label="Redo" disabled className="pointer-events-none" leadingIcon={<Redo2 />} />
              </Tooltip.Trigger>
              <Tooltip.Content>Nothing to redo</Tooltip.Content>
            </Tooltip.Root>
          </div>
        </Tooltip.Provider>
      </ExampleBlock>

      {/* ---- Placement: UUI's full 8-placement set, each open by default ---- */}
      <ExampleBlock
        hero
        title="Placement"
        description="side (top / right / bottom / left) × align (start / center / end) — UUI's eight placements. Corner alignments carry UUI's 12px outward balance offset so the trigger sits slightly inside the popup edge. Base UI auto-flips on collision. Each shown open."
        align="center"
      >
        <div className="grid w-full max-w-2xl grid-cols-3 place-items-center gap-x-12 gap-y-20 px-8 py-16">
          {PLACEMENTS.slice(0, 3).map((p) => (
            <div key={placementLabel(p)} data-fidelity={placementLabel(p)}>
              <Tooltip.Root open>
                <Tooltip.Trigger render={<Button variant="secondary">{placementLabel(p)}</Button>} />
                <Tooltip.Content side={p.side} align={p.align}>
                  Tooltip · {placementLabel(p)}
                </Tooltip.Content>
              </Tooltip.Root>
            </div>
          ))}
          <div data-fidelity="left">
            <Tooltip.Root open>
              <Tooltip.Trigger render={<Button variant="secondary">left</Button>} />
              <Tooltip.Content side="left">Tooltip · left</Tooltip.Content>
            </Tooltip.Root>
          </div>
          <div aria-hidden="true" />
          <div data-fidelity="right">
            <Tooltip.Root open>
              <Tooltip.Trigger render={<Button variant="secondary">right</Button>} />
              <Tooltip.Content side="right">Tooltip · right</Tooltip.Content>
            </Tooltip.Root>
          </div>
          {PLACEMENTS.slice(5).map((p) => (
            <div key={placementLabel(p)} data-fidelity={placementLabel(p)}>
              <Tooltip.Root open>
                <Tooltip.Trigger render={<Button variant="secondary">{placementLabel(p)}</Button>} />
                <Tooltip.Content side={p.side} align={p.align}>
                  Tooltip · {placementLabel(p)}
                </Tooltip.Content>
              </Tooltip.Root>
            </div>
          ))}
        </div>
      </ExampleBlock>

      {/* ---- Arrow ---- */}
      <ExampleBlock
        title="Arrow"
        description="The canonical UUI tooltip is arrowless — showArrow defaults to false. Opt in with showArrow for the small dark pointer toward the trigger."
        align="center"
      >
        <div className="flex w-full flex-wrap items-center justify-center gap-x-16 gap-y-12 py-12">
          <div data-fidelity="no-arrow">
            <Tooltip.Root open>
              <Tooltip.Trigger render={<Button variant="secondary">Default</Button>} />
              <Tooltip.Content side="top">No arrow (default)</Tooltip.Content>
            </Tooltip.Root>
          </div>
          <div data-fidelity="with-arrow">
            <Tooltip.Root open>
              <Tooltip.Trigger render={<Button variant="secondary">With arrow</Button>} />
              <Tooltip.Content side="top" showArrow>
                showArrow
              </Tooltip.Content>
            </Tooltip.Root>
          </div>
        </div>
      </ExampleBlock>

      {/* ---- Title + supporting text (two-line) ---- */}
      <ExampleBlock
        title="With supporting text"
        description="Pass description for UUI's two-line tooltip — a semibold title over a muted supporting line, with taller padding (py-3 instead of py-2)."
        align="center"
      >
        <div className="flex w-full items-center justify-center py-16" data-fidelity="supporting">
          <Tooltip.Root open>
            <Tooltip.Trigger render={<Button variant="secondary">Title + description</Button>} />
            <Tooltip.Content side="top" description="This is a supporting text that explains the title in a little more detail.">
              Tooltip title
            </Tooltip.Content>
          </Tooltip.Root>
        </div>
      </ExampleBlock>

      {/* ---- Triggers ---- */}
      <ExampleBlock
        title="Triggers"
        description="Attach the tooltip to any focusable element via the Trigger render prop. UUI's canonical trigger is the quaternary help-circle icon; disabled buttons swallow pointer events, so wrap them in a focusable span (with pointer-events-none on the button) to keep their tooltip reachable."
      >
        <div className="flex flex-wrap items-center gap-6">
          <div data-fidelity="help-icon">
            <Tooltip.Root>
              <Tooltip.Trigger
                render={
                  <button
                    type="button"
                    aria-label="Help"
                    className="flex cursor-pointer rounded-full text-fg-quaternary outline-ring transition duration-100 ease-linear hover:text-fg-quaternary-hover focus-visible:outline-2 focus-visible:outline-offset-2"
                  />
                }
              >
                <CircleHelp className="size-4 stroke-[2.25px]" aria-hidden="true" />
              </Tooltip.Trigger>
              <Tooltip.Content description="Used to authenticate requests from your server.">What is an API key?</Tooltip.Content>
            </Tooltip.Root>
          </div>

          <Tooltip.Root>
            <Tooltip.Trigger render={<Button variant="secondary">Settings</Button>} />
            <Tooltip.Content>Open settings</Tooltip.Content>
          </Tooltip.Root>

          <Tooltip.Root>
            <Tooltip.Trigger render={<Button variant="tertiary" iconOnly aria-label="More information" leadingIcon={<Info />} />} />
            <Tooltip.Content>More information</Tooltip.Content>
          </Tooltip.Root>

          <p className="text-sm text-fg-muted">
            Your{" "}
            <Tooltip.Root>
              <Tooltip.Trigger
                render={
                  <button
                    type="button"
                    className="cursor-help rounded-xs font-medium text-fg underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    API key
                  </button>
                }
              />
              <Tooltip.Content>A secret token used to authenticate requests</Tooltip.Content>
            </Tooltip.Root>{" "}
            is required.
          </p>

          <div data-fidelity="disabled-trigger">
            <Tooltip.Root>
              <Tooltip.Trigger
                render={<span tabIndex={0} className="inline-block rounded-md outline-ring focus-visible:outline-2 focus-visible:outline-offset-2" />}
              >
                <Button disabled className="pointer-events-none">
                  Publish
                </Button>
              </Tooltip.Trigger>
              <Tooltip.Content description="Add at least one section before publishing.">Publishing unavailable</Tooltip.Content>
            </Tooltip.Root>
          </div>
        </div>
      </ExampleBlock>

      {/* ---- Delays (per-trigger) ---- */}
      <ExampleBlock
        title="Delays"
        description="Per-trigger timing on Tooltip.Trigger: delay (hover wait before opening — defaults to UUI's 300ms) and closeDelay (linger after the pointer leaves — defaults to 0). For a whole region, set them once on Tooltip.Provider instead (see the editor toolbar above)."
      >
        <div className="flex flex-wrap items-center gap-4">
          <Tooltip.Root>
            <Tooltip.Trigger delay={0} render={<Button variant="secondary">Instant</Button>} />
            <Tooltip.Content>delay=&#123;0&#125;</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger render={<Button variant="secondary">Default (300ms)</Button>} />
            <Tooltip.Content>Opens after 300ms — the UUI default</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger delay={1000} render={<Button variant="secondary">Slow (1s)</Button>} />
            <Tooltip.Content>delay=&#123;1000&#125;</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger closeDelay={500} render={<Button variant="secondary">Lingers on leave</Button>} />
            <Tooltip.Content>closeDelay=&#123;500&#125; — stays half a second after the pointer leaves</Tooltip.Content>
          </Tooltip.Root>
        </div>
      </ExampleBlock>

      {/* ---- States ---- */}
      <ExampleBlock
        title="States"
        description="disabled on the Root never opens — even on hover or focus. open + onOpenChange make it controlled: hover or focus drives the tooltip and the live open state is mirrored into the readout beside it. Keyboard focus opens tooltips immediately: click the first button below, then Tab across its neighbors."
        code={STATES_CODE}
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-4">
            <div data-fidelity="disabled">
              <Tooltip.Root disabled>
                <Tooltip.Trigger render={<Button variant="secondary">Disabled — no tooltip</Button>} />
                <Tooltip.Content>You will never see me</Tooltip.Content>
              </Tooltip.Root>
            </div>
            <Tooltip.Root>
              <Tooltip.Trigger render={<Button variant="secondary">Enabled — hover me</Button>} />
              <Tooltip.Content>This one opens on hover</Tooltip.Content>
            </Tooltip.Root>
          </div>

          <ControlledDemo />

          <div className="flex flex-wrap items-center gap-4" data-fidelity="keyboard-focus">
            <Tooltip.Root>
              <Tooltip.Trigger render={<Button variant="secondary">Focus me (Tab)</Button>} />
              <Tooltip.Content>Opens instantly on keyboard focus</Tooltip.Content>
            </Tooltip.Root>
            <Tooltip.Root>
              <Tooltip.Trigger render={<Button variant="secondary">Then Tab here</Button>} />
              <Tooltip.Content>Focus-visible ring + tooltip, no delay</Tooltip.Content>
            </Tooltip.Root>
          </div>
        </div>
      </ExampleBlock>

      {/* ---- In a form (FieldFrame composition) ---- */}
      <ExampleBlock
        title="In a form"
        description="Field controls consume this exact component: the label's help-circle (tooltip + tooltipDescription on Input, Select, …) renders Tooltip.Content with the title + description slots."
        code={`<Input label="API key" required tooltip="Keep this secret" tooltipDescription="Rotates every 90 days." placeholder="sk-live-…" />`}
      >
        <div className="w-80" data-fidelity="in-a-form">
          <Input label="API key" required tooltip="Keep this secret" tooltipDescription="Rotates every 90 days." placeholder="sk-live-…" />
        </div>
      </ExampleBlock>

      {/* ---- Edge cases ---- */}
      <ExampleBlock
        title="Edge cases"
        description="Content longer than max-w-xs wraps onto multiple lines; unbroken tokens need break-all to wrap; className is layout-only — e.g. max-w-sm widens the wrap width."
        align="center"
      >
        {/* Always-open bottom tooltips: one column each (gap-28 ≈ tooltip height
            + arrow) and generous bottom padding so nothing overlaps or clips. */}
        <div className="flex w-full flex-col items-center gap-28 pt-6 pb-28">
          <div data-fidelity="long-text">
            <Tooltip.Root open>
              <Tooltip.Trigger render={<Button variant="secondary">Long hint</Button>} />
              <Tooltip.Content side="bottom">
                This tooltip holds a longer sentence, so it wraps onto several lines once it reaches its maximum width.
              </Tooltip.Content>
            </Tooltip.Root>
          </div>
          <div data-fidelity="unbroken-token">
            <Tooltip.Root open>
              <Tooltip.Trigger render={<Button variant="secondary">Unbroken token</Button>} />
              <Tooltip.Content side="bottom" className="break-all" description="sk_live_51JXk2hFqT9v0aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789abcd">
                Secret key
              </Tooltip.Content>
            </Tooltip.Root>
          </div>
          <div data-fidelity="wider-max-w">
            <Tooltip.Root open>
              <Tooltip.Trigger render={<Button variant="secondary">Wider (max-w-sm)</Button>} />
              <Tooltip.Content side="bottom" className="max-w-sm">
                className=&quot;max-w-sm&quot; widens the wrap width for this longer single-line-ish hint.
              </Tooltip.Content>
            </Tooltip.Root>
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
