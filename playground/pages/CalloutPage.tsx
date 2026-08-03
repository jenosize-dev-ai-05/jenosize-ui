import { AlertCircle, Inbox } from "lucide-react";
import * as React from "react";

import { Callout, type CalloutSize, type SemanticColor } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

const TONES: SemanticColor[] = ["neutral", "brand", "success", "warning", "error", "info"];
const SIZES: CalloutSize[] = ["sm", "md", "lg"];

function buildCalloutCode(state: { tone: SemanticColor; size: CalloutSize; title: string; description: string; icon: boolean; actions: boolean }) {
  const lines = ["<Callout"];
  if (state.tone !== "neutral") lines.push(`  tone="${state.tone}"`);
  if (state.size !== "md") lines.push(`  size="${state.size}"`);
  if (state.icon) lines.push("  icon={<Inbox />}");
  lines.push(`  title="${state.title}"`);
  if (state.description) lines.push(`  description="${state.description}"`);
  if (state.actions) lines.push(`  actions={[{ label: "Refresh", onClick: () => {}, variant: "primary" }]}`);
  lines.push("/>");
  return lines.join("\n");
}

export function CalloutPage() {
  const [tone, setTone] = React.useState<SemanticColor>("neutral");
  const [size, setSize] = React.useState<CalloutSize>("md");
  const [title, setTitle] = React.useState("No approvals waiting");
  const [description, setDescription] = React.useState("New requests will show up here.");
  const [icon, setIcon] = React.useState(true);
  const [actions, setActions] = React.useState(true);

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Callout"
        description="The full-panel state block — the final, intended UI for a region with no content. One shape covers no-results, no-data-yet onboarding, request-failed and offline."
        importLine='import { Callout } from "jenosizeui"'
      />

      {/* ── 1. kitchen sink ─────────────────────────────────────────────────── */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-fg">Playground</h2>
          <p className="text-sm text-fg-muted">Every prop, live.</p>
        </div>
        <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-h-[280px] items-center justify-center rounded-lg border border-border bg-bg">
            <Callout
              tone={tone}
              size={size}
              icon={icon ? <Inbox /> : undefined}
              title={title}
              description={description || undefined}
              actions={actions ? [{ label: "Refresh", onClick: () => {}, variant: "primary" }] : undefined}
            />
          </div>
          <ControlPanel>
            <ControlSelect label="Tone" value={tone} options={TONES} onChange={setTone} />
            <ControlSelect label="Size" value={size} options={SIZES} onChange={setSize} />
            <ControlTextInput label="Title" value={title} onChange={setTitle} />
            <ControlTextInput label="Description" value={description} onChange={setDescription} />
            <ControlToggle label="Icon" checked={icon} onChange={setIcon} />
            <ControlToggle label="Actions" checked={actions} onChange={setActions} />
          </ControlPanel>
        </div>
        <CodeBlock code={buildCalloutCode({ tone, size, title, description, icon, actions })} />
      </section>

      {/* ── 2. stories ──────────────────────────────────────────────────────── */}
      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-fg">The four situations</h2>
          <p className="text-sm text-fg-muted">They look alike and read differently. One component, a tone, and honest copy — not four components.</p>
        </div>

        <ExampleBlock
          hero
          title="Empty vs. filtered-to-empty"
          description="A table with no data and a filter that matched nothing are NOT the same message — and only one of them can offer 'Clear filters'."
          code={`{/* no data at all — nothing to clear */}
<Callout
  icon={<Inbox />}
  title="Nothing here yet"
  description="Rows will appear here once there is data."
/>

{/* filtered to nothing — offer the way out */}
<Callout
  icon={<Search />}
  title="No matching results"
  description="Try a different search, or clear the filters to see everything."
  actions={[{ label: "Clear filters", onClick: () => {} }]}
/>`}
        >
          <div className="grid w-full gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border">
              <Callout size="sm" icon={<Inbox />} title="Nothing here yet" description="Rows will appear here once there is data." />
            </div>
            <div className="rounded-xl border border-border">
              <Callout
                size="sm"
                icon={<Inbox />}
                title="No matching results"
                description="Try a different search, or clear the filters to see everything."
                actions={[{ label: "Clear filters", onClick: () => {} }]}
              />
            </div>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Failure and connectivity"
          description="The same block carries an error tone and a retry — so a broken fetch reads as a state, not as a crash."
          code={`{/* the request failed */}
<Callout
  tone="error"
  icon={<AlertCircle />}
  title="Something went wrong"
  description="We couldn't load this data."
  actions={[{ label: "Try again", onClick: () => {}, variant: "primary" }]}
/>

{/* no connection */}
<Callout
  tone="warning"
  icon={<AlertCircle />}
  title="You're offline"
  description="Check your connection and refresh."
  actions={[{ label: "Refresh", onClick: () => {} }]}
/>`}
        >
          <div className="grid w-full gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border">
              <Callout
                size="sm"
                tone="error"
                icon={<AlertCircle />}
                title="Something went wrong"
                description="We couldn't load this data."
                actions={[{ label: "Try again", onClick: () => {}, variant: "primary" }]}
              />
            </div>
            <div className="rounded-xl border border-border">
              <Callout
                size="sm"
                tone="warning"
                icon={<AlertCircle />}
                title="You're offline"
                description="Check your connection and refresh."
                actions={[{ label: "Refresh", onClick: () => {} }]}
              />
            </div>
          </div>
        </ExampleBlock>
      </section>

      {/* ── 3. reference ────────────────────────────────────────────────────── */}
      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-fg">Reference</h2>
          <p className="text-sm text-fg-muted">Every tone and size. Toggle the theme on each block to check both.</p>
        </div>

        <ExampleBlock
          title="Tones"
          description="The tone tints the icon container only — the copy stays neutral so the message, not the colour, carries the meaning."
          code={TONES.map((t) => `<Callout tone="${t}" icon={<AlertCircle />} title="${t}" />`).join("\n\n")}
        >
          <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TONES.map((t) => (
              <div key={t} className="rounded-xl border border-border">
                <Callout size="sm" tone={t} icon={<AlertCircle />} title={t} />
              </div>
            ))}
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Sizes"
          description="sm for a panel inside a card, md as the default, lg for a full page."
          code={SIZES.map((s) => `<Callout size="${s}" icon={<Inbox />} title="Nothing here yet" description="Rows will appear once there is data." />`).join(
            "\n\n"
          )}
        >
          <div className="flex w-full flex-col gap-4">
            {SIZES.map((s) => (
              <div key={s} className="rounded-xl border border-border">
                <Callout size={s} icon={<Inbox />} title="Nothing here yet" description="Rows will appear once there is data." />
              </div>
            ))}
          </div>
        </ExampleBlock>
      </section>
    </div>
  );
}
