import * as React from "react";

import {
  Card,
  cn,
  Avatar,
  Badge,
  Button,
  Dialog,
  Drawer,
  Indicator,
  Input,
  Table,
  Tabs,
  useTable,
  type TableColumns,
  type TabItem,
  type TabsOrientation,
  type TabsSize,
  type TabsVariant,
} from "../../src";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BarChart01Icon,
  Bell01Icon,
  BookOpen01Icon,
  CreditCard01Icon,
  File02Icon,
  Home01Icon,
  Inbox01Icon,
  LinkExternal01Icon,
  ListIcon,
  Settings01Icon,
  User01Icon,
  Users01Icon,
} from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[220px] min-w-0 items-start", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

type DemoTab = {
  value: string;
  label: string;
  icon: React.ReactNode;
  iconName?: string;
  count?: number;
  body: string;
};

const SECTION_TABS: DemoTab[] = [
  { value: "overview", label: "Overview", icon: <Home01Icon />, body: "A summary of recent activity, key metrics, and anything that needs your attention." },
  {
    value: "members",
    label: "Members",
    icon: <Users01Icon />,
    count: 8,
    body: "Everyone with access to this workspace, their roles, and any pending invitations.",
  },
  { value: "settings", label: "Settings", icon: <Settings01Icon />, body: "Workspace name, billing, security, and notification preferences." },
];

const COUNT_TABS: DemoTab[] = [
  { value: "all", label: "All", icon: <ListIcon />, count: 24, body: "Every item across all states." },
  { value: "open", label: "Open", icon: <Inbox01Icon />, count: 8, body: "Items that still need action." },
  { value: "closed", label: "Closed", icon: <File02Icon />, count: 16, body: "Resolved and archived items." },
];

/** Account sections — the disabled story/reference disable ONE of these by value. */
const ACCOUNT_TABS: DemoTab[] = [
  { value: "profile", label: "Profile", icon: <User01Icon />, iconName: "User01Icon", body: "Your name, avatar, and public details." },
  {
    value: "notifications",
    label: "Notifications",
    icon: <Bell01Icon />,
    iconName: "Bell01Icon",
    count: 4,
    body: "Choose what you get notified about and where.",
  },
  {
    value: "billing",
    label: "Billing",
    icon: <CreditCard01Icon />,
    iconName: "CreditCard01Icon",
    body: "Upgrade to a paid plan to manage billing and invoices.",
  },
];

const COMBOS = [
  { key: "uh", label: "underline · horizontal", variant: "underline", orientation: "horizontal" },
  { key: "uv", label: "underline · vertical", variant: "underline", orientation: "vertical" },
  { key: "ph", label: "pill · horizontal", variant: "pill", orientation: "horizontal" },
  { key: "pv", label: "pill · vertical", variant: "pill", orientation: "vertical" },
] as const;

/** Long labels + a crowded set — exercises whitespace-nowrap in a width-constrained strip. */
const OVERFLOW_TABS: DemoTab[] = [
  { value: "overview", label: "Overview & activity", icon: <Home01Icon />, iconName: "Home01Icon", body: "A summary of recent activity and key metrics." },
  {
    value: "team",
    label: "Team members & permissions",
    icon: <Users01Icon />,
    iconName: "Users01Icon",
    count: 128,
    body: "Everyone with access, their roles, and pending invitations.",
  },
  {
    value: "integrations",
    label: "Integrations & connected apps",
    icon: <BarChart01Icon />,
    iconName: "BarChart01Icon",
    body: "Third-party apps connected to this workspace.",
  },
  {
    value: "billing",
    label: "Billing, invoices & usage limits",
    icon: <CreditCard01Icon />,
    iconName: "CreditCard01Icon",
    body: "Plan, payment method, invoices, and usage caps.",
  },
  {
    value: "settings",
    label: "Advanced workspace settings",
    icon: <Settings01Icon />,
    iconName: "Settings01Icon",
    body: "Security, notifications, and danger-zone actions.",
  },
];

/** A long run of short tabs — more than fit in a constrained container, so the strip overflows and
 *  the built-in scroll + edge fade (always on, no prop) kicks in. */
const MANY_TABS: DemoTab[] = [
  { value: "overview", label: "Overview", icon: <Home01Icon />, iconName: "Home01Icon", body: "A summary of recent activity and key metrics." },
  { value: "analytics", label: "Analytics", icon: <BarChart01Icon />, iconName: "BarChart01Icon", body: "Charts, funnels, and trends over time." },
  { value: "members", label: "Members", icon: <Users01Icon />, iconName: "Users01Icon", count: 8, body: "Everyone with access and their roles." },
  { value: "inbox", label: "Inbox", icon: <Inbox01Icon />, iconName: "Inbox01Icon", count: 3, body: "Items that still need action." },
  { value: "drafts", label: "Drafts", icon: <File02Icon />, iconName: "File02Icon", body: "Work in progress you haven't published." },
  { value: "docs", label: "Docs", icon: <BookOpen01Icon />, iconName: "BookOpen01Icon", body: "Guides and reference material." },
  { value: "billing", label: "Billing", icon: <CreditCard01Icon />, iconName: "CreditCard01Icon", body: "Plan, payment method, and invoices." },
  {
    value: "notifications",
    label: "Notifications",
    icon: <Bell01Icon />,
    iconName: "Bell01Icon",
    count: 4,
    body: "Choose what you get notified about and where.",
  },
  { value: "activity", label: "Activity", icon: <ListIcon />, iconName: "ListIcon", body: "A running log of everything that happened." },
  { value: "profile", label: "Profile", icon: <User01Icon />, iconName: "User01Icon", body: "Your name, avatar, and public details." },
  { value: "links", label: "Links", icon: <LinkExternal01Icon />, iconName: "LinkExternal01Icon", body: "External resources connected to this workspace." },
  { value: "settings", label: "Settings", icon: <Settings01Icon />, iconName: "Settings01Icon", body: "Workspace name, security, and preferences." },
];

/* ---------------------------------------------------------------- helpers */

/** Renders one tab's panel content (heading + supporting copy). */
function PanelBody({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex max-w-prose flex-col gap-1 pt-1">
      <p className="text-sm font-semibold text-primary">{title}</p>
      <p className="text-sm text-tertiary">{body}</p>
    </div>
  );
}

/** Maps a `DemoTab[]` to flat `items` (label + panel body), opting icons/counts in per block.
 *  A count renders as a seamless `<Badge>` in the trailing slot — it inherits the tab's color. */
