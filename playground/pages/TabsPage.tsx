import { BarChart3, Bell, CreditCard, FileText, House, Inbox, List, Settings, User, Users } from "lucide-react";
import * as React from "react";

import { Tabs } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

import type { TabsOrientation, TabsSize, TabsVariant } from "../../src";

/* ---------------------------------------------------------------- shared data */

type DemoTab = {
  value: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
  disabled?: boolean;
  body: string;
};

/** Default trio used by most sections — icon on every tab, one count badge. */
const SECTION_TABS: DemoTab[] = [
  { value: "overview", label: "Overview", icon: <House />, body: "A summary of recent activity, key metrics, and anything that needs your attention." },
  { value: "members", label: "Members", icon: <Users />, count: 8, body: "Everyone with access to this workspace, their roles, and any pending invitations." },
  { value: "settings", label: "Settings", icon: <Settings />, body: "Workspace name, billing, security, and notification preferences." },
];

/** Every tab carries a count — used to show the active brand-soft badge treatment. */
const COUNT_TABS: DemoTab[] = [
  { value: "all", label: "All", icon: <List />, count: 24, body: "Every item across all states." },
  { value: "open", label: "Open", icon: <Inbox />, count: 8, body: "Items that still need action." },
  { value: "closed", label: "Closed", icon: <FileText />, count: 16, body: "Resolved and archived items." },
];

/** One disabled tab to demonstrate the dimmed, non-interactive, skipped state. */
const DISABLED_TABS: DemoTab[] = [
  { value: "profile", label: "Profile", icon: <User />, body: "Your name, avatar, and public details." },
  { value: "notifications", label: "Notifications", icon: <Bell />, count: 4, body: "Choose what you get notified about and where." },
  { value: "billing", label: "Billing", icon: <CreditCard />, disabled: true, body: "Upgrade to a paid plan to manage billing and invoices." },
];

const COMBOS = [
  { key: "uh", label: "underline · horizontal", variant: "underline", orientation: "horizontal" },
  { key: "uv", label: "underline · vertical", variant: "underline", orientation: "vertical" },
  { key: "ph", label: "pill · horizontal", variant: "pill", orientation: "horizontal" },
  { key: "pv", label: "pill · vertical", variant: "pill", orientation: "vertical" },
] as const;

/* ---------------------------------------------------------------- helpers */

/** Renders one tab's panel content (heading + supporting copy). */
function PanelBody({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex max-w-prose flex-col gap-1">
      <p className="text-sm font-semibold text-fg">{title}</p>
      <p className="text-sm text-fg-muted">{body}</p>
    </div>
  );
}

