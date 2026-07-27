import { ArrowLeft, ArrowRight, BarChart3, Bell, BookOpen, CreditCard, ExternalLink, FileText, House, Inbox, List, Settings, User, Users } from "lucide-react";
import * as React from "react";

import { Avatar, Badge, Button, Indicator, Input, Tabs, type TabItem, type TabsOrientation, type TabsSize, type TabsVariant } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

type DemoTab = {
  value: string;
  label: string;
  icon: React.ReactNode;
  iconName?: string;
  count?: number;
  disabled?: boolean;
  body: string;
};

const SECTION_TABS: DemoTab[] = [
  { value: "overview", label: "Overview", icon: <House />, body: "A summary of recent activity, key metrics, and anything that needs your attention." },
  { value: "members", label: "Members", icon: <Users />, count: 8, body: "Everyone with access to this workspace, their roles, and any pending invitations." },
  { value: "settings", label: "Settings", icon: <Settings />, body: "Workspace name, billing, security, and notification preferences." },
];

const COUNT_TABS: DemoTab[] = [
  { value: "all", label: "All", icon: <List />, count: 24, body: "Every item across all states." },
  { value: "open", label: "Open", icon: <Inbox />, count: 8, body: "Items that still need action." },
  { value: "closed", label: "Closed", icon: <FileText />, count: 16, body: "Resolved and archived items." },
];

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

/** Long labels + a crowded set — exercises whitespace-nowrap in a width-constrained strip. */
const OVERFLOW_TABS: DemoTab[] = [
  { value: "overview", label: "Overview & activity", icon: <House />, iconName: "House", body: "A summary of recent activity and key metrics." },
  {
    value: "team",
    label: "Team members & permissions",
    icon: <Users />,
    iconName: "Users",
    count: 128,
    body: "Everyone with access, their roles, and pending invitations.",
  },
  {
    value: "integrations",
    label: "Integrations & connected apps",
    icon: <BarChart3 />,
    iconName: "BarChart3",
    body: "Third-party apps connected to this workspace.",
  },
  {
    value: "billing",
    label: "Billing, invoices & usage limits",
    icon: <CreditCard />,
    iconName: "CreditCard",
    body: "Plan, payment method, invoices, and usage caps.",
  },
  {
    value: "settings",
    label: "Advanced workspace settings",
    icon: <Settings />,
    iconName: "Settings",
    body: "Security, notifications, and danger-zone actions.",
  },
];

/** A long run of short tabs — more than fit in a constrained container, so the strip overflows and
 *  the built-in scroll + edge fade (always on, no prop) kicks in. */
const MANY_TABS: DemoTab[] = [
  { value: "overview", label: "Overview", icon: <House />, iconName: "House", body: "A summary of recent activity and key metrics." },
  { value: "analytics", label: "Analytics", icon: <BarChart3 />, iconName: "BarChart3", body: "Charts, funnels, and trends over time." },
  { value: "members", label: "Members", icon: <Users />, iconName: "Users", count: 8, body: "Everyone with access and their roles." },
  { value: "inbox", label: "Inbox", icon: <Inbox />, iconName: "Inbox", count: 3, body: "Items that still need action." },
  { value: "drafts", label: "Drafts", icon: <FileText />, iconName: "FileText", body: "Work in progress you haven't published." },
  { value: "docs", label: "Docs", icon: <BookOpen />, iconName: "BookOpen", body: "Guides and reference material." },
  { value: "billing", label: "Billing", icon: <CreditCard />, iconName: "CreditCard", body: "Plan, payment method, and invoices." },
  { value: "notifications", label: "Notifications", icon: <Bell />, iconName: "Bell", count: 4, body: "Choose what you get notified about and where." },
  { value: "activity", label: "Activity", icon: <List />, iconName: "List", body: "A running log of everything that happened." },
  { value: "profile", label: "Profile", icon: <User />, iconName: "User", body: "Your name, avatar, and public details." },
  { value: "links", label: "Links", icon: <ExternalLink />, iconName: "ExternalLink", body: "External resources connected to this workspace." },
  { value: "settings", label: "Settings", icon: <Settings />, iconName: "Settings", body: "Workspace name, security, and preferences." },
];

/* ---------------------------------------------------------------- helpers */

/** Renders one tab's panel content (heading + supporting copy). */
function PanelBody({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex max-w-prose flex-col gap-1 pt-1">
      <p className="text-sm font-semibold text-fg">{title}</p>
      <p className="text-sm text-fg-muted">{body}</p>
    </div>
  );
}

/** Maps a `DemoTab[]` to flat `items` (label + panel body), opting icons/counts in per block.
 *  A count renders as a `<Badge>` in the trailing slot — it self-configures to the tab-badge look. */
