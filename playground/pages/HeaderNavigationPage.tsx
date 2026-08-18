import * as React from "react";

import {
  Avatar,
  Badge,
  ButtonUtility,
  Card,
  cn,
  HeaderNavigation,
  Indicator,
  Input,
  type HeaderNavigationAlign,
  type HeaderNavigationSecondary,
  type NavLink,
  type PanelDividers,
} from "../../src";
import { BarChartIcon, BellIcon, CreditCardIcon, FileIcon, HomeIcon, SearchIcon, SettingsIcon, UsersIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ---------------------------------------------------------------- shared data */

/** The demo app's information architecture. `Reports` and `Settings` carry children, so they are
 *  the two items that raise a second tier; `Dashboard` does not, so its header is one tier tall. */
const ITEMS: NavLink[] = [
  { label: "Dashboard", href: "/dashboard", leading: <HomeIcon /> },
  {
    label: "Reports",
    href: "/reports",
    leading: <BarChartIcon />,
    items: [
      { label: "Overview", href: "/reports" },
      { label: "Funnels", href: "/reports/funnels" },
      { label: "Retention", href: "/reports/retention" },
    ],
  },
  {
    label: "Settings",
    href: "/settings",
    leading: <SettingsIcon />,
    items: [
      { label: "Profile", href: "/settings/profile" },
      {
        label: "Members",
        href: "/settings/members",
        trailing: (
          <Badge seamless shape="pill" size="sm">
            8
          </Badge>
        ),
      },
      { label: "Billing", href: "/settings/billing", leading: <CreditCardIcon /> },
      { label: "Audit log", href: "/settings/audit", disabled: true },
    ],
  },
  { label: "Invoices", href: "/invoices", leading: <FileIcon />, trailing: <Indicator size="sm" color="warning" /> },
];

/** A crowded nav — more items than fit a narrow header, so tier 1 scrolls rather than wrapping. */
const MANY_ITEMS: NavLink[] = [
  ...ITEMS,
  { label: "Customers", href: "/customers", leading: <UsersIcon /> },
  { label: "Integrations", href: "/integrations" },
  { label: "Webhooks", href: "/webhooks" },
  { label: "API keys", href: "/api-keys" },
  { label: "Audit trail", href: "/audit-trail" },
  { label: "Notifications", href: "/notifications", leading: <BellIcon /> },
];

const ROUTE_OPTIONS = [
  { value: "/dashboard", label: "/dashboard" },
  { value: "/reports", label: "/reports" },
  { value: "/reports/funnels", label: "/reports/funnels" },
  { value: "/settings/profile", label: "/settings/profile" },
  { value: "/settings/billing", label: "/settings/billing" },
  { value: "/invoices", label: "/invoices" },
] as const;

const SECONDARY_OPTIONS = [
  { value: "buttons", label: "Buttons" },
  { value: "tabs", label: "Tabs" },
  { value: "none", label: "None" },
] as const;

const ALIGN_OPTIONS = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
] as const;

/** The demo brand mark. A node, so the caller owns its size — the component never scales it. */
/** The bar's seams — the library-wide rule vocabulary, plus the named off state. */
const HEADER_DIVIDERS: PanelDividers[] = ["line", "dot", "dashed", "none"];

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="grid size-7 place-items-center rounded-lg bg-brand-solid text-sm font-bold text-fg-white">A</span>
      <span className="text-md font-semibold text-primary">Acme</span>
    </span>
  );
}

/** The trailing edge of tier 1: search, notifications, account — composed by the caller, because a
 *  library that ships a default action set is guessing at the app's chrome. */
function Actions() {
  return (
    <>
      <ButtonUtility variant="tertiary" icon={<SearchIcon />} tooltip="Search" tooltipSide="bottom" />
      <ButtonUtility variant="tertiary" icon={<BellIcon />} tooltip="Notifications" tooltipSide="bottom" />
      <Avatar size="sm" name="Olivia Rhye" />
    </>
  );
}

