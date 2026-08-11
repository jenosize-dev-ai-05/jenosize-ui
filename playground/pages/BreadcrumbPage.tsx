import * as React from "react";

import { Card, Avatar, Badge, Breadcrumb, Button } from "../../src";
import { HomeIcon, PlusIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";

import type { BreadcrumbDivider, BreadcrumbItem, BreadcrumbVariant } from "../../src";

/* ---------------------------------------------------------------- category heading */

/* ---------------------------------------------------------------- kitchen-sink playground */

const VARIANT_OPTIONS = [
  { value: "text", label: "text" },
  { value: "button", label: "button" },
] as const;

const DIVIDER_OPTIONS = [
  { value: "chevron", label: "chevron" },
  { value: "slash", label: "slash" },
] as const;

const COLLAPSE_OPTIONS = [
  { value: "off", label: "off" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
] as const;

type Collapse = (typeof COLLAPSE_OPTIONS)[number]["value"];

interface Cfg {
  variant: BreadcrumbVariant;
  divider: BreadcrumbDivider;
  bordered: boolean;
  collapse: Collapse;
  homeIcon: boolean;
}

/** The one source both the preview and the generated snippet render from, so the two cannot drift. */
function playgroundItems(c: Cfg): BreadcrumbItem[] {
  const home: BreadcrumbItem = c.homeIcon ? { leading: <HomeIcon />, ariaLabel: "Home", href: "/" } : { label: "Home", href: "/" };
  return [
    home,
    { label: "Settings", href: "/settings" },
    { label: "Workspace", href: "/settings/workspace" },
    { label: "Members", href: "/settings/workspace/members" },
    { label: "Team" },
  ];
}

function buildBreadcrumbCode(c: Cfg): string {
  const p: string[] = [];
  if (c.variant !== "text") p.push(`variant="${c.variant}"`);
  if (c.divider !== "chevron") p.push(`divider="${c.divider}"`);
  if (c.bordered) p.push("bordered");
  if (c.collapse !== "off") p.push(`maxItems={${c.collapse}}`);
  const attrs = p.length > 0 ? `\n  ${p.join("\n  ")}` : "";
  const home = c.homeIcon ? '{ leading: <HomeIcon />, ariaLabel: "Home", href: "/" }' : '{ label: "Home", href: "/" }';

  return `<Breadcrumb${attrs}
  items={[
    ${home},
    { label: "Settings", href: "/settings" },
    { label: "Workspace", href: "/settings/workspace" },
    { label: "Members", href: "/settings/workspace/members" },
    { label: "Team" }, // last = the current page
  ]}
/>`;
}

function BreadcrumbPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({ variant: "text", divider: "chevron", bordered: false, collapse: "off", homeIcon: true });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Breadcrumb playground</h3>
        <p className="text-sm text-tertiary">Configure one trail and copy the code.</p>
      </div>

      {/* Two columns only from `lg`: a 5-crumb trail needs real width, and at the `sm` breakpoint
          the preview column was narrow enough that the trail overran its card. */}
      <Card variant="outlined" padding="lg" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="lg" className="flex min-h-[160px] items-center justify-center overflow-x-auto">
          <Breadcrumb
            variant={cfg.variant}
            divider={cfg.divider}
            bordered={cfg.bordered}
            maxItems={cfg.collapse === "off" ? undefined : Number(cfg.collapse)}
            items={playgroundItems(cfg)}
          />
        </Card>

        <ControlPanel>
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          </Field>
          <Field label="Divider">
            <SegmentedControl aria-label="Divider" value={cfg.divider} options={DIVIDER_OPTIONS} onChange={(v) => set("divider", v)} />
          </Field>
          <Field label="Collapse at" hint="maxItems — the trail has 5 crumbs">
            <SegmentedControl aria-label="Collapse at" value={cfg.collapse} options={COLLAPSE_OPTIONS} onChange={(v) => set("collapse", v)} />
          </Field>
          <ControlToggle label="Bordered" checked={cfg.bordered} onChange={(v) => set("bordered", v)} />
          <ControlToggle label="Home as icon" checked={cfg.homeIcon} onChange={(v) => set("homeIcon", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildBreadcrumbCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- page-header story */

const PAGE_HEADER_CODE = `<div className="flex flex-col gap-4">
  <Breadcrumb
    items={[
      { leading: <HomeIcon />, ariaLabel: "Home", href: "/" },
      { label: "Settings", href: "/settings" },
      { label: "Team members" },
    ]}
  />

  <div className="flex items-center justify-between gap-4">
    <div>
      <h1 className="text-display-xs font-semibold text-primary">Team members</h1>
      <p className="text-sm text-tertiary">Manage who can access this workspace.</p>
    </div>
    <Button leading={<PlusIcon />}>Invite</Button>
  </div>
</div>`;

function PageHeaderStory() {
  return (
    <ExampleBlock
      title="Above a page title — where a breadcrumb actually lives"
      description="A trail is never standalone chrome; it sits directly above the heading it locates. Note that the leaf repeats the page title on purpose — the crumb says where you are, the heading says what it is."
      code={PAGE_HEADER_CODE}
      hero
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        <Breadcrumb items={[{ leading: <HomeIcon />, ariaLabel: "Home", href: "/" }, { label: "Settings", href: "/settings" }, { label: "Team members" }]} />

        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-display-xs font-semibold text-primary">Team members</h1>
            <p className="text-sm text-tertiary">Manage who can access this workspace.</p>
          </div>
          <Button leading={<PlusIcon />}>Invite</Button>
        </div>
      </div>
    </ExampleBlock>
  );
}

/* ---------------------------------------------------------------- account-switcher story */

const ACCOUNT_CODE = `// An avatar is just a \`leading\` node, so a workspace/account trail needs no new
// prop — and \`variant="button"\` gives each crumb the chip it wants at that density.
<Breadcrumb
  variant="button"
  items={[
    { label: "Warpspeed", leading: <Avatar size="xxs" name="Warpspeed" alt="" />, href: "/warpspeed" },
    { label: "Caitlyn King", leading: <Avatar size="xxs" name="Caitlyn King" alt="" />, href: "/warpspeed/caitlyn" },
    { label: "Settings" },
  ]}
/>`;

function AccountStory() {
  return (
    <ExampleBlock
      title="An account trail — avatars in the leading slot"
      description='Untitled UI&apos;s account rows are a composition, not a variant: each crumb carries an `<Avatar size="xxs">` in its `leading` slot. Because slots are node-typed the caller owns it — there is no `avatarSrc` prop. Note `alt=""` on each avatar: the crumb label already says the name, so announcing it twice would be noise.'
      code={ACCOUNT_CODE}
    >
      <Breadcrumb
        variant="button"
        items={[
          { label: "Warpspeed", leading: <Avatar size="xxs" name="Warpspeed" alt="" />, href: "/warpspeed" },
          { label: "Caitlyn King", leading: <Avatar size="xxs" name="Caitlyn King" alt="" />, href: "/warpspeed/caitlyn" },
          { label: "Settings" },
        ]}
      />
    </ExampleBlock>
  );
}

/* ---------------------------------------------------------------- collapse story */

const COLLAPSE_CODE = `// 7 crumbs, maxItems={4}: the first two stay, the current page stays, and the
// four in between hide behind the "…". Clicking it expands the trail in place.
<Breadcrumb
  maxItems={4}
  items={[
    { leading: <HomeIcon />, ariaLabel: "Home", href: "/" },
    { label: "Projects", href: "/projects" },
    { label: "Apollo", href: "/projects/apollo" },
    { label: "Releases", href: "/projects/apollo/releases" },
    { label: "2026.8", href: "/projects/apollo/releases/2026-8" },
    { label: "Artifacts", href: "/projects/apollo/releases/2026-8/artifacts" },
    { label: "web-bundle.zip" },
  ]}
/>`;

function CollapseStory() {
  return (
    <ExampleBlock
      title="A deep trail — the middle folds behind a “…”"
      description="The rule is one prop: keep the first `maxItems - 2` crumbs, the “…”, and the current page. Clicking the “…” expands the trail in place rather than opening a menu — the hidden crumbs come back as crumbs, so there is only ever one way to click an ancestor. Try it."
      code={COLLAPSE_CODE}
    >
      <Breadcrumb
        maxItems={4}
        items={[
          { leading: <HomeIcon />, ariaLabel: "Home", href: "/" },
          { label: "Projects", href: "/projects" },
          { label: "Apollo", href: "/projects/apollo" },
          { label: "Releases", href: "/projects/apollo/releases" },
          { label: "2026.8", href: "/projects/apollo/releases/2026-8" },
          { label: "Artifacts", href: "/projects/apollo/releases/2026-8/artifacts" },
          { label: "web-bundle.zip" },
        ]}
      />
    </ExampleBlock>
  );
}

/* ---------------------------------------------------------------- edge-case stories */

const EDGES_CODE = `{/* one crumb — the root IS the current page, so there is no divider at all */}
<Breadcrumb items={[{ label: "Dashboard" }]} />

{/* a long leaf in a narrow container — the CURRENT crumb is the one that truncates */}
<div className="w-64">
  <Breadcrumb
    items={[
      { leading: <HomeIcon />, ariaLabel: "Home", href: "/" },
      { label: "Files", href: "/files" },
      { label: "Q3-2026-consolidated-revenue-forecast-FINAL-v7.xlsx" },
    ]}
  />
</div>

{/* a crumb carrying real information — a count chip is announced, never hidden */}
<Breadcrumb
  items={[
    { leading: <HomeIcon />, ariaLabel: "Home", href: "/" },
    { label: "Members", ariaLabel: "Members, 8 people", trailing: <Badge seamless shape="pill" size="sm">8</Badge> },
  ]}
/>`;

function EdgesStory() {
  return (
    <ExampleBlock
      title="Under real conditions — one crumb, a long leaf, a count chip"
      description="Three behaviours a variant grid never shows. A single-crumb trail draws no divider. A leaf too long for its container ellipsizes rather than pushing the trail out — the current crumb is the only one allowed to shrink. And a `trailing` count is real information, so it stays in the accessible name; `ariaLabel` is how you make that name read well."
      code={EDGES_CODE}
    >
      <div className="flex flex-col gap-6">
        <Breadcrumb items={[{ label: "Dashboard" }]} />

        <div className="w-64">
          <Breadcrumb
            items={[
              { leading: <HomeIcon />, ariaLabel: "Home", href: "/" },
              { label: "Files", href: "/files" },
              { label: "Q3-2026-consolidated-revenue-forecast-FINAL-v7.xlsx" },
            ]}
          />
        </div>

        <Breadcrumb
          items={[
            { leading: <HomeIcon />, ariaLabel: "Home", href: "/" },
            {
              label: "Members",
              ariaLabel: "Members, 8 people",
              trailing: (
                <Badge seamless shape="pill" size="sm">
                  8
                </Badge>
              ),
            },
          ]}
        />
      </div>
    </ExampleBlock>
  );
}

/* ---------------------------------------------------------------- reference */

const MATRIX_CODE = `{/* text — the current page is marked in brand */}
<Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Settings", href: "/settings" }, { label: "Team" }]} />
<Breadcrumb divider="slash" items={[{ label: "Home", href: "/" }, { label: "Settings", href: "/settings" }, { label: "Team" }]} />

{/* text + bordered — Untitled UI's "text with line" */}
<Breadcrumb bordered items={[{ label: "Home", href: "/" }, { label: "Settings", href: "/settings" }, { label: "Team" }]} />
<Breadcrumb bordered divider="slash" items={[{ label: "Home", href: "/" }, { label: "Settings", href: "/settings" }, { label: "Team" }]} />

{/* button — the current page is a filled chip, and every crumb gets a hover chip */}
<Breadcrumb variant="button" items={[{ label: "Home", href: "/" }, { label: "Settings", href: "/settings" }, { label: "Team" }]} />
<Breadcrumb variant="button" divider="slash" items={[{ label: "Home", href: "/" }, { label: "Settings", href: "/settings" }, { label: "Team" }]} />`;

const MATRIX_TRAIL: BreadcrumbItem[] = [{ label: "Home", href: "/" }, { label: "Settings", href: "/settings" }, { label: "Team" }];

function Matrix() {
  return (
    <ExampleBlock
      title="Every variant × divider × bordered"
      description="The full axis grid. Hover a crumb for the interactive step, tab into one for the focus outline, and flip the block to dark — the current page stays brand on `text` and a filled chip on `button` in both themes."
      code={MATRIX_CODE}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Breadcrumb items={MATRIX_TRAIL} />
          <Breadcrumb divider="slash" items={MATRIX_TRAIL} />
        </div>

        {/* Wider gap than the other groups: two adjacent bordered trails would otherwise
            read as one doubled rule (row 1's bottom edge beside row 2's top edge). */}
        <div className="flex flex-col gap-6">
          <Breadcrumb bordered items={MATRIX_TRAIL} />
          <Breadcrumb bordered divider="slash" items={MATRIX_TRAIL} />
        </div>

        <div className="flex flex-col gap-3">
          <Breadcrumb variant="button" items={MATRIX_TRAIL} />
          <Breadcrumb variant="button" divider="slash" items={MATRIX_TRAIL} />
        </div>
      </div>
    </ExampleBlock>
  );
}

const LINK_FORMS_CODE = `{/* href — a plain anchor, for a full page navigation */}
<Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Team" }]} />

{/* render — the router escape hatch; wins over href */}
<Breadcrumb items={[{ label: "Home", render: <a href="/" data-router="" /> }, { label: "Team" }]} />

{/* onClick with no href — a real <button>, for a crumb that opens something */}
<Breadcrumb items={[{ label: "Home", onClick: () => {} }, { label: "Team" }]} />

{/* icon-only crumb — no label, so ariaLabel is required */}
<Breadcrumb items={[{ leading: <HomeIcon />, ariaLabel: "Home", href: "/" }, { label: "Team" }]} />`;

function LinkForms() {
  return (
    <ExampleBlock
      title="Every way a crumb becomes interactive"
      description="`href` renders an `<a>`, `render` swaps in your router's Link (and wins over `href`), a bare `onClick` renders a real `<button>`, and an icon-only crumb takes its name from `ariaLabel`. The last crumb is never any of these — it is the current page."
      code={LINK_FORMS_CODE}
    >
      <div className="flex flex-col gap-3">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Team" }]} />
        <Breadcrumb items={[{ label: "Home", render: <a href="/" data-router="" /> }, { label: "Team" }]} />
        <Breadcrumb items={[{ label: "Home", onClick: () => {} }, { label: "Team" }]} />
        <Breadcrumb items={[{ leading: <HomeIcon />, ariaLabel: "Home", href: "/" }, { label: "Team" }]} />
      </div>
    </ExampleBlock>
  );
}

/* ---------------------------------------------------------------- page */

const BREADCRUMB_LABELS_NOTE =
  "The collapsed “…” trigger announces how many crumbs it hides. That is a sentence with a count in it, so the key is a function rather than a string — and English owns its own plural branch inside the default.";

const BREADCRUMB_LABELS_CODE = `import { Breadcrumb, JenosizeUIProvider } from "jenosize-ui";

{/* A ctx key is a function. Thai has no plural form, so one branch replaces English's two. */}
<JenosizeUIProvider labels={{ breadcrumb: { showHidden: (c) => \`แสดงอีก \${c.count} รายการ\` } }}>
  {children}
</JenosizeUIProvider>

{/* A ctx key also accepts a plain string, for a language that does not need the hole. */}
<Breadcrumb maxItems={3} labels={{ showHidden: "ดูเส้นทางทั้งหมด" }} items={items} />`;

export function BreadcrumbPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Breadcrumb"
        description="A navigation trail: where the current page sits in the hierarchy, and one click back to any ancestor. Flat and data-driven — pass `items` and the whole `<nav><ol>` renders itself, with the last entry marked as the current page."
        importLine={'import { Breadcrumb } from "jenosize-ui";'}
      />

      <BreadcrumbPlayground />

      <Category title="Stories" description="What a trail is for, and how it behaves once the hierarchy gets deep or the labels get long." />
      <PageHeaderStory />
      <AccountStory />
      <CollapseStory />
      <EdgesStory />

      <Category title="Reference" description="The exhaustive matrix — every variant, divider, border and link form, in light and dark." />
      <Matrix />
      <LinkForms />
      <LabelsBlock note={BREADCRUMB_LABELS_NOTE} code={BREADCRUMB_LABELS_CODE} />
    </div>
  );
}
