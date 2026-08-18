import * as React from "react";

import {
  Card,
  cn,
  Avatar,
  AvatarLabelGroup,
  Badge,
  ButtonUtility,
  Drawer,
  Indicator,
  Input,
  SidebarNavigation,
  SidebarProvider,
  SidebarTrigger,
  type SidebarNavigationAccent,
  type NavActionReveal,
  type SidebarNavigationGuide,
  type NavItem,
  type NavLink,
} from "../../src";
import {
  BarChartIcon,
  BellIcon,
  CopyIcon,
  CreditCardIcon,
  EllipsisIcon,
  FileIcon,
  FileCheckIcon,
  FolderIcon,
  HexagonIcon,
  HomeIcon,
  InboxIcon,
  LifeBuoyIcon,
  ExternalLinkIcon,
  MenuIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  TrashIcon,
  UserPlusIcon,
  UsersIcon,
} from "../../src/entries/icons";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** A framed stand-in for the page beside the nav, so a story reads as a real app
 *  shell rather than a floating column.
 *
 *  `height` is per-story on purpose: the default 420px deliberately forces the
 *  overflow story to scroll, but a story showing a full menu needs room for every
 *  row — a frame that clips mid-row reads as a bug rather than as a scroll region. */
function AppFrame({ children, note, height = 420 }: { children: React.ReactNode; note: string; height?: number }) {
  return (
    <Card variant="outlined" padding="none" className="flex w-full overflow-hidden" style={{ height }}>
      {children}
      {/* `min-w-0` + `wrap-anywhere`: several notes print the current route, and a path
          like /employee/contracts/drafts is one unbreakable token. A flex item defaults
          to `min-width: auto`, so that token would demand its own width from the row —
          which is exactly the squeeze a real app shell puts on a sidebar. The nav now
          refuses it (`shrink-0`), so the page stand-in has to absorb it by wrapping.
          `wrap-anywhere`, not `break-words`: only the former shrinks the paragraph's
          own min-content width, which is what a centred flex child is sized from. */}
      <div className="flex min-w-0 flex-1 items-center justify-center border-l border-secondary bg-secondary p-6">
        <p className="max-w-[26ch] text-center text-sm wrap-anywhere text-tertiary">{note}</p>
      </div>
    </Card>
  );
}

/** The demo's own router.
 *
 *  A row is a REAL `<a href>` — that is the point of the component, and it is what
 *  makes middle-click, "copy link", and progressive enhancement work in an app. But
 *  this page is one route in a hash-router playground: letting a click through would
 *  leave the docs for `/inbox` and take the whole demo with it.
 *
 *  So each story keeps its own `activeHref` in state and treats `onNavigate` as the
 *  route change — which is exactly what a real router does, minus the page load. The
 *  snippets keep showing `activeHref={pathname}`, because that IS the real-app wiring. */
function useDemoRoute(initial: string) {
  const [route, setRoute] = React.useState(initial);

  const onNavigate = React.useCallback((item: NavLink, event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault();
    // A row with no `href` (a sign-out, a modal opener) is not a destination — it
    // has nothing to become current, so the demo route stays where it was.
    if (item.href) setRoute(item.href);
  }, []);

  return { route, setRoute, onNavigate };
}

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[420px] items-stretch", stageClassName)} {...props} />;
}

/* ------------------------------------------------------------ kitchen sink */

type SinkState = {
  collapsed: boolean;
  activeHref: string;
  accent: SidebarNavigationAccent;
  guide: SidebarNavigationGuide;
  icons: boolean;
  counts: boolean;
  groups: boolean;
  // One control, not a boolean + an enum: "does the row have an action" and "when
  // is it visible" are the same question here, and `none` names the off state.
  action: "none" | NavActionReveal;
  loading: boolean;
  brand: boolean;
  header: boolean;
  footer: boolean;
};

const ACCENTS = [
  { value: "brand", label: "brand" },
  { value: "neutral", label: "neutral" },
] satisfies { value: SidebarNavigationAccent; label: string }[];

const GUIDES = [
  { value: "line", label: "line (default)" },
  { value: "dot", label: "dot" },
  { value: "none", label: "none" },
] satisfies { value: SidebarNavigationGuide; label: string }[];

const SINK_ACTIONS = [
  { value: "none", label: "none" },
  { value: "hover", label: "hover (default)" },
  { value: "always", label: "always" },
] satisfies { value: "none" | NavActionReveal; label: string }[];

const ROUTES = [
  { value: "/", label: "/" },
  { value: "/employee", label: "/employee" },
  { value: "/employee/create", label: "/employee/create" },
  { value: "/employees-archive", label: "/employees-archive" },
  { value: "/settings", label: "/settings" },
];

function sinkItems(s: SinkState): NavItem[] {
  // Typed as links (not items) so they can also be nested under a group, whose
  // `items` are rows only — a separator inside a titled cluster is meaningless.
  const rows: NavLink[] = [
    { label: "Dashboard", href: "/", match: "exact", leading: s.icons ? <HomeIcon /> : undefined },
    {
      label: "Employee",
      href: "/employee",
      leading: s.icons ? <UsersIcon /> : undefined,
      trailing: s.counts ? (
        <Badge seamless shape="pill" size="sm">
          12
        </Badge>
      ) : undefined,
      action: s.action === "none" ? undefined : { label: "Add employee", icon: <UserPlusIcon />, onClick: () => {}, reveal: s.action },
      items: [
        { label: "All employees", href: "/employee", leading: s.icons ? <UsersIcon /> : undefined },
        { label: "Create", href: "/employee/create", leading: s.icons ? <UserPlusIcon /> : undefined },
      ],
    },
    { label: "Employees archive", href: "/employees-archive", leading: s.icons ? <FolderIcon /> : undefined },
  ];

  if (!s.groups) {
    return [...rows, { separator: true }, { label: "Settings", href: "/settings", leading: s.icons ? <SettingsIcon /> : undefined }];
  }
  return [
    { group: "Workspace", items: rows },
    { group: "Account", items: [{ label: "Settings", href: "/settings", leading: s.icons ? <SettingsIcon /> : undefined }] },
  ];
}

/* A 280px search field and a name+email card do not fit a 64px rail, so the SLOT
 * swaps them for rail-sized equivalents — exactly what Untitled UI's slim sidebar
 * does (minimal logo, bare avatar). `header` and `footer` take a FUNCTION of the
 * collapsed state for precisely this; passing a static node still clips rather
 * than bleeds, but clipped chrome is still broken chrome.
 *
 * The logo lockup is NOT one of these: `brand` knows to drop its own wordmark. */
