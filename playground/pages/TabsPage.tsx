import { ArrowLeft, ArrowRight, BarChart3, Bell, BookOpen, CreditCard, ExternalLink, FileText, House, Inbox, List, Settings, User, Users } from "lucide-react";
import * as React from "react";

import { Avatar, Button, Input, Tabs } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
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

/** Default trio used by most sections. Icons/counts render only where a block opts in. */
const SECTION_TABS: DemoTab[] = [
  { value: "overview", label: "Overview", icon: <House />, body: "A summary of recent activity, key metrics, and anything that needs your attention." },
  { value: "members", label: "Members", icon: <Users />, count: 8, body: "Everyone with access to this workspace, their roles, and any pending invitations." },
  { value: "settings", label: "Settings", icon: <Settings />, body: "Workspace name, billing, security, and notification preferences." },
];

/** Every tab carries a count — used to show the neutral chip vs the active brand-soft chip. */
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

/** Long labels + a crowded set — exercises whitespace-nowrap in a width-constrained strip. */
const OVERFLOW_TABS: DemoTab[] = [
  { value: "overview", label: "Overview & activity", icon: <House />, body: "A summary of recent activity and key metrics." },
  { value: "team", label: "Team members & permissions", icon: <Users />, count: 128, body: "Everyone with access, their roles, and pending invitations." },
  { value: "integrations", label: "Integrations & connected apps", icon: <BarChart3 />, body: "Third-party apps connected to this workspace." },
  { value: "billing", label: "Billing, invoices & usage limits", icon: <CreditCard />, body: "Plan, payment method, invoices, and usage caps." },
  { value: "settings", label: "Advanced workspace settings", icon: <Settings />, body: "Security, notifications, and danger-zone actions." },
];

/** A long run of short tabs — more than fit in a constrained container, so the strip overflows and
 *  the built-in scroll + edge fade (always on, no prop) kicks in. */
const MANY_TABS: DemoTab[] = [
  { value: "overview", label: "Overview", icon: <House />, body: "A summary of recent activity and key metrics." },
  { value: "analytics", label: "Analytics", icon: <BarChart3 />, body: "Charts, funnels, and trends over time." },
  { value: "members", label: "Members", icon: <Users />, count: 8, body: "Everyone with access and their roles." },
  { value: "inbox", label: "Inbox", icon: <Inbox />, count: 3, body: "Items that still need action." },
  { value: "drafts", label: "Drafts", icon: <FileText />, body: "Work in progress you haven't published." },
  { value: "docs", label: "Docs", icon: <BookOpen />, body: "Guides and reference material." },
  { value: "billing", label: "Billing", icon: <CreditCard />, body: "Plan, payment method, and invoices." },
  { value: "notifications", label: "Notifications", icon: <Bell />, count: 4, body: "Choose what you get notified about and where." },
  { value: "activity", label: "Activity", icon: <List />, body: "A running log of everything that happened." },
  { value: "profile", label: "Profile", icon: <User />, body: "Your name, avatar, and public details." },
  { value: "links", label: "Links", icon: <ExternalLink />, body: "External resources connected to this workspace." },
  { value: "settings", label: "Settings", icon: <Settings />, body: "Workspace name, security, and preferences." },
];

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

/** A self-contained, switchable Tabs instance driven by a `DemoTab[]`.
 *  Plain labels by default — icon/count slots opt in per block so the canonical strip stays minimal. */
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
    <Tabs defaultValue={defaultValue ?? tabs[0]?.value} variant={variant} size={size} orientation={orientation} className="w-full">
      <Tabs.List aria-label={ariaLabel} className={listClassName}>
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

/* ---------------------------------------------------------------- controlled example */

const WIZARD_STEPS = [
  { value: "details", label: "Details", body: "Name the workspace and pick a URL slug." },
  { value: "invite", label: "Invite team", body: "Add teammates by email — they get access the moment you finish." },
  { value: "review", label: "Review", body: "Double-check everything, then create the workspace." },
] as const;