function demoItems(tabs: DemoTab[], { showIcons, showCounts }: { showIcons?: boolean; showCounts?: boolean } = {}): TabItem[] {
  return tabs.map((t) => ({
    value: t.value,
    label: t.label,
    leading: showIcons ? t.icon : undefined,
    trailing:
      showCounts && t.count != null ? (
        <Badge seamless shape="pill" size="sm">
          {t.count}
        </Badge>
      ) : undefined,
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
  className,
}: {
  ariaLabel: string;
  tabs?: DemoTab[];
  variant?: TabsVariant;
  size?: TabsSize;
  orientation?: TabsOrientation;
  defaultValue?: string;
  showIcons?: boolean;
  showCounts?: boolean;
  className?: string;
}) {
  return (
    <Tabs
      aria-label={ariaLabel}
      items={demoItems(tabs, { showIcons, showCounts })}
      variant={variant}
      size={size}
      orientation={orientation}
      defaultValue={defaultValue}
      className={`w-full${className ? ` ${className}` : ""}`}
    />
  );
}

/* ---------------------------------------------------------------- shared shells */

/** One behavioral story = a live preview + the controls that drive it (+ note/code footer). */
/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type PlaygroundTab = { value: string; label: string; icon: React.ReactNode; iconName: string; count?: number; trailing?: boolean; body: string };

const PLAYGROUND_TABS: PlaygroundTab[] = [
  { value: "overview", label: "Overview", icon: <Home01Icon />, iconName: "Home01Icon", body: "A summary of recent activity and key metrics." },
  {
    value: "analytics",
    label: "Analytics",
    icon: <BarChart01Icon />,
    iconName: "BarChart01Icon",
    trailing: true,
    body: "Charts, funnels, and trends over time.",
  },
  { value: "members", label: "Members", icon: <Users01Icon />, iconName: "Users01Icon", count: 8, body: "Everyone with access and their roles." },
  { value: "settings", label: "Settings", icon: <Settings01Icon />, iconName: "Settings01Icon", body: "Workspace name, billing, and preferences." },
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
  fitted: boolean;
};

function buildTabsCode(c: Cfg): string {
  const rootAttrs = [`  aria-label="Account sections"`, `  defaultValue="${c.active}"`];
  if (c.variant !== "underline") rootAttrs.push(`  variant="${c.variant}"`);
  if (c.size !== "md") rootAttrs.push(`  size="${c.size}"`);
  if (c.orientation !== "horizontal") rootAttrs.push(`  orientation="${c.orientation}"`);
  if (c.fitted) rootAttrs.push(`  fitted`);

  const itemLines = PLAYGROUND_TABS.map((t) => {
    const parts = [`value: "${t.value}"`, `label: "${t.label}"`];
    if (c.icons) parts.push(`leading: <${t.iconName} />`);
    // A count is a seamless <Badge> in the trailing slot; the plain dot is the alternate trailing node.
    if (c.counts && t.count != null) parts.push(`trailing: <Badge seamless shape="pill" size="sm">${t.count}</Badge>`);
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
    trailing:
      c.counts && t.count != null ? (
        <Badge seamless shape="pill" size="sm">
          {t.count}
        </Badge>
      ) : c.trailing && t.trailing ? (
        <Indicator size="sm" color="brand" />
      ) : undefined,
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
    fitted: false,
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
        <h3 className="text-lg font-semibold text-primary">Tabs playground</h3>
        <p className="text-sm text-tertiary">Configure the strip, switch tabs, and copy the code. The whole control renders from one flat `items` array.</p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="lg" className="flex min-h-[220px] min-w-0">
          <Tabs
            aria-label="Account sections"
            items={playgroundItems(cfg)}
            variant={cfg.variant}
            size={cfg.size}
            orientation={cfg.orientation}
            value={cfg.active}
            onValueChange={(v) => set("active", v)}
            fitted={cfg.fitted}
            className="w-full"
          />
        </Card>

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
          <ControlToggle label="Fitted (equal widths)" checked={cfg.fitted} onChange={(v) => set("fitted", v)} />
          <ControlToggle label="Disabled tab" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </Card>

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
    <p className="text-sm font-semibold text-primary">{title}</p>
    <p className="text-sm text-tertiary">{body}</p>
  </div>
);

const MEMBERS: Record<string, string[]> = {
  active: ["Olivia Rhye", "Phoenix Baker", "Lana Steiner"],
  invited: ["Demi Wilkinson", "Candice Wu"],
  suspended: [],
};

const MemberList = ({ view }: { view: string }) => {
  const names = MEMBERS[view] ?? [];
  if (names.length === 0) return <p className="pt-1 text-sm text-tertiary">No {view} members.</p>;
  return (
    <ul className="flex flex-col gap-3 pt-1">
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3">
          <Avatar name={name} size="sm" />
          <span className="text-sm font-medium text-primary">{name}</span>
        </li>
      ))}
    </ul>
  );
};

const [section, setSection] = React.useState("overview");

// A count chip is announced (slots never hide the caller's node), and adjacent inline text composes
// with no separator — so \`ariaLabel\` names the tab instead of it reading "Active21".
const memberViews = [
  { value: "active", label: "Active", ariaLabel: "Active, 21 members", trailing: <Badge seamless shape="pill" size="sm">21</Badge>, content: <MemberList view="active" /> },
  { value: "invited", label: "Invited", ariaLabel: "Invited, 3 members", trailing: <Badge seamless shape="pill" size="sm">3</Badge>, content: <MemberList view="invited" /> },
  { value: "suspended", label: "Suspended", ariaLabel: "Suspended, 0 members", trailing: <Badge seamless shape="pill" size="sm">0</Badge>, content: <MemberList view="suspended" /> },
];

<Tabs
  aria-label="Workspace settings"
  value={section}
  onValueChange={setSection}
  items={[
    {
      value: "overview",
      label: "Overview",
      leading: <Home01Icon />,
      // a button INSIDE a panel drives the same controlled state
      content: (
        <div className="flex flex-col items-start gap-3">
          <Panel title="Acme workspace" body="24 members · 6 integrations connected · free plan (Billing unlocks on upgrade — its tab is disabled)." />
          <Button size="sm" trailing={<ArrowRightIcon />} onClick={() => setSection("members")}>
            Review members
          </Button>
        </div>
      ),
    },
    {
      value: "members",
      label: "Members",
      ariaLabel: "Members, 24",
      leading: <Users01Icon />,
      trailing: <Badge seamless shape="pill" size="sm">24</Badge>,
      // a nested Tabs is just another item's content — its own pill/sm context
      content: <Tabs aria-label="Member views" variant="pill" size="sm" items={memberViews} />,
    },
    {
      value: "integrations",
      label: "Integrations",
      leading: <BarChart01Icon />,
      trailing: <Indicator size="sm" color="success" />,
      keepMounted: true, // the webhook draft survives leaving and coming back
      content: <Input label="Webhook URL" placeholder="https://example.com/hooks/acme" />,
    },
    {
      value: "billing",
      label: "Billing",
      leading: <CreditCard01Icon />,
      disabled: true,
      content: <Panel title="Billing" body="Unreachable while the tab is disabled." />,
    },
  ]}
/>`;

function MemberList({ view }: { view: string }) {
  const members = MEMBERS[view] ?? [];
  if (members.length === 0) return <p className="pt-1 text-sm text-tertiary">No {view} members.</p>;
  return (
    <ul className="flex flex-col gap-3 pt-1">
      {members.map((m) => (
        <li key={m.email} className="flex items-center gap-3">
          <Avatar name={m.name} size="sm" />
          <div className="flex flex-col">
            <span className="text-sm font-medium text-primary">{m.name}</span>
            <span className="text-sm text-tertiary">{m.email}</span>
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
    // The count chip is ANNOUNCED (a slot never hides the caller's node), and adjacent inline text
    // composes with no separator — so name the tab instead of letting it read "Active21".
    ariaLabel: `${v.label}, ${v.count} members`,
    trailing: (
      <Badge seamless shape="pill" size="sm">
        {v.count}
      </Badge>
    ),
    content: <MemberList view={v.value} />,
  }));

  const items: TabItem[] = [
    {
      value: "overview",
      label: "Overview",
      leading: <Home01Icon />,
      content: (
        <div className="flex flex-col items-start gap-3">
          <PanelBody title="Acme workspace" body="24 members · 6 integrations connected · free plan (Billing unlocks on upgrade — its tab is disabled)." />
          <Button size="sm" trailing={<ArrowRightIcon />} onClick={() => setSection("members")}>
            Review members
          </Button>
        </div>
      ),
    },
    {
      value: "members",
      label: "Members",
      ariaLabel: "Members, 24",
      leading: <Users01Icon />,
      trailing: (
        <Badge seamless shape="pill" size="sm">
          24
        </Badge>
      ),
      content: <Tabs aria-label="Member views" variant="pill" size="sm" items={memberViews} className="w-full" />,
    },
    {
      value: "integrations",
      label: "Integrations",
      leading: <BarChart01Icon />,
      trailing: <Indicator size="sm" color="success" />,
      keepMounted: true,
      content: (
        <Input label="Webhook URL" placeholder="https://example.com/hooks/acme" hint="This panel is keepMounted — leave and come back; your draft survives." />
      ),
    },
    {
      value: "billing",
      label: "Billing",
      leading: <CreditCard01Icon />,
      disabled: true,
      content: <PanelBody title="Billing" body="Unreachable while the tab is disabled." />,
    },
  ];

  return (
    <Card variant="outlined" padding="none" className="w-full max-w-2xl p-5">
      <Tabs aria-label="Workspace settings" value={section} onValueChange={setSection} items={items} className="w-full" />
    </Card>
  );
}

/* -------- Segmented filter over a real list (pill) --------------------------- */

type Invoice = { id: string; client: string; amount: string; status: "open" | "overdue" | "paid" };

const INVOICE_ROWS: Invoice[] = [
  { id: "INV-2049", client: "Acme Corp", amount: "$4,200.00", status: "paid" },
  { id: "INV-2048", client: "Globex", amount: "$1,180.00", status: "open" },
  { id: "INV-2047", client: "Initech", amount: "$780.00", status: "open" },
  { id: "INV-2046", client: "Umbrella Co", amount: "$2,640.00", status: "open" },
  { id: "INV-2045", client: "Soylent", amount: "$960.00", status: "paid" },
];

const INVOICE_FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
] as const;

const invoicesFor = (status: string) => INVOICE_ROWS.filter((r) => status === "all" || r.status === status);

function InvoiceRows({ status }: { status: string }) {
  const rows = invoicesFor(status);
  if (rows.length === 0) return <p className="pt-3 text-sm text-tertiary">No {status} invoices.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border-secondary pt-1">
      {rows.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
          <span className="font-medium text-primary">{r.client}</span>
          <span className="text-tertiary tabular-nums">{r.amount}</span>
        </li>
      ))}
    </ul>
  );
}

type FilterCfg = { size: "sm" | "md"; counts: boolean; fitted: boolean };

const FILTER_SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
] as const;

/** Serializes from the SAME config the preview renders from (counts · fitted · size). */
function buildFilterCode(c: FilterCfg): string {
  const itemLines = INVOICE_FILTERS.map((f) => {
    const parts = [`value: "${f.value}"`, `label: "${f.label}"`];
    if (c.counts) parts.push(`trailing: <Badge seamless shape="pill" size="sm">${invoicesFor(f.value).length}</Badge>`);
    parts.push(`content: <Rows status="${f.value}" />`);
    return `    { ${parts.join(", ")} },`;
  });

  const rootAttrs = [`  aria-label="Filter invoices"`, `  variant="pill"`];
  if (c.size !== "md") rootAttrs.push(`  size="${c.size}"`);
  rootAttrs.push(`  value={status}`, `  onValueChange={setStatus}`);
  // A fitted (full-width) segmented control: every tab grows to the same width.
  if (c.fitted) rootAttrs.push(`  fitted`);

  return `const INVOICES = [
${INVOICE_ROWS.map((r) => `  { id: "${r.id}", client: "${r.client}", amount: "${r.amount}", status: "${r.status}" },`).join("\n")}
];

const Rows = ({ status }: { status: string }) => {
  const rows = INVOICES.filter((r) => status === "all" || r.status === status);
  if (rows.length === 0) return <p className="pt-3 text-sm text-tertiary">No {status} invoices.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border-secondary pt-1">
      {rows.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
          <span className="font-medium text-primary">{r.client}</span>
          <span className="text-tertiary tabular-nums">{r.amount}</span>
        </li>
      ))}
    </ul>
  );
};

