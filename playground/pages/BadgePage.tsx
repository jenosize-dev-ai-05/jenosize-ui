import * as React from "react";

import { Avatar, Card, Badge, BadgeGroup, Button, cn, Indicator, SEMANTIC_COLORS, Tabs, Tag } from "../../src";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BellIcon,
  CheckIcon,
  GlobeIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  PlusIcon,
  StarIcon,
  StarsIcon,
  UsersIcon,
  ZapIcon,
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
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

import type { BadgeColor, BadgeGroupColor, BadgeShape, BadgeSize, BadgeVariant, OverflowMode, SemanticColor } from "../../src";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[200px] p-0", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

/** The three fill styles — each covers all six semantic tones. */
const FILL_VARIANTS = ["subtle", "solid", "outline"] as const;

const VARIANT_OPTIONS = [
  { value: "subtle", label: "Subtle" },
  { value: "solid", label: "Solid" },
  { value: "outline", label: "Outline" },
] as const;

const SHAPE_OPTIONS = [
  { value: "badge", label: "Badge" },
  { value: "pill", label: "Pill" },
] as const;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

/** Per-tone status label for the dot examples (status is reinforced by text, never color alone). */
const STATUS_LABEL: Record<SemanticColor, string> = {
  neutral: "Inactive",
  brand: "New",
  success: "Active",
  warning: "Pending",
  error: "Failed",
  info: "Info",
};

const photo = (img: number) => `https://i.pravatar.cc/150?img=${img}`;
const flag = (cc: string) => `https://flagcdn.com/w40/${cc}.png`;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------------------------------------------------------- category heading */

/* ---------------------------------------------------------------- kitchen-sink playground */

type Cfg = {
  color: BadgeColor;
  variant: BadgeVariant;
  shape: BadgeShape;
  size: BadgeSize;
  leading: LeadingChoice;
  trailing: boolean;
  dismiss: boolean;
  overflow: OverflowMode;
  label: string;
};

/* ONE leading channel, so ONE control. `dot` and `imageSrc` used to be separate toggles beside
   this one and the three were mutually exclusive — a shape the type could not enforce, which is why
   they collapsed into the single `leading` node slot. A status dot is now `<Indicator seamless/>`
   (it inherits the badge's -500 accent through the slot's text color, so it names no color) and a
   16px avatar is `<Avatar size="xxs">`. */
type LeadingChoice = "none" | "icon" | "dot" | "avatar";

const LEADING_OPTIONS = [
  { value: "none", label: "None" },
  { value: "icon", label: "Icon" },
  { value: "dot", label: "Dot" },
  { value: "avatar", label: "Avatar" },
] as const;

const LEADING_NODE: Record<LeadingChoice, React.ReactNode> = {
  none: undefined,
  icon: <CheckIcon />,
  dot: <Indicator seamless />,
  avatar: <Avatar size="xxs" src={photo(1)} />,
};

const LEADING_SOURCE: Record<LeadingChoice, string> = {
  none: "",
  icon: "leading={<CheckIcon />}",
  dot: "leading={<Indicator seamless />}",
  avatar: 'leading={<Avatar size="xxs" src="/avatar.jpg" />}',
};

const OVERFLOW_OPTIONS = [
  { value: "visible", label: "Visible" },
  { value: "truncate", label: "Truncate" },
  { value: "wrap", label: "Wrap" },
] as const;