const CONTROLLED_CODE = `const [step, setStep] = React.useState("details");
const index = WIZARD_STEPS.findIndex((s) => s.value === step);

<Tabs value={step} onValueChange={setStep}>
  <Tabs.List aria-label="Setup steps">
    {WIZARD_STEPS.map((s) => (
      <Tabs.Tab key={s.value} value={s.value}>{s.label}</Tabs.Tab>
    ))}
  </Tabs.List>
  {WIZARD_STEPS.map((s) => (
    <Tabs.Panel key={s.value} value={s.value}>{s.body}</Tabs.Panel>
  ))}
</Tabs>

// External controls drive the SAME state — the strip follows.
<Button onClick={() => setStep(WIZARD_STEPS[index - 1].value)}>Back</Button>
<Button onClick={() => setStep(WIZARD_STEPS[index + 1].value)}>Next</Button>`;

/** Controlled `value` + `onValueChange`: wizard Back/Next buttons and the strip share one state. */
function ControlledExample() {
  const [step, setStep] = React.useState<string>("details");
  const index = WIZARD_STEPS.findIndex((s) => s.value === step);

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Tabs value={step} onValueChange={setStep} className="w-full">
        <Tabs.List aria-label="Setup steps">
          {WIZARD_STEPS.map((s) => (
            <Tabs.Tab key={s.value} value={s.value}>
              {s.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {WIZARD_STEPS.map((s) => (
          <Tabs.Panel key={s.value} value={s.value}>
            <PanelBody title={s.label} body={s.body} />
          </Tabs.Panel>
        ))}
      </Tabs>
      <div className="flex items-center justify-between">
        <Button variant="secondary" size="sm" leadingIcon={<ArrowLeft />} disabled={index <= 0} onClick={() => setStep(WIZARD_STEPS[index - 1]!.value)}>
          Back
        </Button>
        <span className="text-sm text-fg-muted tabular-nums">
          Step {index + 1} of {WIZARD_STEPS.length}
        </span>
        <Button size="sm" trailingIcon={<ArrowRight />} disabled={index >= WIZARD_STEPS.length - 1} onClick={() => setStep(WIZARD_STEPS[index + 1]!.value)}>
          Next
        </Button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- keep mounted example */

/** Demonstrates `keepMounted`: the Draft panel stays in the DOM while hidden, so its
 *  uncontrolled input keeps its value across tab switches (no remount, no lost state). */
function KeepMountedExample() {
  return (
    <Tabs defaultValue="draft" className="w-full max-w-md">
      <Tabs.List aria-label="Keep panels mounted demo">
        <Tabs.Tab value="draft" trailing={<span className="inline-block size-2 shrink-0 rounded-full bg-fg-success-secondary" />}>
          Draft
        </Tabs.Tab>
        <Tabs.Tab value="preview">Preview</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="draft" keepMounted>
        <div className="pt-4">
          <Input label="Note (uncontrolled)" placeholder="Type here, switch tabs, come back…" fullWidth />
        </div>
      </Tabs.Panel>
      <Tabs.Panel value="preview" keepMounted>
        <p className="max-w-prose pt-4 text-sm text-fg-muted">
          With <code>keepMounted</code>, the Draft panel stays mounted (just hidden) — the note you typed survives switching here and back.
        </p>
      </Tabs.Panel>
    </Tabs>
  );
}

/* ---------------------------------------------------------------- killer demo */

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

const WORKSPACE_CODE = `const [section, setSection] = React.useState("overview");

<Tabs value={section} onValueChange={setSection} variant="underline" size="md">
  <Tabs.List aria-label="Workspace settings">
    <Tabs.Tab value="overview" leadingIcon={<House />}>Overview</Tabs.Tab>
    <Tabs.Tab value="members" leadingIcon={<Users />} count={24}>Members</Tabs.Tab>
    <Tabs.Tab value="integrations" leadingIcon={<BarChart3 />}
      trailing={<span className="size-2 rounded-full bg-fg-success-secondary" />}>
      Integrations
    </Tabs.Tab>
    <Tabs.Tab value="billing" leadingIcon={<CreditCard />} disabled>Billing</Tabs.Tab>
  </Tabs.List>

  <Tabs.Panel value="overview">
    {/* A button INSIDE a panel drives the same controlled state */}
    <Button size="sm" trailingIcon={<ArrowRight />} onClick={() => setSection("members")}>
      Review members
    </Button>
  </Tabs.Panel>

  <Tabs.Panel value="members">
    {/* A second, nested Tabs root — its own pill/sm context, no bleed from the outer root */}
    <Tabs defaultValue="active" variant="pill" size="sm">
      <Tabs.List aria-label="Member views">
        {MEMBER_VIEWS.map((v) => (
          <Tabs.Tab key={v.value} value={v.value} count={v.count}>{v.label}</Tabs.Tab>
        ))}
      </Tabs.List>
      {/* …member list panels… */}
    </Tabs>
  </Tabs.Panel>

  <Tabs.Panel value="integrations" keepMounted>
    {/* keepMounted → the webhook draft survives leaving and coming back */}
    <Input label="Webhook URL" placeholder="https://example.com/hooks/acme" fullWidth />
  </Tabs.Panel>

  <Tabs.Panel value="billing">…</Tabs.Panel>
</Tabs>`;

/** Workspace settings shell — controlled outer underline strip (icons, count, trailing dot,
 *  disabled tab), a nested pill switcher inside the Members panel, and a keepMounted
 *  Integrations panel with a live Input draft. */
function WorkspaceSettingsDemo() {
  const [section, setSection] = React.useState<string>("overview");

  return (
    <div className="w-full max-w-2xl rounded-xl border border-border bg-bg p-5">
      <Tabs value={section} onValueChange={setSection} variant="underline" size="md" className="w-full">
        <Tabs.List aria-label="Workspace settings">
          <Tabs.Tab value="overview" leadingIcon={<House />}>
            Overview
          </Tabs.Tab>
          <Tabs.Tab value="members" leadingIcon={<Users />} count={24}>
            Members
          </Tabs.Tab>
          <Tabs.Tab value="integrations" leadingIcon={<BarChart3 />} trailing={<span className="size-2 shrink-0 rounded-full bg-fg-success-secondary" />}>
            Integrations
          </Tabs.Tab>
          <Tabs.Tab value="billing" leadingIcon={<CreditCard />} disabled>
            Billing
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="overview">
          <div className="flex flex-col items-start gap-3">
            <PanelBody title="Acme workspace" body="24 members · 6 integrations connected · free plan (Billing unlocks on upgrade — its tab is disabled)." />
            <Button size="sm" trailingIcon={<ArrowRight />} onClick={() => setSection("members")}>
              Review members
            </Button>
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="members">
          <Tabs defaultValue="active" variant="pill" size="sm" className="w-full">
            <Tabs.List aria-label="Member views">
              {MEMBER_VIEWS.map((v) => (
                <Tabs.Tab key={v.value} value={v.value} count={v.count}>
                  {v.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            {MEMBER_VIEWS.map((v) => (
              <Tabs.Panel key={v.value} value={v.value}>
                {(MEMBERS[v.value] ?? []).length === 0 ? (
                  <p className="text-sm text-fg-muted">No {v.label.toLowerCase()} members.</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {(MEMBERS[v.value] ?? []).map((m) => (
                      <li key={m.email} className="flex items-center gap-3">
                        <Avatar name={m.name} size="sm" />
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-fg">{m.name}</span>
                          <span className="text-sm text-fg-muted">{m.email}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Tabs.Panel>
            ))}
          </Tabs>
        </Tabs.Panel>

        <Tabs.Panel value="integrations" keepMounted>
          <div className="flex max-w-sm flex-col gap-3">
            <Input
              label="Webhook URL"
              placeholder="https://example.com/hooks/acme"
              hint="This panel is keepMounted — leave and come back; your draft survives."
              fullWidth
            />
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="billing">
          <PanelBody title="Billing" body="Unreachable while the tab is disabled." />
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}

/* ---------------------------------------------------------------- playground */

type PlaygroundTab = { value: string; label: string; icon: React.ReactNode; iconName: string; count?: number; trailing?: boolean; body: string };

const PLAYGROUND_TABS: PlaygroundTab[] = [
  { value: "overview", label: "Overview", icon: <House />, iconName: "House", body: "A summary of recent activity and key metrics." },
  { value: "analytics", label: "Analytics", icon: <BarChart3 />, iconName: "BarChart3", trailing: true, body: "Charts, funnels, and trends over time." },
  { value: "members", label: "Members", icon: <Users />, iconName: "Users", count: 8, body: "Everyone with access and their roles." },
  { value: "settings", label: "Settings", icon: <Settings />, iconName: "Settings", body: "Workspace name, billing, and preferences." },
];

const TRAILING_DOT_CODE = `<span className="size-2 rounded-full bg-bg-brand" />`;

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
  icons: boolean;
  counts: boolean;
  disabled: boolean;
  trailing: boolean;
};

function buildTabsCode(c: Cfg): string {
  const root = [`defaultValue="${c.active}"`];
  if (c.variant !== "underline") root.push(`variant="${c.variant}"`);
  if (c.size !== "md") root.push(`size="${c.size}"`);
  if (c.orientation !== "horizontal") root.push(`orientation="${c.orientation}"`);

  const tabLines = PLAYGROUND_TABS.map((t) => {
    const attrs = [`value="${t.value}"`];
    if (c.icons) attrs.push(`leadingIcon={<${t.iconName} />}`);
    if (c.counts && t.count != null) attrs.push(`count={${t.count}}`);
    if (c.trailing && t.trailing) attrs.push(`trailing={${TRAILING_DOT_CODE}}`);
    if (c.disabled && t.value === "settings") attrs.push("disabled");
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

  const preview = (
    <Tabs variant={cfg.variant} size={cfg.size} orientation={cfg.orientation} value={cfg.active} onValueChange={(v) => set("active", v)} className="w-full">
      <Tabs.List aria-label="Account sections">
        {PLAYGROUND_TABS.map((t) => (
          <Tabs.Tab
            key={t.value}
            value={t.value}
            leadingIcon={cfg.icons ? t.icon : undefined}
            count={cfg.counts ? t.count : undefined}
            trailing={cfg.trailing && t.trailing ? <span className="size-2 shrink-0 rounded-full bg-bg-brand" /> : undefined}
            disabled={cfg.disabled && t.value === "settings"}
          >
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
        <div className="flex min-h-[220px] min-w-0 rounded-lg border border-border bg-bg p-6">{preview}</div>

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

/* ---------------------------------------------------------------- page */

export function TabsPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tabs"
        description="Compound tab navigation with fixed Untitled UI styling — underline or pill, two sizes, horizontal or vertical, with optional leading icon, trailing count badge, and free-form trailing slot. Behaviour and a11y come from Base UI."
        importLine={'import { Tabs } from "jenosizeui"'}
      />

      <TabsPlayground />

      {/* ------------------------------------------------------------ variants */}

      <ExampleBlock
        hero
        title="Variants"
        description="underline (default) for primary page sections · pill for compact in-page view switches. Plain labels — the canonical minimal strip."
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

      <ExampleBlock title="Sizes" description="sm (compact strip) and md (default) — both render text-sm and a 20px icon; the padding and gap change.">
        <div className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">sm</span>
            <DemoTabs ariaLabel="Small tabs" size="sm" showIcons />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">md</span>
            <DemoTabs ariaLabel="Medium tabs" size="md" showIcons />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Variant × orientation"
        description="Every combination: underline / pill, each horizontal (bottom-edge indicator / pill row) and vertical (left-edge indicator / stacked pills)."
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

      {/* ------------------------------------------------------------ slots */}

      <ExampleBlock title="With icons" description="A leadingIcon sits before each label, auto-sized to the tab and recolored to match its state.">
        <DemoTabs ariaLabel="Tabs with icons" showIcons />
      </ExampleBlock>

      <ExampleBlock
        title="Icon-only"
        description="Omit children and name each tab with aria-label — the icon is decorative, so the label is the tab's accessible name. Keep this for tight toolbars where the icons are unambiguous."
      >
        <Tabs defaultValue="overview" className="w-full">
          <Tabs.List aria-label="Icon-only sections">
            <Tabs.Tab value="overview" leadingIcon={<House />} aria-label="Overview" />
            <Tabs.Tab value="analytics" leadingIcon={<BarChart3 />} aria-label="Analytics" />
            <Tabs.Tab value="members" leadingIcon={<Users />} aria-label="Members" />
            <Tabs.Tab value="settings" leadingIcon={<Settings />} aria-label="Settings" />
          </Tabs.List>
          <Tabs.Panel value="overview">
            <PanelBody title="Overview" body="A summary of recent activity and key metrics." />
          </Tabs.Panel>
          <Tabs.Panel value="analytics">
            <PanelBody title="Analytics" body="Charts, funnels, and trends over time." />
          </Tabs.Panel>
          <Tabs.Panel value="members">
            <PanelBody title="Members" body="Everyone with access and their roles." />
          </Tabs.Panel>
          <Tabs.Panel value="settings">
            <PanelBody title="Settings" body="Workspace name, billing, and preferences." />
          </Tabs.Panel>
        </Tabs>
      </ExampleBlock>

      <ExampleBlock
        title="With count badges"
        description="A trailing count chip (decorative, aria-hidden) in the house Badge gray-soft recipe — visible on white and on the pill's muted track. The active tab's chip switches to the brand-soft treatment."
      >
        <div className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">underline</span>
            <DemoTabs ariaLabel="Underline tabs with counts" tabs={COUNT_TABS} defaultValue="open" showCounts />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">pill</span>
            <DemoTabs ariaLabel="Pill tabs with counts" tabs={COUNT_TABS} defaultValue="open" variant="pill" showCounts />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With trailing content"
        description="A free-form trailing slot (decorative, aria-hidden) — the counterpart of leadingIcon. Use it for a status dot, an external-link glyph, or a small badge that isn't a plain count."
      >
        <Tabs defaultValue="inbox" className="w-full">
          <Tabs.List aria-label="Tabs with trailing content">
            <Tabs.Tab value="inbox" leadingIcon={<Inbox />} trailing={<span className="size-2 rounded-full bg-bg-brand" />}>
              Inbox
            </Tabs.Tab>
            <Tabs.Tab value="drafts" leadingIcon={<FileText />}>
              Drafts
            </Tabs.Tab>
            <Tabs.Tab value="docs" leadingIcon={<BookOpen />} trailing={<ExternalLink />}>
              Docs
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="inbox">
            <PanelBody title="Inbox" body="A brand status dot in the trailing slot flags unread items." />
          </Tabs.Panel>
          <Tabs.Panel value="drafts">
            <PanelBody title="Drafts" body="No trailing node — the slot is optional per tab." />
          </Tabs.Panel>
          <Tabs.Panel value="docs">
            <PanelBody title="Docs" body="An external-link glyph in the trailing slot hints this opens elsewhere." />
          </Tabs.Panel>
        </Tabs>
      </ExampleBlock>

      <ExampleBlock
        title="Fitted / full-width"
        description="Tabs share the strip's width evenly — layout-only className (flex-1 per tab; the pill track additionally takes grid w-full so its inner strip stretches). Common for mobile-style segmented layouts."
      >
        <div className="flex w-full max-w-md flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">underline</span>
            <Tabs defaultValue="week" className="w-full">
              <Tabs.List aria-label="Fitted underline tabs">
                <Tabs.Tab value="day" className="flex-1">
                  Day
                </Tabs.Tab>
                <Tabs.Tab value="week" className="flex-1">
                  Week
                </Tabs.Tab>
                <Tabs.Tab value="month" className="flex-1">
                  Month
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="day">
                <PanelBody title="Day" body="Today's numbers, hour by hour." />
              </Tabs.Panel>
              <Tabs.Panel value="week">
                <PanelBody title="Week" body="The last 7 days at a glance." />
              </Tabs.Panel>
              <Tabs.Panel value="month">
                <PanelBody title="Month" body="Monthly totals and trends." />
              </Tabs.Panel>
            </Tabs>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">pill</span>
            <Tabs defaultValue="week" variant="pill" className="w-full">
              <Tabs.List aria-label="Fitted pill tabs" className="grid w-full">
                <Tabs.Tab value="day" className="flex-1">
                  Day
                </Tabs.Tab>
                <Tabs.Tab value="week" className="flex-1">
                  Week
                </Tabs.Tab>
                <Tabs.Tab value="month" className="flex-1">
                  Month
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="day">
                <PanelBody title="Day" body="Today's numbers, hour by hour." />
              </Tabs.Panel>
              <Tabs.Panel value="week">
                <PanelBody title="Week" body="The last 7 days at a glance." />
              </Tabs.Panel>
              <Tabs.Panel value="month">
                <PanelBody title="Month" body="Monthly totals and trends." />
              </Tabs.Panel>
            </Tabs>
          </div>
        </div>
      </ExampleBlock>

      {/* ------------------------------------------------------------ states */}

      <ExampleBlock
        title="Disabled tab"
        description="A single disabled tab fades to opacity-50 (label, icon, and chip together — the color is kept) and is non-interactive: Arrow / Home / End can land on it (focusable, per the ARIA tabs pattern) but it never activates a panel."
      >
        <div className="flex w-full flex-col gap-10">
          <DemoTabs ariaLabel="Underline tabs with a disabled tab" tabs={DISABLED_TABS} showIcons showCounts />
          <DemoTabs ariaLabel="Pill tabs with a disabled tab" tabs={DISABLED_TABS} variant="pill" showIcons showCounts />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Focus"
        description="Keyboard focus paints a 2px brand outline offset 2px outside the tab — a true CSS outline (outset), never clipped, and no painted halo over the pill's muted track. Press Tab to move into a strip (the selected tab receives focus), then Arrow keys to walk it. A Tabs.Panel shows the same outline when it receives focus (Tab out of the strip)."
      >
        <div className="flex w-full flex-col gap-10">
          <DemoTabs ariaLabel="Focus demo (underline)" />
          <DemoTabs ariaLabel="Focus demo (pill)" variant="pill" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Hover"
        description="Hovering an unselected tab moves its text one step (fg-muted → fg-secondary); the pill variant adds a subtle bg-subtle fill. The selected tab does not react — its color is owned by the indicator state."
      >
        <div className="flex w-full flex-col gap-10">
          <DemoTabs ariaLabel="Hover demo (underline)" />
          <DemoTabs ariaLabel="Hover demo (pill)" variant="pill" />
        </div>
      </ExampleBlock>

      {/* ------------------------------------------------------------ behaviour */}

      <ExampleBlock
        title="Controlled"
        description="Pass value + onValueChange to own the active tab. Here wizard Back/Next buttons and the strip drive the same state — clicking a tab, pressing an arrow key, or pressing a button all stay in sync."
        code={CONTROLLED_CODE}
      >
        <ControlledExample />
      </ExampleBlock>

      <ExampleBlock
        title="Overflow & long labels"
        description="Labels never wrap (whitespace-nowrap). When the strip can't fit its container it scrolls along the orientation axis — built in, always on, no prop. A soft edge fade marks the side that still has hidden tabs and retracts at the end; the underline baseline sits on a static outer wrapper so the border stays crisp. Scroll a strip (drag / shift-wheel / arrow keys) to see it move."
      >
        <div className="flex w-full flex-col gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">many tabs (horizontal)</span>
            <div className="w-full max-w-md">
              <DemoTabs ariaLabel="Overflowing tab strip that scrolls with an edge fade" tabs={MANY_TABS} showIcons showCounts />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">long labels</span>
            <div className="w-full max-w-md">
              <DemoTabs ariaLabel="Long tab labels" tabs={OVERFLOW_TABS} defaultValue="team" showIcons showCounts />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">vertical (height-constrained column)</span>
            <DemoTabs ariaLabel="Overflowing vertical tab column" tabs={MANY_TABS} orientation="vertical" showIcons listClassName="flex max-h-60" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Keeping panels mounted"
        description="Pass keepMounted to a Tabs.Panel to keep its content in the DOM (hidden) while another tab is active — preserving form state, scroll position, or an expensive subtree. Type in Draft, switch to Preview, then back to confirm the value persists."
      >
        <KeepMountedExample />
      </ExampleBlock>

      {/* ------------------------------------------------------------ in context */}

      <ExampleBlock
        title="In context — workspace settings shell"
        description="One composition using everything at once: a controlled outer underline strip (icons, count, trailing status dot, disabled Billing on the free plan), a 'Review members' button inside the Overview panel that jumps the strip, a nested sm pill switcher inside the Members panel (each Tabs root owns its own variant/size — no context bleed), and a keepMounted Integrations panel whose webhook draft survives tab switches."
        code={WORKSPACE_CODE}
      >
        <WorkspaceSettingsDemo />
      </ExampleBlock>
    </div>
  );
}