const sinkHeader = ({ collapsed }: { collapsed: boolean }) =>
  collapsed ? (
    <ButtonUtility icon={<SearchIcon />} tooltip="Search" />
  ) : (
    <Input
      size="sm"
      aria-label="Search"
      placeholder="Search"
      leading={<SearchIcon />}
      trailing={
        <Badge variant="outline" size="sm" className="pointer-events-none">
          ⌘K
        </Badge>
      }
    />
  );

const sinkFooter = ({ collapsed }: { collapsed: boolean }) =>
  collapsed ? <Avatar size="sm" name="Olivia Rhye" /> : <AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />;

const SINK_BRAND = { logo: <HexagonIcon className="text-fg-brand-secondary" />, name: "Acme Platform", href: "/" };

function buildSinkCode(s: SinkState): string {
  const icon = (name: string) => (s.icons ? ` leading={<${name} />}` : "");
  const count = s.counts ? ` trailing={<Badge seamless shape="pill" size="sm">12</Badge>}` : "";

  // `hover` is the default, so it only appears in the code when `always` is in play.
  const reveal = s.action === "always" ? `, reveal: "always"` : "";
  const action = s.action === "none" ? "" : `\n    action: { label: "Add employee", icon: <UserPlusIcon />, onClick: () => {}${reveal} },`;

  const rows = `  { label: "Dashboard", href: "/", match: "exact"${icon("Home")} },
  {
    label: "Employee",
    href: "/employee",${icon("Users")}${count}${action}
    items: [
      { label: "All employees", href: "/employee"${icon("Users")} },
      { label: "Create", href: "/employee/create"${icon("UserPlus")} },
    ],
  },
  { label: "Employees archive", href: "/employees-archive"${icon("Folder")} },`;

  const items = s.groups
    ? `items={[
  { group: "Workspace", items: [
${rows
  .split("\n")
  .map((l) => `  ${l}`)
  .join("\n")}
  ] },
  { group: "Account", items: [{ label: "Settings", href: "/settings"${icon("Settings")} }] },
]}`
    : `items={[
${rows}
  { separator: true },
  { label: "Settings", href: "/settings"${icon("Settings")} },
]}`;

  const props = [
    `  aria-label="Main"`,
    `  activeHref="${s.activeHref}"`,
    // `accent="brand"` is the default, so it only appears in the code when it is NOT in play.
    s.accent === "neutral" ? `  accent="neutral"` : null,
    s.guide === "line" ? null : `  guide="${s.guide}"`,
    s.collapsed ? `  collapsed` : null,
    s.loading ? `  loading` : null,
    // `brand` needs no collapsed variant — dropping the wordmark at 64px is the prop's whole job.
    s.brand ? `  brand={{ logo: <HexagonIcon className="text-fg-brand-secondary" />, name: "Acme Platform", href: "/" }}` : null,
    // The render-fn form, serialized from the SAME helpers the preview renders — so what a reader
    // copies is the API, not a snapshot of one collapsed state.
    s.header
      ? `  header={({ collapsed }) =>
    collapsed ? (
      <ButtonUtility icon={<SearchIcon />} tooltip="Search" />
    ) : (
      <Input size="sm" aria-label="Search" placeholder="Search" leading={<SearchIcon />} trailing={<Badge variant="outline" size="sm">⌘K</Badge>} />
    )
  }`
      : null,
    s.footer
      ? `  footer={({ collapsed }) =>
    collapsed ? <Avatar size="sm" name="Olivia Rhye" /> : <AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />
  }`
      : null,
    items
      .split("\n")
      .map((l) => `  ${l}`)
      .join("\n"),
  ].filter(Boolean);

  return `<SidebarNavigation\n${props.join("\n")}\n/>`;
}

function KitchenSink() {
  const [s, setS] = React.useState<SinkState>({
    collapsed: false,
    activeHref: "/employee/create",
    accent: "brand",
    guide: "line",
    icons: true,
    counts: true,
    groups: false,
    action: "hover",
    loading: false,
    brand: true,
    header: true,
    footer: true,
  });
  const set = <K extends keyof SinkState>(key: K, value: SinkState[K]) => setS((prev) => ({ ...prev, [key]: value }));

  return (
    <StoryPlayground
      title="Playground"
      description="Every prop on one column. Change activeHref to /employee/create — the Employee row stays current and auto-expands even though the route matches no row exactly. Hover the Employee row for its action, or set action=always to pin it down."
      preview={
        <AppFrame note="Page content sits here.">
          <SidebarNavigation
            aria-label="Main"
            items={sinkItems(s)}
            activeHref={s.activeHref}
            // Clicking a row moves the demo route — the same state the activeHref
            // control writes, so the preview, the control, and the code stay in sync.
            onNavigate={(item, event) => {
              event.preventDefault();
              if (item.href) set("activeHref", item.href);
            }}
            accent={s.accent}
            guide={s.guide}
            collapsed={s.collapsed}
            loading={s.loading}
            brand={s.brand ? SINK_BRAND : undefined}
            header={s.header ? sinkHeader : undefined}
            footer={s.footer ? sinkFooter : undefined}
          />
        </AppFrame>
      }
      controls={
        <>
          <ControlSelect label="Active href" value={s.activeHref} options={ROUTES} onChange={(v) => set("activeHref", v)} />
          <ControlSelect label="Accent" value={s.accent} options={ACCENTS} onChange={(v) => set("accent", v)} />
          <ControlSelect label="Guide" value={s.guide} options={GUIDES} onChange={(v) => set("guide", v)} />
          <ControlToggle label="Collapsed" checked={s.collapsed} onChange={(v) => set("collapsed", v)} />
          <ControlToggle label="Loading" checked={s.loading} onChange={(v) => set("loading", v)} />
          <ControlToggle label="Groups" checked={s.groups} onChange={(v) => set("groups", v)} />
          <ControlToggle label="Icons" checked={s.icons} onChange={(v) => set("icons", v)} />
          <ControlToggle label="Counts" checked={s.counts} onChange={(v) => set("counts", v)} />
          <ControlSelect label="Action" value={s.action} options={SINK_ACTIONS} onChange={(v) => set("action", v)} />
          <ControlToggle label="Brand" checked={s.brand} onChange={(v) => set("brand", v)} />
          <ControlToggle label="Header" checked={s.header} onChange={(v) => set("header", v)} />
          <ControlToggle label="Footer" checked={s.footer} onChange={(v) => set("footer", v)} />
        </>
      }
      footer={<CodeBlock code={buildSinkCode(s)} />}
    />
  );
}