function buildBadgeCode(c: Cfg): string {
  const p: string[] = [];
  if (c.color !== "neutral") p.push(`color="${c.color}"`);
  if (c.variant !== "subtle") p.push(`variant="${c.variant}"`);
  if (c.shape !== "badge") p.push(`shape="${c.shape}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.leading !== "none") p.push(LEADING_SOURCE[c.leading]);
  if (c.trailing) p.push("trailing={<ArrowUpIcon />}");
  if (c.overflow !== "visible") p.push(`overflow="${c.overflow}" className="max-w-40"`);
  if (c.dismiss) p.push('onDismiss={() => {}} dismissLabel="Remove badge"');
  const attrs = p.length > 0 ? ` ${p.join(" ")}` : "";
  if (!c.label && c.leading !== "none" && !c.trailing && !c.dismiss) return `<Badge${attrs} />`;
  return `<Badge${attrs}>${c.label || "Label"}</Badge>`;
}

function BadgePlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    color: "neutral",
    variant: "subtle",
    shape: "badge",
    size: "md",
    leading: "none",
    trailing: false,
    dismiss: false,
    overflow: "visible",
    label: "Label",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const iconOnly = !cfg.label && cfg.leading !== "none" && !cfg.trailing && !cfg.dismiss;

  const preview = (
    <Badge
      color={cfg.color}
      variant={cfg.variant}
      shape={cfg.shape}
      size={cfg.size}
      leading={LEADING_NODE[cfg.leading]}
      trailing={cfg.trailing ? <ArrowUpIcon /> : undefined}
      overflow={cfg.overflow}
      className={cfg.overflow === "visible" ? undefined : "max-w-40"}
      onDismiss={cfg.dismiss ? () => set("dismiss", false) : undefined}
      dismissLabel="Remove badge"
    >
      {iconOnly ? undefined : cfg.label || "Label"}
    </Badge>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Badge playground</h3>
        <p className="text-sm text-tertiary">Configure one badge and copy the code.</p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[160px] items-center justify-center">
          {preview}
        </Card>

        <ControlPanel>
          <ControlSelect label="Color" value={cfg.color} options={SEMANTIC_COLORS} onChange={(v) => set("color", v)} />
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          </Field>
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <Field label="Leading">
            <SegmentedControl aria-label="Leading" value={cfg.leading} options={LEADING_OPTIONS} onChange={(v) => set("leading", v)} />
          </Field>
          <ControlToggle label="Trailing icon" checked={cfg.trailing} onChange={(v) => set("trailing", v)} />
          <Field label="Long-text overflow">
            <SegmentedControl aria-label="Long-text overflow" value={cfg.overflow} options={OVERFLOW_OPTIONS} onChange={(v) => set("overflow", v)} />
          </Field>
          <ControlToggle label="Dismissible" checked={cfg.dismiss} onChange={(v) => set("dismiss", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildBadgeCode(cfg)} />
      <p className="text-xs text-tertiary">
        Six semantic tones (neutral · brand · success · warning · error · info), each working in every one of the three fill styles (<code>subtle</code> ·{" "}
        <code>solid</code> · <code>outline</code>). The leading slot takes ONE node — an icon, an <code>&lt;Indicator seamless&gt;</code> dot that inherits the
        badge&rsquo;s accent, or an <code>&lt;Avatar size=&quot;xxs&quot;&gt;</code>. Clear the label with a leading node set to get the icon-only square chip.
      </p>
    </section>
  );
}

/* ---------------------------------------------------------------- STORY: status pills in a table row */

type DeployRow = {
  name: string;
  env: { label: string; color: BadgeColor };
  status: { label: string; color: BadgeColor };
  version: string;
  trend: { value: string; up: boolean };
};

const DEPLOYS: DeployRow[] = [
  {
    name: "api-gateway",
    env: { label: "Production", color: "brand" },
    status: { label: "Healthy", color: "success" },
    version: "v4.2.0",
    trend: { value: "12%", up: true },
  },
  {
    name: "billing-worker",
    env: { label: "Production", color: "brand" },
    status: { label: "Degraded", color: "warning" },
    version: "v3.9.1",
    trend: { value: "3%", up: false },
  },
  {
    name: "web-app",
    env: { label: "Staging", color: "info" },
    status: { label: "Failed", color: "error" },
    version: "v2.0.0",
    trend: { value: "8%", up: false },
  },
  {
    name: "ml-pipeline",
    env: { label: "Staging", color: "info" },
    status: { label: "Deploying", color: "brand" },
    version: "v1.4.2",
    trend: { value: "24%", up: true },
  },
];

const GLANCE_CODE = `{/* subtle chip — the default fill */}
<Badge color="brand">Label</Badge>

{/* solid — emphasis */}
<Badge color="success" variant="solid">Active</Badge>

{/* outline — the unfilled status dot pill */}
<Badge variant="outline" shape="pill" color="warning" leading={<Indicator seamless />}>Pending</Badge>

{/* leading icon */}
<Badge color="brand" leading={<StarsIcon />}>New</Badge>

{/* avatar-in-badge (16px image) */}
<Badge shape="pill" leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=1" />}>Olivia Rhye</Badge>

{/* trailing trend icon */}
<Badge color="success" shape="pill" trailing={<ArrowUpIcon />}>12%</Badge>

{/* dismissible filter */}
<Badge color="neutral" shape="pill" onDismiss={() => {}} dismissLabel="Remove filter">Filter</Badge>

{/* BadgeGroup — announcement pill */}
<BadgeGroup color="brand" addonText="New feature">Team dashboard</BadgeGroup>`;

const STATUS_TABLE_CODE = `<table>
  <tbody>
    {rows.map((r) => (
      <tr key={r.name}>
        <td><code>{r.name}</code></td>
        <td><Badge color={r.env.color} size="sm">{r.env.label}</Badge></td>
        {/* the status cell — an outline dot pill reads at a glance down the column */}
        <td><Badge variant="outline" shape="pill" color={r.status.color} leading={<Indicator seamless />}>{r.status.label}</Badge></td>
        <td>{r.version}</td>
        <td>
          <Badge color={r.trend.up ? "success" : "error"} shape="pill" trailing={r.trend.up ? <ArrowUpIcon /> : <ArrowDownIcon />}>
            {r.trend.value}
          </Badge>
        </td>
      </tr>
    ))}
  </tbody>
</table>`;

function StatusTable() {
  return (
    <Card variant="outlined" padding="none" className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-secondary text-xs font-medium text-tertiary">
            <th className="px-4 py-2.5 font-medium">Service</th>
            <th className="px-4 py-2.5 font-medium">Environment</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
            <th className="px-4 py-2.5 font-medium">Version</th>
            <th className="px-4 py-2.5 text-right font-medium">7-day trend</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-secondary">
          {DEPLOYS.map((r) => (
            <tr key={r.name}>
              <td className="px-4 py-3">
                <code className="text-sm text-primary">{r.name}</code>
              </td>
              <td className="px-4 py-3">
                <Badge color={r.env.color} size="sm">
                  {r.env.label}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <Badge variant="outline" shape="pill" color={r.status.color} leading={<Indicator seamless />}>
                  {r.status.label}
                </Badge>
              </td>
              <td className="px-4 py-3 text-tertiary">{r.version}</td>
              <td className="px-4 py-3 text-right">
                <Badge color={r.trend.up ? "success" : "error"} shape="pill" trailing={r.trend.up ? <ArrowUpIcon /> : <ArrowDownIcon />}>
                  {r.trend.value}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/* ---------------------------------------------------------------- story scaffold */

/* Shared shell so a focused story playground reads as ONE thing: a live preview + the controls
 * that drive it + the code generated from that SAME state. (Exemplar: AvatarPage.) */
/* ---------------------------------------------------------------- STORY: count badges on nav */

/** `iconCode` is the icon's source form, so the generated snippet serializes from the SAME list the preview renders. */
type NavItem = { icon: React.ReactNode; iconCode: string; label: string; count: number };

const NAV: NavItem[] = [
  { icon: <LayoutDashboardIcon />, iconCode: "<LayoutDashboardIcon />", label: "Dashboard", count: 0 },
  { icon: <InboxIcon />, iconCode: "<InboxIcon />", label: "Inbox", count: 12 },
  { icon: <MessageSquareIcon />, iconCode: "<MessageSquareIcon />", label: "Messages", count: 4 },
  { icon: <UsersIcon />, iconCode: "<UsersIcon />", label: "Team", count: 0 },
  { icon: <BellIcon />, iconCode: "<BellIcon />", label: "Notifications", count: 128 },
];

const UNREAD_OPTIONS = [
  { value: "0", label: "0 — renders nothing" },
  { value: "4", label: "4" },
  { value: "12", label: "12" },
  { value: "128", label: "128 — clamps to 99+" },
] as const;

const ACTIVE_OPTIONS = NAV.map((item) => ({ value: item.label, label: item.label }));

function buildNavCountsCode(items: NavItem[], active: string): string {
  const rows = items.map((i) => `  { icon: ${i.iconCode}, label: "${i.label}", count: ${i.count} },`).join("\n");
  return `const items = [
${rows}
];
const active = "${active}";

<nav>
  {items.map((item) => (
    <button key={item.label} type="button" className={item.label === active ? "…active…" : "…"}>
      <span className="[&_svg]:size-5">{item.icon}</span>
      <span className="flex-1 text-left">{item.label}</span>
      {/* a count of 0 renders nothing — no empty pill; over 99 clamps to "99+" */}
      {item.count > 0 ? (
        <Badge color={item.label === active ? "brand" : "neutral"} shape="pill" size="sm">
          {item.count > 99 ? "99+" : item.count}
        </Badge>
      ) : null}
    </button>
  ))}
</nav>`;
}

function NavWithCounts({ items, active }: { items: NavItem[]; active: string }) {
  return (
    <Card variant="outlined" padding="none" className="w-full max-w-xs p-2">
      <nav className="flex flex-col gap-1">
        {items.map((item) => {
          const isActive = item.label === active;
          return (
            <button
              key={item.label}
              type="button"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                isActive ? "bg-tertiary text-primary" : "text-secondary hover:bg-secondary hover:text-primary"
              )}
            >
              <span className={cn("[&_svg]:size-5", isActive ? "text-brand-secondary" : "text-fg-quaternary")}>{item.icon}</span>
              <span className="flex-1 text-left">{item.label}</span>
              {item.count > 0 ? (
                <Badge color={isActive ? "brand" : "neutral"} shape="pill" size="sm">
                  {item.count > 99 ? "99+" : item.count}
                </Badge>
              ) : null}
            </button>
          );
        })}
      </nav>
    </Card>
  );
}

function NavCountsPlayground() {
  const [unread, setUnread] = React.useState("12");
  const [active, setActive] = React.useState("Dashboard");

  // ONE list drives both the preview and the generated code, so they can't drift.
  const items = NAV.map((item) => (item.label === "Inbox" ? { ...item, count: Number(unread) } : item));

  return (
    <StoryPlayground
      title="Count badges on nav"
      description="A sidebar nav where each item carries an unread count. Drive the Inbox count and the active item: 0 renders nothing (no empty pill), anything over 99 clamps to “99+”, and the active item's count takes the brand tone."
      preview={<NavWithCounts items={items} active={active} />}
      controls={
        <>
          <ControlSelect label="Inbox unread" value={unread} options={UNREAD_OPTIONS} onChange={setUnread} />
          <ControlSelect label="Active item" value={active} options={ACTIVE_OPTIONS} onChange={setActive} />
        </>
      }
      footer={<CodeBlock code={buildNavCountsCode(items, active)} />}
    />
  );
}

/* ---------------------------------------------------------------- STORY: announcement (BadgeGroup with trailing action) */

const ANNOUNCEMENT_CODE = `{/* align="trailing" reads as a call-to-action: message first, then the addon pill + arrow */}
<BadgeGroup color="brand" align="trailing" addonText="Read more">
  We just shipped v2.0 — smarter dashboards
</BadgeGroup>

<BadgeGroup color="success" align="trailing" addonText="View changelog">
  3 new integrations are live
</BadgeGroup>

<BadgeGroup color="warning" align="trailing" addonText="Review now">
  Your trial ends in 3 days
</BadgeGroup>`;

function AnnouncementBanners() {
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <BadgeGroup color="brand" align="trailing" addonText="Read more">
        We just shipped v2.0 — smarter dashboards
      </BadgeGroup>
      <BadgeGroup color="success" align="trailing" addonText="View changelog">
        3 new integrations are live
      </BadgeGroup>
      <BadgeGroup color="warning" align="trailing" addonText="Review now">
        Your trial ends in 3 days
      </BadgeGroup>
    </div>
  );
}

/* ---------------------------------------------------------------- behavioral: dismissible (interactive) */

type Tag = { id: string; label: string; color: BadgeColor };

const INITIAL_TAGS: Tag[] = [
  { id: "design", label: "Design", color: "neutral" },
  { id: "engineering", label: "Engineering", color: "brand" },
  { id: "research", label: "Research", color: "success" },
  { id: "marketing", label: "Marketing", color: "warning" },
  { id: "ops", label: "Ops", color: "error" },
];

const DISMISSIBLE_CODE = `const initialTags: { id: string; label: string; color: BadgeColor }[] = [
  { id: "design", label: "Design", color: "neutral" },
  { id: "engineering", label: "Engineering", color: "brand" },
  { id: "research", label: "Research", color: "success" },
  { id: "marketing", label: "Marketing", color: "warning" },
  { id: "ops", label: "Ops", color: "error" },
];

const [tags, setTags] = React.useState([...initialTags]);

{/* each chip removes itself — dismissLabel names the action for screen readers */}
{tags.map((t) => (
  <Badge
    key={t.id}
    color={t.color}
    shape="pill"
    onDismiss={() => setTags((prev) => prev.filter((x) => x.id !== t.id))}
    dismissLabel={\`Remove \${t.label} filter\`}
  >
    {t.label}
  </Badge>
))}

{/* nothing left to filter by */}
{tags.length === 0 ? <span className="text-sm text-tertiary">All filters cleared.</span> : null}

{/* restore the full set */}
{tags.length < initialTags.length ? (
  <Button variant="secondary" size="sm" onClick={() => setTags([...initialTags])}>
    Reset filters
  </Button>
) : null}`;

function DismissibleFilters() {
  const [tags, setTags] = React.useState<Tag[]>([...INITIAL_TAGS]);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex min-h-8 flex-wrap items-center gap-2">
        {tags.length > 0 ? (
          tags.map((t) => (
            <Badge
              key={t.id}
              color={t.color}
              shape="pill"
              onDismiss={() => setTags((prev) => prev.filter((x) => x.id !== t.id))}
              dismissLabel={`Remove ${t.label} filter`}
            >
              {t.label}
            </Badge>
          ))
        ) : (
          <span className="text-sm text-tertiary">All filters cleared.</span>
        )}
      </div>
      {tags.length < INITIAL_TAGS.length ? (
        <Button variant="secondary" size="sm" className="self-start" onClick={() => setTags([...INITIAL_TAGS])}>
          Reset filters
        </Button>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- The family: BadgeGroup playground */

type GroupCfg = {
  color: BadgeGroupColor;
  size: "md" | "lg";
  align: "leading" | "trailing";
  addonText: string;
  message: string;
  leading: boolean;
  icon: boolean;
};

const GROUP_SIZE_OPTIONS = [
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const GROUP_ALIGN_OPTIONS = [
  { value: "leading", label: "Leading" },
  { value: "trailing", label: "Trailing" },
] as const;

function buildGroupCode(c: GroupCfg): string {
  const p: string[] = [`addonText="${c.addonText || "Addon"}"`];
  if (c.color !== "brand") p.push(`color="${c.color}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.align !== "leading") p.push(`align="${c.align}"`);
  if (c.leading) p.push("leading={<StarsIcon />}");
  if (!c.icon) p.push("trailing={null}");
  const attrs = p.join(" ");
  if (!c.message) return `<BadgeGroup ${attrs} />`;
  return `<BadgeGroup ${attrs}>\n  ${c.message}\n</BadgeGroup>`;
}

function BadgeGroupPlayground() {
  const [cfg, setCfg] = React.useState<GroupCfg>({
    color: "brand",
    size: "md",
    align: "leading",
    addonText: "New feature",
    message: "Check out the team dashboard",
    leading: false,
    icon: true,
  });

  function set<K extends keyof GroupCfg>(key: K, value: GroupCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <BadgeGroup
      color={cfg.color}
      size={cfg.size}
      align={cfg.align}
      addonText={cfg.addonText || "Addon"}
      leading={cfg.leading ? <StarsIcon /> : undefined}
      trailing={cfg.icon ? undefined : null}
    >
      {cfg.message || undefined}
    </BadgeGroup>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Badge group playground</h3>
        <p className="text-sm text-tertiary">
          BadgeGroup — Untitled UI's badge-in-badge announcement pill: a white sub-badge nested inside a tinted pill. <code>align</code> picks whether the addon
          leads or trails the message; <code>leading</code> drops a decorative icon inside the addon and <code>trailing</code> is the trailing arrow (default →
          · off to hide).
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[160px] items-center justify-center">
          {preview}
        </Card>

        <ControlPanel>
          <ControlSelect label="Color" value={cfg.color} options={SEMANTIC_COLORS} onChange={(v) => set("color", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={GROUP_SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Align">
            <SegmentedControl aria-label="Align" value={cfg.align} options={GROUP_ALIGN_OPTIONS} onChange={(v) => set("align", v)} />
          </Field>
          <ControlTextInput label="Addon text" value={cfg.addonText} onChange={(v) => set("addonText", v)} />
          <ControlTextInput label="Message" value={cfg.message} onChange={(v) => set("message", v)} />
          <ControlToggle label="Leading icon (in addon)" checked={cfg.leading} onChange={(v) => set("leading", v)} />
          <ControlToggle label="Trailing arrow" checked={cfg.icon} onChange={(v) => set("icon", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildGroupCode(cfg)} />
    </section>
  );
}

/* ------------------------------------------------- reference snippets (multi-axis blocks) */

const EMPTY_MINIMAL_CODE = `{/* empty — no label and no slot: a bare chip (avoid) */}
<Badge color="neutral" />

{/* dot only — name it, and the badge renders as role="img" */}
<Badge color="neutral" shape="pill" leading={<Indicator seamless />} aria-label="Inactive" />
<Badge color="brand" shape="pill" leading={<Indicator seamless />} aria-label="New" />
<Badge color="success" shape="pill" leading={<Indicator seamless />} aria-label="Active" />
<Badge color="warning" shape="pill" leading={<Indicator seamless />} aria-label="Pending" />
<Badge color="error" shape="pill" leading={<Indicator seamless />} aria-label="Failed" />
<Badge color="info" shape="pill" leading={<Indicator seamless />} aria-label="Info" />

{/* icon only — the square chip, one per size */}
<Badge size="sm" color="brand" shape="pill" leading={<PlusIcon />} aria-label="Add" />
<Badge size="md" color="brand" shape="pill" leading={<PlusIcon />} aria-label="Add" />
<Badge size="lg" color="brand" shape="pill" leading={<PlusIcon />} aria-label="Add" />
<Badge color="success" leading={<CheckIcon />} aria-label="Done" />`;

const SHAPES_CODE = `{/* badge — the default 6px chip */}
<Badge color="brand">Label</Badge>
<Badge color="success" variant="solid">Active</Badge>
<Badge color="neutral" variant="outline">Tag</Badge>

{/* pill — fully rounded */}
<Badge color="brand" shape="pill">Label</Badge>
<Badge color="success" variant="solid" shape="pill">Active</Badge>
<Badge color="neutral" variant="outline" shape="pill">Tag</Badge>`;

const ICONS_CODE = `{/* leading — tinted to the -500 accent on soft variants */}
<Badge color="brand" leading={<StarsIcon />}>New</Badge>
<Badge color="success" leading={<CheckIcon />}>Verified</Badge>
<Badge color="warning" leading={<ZapIcon />}>Beta</Badge>
<Badge color="neutral" leading={<GlobeIcon />}>Global</Badge>
<Badge color="error" variant="solid" shape="pill" leading={<StarIcon />}>Featured</Badge>

{/* trailing — the same slot on the right (metric trends) */}
<Badge color="success" shape="pill" trailing={<ArrowUpIcon />}>12%</Badge>
<Badge color="error" shape="pill" trailing={<ArrowDownIcon />}>4%</Badge>
<Badge variant="outline" color="neutral" trailing={<ArrowUpIcon />}>10%</Badge>
<Badge color="info" trailing={<GlobeIcon />}>Public</Badge>

{/* icon-only — a leading with no label collapses to the square chip */}
<Badge size="sm" color="brand" shape="pill" leading={<PlusIcon />} />
<Badge size="md" color="brand" shape="pill" leading={<PlusIcon />} />
<Badge size="lg" color="brand" shape="pill" leading={<PlusIcon />} />
<Badge color="success" leading={<CheckIcon />} />
<Badge variant="outline" color="warning" leading={<ZapIcon />} />`;

const IMAGES_CODE = `{/* avatar-in-badge — <Avatar> is decorative without a name; the label carries the meaning */}
<Badge shape="pill" leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=1" />}>Olivia Rhye</Badge>
<Badge color="brand" shape="pill" leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=12" />}>Phoenix Baker</Badge>
<Badge color="neutral" leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=5" />}>Lana Steiner</Badge>
<Badge variant="outline" leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=9" />} onDismiss={() => {}} dismissLabel="Remove assignee">
  Demi Wilkinson
</Badge>

{/* a broken src falls back to <Avatar>'s placeholder — the 16px slot and the label both hold */}
<Badge shape="pill" leading={<Avatar size="xxs" src="/broken-src.jpg" />}>Broken image</Badge>

{/* country flags — the same slot, a flag bitmap */}
<Badge shape="pill" leading={<Avatar size="xxs" src="https://flagcdn.com/w40/au.png" />}>Australia</Badge>
<Badge shape="pill" color="info" leading={<Avatar size="xxs" src="https://flagcdn.com/w40/us.png" />}>United States</Badge>
<Badge leading={<Avatar size="xxs" src="https://flagcdn.com/w40/th.png" />}>Thailand</Badge>
<Badge size="lg" shape="pill" leading={<Avatar size="xxs" src="https://flagcdn.com/w40/de.png" />}>Germany</Badge>`;

const GROUP_MATRIX_CODE = `{/* align — leading puts the addon first, trailing puts it after the message */}
<BadgeGroup color="brand" addonText="New feature">Check out the team dashboard</BadgeGroup>
<BadgeGroup color="success" align="trailing" addonText="Read more">We just shipped v2.0!</BadgeGroup>

{/* leading decorates the addon; trailing={null} drops the arrow */}
<BadgeGroup color="brand" addonText="New feature" leading={<StarsIcon />}>Smarter dashboards are here</BadgeGroup>
<BadgeGroup color="warning" align="trailing" addonText="Beta" leading={<ZapIcon />}>Try the new editor</BadgeGroup>
<BadgeGroup color="success" addonText="Verified" leading={<CheckIcon />} trailing={null} />

{/* addon-only — no message at all */}
<BadgeGroup color="success" addonText="Online" trailing={null} />
<BadgeGroup color="error" align="trailing" addonText="View incident">Partial outage in eu-west-1</BadgeGroup>

{/* every tone */}
<BadgeGroup color="neutral" addonText="Neutral">Announcement</BadgeGroup>
<BadgeGroup color="brand" addonText="Brand">Announcement</BadgeGroup>
<BadgeGroup color="success" addonText="Success">Announcement</BadgeGroup>
<BadgeGroup color="warning" addonText="Warning">Announcement</BadgeGroup>
<BadgeGroup color="error" addonText="Error">Announcement</BadgeGroup>
<BadgeGroup color="info" addonText="Info">Announcement</BadgeGroup>

{/* lg — a text-sm message */}
<BadgeGroup color="brand" size="lg" addonText="New feature">lg — text-sm message</BadgeGroup>
<BadgeGroup color="brand" size="lg" align="trailing" addonText="Read more">lg trailing</BadgeGroup>`;

/* ---------------------------------------------------------------- page */

const SEAMLESS_CODE = `{/* underline tabs — the active tab is brand, so its chip inherits brand */}
<Tabs
  aria-label="Filters"
  defaultValue="open"
  items={[
    { value: "all", label: "All", trailing: <Badge seamless shape="pill" size="sm">24</Badge> },
    { value: "open", label: "Open", trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
    { value: "closed", label: "Closed", trailing: <Badge seamless shape="pill" size="sm">16</Badge> },
  ]}
/>

{/* pill tabs — the active tab is \`fg\`, so the SAME chip reads near-black */}
<Tabs aria-label="Filters" variant="pill" defaultValue="open" items={[/* …same items… */]} />

{/* a tag pill hosts the same prop */}
<Tag trailing={<Badge seamless size="sm">12</Badge>}>Design</Tag>

{/* without \`seamless\` a badge keeps its OWN color anywhere — nothing is overridden for you */}
<Tag trailing={<Badge color="success">Live</Badge>}>Not seamless</Tag>`;

const BADGE_LABELS_NOTE = "A dismissible Badge's ✕ is icon-only, so “Dismiss” is its entire accessible name — the one string this component authors.";

const BADGE_LABELS_CODE = `import { Badge, JenosizeUIProvider } from "jenosize-ui";

{/* App-wide. One key, because a Badge says exactly one thing on its own. */}
<JenosizeUIProvider labels={{ badge: { dismiss: "ปิด" } }}>{children}</JenosizeUIProvider>

{/* \`dismissLabel\` is per-instance CONTENT and outranks both tiers — it names THIS chip
    ("Remove the Design tag") rather than translating the library's word for the action. */}
<Badge onDismiss={() => {}} dismissLabel="ลบแท็ก Design">Design</Badge>`;

export function BadgePage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Badge"
        description="A small non-interactive status/label chip. Six semantic tones (neutral · brand · success · warning · error · info), three fill styles (subtle · solid · outline), two shapes (chip · pill), three sizes, plus one leading node (an icon, an <Indicator seamless> dot, a 16px <Avatar>), a trailing icon, an icon-only mode, and a dismiss button. BadgeGroup adds the badge-in-badge announcement pill."
        importLine={'import { Badge, BadgeGroup } from "jenosize-ui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <BadgePlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Badge doing real work — the contexts it actually ships in, and how it behaves when the data gets messy." />

      <ExampleBlock
        hero
        title="At a glance"
        description="The distinct looks in one row: a subtle chip, a solid emphasis badge, an outline status dot pill, a leading-icon chip, an avatar-in-badge, a trailing-trend badge, a dismissible filter, and the BadgeGroup announcement pill."
        code={GLANCE_CODE}
      >
        <Badge color="brand">Label</Badge>
        <Badge color="success" variant="solid">
          Active
        </Badge>
        <Badge variant="outline" shape="pill" color="warning" leading={<Indicator seamless />}>
          Pending
        </Badge>
        <Badge color="brand" leading={<StarsIcon />}>
          New
        </Badge>
        <Badge shape="pill" leading={<Avatar size="xxs" src={photo(1)} />}>
          Olivia Rhye
        </Badge>
        <Badge color="success" shape="pill" trailing={<ArrowUpIcon />}>
          12%
        </Badge>
        <Badge color="neutral" shape="pill" onDismiss={() => {}} dismissLabel="Remove filter">
          Filter
        </Badge>
        <BadgeGroup color="brand" addonText="New feature">
          Team dashboard
        </BadgeGroup>
      </ExampleBlock>

      <ExampleBlock
        title="Status pills in a table row"
        description="Badge's most common home: a table's status column. An outline dot pill reads at a glance straight down the column — the card chrome stays uniform so the tone does the talking; a small tone chip tags the environment, and a trailing-icon pill carries the trend — the whole row built from badges."
        code={STATUS_TABLE_CODE}
      >
        <StatusTable />
      </ExampleBlock>

      <NavCountsPlayground />

      <ExampleBlock
        title="Announcement — badge group with trailing action"
        description={
          'BadgeGroup as a product announcement. align="trailing" puts the message first and the addon pill (with its arrow) last, so it reads as a call-to-action: “message → Read more →”.'
        }
        code={ANNOUNCEMENT_CODE}
      >
        <AnnouncementBanners />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: an overlong label, empty/degenerate content, and a live dismiss interaction. Loading/async: N/A — a Badge is static text with no data of its own (a count that hasn't loaded simply renders nothing, as in the nav story above)."
      />

      <ExampleBlock
        title="Long text — visible · truncate · wrap"
        description="A badge is a 1–3 word chip, so `overflow` defaults to `visible` — one line that overflows a too-narrow container rather than reflowing. For text you can't control, pick another member: `truncate` clips to an ellipsis inside a fixed-width cell/nav; `wrap` flows to multiple lines (dot/icon stay vertically centered). `truncate` needs a bounding width; `wrap` does not. Numeric counts clamp with a “99+” convention."
        code={`{/* overflow="visible" (default) — stays one line, overflows a narrow parent */}
<Badge color="brand" shape="pill" leading={<Indicator seamless />}>Very long topic label in a narrow slot</Badge>

{/* truncate — single line + ellipsis (needs a max width) */}
<Badge color="brand" shape="pill" leading={<Indicator seamless />} overflow="truncate" className="max-w-48">Very long topic label in a narrow slot</Badge>

{/* wrap — multiple lines; dot/icon stay vertically centered */}
<Badge color="brand" shape="pill" leading={<Indicator seamless />} overflow="wrap" className="max-w-48">Very long topic label in a narrow slot</Badge>

{/* wrap keeps a leading image / trailing dismiss vertically centered */}
<Badge shape="pill" leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=1" />} overflow="wrap" className="max-w-44">Olivia Rhye — product design lead</Badge>
<Badge color="brand" overflow="wrap" onDismiss={() => {}} dismissLabel="Remove" className="max-w-44">A long dismissible filter value</Badge>

{/* numeric counts — clamp at 99+ */}
<Badge color="neutral" shape="pill">1</Badge>
<Badge color="brand" variant="solid" shape="pill">12</Badge>
<Badge color="error" variant="solid" shape="pill">99+</Badge>`}
      >
        <div className="flex w-full flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                { key: "visible", label: 'Default ("visible")', note: "overflows the 192px cell" },
                { key: "truncate", label: '"truncate"', note: "single line + ellipsis" },
                { key: "wrap", label: '"wrap"', note: "flows to multiple lines" },
              ] as const
            ).map((m) => (
              <div key={m.key} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <code className="text-xs font-medium text-primary">{m.label}</code>
                  <span className="text-xs text-fg-quaternary">{m.note}</span>
                </div>
                <div className="w-48 overflow-hidden rounded-lg border border-dashed border-secondary p-3">
                  <Badge
                    color="brand"
                    shape="pill"
                    leading={<Indicator seamless />}
                    overflow={m.key}
                    className={m.key === "visible" ? undefined : "max-w-full"}
                  >
                    Very long topic label in a narrow slot
                  </Badge>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-tertiary">wrap keeps a leading image / trailing dismiss vertically centered:</span>
            <div className="flex flex-wrap items-start gap-3">
              <Badge shape="pill" leading={<Avatar size="xxs" src={photo(1)} />} overflow="wrap" className="max-w-44">
                Olivia Rhye — product design lead
              </Badge>
              <Badge color="brand" overflow="wrap" onDismiss={() => {}} dismissLabel="Remove" className="max-w-44">
                A long dismissible filter value
              </Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge color="neutral" shape="pill">
              1
            </Badge>
            <Badge color="brand" variant="solid" shape="pill">
              12
            </Badge>
            <Badge color="error" variant="solid" shape="pill">
              99+
            </Badge>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Empty & minimal"
        description="With no children and no leading slot, a Badge collapses to a bare chip — usually a bug, so prefer a dot-only chip, an icon-only square chip, or simply rendering nothing (the nav count of 0). These are the intentional low-content forms; a slot-only chip that carries the status needs an aria-label (which renders it as role=img)."
        code={EMPTY_MINIMAL_CODE}
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="w-28 text-sm text-tertiary">Empty (avoid)</span>
            <span className="rounded border border-dashed border-secondary">
              <Badge color="neutral" />
            </span>
            <span className="text-xs text-tertiary">&lt;Badge /&gt; — no content</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="w-28 text-sm text-tertiary">Dot only</span>
            {SEMANTIC_COLORS.map((c) => (
              <Badge key={c} color={c} shape="pill" leading={<Indicator seamless />} aria-label={STATUS_LABEL[c]} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="w-28 text-sm text-tertiary">Icon only</span>
            {SIZE_OPTIONS.map((s) => (
              <Badge key={s.value} size={s.value} color="brand" shape="pill" leading={<PlusIcon />} aria-label="Add" />
            ))}
            <Badge color="success" leading={<CheckIcon />} aria-label="Done" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Dismissible interaction"
        description="onDismiss adds a real trailing <button> with native keyboard support. The × rests one stop lighter than the label (-400) and regains the -500 accent over a soft wash on hover; keyboard focus draws a 2px outline. Click or press Enter/Space to remove a filter — Reset restores them."
        code={DISMISSIBLE_CODE}
      >
        <DismissibleFilters />
      </ExampleBlock>

      {/* ============================== THE FAMILY ====================================== */}
      <Category title="The Badge family" description="BadgeGroup — the badge-in-badge announcement pill — with its own focused playground." />

      <BadgeGroupPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every color, variant, size, and slot. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Colors × variants"
        description="The full matrix — all six semantic tones (neutral · brand · success · warning · error · info) across every one of the three fill styles. subtle (the everyday default) pairs a soft tinted surface with Untitled UI's soft-badge signature: a 1px inset hairline ring at the pale -200 stop. solid fills for a single high-emphasis badge. outline is that same chip minus the fill — a plain surface plus the tone hairline. All three share one shadow-xs plane and edge with an inset ring, so the boxes measure identically and a row that mixes fills reads as one set."
      >
        <div className="grid w-full grid-cols-[auto_repeat(3,minmax(0,1fr))] items-center gap-x-6 gap-y-4">
          <span aria-hidden="true" />
          {FILL_VARIANTS.map((v) => (
            <span key={v} className="text-xs font-medium text-tertiary">
              {cap(v)}
            </span>
          ))}
          {SEMANTIC_COLORS.map((color) => (
            <React.Fragment key={color}>
              <span className="text-xs font-medium text-tertiary">{cap(color)}</span>
              {FILL_VARIANTS.map((v) => (
                <div key={v}>
                  <Badge color={color} variant={v}>
                    {cap(color)}
                  </Badge>
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Outline"
        description="The unfilled chip: a plain surface, a 1px inset hairline in the tone, and a -700 label — subtle minus the fill, on the same shadow-xs plane as every other variant. At the default neutral tone this IS Untitled UI's 'modern' badge, which no longer needs a variant of its own. The leading dot/icon still takes the saturated -500 accent, so a status pill reads at a glance without a colored box."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            {SEMANTIC_COLORS.map((c) => (
              <Badge key={c} variant="outline" color={c} shape="pill" leading={<Indicator seamless />}>
                {STATUS_LABEL[c]}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {SEMANTIC_COLORS.map((c) => (
              <Badge key={c} variant="outline" color={c} leading={<StarIcon />}>
                {cap(c)}
              </Badge>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Shapes"
        description="badge (a 6px rounded chip, the default — 8px at size lg) vs pill (fully rounded, Untitled UI's signature badge shape). Shape is orthogonal to color, variant, and size."
        code={SHAPES_CODE}
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="w-12 text-sm text-tertiary">Badge</span>
            <Badge color="brand">Label</Badge>
            <Badge color="success" variant="solid">
              Active
            </Badge>
            <Badge color="neutral" variant="outline">
              Tag
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="w-12 text-sm text-tertiary">Pill</span>
            <Badge color="brand" shape="pill">
              Label
            </Badge>
            <Badge color="success" variant="solid" shape="pill">
              Active
            </Badge>
            <Badge color="neutral" variant="outline" shape="pill">
              Tag
            </Badge>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="Three fixed sizes — sm (text-xs), md (text-sm, default), and lg (text-sm with taller py-1 padding; the lg chip steps up to an 8px radius). The leading={<Indicator seamless />} and icons stay a constant 8px/12px at every size; only the gap scales (gap-0.5 at sm → gap-1 from md up)."
      >
        <div className="flex w-full flex-col gap-5">
          {SIZE_OPTIONS.map((s) => (
            <div key={s.value} className="flex flex-wrap items-center gap-4">
              <span className="w-10 text-sm text-tertiary">{s.label}</span>
              <Badge size={s.value}>Label</Badge>
              <Badge size={s.value} color="brand" variant="solid">
                Label
              </Badge>
              <Badge size={s.value} color="success" leading={<Indicator seamless />}>
                Active
              </Badge>
              <Badge size={s.value} color="warning" leading={<ZapIcon />}>
                Beta
              </Badge>
              <Badge size={s.value} color="success" shape="pill" trailing={<ArrowUpIcon />}>
                12%
              </Badge>
              <Badge size={s.value} color="error" variant="outline" shape="pill">
                Pill
              </Badge>
              <Badge size={s.value} color="brand" onDismiss={() => {}} dismissLabel="Remove">
                Dismiss
              </Badge>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Status dots"
        description="A leading status dot, composed through the one leading slot as `<Indicator seamless />` — a constant 6px disc at every badge size. `seamless` is what makes it inherit the badge's saturated -500 accent through the slot's text color, so the tone is named ONCE on the badge and never repeated on the dot. The classic at-a-glance status cue; pairs naturally with the pill shape."
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            {SEMANTIC_COLORS.map((c) => (
              <Badge key={c} color={c} shape="pill" leading={<Indicator seamless />}>
                {STATUS_LABEL[c]}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {SEMANTIC_COLORS.map((c) => (
              <Badge key={c} color={c} variant="solid" shape="pill" leading={<Indicator seamless />}>
                {STATUS_LABEL[c]}
              </Badge>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Icons — leading & trailing"
        description="Any icon as a ReactNode — auto-sized to 12px at every size with a bold 3px stroke, tinted to the -500 accent on the unfilled variants (subtle/outline) or the text color on solid, and forced aria-hidden. trailing mirrors the slot on the right (Untitled UI's metric-trend badge); a leading with no label collapses to the icon-only square chip (UUI's BadgeIcon)."
        code={ICONS_CODE}
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-tertiary">Leading</span>
            <Badge color="brand" leading={<StarsIcon />}>
              New
            </Badge>
            <Badge color="success" leading={<CheckIcon />}>
              Verified
            </Badge>
            <Badge color="warning" leading={<ZapIcon />}>
              Beta
            </Badge>
            <Badge color="neutral" leading={<GlobeIcon />}>
              Global
            </Badge>
            <Badge color="error" variant="solid" shape="pill" leading={<StarIcon />}>
              Featured
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-tertiary">Trailing</span>
            <Badge color="success" shape="pill" trailing={<ArrowUpIcon />}>
              12%
            </Badge>
            <Badge color="error" shape="pill" trailing={<ArrowDownIcon />}>
              4%
            </Badge>
            <Badge variant="outline" color="neutral" trailing={<ArrowUpIcon />}>
              10%
            </Badge>
            <Badge color="info" trailing={<GlobeIcon />}>
              Public
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="w-16 text-sm text-tertiary">Icon-only</span>
            {SIZE_OPTIONS.map((s) => (
              <Badge key={s.value} size={s.value} color="brand" shape="pill" leading={<PlusIcon />} />
            ))}
            <Badge color="success" leading={<CheckIcon />} />
            <Badge variant="outline" color="warning" leading={<ZapIcon />} />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Images & flags"
        description="A 16px round image is `leading={<Avatar size='xxs' src=… />}` — Untitled UI's avatar-in-badge and country-flag compositions, composed rather than built in. It replaces the old `imageSrc`/`imageAlt` pair: Avatar's xxs box is the same 16px and it brings a placeholder fallback the raw `<img>` never had, so a broken src degrades instead of leaving a hole. Being one node in the one leading slot, it takes the shared leading geometry (pl-2 at md/pill) rather than the tighter gutter the dedicated prop used to claim."
        code={IMAGES_CODE}
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge shape="pill" leading={<Avatar size="xxs" src={photo(1)} />}>
              Olivia Rhye
            </Badge>
            <Badge color="brand" shape="pill" leading={<Avatar size="xxs" src={photo(12)} />}>
              Phoenix Baker
            </Badge>
            <Badge color="neutral" leading={<Avatar size="xxs" src={photo(5)} />}>
              Lana Steiner
            </Badge>
            <Badge variant="outline" leading={<Avatar size="xxs" src={photo(9)} />} onDismiss={() => {}} dismissLabel="Remove assignee">
              Demi Wilkinson
            </Badge>
            <Badge shape="pill" leading={<Avatar size="xxs" src="/broken-src.jpg" />}>
              Broken image
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge shape="pill" leading={<Avatar size="xxs" src={flag("au")} />}>
              Australia
            </Badge>
            <Badge shape="pill" color="info" leading={<Avatar size="xxs" src={flag("us")} />}>
              United States
            </Badge>
            <Badge leading={<Avatar size="xxs" src={flag("th")} />}>Thailand</Badge>
            <Badge size="lg" shape="pill" leading={<Avatar size="xxs" src={flag("de")} />}>
              Germany
            </Badge>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Badge group — full matrix"
        description="BadgeGroup nests a white sub-badge inside a tinted pill — one look, in all six tones (Untitled UI's second 'modern' theme, a neutral card with a halo dot, was retired alongside Badge's modern variant). Both pills sit on the same shadow-xs plane as every Badge, so the addon reads as a chip in its own right. align picks whether the sub-badge leads or trails; leading decorates the addon and the trailing arrow is default (pass trailing={null} to hide). Two sizes: md (text-xs) · lg (text-sm)."
        code={GROUP_MATRIX_CODE}
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <BadgeGroup color="brand" addonText="New feature">
              Check out the team dashboard
            </BadgeGroup>
            <BadgeGroup color="success" align="trailing" addonText="Read more">
              We just shipped v2.0!
            </BadgeGroup>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BadgeGroup color="brand" addonText="New feature" leading={<StarsIcon />}>
              Smarter dashboards are here
            </BadgeGroup>
            <BadgeGroup color="warning" align="trailing" addonText="Beta" leading={<ZapIcon />}>
              Try the new editor
            </BadgeGroup>
            <BadgeGroup color="success" addonText="Verified" leading={<CheckIcon />} trailing={null} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BadgeGroup color="success" addonText="Online" trailing={null} />
            <BadgeGroup color="error" align="trailing" addonText="View incident">
              Partial outage in eu-west-1
            </BadgeGroup>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {SEMANTIC_COLORS.map((c) => (
              <BadgeGroup key={c} color={c} addonText={cap(c)} size="md">
                Announcement
              </BadgeGroup>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BadgeGroup color="brand" size="lg" addonText="New feature">
              lg — text-sm message
            </BadgeGroup>
            <BadgeGroup color="brand" size="lg" align="trailing" addonText="Read more">
              lg trailing
            </BadgeGroup>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="seamless — the host dictates the color"
        description="A badge placed in another control's slot (a tab's count, a tag's count) should not fight its host. seamless drops the badge's own color: color/variant are ignored and the fill + hairline derive from the INHERITED text color, so the chip tracks whatever the host tints itself — including the active state, by plain CSS inheritance. Geometry stays the badge's own (pass shape/size). Same as a seamless Button/Select in an Input add-on, which takes the host's tone instead of its own box."
        code={SEAMLESS_CODE}
      >
        <div className="flex w-full flex-col gap-6">
          {/* underline tabs — the active tab is brand, so its chip inherits brand */}
          <Tabs
            aria-label="Seamless chip in underline tabs"
            defaultValue="open"
            items={[
              {
                value: "all",
                label: "All",
                trailing: (
                  <Badge seamless shape="pill" size="sm">
                    24
                  </Badge>
                ),
              },
              {
                value: "open",
                label: "Open",
                trailing: (
                  <Badge seamless shape="pill" size="sm">
                    8
                  </Badge>
                ),
              },
              {
                value: "closed",
                label: "Closed",
                trailing: (
                  <Badge seamless shape="pill" size="sm">
                    16
                  </Badge>
                ),
              },
            ]}
          />

          {/* pill tabs — the active tab is `fg`, so the same chip reads near-black */}
          <Tabs
            aria-label="Seamless chip in pill tabs"
            variant="pill"
            defaultValue="open"
            items={[
              {
                value: "all",
                label: "All",
                trailing: (
                  <Badge seamless shape="pill" size="sm">
                    24
                  </Badge>
                ),
              },
              {
                value: "open",
                label: "Open",
                trailing: (
                  <Badge seamless shape="pill" size="sm">
                    8
                  </Badge>
                ),
              },
              {
                value: "closed",
                label: "Closed",
                trailing: (
                  <Badge seamless shape="pill" size="sm">
                    16
                  </Badge>
                ),
              },
            ]}
          />

          {/* a tag pill hosts the same prop — and a NON-seamless badge keeps its own color anywhere */}
          <div className="flex flex-wrap items-center gap-3">
            <Tag
              trailing={
                <Badge seamless size="sm">
                  12
                </Badge>
              }
            >
              Design
            </Tag>
            <Tag trailing={<Badge color="success">Live</Badge>}>Not seamless</Tag>
          </div>
        </div>
      </ExampleBlock>
      <LabelsBlock note={BADGE_LABELS_NOTE} code={BADGE_LABELS_CODE} />
    </div>
  );
}