const [status, setStatus] = React.useState("all");

<Tabs
${rootAttrs.join("\n")}
  items={[
${itemLines.join("\n")}
  ]}
/>`;
}

function SegmentedFilterPlayground() {
  const [cfg, setCfg] = React.useState<FilterCfg>({ size: "sm", counts: true, fitted: false });
  const [status, setStatus] = React.useState<string>("all");

  const items: TabItem[] = INVOICE_FILTERS.map((f) => ({
    value: f.value,
    label: f.label,
    trailing: cfg.counts ? (
      <Badge seamless shape="pill" size="sm">
        {invoicesFor(f.value).length}
      </Badge>
    ) : undefined,
    content: <InvoiceRows status={f.value} />,
  }));

  return (
    <StoryPlayground
      title="Segmented filter"
      description="The pill variant reads as a segmented control, so it is the natural filter above a list: the tabs ARE the statuses, each panel is the same list narrowed. Counts live in the trailing slot as a seamless <Badge> (it inherits the tab's color), and a fitted strip stretches the segments edge-to-edge."
      preview={
        <div className="flex w-full max-w-md flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <p className="text-sm font-semibold text-primary">Invoices</p>
            <p className="text-sm text-tertiary tabular-nums">{invoicesFor(status).length} shown</p>
          </div>
          <Tabs
            aria-label="Filter invoices"
            variant="pill"
            size={cfg.size}
            value={status}
            onValueChange={setStatus}
            items={items}
            fitted={cfg.fitted}
            className="w-full"
          />
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={FILTER_SIZE_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, size: v }))} />
          </Field>
          <ControlToggle label="Count badges" checked={cfg.counts} onChange={(v) => setCfg((c) => ({ ...c, counts: v }))} />
          <ControlToggle label="Fitted (full width)" checked={cfg.fitted} onChange={(v) => setCfg((c) => ({ ...c, fitted: v }))} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            Filtering is just the active <code>value</code> — every panel holds the same list, narrowed. An empty result (Overdue: 0) is ordinary panel content,
            not a special Tabs state.
          </p>
          <CodeBlock code={buildFilterCode(cfg)} />
        </div>
      }
    />
  );
}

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
  // A vertical strip only scrolls once something bounds its height — `className` is that hook.
  const listAttr = orientation === "vertical" ? `\n    className="max-h-60"` : "";
  const orient = orientation === "vertical" ? `\n    orientation="vertical"` : "";
  const itemLines = tabs.map((t) => {
    const parts = [`value: "${t.value}"`, `label: "${t.label}"`, `leading: <${t.iconName} />`];
    if (t.count != null) parts.push(`trailing: <Badge seamless shape="pill" size="sm">${t.count}</Badge>`);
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
      description="Labels never wrap. When the strip outgrows its container it scrolls along its axis — built in, always on, no prop — with the native scrollbar hidden: a soft edge fade is the sole overflow affordance, marking the side that still has hidden tabs. The clip is applied only while it actually overflows (a scroll box would otherwise shear the pill shadow and the outset focus outline), and the underline baseline sits on a static wrapper, so the border stays crisp while the tabs scroll."
      preview={
        <div className={vertical ? "w-full" : "w-full max-w-md min-w-0"}>
          <DemoTabs
            key={`${orientation}-${dataset}`}
            ariaLabel="Overflowing tab strip"
            tabs={tabs}
            orientation={orientation}
            showIcons
            showCounts
            className={vertical ? "max-h-60" : undefined}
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
          <p className="text-sm text-tertiary">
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
          <Input label="Note (uncontrolled)" placeholder="Type here, switch tabs, come back…" />
        </div>
      ),
    },
    {
      value: "preview",
      label: "Preview",
      content: (
        <p className="max-w-prose pt-4 text-sm text-tertiary">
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
          <Input label="Note (uncontrolled)" placeholder="Type here, switch tabs, come back…" />
        </div>
      ),
    },
    {
      value: "preview",
      label: "Preview",
      content: (
        <p className="max-w-prose pt-4 text-sm text-tertiary">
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
          <p className="text-sm text-tertiary">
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

/** Serializes from the SAME config the preview renders from (variant · orientation). */
function buildControlledCode(variant: TabsVariant, orientation: TabsOrientation): string {
  const rootAttrs = [`  aria-label="Setup steps"`];
  if (variant !== "underline") rootAttrs.push(`  variant="${variant}"`);
  if (orientation !== "horizontal") rootAttrs.push(`  orientation="${orientation}"`);
  rootAttrs.push(`  value={step}`, `  onValueChange={setStep}`);

  return `const Panel = ({ title, body }: { title: string; body: string }) => (
  <div className="flex max-w-prose flex-col gap-1 pt-1">
    <p className="text-sm font-semibold text-primary">{title}</p>
    <p className="text-sm text-tertiary">{body}</p>
  </div>
);

const STEPS = [
${WIZARD_STEPS.map((s) => `  { value: "${s.value}", label: "${s.label}", body: "${s.body}" },`).join("\n")}
];

// One state, three drivers: clicking a tab, arrow keys, and the Back/Next buttons.
const [step, setStep] = React.useState("details");
const index = STEPS.findIndex((s) => s.value === step);

<Tabs
${rootAttrs.join("\n")}
  items={STEPS.map((s) => ({ value: s.value, label: s.label, content: <Panel title={s.label} body={s.body} /> }))}
/>

{/* external controls write the SAME state — the strip (and the roving focus) follow */}
<Button variant="secondary" size="sm" leading={<ArrowLeftIcon />} disabled={index <= 0} onClick={() => setStep(STEPS[index - 1].value)}>
  Back
</Button>
<Button size="sm" trailing={<ArrowRightIcon />} disabled={index >= STEPS.length - 1} onClick={() => setStep(STEPS[index + 1].value)}>
  Next