/* ------------------------------------------------- story: nesting + trail */

const DEEP_ROUTES = [
  { value: "/employee", label: "/employee" },
  { value: "/employee/contracts", label: "/employee/contracts" },
  { value: "/employee/contracts/signed", label: "/employee/contracts/signed" },
  { value: "/employee/contracts/signed/2026-Q1", label: "…/signed/2026-Q1" },
  { value: "/reports", label: "/reports" },
];

const buildDeepCode = (guide: SidebarNavigationGuide) => `{/* items nests as deep as the app does — a child is just another row
    that may own rows. Every ANCESTOR of the current row auto-expands;
    only the current row itself gets aria-current. */}
<SidebarNavigation
  aria-label="Main"
  activeHref={pathname}${guide === "line" ? "" : `\n  guide="${guide}"`}
  items={[
    { label: "Dashboard", href: "/", match: "exact", leading: <HomeIcon /> },
    {
      label: "Employee",
      href: "/employee",
      leading: <UsersIcon />,
      items: [
        { label: "All employees", href: "/employee", leading: <UsersIcon /> },
        {
          label: "Contracts",
          href: "/employee/contracts",
          leading: <FolderIcon />,
          items: [
            { label: "Drafts", href: "/employee/contracts/drafts", leading: <FileIcon /> },
            { label: "Signed", href: "/employee/contracts/signed", leading: <FileCheckIcon /> },
          ],
        },
      ],
    },
    { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
  ]}
/>`;

const DEEP_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", match: "exact", leading: <HomeIcon /> },
  {
    label: "Employee",
    href: "/employee",
    leading: <UsersIcon />,
    items: [
      { label: "All employees", href: "/employee", leading: <UsersIcon /> },
      {
        label: "Contracts",
        href: "/employee/contracts",
        leading: <FolderIcon />,
        items: [
          { label: "Drafts", href: "/employee/contracts/drafts", leading: <FileIcon /> },
          { label: "Signed", href: "/employee/contracts/signed", leading: <FileCheckIcon /> },
        ],
      },
    ],
  },
  { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
];

function NestedStory() {
  const { route, setRoute, onNavigate } = useDemoRoute("/employee/contracts/signed");
  const [guide, setGuide] = React.useState<SidebarNavigationGuide>("line");

  return (
    <StoryPlayground
      title="Nesting goes as deep as the app does"
      description="Rows nest recursively — a child is just a row that may own rows. Each level indents one icon column and marks the gutter beside it, so depth is readable without counting pixels. Switch guide to see the three marks: a continuous line, a dot per nested row, or nothing but the indent — all on the same axis, so no row moves. Then walk the routes: every ancestor of the current row expands and takes the accent colour — but never the fill, which stays exclusive to the one row you are actually on. Collapse a section and its header takes the fill back, since it is then the only thing that can say you are in there."
      preview={
        <AppFrame note={`Route: ${route}`} height={520}>
          <SidebarNavigation aria-label="Main" activeHref={route} onNavigate={onNavigate} guide={guide} items={DEEP_ITEMS} />
        </AppFrame>
      }
      controls={
        <>
          <ControlSelect label="Current route" value={route} options={DEEP_ROUTES} onChange={setRoute} />
          <ControlSelect label="Guide" value={guide} options={GUIDES} onChange={setGuide} />
        </>
      }
      footer={<CodeBlock code={buildDeepCode(guide)} />}
    />
  );
}

/* --------------------------------------------- story: provider + triggers */

const PROVIDER_CODE = `import { readSidebarState } from "jenosize-ui/sidebar-state";

{/* Collapse state lives in the provider, so ANY control can drive it — a header
    button, the built-in edge handle, or ⌘B. \`state\` is what makes the choice
    survive a reload: it is a COOKIE, so a server-rendered app reads it in the
    layout (\`readSidebarState(await cookies(), …)\`) and the very first paint is
    already the right rail. collapseBelow="md" collapses on a phone without the
    sidebar owning a breakpoint. */}
<SidebarProvider state={readSidebarState(document.cookie, { key: "app-sidebar" })} collapseBelow="md">
  <div className="flex h-full">
    {/* toggle — the built-in handle on the sidebar's trailing edge */}
    <SidebarNavigation
      toggle
      aria-label="Main"
      activeHref="/inbox"
      items={[
        { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
        { label: "Inbox", href: "/inbox", leading: <InboxIcon />, trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
        { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
      ]}
    />

    <main>
      {/* SidebarTrigger — the external one, anywhere inside the provider */}
      <SidebarTrigger />
      {children}
    </main>
  </div>
</SidebarProvider>`;

