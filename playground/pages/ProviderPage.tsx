import { enGB, th } from "date-fns/locale";
import * as React from "react";

import { Badge, Breadcrumb, Card, cn, DateCalendar, DatePicker, JenosizeUIProvider, Pagination, SidebarNavigation, Table, useTable } from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav, type SectionNavItem } from "../ui/SectionNav";
import { StoryPlayground } from "../ui/StoryPlayground";

import type { Era, LibraryLabels, LinkProps, NavItem, WeekStart } from "../../src";

/* One provider, four unrelated concerns — that is the whole reason this page exists rather than four
 * paragraphs spread across four component pages. `link`, `labels` and the locale block have nothing
 * to do with each other except WHERE they are declared, and "declared once, at the root" is the idea
 * a reader has to leave with.
 *
 * Every preview on this page opens in the state an app that mounts NO provider renders, because that
 * is the layer's actual guarantee (`docs/i18n-policy.md`: "every built-in default is byte-identical
 * to the literal it replaced"). A page that opened in Thai would be selling the feature by hiding
 * the promise. */

const SECTIONS: readonly SectionNavItem[] = [
  { id: "playground", label: "Playground" },
  { id: "link", label: "link" },
  { id: "labels", label: "labels" },
  { id: "dates", label: "Dates" },
  { id: "nesting", label: "Nesting" },
  { id: "family", label: "The providers" },
  { id: "reference", label: "Reference" },
];

/** August 2026, fixed. No date on this page reads the wall clock — a "today" that moves would move
 *  this page's two pixel baselines every night. */
const AUG = new Date(2026, 7, 1);
const DAY = new Date(2026, 7, 12);

/**
 * A stand-in for `next/link`. `forwardRef` **on purpose**: `next/link` and React Router's `Link` are
 * both forwardRef OBJECTS rather than callable functions, which is why the library renders yours with
 * `createElement` instead of calling it.
 *
 * It merges the `className` it is handed and then adds a dotted brand underline of its own. That mark
 * is the demo's entire mechanism — it is painted by the CALLER's element, so its presence is proof
 * the library chose this component, not an annotation claiming it did.
 */
const DemoLink = React.forwardRef<HTMLAnchorElement, LinkProps>(function DemoLink({ href, className, ...rest }, ref) {
  return <a ref={ref} href={href} className={cn(className, "decoration-brand-solid underline decoration-dotted decoration-2 underline-offset-4")} {...rest} />;
});

/** A muted annotation naming the RULE a row demonstrates — never a claim about the DOM, so it cannot
 *  drift out of agreement with what renders beside it. */