</Button>`;
}

function ControlledPlayground() {
  const [variant, setVariant] = React.useState<TabsVariant>("underline");
  const [orientation, setOrientation] = React.useState<TabsOrientation>("horizontal");
  const [step, setStep] = React.useState<string>("details");
  const index = WIZARD_STEPS.findIndex((s) => s.value === step);

  const items: TabItem[] = WIZARD_STEPS.map((s) => ({ value: s.value, label: s.label, content: <PanelBody title={s.label} body={s.body} /> }));

  return (
    <StoryPlayground
      title="Selection & keyboard"
      description="Pass value + onValueChange to own the active tab. The strip activates on focus, so ← / → (↑ / ↓ when vertical) both move focus and switch the panel; Home / End jump to the ends, and Tab leaves the strip for the panel — the whole strip is one tab stop (roving focus, per the ARIA tabs pattern)."
      preview={
        <div className="flex w-full max-w-lg flex-col gap-4">
          <Tabs aria-label="Setup steps" variant={variant} orientation={orientation} value={step} onValueChange={setStep} items={items} className="w-full" />
          <div className="flex items-center justify-between">
            <Button variant="secondary" size="sm" leading={<ArrowLeftIcon />} disabled={index <= 0} onClick={() => setStep(WIZARD_STEPS[index - 1]!.value)}>
              Back
            </Button>
            <span className="text-sm text-tertiary tabular-nums">
              Step {index + 1} of {WIZARD_STEPS.length}
            </span>
            <Button size="sm" trailing={<ArrowRightIcon />} disabled={index >= WIZARD_STEPS.length - 1} onClick={() => setStep(WIZARD_STEPS[index + 1]!.value)}>
              Next
            </Button>
          </div>
        </div>
      }
      controls={
        <>
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={variant} options={VARIANT_OPTIONS} onChange={(v) => setVariant(v)} />
          </Field>
          <Field label="Orientation">
            <SegmentedControl aria-label="Orientation" value={orientation} options={ORIENTATION_OPTIONS} onChange={(v) => setOrientation(v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            Selected: <code>{step}</code>. Focus a tab and press {orientation === "horizontal" ? "← / →" : "↑ / ↓"} — the panel follows immediately; the
            Back/Next buttons write the same state, so every driver stays in sync.
          </p>
          <CodeBlock code={buildControlledCode(variant, orientation)} />
        </div>
      }
    />
  );
}

/* -------- Disabled tab: focusable, never activates --------------------------- */

const DISABLED_CHOICES = [
  { value: "billing", label: "Billing" },
  { value: "notifications", label: "Notifications" },
  { value: "none", label: "None" },
];

/** Account items with exactly one tab disabled (`"none"` disables nothing). */
function disabledItems(disabledValue: string): TabItem[] {
  return ACCOUNT_TABS.map((t) => ({
    value: t.value,
    label: t.label,
    leading: t.icon,
    trailing:
      t.count != null ? (
        <Badge seamless shape="pill" size="sm">
          {t.count}
        </Badge>
      ) : undefined,
    disabled: t.value === disabledValue,
    content: <PanelBody title={t.label} body={t.body} />,
  }));
}

function buildDisabledCode(variant: TabsVariant, disabledValue: string): string {
  const itemLines = ACCOUNT_TABS.map((t) => {
    const parts = [`value: "${t.value}"`, `label: "${t.label}"`, `leading: <${t.iconName} />`];
    if (t.count != null) parts.push(`trailing: <Badge seamless shape="pill" size="sm">${t.count}</Badge>`);
    if (t.value === disabledValue) parts.push("disabled: true");
    parts.push(`content: <p>${t.label} content…</p>`);
    return `    { ${parts.join(", ")} },`;
  });

  return `<Tabs
  aria-label="Account settings"${variant !== "underline" ? `\n  variant="${variant}"` : ""}
  items={[
${itemLines.join("\n")}
  ]}