function demoItems(tabs: DemoTab[], { showIcons, showCounts }: { showIcons?: boolean; showCounts?: boolean } = {}): TabItem[] {
  return tabs.map((t) => ({
    value: t.value,
    label: t.label,
    leading: showIcons ? t.icon : undefined,
    trailing: showCounts && t.count != null ? <Badge>{t.count}</Badge> : undefined,
    disabled: t.disabled,
    content: <PanelBody title={t.label} body={t.body} />,
  }));
}

/** A self-contained, switchable Tabs instance driven by a `DemoTab[]`. */
function DemoTabs({
  ariaLabel,
  tabs = SECTION_TABS,
  variant = "underline",
  size = "md",
  orientation = "horizontal",
  defaultValue,
  showIcons = false,
  showCounts = false,
  listClassName,
}: {
  ariaLabel: string;
  tabs?: DemoTab[];
  variant?: TabsVariant;
  size?: TabsSize;
  orientation?: TabsOrientation;
  defaultValue?: string;
  showIcons?: boolean;
  showCounts?: boolean;
  listClassName?: string;
}) {
  return (
    <Tabs
      aria-label={ariaLabel}
      items={demoItems(tabs, { showIcons, showCounts })}
      variant={variant}
      size={size}
      orientation={orientation}
      defaultValue={defaultValue}
      listClassName={listClassName}
      className="w-full"
    />
  );
}

/* ---------------------------------------------------------------- shared shells */

/** Category heading that separates the story-first sections (exemplar: AvatarPage). */
function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/** One behavioral story = a live preview + the controls that drive it (+ note/code footer). */
function StoryPlayground({
  title,
  description,
  preview,
  controls,
  footer,
}: {
  title: string;
  description: React.ReactNode;
  preview: React.ReactNode;
  controls: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] min-w-0 items-start rounded-lg border border-border bg-bg p-6">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type PlaygroundTab = { value: string; label: string; icon: React.ReactNode; iconName: string; count?: number; trailing?: boolean; body: string };

const PLAYGROUND_TABS: PlaygroundTab[] = [
  { value: "overview", label: "Overview", icon: <House />, iconName: "House", body: "A summary of recent activity and key metrics." },
  { value: "analytics", label: "Analytics", icon: <BarChart3 />, iconName: "BarChart3", trailing: true, body: "Charts, funnels, and trends over time." },
  { value: "members", label: "Members", icon: <Users />, iconName: "Users", count: 8, body: "Everyone with access and their roles." },
  { value: "settings", label: "Settings", icon: <Settings />, iconName: "Settings", body: "Workspace name, billing, and preferences." },
];

const TRAILING_DOT_CODE = `<Indicator size="sm" color="brand" />`;

const VARIANT_OPTIONS = [
  { value: "underline", label: "Underline" },
  { value: "pill", label: "Pill" },
] as const;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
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
  icons: boolean;
  counts: boolean;
  disabled: boolean;
  trailing: boolean;
};

function buildTabsCode(c: Cfg): string {
  const rootAttrs = [`  aria-label="Account sections"`, `  defaultValue="${c.active}"`];
  if (c.variant !== "underline") rootAttrs.push(`  variant="${c.variant}"`);
  if (c.size !== "md") rootAttrs.push(`  size="${c.size}"`);
  if (c.orientation !== "horizontal") rootAttrs.push(`  orientation="${c.orientation}"`);

  const itemLines = PLAYGROUND_TABS.map((t) => {
    const parts = [`value: "${t.value}"`, `label: "${t.label}"`];
    if (c.icons) parts.push(`leading: <${t.iconName} />`);
    // A count is a <Badge> in the trailing slot; the plain dot is the alternate trailing node.
    if (c.counts && t.count != null) parts.push(`trailing: <Badge>${t.count}</Badge>`);
    else if (c.trailing && t.trailing) parts.push(`trailing: ${TRAILING_DOT_CODE}`);
    if (c.disabled && t.value === "settings") parts.push("disabled: true");
    parts.push(`content: <p>${t.label} content…</p>`);
    return `    { ${parts.join(", ")} },`;
  });

  return ["<Tabs", ...rootAttrs, "  items={[", ...itemLines, "  ]}", "/>"].join("\n");
}

function playgroundItems(c: Cfg): TabItem[] {
  return PLAYGROUND_TABS.map((t) => ({
    value: t.value,
    label: t.label,
    leading: c.icons ? t.icon : undefined,
    trailing: c.counts && t.count != null ? <Badge>{t.count}</Badge> : c.trailing && t.trailing ? <Indicator size="sm" color="brand" /> : undefined,
    disabled: c.disabled && t.value === "settings",
    content: <PanelBody title={t.label} body={t.body} />,
  }));
}

function TabsPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    variant: "underline",
    size: "md",
    orientation: "horizontal",
    active: "overview",
    icons: true,
    counts: true,
    disabled: false,
    trailing: false,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => {
      const next = { ...c, [key]: value };
      // Never leave a disabled tab selected.
      if (next.disabled && next.active === "settings") next.active = "overview";
      return next;
    });
  }

  const activeOptions = PLAYGROUND_TABS.filter((t) => !(cfg.disabled && t.value === "settings")).map((t) => ({ value: t.value, label: t.label }));

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Tabs playground</h3>
        <p className="text-sm text-fg-muted">Configure the strip, switch tabs, and copy the code. The whole control renders from one flat `items` array.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] min-w-0 rounded-lg border border-border bg-bg p-6">
          <Tabs
            aria-label="Account sections"
            items={playgroundItems(cfg)}
            variant={cfg.variant}
            size={cfg.size}
            orientation={cfg.orientation}
            value={cfg.active}
            onValueChange={(v) => set("active", v)}
            className="w-full"
          />
        </div>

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
          <ControlSelect label="Active tab" value={cfg.active} options={activeOptions} onChange={(v) => set("active", v)} />
          <ControlToggle label="Icons" checked={cfg.icons} onChange={(v) => set("icons", v)} />
          <ControlToggle label="Count badges" checked={cfg.counts} onChange={(v) => set("counts", v)} />
          <ControlToggle label="Trailing dot" checked={cfg.trailing} onChange={(v) => set("trailing", v)} />
          <ControlToggle label="Disabled tab" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildTabsCode(cfg)} />
    </section>
  );
}

/* ============================================================================ */
/*  STORIES — Tabs doing real work                                              */
/* ============================================================================ */

/* -------- Workspace settings shell (the hero) ------------------------------- */

const MEMBER_VIEWS = [
  { value: "active", label: "Active", count: 21 },
  { value: "invited", label: "Invited", count: 3 },
  { value: "suspended", label: "Suspended", count: 0 },
] as const;

const MEMBERS: Record<string, Array<{ name: string; email: string }>> = {
  active: [
    { name: "Olivia Rhye", email: "olivia@acme.dev" },
    { name: "Phoenix Baker", email: "phoenix@acme.dev" },
    { name: "Lana Steiner", email: "lana@acme.dev" },
  ],
  invited: [
    { name: "Demi Wilkinson", email: "demi@acme.dev" },
    { name: "Candice Wu", email: "candice@acme.dev" },
  ],
  suspended: [],
};

const WORKSPACE_CODE = `const Panel = ({ title, body }: { title: string; body: string }) => (
  <div className="flex max-w-prose flex-col gap-1 pt-1">
    <p className="text-sm font-semibold text-fg">{title}</p>
    <p className="text-sm text-fg-muted">{body}</p>
  </div>
);

const MEMBERS: Record<string, string[]> = {
  active: ["Olivia Rhye", "Phoenix Baker", "Lana Steiner"],
  invited: ["Demi Wilkinson", "Candice Wu"],
  suspended: [],
};

const MemberList = ({ view }: { view: string }) => {
  const names = MEMBERS[view] ?? [];
  if (names.length === 0) return <p className="pt-1 text-sm text-fg-muted">No {view} members.</p>;
  return (
    <ul className="flex flex-col gap-3 pt-1">
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3">
          <Avatar name={name} size="sm" />
          <span className="text-sm font-medium text-fg">{name}</span>
        </li>
      ))}
    </ul>
  );
};

const [section, setSection] = React.useState("overview");

const memberViews = [
  { value: "active", label: "Active", trailing: <Badge>21</Badge>, content: <MemberList view="active" /> },
  { value: "invited", label: "Invited", trailing: <Badge>3</Badge>, content: <MemberList view="invited" /> },
  { value: "suspended", label: "Suspended", trailing: <Badge>0</Badge>, content: <MemberList view="suspended" /> },
];

<Tabs
  aria-label="Workspace settings"
  value={section}
  onValueChange={setSection}
  items={[
    {
      value: "overview",
      label: "Overview",
      leading: <House />,
      // a button INSIDE a panel drives the same controlled state
      content: (
        <div className="flex flex-col items-start gap-3">
          <Panel title="Acme workspace" body="24 members · 6 integrations connected · free plan (Billing unlocks on upgrade — its tab is disabled)." />
          <Button size="sm" trailing={<ArrowRight />} onClick={() => setSection("members")}>
            Review members
          </Button>
        </div>
      ),
    },
    {
      value: "members",
      label: "Members",
      leading: <Users />,
      trailing: <Badge>24</Badge>,
      // a nested Tabs is just another item's content — its own pill/sm context
      content: <Tabs aria-label="Member views" variant="pill" size="sm" items={memberViews} />,
    },
    {
      value: "integrations",
      label: "Integrations",
      leading: <BarChart3 />,
      trailing: <Indicator size="sm" color="success" />,
      keepMounted: true, // the webhook draft survives leaving and coming back
      content: <Input label="Webhook URL" placeholder="https://example.com/hooks/acme" fullWidth />,
    },
    {
      value: "billing",
      label: "Billing",
      leading: <CreditCard />,
      disabled: true,
      content: <Panel title="Billing" body="Unreachable while the tab is disabled." />,
    },
  ]}
/>`;

