import * as React from "react";

import { Card, cn, Avatar, Button, Indicator, Pagination, type PaginationAlign, type PaginationColor, type PaginationVariant } from "../../src";
import { CheckIcon, MinusIcon, RefreshCwIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** A labelled example row inside a reference block. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Card variant="outlined" padding="sm" className="w-full">
      <p className="mb-2 font-mono text-xs text-tertiary">{label}</p>
      {children}
    </Card>
  );
}

/* ─────────────────────────────────────────────────────────────────────── data */

const NAMES = [
  "Amara Okafor",
  "Ben Whitfield",
  "Chloe Nakamura",
  "Diego Ferreira",
  "Elin Sandberg",
  "Farid Haddad",
  "Grace Mbeki",
  "Hugo Lindqvist",
  "Iris Delacroix",
  "Jonas Petersen",
  "Keiko Tanaka",
  "Luca Bianchi",
] as const;

const ROLES = ["Admin", "Member", "Viewer"] as const;
const STATUSES = ["active", "invited", "archived"] as const;
const STATUS_COLOR = { active: "success", invited: "warning", archived: "neutral" } as const;

interface Person {
  id: string;
  name: string;
  email: string;
  role: (typeof ROLES)[number];
  status: (typeof STATUSES)[number];
}

const PEOPLE: Person[] = Array.from({ length: 43 }, (_, i) => {
  const name = NAMES[i % NAMES.length] ?? "Unknown Person";
  const handle = name.toLowerCase().replace(" ", ".");
  return {
    id: `p-${i + 1}`,
    name: i < NAMES.length ? name : `${name} ${Math.floor(i / NAMES.length) + 1}`,
    email: `${handle}${i < NAMES.length ? "" : Math.floor(i / NAMES.length) + 1}@example.com`,
    role: ROLES[i % ROLES.length] ?? "Member",
    status: STATUSES[i % STATUSES.length] ?? "active",
  };
});

function PersonRow({ person }: { person: Person }) {
  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <Avatar name={person.name} size="sm" />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium text-primary">{person.name}</span>
        <span className="truncate text-sm text-tertiary">{person.email}</span>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Indicator color={STATUS_COLOR[person.status]} size="sm" label={person.status} />
        <span className="w-16 text-right text-sm text-tertiary">{person.role}</span>
      </div>
    </li>
  );
}

/* ─────────────────────────────────────────────────────────────────────── page */

const PAGINATION_LABELS_NOTE =
  "The readout is a sentence the library owns in two halves — `page` before the number, `ofTotal` after it — because under `goto` the middle of that sentence is an input, and a label returns a string, so it cannot wrap a node. `results` carries its own plural branch.";

const PAGINATION_LABELS_CODE = `import { JenosizeUIProvider, Pagination } from "jenosize-ui";

<JenosizeUIProvider
  labels={{
    pagination: {
      nav: "การแบ่งหน้า",
      // Two keys bracketing the number: \`หน้า\` [3] \`จาก 12\`.
      page: "หน้า",
      ofTotal: (c) => \`จาก \${c.total}\`,
      rowsPerPage: "แถวต่อหน้า",
      previous: "ก่อนหน้า",
      next: "ถัดไป",
      // \`formatted\` is already locale-grouped ("1,204"); \`count\` is there for a plural
      // rule the app owns. Thai has one form where English needs two.
      results: (c) => \`\${c.formatted} รายการ\`,
    },
  }}
>
  {children}
</JenosizeUIProvider>

<Pagination page={2} pageCount={9} onPageChange={setPage} labels={{ page: "หน้า" }} />`;