/** A self-contained, switchable Tabs instance driven by a `DemoTab[]`. */
function DemoTabs({
  ariaLabel,
  tabs = SECTION_TABS,
  variant = "underline",
  size = "md",
  orientation = "horizontal",
  defaultValue,
  showIcons = true,
  showCounts = true,
}: {
  ariaLabel: string;
  tabs?: DemoTab[];
  variant?: TabsVariant;
  size?: TabsSize;
  orientation?: TabsOrientation;
  defaultValue?: string;
  showIcons?: boolean;
  showCounts?: boolean;
}) {
  return (
    <Tabs defaultValue={defaultValue ?? tabs[0]?.value} variant={variant} size={size} orientation={orientation} className="w-full">
      <Tabs.List aria-label={ariaLabel}>
        {tabs.map((t) => (
          <Tabs.Tab key={t.value} value={t.value} leadingIcon={showIcons ? t.icon : undefined} count={showCounts ? t.count : undefined} disabled={t.disabled}>
            {t.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map((t) => (
        <Tabs.Panel key={t.value} value={t.value}>
          <PanelBody title={t.label} body={t.body} />
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}

/* ---------------------------------------------------------------- playground */

type PlaygroundTab = { value: string; label: string; icon: React.ReactNode; iconName: string; count?: number; body: string };

const PLAYGROUND_TABS: PlaygroundTab[] = [
  { value: "overview", label: "Overview", icon: <House />, iconName: "House", body: "A summary of recent activity and key metrics." },
  { value: "analytics", label: "Analytics", icon: <BarChart3 />, iconName: "BarChart3", body: "Charts, funnels, and trends over time." },
  { value: "members", label: "Members", icon: <Users />, iconName: "Users", count: 8, body: "Everyone with access and their roles." },
  { value: "settings", label: "Settings", icon: <Settings />, iconName: "Settings", body: "Workspace name, billing, and preferences." },
];

const ACTIVE_OPTIONS = PLAYGROUND_TABS.map((t) => ({ value: t.value, label: t.label }));

const VARIANT_OPTIONS = [
  { value: "underline", label: "Underline" },
  { value: "pill", label: "Pill" },
] as const;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
] as const;

const ORIENTATION_OPTIONS = [
  { value: "horizontal", label: "Horizontal" },
  { value: "vertical", label: "Vertical" },
] as const;

type Cfg = {
  variant: TabsVariant;
  size: TabsSize;
  orientation: TabsOrientation;
  active: string;
};

function buildTabsCode(c: Cfg): string {
  const root = [`defaultValue="${c.active}"`];
  if (c.variant !== "underline") root.push(`variant="${c.variant}"`);
  if (c.size !== "md") root.push(`size="${c.size}"`);
  if (c.orientation !== "horizontal") root.push(`orientation="${c.orientation}"`);

  const tabLines = PLAYGROUND_TABS.map((t) => {
    const attrs = [`value="${t.value}"`, `leadingIcon={<${t.iconName} />}`];
    if (t.count != null) attrs.push(`count={${t.count}}`);
    return `    <Tabs.Tab ${attrs.join(" ")}>${t.label}</Tabs.Tab>`;
  });

  const panelLines = PLAYGROUND_TABS.map((t) => `  <Tabs.Panel value="${t.value}">${t.label} content…</Tabs.Panel>`);

  return [`<Tabs ${root.join(" ")}>`, `  <Tabs.List aria-label="Account sections">`, ...tabLines, `  </Tabs.List>`, ...panelLines, `</Tabs>`].join("\n");
}

function TabsPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    variant: "underline",
    size: "md",
    orientation: "horizontal",
    active: "overview",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <Tabs variant={cfg.variant} size={cfg.size} orientation={cfg.orientation} value={cfg.active} onValueChange={(v) => set("active", v)} className="w-full">
      <Tabs.List aria-label="Account sections">
        {PLAYGROUND_TABS.map((t) => (
          <Tabs.Tab key={t.value} value={t.value} leadingIcon={t.icon} count={t.count}>
            {t.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {PLAYGROUND_TABS.map((t) => (
        <Tabs.Panel key={t.value} value={t.value}>
          <PanelBody title={t.label} body={t.body} />
        </Tabs.Panel>
      ))}
    </Tabs>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Tabs playground</h3>
        <p className="text-sm text-fg-muted">Configure the strip, switch tabs, and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] rounded-lg border border-border bg-bg p-6">{preview}</div>

        <ControlPanel>
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Orientation">
            <SegmentedControl aria-label="Orientation" value={cfg.orientation} options={ORIENTATION_OPTIONS} onChange={(v) => set("orientation", v)} />
          </Field>
          <ControlSelect label="Active tab" value={cfg.active} options={ACTIVE_OPTIONS} onChange={(v) => set("active", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildTabsCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function TabsPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tabs"
        description="Compound tab navigation with fixed Untitled UI styling — underline or pill, two sizes, horizontal or vertical, with an optional leading icon and trailing count badge. Behaviour and a11y come from Base UI."
        importLine={'import { Tabs } from "jenosizeui"'}
      />

      <TabsPlayground />

      <ExampleBlock title="Variants" description="underline (default) for primary page sections · pill for compact in-page view switches.">
        <div className="flex w-full flex-col gap-10">
          <div data-fidelity="underline" className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">underline</span>
            <DemoTabs ariaLabel="Underline variant" variant="underline" />
          </div>
          <div data-fidelity="pill" className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">pill</span>
            <DemoTabs ariaLabel="Pill variant" variant="pill" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Sizes" description="sm (compact strip) and md (default) — both render text-sm; the padding, gap, and icon scale change.">
        <div className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">sm</span>
            <DemoTabs ariaLabel="Small tabs" size="sm" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">md</span>
            <DemoTabs ariaLabel="Medium tabs" size="md" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Orientation"
        description="horizontal lays tabs in a row with a bottom-edge indicator; vertical stacks them in a column with a left-edge indicator."
      >
        <div className="grid w-full gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">horizontal</span>
            <DemoTabs ariaLabel="Horizontal tabs" orientation="horizontal" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">vertical</span>
            <DemoTabs ariaLabel="Vertical tabs" orientation="vertical" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock title="With icons" description="A leadingIcon sits before each label, auto-sized to the tab and recolored to match its state.">
        <DemoTabs ariaLabel="Tabs with icons" showCounts={false} />
      </ExampleBlock>

      <ExampleBlock
        title="With count badges"
        description="A trailing count badge (decorative, aria-hidden). The active tab’s badge switches to the brand-soft treatment; the rest stay neutral."
      >
        <DemoTabs ariaLabel="Tabs with counts" tabs={COUNT_TABS} defaultValue="open" showIcons={false} />
      </ExampleBlock>

      <ExampleBlock
        title="Disabled tab"
        description="A single disabled tab is dimmed, non-interactive, and skipped by keyboard navigation (Arrow / Home / End)."
      >
        <DemoTabs ariaLabel="Tabs with a disabled tab" tabs={DISABLED_TABS} />
      </ExampleBlock>

      <ExampleBlock title="Variant × orientation" description="Every combination: underline / pill, each in horizontal and vertical.">
        <div className="grid w-full gap-10 lg:grid-cols-2">
          {COMBOS.map((cmb) => (
            <div key={cmb.key} className="flex flex-col gap-2">
              <span className="text-sm font-medium text-fg-muted">{cmb.label}</span>
              <DemoTabs ariaLabel={cmb.label} variant={cmb.variant} orientation={cmb.orientation} />
            </div>
          ))}
        </div>
      </ExampleBlock>
    </div>
  );
}