function Rule({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-[0.6875rem] text-quaternary">{children}</span>;
}

/* ------------------------------------------------------------------ the Thai table, one source */

/**
 * ~20 keys across three scopes. Verbatim from `src/lib/labels.integration.test.tsx` wherever that
 * file already asserts a string, so the page and the test can never disagree about what Thai for
 * "Select row" is.
 *
 * `selectionCount` is the argument for `Label<Ctx>` being a FUNCTION and not a `{token}` grammar:
 * Thai has no plural form, so the override is one branch where English needs two. A mini-templating
 * language would have had to invent a plural rule to express that, and `Intl.PluralRules` belongs to
 * the app.
 */
const TH_LABELS: LibraryLabels = {
  table: {
    search: "ค้นหา",
    selectAll: "เลือกทุกแถว",
    selectRow: "เลือกแถว",
    sortBy: "เรียงตาม",
    emptyTitle: "ยังไม่มีข้อมูล",
    emptyDescription: "แถวจะปรากฏที่นี่เมื่อมีข้อมูล",
    selectionCount: (c) => `เลือกแล้ว ${c.count} แถว`,
  },
  pagination: {
    nav: "การแบ่งหน้า",
    page: "หน้า",
    rowsPerPage: "แถวต่อหน้า",
    goToPage: "ไปที่หน้า",
    first: "หน้าแรก",
    previous: "ก่อนหน้า",
    next: "ถัดไป",
    last: "หน้าสุดท้าย",
    pageNumber: (c) => `หน้า ${c.page}`,
  },
};

interface Person {
  id: string;
  name: string;
  role: string;
}

const PEOPLE: readonly Person[] = [
  { id: "1", name: "Ada Lovelace", role: "Engineering" },
  { id: "2", name: "Grace Hopper", role: "Engineering" },
  { id: "3", name: "Katherine Johnson", role: "Research" },
];

/* ------------------------------------------------------------------------- 1 · the kitchen sink */

interface Cfg {
  link: boolean;
  labels: boolean;
  locale: "enUS" | "enGB" | "th";
  era: Era;
  weekStartsOn: WeekStart;
}

const DEFAULT_CFG: Cfg = { link: false, labels: false, locale: "enUS", era: "ce", weekStartsOn: "monday" };

const LOCALES = { enUS: undefined, enGB, th } as const;

const LOCALE_OPTIONS = [
  { value: "enUS", label: "enUS (default)" },
  { value: "enGB", label: "enGB" },
  { value: "th", label: "th" },
] as const;

const ERA_OPTIONS = [
  { value: "ce", label: "ce (default)" },
  { value: "be", label: "be — Buddhist" },
] as const;

const WEEK_OPTIONS = [
  { value: "monday", label: "monday (default)" },
  { value: "sunday", label: "sunday" },
  { value: "saturday", label: "saturday" },
  { value: "locale", label: "locale — defer" },
] as const;

/** The `labels` object as SOURCE, kept to two scopes so the snippet stays readable. A top-level
 *  arrow returning an array of lines is a shape `snippet:check`'s reconstructor models. */
const labelLines = (): string[] => [
  "  labels={{",
  '    table: { search: "ค้นหา", selectRow: "เลือกแถว" },',
  '    pagination: { page: "หน้า", rowsPerPage: "แถวต่อหน้า" },',
  "  }}",
];

function buildProviderCode(c: Cfg): string {
  const named = ["JenosizeUIProvider", "Breadcrumb", "DateCalendar", "Pagination"].join(", ");
  const props = [
    ...(c.link ? ["  link={Link}"] : []),
    ...(c.labels ? labelLines() : []),
    ...(c.locale === "enUS" ? [] : [`  locale={${c.locale}}`]),
    ...(c.era === "ce" ? [] : [`  era="${c.era}"`]),
    ...(c.weekStartsOn === "monday" ? [] : [`  weekStartsOn="${c.weekStartsOn}"`]),
  ];
  const open =
    props.length === 0
      ? [
          "{/* Every prop is optional, and this is the state that matters most: with none of them",
          "    set, the library renders exactly what it did before this provider existed — same",
          "    DOM, same accessible names, same pixels. */}",
          "<JenosizeUIProvider>",
        ]
      : ["<JenosizeUIProvider", ...props, ">"];

  return [
    `import { ${named} } from "jenosize-ui";`,
    ...(c.link ? ['import Link from "next/link";'] : []),
    ...(c.locale === "enUS" ? [] : [`import { ${c.locale} } from "date-fns/locale";`]),
    "",
    ...open,
    "  {/* Nothing below is told any of this — each component reads the context itself. */}",
    '  <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Members", href: "/members" }, { label: "Ada Lovelace" }]} />',
    "",
    "  <Pagination page={2} pageCount={9} pageSize={25} pageSizeOptions={[10, 25, 50]} onPageChange={setPage} onPageSizeChange={setPageSize} />",
    "",
    '  <DateCalendar size="sm" defaultMonth={new Date(2026, 7, 1)} value={new Date(2026, 7, 12)} />',
    "</JenosizeUIProvider>",
  ].join("\n");
}

/** Each strip names the prop it proves, so every knob's effect is attributable. The separator is a
 *  RULE (`border-t`), never a nested surface — three stacked Cards inside a stage would teach the
 *  wrong thing about `<Card>`. */
function Strip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-2 border-t border-secondary pt-4 first:border-t-0 first:pt-0">
      <Rule>{label}</Rule>
      {children}
    </div>
  );
}

function KitchenSink() {
  const [cfg, setCfg] = React.useState<Cfg>(DEFAULT_CFG);
  const set = <K extends keyof Cfg>(key: K, value: Cfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));
  const [page, setPage] = React.useState(2);
  const [pageSize, setPageSize] = React.useState(25);

  return (
    <section id="playground" className="flex scroll-mt-28 flex-col gap-6">
      <Category
        divider="bottom"
        title="Playground"
        description="One provider, three unrelated components below it. Every control starts at the value an app that mounts nothing gets."
      />

      <StoryPlayground
        title="JenosizeUIProvider"
        description="Four settings, declared once. Each strip below names the prop it answers to — and none of the three components is passed any of them."
        splitAt="lg"
        stageClassName="w-full items-stretch"
        preview={
          <JenosizeUIProvider
            link={cfg.link ? DemoLink : undefined}
            labels={cfg.labels ? TH_LABELS : undefined}
            locale={LOCALES[cfg.locale]}
            era={cfg.era}
            weekStartsOn={cfg.weekStartsOn}
          >
            <div className="flex w-full flex-col gap-4">
              <Strip label="link — each crumb's href becomes your router's element">
                <Breadcrumb
                  items={[
                    { label: "Home", href: "/" },
                    { label: "Members", href: "/members" },
                    // The last crumb is the current page, so it is never a link — `href` is
                    // ignored there, which is the "no destination ⇒ no link" rule at work.
                    { label: "Ada Lovelace" },
                  ]}
                />
              </Strip>

              <Strip label="labels — “Page” and “Rows per page” are the library's own words">
                <Pagination
                  page={page}
                  pageCount={9}
                  pageSize={pageSize}
                  pageSizeOptions={[10, 25, 50]}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                />
              </Strip>

              <Strip label="locale · era · weekStartsOn — caption, year, first column">
                <DateCalendar size="sm" defaultMonth={AUG} value={DAY} />
              </Strip>
            </div>
          </JenosizeUIProvider>
        }
        controls={
          <>
            <ControlToggle label="Link" checked={cfg.link} onChange={(v) => set("link", v)} hint="Off is the shipped default: a plain <a href>." />
            <ControlToggle label="Labels" checked={cfg.labels} onChange={(v) => set("labels", v)} hint="A key you leave out stays English." />
            <Field label="Locale">
              <ControlSelect label="Locale" value={cfg.locale} options={LOCALE_OPTIONS} onChange={(v) => set("locale", v)} />
            </Field>
            <Field label="Era" hint="Display only — every emitted Date stays CE.">
              <ControlSelect label="Era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
            </Field>
            <Field label="Week starts on" hint="Monday in every locale — app-wide, never locale-derived.">
              <ControlSelect label="Week starts on" value={cfg.weekStartsOn} options={WEEK_OPTIONS} onChange={(v) => set("weekStartsOn", v)} />
            </Field>
          </>
        }
        footer={<CodeBlock code={buildProviderCode(cfg)} />}
      />
    </section>
  );
}

