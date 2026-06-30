import { Bold, Info, Italic, Link2, Underline } from "lucide-react";
import * as React from "react";

import { Button, Tooltip, type TooltipSide } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

const SIDES = ["top", "right", "bottom", "left"] as const;

/** Order the side demos so the horizontal tooltips (`left`/`right`) sit on the
 *  outer edges and the vertical ones (`top`/`bottom`) sit in the middle — that
 *  way the four open-by-default popups never collide with each other. */
const SIDE_DEMO_ORDER = ["left", "top", "bottom", "right"] as const;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const TOOLBAR = [
  { label: "Bold", icon: <Bold /> },
  { label: "Italic", icon: <Italic /> },
  { label: "Underline", icon: <Underline /> },
  { label: "Insert link", icon: <Link2 /> },
] as const;

/* ---------------------------------------------------------------- playground */

type Cfg = {
  side: TooltipSide;
  showArrow: boolean;
  disabled: boolean;
  content: string;
};

function buildTooltipCode(c: Cfg): string {
  const contentProps: string[] = [];
  if (c.side !== "top") contentProps.push(`side="${c.side}"`);
  if (!c.showArrow) contentProps.push("showArrow={false}");
  const contentAttrs = contentProps.length > 0 ? ` ${contentProps.join(" ")}` : "";
  const rootAttrs = c.disabled ? " disabled" : "";
  const body = c.content || "Tooltip";

  return [
    `<Tooltip.Root${rootAttrs}>`,
    `  <Tooltip.Trigger render={<Button variant="secondary">Hover me</Button>} />`,
    `  <Tooltip.Content${contentAttrs}>${body}</Tooltip.Content>`,
    `</Tooltip.Root>`,
  ].join("\n");
}

function TooltipPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    side: "top",
    showArrow: true,
    disabled: false,
    content: "This is a tooltip",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  // Re-mount on structural changes so `defaultOpen` re-applies and the popup is
  // visible without hovering. Content edits update the live popup in place.
  const preview = (
    <Tooltip.Root key={`${cfg.side}|${cfg.showArrow}|${cfg.disabled}`} defaultOpen disabled={cfg.disabled}>
      <Tooltip.Trigger render={<Button variant="secondary">Hover me</Button>} />
      <Tooltip.Content side={cfg.side} showArrow={cfg.showArrow}>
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
        <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>

        <ControlPanel>
          <ControlSelect label="Side" value={cfg.side} options={SIDES} onChange={(v) => set("side", v)} />
          <ControlTextInput label="Content" value={cfg.content} onChange={(v) => set("content", v)} />
          <ControlToggle label="Show arrow" checked={cfg.showArrow} onChange={(v) => set("showArrow", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildTooltipCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function TooltipPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tooltip"
        description="A small, text-only hint shown on hover or keyboard focus of a trigger. Dark inverse surface with an optional pointer arrow, four placements, and a grouped open delay — behavior and a11y from Base UI, visuals fixed by us."
        importLine={'import { Tooltip } from "jenosizeui"'}
      />

      <TooltipPlayground />

      {/* ---- Sides: each open by default so the dark popup + arrow are visible ---- */}
      <ExampleBlock
        title="Sides"
        description="Preferred placement via the side prop — top (default), right, bottom, left. Base UI auto-flips on collision. Each shown open."
        align="center"
      >
        <div className="flex w-full flex-wrap items-center justify-center gap-x-16 gap-y-12 py-12">
          {SIDE_DEMO_ORDER.map((side) => (
            <div key={side} data-fidelity={side}>
              <Tooltip.Root defaultOpen>
                <Tooltip.Trigger render={<Button variant="secondary">{cap(side)}</Button>} />
                <Tooltip.Content side={side}>{cap(side)} tooltip</Tooltip.Content>
              </Tooltip.Root>
            </div>
          ))}
        </div>
      </ExampleBlock>

      {/* ---- Arrow on / off ---- */}
      <ExampleBlock title="With / without arrow" description="showArrow toggles the pointer arrow. Defaults to true." align="center">
        <div className="flex w-full flex-wrap items-center justify-center gap-x-16 gap-y-12 py-12">
          <div data-fidelity="with-arrow">
            <Tooltip.Root defaultOpen>
              <Tooltip.Trigger render={<Button variant="secondary">With arrow</Button>} />
              <Tooltip.Content side="top">Default — showArrow</Tooltip.Content>
            </Tooltip.Root>
          </div>
          <div data-fidelity="no-arrow">
            <Tooltip.Root defaultOpen>
              <Tooltip.Trigger render={<Button variant="secondary">No arrow</Button>} />
              <Tooltip.Content side="top" showArrow={false}>
                showArrow=&#123;false&#125;
              </Tooltip.Content>
            </Tooltip.Root>
          </div>
        </div>
      </ExampleBlock>

      {/* ---- Disabled ---- */}
      <ExampleBlock
        title="Disabled"
        description="With disabled on the Root the tooltip never opens — even on hover or focus. Compare the enabled trigger beside it."
      >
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
      </ExampleBlock>

      {/* ---- Different triggers (hover-driven) ---- */}
      <ExampleBlock
        title="On different triggers"
        description="Attach the tooltip to any focusable element via the Trigger render prop — a text button, an icon-only button, or an inline term. Hover or focus each."
      >
        <div className="flex flex-wrap items-center gap-6">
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
        </div>
      </ExampleBlock>

      {/* ---- Long text wrap ---- */}
      <ExampleBlock
        title="Long text wrap"
        description="Content longer than the max width wraps onto multiple lines (text-only — keep it short in practice)."
        align="center"
      >
        <div className="flex w-full items-center justify-center py-16" data-fidelity="long-text">
          <Tooltip.Root defaultOpen>
            <Tooltip.Trigger render={<Button variant="secondary">Long hint</Button>} />
            <Tooltip.Content side="bottom">
              This tooltip holds a longer sentence, so it wraps onto several lines once it reaches its maximum width.
            </Tooltip.Content>
          </Tooltip.Root>
        </div>
      </ExampleBlock>

      {/* ---- Grouped delay via Provider (hover-driven) ---- */}
      <ExampleBlock
        title="Grouped delay (Provider)"
        description="Wrap a region in Tooltip.Provider so adjacent tooltips share the open delay — the first waits, then moving between triggers opens the rest instantly. Hover across the toolbar."
      >
        <Tooltip.Provider>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-bg p-1">
            {TOOLBAR.map((t) => (
              <Tooltip.Root key={t.label}>
                <Tooltip.Trigger render={<Button variant="tertiary" iconOnly aria-label={t.label} leadingIcon={t.icon} />} />
                <Tooltip.Content>{t.label}</Tooltip.Content>
              </Tooltip.Root>
            ))}
          </div>
        </Tooltip.Provider>
      </ExampleBlock>
    </div>
  );
}