export function PaginationPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Pagination"
        description="Page navigation for a table, a card grid, or any paged list. State is always the caller's — this renders it and emits intent. Responsive via CONTAINER queries, because the footer's width has nothing to do with the window's."
        importLine='import { Pagination } from "jenosize-ui"'
      />

      <KitchenSink />

      <section className="flex flex-col gap-10">
        <Category
          divider="bottom"
          title="Stories"
          description="What a page strip is FOR — a real paged list first, then the behaviours a variant grid can never show."
        />
        <ResultsListStory />
        <ResponsiveTiersStory />
        <WindowStory />
        <GoToPageStory />
        <QuantityStory />
        <DisabledStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          title="Reference"
          description="Every variant, alignment, window and state. Toggle the theme on each block — all of it is owed in light AND dark."
        />
        <VariantsReference />
        <AlignmentReference />
        <ColorReference />
        <GotoReference />
        <SiblingCountReference />
        <MetadataReference />
        <StatesReference />
      </section>
      <LabelsBlock note={PAGINATION_LABELS_NOTE} code={PAGINATION_LABELS_CODE} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────── kitchen sink */

const VARIANTS: PaginationVariant[] = ["numbered", "compact", "minimal"];
const ALIGNS: PaginationAlign[] = ["start", "center", "end", "between"];
const COLORS: PaginationColor[] = ["brand", "neutral"];
const PAGE_COUNTS = ["1", "2", "7", "8", "24", "4832"] as const;
const SIBLINGS = ["0", "1", "2", "3"] as const;
const PAGE_SIZES = ["off", "10", "25", "50"] as const;
const SIZE_OPTION_SETS = {
  "10 · 25 · 50 · 100": [10, 25, 50, 100],
  "12 · 24 · 48": [12, 24, 48],
  "5 · 10": [5, 10],
} as const;
const WIDTHS = ["full", "760", "700", "500", "380"] as const;

function buildPaginationCode(state: {
  variant: PaginationVariant;
  align: PaginationAlign;
  color: PaginationColor;
  goto: boolean;
  pageCount: number;
  siblingCount: number;
  pageSize: number | undefined;
  sizeOptions: readonly number[] | undefined;
  totalItems: number | undefined;
  disabled: boolean;
}) {
  const lines = ["const [page, setPage] = useState(1);"];
  if (state.pageSize !== undefined) lines.push(`const [pageSize, setPageSize] = useState(${state.pageSize});`);
  lines.push("", "<Pagination", "  page={page}", `  pageCount={${state.pageCount}}`, "  onPageChange={setPage}");
  if (state.variant !== "numbered") lines.push(`  variant="${state.variant}"`);
  if (state.align !== "between") lines.push(`  align="${state.align}"`);
  if (state.color !== "brand") lines.push(`  color="${state.color}"`);
  if (state.goto) lines.push("  goto");
  if (state.siblingCount !== 1) lines.push(`  siblingCount={${state.siblingCount}}`);
  if (state.pageSize !== undefined) {
    lines.push("  pageSize={pageSize}", "  onPageSizeChange={setPageSize}");
    if (state.sizeOptions) lines.push(`  pageSizeOptions={[${state.sizeOptions.join(", ")}]}`);
  }
  if (state.totalItems !== undefined) lines.push(`  totalItems={${state.totalItems}}`);
  if (state.disabled) lines.push("  disabled");
  lines.push("/>");
  return lines.join("\n");
}