/* --------------------------------------------------------------------------------- 2 · the link */

/** Six destinations, one per resolver branch. `render` on the Docs row is the per-item escape hatch,
 *  which outranks the provider because it is the more specific statement. */
const LINK_ROWS: NavItem[] = [
  { label: "Members", href: "/members", match: "exact", trailing: <Rule>an in-app path</Rule> },
  { label: "Docs", href: "/docs", render: <a href="/docs" className="font-semibold" />, trailing: <Rule>per-item render wins</Rule> },
  { label: "Status page", href: "https://status.example.com", trailing: <Rule>a scheme is not a route</Rule> },
  { label: "CDN asset", href: "//cdn.example.com/logo.svg", trailing: <Rule>protocol-relative</Rule> },
  { label: "Email us", href: "mailto:hi@example.com", trailing: <Rule>Router would treat as a PATH</Rule> },
  { label: "Sign out", onClick: () => {}, trailing: <Rule>no destination ⇒ a button</Rule> },
];

function buildLinkCode(on: boolean): string {
  return [
    'import { JenosizeUIProvider, SidebarNavigation } from "jenosize-ui";',
    'import Link from "next/link";',
    "",
    ...(on
      ? ["<JenosizeUIProvider link={Link}>"]
      : ["{/* No provider: every row below is the plain <a href> the library always rendered. */}", "<JenosizeUIProvider>"]),
    '  <SidebarNavigation aria-label="Destinations" activeHref="/members"',
    "    items={[",
    '      { label: "Members", href: "/members", match: "exact" },',
    "",
    "      {/* The per-item escape hatch. More specific than the provider, so it wins. */}",
    '      { label: "Docs", href: "/docs", render: <a href="/docs" /> },',
    "",
    "      {/* A scheme, a protocol-relative host and a mailto: are not routes. Next degrades to",
    "          an anchor for these, but React Router resolves `mailto:` as a PATH — so the",
    "          library keeps them a plain <a> even with a link configured. */}",
    '      { label: "Status page", href: "https://status.example.com" },',
    '      { label: "CDN asset", href: "//cdn.example.com/logo.svg" },',
    '      { label: "Email us", href: "mailto:hi@example.com" },',
    "",
    "      {/* No href ⇒ a <button>. An <a> has no role without one, and no disabled state. */}",
    '      { label: "Sign out", onClick: () => signOut() },',
    "    ]}",
    "  />",
    "</JenosizeUIProvider>",
  ].join("\n");
}