function MemberList({ view }: { view: string }) {
  const members = MEMBERS[view] ?? [];
  if (members.length === 0) return <p className="pt-1 text-sm text-fg-muted">No {view} members.</p>;
  return (
    <ul className="flex flex-col gap-3 pt-1">
      {members.map((m) => (
        <li key={m.email} className="flex items-center gap-3">
          <Avatar name={m.name} size="sm" />
          <div className="flex flex-col">
            <span className="text-sm font-medium text-fg">{m.name}</span>
            <span className="text-sm text-fg-muted">{m.email}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function WorkspaceSettingsDemo() {
  const [section, setSection] = React.useState<string>("overview");

  const memberViews: TabItem[] = MEMBER_VIEWS.map((v) => ({
    value: v.value,
    label: v.label,
    trailing: <Badge>{v.count}</Badge>,
    content: <MemberList view={v.value} />,
  }));

  const items: TabItem[] = [
    {
      value: "overview",
      label: "Overview",
      leading: <House />,
      content: (
        <div className="flex flex-col items-start gap-3">
          <PanelBody title="Acme workspace" body="24 members · 6 integrations connected · free plan (Billing unlocks on upgrade — its tab is disabled)." />
          <Button size="sm" trailing={<ArrowRight />} onClick={() => setSection("members")}>
            Review members
          </Button>
        </div>
      ),
    },
    {
      value: "members",
      label: "Members",
      leading: <Users />,
      trailing: <Badge>24</Badge>,
      content: <Tabs aria-label="Member views" variant="pill" size="sm" items={memberViews} className="w-full" />,
    },
    {
      value: "integrations",
      label: "Integrations",
      leading: <BarChart3 />,
      trailing: <Indicator size="sm" color="success" />,
      keepMounted: true,
      content: (
        <Input
          label="Webhook URL"
          placeholder="https://example.com/hooks/acme"
          hint="This panel is keepMounted — leave and come back; your draft survives."
          fullWidth
        />
      ),
    },
    {
      value: "billing",
      label: "Billing",
      leading: <CreditCard />,
      disabled: true,
      content: <PanelBody title="Billing" body="Unreachable while the tab is disabled." />,
    },
  ];

  return (
    <div className="w-full max-w-2xl rounded-xl border border-border bg-bg p-5">
      <Tabs aria-label="Workspace settings" value={section} onValueChange={setSection} items={items} className="w-full" />
    </div>
  );
}

/* -------- Segmented view switcher (pill) ------------------------------------ */

const REPORT_RANGES: TabItem[] = [
  { value: "day", label: "Day", content: <PanelBody title="Today" body="Live numbers, hour by hour." /> },
  { value: "week", label: "Week", content: <PanelBody title="This week" body="The last 7 days at a glance." /> },
  { value: "month", label: "Month", content: <PanelBody title="This month" body="Monthly totals and trends." /> },
];

const SEGMENTED_CODE = `const Panel = ({ title, body }: { title: string; body: string }) => (
  <div className="flex max-w-prose flex-col gap-1 pt-1">
    <p className="text-sm font-semibold text-fg">{title}</p>
    <p className="text-sm text-fg-muted">{body}</p>
  </div>
);

<Tabs
  aria-label="Report range"
  variant="pill"
  size="sm"
  defaultValue="week"
  items={[
    { value: "day", label: "Day", content: <Panel title="Today" body="Live numbers, hour by hour." /> },
    { value: "week", label: "Week", content: <Panel title="This week" body="The last 7 days at a glance." /> },
    { value: "month", label: "Month", content: <Panel title="This month" body="Monthly totals and trends." /> },
  ]}
/>`;

/* ============================================================================ */
/*  BEHAVIORAL — the rubric, each as its own interactive playground             */
/* ============================================================================ */

/* -------- Overflow: long strips scroll with an edge fade -------------------- */

const OVERFLOW_DATA_OPTIONS = [
  { value: "many", label: "Many short" },
  { value: "long", label: "Long labels" },
] as const;

function buildOverflowCode(orientation: TabsOrientation, dataset: "many" | "long"): string {
  const tabs = dataset === "long" ? OVERFLOW_TABS : MANY_TABS;
  const listAttr = orientation === "vertical" ? `\n    listClassName="max-h-60"` : "";
  const orient = orientation === "vertical" ? `\n    orientation="vertical"` : "";
  const itemLines = tabs.map((t) => {
    const parts = [`value: "${t.value}"`, `label: "${t.label}"`, `leading: <${t.iconName} />`];
    if (t.count != null) parts.push(`trailing: <Badge>${t.count}</Badge>`);
    return `      { ${parts.join(", ")} },`;
  });
  return `// The strip scrolls along its axis when it can't fit — always on, no prop.
// A soft edge fade marks the side that still has hidden tabs.
<div className="${orientation === "vertical" ? "" : "max-w-md"}">
  <Tabs
    aria-label="${dataset === "long" ? "Long tab labels" : "Overflowing tabs"}"${orient}${listAttr}
    items={[
${itemLines.join("\n")}
    ]}
  />
</div>`;
}

function OverflowPlayground() {
  const [orientation, setOrientation] = React.useState<TabsOrientation>("horizontal");
  const [dataset, setDataset] = React.useState<"many" | "long">("many");
  const tabs = dataset === "long" ? OVERFLOW_TABS : MANY_TABS;
  const vertical = orientation === "vertical";

  return (
    <StoryPlayground
      title="Overflow & scroll-fade"
      description="Labels never wrap. When the strip outgrows its container it scrolls along its axis — built in, always on, no prop — and a soft edge fade marks the side that still has hidden tabs. The underline baseline sits on a static wrapper, so the border stays crisp while the tabs scroll."
      preview={
        <div className={vertical ? "w-full" : "w-full max-w-md min-w-0"}>
          <DemoTabs
            key={`${orientation}-${dataset}`}
            ariaLabel="Overflowing tab strip"
            tabs={tabs}
            orientation={orientation}
            showIcons
            showCounts
            listClassName={vertical ? "max-h-60" : undefined}
          />
        </div>
      }
      controls={
        <>
          <Field label="Orientation">
            <SegmentedControl aria-label="Orientation" value={orientation} options={ORIENTATION_OPTIONS} onChange={(v) => setOrientation(v)} />
          </Field>
          <Field label="Dataset">
            <SegmentedControl aria-label="Dataset" value={dataset} options={OVERFLOW_DATA_OPTIONS} onChange={(v) => setDataset(v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            Scroll the strip (drag · shift-wheel · arrow keys) to watch the fade travel and retract at the ends.{" "}
            {vertical ? "Vertical strips fade the top/bottom edge." : "Horizontal strips fade the left/right edge."}
          </p>
          <CodeBlock code={buildOverflowCode(orientation, dataset)} />
        </div>
      }
    />
  );
}

/* -------- Keep panels mounted: preserve state across switches ---------------- */

function buildKeepMountedCode(keep: boolean): string {
  return `<Tabs
  aria-label="Draft editor"
  defaultValue="draft"${keep ? "\n  keepMounted" : ""}
  items={[
    {
      value: "draft",
      label: "Draft",
      trailing: <Indicator size="sm" color="success" />,
      content: (
        <div className="pt-4">
          <Input label="Note (uncontrolled)" placeholder="Type here, switch tabs, come back…" fullWidth />
        </div>
      ),
    },
    {
      value: "preview",
      label: "Preview",
      content: (
        <p className="max-w-prose pt-4 text-sm text-fg-muted">
          Switch back to Draft. With <code>keepMounted</code> on, the text you typed survives; with it off, the Draft panel remounts and the field resets.
        </p>
      ),
    },
  ]}
/>
${keep ? "// keepMounted → the Draft panel stays in the DOM (hidden); its input keeps its value." : "// no keepMounted → leaving Draft unmounts it; the input resets when you return."}`;
}

function KeepMountedPlayground() {
  const [keep, setKeep] = React.useState(true);

  const items: TabItem[] = [
    {
      value: "draft",
      label: "Draft",
      trailing: <Indicator size="sm" color="success" />,
      content: (
        <div className="pt-4">
          <Input label="Note (uncontrolled)" placeholder="Type here, switch tabs, come back…" fullWidth />
        </div>
      ),
    },
    {
      value: "preview",
      label: "Preview",
      content: (
        <p className="max-w-prose pt-4 text-sm text-fg-muted">
          Switch back to Draft. With <code>keepMounted</code> on, the text you typed survives; with it off, the Draft panel remounts and the field resets.
        </p>
      ),
    },
  ];

  return (
    <StoryPlayground
      title="Keep panels mounted"
      description="By default an inactive panel unmounts, losing its state. keepMounted keeps it in the DOM (hidden) so form values, scroll, and expensive subtrees survive tab switches — and browser find (Ctrl-F) still reaches the hidden content."
      preview={
        <div className="w-full max-w-md">
          {/* Remount on toggle so the demo starts clean each time you flip the switch. */}
          <Tabs key={String(keep)} aria-label="Draft editor" defaultValue="draft" keepMounted={keep} items={items} className="w-full" />
        </div>
      }
      controls={<ControlToggle label="keepMounted" checked={keep} onChange={setKeep} />}
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {keep
              ? "On — type in Draft, switch to Preview, come back. The note is still there."
              : "Off — type in Draft, switch to Preview, come back. The note is gone (the panel remounted)."}
          </p>
          <CodeBlock code={buildKeepMountedCode(keep)} />
        </div>
      }
    />
  );
}

/* -------- Controlled + keyboard: a wizard driving one shared state ----------- */

const WIZARD_STEPS = [
  { value: "details", label: "Details", body: "Name the workspace and pick a URL slug." },
  { value: "invite", label: "Invite team", body: "Add teammates by email — they get access the moment you finish." },
  { value: "review", label: "Review", body: "Double-check everything, then create the workspace." },
] as const;

const CONTROLLED_CODE = `const Panel = ({ title, body }: { title: string; body: string }) => (
  <div className="flex max-w-prose flex-col gap-1 pt-1">
    <p className="text-sm font-semibold text-fg">{title}</p>
    <p className="text-sm text-fg-muted">{body}</p>
  </div>
);

const WIZARD_STEPS = [
  { value: "details", label: "Details", body: "Name the workspace and pick a URL slug." },
  { value: "invite", label: "Invite team", body: "Add teammates by email — they get access the moment you finish." },
  { value: "review", label: "Review", body: "Double-check everything, then create the workspace." },
];

const [step, setStep] = React.useState("details");
const index = WIZARD_STEPS.findIndex((s) => s.value === step);

<Tabs
  aria-label="Setup steps"
  value={step}
  onValueChange={setStep}
  items={WIZARD_STEPS.map((s) => ({ value: s.value, label: s.label, content: <Panel title={s.label} body={s.body} /> }))}
/>

// External controls drive the SAME state — the strip follows, and so does keyboard nav.
<Button variant="secondary" size="sm" leading={<ArrowLeft />} disabled={index <= 0} onClick={() => setStep(WIZARD_STEPS[index - 1].value)}>
  Back
</Button>
<Button size="sm" trailing={<ArrowRight />} disabled={index >= WIZARD_STEPS.length - 1} onClick={() => setStep(WIZARD_STEPS[index + 1].value)}>
  Next
</Button>`;

function ControlledExample() {
  const [step, setStep] = React.useState<string>("details");
  const index = WIZARD_STEPS.findIndex((s) => s.value === step);

  const items: TabItem[] = WIZARD_STEPS.map((s) => ({ value: s.value, label: s.label, content: <PanelBody title={s.label} body={s.body} /> }));

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Tabs aria-label="Setup steps" value={step} onValueChange={setStep} items={items} className="w-full" />
      <div className="flex items-center justify-between">
        <Button variant="secondary" size="sm" leading={<ArrowLeft />} disabled={index <= 0} onClick={() => setStep(WIZARD_STEPS[index - 1]!.value)}>
          Back
        </Button>
        <span className="text-sm text-fg-muted tabular-nums">
          Step {index + 1} of {WIZARD_STEPS.length}
        </span>
        <Button size="sm" trailing={<ArrowRight />} disabled={index >= WIZARD_STEPS.length - 1} onClick={() => setStep(WIZARD_STEPS[index + 1]!.value)}>
          Next
        </Button>
      </div>
    </div>
  );
}

/* ============================================================================ */
/*  REFERENCE — the exhaustive matrix (appendix)                                */
/* ============================================================================ */

const ICON_ONLY_ITEMS: TabItem[] = [
  {
    value: "overview",
    ariaLabel: "Overview",
    leading: <House />,
    content: <PanelBody title="Overview" body="A summary of recent activity and key metrics." />,
  },
  {
    value: "analytics",
    ariaLabel: "Analytics",
    leading: <BarChart3 />,
    content: <PanelBody title="Analytics" body="Charts, funnels, and trends over time." />,
  },
  { value: "members", ariaLabel: "Members", leading: <Users />, content: <PanelBody title="Members" body="Everyone with access and their roles." /> },
  { value: "settings", ariaLabel: "Settings", leading: <Settings />, content: <PanelBody title="Settings" body="Workspace name, billing, and preferences." /> },
];

const TRAILING_ITEMS: TabItem[] = [
  {
    value: "inbox",
    label: "Inbox",
    leading: <Inbox />,
    trailing: <Indicator size="sm" color="brand" />,
    content: <PanelBody title="Inbox" body="A brand status dot in the trailing slot flags unread items." />,
  },
  { value: "drafts", label: "Drafts", leading: <FileText />, content: <PanelBody title="Drafts" body="No trailing node — the slot is optional per tab." /> },
  {
    value: "docs",
    label: "Docs",
    leading: <BookOpen />,
    trailing: <ExternalLink />,
    content: <PanelBody title="Docs" body="An external-link glyph hints this opens elsewhere." />,
  },
];

const FITTED_ITEMS: TabItem[] = [
  { value: "day", label: "Day", className: "flex-1", content: <PanelBody title="Day" body="Today's numbers, hour by hour." /> },
  { value: "week", label: "Week", className: "flex-1", content: <PanelBody title="Week" body="The last 7 days at a glance." /> },
  { value: "month", label: "Month", className: "flex-1", content: <PanelBody title="Month" body="Monthly totals and trends." /> },
];

/* ---------------------------------------------------------------- page */

export function TabsPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tabs"
        description="Flat, data-driven tab navigation with fixed Untitled UI styling — underline or pill, three sizes, horizontal or vertical. Pass one `items` array and the whole control (strip + panels) renders from data; behaviour and a11y come from Base UI."
        importLine={'import { Tabs } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <TabsPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Tabs doing real work — the contexts it actually ships in, and how it behaves under real conditions." />

      <ExampleBlock
        hero
        title="Workspace settings shell"
        description="One composition using everything at once: a controlled outer underline strip (icons, a trailing count Badge, a trailing status dot, disabled Billing on the free plan), a 'Review members' button inside the Overview panel that jumps the strip, a nested sm pill switcher as another item's content (each Tabs owns its own variant/size), and a keepMounted Integrations panel whose webhook draft survives switches."
        code={WORKSPACE_CODE}
      >
        <WorkspaceSettingsDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Segmented view switcher"
        description="A compact in-page switch: the pill variant reads as a segmented control, swapping a small content area (a report range, a chart period). Same data-first `items` — just variant=pill, size=sm."
        code={SEGMENTED_CODE}
      >
        <Tabs aria-label="Report range" variant="pill" size="sm" defaultValue="week" items={REPORT_RANGES} />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows — an overflowing strip, panels that keep (or lose) their state, and one controlled state driven from several places. (Empty-state and media-resilience don't apply: a tab always has an authored label and renders no intrinsic media.)"
      />

      <OverflowPlayground />

      <KeepMountedPlayground />

      <ExampleBlock
        title="Controlled + keyboard"
        description="Pass value + onValueChange to own the active tab. Here wizard Back/Next buttons and the strip drive the same state — clicking a tab, pressing an arrow key (roving focus skips disabled tabs), or pressing a button all stay in sync."
        code={CONTROLLED_CODE}
      >
        <ControlledExample />
      </ExampleBlock>

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — variants, sizes, orientations, slots, and states. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Variants"
        description="underline (default) for primary page sections · pill for compact in-page view switches. Plain labels — the canonical minimal strip."
        code={`<Tabs aria-label="Sections" variant="underline" items={items} />

<Tabs aria-label="Sections" variant="pill" items={items} />`}
      >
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

      <ExampleBlock
        title="Sizes"
        description="Three visibly-distinct steps (~32 / 40 / 48px tall). Each step changes more than padding, so they never blur: sm → md steps the icon (16px → 20px), md → lg steps the text (14px → 16px)."
        code={`<Tabs aria-label="Sections" size="sm" items={items} />

<Tabs aria-label="Sections" size="md" items={items} />

<Tabs aria-label="Sections" size="lg" items={items} />`}
      >
        <div className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">sm — 14px text · 16px icon</span>
            <DemoTabs ariaLabel="Small tabs" size="sm" showIcons />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">md (default) — 14px text · 20px icon</span>
            <DemoTabs ariaLabel="Medium tabs" size="md" showIcons />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">lg — 16px text · 20px icon</span>
            <DemoTabs ariaLabel="Large tabs" size="lg" showIcons />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Variant × orientation"
        description="Every combination: underline / pill, each horizontal (bottom-edge indicator / pill row) and vertical (left-edge indicator / stacked pills)."
        code={`<Tabs aria-label="Sections" variant="underline" orientation="horizontal" items={items} />

<Tabs aria-label="Sections" variant="underline" orientation="vertical" items={items} />

<Tabs aria-label="Sections" variant="pill" orientation="horizontal" items={items} />

<Tabs aria-label="Sections" variant="pill" orientation="vertical" items={items} />`}
      >
        <div className="grid w-full gap-10 lg:grid-cols-2">
          {COMBOS.map((cmb) => (
            <div key={cmb.key} className="flex flex-col gap-2">
              <span className="text-sm font-medium text-fg-muted">{cmb.label}</span>
              <DemoTabs ariaLabel={cmb.label} variant={cmb.variant} orientation={cmb.orientation} />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Slots — icons, counts, trailing"
        description="Per item: a leading icon (before the label, recolored to match state) and a free-form trailing node. A <Badge> in the trailing slot self-configures to the tab-badge look (decorative, brand-soft when active) with no extra props; the slot equally takes a status dot or an external-link glyph."
        code={`items={[
  { value: "inbox", label: "Inbox", leading: <Inbox />, trailing: <Indicator size="sm" color="brand" /> },
  { value: "members", label: "Members", leading: <Users />, trailing: <Badge>8</Badge> },
  { value: "docs", label: "Docs", leading: <BookOpen />, trailing: <ExternalLink /> },
]}`}
      >
        <div className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">leading icons</span>
            <DemoTabs ariaLabel="Tabs with icons" showIcons />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">count badges</span>
            <DemoTabs ariaLabel="Tabs with counts" tabs={COUNT_TABS} defaultValue="open" showCounts />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">trailing content</span>
            <Tabs aria-label="Tabs with trailing content" defaultValue="inbox" items={TRAILING_ITEMS} className="w-full" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Icon-only"
        description="Omit label and set ariaLabel — the icon is decorative, so ariaLabel becomes the tab's accessible name. Keep this for tight toolbars where the icons are unambiguous."
        code={`items={[
  { value: "overview", ariaLabel: "Overview", leading: <House /> },
  { value: "analytics", ariaLabel: "Analytics", leading: <BarChart3 /> },
]}`}
      >
        <Tabs aria-label="Icon-only sections" defaultValue="overview" items={ICON_ONLY_ITEMS} className="w-full" />
      </ExampleBlock>

      <ExampleBlock
        title="Fitted / full-width"
        description="Tabs share the strip's width evenly — a layout-only className per item (flex-1); the pill track additionally takes listClassName='grid w-full' so its inner strip stretches. Common for mobile-style segmented layouts."
        code={`items={[
  { value: "day", label: "Day", className: "flex-1", content: … },
  { value: "week", label: "Week", className: "flex-1", content: … },
  { value: "month", label: "Month", className: "flex-1", content: … },
]}`}
      >
        <div className="flex w-full max-w-md flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">underline</span>
            <Tabs aria-label="Fitted underline tabs" defaultValue="week" items={FITTED_ITEMS} className="w-full" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">pill</span>
            <Tabs aria-label="Fitted pill tabs" variant="pill" defaultValue="week" items={FITTED_ITEMS} listClassName="grid w-full" className="w-full" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled tab"
        description="A single disabled tab fades to opacity-50 (label, icon, and chip together — the color is kept) and is non-interactive: Arrow / Home / End can land on it (focusable, per the ARIA tabs pattern) but it never activates a panel."
        code={`{/* one item carries \`disabled: true\` — faded + non-interactive in both variants */}
<Tabs aria-label="Settings" items={items} />

<Tabs aria-label="Settings" variant="pill" items={items} />`}
      >
        <div className="flex w-full flex-col gap-10">
          <DemoTabs ariaLabel="Underline tabs with a disabled tab" tabs={DISABLED_TABS} showIcons showCounts />
          <DemoTabs ariaLabel="Pill tabs with a disabled tab" tabs={DISABLED_TABS} variant="pill" showIcons showCounts />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Focus & hover"
        description="Keyboard focus paints a 2px brand outline offset 2px outside the tab — a true CSS outline (outset), never clipped, no halo over the pill's muted track. Hovering an unselected tab moves its text one step (fg-muted → fg-secondary); the selected tab doesn't react (its color is owned by the indicator)."
        code={`<Tabs aria-label="Sections" items={items} />

<Tabs aria-label="Sections" variant="pill" items={items} />`}
      >
        <div className="flex w-full flex-col gap-10">
          <DemoTabs ariaLabel="Focus and hover (underline)" />
          <DemoTabs ariaLabel="Focus and hover (pill)" variant="pill" />
        </div>
      </ExampleBlock>
    </div>
  );
}