const PROVIDER_ITEMS: NavItem[] = [
  { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
  {
    label: "Inbox",
    href: "/inbox",
    leading: <InboxIcon />,
    trailing: (
      <Badge seamless shape="pill" size="sm">
        8
      </Badge>
    ),
  },
  {
    label: "Employee",
    href: "/employee",
    leading: <UsersIcon />,
    items: [
      { label: "All employees", href: "/employee", leading: <UsersIcon /> },
      { label: "Create", href: "/employee/create", leading: <UserPlusIcon /> },
    ],
  },
  { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
];

const ROUTING_CODE = `// Once, at the app root — every jenosize-ui component that renders an href follows it:
// SidebarNavigation, HeaderNavigation, Breadcrumb, DropdownMenu, Toast, Callout, Table.
import { JenosizeUIProvider } from "jenosize-ui/provider";
import Link from "next/link";

// \`link\` takes the COMPONENT — next/link and react-router's Link are both forwardRef
// objects, so the library renders yours with createElement rather than calling it.
// React Router names the destination \`to\`, and its wrapper must forward the rest:
//   link={({ href, ...rest }) => <Link to={href} {...rest} />}
<JenosizeUIProvider link={Link}>
  <SidebarNavigation
    aria-label="Main"
    activeHref={pathname}
    items={[
      { label: "Inbox", href: "/inbox" },
      { label: "Members", href: "/members" },
      // Per row, when one destination needs different treatment. Wins over the provider.
      { label: "Docs", href: "/docs", render: <Link href="/docs" prefetch={false} /> },
      // NOT routed, provider or not: a new tab is a fresh document, and a scheme is not a route.
      { label: "Status", href: "https://status.example.com", trailing: <ExternalLinkIcon /> },
    ]}
  />
</JenosizeUIProvider>;`;

/** The one story with nothing to look at: routing is invisible until it is wrong. */
function RoutingStory() {
  return (
    <ExampleBlock
      title="Routing — one line, or every click is a full page load"
      description="Rows are real <a href> elements, so in a client-routed app every click re-downloads the bundle, re-mounts React and resets the shell — including this rail's own scroll position, which is why a 34-row menu snaps back to the top on every navigation. Tell the library what a link is and the whole library follows, not just this component. A row's own `render` wins over the provider; a new tab or a scheme (https:, mailto:, tel:) stays a plain <a>, because React Router would resolve those as a PATH."
      code={ROUTING_CODE}
    >
      <Card variant="subtle" className="w-full">
        <p className="text-sm text-tertiary">
          Nothing to preview — the DOM element changes, not the pixels. Flip to <code className="text-primary">Code</code>. Full rules:{" "}
          <code className="text-primary">docs/link-policy.md</code>.
        </p>
      </Card>
    </ExampleBlock>
  );
}

function ProviderStory() {
  const { route, onNavigate } = useDemoRoute("/inbox");

  return (
    <ExampleBlock
      title="Collapse from anywhere"
      description="Three ways to drive one state: the built-in handle on the sidebar's trailing edge, the external <SidebarTrigger /> in the page header, and ⌘B. Watch the width animate, and note the rail marks a row that owns a submenu with a caret so a parent isn't indistinguishable from a leaf."
      code={PROVIDER_CODE}
    >
      <SidebarProvider>
        <Card variant="outlined" padding="none" className="flex h-[420px] w-full overflow-hidden">
          <SidebarNavigation toggle aria-label="Main" activeHref={route} onNavigate={onNavigate} items={PROVIDER_ITEMS} />
          <div className="flex flex-1 flex-col border-l border-secondary bg-secondary">
            <div className="flex items-center gap-2 border-b border-secondary px-3 py-2">
              <SidebarTrigger />
              <span className="text-sm font-semibold text-primary">{route}</span>
            </div>
            <div className="flex flex-1 items-center justify-center p-6">
              <p className="max-w-[30ch] text-center text-sm text-tertiary">
                Toggle with the header button, the edge handle, or{" "}
                <Badge variant="outline" size="sm" className="pointer-events-none">
                  ⌘B
                </Badge>
                .
              </p>
            </div>
          </div>
        </Card>
      </SidebarProvider>
    </ExampleBlock>
  );
}

/* -------------------------------------------------------- story: actions */

const buildActionsCode = (reveal: NavActionReveal) => {
  // `hover` is the default, so it only appears in the code when `always` is in play.
  const r = reveal === "always" ? `, reveal: "always"` : "";
  return `{/* action — the control at a row's trailing edge.
    It is a SIBLING of the row, not a child: a <button> inside an <a>
    is invalid HTML and one of the two activations gets dropped.

    With onClick it is a plain button; with items it becomes a
    DropdownMenu trigger. Either way it stays visible while focused,
    so it is reachable by keyboard and not just by mouse.

    reveal decides whether it waits for a hover ("hover", the default)
    or is always down ("always" — for a nav whose actions are the
    point, or a touch surface where there is no hover). It is per
    action, so one menu can pin the "+" and keep the "⋯" quiet.

    The menu rows are full DropdownMenu items — leading icon, trailing
    node, shortcut hint, destructive tone, and onClick OR href. (The
    action itself takes onClick only; a row that navigates is the row,
    not a control pinned to its edge.) */}
<SidebarNavigation
  aria-label="Main"
  activeHref="/projects/apollo"
  items={[
    {
      label: "Projects",
      href: "/projects",
      leading: <FolderIcon />,
      action: { label: "New project", icon: <PlusIcon />, onClick: () => {}${r} },
      items: [
        {
          label: "Apollo",
          href: "/projects/apollo",
          leading: <FileIcon />,
          action: {
            label: "Project options",
            icon: <EllipsisIcon />,
            items: [
              { label: "Rename", leading: <PencilIcon />, shortcut: "⌘R", onClick: () => {} },
              { label: "Duplicate", leading: <CopyIcon />, shortcut: "⌘D", onClick: () => {} },
              { label: "Open in new tab", leading: <ExternalLinkIcon />, href: "/projects/apollo" },
              { separator: true },
              {
                label: "Members",
                leading: <UsersIcon />,
                trailing: <Badge seamless shape="pill" size="sm">4</Badge>,
                onClick: () => {},
              },
              { separator: true },
              { label: "Delete", leading: <TrashIcon />, variant: "destructive", onClick: () => {} },
            ],
          },
        },
        { label: "Borealis", href: "/projects/borealis", leading: <FileIcon /> },
      ],
    },
  ]}
/>`;
};

// `reveal` rides on the "+" only, so both modes are visible in ONE preview: the
// section's create button can be pinned while the row-level "⋯" stays quiet.
const actionItems = (reveal: NavActionReveal): NavItem[] => [
  {
    label: "Projects",
    href: "/projects",
    leading: <FolderIcon />,
    action: { label: "New project", icon: <PlusIcon />, onClick: () => {}, reveal },
    items: [
      {
        label: "Apollo",
        href: "/projects/apollo",
        leading: <FileIcon />,
        action: {
          label: "Project options",
          icon: <EllipsisIcon />,
          items: [
            { label: "Rename", leading: <PencilIcon />, shortcut: "⌘R", onClick: () => {} },
            { label: "Duplicate", leading: <CopyIcon />, shortcut: "⌘D", onClick: () => {} },
            { label: "Open in new tab", leading: <ExternalLinkIcon />, href: "/projects/apollo" },
            { separator: true },
            {
              label: "Members",
              leading: <UsersIcon />,
              trailing: (
                <Badge seamless shape="pill" size="sm">
                  4
                </Badge>
              ),
              onClick: () => {},
            },
            { separator: true },
            { label: "Delete", leading: <TrashIcon />, variant: "destructive", onClick: () => {} },
          ],
        },
      },
      { label: "Borealis", href: "/projects/borealis", leading: <FileIcon /> },
    ],
  },
  { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
];

const REVEALS = [
  { value: "hover", label: "hover (default)" },
  { value: "always", label: "always" },
] satisfies { value: NavActionReveal; label: string }[];

function ActionsStory() {
  const { route, onNavigate } = useDemoRoute("/projects/apollo");
  const [reveal, setReveal] = React.useState<NavActionReveal>("hover");

  return (
    <StoryPlayground
      title="Row actions"
      description="Hover Projects for its “+”, and Apollo for its “⋯” menu. This is the interaction that separates a nav list from an app sidebar: you create and manage things where they live, instead of leaving to find a toolbar. Switch reveal to always and the “+” stays down — the row already reserves the slot, so nothing shifts; Apollo's “⋯” keeps waiting for a hover, because reveal is per action. The menu rows are full DropdownMenu items — leading icon, trailing chip, shortcut hint, destructive tone, and onClick or href."
      preview={
        <AppFrame note={reveal === "always" ? "The “+” is pinned; hover Apollo for its “⋯”." : "Hover a row to reveal its action."}>
          <SidebarNavigation aria-label="Main" activeHref={route} onNavigate={onNavigate} items={actionItems(reveal)} />
        </AppFrame>
      }
      controls={<ControlSelect label="Reveal" value={reveal} options={REVEALS} onChange={setReveal} />}
      footer={<CodeBlock code={buildActionsCode(reveal)} />}
    />
  );
}

/* --------------------------------------------- story: footer rows/loading */

const PINNED_CODE = `{/* footerItems — real rows, same recipe, pinned at the bottom. They
    compete for activeHref like any other row, so Support lights up at
    /support/tickets. A raw \`footer\` node could never do that.

    loading — placeholder bars while the menu is being fetched, so an
    async nav does not pop in from an empty column. */}
<SidebarNavigation
  aria-label="Main"
  loading={isLoading}
  activeHref="/support/tickets"
  items={[
    { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
    { label: "Inbox", href: "/inbox", leading: <InboxIcon />, trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
    { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
  ]}
  footerItems={[
    { label: "Support", href: "/support", leading: <LifeBuoyIcon /> },
    { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
  ]}
  footer={<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />}
/>`;

function PinnedStory() {
  const [loading, setLoading] = React.useState(false);
  const { route, onNavigate } = useDemoRoute("/support/tickets");

  return (
    <StoryPlayground
      title="Pinned rows, and the wait before them"
      description="Support and Settings belong at the bottom but are still destinations — footerItems renders them with the row recipe and enters them into route matching, which a raw footer node cannot do. Flip loading to see what the column shows while the menu is still in flight."
      preview={
        <AppFrame note={`Route: ${route}`} height={480}>
          <SidebarNavigation
            aria-label="Main"
            loading={loading}
            activeHref={route}
            onNavigate={onNavigate}
            items={[
              { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
              {
                label: "Inbox",
                href: "/inbox",
                leading: <InboxIcon />,
                trailing: (
                  <Badge seamless shape="pill" size="sm">
                    8
                  </Badge>
                ),
              },
              { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
            ]}
            footerItems={[
              { label: "Support", href: "/support", leading: <LifeBuoyIcon /> },
              { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
            ]}
            footer={<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />}
          />
        </AppFrame>
      }
      controls={<ControlToggle label="Loading" checked={loading} onChange={setLoading} />}
      footer={<CodeBlock code={PINNED_CODE} />}
    />
  );
}

/* ------------------------------------------------------- story: collapsed */

const COLLAPSED_CODE = `{/* collapsed — a 64px rail. A leaf keeps its label as a Tooltip;
    a row WITH children opens a DropdownMenu flyout to the right
    instead of expanding inline (there is no room to expand into). */}
<SidebarNavigation
  collapsed
  aria-label="Main"
  activeHref="/employee/create"
  items={[
    { label: "Dashboard", href: "/", match: "exact", leading: <HomeIcon /> },
    {
      label: "Employee",
      href: "/employee",
      leading: <UsersIcon />,
      items: [
        { label: "All employees", href: "/employee", leading: <UsersIcon /> },
        { label: "Create", href: "/employee/create", leading: <UserPlusIcon /> },
      ],
    },
    { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
    { separator: true },
    { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
  ]}
/>`;

function CollapsedStory() {
  const { route, onNavigate } = useDemoRoute("/employee/create");

  return (
    <ExampleBlock
      title="Collapsed — the icon rail"
      description="Hover a row for its label; click Employee to see the flyout — a child's own leading icon rides along into it, so a branch reads the same collapsed as expanded. The small caret marks a row that owns children — without it a parent and a leaf are the same 36px square and you'd have to click to find out. Nested branches come back as nested submenus, so the rail reaches the same depth the column does."
      code={COLLAPSED_CODE}
    >
      <AppFrame note="Page content gets the width back.">
        <SidebarNavigation
          collapsed
          aria-label="Main"
          activeHref={route}
          onNavigate={onNavigate}
          items={[
            { label: "Dashboard", href: "/", match: "exact", leading: <HomeIcon /> },
            {
              label: "Employee",
              href: "/employee",
              leading: <UsersIcon />,
              items: [
                { label: "All employees", href: "/employee", leading: <UsersIcon /> },
                { label: "Create", href: "/employee/create", leading: <UserPlusIcon /> },
              ],
            },
            { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
            { separator: true },
            { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
          ]}
        />
      </AppFrame>
    </ExampleBlock>
  );
}

/* ------------------------------------------------ story: full app shell */

const SHELL_CODE = `{/* The real thing: header, groups, counts, status, account footer.
    Every one of those is an existing component in a node slot —
    SidebarNavigation grows no showAccountCard/avatarRounded props of its own. */}
<SidebarNavigation
  aria-label="Main"
  activeHref="/inbox"
  header={<Input size="sm" aria-label="Search" placeholder="Search" leading={<SearchIcon />} trailing={<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>} />}
  footer={<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />}
  items={[
    {
      group: "Workspace",
      items: [
        { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
        { label: "Inbox", href: "/inbox", leading: <InboxIcon />, trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
        { label: "Documents", href: "/docs", leading: <FileIcon /> },
        { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
      ],
    },
    {
      group: "Account",
      items: [
        { label: "Billing", href: "/billing", leading: <CreditCardIcon /> },
        { label: "Notifications", href: "/alerts", leading: <BellIcon />, trailing: <Indicator color="error" /> },
        { label: "Support", href: "/support", leading: <LifeBuoyIcon /> },
        { label: "Settings", href: "/settings", leading: <SettingsIcon />, disabled: true },
      ],
    },
  ]}
/>`;

function ShellStory() {
  const { route, onNavigate } = useDemoRoute("/inbox");

  return (
    <ExampleBlock
      title="A real app shell"
      description="Groups with subheadings, an announced count chip, a status dot, a disabled row, plus search and account slots. The count is a seamless pill Badge — it inherits the row's color, and because a slot never aria-hides the caller's node it reads as “Inbox 8”."
      code={SHELL_CODE}
      hero
    >
      {/* Taller than the default frame: this story shows a FULL menu (2 groups, 8
          rows, header + footer), and it's the gallery hero — clipping the last row
          would make the library's headline image look broken. */}
      <AppFrame note="Page content sits here." height={560}>
        <SidebarNavigation
          aria-label="Main"
          activeHref={route}
          onNavigate={onNavigate}
          header={
            <Input
              size="sm"
              aria-label="Search"
              placeholder="Search"
              leading={<SearchIcon />}
              trailing={
                <Badge variant="outline" size="sm" className="pointer-events-none">
                  ⌘K
                </Badge>
              }
            />
          }
          footer={<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />}
          items={[
            {
              group: "Workspace",
              items: [
                { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
                {
                  label: "Inbox",
                  href: "/inbox",
                  leading: <InboxIcon />,
                  trailing: (
                    <Badge seamless shape="pill" size="sm">
                      8
                    </Badge>
                  ),
                },
                { label: "Documents", href: "/docs", leading: <FileIcon /> },
                { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
              ],
            },
            {
              group: "Account",
              items: [
                { label: "Billing", href: "/billing", leading: <CreditCardIcon /> },
                { label: "Notifications", href: "/alerts", leading: <BellIcon />, trailing: <Indicator color="error" /> },
                { label: "Support", href: "/support", leading: <LifeBuoyIcon /> },
                { label: "Settings", href: "/settings", leading: <SettingsIcon />, disabled: true },
              ],
            },
          ]}
        />
      </AppFrame>
    </ExampleBlock>
  );
}

/* ---------------------------------------------------------- story: mobile */

const MOBILE_CODE = `{/* Mobile is NOT the sidebar's job. Drawer owns the overlay,
    SidebarNavigation owns the nav — so neither hides itself at a breakpoint
    and both stay reusable. p-0 hands the panel padding to the nav,
    and size="fit" hands it the WIDTH: the panel shrinks to the
    sidebar's own w-70 (280px) instead of imposing a number on it.
    border-r-0 drops the nav's own right edge — the Drawer panel
    already draws one on the side facing the page. */}
<Drawer
  side="left"
  size="fit"
  showClose={false}
  aria-label="Navigation"
  trigger={<ButtonUtility icon={<MenuIcon />} tooltip="Open navigation" />}
  className="p-0 md:p-0"
>
  <SidebarNavigation
    aria-label="Main"
    activeHref="/inbox"
    className="border-r-0"
    footer={<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />}
    items={[
      { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
      { label: "Inbox", href: "/inbox", leading: <InboxIcon />, trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
      { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
      { separator: true },
      { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
    ]}
  />
</Drawer>`;

function MobileStory() {
  const { route, onNavigate } = useDemoRoute("/inbox");

  return (
    <ExampleBlock
      title="Mobile — composed with Drawer"
      description={`Tap the hamburger. The drawer brings the scrim, focus trap, Esc, and swipe-to-dismiss; the sidebar brings the nav. Neither component knows about a breakpoint, which is what keeps both reusable. size="fit" settles the last question — who owns the width — in the sidebar's favour: the panel shrinks to its w-70 (280px) rather than the drawer imposing a step of its own.`}
      code={MOBILE_CODE}
    >
      <Drawer
        side="left"
        size="fit"
        showClose={false}
        aria-label="Navigation"
        trigger={<ButtonUtility icon={<MenuIcon />} tooltip="Open navigation" />}
        className="p-0 md:p-0"
      >
        <SidebarNavigation
          aria-label="Main"
          activeHref={route}
          onNavigate={onNavigate}
          className="border-r-0"
          footer={<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />}
          items={[
            { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
            {
              label: "Inbox",
              href: "/inbox",
              leading: <InboxIcon />,
              trailing: (
                <Badge seamless shape="pill" size="sm">
                  8
                </Badge>
              ),
            },
            { label: "Reports", href: "/reports", leading: <BarChartIcon /> },
            { separator: true },
            { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
          ]}
        />
      </Drawer>
    </ExampleBlock>
  );
}

/* ------------------------------------------------------ story: long lists */

/** Serialized from the SAME two counts the preview renders from, so the shown code
 *  cannot drift from what is on screen. `footerItems` is omitted entirely at 0,
 *  because that is what the preview renders — not an empty array. */
function buildOverflowCode(route: string, n: number, m: number): string {
  const footerItems =
    m > 0
      ? `
  footerItems={Array.from({ length: ${m} }, (_, i) => ({
    label: \`Pinned \${i + 1}\`,
    href: \`/pinned-\${i + 1}\`,
    leading: <LifeBuoyIcon />,
  }))}`
      : "";

  return `{/* The row list scrolls. The pinned cluster caps at 40% of the column and
    scrolls inside that, so it can never starve the menu above it. */}
<SidebarNavigation
  aria-label="Main"
  activeHref="${route}"
  header={<Input size="sm" aria-label="Search" placeholder="Search" leading={<SearchIcon />} />}${footerItems}
  footer={<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />}
  items={Array.from({ length: ${n} }, (_, i) => ({
    label: \`Page \${i + 1}\`,
    href: \`/page-\${i + 1}\`,
    leading: <FileIcon />,
  }))}
/>`;
}

function OverflowStory() {
  const [count, setCount] = React.useState("24");
  const [footerCount, setFooterCount] = React.useState("2");
  const n = Math.max(1, Math.min(60, Number(count) || 1));
  const m = Math.max(0, Math.min(60, Number(footerCount) || 0));
  const { route, onNavigate } = useDemoRoute("/page-3");

  return (
    <StoryPlayground
      title="More rows than fit"
      description="The row list scrolls; header and the account footer stay pinned. footerItems is pinned too, but it is a CLUSTER, not a second menu — push it past 40% of the column and it stops growing and scrolls inside its own share, so the menu above always keeps the rest. There is no truncation strategy beyond that: a nav with sixty destinations is an information-architecture problem, and the component doesn't pretend otherwise."
      preview={
        <AppFrame note={`${n} rows, ${m} pinned.`}>
          <SidebarNavigation
            aria-label="Main"
            activeHref={route}
            onNavigate={onNavigate}
            header={<Input size="sm" aria-label="Search" placeholder="Search" leading={<SearchIcon />} />}
            footerItems={
              m > 0
                ? Array.from({ length: m }, (_, i) => ({
                    label: `Pinned ${i + 1}`,
                    href: `/pinned-${i + 1}`,
                    leading: <LifeBuoyIcon />,
                  }))
                : undefined
            }
            footer={<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitled.com" size="sm" />}
            items={Array.from({ length: n }, (_, i) => ({
              label: `Page ${i + 1}`,
              href: `/page-${i + 1}`,
              leading: <FileIcon />,
            }))}
          />
        </AppFrame>
      }
      controls={
        <>
          <ControlTextInput label="Row count" value={count} onChange={setCount} />
          <ControlTextInput label="Pinned row count" value={footerCount} onChange={setFooterCount} />
        </>
      }
      footer={<CodeBlock code={buildOverflowCode(route, n, m)} />}
    />
  );
}

/* ------------------------------------------------- story: long row labels */

/** Serialized from the SAME three values the preview renders from, so the shown
 *  code cannot drift from what is on screen. `JSON.stringify` for the label — it
 *  is free text from a control and may contain a quote. */
function buildTruncationCode(label: string, count: boolean, collapsed: boolean): string {
  const chip = count ? `, trailing: <Badge seamless shape="pill" size="sm">12</Badge>` : "";
  const text = JSON.stringify(label);

  return `{/* A label wider than the column truncates with an ellipsis. It is the only
    thing that gives way — the icon and the trailing chip are shrink-0 — and it
    is CSS-only, so the full label stays in the accessible name. */}
<SidebarNavigation
  aria-label="Main"${collapsed ? "\n  collapsed" : ""}
  activeHref="/employee/onboarding"
  items={[
    { label: "Dashboard", href: "/", match: "exact", leading: <HomeIcon /> },
    { label: ${text}, href: "/employee/onboarding", leading: <UsersIcon />${chip} },

    {/* the same label one level down — the indent leaves it 27px less room.
        defaultOpen because the current row is NOT in this branch, so nothing
        would auto-expand it and the comparison would be hidden. */}
    {
      label: "Employee",
      href: "/employee",
      leading: <UsersIcon />,
      defaultOpen: true,
      items: [{ label: ${text}, href: "/employee/onboarding/tasks", leading: <FileIcon /> }],
    },
  ]}
/>`;
}

function TruncationStory() {
  const [label, setLabel] = React.useState("Employee onboarding & compliance");
  const [count, setCount] = React.useState(true);
  const [collapsed, setCollapsed] = React.useState(false);
  const { route, onNavigate } = useDemoRoute("/employee/onboarding");

  const items: NavItem[] = [
    { label: "Dashboard", href: "/", match: "exact", leading: <HomeIcon /> },
    {
      label,
      href: "/employee/onboarding",
      leading: <UsersIcon />,
      trailing: count ? (
        <Badge seamless shape="pill" size="sm">
          12
        </Badge>
      ) : undefined,
    },
    {
      label: "Employee",
      href: "/employee",
      leading: <UsersIcon />,
      // The current row lives in the OTHER branch, so nothing would auto-expand
      // this one and the depth comparison would sit hidden behind a chevron.
      defaultOpen: true,
      items: [{ label, href: "/employee/onboarding/tasks", leading: <FileIcon /> }],
    },
  ];

  return (
    <StoryPlayground
      title="Labels longer than the column"
      description="The column is a fixed 280px, so a long label has to give somewhere — and the label is the only thing that does. The icon and the trailing count keep their space (a number you cannot read is worse than a word you can guess), and the clip is pure CSS, so a screen reader still hears the whole label. How much room a row has left is what changes: every level of nesting spends 27px on indent, and a count chip spends its own width plus the gap. Turn the count off and the two long rows differ only in depth — the nested one is the one that clips first. Collapse, and the rail hands the full label back as the row's tooltip; while the column is open there is no tooltip at all, because a nav label that needs one is a label to shorten."
      preview={
        <AppFrame note="Type a longer label and watch where it clips.">
          <SidebarNavigation aria-label="Main" activeHref={route} onNavigate={onNavigate} collapsed={collapsed} items={items} />
        </AppFrame>
      }
      controls={
        <>
          <ControlTextInput label="Row label" value={label} onChange={setLabel} />
          <ControlToggle label="Trailing count" checked={count} onChange={setCount} />
          <ControlToggle label="Collapsed" checked={collapsed} onChange={setCollapsed} />
        </>
      }
      footer={<CodeBlock code={buildTruncationCode(label, count, collapsed)} />}
    />
  );
}

/* -------------------------------------------------------------- reference */

const ROW_KINDS_CODE = `{/* a link — the ordinary row */}
<SidebarNavigation aria-label="Links" activeHref="/inbox" items={[
  { label: "Inbox", href: "/inbox", leading: <InboxIcon /> },
]} />

{/* no href — renders a <button>, for a sign-out or a modal opener */}
<SidebarNavigation aria-label="Actions" items={[
  { label: "Sign out", leading: <LifeBuoyIcon />, onClick: () => {} },
]} />

{/* disabled — inert <span>, not a link and not focusable */}
<SidebarNavigation aria-label="Disabled" items={[
  { label: "Billing", href: "/billing", leading: <CreditCardIcon />, disabled: true },
]} />

{/* trailing slots — a count Badge and a status Indicator */}
<SidebarNavigation aria-label="Slots" activeHref="/inbox" items={[
  { label: "Inbox", href: "/inbox", leading: <InboxIcon />, trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
  { label: "Notifications", href: "/alerts", leading: <BellIcon />, trailing: <Indicator color="error" /> },
]} />`;

const STRUCTURE_CODE = `{/* separator — an unlabelled break between clusters */}
<SidebarNavigation aria-label="Separated" activeHref="/" items={[
  { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
  { separator: true },
  { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
]} />

{/* texture: "dot" — the same rule and the same token, drawn softer, for a secondary break */}
<SidebarNavigation aria-label="Dotted" activeHref="/" items={[
  { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
  { separator: true, texture: "dot" },
  { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
]} />

{/* texture: "dashed" — the third texture in the library-wide vocabulary */}
<SidebarNavigation aria-label="Dashed" activeHref="/" items={[
  { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
  { separator: true, texture: "dashed" },
  { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
]} />

{/* group — a titled cluster under an uppercase subheading */}
<SidebarNavigation aria-label="Grouped" activeHref="/" items={[
  { group: "Workspace", items: [{ label: "Home", href: "/", match: "exact", leading: <HomeIcon /> }] },
  { group: "Account", items: [{ label: "Settings", href: "/settings", leading: <SettingsIcon /> }] },
]} />`;

const SIDEBAR_NAVIGATION_LABELS_NOTE =
  "Two strings — the expand and collapse names on every disclosure row and on the rail toggle. A nav with fourteen collapsible sections is fourteen buttons whose only spoken name comes from these two keys.";

const SIDEBAR_NAVIGATION_LABELS_CODE = `import { JenosizeUIProvider, SidebarNavigation } from "jenosize-ui";

<JenosizeUIProvider labels={{ sidebarNavigation: { expand: "ขยาย", collapse: "ย่อ" } }}>
  {children}
</JenosizeUIProvider>

{/* Set \`link\` on the same provider — a nav row IS the case the router seam exists for: a bare
    anchor resets the whole shell, and a 34-row rail's scroll position snaps to 0 on every click. */}
<JenosizeUIProvider link={Link} labels={{ sidebarNavigation: { expand: "ขยาย" } }}>
  <SidebarNavigation items={items} activeHref="/members" />
</JenosizeUIProvider>`;

export function SidebarNavigationPage() {
  // The appendix columns are one- and two-row demos, but their rows are still real
  // links — they get the same demo router so a click stays on this page.
  const kinds = useDemoRoute("/inbox");
  const structure = useDemoRoute("/");

  return (
    <div className="flex flex-col gap-14">
      <PageHeader
        title="SidebarNavigation"
        description="The app's primary navigation column. One items array renders rows, separators, titled groups, and nesting as deep as you need; activeHref resolves the current row by longest prefix, so deep routes light up their section. Collapse state can live in a SidebarProvider, where a header button, the edge handle, and ⌘B all reach it."
        importLine={'import { SidebarNavigation } from "jenosize-ui"'}
      />

      <KitchenSink />

      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-primary">Stories</h2>
          <p className="text-sm text-tertiary">
            What the sidebar is for, and how it behaves under real conditions. Rows are real links, so every demo on this page intercepts{" "}
            <code className="text-primary">onNavigate</code> and moves its own <code className="text-primary">activeHref</code> instead of the browser&rsquo;s
            URL — the snippets show the router wiring a real app would use.
          </p>
        </div>
        <ShellStory />
        <RoutingStory />
        <ProviderStory />
        <NestedStory />
        <ActionsStory />
        <PinnedStory />
        <CollapsedStory />
        <MobileStory />
        <OverflowStory />
        <TruncationStory />
      </section>

      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-primary">Reference</h2>
          <p className="text-sm text-tertiary">
            Every row kind and structural element. Flip each block to <code className="text-primary">Code</code>, and use the per-block theme toggle to check
            dark.
          </p>
        </div>

        <ExampleBlock title="Row kinds" description="Link, button, disabled, and the two trailing slots." code={ROW_KINDS_CODE}>
          <div className="flex flex-wrap gap-6">
            <SidebarNavigation
              aria-label="Links"
              activeHref={kinds.route}
              onNavigate={kinds.onNavigate}
              items={[{ label: "Inbox", href: "/inbox", leading: <InboxIcon /> }]}
              className="h-auto"
            />
            <SidebarNavigation aria-label="Actions" items={[{ label: "Sign out", leading: <LifeBuoyIcon />, onClick: () => {} }]} className="h-auto" />
            <SidebarNavigation
              aria-label="Disabled"
              items={[{ label: "Billing", href: "/billing", leading: <CreditCardIcon />, disabled: true }]}
              className="h-auto"
            />
            <SidebarNavigation
              aria-label="Slots"
              activeHref={kinds.route}
              onNavigate={kinds.onNavigate}
              items={[
                {
                  label: "Inbox",
                  href: "/inbox",
                  leading: <InboxIcon />,
                  trailing: (
                    <Badge seamless shape="pill" size="sm">
                      8
                    </Badge>
                  ),
                },
                { label: "Notifications", href: "/alerts", leading: <BellIcon />, trailing: <Indicator color="error" /> },
              ]}
              className="h-auto"
            />
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Structure"
          description={
            'A separator breaks clusters silently — solid by default, or texture: "dot" / "dashed" for a lighter break. All three draw the SAME token from the library-wide vocabulary in src/lib/rule.ts, so mixing them reads as weights of one rule rather than two colours. A group titles them instead.'
          }
          code={STRUCTURE_CODE}
        >
          <div className="flex flex-wrap gap-6">
            <SidebarNavigation
              aria-label="Separated"
              activeHref={structure.route}
              onNavigate={structure.onNavigate}
              items={[
                { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
                { separator: true },
                { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
              ]}
              className="h-auto"
            />
            <SidebarNavigation
              aria-label="Dotted"
              activeHref={structure.route}
              onNavigate={structure.onNavigate}
              items={[
                { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
                { separator: true, texture: "dot" },
                { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
              ]}
              className="h-auto"
            />
            <SidebarNavigation
              aria-label="Dashed"
              activeHref={structure.route}
              onNavigate={structure.onNavigate}
              items={[
                { label: "Home", href: "/", match: "exact", leading: <HomeIcon /> },
                { separator: true, texture: "dashed" },
                { label: "Settings", href: "/settings", leading: <SettingsIcon /> },
              ]}
              className="h-auto"
            />
            <SidebarNavigation
              aria-label="Grouped"
              activeHref={structure.route}
              onNavigate={structure.onNavigate}
              items={[
                { group: "Workspace", items: [{ label: "Home", href: "/", match: "exact", leading: <HomeIcon /> }] },
                { group: "Account", items: [{ label: "Settings", href: "/settings", leading: <SettingsIcon /> }] },
              ]}
              className="h-auto"
            />
          </div>
        </ExampleBlock>
      </section>
      <LabelsBlock note={SIDEBAR_NAVIGATION_LABELS_NOTE} code={SIDEBAR_NAVIGATION_LABELS_CODE} />
    </div>
  );
}