function LinkSection() {
  const [on, setOn] = React.useState(false);

  return (
    <section id="link" className="flex scroll-mt-28 flex-col gap-6">
      <Category
        divider="bottom"
        title="link — the library never owns your router"
        description="In a client-routed app a bare anchor is a full document navigation, so a nav row resets the whole shell. The page cannot fix that from outside, because the library builds the <a>."
      />

      <StoryPlayground
        title="What your router actually gets"
        description="Turn it on and exactly ONE of these six rows picks up the dotted underline. That mark is painted by the demo's own Link component, so it is evidence rather than an annotation — the other five are destinations a router does not own, and they stay a plain <a> (or a <button>) on purpose."
        preview={
          <JenosizeUIProvider link={on ? DemoLink : undefined}>
            <Card variant="outlined" padding="none" className="w-full max-w-[320px] overflow-hidden">
              <SidebarNavigation aria-label="Destinations" items={LINK_ROWS} activeHref="/members" />
            </Card>
          </JenosizeUIProvider>
        }
        controls={<ControlToggle label="link={Link}" checked={on} onChange={setOn} hint="Off = the shipped default." />}
        footer={<CodeBlock code={buildLinkCode(on)} />}
      />

      <ExampleBlock
        title="Forward the props you are given"
        description="The one mistake worth showing, because it renders. A wrapper that drops the rest of its props swallows aria-current — the active row keeps its brand fill, and says nothing at all to a screen reader. target and rel are lost the same way; Toast's action row is the one site that sets them."
        code={`import { Link } from "react-router";

{/* ✓ spread the rest — aria-current, target and rel all survive */}
<JenosizeUIProvider link={({ href, ...rest }) => <Link to={href} {...rest} />}>

{/* ✗ children only — the row still LOOKS current and is silent to assistive tech */}
<JenosizeUIProvider link={({ href, children }) => <Link to={href}>{children}</Link>}>

{/* A destination the router does not own stays a plain <a>, even here:
    target="_blank" (a new tab is a fresh document — there is no client transition),
    and anything with a scheme or a bare fragment: https:// //cdn mailto: tel: #top */}`}
      >
        <div className="flex w-full flex-col gap-4 sm:flex-row">
          <Card padding="sm" className="min-w-0 flex-1">
            <Rule>spreads {"{...rest}"}</Rule>
            <div className="mt-2">
              <JenosizeUIProvider link={({ href, ...rest }) => <a href={href} {...rest} />}>
                <SidebarNavigation aria-label="Spreads rest" items={[{ label: "Members", href: "/members", match: "exact" }]} activeHref="/members" />
              </JenosizeUIProvider>
            </div>
            <p className="mt-2 text-xs text-tertiary">
              <code>aria-current=&quot;page&quot;</code> is on the row.
            </p>
          </Card>
          <Card padding="sm" className="min-w-0 flex-1">
            <Rule>children only</Rule>
            <div className="mt-2">
              <JenosizeUIProvider link={({ href, children }) => <a href={href}>{children}</a>}>
                <SidebarNavigation aria-label="Drops rest" items={[{ label: "Members", href: "/members", match: "exact" }]} activeHref="/members" />
              </JenosizeUIProvider>
            </div>
            <p className="mt-2 text-xs text-tertiary">Same fill, no `aria-current`. Colour says &ldquo;you are here&rdquo; to nobody.</p>
          </Card>
        </div>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------------------------- 3 · the labels */

const TWICE_CODE = `import { JenosizeUIProvider, Table, useTable } from "jenosize-ui";

const columns = [
  { key: "name", header: "Name" },
  { key: "role", header: "Role" },
];
const rows = [
  { id: "1", name: "Ada Lovelace", role: "Engineering" },
  { id: "2", name: "Grace Hopper", role: "Engineering" },
];

function Members() {
  const table = useTable({ rows, columns, getRowId: (r) => r.id, selection: "multiple" });
  return <Table table={table} toolbar={{ search: true }} pagination={false} />;
}

{/* Identical props, identical tree. Everything that changes below is copy the LIBRARY
    authored — the caller never passed "Search" or "Select row" in. */}
<Members />

<JenosizeUIProvider
  labels={{
    table: {
      search: "ค้นหา",
      selectAll: "เลือกทุกแถว",
      selectRow: "เลือกแถว",
      // Thai has no plural form: one branch where English needs two. That is why a key
      // is a function and not a {token} string — a grammar cannot express this.
      selectionCount: (c) => \`เลือกแล้ว \${c.count} แถว\`,
    },
  }}
>
  <Members />
</JenosizeUIProvider>`;

function MembersTable({ labels }: { labels?: LibraryLabels["table"] }) {
  const table = useTable<Person>({
    rows: PEOPLE,
    columns: [
      { key: "name", header: "Name" },
      { key: "role", header: "Role" },
    ],
    getRowId: (p) => p.id,
    selection: "multiple",
  });
  return <Table table={table} labels={labels} toolbar={{ search: true }} pagination={false} />;
}

function TwiceStory() {
  return (
    <ExampleBlock
      hero
      title="The same table, twice"
      description="Same props, same tree. The visible half is the search placeholder; the half that mattered is underneath it, where “Select all rows on this page” lives — sr-only copy no screenshot and no designer review could ever have caught."
      code={TWICE_CODE}
    >
      <div className="grid w-full gap-4 lg:grid-cols-2">
        <Card padding="sm" className="min-w-0">
          <Rule>no provider — the built-in English</Rule>
          <div className="mt-3">
            <MembersTable />
          </div>
          <p className="mt-3 text-xs text-tertiary">
            Each checkbox is named <code>Select row</code>; the header&apos;s is <code>Select all rows on this page</code>.
          </p>
        </Card>
        <Card padding="sm" className="min-w-0">
          <Rule>labels={"{{ table }}"} — ไทย</Rule>
          <div className="mt-3">
            <JenosizeUIProvider labels={TH_LABELS}>
              <MembersTable />
            </JenosizeUIProvider>
          </div>
          <p className="mt-3 text-xs text-tertiary">
            Now <code>เลือกแถว</code> and <code>เลือกทุกแถว</code> — same DOM, translated names.
          </p>
        </Card>
      </div>
    </ExampleBlock>
  );
}

interface LadderCfg {
  provider: boolean;
  instance: boolean;
  content: boolean;
}

function buildLadderCode(c: LadderCfg): string {
  return [
    "{/* Four tiers. The most specific statement wins, and per-instance CONTENT beats them all —",
    "    which is what made this whole pass non-breaking: not one call site changed. */}",
    ...(c.provider ? ['<JenosizeUIProvider labels={{ pagination: { rowsPerPage: "แถวต่อหน้า" } }}>'] : ["<JenosizeUIProvider>"]),
    "  <Pagination",
    "    page={2}",
    "    pageCount={9}",
    "    pageSize={25}",
    "    pageSizeOptions={[10, 25, 50]}",
    ...(c.instance ? ['    labels={{ rowsPerPage: "แถว/หน้า" }}'] : []),
    ...(c.content ? ['    aria-label="ตัวแบ่งหน้าของรายชื่อพนักงาน"'] : []),
    "    onPageChange={setPage}",
    "    onPageSizeChange={setPageSize}",
    "  />",
    "</JenosizeUIProvider>",
    "",
    ...(c.content
      ? [
          "{/* `aria-label` is CONTENT, not a label: it names THIS instance, so it outranks",
          "    both tiers above and stays a prop. Same for `placeholder`, `emptyMessage`,",
          "    `label`, `removeLabel`, `dismissLabel`. */}",
        ]
      : []),
  ].join("\n");
}

function LadderStory() {
  const [cfg, setCfg] = React.useState<LadderCfg>({ provider: false, instance: false, content: false });
  const set = <K extends keyof LadderCfg>(key: K, value: LadderCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));
  const [page, setPage] = React.useState(2);
  const [pageSize, setPageSize] = React.useState(25);

  return (
    <StoryPlayground
      title="Four tiers, most specific wins"
      description="Turn them on from the top down and watch “Rows per page” change twice. The provider is the app-wide answer; the instance labels prop is the one-off; aria-label is CONTENT and outranks both, because it names this pagination rather than translating the library's word for one."
      preview={
        <JenosizeUIProvider labels={cfg.provider ? { pagination: { rowsPerPage: "แถวต่อหน้า" } } : undefined}>
          <Pagination
            page={page}
            pageCount={9}
            pageSize={pageSize}
            pageSizeOptions={[10, 25, 50]}
            labels={cfg.instance ? { rowsPerPage: "แถว/หน้า" } : undefined}
            aria-label={cfg.content ? "ตัวแบ่งหน้าของรายชื่อพนักงาน" : undefined}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </JenosizeUIProvider>
      }
      controls={
        <>
          <ControlToggle label="Provider labels" checked={cfg.provider} onChange={(v) => set("provider", v)} hint="App-wide — this is where i18n plugs in." />
          <ControlToggle label="Instance labels" checked={cfg.instance} onChange={(v) => set("instance", v)} hint="One component. Beats the provider." />
          <ControlToggle label="aria-label (content)" checked={cfg.content} onChange={(v) => set("content", v)} hint="Not a label at all — it stays a prop." />
        </>
      }
      footer={<CodeBlock code={buildLadderCode(cfg)} />}
    />
  );
}

function LabelsSection() {
  return (
    <section id="labels" className="flex scroll-mt-28 flex-col gap-6">
      <Category
        divider="bottom"
        title="labels — the library never owns the words"
        description="Twenty-two components author ~110 strings a caller never passes in. Half are sr-only or a live region, which makes them invisible to the pixel gate, to every screenshot, and to a design review — so before this seam existed they could not even be noticed."
      />

      <TwiceStory />
      <LadderStory />

      <ExampleBlock
        title="A key is a string, or a function with a hole in it"
        description="~79 keys are fixed strings and ~31 interpolate. The interpolating ones are functions, because a {token} grammar cannot express a plural — and a ctx carries already-FORMATTED display strings, never a Date or a domain object, so a translator never has to reimplement a format."
        code={`{/* A ctx key also accepts a plain string, for a language that doesn't need the hole. */}
<JenosizeUIProvider
  labels={{
    table: {
      selectRow: "เลือกแถว",                                  // fixed
      selectionCount: (c) => \`เลือกแล้ว \${c.count} แถว\`,      // one branch; English needs two
      emptySearch: (c) => \`ไม่พบแถวที่ตรงกับ “\${c.query}”\`,
    },
    tree: {
      // \`position\` is the raw union, not an English preposition — so a language that puts the
      // target first can still build a correct sentence.
      moved: (c) => \`ย้าย \${c.name} ไปที่ \${c.target}\`,
    },
    calendar: {
      // \`when\` arrives as "Wednesday 10:30", already formatted in the app's locale and zone.
      movedTo: (c) => \`ย้าย \${c.title} ไปที่ \${c.when}\`,
    },
  }}
>`}
      >
        <Card variant="subtle" className="w-full">
          <p className="text-sm text-tertiary">
            Nothing to preview — these are the shapes, not a rendering. The full key space is in{" "}
            <code className="rounded bg-tertiary px-1 text-xs">docs/i18n-policy.md</code>. Flip to Code.
          </p>
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* -------------------------------------------------------------------------------- 4 · the dates */

interface DateCfg {
  locale: "enUS" | "enGB" | "th";
  era: Era;
  weekStartsOn: WeekStart;
}

function buildDatesCode(c: DateCfg): string {
  const props = [
    ...(c.locale === "enUS" ? [] : [` locale={${c.locale}}`]),
    ...(c.era === "ce" ? [] : [` era="${c.era}"`]),
    ...(c.weekStartsOn === "monday" ? [] : [` weekStartsOn="${c.weekStartsOn}"`]),
  ].join("");

  return [
    'import { JenosizeUIProvider, DateCalendar, DatePicker } from "jenosize-ui";',
    ...(c.locale === "enUS" ? [] : [`import { ${c.locale} } from "date-fns/locale";`]),
    "",
    "{/* Declared once. Neither component below carries a locale, era or weekStartsOn prop —",
    "    and `era` forgotten on the seventh call site is what this replaces: a Gregorian year,",
    "    silently, in front of a Thai user. */}",
    `<JenosizeUIProvider${props}>`,
    '  <DatePicker label="Start" value={new Date(2026, 7, 12)} format="d MMMM yyyy" />',
    '  <DateCalendar size="sm" defaultMonth={new Date(2026, 7, 1)} value={new Date(2026, 7, 12)} />',
    "</JenosizeUIProvider>",
  ].join("\n");
}

function DatesSection() {
  const [cfg, setCfg] = React.useState<DateCfg>({ locale: "enUS", era: "ce", weekStartsOn: "monday" });
  const set = <K extends keyof DateCfg>(key: K, value: DateCfg[K]) => setCfg((prev) => ({ ...prev, [key]: value }));

  return (
    <section id="dates" className="flex scroll-mt-28 flex-col gap-6">
      <Category
        divider="bottom"
        title="locale · timeZone · era · weekStartsOn"
        description="Six components defaulted these per instance. An app that is Thai is Thai in all six, so every one of those call sites repeated the same answer — the shape this provider exists to end."
      />

      <StoryPlayground
        title="One declaration, every date below it"
        description="Neither component carries a single one of these props. The month caption is locale + era, the printed year is era alone, and the first weekday column is weekStartsOn."
        splitAt="lg"
        stageClassName="w-full items-start"
        preview={
          <JenosizeUIProvider locale={LOCALES[cfg.locale]} era={cfg.era} weekStartsOn={cfg.weekStartsOn}>
            <div className="flex w-full flex-col gap-6 sm:flex-row sm:items-start">
              <div className="w-full max-w-[240px]">
                <DatePicker label="Start" value={DAY} format="d MMMM yyyy" defaultMonth={AUG} />
              </div>
              <DateCalendar size="sm" defaultMonth={AUG} value={DAY} />
            </div>
          </JenosizeUIProvider>
        }
        controls={
          <>
            <Field label="Locale">
              <ControlSelect label="Locale" value={cfg.locale} options={LOCALE_OPTIONS} onChange={(v) => set("locale", v)} />
            </Field>
            <Field label="Era" hint="The printed year only. onValueChange still emits CE.">
              <ControlSelect label="Era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
            </Field>
            <Field label="Week starts on" hint="Try “locale”: enUS and th are Sunday, enGB is Monday.">
              <ControlSelect label="Week starts on" value={cfg.weekStartsOn} options={WEEK_OPTIONS} onChange={(v) => set("weekStartsOn", v)} />
            </Field>
          </>
        }
        footer={<CodeBlock code={buildDatesCode(cfg)} />}
      />

      <ExampleBlock
        title="Two things this deliberately does not do"
        description="Both are written decisions rather than omissions, and both are the kind that look like bugs in a diff."
        code={`{/* 1 — resolution is \`prop ?? provider ?? the shipped default\`, NEVER a default parameter.
       \`locale = enUS\` fires on \`undefined\`, and \`undefined\` is exactly what an unset prop
       is — so a default parameter shadows the provider and the app-wide setting silently
       does nothing. Four of the five date components shipped \`weekStartsOn\` that way. */}
const locale = localeProp ?? app.locale ?? enUS;
const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? "monday";

{/* 2 — the week start is NOT inferred from the locale. It stays Monday in every locale;
       most locales are Sunday-start and that is not what a work calendar wants. The
       provider makes it settable app-wide, and "locale" is the opt-in member that hands
       the answer back to date-fns. */}
<JenosizeUIProvider locale={th} weekStartsOn="locale" />`}
      >
        <Card variant="subtle" className="w-full">
          <p className="text-sm text-tertiary">Nothing to preview — the first is a resolution order and the second is a non-inference. Flip to Code.</p>
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ------------------------------------------------------------------------------ 5 · the nesting */

function NestingSection() {
  return (
    <section id="nesting" className="flex scroll-mt-28 flex-col gap-6">
      <Category
        divider="bottom"
        title="Nesting"
        description="The composition rules are the one place the three concerns behave differently from each other, so they are worth knowing before you mount a second provider."
      />

      <ExampleBlock
        title="labels and dates MERGE — link REPLACES"
        description="A subtree that translates one table must not blank the other twenty-one scopes, so labels merge per scope and per key, and the locale block merges per field. link is a single value with no parts, so an inner provider replaces it outright — including with nothing."
        code={`{/* labels merge per scope AND per key */}
<JenosizeUIProvider labels={{ table: { selectRow: "เลือกแถว", sortBy: "เรียงตาม" } }}>
  <JenosizeUIProvider labels={{ table: { sortBy: "จัดเรียง" } }}>
    {/* selectRow is still "เลือกแถว"; only sortBy changed, and pagination is untouched */}
    {children}
  </JenosizeUIProvider>
</JenosizeUIProvider>

{/* the locale block merges per FIELD */}
<JenosizeUIProvider locale={th} era="be">
  <JenosizeUIProvider era="ce">
    {/* still Thai month names, back to a Gregorian year */}
    {children}
  </JenosizeUIProvider>
</JenosizeUIProvider>

{/* link REPLACES — and this is the sharp edge: an inner provider that does not
    mention link blanks it, because the value is passed through unconditionally.
    Every row beneath this one is a full document navigation again. */}
<JenosizeUIProvider link={Link}>
  <JenosizeUIProvider labels={{ table: { selectRow: "เลือกแถว" } }}>
    {children}
  </JenosizeUIProvider>
</JenosizeUIProvider>`}
      >
        <Card variant="subtle" className="w-full">
          <p className="text-sm text-tertiary">Nothing to preview — the difference is which value reaches a component, not what it looks like. Flip to Code.</p>
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ----------------------------------------------------------------------------- 6 · the providers */

const ROOT_CODE = `import { JenosizeUIProvider } from "jenosize-ui/provider";
import { ThemeProvider, ThemeScript } from "jenosize-ui/theme";
import { ToastProvider } from "jenosize-ui";

{/* Independent, and the order between these two does not matter — ThemeProvider owns a
    PREFERENCE (it writes the document's own class and localStorage["jz-theme"]), while
    JenosizeUIProvider owns app SETTINGS and writes nothing. Neither reads the other. */}
<ThemeProvider defaultTheme="system">
  <JenosizeUIProvider link={Link} locale={th} era="be" labels={{ table: { selectRow: "เลือกแถว" } }}>
    {children}
    {/* The toast viewport is mounted once, beside the tree rather than around it. */}
    <ToastProvider />
  </JenosizeUIProvider>
</ThemeProvider>

{/* In the <head>, to paint the stored theme before first paint — otherwise a "system→light"
    first render strips the .dark the script set, and the flip sticks the bg transitions. */}
<ThemeScript />`;

const PROVIDERS: readonly { name: string; owns: string; scope: string }[] = [
  { name: "JenosizeUIProvider", owns: "app settings — link, labels, and the four date defaults", scope: "the app" },
  { name: "ThemeProvider", owns: "a preference — defaultTheme, storageKey", scope: "the document" },
  { name: "ToastProvider", owns: "the viewport and the queue", scope: "one portal" },
  { name: "SidebarProvider", owns: "one nav's collapsed state", scope: "one sidebar" },
  { name: "Tooltip.Provider", owns: "a shared open/close delay", scope: "a cluster" },
  { name: "FormMessages", owns: "validation copy, keyed by rule name", scope: "a form subtree" },
];

function FamilySection() {
  return (
    <section id="family" className="flex scroll-mt-28 flex-col gap-6">
      <Category
        divider="bottom"
        title="The providers, and who owns what"
        description="Six providers ship, and only one of them is about app-wide configuration. Knowing which is which is most of knowing where to mount them."
      />

      <ExampleBlock title="Six providers, six different things" code={ROOT_CODE}>
        <div className="flex w-full flex-col gap-2">
          {PROVIDERS.map((p) => (
            <Card key={p.name} padding="sm">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <code className="font-mono text-xs font-semibold text-primary">{p.name}</code>
                <Badge color="neutral" variant="subtle" size="sm">
                  {p.scope}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-tertiary">{p.owns}</p>
            </Card>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Why there is no live ThemeProvider on this page"
        description="Worth stating, because its absence is deliberate rather than an oversight."
        code={`{/* ThemeProvider writes document.documentElement.classList and localStorage["jz-theme"] —
    both GLOBAL. A second one mounted inside a demo would fight the playground's own
    theme toggle, and through localStorage it would outlive the page. So the mount is
    shown as source and never rendered here. */}
<ThemeProvider defaultTheme="dark" storageKey="jz-theme" />`}
      >
        <Card variant="subtle" className="w-full">
          <p className="text-sm text-tertiary">Nothing to preview, on purpose. Flip to Code.</p>
        </Card>
      </ExampleBlock>
    </section>
  );
}

/* ---------------------------------------------------------------------------- 7 · the reference */

const IMPORT_CODE = `import { JenosizeUIProvider } from "jenosize-ui";
// or, as its own entry point:
import { JenosizeUIProvider, type LinkComponent, type LinkProps } from "jenosize-ui/provider";

{/* Every prop is optional. Mounting it with none set is a no-op by design — which is what
    made adding this layer to 22 components leave every pixel baseline untouched. */}
<JenosizeUIProvider>{children}</JenosizeUIProvider>`;

const PROPS: readonly { name: string; type: string; fallback: string }[] = [
  { name: "link", type: "ComponentType<LinkProps>", fallback: "a plain <a href>" },
  { name: "labels", type: "LibraryLabels", fallback: "the built-in English" },
  { name: "locale", type: "Locale (date-fns)", fallback: "enUS" },
  { name: "timeZone", type: "string (IANA)", fallback: "the runtime zone" },
  { name: "era", type: '"ce" | "be"', fallback: '"ce"' },
  { name: "weekStartsOn", type: '"locale" | "sunday" | … | "saturday"', fallback: '"monday"' },
];

/** The 23 scope keys. `dropzone` and `fileList` come from one folder, which is why 22 components
 *  publish 23 scopes. */
const SCOPES: readonly string[] = [
  "avatar",
  "badge",
  "breadcrumb",
  "calendar",
  "chart",
  "closeButton",
  "combobox",
  "dateInput",
  "datePicker",
  "dropzone",
  "field",
  "fileList",
  "headerNavigation",
  "input",
  "kanbanBoard",
  "numberInput",
  "pagination",
  "paymentInput",
  "sidebarNavigation",
  "table",
  "tag",
  "toast",
  "tree",
];

const WIRING_CODE = `import { useTranslation } from "react-i18next";
import { JenosizeUIProvider } from "jenosize-ui";
import { enUS, th } from "date-fns/locale";

function UIProvider({ children }) {
  const { t, i18n } = useTranslation();
  const isThai = i18n.language === "th";

  {/* Memoised: a fresh object every render would re-merge the whole table each time. */}
  const labels = React.useMemo(
    () => ({
      table: {
        selectRow: t("ui.table.selectRow"),
        {/* The plural lives in the app, where Intl.PluralRules already does. */}
        selectionCount: (c) => t("ui.table.selected", { count: c.count }),
      },
      pagination: { rowsPerPage: t("ui.pagination.rowsPerPage") },
    }),
    [t]
  );

  return (
    <JenosizeUIProvider labels={labels} locale={isThai ? th : enUS} era={isThai ? "be" : "ce"}>
      {children}
    </JenosizeUIProvider>
  );
}`;

function Reference() {
  return (
    <section id="reference" className="flex scroll-mt-28 flex-col gap-8">
      <Category divider="bottom" title="Reference" description="Five props, one import, and the whole key space by name." />

      <ExampleBlock title="Import" code={IMPORT_CODE}>
        <div className="flex w-full flex-col gap-2">
          {PROPS.map((p) => (
            <Card key={p.name} padding="sm">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <code className="font-mono text-xs font-semibold text-primary">{p.name}</code>
                <code className="font-mono text-xs text-tertiary">{p.type}</code>
              </div>
              <p className="mt-1 text-xs text-quaternary">
                unset ⇒ <span className="text-tertiary">{p.fallback}</span>
              </p>
            </Card>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="The key space"
        description="23 scopes across 22 components — dropzone and fileList ship from one folder. Every key inside a scope is optional, and the ~110 of them are tabulated in docs/i18n-policy.md rather than reprinted here."
        code={`{/* One labels.ts per component folder holds the defaults and derives the override type. */}
const NUMBER_INPUT_LABELS = {
  decrease: "Decrease",
  increase: "Increase",
} satisfies LabelTable;

{/* Defaults are passed INTO useLabels, never held in a central registry: one module
    importing all 22 tables would drag Table and Calendar into a Badge-only bundle,
    which is the exact claim \`pnpm treeshake:check\` exists to defend. */}
const t = useLabels("numberInput", NUMBER_INPUT_LABELS, labels);
t.decrease;                        // a fixed key is a property
t.columnInfo({ header: "Email" }); // a ctx key is a call`}
      >
        <div className="flex w-full flex-wrap gap-1.5">
          {SCOPES.map((s) => (
            <code key={s} className="rounded bg-tertiary px-1.5 py-0.5 font-mono text-xs text-tertiary">
              {s}
            </code>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Wiring it to an app's i18n runtime"
        description="The library ships English defaults and a seam — never a bundled translation. The th bundle is your file, fed from your own runtime."
        code={WIRING_CODE}
      >
        <Card variant="subtle" className="w-full">
          <p className="text-sm text-tertiary">
            Nothing to preview — this is the app's own wiring. Full doc: <code className="rounded bg-tertiary px-1 text-xs">docs/i18n-policy.md</code> and{" "}
            <code className="rounded bg-tertiary px-1 text-xs">docs/link-policy.md</code>.
          </p>
        </Card>
      </ExampleBlock>
    </section>
  );
}

export function ProviderPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Provider"
        description="JenosizeUIProvider — the four things an app declares once, at its root: what an href renders as, what the library's own copy says, and the date defaults. Every prop is optional, and mounting it with none set changes nothing."
        importLine={'import { JenosizeUIProvider } from "jenosize-ui";'}
      />
      <SectionNav sections={SECTIONS} />
      <KitchenSink />
      <LinkSection />
      <LabelsSection />
      <DatesSection />
      <NestingSection />
      <FamilySection />
      <Reference />
    </div>
  );
}