/** Frames a header the way a page would: the surface belongs to the Card, the header is full-bleed
 *  inside it (`padding="none"`, because the header owns its own gutters). */
function Stage({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Card variant="outlined" padding="none" className={cn("w-full overflow-hidden", className)}>
      {children}
    </Card>
  );
}

/** Filler, so a sticky story has something to scroll past. */
function PageBody({ lines = 6 }: { lines?: number }) {
  return (
    <div className="flex flex-col gap-3 px-6 py-5">
      {Array.from({ length: lines }, (_, i) => (
        <p key={i} className="max-w-prose text-sm text-tertiary">
          Page content sits under the header. Scroll it to watch the bar stay put — and, with a tabs tier, to watch the strip dock underneath the bar instead of
          at the top of the viewport.
        </p>
      ))}
    </div>
  );
}

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type Cfg = {
  route: string;
  secondary: HeaderNavigationSecondary;
  align: HeaderNavigationAlign;
  dividers: PanelDividers;
  logo: boolean;
  actions: boolean;
  secondaryActions: boolean;
  crowded: boolean;
};

/** The items, serialized inline so every snippet stands on its own (no page-local const to chase). */
const ITEMS_CODE = `const items = [
  { label: "Dashboard", href: "/dashboard", leading: <HomeIcon /> },

  { label: "Reports", href: "/reports", leading: <BarChartIcon />, items: [
    { label: "Overview", href: "/reports" },
    { label: "Funnels", href: "/reports/funnels" },
    { label: "Retention", href: "/reports/retention" },
  ] },

  { label: "Settings", href: "/settings", leading: <SettingsIcon />, items: [
    { label: "Profile", href: "/settings/profile" },
    { label: "Members", href: "/settings/members", trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
    { label: "Billing", href: "/settings/billing", leading: <CreditCardIcon /> },
    { label: "Audit log", href: "/settings/audit", disabled: true },
  ] },

  { label: "Invoices", href: "/invoices", leading: <FileIcon />, trailing: <Indicator size="sm" color="warning" /> },
];

// The brand mark is a node — the component never scales it.
const AcmeLogo = () => (
  <span className="flex items-center gap-2">
    <span className="grid size-7 place-items-center rounded-lg bg-brand-solid text-sm font-bold text-fg-white">A</span>
    <span className="text-md font-semibold text-primary">Acme</span>
  </span>
);`;

const ACTIONS_CODE = `actions={
    <>
      <ButtonUtility variant="tertiary" icon={<SearchIcon />} tooltip="Search" tooltipSide="bottom" />
      <ButtonUtility variant="tertiary" icon={<BellIcon />} tooltip="Notifications" tooltipSide="bottom" />
      <Avatar size="sm" name="Olivia Rhye" />
    </>
  }`;

function buildCode(c: Cfg): string {
  const attrs = [`  items={items}`, `  activeHref="${c.route}"`];
  if (c.logo) attrs.push(`  logo={<AcmeLogo />}`, `  logoHref="/"`);
  if (c.actions) attrs.push(`  ${ACTIONS_CODE}`);
  if (c.secondary !== "buttons") attrs.push(`  secondary="${c.secondary}"`);
  if (c.secondaryActions) attrs.push(`  secondaryActions={<Input size="sm" leading={<SearchIcon />} placeholder="Search" aria-label="Search" />}`);
  if (c.align !== "start") attrs.push(`  align="${c.align}"`);
  if (c.dividers !== "line") attrs.push(`  dividers="${c.dividers}"`);

  return [ITEMS_CODE, "", "<HeaderNavigation", ...attrs, "/>"].join("\n");
}

function HeaderPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    route: "/settings/billing",
    secondary: "buttons",
    align: "start",
    dividers: "line",
    logo: true,
    actions: true,
    secondaryActions: false,
    crowded: false,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <StoryPlayground
      title="Header navigation playground"
      description="One flat `items` tree renders the bar, the second tier, and the mobile sheet. Change the route to watch longest-prefix matching pick the current row — and keep its parent lit while the deeper row shows in tier 2."
      layout="stack"
      bareStage
      stageClassName="min-h-0"
      preview={
        <Stage>
          <HeaderNavigation
            items={cfg.crowded ? MANY_ITEMS : ITEMS}
            activeHref={cfg.route}
            logo={cfg.logo ? <Logo /> : undefined}
            logoHref={cfg.logo ? "/" : undefined}
            actions={cfg.actions ? <Actions /> : undefined}
            secondary={cfg.secondary}
            secondaryActions={
              cfg.secondaryActions ? <Input size="sm" leading={<SearchIcon />} placeholder="Search" aria-label="Search" className="w-56" /> : undefined
            }
            align={cfg.align}
            dividers={cfg.dividers}
          />
          <PageBody lines={2} />
        </Stage>
      }
      controls={
        <>
          <ControlSelect label="Active href" value={cfg.route} options={ROUTE_OPTIONS} onChange={(v) => set("route", v)} />
          <Field label="Second tier">
            <SegmentedControl aria-label="Second tier" value={cfg.secondary} options={SECONDARY_OPTIONS} onChange={(v) => set("secondary", v)} />
          </Field>
          <Field label="Align">
            <SegmentedControl aria-label="Align" value={cfg.align} options={ALIGN_OPTIONS} onChange={(v) => set("align", v)} />
          </Field>
          <ControlToggle label="Logo" checked={cfg.logo} onChange={(v) => set("logo", v)} />
          <ControlToggle label="Actions" checked={cfg.actions} onChange={(v) => set("actions", v)} />
          <ControlToggle label="Tier-2 search" checked={cfg.secondaryActions} onChange={(v) => set("secondaryActions", v)} />
          <ControlSelect label="Dividers" value={cfg.dividers} options={HEADER_DIVIDERS} onChange={(v) => set("dividers", v)} />
          <ControlToggle label="Crowded nav (10 items)" checked={cfg.crowded} onChange={(v) => set("crowded", v)} />
        </>
      }
      footer={<CodeBlock code={buildCode(cfg)} />}
    />
  );
}

/* ============================================================================ */
/*  SNIPPETS                                                                    */
/* ============================================================================ */

const DUAL_CODE = `${ITEMS_CODE}

{/* Two tiers: the route is under Settings, so ITS children become the second bar —
    no second prop, no second array. A search field can ride the tier's trailing edge. */}
<HeaderNavigation
  items={items}
  activeHref="/settings/billing"
  logo={<AcmeLogo />}
  logoHref="/"
  actions={<Avatar size="sm" name="Olivia Rhye" />}
  secondaryActions={<Input size="sm" leading={<SearchIcon />} placeholder="Search" aria-label="Search" />}
/>`;

const SIMPLE_CODE = `${ITEMS_CODE}

{/* One tier: the current item has no children, so no second bar is drawn. */}
<HeaderNavigation
  items={items}
  activeHref="/dashboard"
  logo={<AcmeLogo />}
  logoHref="/"
  actions={
    <>
      <ButtonUtility variant="tertiary" icon={<SearchIcon />} tooltip="Search" tooltipSide="bottom" />
      <Avatar size="sm" name="Olivia Rhye" />
    </>
  }
/>`;

const TABS_CODE = `${ITEMS_CODE}

{/* The same tier, rendered as an underline Tabs strip in its panel-less mode. Prefer the
    default "buttons" for real navigation: role=tablist claims to control panels that a
    router actually owns. */}
<HeaderNavigation items={items} activeHref="/reports/funnels" logo={<AcmeLogo />} logoHref="/" secondary="tabs" />`;