function KitchenSink() {
  const [variant, setVariant] = React.useState<PaginationVariant>("numbered");
  const [align, setAlign] = React.useState<PaginationAlign>("between");
  const [color, setColor] = React.useState<PaginationColor>("brand");
  const [goto, setGoto] = React.useState(false);
  const [pageCountKey, setPageCountKey] = React.useState<(typeof PAGE_COUNTS)[number]>("24");
  const [siblingKey, setSiblingKey] = React.useState<(typeof SIBLINGS)[number]>("1");
  const [pageSizeKey, setPageSizeKey] = React.useState<(typeof PAGE_SIZES)[number]>("10");
  const [sizeSetKey, setSizeSetKey] = React.useState<keyof typeof SIZE_OPTION_SETS>("10 · 25 · 50 · 100");
  const [showTotal, setShowTotal] = React.useState(true);
  const [disabled, setDisabled] = React.useState(false);
  const [widthKey, setWidthKey] = React.useState<(typeof WIDTHS)[number]>("full");
  const [page, setPage] = React.useState(1);

  const pageCount = Number(pageCountKey);
  const siblingCount = Number(siblingKey);
  const pageSize = pageSizeKey === "off" ? undefined : Number(pageSizeKey);
  const sizeOptions = sizeSetKey === "10 · 25 · 50 · 100" ? undefined : SIZE_OPTION_SETS[sizeSetKey];
  // A believable total: not a round multiple, but still exactly `pageCount` pages' worth.
  const totalItems = showTotal ? pageCount * (pageSize ?? 10) - 3 : undefined;

  const setPageCount = (next: (typeof PAGE_COUNTS)[number]) => {
    setPageCountKey(next);
    setPage((p) => Math.min(p, Number(next)));
  };

  return (
    <section className="flex flex-col gap-4">
      <Category divider="bottom" title="Playground" description="Every prop, live. Narrow the container to watch the tiers drop." />
      <Card variant="outlined" padding="lg" className="flex flex-col gap-6">
        <ControlPanel className="grid grid-cols-2 items-end gap-4 sm:grid-cols-4">
          <ControlSelect label="Variant" value={variant} options={VARIANTS} onChange={setVariant} />
          <ControlSelect label="Align" value={align} options={ALIGNS} onChange={setAlign} />
          <ControlSelect label="Color" value={color} options={COLORS} onChange={setColor} />
          <ControlSelect label="Page count" value={pageCountKey} options={PAGE_COUNTS} onChange={setPageCount} />
          <ControlSelect label="Sibling count" value={siblingKey} options={SIBLINGS} onChange={setSiblingKey} />
          <ControlSelect label="Rows per page" value={pageSizeKey} options={PAGE_SIZES} onChange={setPageSizeKey} />
          <ControlSelect
            label="Size options"
            value={sizeSetKey}
            options={Object.keys(SIZE_OPTION_SETS) as Array<keyof typeof SIZE_OPTION_SETS>}
            onChange={setSizeSetKey}
          />
          <ControlSelect label="Container width" value={widthKey} options={WIDTHS} onChange={setWidthKey} />
          <ControlToggle label="Go to page" checked={goto} onChange={setGoto} />
          <ControlToggle label="Total readout" checked={showTotal} onChange={setShowTotal} />
          <ControlToggle label="Disabled" checked={disabled} onChange={setDisabled} />
        </ControlPanel>

        <Card variant="outlined" className="flex min-h-[120px] items-center">
          {/* `w-full` is load-bearing: the box above is a flex row, so a width-less child would
              shrink to content and the nav's own container query would read ~0 — silently pinning
              the "full" setting to the narrowest tier. The inline width overrides it per setting. */}
          <div className="w-full max-w-full" style={widthKey === "full" ? undefined : { width: `${widthKey}px` }}>
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              variant={variant}
              align={align}
              color={color}
              goto={goto}
              siblingCount={siblingCount}
              pageSize={pageSize}
              pageSizeOptions={sizeOptions}
              onPageSizeChange={pageSize === undefined ? undefined : () => {}}
              totalItems={totalItems}
              disabled={disabled}
            />
          </div>
        </Card>
      </Card>
      <CodeBlock code={buildPaginationCode({ variant, align, color, goto, pageCount, siblingCount, pageSize, sizeOptions, totalItems, disabled })} />
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────── the stories */

const RESULTS_CODE = `const [page, setPage] = useState(1);
const [pageSize, setPageSize] = useState(10);

const pageCount = Math.max(1, Math.ceil(people.length / pageSize));
const visible = people.slice((page - 1) * pageSize, page * pageSize);

<Card variant="outlined" padding="none" className="w-full overflow-hidden">
  <ul className="divide-y divide-border-secondary">
    {visible.map((person) => (
      <li key={person.id} className="flex items-center gap-3 px-4 py-2.5">
        <Avatar name={person.name} size="sm" />
        <span className="text-sm font-medium text-primary">{person.name}</span>
      </li>
    ))}
  </ul>

  {/* the footer owns the strip — Pagination knows nothing about the list above it */}
  <div className="border-t border-secondary p-4">
    <Pagination
      page={page}
      pageCount={pageCount}
      onPageChange={setPage}
      pageSize={pageSize}
      onPageSizeChange={(size) => {
        // re-anchor on the row you were already looking at, instead of
        // dumping you on page 5 of 2 (which Pagination would then clamp)
        setPage(Math.floor(((page - 1) * pageSize) / size) + 1);
        setPageSize(size);
      }}
      totalItems={people.length}
    />
  </div>
</Card>`;

function ResultsListStory() {
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const pageCount = Math.max(1, Math.ceil(PEOPLE.length / pageSize));
  const visible = PEOPLE.slice((page - 1) * pageSize, page * pageSize);

  return (
    <ExampleBlock
      hero
      title="A paged list — the actual job"
      description="43 people, ten at a time. Pagination renders state and emits intent; slicing the list stays yours. Change rows per page and the story is the re-anchor: the page is recomputed from the row you were already looking at, so 25-per-page from page 3 lands on page 1 rather than on a page that no longer exists."
      code={RESULTS_CODE}
    >
      <Card variant="outlined" padding="none" className="w-full overflow-hidden">
        <ul className="divide-y divide-border-secondary">
          {visible.map((person) => (
            <PersonRow key={person.id} person={person} />
          ))}
        </ul>
        <div className="border-t border-secondary p-4">
          <Pagination
            page={page}
            pageCount={pageCount}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPage(Math.floor(((page - 1) * pageSize) / size) + 1);
              setPageSize(size);
            }}
            totalItems={PEOPLE.length}
          />
        </div>
      </Card>
    </ExampleBlock>
  );
}