/>`;
}

function DisabledPlayground() {
  const [variant, setVariant] = React.useState<TabsVariant>("underline");
  const [disabledValue, setDisabledValue] = React.useState<string>("billing");
  const [active, setActive] = React.useState<string>("profile");

  return (
    <StoryPlayground
      title="Disabled tab"
      description="A tab that exists but isn't reachable yet (Billing on a free plan) carries disabled: true. It fades to opacity-50 — label, icon, and count chip together, keeping its color rather than graying out — and stops activating: clicking does nothing, and arrow keys may land focus on it (it stays focusable, per the ARIA tabs pattern) without ever swapping the panel."
      preview={
        <div className="flex w-full max-w-lg flex-col gap-3">
          <Tabs
            aria-label="Account settings"
            variant={variant}
            value={active}
            onValueChange={setActive}
            items={disabledItems(disabledValue)}
            className="w-full"
          />
        </div>
      }
      controls={
        <>
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={variant} options={VARIANT_OPTIONS} onChange={(v) => setVariant(v)} />
          </Field>
          <ControlSelect label="Disabled tab" value={disabledValue} options={DISABLED_CHOICES} onChange={setDisabledValue} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            Active panel: <code>{active}</code>. Arrow onto the disabled tab — focus moves onto it, the panel stays where it was; arrow once more and the next
            enabled tab activates.
          </p>
          <CodeBlock code={buildDisabledCode(variant, disabledValue)} />
        </div>
      }
    />
  );
}

/* ============================================================================ */
/*  REFERENCE — the exhaustive matrix (appendix)                                */
/* ============================================================================ */

const ICON_ONLY_ITEMS: TabItem[] = [
  {
    value: "overview",
    ariaLabel: "Overview",
    leading: <Home01Icon />,
    content: <PanelBody title="Overview" body="A summary of recent activity and key metrics." />,
  },
  {
    value: "analytics",
    ariaLabel: "Analytics",
    leading: <BarChart01Icon />,
    content: <PanelBody title="Analytics" body="Charts, funnels, and trends over time." />,
  },
  { value: "members", ariaLabel: "Members", leading: <Users01Icon />, content: <PanelBody title="Members" body="Everyone with access and their roles." /> },
  {
    value: "settings",
    ariaLabel: "Settings",
    leading: <Settings01Icon />,
    content: <PanelBody title="Settings" body="Workspace name, billing, and preferences." />,
  },
];

const TRAILING_ITEMS: TabItem[] = [
  {
    value: "inbox",
    label: "Inbox",
    leading: <Inbox01Icon />,
    trailing: <Indicator size="sm" color="brand" />,
    content: <PanelBody title="Inbox" body="A brand status dot in the trailing slot flags unread items." />,
  },
  { value: "drafts", label: "Drafts", leading: <File02Icon />, content: <PanelBody title="Drafts" body="No trailing node — the slot is optional per tab." /> },
  {
    value: "docs",
    label: "Docs",
    leading: <BookOpen01Icon />,
    trailing: <LinkExternal01Icon />,
    content: <PanelBody title="Docs" body="An external-link glyph hints this opens elsewhere." />,
  },
];

const FITTED_ITEMS: TabItem[] = [
  { value: "day", label: "Day", content: <PanelBody title="Day" body="Today's numbers, hour by hour." /> },
  { value: "week", label: "Week", content: <PanelBody title="Week" body="The last 7 days at a glance." /> },
  { value: "month", label: "Month", content: <PanelBody title="Month" body="Monthly totals and trends." /> },
];

/** Deliberately wider than the narrow container it is dropped into — the reference block pairs
 *  these unfitted (scrolls, labels whole) against fitted (equal thirds, labels truncated). */
const PRESSURE_ITEMS: TabItem[] = [
  {
    value: "notifications",
    label: "Notifications",
    leading: <Bell01Icon />,
    content: <PanelBody title="Notifications" body="Choose what you get notified about and where." />,
  },
  {
    value: "preferences",
    label: "Preferences",
    leading: <Settings01Icon />,
    trailing: (
      <Badge seamless shape="pill" size="sm">
        12
      </Badge>
    ),
    ariaLabel: "Preferences, 12 changed",
    content: <PanelBody title="Preferences" body="Language, time zone, and workspace defaults." />,
  },
  {
    value: "billing",
    label: "Billing & invoices",
    leading: <CreditCard01Icon />,
    ariaLabel: "Billing and invoices",
    content: <PanelBody title="Billing & invoices" body="Plan, payment method, and past invoices." />,
  },
];

/* ============================================================================ */
/*  STICKY STRIP — every host the strip can be pinned inside                    */
/* ============================================================================ */

/** Copy for a panel tall enough to scroll: `sticky` says nothing until something scrolls past it. */
const STICKY_COPY = [
  "Everything on this page belongs to one section, and the section is longer than the space it gets — which is the only condition under which pinning the strip changes anything.",
  "Scroll down. The tabs dock at the top of whatever box is doing the scrolling, and the panel keeps moving underneath them.",
  "Because the strip stays put, switching sections stays a single click away instead of a scroll back to the top and then a click.",
  "The backdrop behind the pinned strip is what stops this paragraph showing through it — on a surface that is not the page, hand it that surface's role.",
  "The strip releases at the bottom edge of its own Tabs, so a second tabset further down the page docks in turn without either of them knowing about the other.",
  "That is the whole feature: one boolean, plus two values only the host can know.",
];

/** The panel body used by every sticky demo. `px-4` lives HERE, not on the scroll box — a pinned
 *  strip only backs its own box, so the strip is full-bleed and the copy carries the gutter. */
function StickyPanel({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-3 px-4 py-4">
      <p className="text-sm font-semibold text-primary">{title}</p>
      {STICKY_COPY.map((line) => (
        <p key={line} className="max-w-prose text-sm text-tertiary">
          {line}
        </p>
      ))}
    </div>
  );
}

/** Tabs items whose panels are all tall. */
function stickyItems(tabs: DemoTab[], { showIcons = true }: { showIcons?: boolean } = {}): TabItem[] {
  return tabs.map((t) => ({
    value: t.value,
    label: t.label,
    leading: showIcons ? t.icon : undefined,
    content: <StickyPanel title={t.label} />,
  }));
}

/**
 * A block of ordinary content ABOVE the strip, inside the scrollport.
 *
 * Without it the strip starts life already at its dock offset, so scrolling produces no moment where
 * it visibly stops — and "is this pinned?" has no answer on screen. This is most acute on a VERTICAL
 * rail: nothing passes under a rail beside the panel, so the only cue is that it holds still while its
 * neighbour moves. Give it headroom and you watch it travel up, stop, and hold.
 */
function StickyLeadIn({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-1 px-4 pt-4 pb-2">
      <p className="text-md font-semibold text-primary">{title}</p>
      <p className="max-w-prose text-sm text-tertiary">Scroll: this heading leaves, the strip travels up to its offset and stops there.</p>
    </div>
  );
}

/** The fake app bar the offset story pins the strip beneath (h-10 = the 2.5rem offset below). */
function DemoAppBar() {
  return (
    <div className="sticky top-0 z-10 flex h-10 items-center gap-2 border-b border-secondary bg-primary px-4">
      <span className="text-sm font-semibold text-primary">Acme</span>
      <span className="text-sm text-tertiary">/ Workspace</span>
    </div>
  );
}

/**
 * The scrolling region of a sticky demo — a CHILD of the surface, never the surface itself.
 *
 * A `<Card padding="none">` redraws its hairline as an `::after` overlay (`SURFACE_EDGE_OVERLAY`),
 * and an absolutely-positioned child of a scroll container is anchored to the SCROLLED content box:
 * make the Card the scroller and its own edge slides up with the content, drawing a stray rule
 * straight across the middle of the panel. The Card keeps its static box, this div does the
 * scrolling, and `rounded-[inherit]` re-clips the content to the surface's corners.
 *
 * `overflow-x-hidden` is not decoration: `overflow-y: auto` on its own COMPUTES `overflow-x: auto`,
 * so the box quietly becomes a horizontal scroller too — and then any child that overflows sideways
 * for even one frame (an overflowing tab strip in the frame before its own clip lands) lets the
 * reader drag the entire panel out of alignment. Declaring the axis that does not scroll keeps a
 * vertical region vertical.
 */
const SCROLLPORT = "h-full overflow-x-hidden overflow-y-auto rounded-[inherit]";

/** Label above a stage, so a two-up comparison says which half is which. */
function StageLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-medium text-tertiary">{children}</span>;
}

const CHROME_OPTIONS = [
  { value: "none", label: "None" },
  { value: "bar", label: "App bar" },
] as const;

const DATASET_OPTIONS = [
  { value: "few", label: "4 tabs" },
  { value: "many", label: "12 tabs" },
] as const;

type StickyCfg = {
  sticky: boolean;
  variant: TabsVariant;
  orientation: TabsOrientation;
  fitted: boolean;
  chrome: "none" | "bar";
  dataset: "few" | "many";
};

/** The snippet's own panel helper — defined INSIDE the shown code so it stands alone, and shaped
 *  exactly like `StickyPanel` above so the code matches what the preview renders. */
const STICKY_PANEL_SNIPPET = `// one panel, tall enough that there is something to scroll past
const Panel = ({ title }: { title: string }) => (
  <div className="flex flex-col gap-3 px-4 py-4">
    <p className="text-sm font-semibold text-primary">{title}</p>
    <p className="max-w-prose text-sm text-tertiary">Everything on this page belongs to one section…</p>
    <p className="max-w-prose text-sm text-tertiary">Scroll down. The tabs dock at the top of the scrolling box…</p>
  </div>
);`;

/** Serialize the sticky playground: the scrollport, the optional app bar, then the strip. */
function buildStickyCode(c: StickyCfg): string {
  const tabs = c.dataset === "many" ? MANY_TABS.slice(0, 12) : SECTION_TABS;

  const classes = ["w-full"];
  // The offset is the app bar's height — a CSS var, because only the host knows its chrome.
  if (c.chrome === "bar") classes.push("[--tabs-sticky-top:2.5rem]");

  const attrs = [`  aria-label="Workspace sections"`];
  if (c.sticky) attrs.push(`  sticky`);
  if (c.variant !== "underline") attrs.push(`  variant="${c.variant}"`);
  if (c.orientation !== "horizontal") attrs.push(`  orientation="${c.orientation}"`);
  if (c.fitted) attrs.push(`  fitted`);
  attrs.push(`  className="${classes.join(" ")}"`);

  const items = tabs.map(
    (t) => `    { value: "${t.value}", label: "${t.label}", leading: <${t.iconName ?? "House"} />, content: <Panel title="${t.label}" /> },`
  );

  const bar =
    c.chrome === "bar"
      ? [
          `    {/* the app's own pinned bar — its height IS the strip's offset below */}`,
          `    <div className="sticky top-0 z-10 flex h-10 items-center gap-2 border-b border-secondary bg-primary px-4">`,
          `      <span className="text-sm font-semibold text-primary">Acme</span>`,
          `      <span className="text-sm text-tertiary">/ Workspace</span>`,
          `    </div>`,
          ``,
        ]
      : [];

  return [
    STICKY_PANEL_SNIPPET,
    ``,
    "{/* the scrollport: `sticky` docks to the nearest scrollable ancestor, which is this Card.",
    '    `padding="none"` keeps the strip full-bleed — its backdrop only covers its OWN box, so a',
    "    padded container would leave the gutters beside it uncovered. */}",
    `<Card variant="outlined" padding="none" className="h-64">`,
    `  <div className="h-full overflow-x-hidden overflow-y-auto rounded-[inherit]">`,
    `    {/* ordinary content above the strip — this is what makes the pin VISIBLE: the strip`,
    `        travels up to its offset and stops, instead of starting there. */}`,
    `    <div className="flex flex-col gap-1 px-4 pt-4 pb-2">`,
    `      <p className="text-md font-semibold text-primary">Acme workspace</p>`,
    `    </div>`,
    ``,
    ...bar,
    `    <Tabs`,
    ...attrs.map((a) => `    ${a}`),
    `      items={[`,
    ...items.map((i) => `    ${i}`),
    `      ]}`,
    `    />`,
    `  </div>`,
    `</Card>`,
  ].join("\n");
}

function StickyPlayground() {
  const [cfg, setCfg] = React.useState<StickyCfg>({
    sticky: true,
    variant: "underline",
    orientation: "horizontal",
    fitted: false,
    chrome: "none",
    dataset: "few",
  });

  function set<K extends keyof StickyCfg>(key: K, value: StickyCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const tabs = cfg.dataset === "many" ? MANY_TABS.slice(0, 12) : SECTION_TABS;

  return (
    <StoryPlayground
      title="Sticky strip — pin the tabs, scroll the panel"
      description="`sticky` keeps the strip reachable in a long section. It pins to the nearest scrollable ancestor — here, the bordered box — so the offset is 0 by default; switch the app bar on and the offset becomes its height via `--tabs-sticky-top`. Scroll the stage."
      layout="stack"
      bareStage
      stageClassName="min-h-0"
      preview={
        <Card variant="outlined" padding="none" className="h-64">
          <div className={SCROLLPORT}>
            {cfg.chrome === "bar" ? <DemoAppBar /> : null}
            <StickyLeadIn title="Acme workspace" />
            <Tabs
              aria-label="Workspace sections"
              items={stickyItems(tabs)}
              sticky={cfg.sticky}
              variant={cfg.variant}
              orientation={cfg.orientation}
              fitted={cfg.fitted}
              className={cn("w-full", cfg.chrome === "bar" && "[--tabs-sticky-top:2.5rem]")}
            />
          </div>
        </Card>
      }
      controls={
        <>
          <ControlToggle label="sticky" checked={cfg.sticky} onChange={(v) => set("sticky", v)} />
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          </Field>
          <Field label="Orientation">
            <SegmentedControl aria-label="Orientation" value={cfg.orientation} options={ORIENTATION_OPTIONS} onChange={(v) => set("orientation", v)} />
          </Field>
          <Field label="Chrome above the strip">
            <SegmentedControl aria-label="Chrome above the strip" value={cfg.chrome} options={CHROME_OPTIONS} onChange={(v) => set("chrome", v)} />
          </Field>
          <Field label="Tab count">
            <SegmentedControl aria-label="Tab count" value={cfg.dataset} options={DATASET_OPTIONS} onChange={(v) => set("dataset", v)} />
          </Field>
          <ControlToggle label="Fitted (equal widths)" checked={cfg.fitted} onChange={(v) => set("fitted", v)} />
        </>
      }
      footer={<CodeBlock code={buildStickyCode(cfg)} />}
    />
  );
}

/* -------- where it pins, and where it can't -------------------------------- */

const STICKY_HOSTS_CODE = `${STICKY_PANEL_SNIPPET}