const CENTERED_CODE = `${ITEMS_CODE}

{/* align="center" shares the free space either side of the nav, so the logo and the actions
    balance it. With no actions the component still holds the centre. */}
<HeaderNavigation
  items={items}
  activeHref="/dashboard"
  logo={<AcmeLogo />}
  logoHref="/"
  align="center"
  actions={<Avatar size="sm" name="Olivia Rhye" />}
/>

<HeaderNavigation items={items} activeHref="/dashboard" logo={<AcmeLogo />} logoHref="/" align="center" />`;

const MATCHING_CODE = `const items = [
  { label: "Reports", href: "/reports", items: [
    { label: "Overview", href: "/reports" },
    { label: "Funnels", href: "/reports/funnels" },
  ] },
  // match: "exact" opts a row OUT of owning its descendants — for when a sibling row
  // already covers the deeper routes.
  { label: "Invoices", href: "/invoices", match: "exact" },
];

// /reports/funnels   → tier 1 "Reports" stays current, tier 2 "Funnels" is current
// /invoices/2026-01  → nothing is current, because Invoices is exact-only
<HeaderNavigation items={items} activeHref={route} />`;

const OVERFLOW_CODE = `const items = [
  { label: "Dashboard", href: "/dashboard", leading: <HomeIcon /> },
  { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
  { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
  { label: "Invoices", href: "/invoices", leading: <FileIcon /> },
  { label: "Customers", href: "/customers", leading: <UsersIcon /> },
  { label: "Integrations", href: "/integrations" },
  { label: "Webhooks", href: "/webhooks" },
  { label: "API keys", href: "/api-keys" },
  { label: "Audit trail", href: "/audit-trail" },
  { label: "Notifications", href: "/notifications", leading: <BellIcon /> },
];

{/* A bar cannot wrap — that would change the header's height under the app — so a nav wider
    than its space scrolls, and every chip keeps its label whole. */}
<HeaderNavigation items={items} activeHref="/webhooks" />`;

const STICKY_CODE = `${ITEMS_CODE}

{/* The scrollport is the nearest scrollable ancestor — here this box, in an app the document.
    The header pins at z-20; a tabs tier pins UNDER it, because the header hands the strip its
    own height through --tabs-sticky-top. */}
<Card variant="outlined" padding="none" className="h-80">
  <div className="h-full overflow-y-auto rounded-[inherit]">
    <HeaderNavigation items={items} activeHref="/reports/funnels" logo={<AcmeLogo />} logoHref="/" secondary="tabs" sticky />
    <p className="p-6 text-sm text-tertiary">…page content…</p>
  </div>
</Card>`;

const MOBILE_CODE = `${ITEMS_CODE}

{/* Below lg the chip row cannot fit, so the same tree goes into a sheet: a Drawer holding a
    SidebarNavigation. Drawer owns the open state through its trigger, so this component takes
    no open/onOpenChange of its own. mobile="none" hands the small-screen nav to your app. */}
<HeaderNavigation items={items} activeHref="/settings/billing" logo={<AcmeLogo />} logoHref="/" mobile="sheet" />`;

const DISABLED_CODE = `const items = [
  { label: "Settings", href: "/settings", items: [
    { label: "Profile", href: "/settings/profile" },
    // A disabled row renders as an inert button — no href, faded, and it never fires onNavigate.
    { label: "Audit log", href: "/settings/audit", disabled: true },
  ] },
];

<HeaderNavigation items={items} activeHref="/settings/profile" />`;

const MATRIX_CODE = `<HeaderNavigation items={items} activeHref="/settings/billing" />

<HeaderNavigation items={items} activeHref="/settings/billing" secondary="tabs" />

<HeaderNavigation items={items} activeHref="/settings/billing" secondary="none" />

<HeaderNavigation items={items} activeHref="/settings/billing" align="center" />`;

const STATES_CODE = `{/* No props involved — these are the built-in states. Hover the rows and Tab through them. */}
<HeaderNavigation items={items} activeHref="/settings/profile" />`;

const DIVIDER_CODE = `<HeaderNavigation items={items} activeHref="/dashboard" />

<HeaderNavigation items={items} activeHref="/dashboard" dividers="none" />`;