const TIER_STEPS = [
  { min: 0, query: "always", label: "Prev / next + “Page 3 of 24”", note: "the floor — this never drops, at any width" },
  { min: 480, query: "@[30rem]", label: "Rows per page", note: "the select joins on the left" },
  { min: 672, query: "@[42rem]", label: "Total readout", note: "“240 results” — and the rule that separates it from the select" },
  {
    min: 736,
    query: "@[46rem]",
    label: "First / last + the number strip",
    note: "the strip takes over and the “Page X of Y” readout steps aside — to the FRONT of the metadata row when goto keeps it",
  },
] as const;

const TIER_WIDTHS = ["380", "500", "700", "760"] as const;

function ResponsiveTiersStory() {
  const [widthKey, setWidthKey] = React.useState<(typeof TIER_WIDTHS)[number]>("380");
  const [variant, setVariant] = React.useState<PaginationVariant>("numbered");
  const [page, setPage] = React.useState(3);
  const width = Number(widthKey);

  return (
    <StoryPlayground
      title="Four tiers, keyed to the CARD — not the window"
      description="A table beside a sidebar is narrow on a 27-inch display, so the breakpoints are container queries on the nav itself. Drag the width down and the strip sheds a tier at a time; the prev / next pair and “Page 3 of 24” always survive. Watch the metadata separators too — a rule is tied to the later of the two tiers it sits between, so it never appears against a member that has not arrived. Nothing here reacts to the browser width."
      controls={
        <>
          <ControlSelect label="Container width (px)" value={widthKey} options={TIER_WIDTHS} onChange={setWidthKey} />
          <ControlSelect label="Variant" value={variant} options={VARIANTS} onChange={setVariant} />
        </>
      }
      preview={
        <div className="flex flex-col gap-5">
          {/* `padding="none"` is load-bearing, not a style choice: `container-type: inline-size`
              measures the CONTENT box, so a `padding="sm"` here would put the query 24px below the
              number on the control — and the checklist below (derived from that number) would start
              claiming tiers that aren't actually live. */}
          <Card variant="outlined" padding="none" className="max-w-full overflow-hidden" style={{ width: `${width}px` }}>
            <Pagination page={page} pageCount={24} onPageChange={setPage} variant={variant} pageSize={10} onPageSizeChange={() => {}} totalItems={240} />
          </Card>
          <ul className="flex flex-col gap-1.5">
            {TIER_STEPS.map((tier) => {
              // The top tier is the numbered variant's alone — compact and minimal have no strip
              // to reveal, so it stays struck out however wide the card gets.
              const live = width >= tier.min && (tier.min < 736 || variant === "numbered");
              const label = tier.min === 0 && variant === "minimal" ? "Arrows only" : tier.label;
              return (
                <li key={tier.query} className="flex items-start gap-2 text-sm">
                  {live ? (
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-success-primary" />
                  ) : (
                    <MinusIcon className="mt-0.5 size-4 shrink-0 text-quaternary" />
                  )}
                  <span className={live ? "text-primary" : "text-quaternary"}>
                    <span className="font-medium">{label}</span> <span className="font-mono text-xs">{tier.query}</span> — {tier.note}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      }
      footer={
        <CodeBlock
          code={`{/* the container query reads THIS box, so the same strip renders differently
    in a full-bleed table footer and in a 380px card */}
<div style={{ width: ${width} }}>
  <Pagination
    page={page}
    pageCount={24}
    onPageChange={setPage}${variant === "numbered" ? "" : `\n    variant="${variant}"`}
    pageSize={10}
    onPageSizeChange={setPageSize}
    totalItems={240}
  />
</div>`}
        />
      }
    />
  );
}

const WINDOW_PAGES = [1, 2, 3, 12, 22, 23, 24] as const;

function WindowStory() {
  const [siblingKey, setSiblingKey] = React.useState<(typeof SIBLINGS)[number]>("1");
  const [page, setPage] = React.useState(1);
  const siblingCount = Number(siblingKey);
  const slots = siblingCount * 2 + 5;

  return (
    <StoryPlayground
      title="The window never reflows"
      description={
        <>
          The strip is a fixed <span className="font-mono text-xs">siblingCount × 2 + 5</span> slots wide, and the ellipsis occupies a full page-button square —
          so the arrows sit in exactly the same place on page 1, page 12 and page 24. Walk the live one and watch the right-hand arrows: they do not move a
          pixel.
        </>
      }
      controls={<ControlSelect label="Sibling count" value={siblingKey} options={SIBLINGS} onChange={setSiblingKey} />}
      preview={
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-tertiary">
              Live — {slots} slots at siblingCount={siblingCount}
            </p>
            <Pagination page={page} pageCount={24} onPageChange={setPage} siblingCount={siblingCount} align="end" />
          </div>
          <div className="flex flex-col gap-2 border-t border-secondary pt-4">
            <p className="text-xs font-medium text-tertiary">Every window shape, stacked — head · middle · tail</p>
            {WINDOW_PAGES.map((p) => (
              <Pagination key={p} page={p} pageCount={24} onPageChange={() => {}} siblingCount={siblingCount} align="end" />
            ))}
          </div>
        </div>
      }
      footer={
        <CodeBlock
          code={`{/* fixed at ${slots} slots, whatever page you are on — siblingCount={0}
    is the legitimate compact window: [1 … 12 … 24] */}
<Pagination page={page} pageCount={24} onPageChange={setPage} siblingCount={${siblingCount}} align="end" />`}
        />
      }
    />
  );
}

function GoToPageStory() {
  const [page, setPage] = React.useState(3);

  return (
    <ExampleBlock
      title="Go-to-page clamps, and junk reverts"
      description="goto turns the page readout into a field you can type into — here on compact, where it replaces the static number. It commits on Enter or blur: type 999 and you land on the last page, type letters and it silently returns to where you were. An error message for “you typed a letter in a page box” would be noise, and it is a text input — not a number one — so a partially-typed value never gets fought by the browser."
      code={`{/* the goto field commits on Enter or blur; Escape abandons the draft */}
<div style={{ width: 380 }}>
  <Pagination goto variant="compact" page={page} pageCount={12} onPageChange={setPage} />
</div>`}
    >
      <div className="flex w-full flex-col gap-3">
        <Card variant="outlined" padding="none" className="max-w-full" style={{ width: "380px" }}>
          <Pagination goto variant="compact" page={page} pageCount={12} onPageChange={setPage} />
        </Card>
        <p className="text-sm text-tertiary">
          Committed page: <span className="font-medium text-primary tabular-nums">{page}</span> of 12 — the field never reports an out-of-range value upward.
        </p>
      </div>
    </ExampleBlock>
  );
}

const QUANTITIES = [
  { pageCount: 1, page: 1, note: "one page — every arrow is dead, and the strip is a single square" },
  { pageCount: 2, page: 1, note: "two pages — under the 7 slots, so no ellipsis is needed" },
  { pageCount: 7, page: 4, note: "exactly the slot count — still the whole run, no ellipsis" },
  { pageCount: 8, page: 4, note: "one over — the ellipsis appears and the window starts sliding" },
  { pageCount: 4832, page: 2417, note: "four-digit pages widen every square; the total readout groups its thousands" },
] as const;

function QuantityStory() {
  return (
    <ExampleBlock
      title="One page, seven pages, 4,832 pages"
      description="The strip holds 7 slots at the default siblingCount, so a run of 7 or fewer renders whole and the ellipsis simply never appears. On a single page both arrows AND the first/last buttons are disabled together — there is nowhere to go, and the control says so rather than vanishing."
      code={QUANTITIES.map(
        (q) =>
          `{/* ${q.note} */}\n<Pagination page={${q.page}} pageCount={${q.pageCount}} onPageChange={setPage} totalItems={${q.pageCount * 10}} pageSize={10} onPageSizeChange={setPageSize} />`
      ).join("\n\n")}
    >
      <div className="flex w-full flex-col gap-4">
        {QUANTITIES.map((q) => (
          <Row key={q.pageCount} label={`pageCount={${q.pageCount}} — ${q.note}`}>
            <Pagination page={q.page} pageCount={q.pageCount} onPageChange={() => {}} totalItems={q.pageCount * 10} pageSize={10} onPageSizeChange={() => {}} />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function DisabledStory() {
  const [page, setPage] = React.useState(4);
  const [pending, setPending] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const refetch = () => {
    setPending(true);
    timer.current = setTimeout(() => setPending(false), 1400);
  };

  return (
    <ExampleBlock
      title="Inert while the page behind it is in flight"
      description="One `disabled` covers the whole strip — arrows, first/last, the number buttons, the go-to field and the rows-per-page select — so a double-click during a fetch can't queue a second page change. The control stays in place at 50% rather than disappearing, so the footer never jumps."
      code={`const [pending, setPending] = useState(false);

<Pagination
  page={page}
  pageCount={12}
  onPageChange={async (next) => {
    setPending(true);
    await fetchPage(next);
    setPage(next);
    setPending(false);
  }}
  pageSize={10}
  onPageSizeChange={setPageSize}
  totalItems={120}
  disabled={pending}
/>`}
    >
      <div className="flex w-full flex-col gap-3">
        <Button variant="secondary" size="sm" leading={<RefreshCwIcon />} onClick={refetch} disabled={pending}>
          {pending ? "Fetching…" : "Simulate a fetch"}
        </Button>
        <Card variant="outlined" padding="sm">
          <Pagination page={page} pageCount={12} onPageChange={setPage} pageSize={10} onPageSizeChange={() => {}} totalItems={120} disabled={pending} />
        </Card>
      </div>
    </ExampleBlock>
  );
}

/* ────────────────────────────────────────────────────────────────── reference */

function VariantsReference() {
  return (
    <ExampleBlock
      title="Variants"
      description="numbered — the full strip · compact — arrows plus a read-only “Page X of Y” · minimal — arrows only, for a card footer with no room to spare."
      code={VARIANTS.map((v) => `{/* ${v} */}\n<Pagination variant="${v}" page={3} pageCount={12} onPageChange={setPage} />`).join("\n\n")}
    >
      <div className="flex w-full flex-col gap-4">
        {VARIANTS.map((v) => (
          <Row key={v} label={`variant="${v}"`}>
            <Pagination variant={v} page={3} pageCount={12} onPageChange={() => {}} />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function AlignmentReference() {
  return (
    <ExampleBlock
      title="Alignment"
      description="between is the default and the one a card footer wants — metadata left, controls right. The other three ignore the split and pack the whole nav to one side."
      code={ALIGNS.map((a) => `<Pagination align="${a}" variant="compact" page={3} pageCount={12} onPageChange={setPage} totalItems={120} />`).join("\n\n")}
    >
      <div className="flex w-full flex-col gap-4">
        {ALIGNS.map((a) => (
          <Row key={a} label={`align="${a}"`}>
            <Pagination align={a} variant="compact" page={3} pageCount={12} onPageChange={() => {}} totalItems={120} />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function ColorReference() {
  return (
    <ExampleBlock
      title="Color"
      description="One table tints the whole strip — the current page's fill AND the hover state of every number, arrow and first/last button. brand is the default and says “you are here” the way SidebarNavigation's current row and Tabs' underline do; neutral is the quiet admin-shell footer. Two members, not the library's six semantic tones: a page strip is navigation, so success/warning/error would state a condition it cannot have. Hover a number and an arrow in each row: the arrow's outlined box is the same in both rows — it is rest state only, so the wash under the pointer is still the tone's."
      code={COLORS.map((c) => `{/* ${c} */}\n<Pagination color="${c}" page={3} pageCount={24} onPageChange={setPage} align="end" />`).join("\n\n")}
    >
      <div className="flex w-full flex-col gap-4">
        {COLORS.map((c) => (
          <Row key={c} label={`color="${c}"`}>
            <Pagination color={c} page={3} pageCount={24} onPageChange={() => {}} align="end" />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function GotoReference() {
  return (
    <ExampleBlock
      title="Go to page"
      description="goto is independent of variant — it answers “can I type a page number?”, not “how is the strip shaped”, so setting both is meaningful. numbered keeps its strip and gains the field at every width; compact swaps its static number for the field; minimal renders the field alone, with no words, so “arrows only” still describes it. Without goto, numbered's narrow tier reads exactly like compact. In numbered the field LEADS the metadata row as “Page [3] of 24”, as far from the strip as the row allows — the strip already ends in the last page, so the two would otherwise print 24 twice."
      code={VARIANTS.map((v) => `{/* ${v} */}\n<Pagination goto variant="${v}" page={3} pageCount={24} onPageChange={setPage} align="end" />`).join("\n\n")}
    >
      <div className="flex w-full flex-col gap-4">
        {VARIANTS.map((v) => (
          <Row key={v} label={`goto variant="${v}"`}>
            <Pagination goto variant={v} page={3} pageCount={24} onPageChange={() => {}} align="end" />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function SiblingCountReference() {
  return (
    <ExampleBlock
      title="Sibling count"
      description="Pages shown either side of the current one, which fixes the strip at siblingCount × 2 + 5 slots. 0 is the legitimate compact window; a negative or fractional value is caught by a dev warning, not clamped away."
      code={SIBLINGS.map((s) => `{/* ${Number(s) * 2 + 5} slots */}\n<Pagination siblingCount={${s}} page={12} pageCount={24} onPageChange={setPage} />`).join(
        "\n\n"
      )}
    >
      <div className="flex w-full flex-col gap-4">
        {SIBLINGS.map((s) => (
          <Row key={s} label={`siblingCount={${s}} — ${Number(s) * 2 + 5} slots`}>
            <Pagination siblingCount={Number(s)} page={12} pageCount={24} onPageChange={() => {}} align="end" />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function MetadataReference() {
  return (
    <ExampleBlock
      title="The metadata row, and the separators between it"
      description="Every left-hand piece is opt-in and independent: the select needs pageSize AND onPageSizeChange (a size with no handler would be a control you can't move), the readout needs only totalItems, the page field needs goto. Order is fixed — page field, select, readout — and a hairline appears only BETWEEN two present members. Read the rules down the rows: none, none, none, one, two. Nothing here places them by hand; each takes the later of the two container tiers it divides, so it cannot outlive either neighbour."
      code={`{/* neither — controls only */}
<Pagination page={3} pageCount={12} onPageChange={setPage} />

{/* the readout alone — one member, so no rule */}
<Pagination page={3} pageCount={12} onPageChange={setPage} totalItems={117} />

{/* the select alone — likewise */}
<Pagination page={3} pageCount={12} onPageChange={setPage} pageSize={10} onPageSizeChange={setPageSize} />

{/* two members, on a custom size ladder — ONE rule */}
<Pagination
  page={3}
  pageCount={12}
  onPageChange={setPage}
  pageSize={12}
  pageSizeOptions={[12, 24, 48]}
  onPageSizeChange={setPageSize}
  totalItems={1}
/>

{/* all three — two rules, and the page field leads */}
<Pagination
  goto
  page={3}
  pageCount={12}
  onPageChange={setPage}
  pageSize={10}
  onPageSizeChange={setPageSize}
  totalItems={117}
/>`}
    >
      <div className="flex w-full flex-col gap-4">
        <Row label="neither">
          <Pagination page={3} pageCount={12} onPageChange={() => {}} />
        </Row>
        <Row label="totalItems={117}">
          <Pagination page={3} pageCount={12} onPageChange={() => {}} totalItems={117} />
        </Row>
        <Row label="pageSize={10} + onPageSizeChange">
          <Pagination page={3} pageCount={12} onPageChange={() => {}} pageSize={10} onPageSizeChange={() => {}} />
        </Row>
        <Row label="pageSizeOptions={[12, 24, 48]} + totalItems={1} — one rule, and the singular “result”">
          <Pagination page={3} pageCount={12} onPageChange={() => {}} pageSize={12} pageSizeOptions={[12, 24, 48]} onPageSizeChange={() => {}} totalItems={1} />
        </Row>
        <Row label="goto + both — two rules, “Page [3] of 12” first">
          <Pagination goto page={3} pageCount={12} onPageChange={() => {}} pageSize={10} onPageSizeChange={() => {}} totalItems={117} />
        </Row>
      </div>
    </ExampleBlock>
  );
}

function StatesReference() {
  return (
    <ExampleBlock
      title="States"
      description='The current page is the one filled square and carries aria-current="page"; the arrows disable at each end independently, and disabled fades the whole nav without removing it. Hover and focus a page button in both themes — the ring is an offset outline so adjacent squares never clip it. Only the four arrows wear the outlined box: a number is a value you pick, an arrow is a control you press. The box is a ring rather than a border precisely so a boxed arrow still measures the same 36px as the bare number beside it.'
      code={`{/* first page — back + first are dead */}
<Pagination page={1} pageCount={12} onPageChange={setPage} />

{/* last page — forward + last are dead */}
<Pagination page={12} pageCount={12} onPageChange={setPage} />

{/* single page — every control is dead */}
<Pagination page={1} pageCount={1} onPageChange={setPage} />

{/* disabled — including the rows-per-page select */}
<Pagination page={4} pageCount={12} onPageChange={setPage} pageSize={10} onPageSizeChange={setPageSize} totalItems={120} disabled />`}
    >
      <div className="flex w-full flex-col gap-4">
        <Row label="page={1} — first">
          <Pagination page={1} pageCount={12} onPageChange={() => {}} />
        </Row>
        <Row label="page={12} of 12 — last">
          <Pagination page={12} pageCount={12} onPageChange={() => {}} />
        </Row>
        <Row label="pageCount={1} — nowhere to go">
          <Pagination page={1} pageCount={1} onPageChange={() => {}} />
        </Row>
        <Row label="disabled">
          <Pagination page={4} pageCount={12} onPageChange={() => {}} pageSize={10} onPageSizeChange={() => {}} totalItems={120} disabled />
        </Row>
      </div>
    </ExampleBlock>
  );
}

/**
 * This page's stage geometry, bound once so every story below stays consistent.
 *
 * `layout="stack"` is not cosmetic here: Pagination is a container-query component, and the
 * default side-column stage leaves ~490px — below the 46rem tier — so every story in it would
 * silently render the narrow fallback and never the number strip it is meant to be showing.
 * Stacking the controls above a full-width stage keeps the container at ~764px.
 */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return (
    <StoryPlaygroundBase
      layout="stack"
      controlsClassName="grid grid-cols-2 items-end gap-4 sm:grid-cols-4"
      stageClassName={cn("block min-h-0 min-w-0 p-4", stageClassName)}
      {...props}
    />
  );
}