const items = [
  { value: "overview", label: "Overview", leading: <Home01Icon />, content: <Panel title="Overview" /> },
  { value: "members", label: "Members", leading: <Users01Icon />, content: <Panel title="Members" /> },
];

{/* ✅ a scrollable box IS a scrollport — the strip docks to its top edge.
    The scroller is a CHILD of the Card: a full-bleed Card draws its hairline as an
    absolute ::after, which would scroll away with the content if the Card scrolled. */}
<Card variant="outlined" padding="none" className="h-64">
  <div className="h-full overflow-x-hidden overflow-y-auto rounded-[inherit]">
    <Tabs aria-label="Scrollable host" sticky items={items} className="w-full" />
  </div>
</Card>

{/* ❌ overflow-hidden captures the strip and never scrolls, so it can never pin —
    the panel is simply cut off. A dev-mode warning names this host in the console. */}
<Card variant="outlined" padding="none" className="h-64">
  <div className="h-full overflow-hidden rounded-[inherit]">
    <Tabs aria-label="Clipped host" sticky items={items} className="w-full" />
  </div>
</Card>`;

const STICKY_BACKDROP_CODE = `${STICKY_PANEL_SNIPPET}

const items = [{ value: "overview", label: "Overview", leading: <Home01Icon />, content: <Panel title="Overview" /> }];

{/* ❌ default backdrop is var(--color-bg-primary) — a seam against a sunken well */}
<Card variant="subtle" padding="none" className="h-64">
  <div className="h-full overflow-x-hidden overflow-y-auto rounded-[inherit]">
    <Tabs aria-label="Default backdrop" sticky items={items} className="w-full" />
  </div>
</Card>

{/* ✅ hand the strip the surface it actually sits on */}
<Card variant="subtle" padding="none" className="h-64">
  <div className="h-full overflow-x-hidden overflow-y-auto rounded-[inherit]">
    <Tabs aria-label="Matched backdrop" sticky items={items} className="w-full [--tabs-sticky-bg:var(--color-bg-sunken)]" />
  </div>
</Card>`;

const STICKY_VERTICAL_CODE = `${STICKY_PANEL_SNIPPET}

{/* A pinned rail takes NO backdrop (nothing scrolls under it). Lead with content ABOVE it,
    or the rail starts at its dock offset and never visibly stops. A rail taller than this box
    is bounded to the box's height and scrolls inside itself. */}
<Card variant="outlined" padding="none" className="h-96">
  <div className="h-full overflow-x-hidden overflow-y-auto rounded-[inherit]">
    <div className="flex flex-col gap-1 px-4 pt-4 pb-2">
      <p className="text-md font-semibold text-primary">Workspace</p>
    </div>

    <Tabs
      aria-label="Workspace rail"
      orientation="vertical"
      sticky
      className="w-full px-4 pb-4"
      items={[
        { value: "overview", label: "Overview", leading: <Home01Icon />, content: <Panel title="Overview" /> },
        { value: "members", label: "Members", leading: <Users01Icon />, content: <Panel title="Members" /> },
        { value: "settings", label: "Settings", leading: <Settings01Icon />, content: <Panel title="Settings" /> },
      ]}
    />
  </div>
</Card>`;

const STICKY_HANDOFF_CODE = `${STICKY_PANEL_SNIPPET}

{/* Two tabsets, one scroller, no coordination: sticky is confined to its containing block, so
    each strip pins only while its own <Tabs> is on screen and releases at its bottom edge. */}
<Card variant="outlined" padding="none" className="h-80">
  <div className="h-full overflow-x-hidden overflow-y-auto rounded-[inherit]">
    <Tabs
      aria-label="Billing sections"
      sticky
      className="w-full"
      items={[
        { value: "plan", label: "Plan", leading: <CreditCard01Icon />, content: <Panel title="Plan" /> },
        { value: "invoices", label: "Invoices", leading: <File02Icon />, content: <Panel title="Invoices" /> },
      ]}
    />

    <Tabs
      aria-label="Team sections"
      sticky
      className="w-full"
      items={[
        { value: "members", label: "Members", leading: <Users01Icon />, content: <Panel title="Members" /> },
        { value: "activity", label: "Activity", leading: <ListIcon />, content: <Panel title="Activity" /> },
      ]}
    />
  </div>
</Card>`;

const STICKY_TABLE_CODE = `${STICKY_PANEL_SNIPPET}

const rows = [
  { id: "1", name: "Olivia Rhye", role: "Owner", status: "Active" },
  { id: "2", name: "Phoenix Baker", role: "Admin", status: "Active" },
  { id: "3", name: "Lana Steiner", role: "Member", status: "Invited" },
];

const columns = [
  { key: "name", header: "Name", cell: (r: (typeof rows)[number]) => r.name },
  { key: "role", header: "Role", cell: (r: (typeof rows)[number]) => r.role },
  { key: "status", header: "Status", cell: (r: (typeof rows)[number]) => r.status },
];

function MembersPanel() {
  const table = useTable({ rows, columns, getRowId: (r) => r.id });
  // The table pins its OWN header at z-3 inside its own scroller; the tab strip pins at z-4,
  // so the strip stays above the header of the panel it belongs to.
  return (
    <>
      <Table table={table} stickyHeader maxHeight={180} className="m-4" />
      <Panel title="Members" />
    </>
  );
}

<Card variant="outlined" padding="none" className="h-80">
  <div className="h-full overflow-x-hidden overflow-y-auto rounded-[inherit]">
    <Tabs
      aria-label="Two sticky layers"
      sticky
      className="w-full"
      items={[
        { value: "members", label: "Members", leading: <Users01Icon />, content: <MembersPanel /> },
        { value: "settings", label: "Settings", leading: <Settings01Icon />, content: <p className="p-4 text-sm text-tertiary">Settings…</p> },
      ]}
    />
  </div>
</Card>`;

const STICKY_OVERLAY_CODE = `${STICKY_PANEL_SNIPPET}

// Two blocks per panel: an overlay body only scrolls once its content overflows.
const items = [
  {
    value: "overview",
    label: "Overview",
    leading: <Home01Icon />,
    content: (
      <>
        <Panel title="Overview" />
        <Panel title="Recent activity" />
      </>
    ),
  },
  {
    value: "members",
    label: "Members",
    leading: <Users01Icon />,
    content: (
      <>
        <Panel title="Members" />
        <Panel title="Pending invitations" />
      </>
    ),
  },
];

{/* In a Dialog or a Drawer the scrollport is the PANEL BODY, so the offset stays 0 —
    copying a page-level [--tabs-sticky-top:3.5rem] here would dock the strip 56px down. */}