const SLOTS_CODE = `const items = [
  { label: "Dashboard", href: "/dashboard", leading: <HomeIcon /> },
  { label: "Members", href: "/members", trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
  { label: "Invoices", href: "/invoices", leading: <FileIcon />, trailing: <Indicator size="sm" color="warning" /> },
];

<HeaderNavigation items={items} activeHref="/members" />`;

const SLOT_ITEMS: NavLink[] = [
  { label: "Dashboard", href: "/dashboard", leading: <HomeIcon /> },
  {
    label: "Members",
    href: "/members",
    trailing: (
      <Badge seamless shape="pill" size="sm">
        8
      </Badge>
    ),
  },
  { label: "Invoices", href: "/invoices", leading: <FileIcon />, trailing: <Indicator size="sm" color="warning" /> },
];

const MATRIX: ReadonlyArray<{ label: string; secondary: HeaderNavigationSecondary; align: HeaderNavigationAlign }> = [
  { label: 'secondary="buttons" (default)', secondary: "buttons", align: "start" },
  { label: 'secondary="tabs"', secondary: "tabs", align: "start" },
  { label: 'secondary="none"', secondary: "none", align: "start" },
  { label: 'align="center"', secondary: "buttons", align: "center" },
];

/* ============================================================================ */
/*  page                                                                        */
/* ============================================================================ */

const HEADER_NAVIGATION_LABELS_NOTE =
  "Two strings: the mobile hamburger's accessible name, and the brand lockup's — the most-clicked control on the page, and until recently a hand-written anchor that neither this seam nor the router provider reached.";

const HEADER_NAVIGATION_LABELS_CODE = `import { HeaderNavigation, JenosizeUIProvider } from "jenosize-ui";

<JenosizeUIProvider labels={{ headerNavigation: { openNavigation: "เปิดเมนู", homepage: "หน้าแรก" } }}>
  {children}
</JenosizeUIProvider>

{/* Set \`link\` on the same provider: the brand lockup and every row render an href, so in a
    client-routed app a bare anchor there is a FULL document navigation. */}
<JenosizeUIProvider link={Link} labels={{ headerNavigation: { homepage: "หน้าแรก" } }}>
  <HeaderNavigation items={items} brand={{ logo, name: "Acme", href: "/" }} />
</JenosizeUIProvider>`;

export function HeaderNavigationPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="HeaderNavigation"
        description="The app's primary navigation bar — the horizontal sibling of SidebarNavigation, sharing its item model and its longest-prefix active matching. One `items` tree renders the bar, the second tier, and the mobile sheet."
        importLine={'import { HeaderNavigation } from "jenosize-ui"'}
      />

      <HeaderPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="The four layouts the reference ships are not four components — they are prop combinations of this one." />

      <ExampleBlock
        hero
        title="Dual-tier — the second bar comes from the data"
        description="The route is under Settings, so Settings' own children become the second tier. No second prop and no second array: the tier is derived from whichever top-level item the route falls under, which is also what keeps the two bars in sync when the route changes."
        code={DUAL_CODE}
      >
        <Stage>
          <HeaderNavigation
            items={ITEMS}
            activeHref="/settings/billing"
            logo={<Logo />}
            logoHref="/"
            actions={<Avatar size="sm" name="Olivia Rhye" />}
            secondaryActions={<Input size="sm" leading={<SearchIcon />} placeholder="Search" aria-label="Search" className="w-56" />}
          />
          <PageBody lines={1} />
        </Stage>
      </ExampleBlock>

      <ExampleBlock
        title="Simple — one tier"
        description="The current item has no children, so there is no second bar to draw. Same component, same props: the tier appears and disappears with the data."
        code={SIMPLE_CODE}
      >
        <Stage>
          <HeaderNavigation
            items={ITEMS}
            activeHref="/dashboard"
            logo={<Logo />}
            logoHref="/"
            actions={
              <>
                <ButtonUtility variant="tertiary" icon={<SearchIcon />} tooltip="Search" tooltipSide="bottom" />
                <Avatar size="sm" name="Olivia Rhye" />
              </>
            }
          />
          <PageBody lines={1} />
        </Stage>
      </ExampleBlock>

      <ExampleBlock
        title="Tabs tier"
        description={
          'secondary="tabs" renders the same rows as an underline Tabs strip in its panel-less mode. Prefer the default "buttons" for real navigation — a role="tablist" promises to control panel visibility that your router owns — and reach for this when the design calls for the strip.'
        }
        code={TABS_CODE}
      >
        <Stage>
          <HeaderNavigation items={ITEMS} activeHref="/reports/funnels" logo={<Logo />} logoHref="/" secondary="tabs" />
          <PageBody lines={1} />
        </Stage>
      </ExampleBlock>

      <ExampleBlock
        title="Centered"
        description={
          'align="center" shares the free space either side of the nav so the logo and the actions balance it. With no actions passed (second stage), the component holds the centre itself rather than letting the nav drift right.'
        }
        code={CENTERED_CODE}
      >
        <div className="flex w-full flex-col gap-6">
          <Stage>
            <HeaderNavigation
              items={ITEMS}
              activeHref="/dashboard"
              logo={<Logo />}
              logoHref="/"
              align="center"
              actions={<Avatar size="sm" name="Olivia Rhye" />}
            />
          </Stage>
          <Stage>
            <HeaderNavigation items={ITEMS} activeHref="/dashboard" logo={<Logo />} logoHref="/" align="center" />
          </Stage>
        </div>
      </ExampleBlock>

      {/* ============================ BEHAVIOURAL ======================================= */}
      <Category
        title="Under real-world conditions"
        description="What a layout grid never shows: how the current row is chosen from a route the menu has never heard of, what a crowded bar does, where the small-screen nav goes, and how two pinned tiers stack."
      />

      <ExampleBlock
        title="Route matching — prefix by default, longest match wins"
        description={
          'A menu lists sections; a router reports the exact URL. So matching is prefix-based and the longest href wins: /settings/billing lights the tier-2 Billing row AND keeps tier-1 Settings marked. A row opts out with match: "exact". The third stage shows a disabled row being matched — it takes the mark but stays inert.'
        }
        code={MATCHING_CODE}
      >
        <div className="flex w-full flex-col gap-6">
          {(["/reports", "/reports/funnels", "/settings/audit"] as const).map((route) => (
            <div key={route} className="flex flex-col gap-2">
              <span className="font-mono text-sm text-tertiary">{route}</span>
              <Stage>
                <HeaderNavigation items={ITEMS} activeHref={route} logo={<Logo />} logoHref="/" />
              </Stage>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="A crowded bar scrolls — it never wraps"
        description="Wrapping would change the header's height under the app, so a nav wider than its space scrolls sideways instead and every chip keeps its label whole. Drag the row below."
        code={OVERFLOW_CODE}
      >
        <Stage className="max-w-2xl">
          <HeaderNavigation items={MANY_ITEMS} activeHref="/webhooks" logo={<Logo />} logoHref="/" />
        </Stage>
      </ExampleBlock>

      <ExampleBlock
        title="Sticky — the header, and the tier under it"
        description="`sticky` pins the bar at z-20, above the z-4 a pinned Tabs strip takes, so app chrome always wins against content pinning inside it. When a tabs tier is showing, the header hands the strip its own height through --tabs-sticky-top so the two dock as a stack instead of on top of each other. Scroll the box."
        code={STICKY_CODE}
      >
        <Card variant="outlined" padding="none" className="h-80 w-full">
          <div className="h-full overflow-y-auto rounded-[inherit]">
            <HeaderNavigation items={ITEMS} activeHref="/reports/funnels" logo={<Logo />} logoHref="/" secondary="tabs" sticky />
            <PageBody lines={8} />
          </div>
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Below lg — the sheet"
        description="The chip row cannot fit a phone, so the same tree goes into a Drawer holding a SidebarNavigation — which is where a column's shapes come back: a row with children is a disclosure there, not a link with a second tier. Drawer owns the open state through its trigger, so this component exposes no open/onOpenChange; mobile='none' hands the small-screen nav to your app entirely. Tailwind's breakpoints are VIEWPORT-based, so narrow the window under 1024px to see the hamburger — a narrow stage on a wide screen cannot show it."
        code={MOBILE_CODE}
      >
        <Stage>
          <HeaderNavigation items={ITEMS} activeHref="/settings/billing" logo={<Logo />} logoHref="/" />
          <PageBody lines={1} />
        </Stage>
      </ExampleBlock>

      <ExampleBlock
        title="A disabled row"
        description="It renders as an inert button rather than a link — faded, non-navigating, and it never fires onNavigate. Still reachable by keyboard, so its label has to say why it is there."
        code={DISABLED_CODE}
      >
        <Stage>
          <HeaderNavigation items={ITEMS} activeHref="/settings/profile" logo={<Logo />} logoHref="/" />
        </Stage>
      </ExampleBlock>

      {/* =============================== REFERENCE ====================================== */}
      <Category title="Reference" description="Every axis, in one place. Toggle each block to dark — all of it is owed in both themes." />

      <ExampleBlock
        title="Second tier × align"
        description="secondary (buttons · tabs · none) against align (start · center). The tier only appears when the current item has children, so every stage below sits on a route under Settings."
        code={MATRIX_CODE}
      >
        <div className="flex w-full flex-col gap-8">
          {MATRIX.map((cfg) => (
            <div key={cfg.label} className="flex flex-col gap-2">
              <span className="text-sm font-medium text-tertiary">{cfg.label}</span>
              <Stage>
                <HeaderNavigation items={ITEMS} activeHref="/settings/billing" logo={<Logo />} logoHref="/" secondary={cfg.secondary} align={cfg.align} />
              </Stage>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Row states — current · idle · hover · focus · disabled"
        description="The current row takes the brand-soft fill with a semibold label (the house accent, where the reference uses a neutral gray — a 1-step gray move is nearly invisible in dark mode). Idle rows are font-medium and wash on hover with the translucent ghost role, so they step off whatever surface the header sits on. Focus is an outset 2px ring; a disabled row keeps its colour and fades."
        code={STATES_CODE}
      >
        <Stage>
          <HeaderNavigation items={ITEMS} activeHref="/settings/profile" logo={<Logo />} logoHref="/" />
        </Stage>
      </ExampleBlock>

      <ExampleBlock
        title="Divider"
        description="The bottom hairline, on by default. Drop it when the header sits on a colored hero or a surface that supplies its own edge."
        code={DIVIDER_CODE}
      >
        <div className="flex w-full flex-col gap-8">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">dividers="line" (default)</span>
            <Stage>
              <HeaderNavigation items={ITEMS} activeHref="/dashboard" logo={<Logo />} logoHref="/" />
            </Stage>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-tertiary">dividers=&quot;none&quot;</span>
            <Stage>
              <HeaderNavigation items={ITEMS} activeHref="/dashboard" logo={<Logo />} logoHref="/" dividers="none" />
            </Stage>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Slots — leading, trailing, and the count chip"
        description="Per row: a leading icon and a free-form trailing node. A seamless Badge inherits the row's colour, so the count tracks the current state on its own; an Indicator hides itself. Neither is aria-hidden-ed by the slot — a count is real information and joins the row's accessible name."
        code={SLOTS_CODE}
      >
        <Stage>
          <HeaderNavigation items={SLOT_ITEMS} activeHref="/members" logo={<Logo />} logoHref="/" />
        </Stage>
      </ExampleBlock>
      <LabelsBlock note={HEADER_NAVIGATION_LABELS_NOTE} code={HEADER_NAVIGATION_LABELS_CODE} />
    </div>
  );
}