<Dialog trigger={<Button variant="secondary">Open dialog</Button>} title="Workspace" size="md">
  <Tabs aria-label="Dialog sections" sticky items={items} className="w-full" />
</Dialog>

<Drawer trigger={<Button variant="secondary">Open drawer</Button>} title="Workspace" side="right">
  <Tabs aria-label="Drawer sections" sticky items={items} className="w-full" />
</Drawer>`;

type StickyMember = { id: string; name: string; role: string; status: string };

const STICKY_MEMBER_ROWS: readonly StickyMember[] = [
  { id: "1", name: "Olivia Rhye", role: "Owner", status: "Active" },
  { id: "2", name: "Phoenix Baker", role: "Admin", status: "Active" },
  { id: "3", name: "Lana Steiner", role: "Member", status: "Invited" },
  { id: "4", name: "Demi Wilkinson", role: "Member", status: "Active" },
  { id: "5", name: "Candice Wu", role: "Member", status: "Invited" },
  { id: "6", name: "Natali Craig", role: "Member", status: "Active" },
];

const STICKY_MEMBER_COLUMNS: TableColumns<StickyMember> = [
  { key: "name", header: "Name", cell: (r) => r.name },
  { key: "role", header: "Role", cell: (r) => r.role },
  { key: "status", header: "Status", cell: (r) => r.status },
];

/** A panel whose own content pins something too — the reason the strip sits at `z-4`. */
function StickyMembersPanel() {
  const table = useTable({ rows: STICKY_MEMBER_ROWS, columns: STICKY_MEMBER_COLUMNS, getRowId: (r) => r.id });
  return (
    <>
      <Table table={table} stickyHeader maxHeight={180} className="m-4" />
      <StickyPanel title="Members" />
    </>
  );
}

const STICKY_OVERLAY_ITEMS: TabItem[] = [
  {
    value: "overview",
    label: "Overview",
    leading: <Home01Icon />,
    // Two blocks, because an overlay body only scrolls once its content overflows — and a strip
    // that never travels demonstrates nothing.
    content: (
      <>
        <StickyPanel title="Overview" />
        <StickyPanel title="Recent activity" />
      </>
    ),
  },
  {
    value: "members",
    label: "Members",
    leading: <Users01Icon />,
    content: (
      <>
        <StickyPanel title="Members" />
        <StickyPanel title="Pending invitations" />
      </>
    ),
  },
];

function StickySection() {
  return (
    <>
      <StickyPlayground />

      <ExampleBlock
        title="Where it pins — and the one host where it can't"
        description="`position: sticky` resolves against the nearest scrollable ancestor, not the viewport. A scrollable box is one; an `overflow-hidden` box captures the strip and never scrolls, so the strip can never pin and the panel is simply cut off. That failure is invisible in the markup, so a dev-mode warning names the offending host — this block trips it on purpose, so expect it in the console."
        code={STICKY_HOSTS_CODE}
      >
        <div className="grid w-full gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <StageLabel>overflow-y-auto — pins, offset 0</StageLabel>
            <Card variant="outlined" padding="none" className="h-64">
              <div className={SCROLLPORT}>
                <Tabs aria-label="Scrollable host" sticky items={stickyItems(SECTION_TABS.slice(0, 2))} className="w-full" />
              </div>
            </Card>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <StageLabel>overflow-hidden — never pins, nothing scrolls</StageLabel>
            <Card variant="outlined" padding="none" className="h-64">
              <div className="h-full overflow-hidden rounded-[inherit]">
                <Tabs aria-label="Clipped host" sticky items={stickyItems(SECTION_TABS.slice(0, 2))} className="w-full" />
              </div>
            </Card>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Backdrop — `--tabs-sticky-bg`"
        description="A pinned strip has to paint something, or the panel scrolls visibly through it. The default is the page surface (`var(--color-bg-primary)`), which is a seam on any other host — both stages below are sunken wells. Hand the strip the role it actually sits on. Flip the block to dark: the seam is there in both themes, in opposite directions."
        code={STICKY_BACKDROP_CODE}
      >
        <div className="grid w-full gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <StageLabel>default — bg against a sunken well</StageLabel>
            <Card variant="subtle" padding="none" className="h-64">
              <div className={SCROLLPORT}>
                <Tabs aria-label="Default backdrop" sticky items={stickyItems(SECTION_TABS.slice(0, 2))} className="w-full" />
              </div>
            </Card>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <StageLabel>[--tabs-sticky-bg:var(--color-bg-sunken)]</StageLabel>
            <Card variant="subtle" padding="none" className="h-64">
              <div className={SCROLLPORT}>
                <Tabs
                  aria-label="Matched backdrop"
                  sticky
                  items={stickyItems(SECTION_TABS.slice(0, 2))}
                  className="w-full [--tabs-sticky-bg:var(--color-bg-sunken)]"
                />
              </div>
            </Card>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="A pinned vertical rail — and how to tell that it is pinned"
        description="Nothing scrolls UNDER a rail that sits beside the panel, so it takes no backdrop — and that also means the only cue is that it holds still while its neighbour moves. Both stages therefore lead with ordinary content above the rail: watch it travel up, stop at the offset, and hold. Left: a short rail, which docks with room to spare. Right: twelve tabs — taller than the box it docks to, so it is bounded to the scrollport's height and scrolls INSIDE itself behind its own edge fade (unbounded it would simply make the box taller and ride up with the content)."
        code={STICKY_VERTICAL_CODE}
      >
        <div className="grid w-full gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <StageLabel>short rail — docks with room below</StageLabel>
            <Card variant="outlined" padding="none" className="h-96">
              <div className={SCROLLPORT}>
                <StickyLeadIn title="Workspace" />
                <Tabs aria-label="Workspace rail" orientation="vertical" sticky items={stickyItems(SECTION_TABS)} className="w-full px-4 pb-4" />
              </div>
            </Card>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <StageLabel>long rail — bounded to the scrollport, scrolls inside itself</StageLabel>
            <Card variant="outlined" padding="none" className="h-96">
              <div className={SCROLLPORT}>
                <StickyLeadIn title="Workspace" />
                <Tabs aria-label="Long workspace rail" orientation="vertical" sticky items={stickyItems(MANY_TABS.slice(0, 12))} className="w-full px-4 pb-4" />
              </div>
            </Card>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Two tabsets in one scroller — the handoff"
        description="Sticky is confined to its containing block, so each strip pins only while its own Tabs is on screen and releases at its bottom edge — no coordination, no shared offset. The single overlap is the window where the first root still reaches into the dock band as the second arrives; the later one paints over it. Scroll slowly through the seam."
        code={STICKY_HANDOFF_CODE}
      >
        <Card variant="outlined" padding="none" className="h-80 w-full">
          <div className={SCROLLPORT}>
            <Tabs aria-label="Billing sections" sticky items={stickyItems(SECTION_TABS.slice(0, 2))} className="w-full" />
            <Tabs aria-label="Team sections" sticky items={stickyItems(COUNT_TABS.slice(0, 2))} className="w-full" />
          </div>
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Over a panel that pins something of its own"
        description="A `<Table stickyHeader>` inside a tab panel pins its header at z-3; the strip pins at z-4, so it stays above the header of the panel it belongs to rather than sliding under it. Anything an app layers deliberately (its own chrome, our portalled popups) lives at z-10+ and still wins."
        code={STICKY_TABLE_CODE}
      >
        <Card variant="outlined" padding="none" className="h-80 w-full">
          <div className={SCROLLPORT}>
            <Tabs
              aria-label="Two sticky layers"
              sticky
              className="w-full"
              items={[
                { value: "members", label: "Members", leading: <Users01Icon />, content: <StickyMembersPanel /> },
                { value: "overview", label: "Overview", leading: <Home01Icon />, content: <StickyPanel title="Overview" /> },
              ]}
            />
          </div>
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Inside a Dialog or a Drawer — the offset is 0, not your header's height"
        description="An overlay's body is its own scrollport, so the strip docks to the top of the panel body and the offset stays at its default. This is the one place where copying a page-level `--tabs-sticky-top` is visibly wrong — the strip would dock 56px down the panel."
        code={STICKY_OVERLAY_CODE}
      >
        <div className="flex flex-wrap gap-3">
          <Dialog trigger={<Button variant="secondary">Open dialog</Button>} title="Workspace" size="md">
            <Tabs aria-label="Dialog sections" sticky items={STICKY_OVERLAY_ITEMS} className="w-full" />
          </Dialog>
          <Drawer trigger={<Button variant="secondary">Open drawer</Button>} title="Workspace" side="right">
            <Tabs aria-label="Drawer sections" sticky items={STICKY_OVERLAY_ITEMS} className="w-full" />
          </Drawer>
        </div>
      </ExampleBlock>
    </>
  );
}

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

      <SegmentedFilterPlayground />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows — an overflowing strip, a strip pinned in every host it can be pinned inside, one controlled state driven from several places, an unreachable tab, and panels that keep (or lose) their state. (Empty-state and media-resilience don't apply: a tab always has an authored label and renders no intrinsic media.)"
      />

      <OverflowPlayground />

      <StickySection />

      <ControlledPlayground />

      <DisabledPlayground />

      <KeepMountedPlayground />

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
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">underline</span>
            <DemoTabs ariaLabel="Underline variant" variant="underline" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">pill</span>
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
            <span className="text-sm font-medium text-tertiary">sm — 14px text · 16px icon</span>
            <DemoTabs ariaLabel="Small tabs" size="sm" showIcons />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">md (default) — 14px text · 20px icon</span>
            <DemoTabs ariaLabel="Medium tabs" size="md" showIcons />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">lg — 16px text · 20px icon</span>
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
              <span className="text-sm font-medium text-tertiary">{cmb.label}</span>
              <DemoTabs ariaLabel={cmb.label} variant={cmb.variant} orientation={cmb.orientation} />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Slots — icons, counts, trailing"
        description="Per item: a leading icon (before the label, recolored to match state) and a free-form trailing node. A seamless <Badge> in the trailing slot drops its own color and inherits the tab's, so it tracks the variant (underline → brand, pill → fg) and the active state on its own; the slot equally takes a status dot or an external-link glyph."
        code={`items={[
  { value: "inbox", label: "Inbox", leading: <Inbox01Icon />, trailing: <Indicator size="sm" color="brand" /> },
  { value: "members", label: "Members", leading: <Users01Icon />, trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
  { value: "docs", label: "Docs", leading: <BookOpen01Icon />, trailing: <LinkExternal01Icon /> },
]}`}
      >
        <div className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">leading icons</span>
            <DemoTabs ariaLabel="Tabs with icons" showIcons />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">count badges</span>
            <DemoTabs ariaLabel="Tabs with counts" tabs={COUNT_TABS} defaultValue="open" showCounts />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">trailing content</span>
            <Tabs aria-label="Tabs with trailing content" defaultValue="inbox" items={TRAILING_ITEMS} className="w-full" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Icon-only"
        description="Omit label and set ariaLabel — the icon is decorative, so ariaLabel becomes the tab's accessible name. Keep this for tight toolbars where the icons are unambiguous."
        code={`items={[
  { value: "overview", ariaLabel: "Overview", leading: <Home01Icon /> },
  { value: "analytics", ariaLabel: "Analytics", leading: <BarChart01Icon /> },
]}`}
      >
        <Tabs aria-label="Icon-only sections" defaultValue="overview" items={ICON_ONLY_ITEMS} className="w-full" />
      </ExampleBlock>

      <ExampleBlock
        title="Fitted / full-width — with and without"
        description="Default: each tab is exactly as wide as its own content, and the strip sits at the start of the container. `fitted` makes every tab the SAME width instead (flex-1, basis 0 — a long label can't outgrow its neighbours); pair it with className='w-full' to fill the container. Compare each pair below: same items, same container, one prop apart. Works on both variants — the mobile-style segmented layout."
        code={`const items = [
  { value: "day", label: "Day", content: … },
  { value: "week", label: "Week", content: … },
  { value: "month", label: "Month", content: … },
];

{/* underline, default — every tab is content-width, packed to the left */}
<Tabs aria-label="Underline tabs" defaultValue="week" items={items} className="w-full" />

{/* underline, fitted — the same three tabs, now sharing the width equally */}
<Tabs aria-label="Fitted underline tabs" defaultValue="week" items={items} fitted className="w-full" />

{/* pill, default — the segmented track is only as wide as its content */}
<Tabs aria-label="Pill tabs" variant="pill" defaultValue="week" items={items} className="w-full" />

{/* pill, fitted — the same prop stretches the track edge to edge */}
<Tabs aria-label="Fitted pill tabs" variant="pill" defaultValue="week" items={items} fitted className="w-full" />`}
      >
        <div className="flex w-full max-w-md flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">underline — default</span>
            <Tabs aria-label="Underline tabs" defaultValue="week" items={FITTED_ITEMS} className="w-full" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">underline — fitted</span>
            <Tabs aria-label="Fitted underline tabs" defaultValue="week" items={FITTED_ITEMS} fitted className="w-full" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">pill — default</span>
            <Tabs aria-label="Pill tabs" variant="pill" defaultValue="week" items={FITTED_ITEMS} className="w-full" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">pill — fitted</span>
            <Tabs aria-label="Fitted pill tabs" variant="pill" defaultValue="week" items={FITTED_ITEMS} fitted className="w-full" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Fitted under pressure — equal width wins, the label truncates"
        description="Equal width is unconditional, so it has to hold when the labels do NOT fit. Without `fitted` a too-wide strip keeps every label intact and scrolls (the edge fade is the affordance — drag it). With `fitted` the tabs shrink to their equal share instead and the labels ellipsize; the leading icon and the trailing count chip never shrink, because a clipped word still reads and a squeezed chip would not. Set `ariaLabel` on a tab whose visible label truncates."
        code={`const items = [
  { value: "notifications", label: "Notifications", leading: <Bell01Icon />, content: … },
  // ariaLabel keeps the spoken name whole even when the visible label is clipped
  { value: "preferences", label: "Preferences", leading: <Settings01Icon />, ariaLabel: "Preferences, 12 changed",
    trailing: <Badge seamless shape="pill" size="sm">12</Badge>, content: … },
  { value: "billing", label: "Billing & invoices", leading: <CreditCard01Icon />, ariaLabel: "Billing and invoices", content: … },
];

{/* default — labels stay whole, the strip scrolls behind an edge fade */}
<Tabs aria-label="Narrow settings strip" defaultValue="notifications" items={items} className="w-full" />

{/* fitted — equal thirds instead; the labels ellipsize, the icon and chip do not */}
<Tabs aria-label="Narrow settings strip, fitted" defaultValue="notifications" items={items} fitted className="w-full" />`}
      >
        <div className="flex w-full max-w-xs flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">default — scrolls, labels intact</span>
            <Tabs aria-label="Narrow settings strip" defaultValue="notifications" items={PRESSURE_ITEMS} className="w-full" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">fitted — equal thirds, labels truncate</span>
            <Tabs aria-label="Narrow settings strip, fitted" defaultValue="notifications" items={PRESSURE_ITEMS} fitted className="w-full" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States — selected · hover · focus · disabled"
        description="Selected: the brand indicator (bottom edge / moving pill) plus fg-brand (underline) or fg (pill) — never a weight change, so an active tab never grows and shifts its neighbours. Hover moves an unselected tab's text one step (fg-muted → fg-secondary); the selected tab doesn't react. Focus paints a 2px brand outline offset 2px outside the tab — a true CSS outline (outset), never clipped, no halo over the pill's muted track. Disabled fades to opacity-50 (label, icon, and chip together — the color is kept) and never activates."
        code={`{/* hover / focus a tab — no props involved, these are the built-in states */}
<Tabs aria-label="Sections" items={items} />

{/* one item carries \`disabled: true\` — faded + non-interactive in both variants */}
<Tabs aria-label="Account settings" items={[…, { value: "billing", label: "Billing", leading: <CreditCard01Icon />, disabled: true }]} />

<Tabs aria-label="Account settings" variant="pill" items={[…, { value: "billing", label: "Billing", leading: <CreditCard01Icon />, disabled: true }]} />`}
      >
        <div className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">selected · hover · focus — underline</span>
            <DemoTabs ariaLabel="Focus and hover (underline)" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">selected · hover · focus — pill</span>
            <DemoTabs ariaLabel="Focus and hover (pill)" variant="pill" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">disabled — underline</span>
            <Tabs aria-label="Underline tabs with a disabled tab" items={disabledItems("billing")} className="w-full" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">disabled — pill</span>
            <Tabs aria-label="Pill tabs with a disabled tab" variant="pill" items={disabledItems("billing")} className="w-full" />
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
