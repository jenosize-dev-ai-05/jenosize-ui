import * as React from "react";

import { Pagination, type PaginationAlign, type PaginationDensity, type PaginationVariant } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

const VARIANTS: PaginationVariant[] = ["numbered", "compact", "minimal"];
const ALIGNS: PaginationAlign[] = ["start", "center", "end", "between"];
const DENSITIES: PaginationDensity[] = ["default", "compact"];
const PAGE_COUNTS = ["1", "5", "8", "24"] as const;

function buildPaginationCode(state: {
  variant: PaginationVariant;
  align: PaginationAlign;
  density: PaginationDensity;
  pageCount: number;
  pageSize: boolean;
  total: boolean;
}) {
  const lines = ["const [page, setPage] = useState(1);", "", "<Pagination", "  page={page}", `  pageCount={${state.pageCount}}`, "  onPageChange={setPage}"];
  if (state.variant !== "numbered") lines.push(`  variant="${state.variant}"`);
  if (state.align !== "between") lines.push(`  align="${state.align}"`);
  if (state.density !== "default") lines.push(`  density="${state.density}"`);
  if (state.pageSize) lines.push("  pageSize={10}", "  onPageSizeChange={() => {}}");
  if (state.total) lines.push(`  totalItems={${state.pageCount * 10}}`);
  lines.push("/>");
  return lines.join("\n");
}

export function PaginationPage() {
  const [variant, setVariant] = React.useState<PaginationVariant>("numbered");
  const [align, setAlign] = React.useState<PaginationAlign>("between");
  const [density, setDensity] = React.useState<PaginationDensity>("default");
  const [pageCountKey, setPageCountKey] = React.useState<(typeof PAGE_COUNTS)[number]>("24");
  const [showPageSize, setShowPageSize] = React.useState(true);
  const [showTotal, setShowTotal] = React.useState(true);
  const [page, setPage] = React.useState(1);

  const pageCount = Number(pageCountKey);
  const [narrow, setNarrow] = React.useState(false);

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Pagination"
        description="Page navigation for a table, a card grid, or any paged list. Responsive via container queries, because the footer's width has nothing to do with the window's."
        importLine='import { Pagination } from "jenosizeui"'
      />

      {/* ── 1. kitchen sink ─────────────────────────────────────────────────── */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-fg">Playground</h2>
          <p className="text-sm text-fg-muted">Every prop, live. Narrow the container to watch the tiers drop.</p>
        </div>
        <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-h-[160px] items-center rounded-lg border border-border bg-bg p-4">
            <div className={narrow ? "w-[380px] max-w-full" : "w-full"}>
              <Pagination
                page={page}
                pageCount={pageCount}
                onPageChange={setPage}
                variant={variant}
                align={align}
                density={density}
                pageSize={showPageSize ? 10 : undefined}
                onPageSizeChange={showPageSize ? () => {} : undefined}
                totalItems={showTotal ? pageCount * 10 : undefined}
              />
            </div>
          </div>
          <ControlPanel>
            <ControlSelect label="Variant" value={variant} options={VARIANTS} onChange={setVariant} />
            <ControlSelect label="Align" value={align} options={ALIGNS} onChange={setAlign} />
            <ControlSelect label="Density" value={density} options={DENSITIES} onChange={setDensity} />
            <ControlSelect label="Page count" value={pageCountKey} options={PAGE_COUNTS} onChange={setPageCountKey} />
            <ControlToggle label="Rows per page" checked={showPageSize} onChange={setShowPageSize} />
            <ControlToggle label="Total readout" checked={showTotal} onChange={setShowTotal} />
            <ControlToggle label="Narrow container (380px)" checked={narrow} onChange={setNarrow} />
          </ControlPanel>
        </div>
        <CodeBlock code={buildPaginationCode({ variant, align, density, pageCount, pageSize: showPageSize, total: showTotal })} />
      </section>

      {/* ── 2. stories ──────────────────────────────────────────────────────── */}
      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-fg">Behaviour</h2>
          <p className="text-sm text-fg-muted">The parts a page strip gets wrong.</p>
        </div>

        <ExampleBlock
          hero
          title="The window never reflows"
          description="Fixed width (siblingCount × 2 + 5) with the ellipsis occupying a full page-button square — so the arrows stay in exactly the same place as you walk from page 1 to page 24."
          code={`const [page, setPage] = useState(1);

<Pagination page={page} pageCount={24} onPageChange={setPage} totalItems={240} pageSize={10} onPageSizeChange={() => {}} />`}
        >
          <WindowWalkthrough />
        </ExampleBlock>

        <ExampleBlock
          title="Go-to-page clamps and reverts"
          description="Type 999 and it lands on the last page; type letters and it silently returns to where you were. An error message for 'you typed a letter in a page box' would be noise."
          code={`{/* the numbered variant's page field commits on Enter or blur */}
<Pagination page={page} pageCount={12} onPageChange={setPage} />`}
        >
          <div className="w-full">
            <ClampDemo />
          </div>
        </ExampleBlock>
      </section>

      {/* ── 3. reference ────────────────────────────────────────────────────── */}
      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-fg">Reference</h2>
          <p className="text-sm text-fg-muted">Every variant and alignment.</p>
        </div>

        <ExampleBlock
          title="Variants"
          description="numbered — the full strip · compact — arrows plus 'Page X of Y' · minimal — arrows only."
          code={VARIANTS.map((v) => `<Pagination variant="${v}" page={3} pageCount={12} onPageChange={setPage} />`).join("\n\n")}
        >
          <div className="flex w-full flex-col gap-6">
            {VARIANTS.map((v) => (
              <div key={v} className="rounded-lg border border-border p-3">
                <p className="mb-2 text-xs font-semibold text-fg-quaternary">{v}</p>
                <Pagination variant={v} page={3} pageCount={12} onPageChange={() => {}} />
              </div>
            ))}
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Alignment"
          description="between is the default and the one a card footer wants — controls right, metadata left."
          code={ALIGNS.map((a) => `<Pagination align="${a}" variant="compact" page={3} pageCount={12} onPageChange={setPage} />`).join("\n\n")}
        >
          <div className="flex w-full flex-col gap-6">
            {ALIGNS.map((a) => (
              <div key={a} className="rounded-lg border border-border p-3">
                <p className="mb-2 text-xs font-semibold text-fg-quaternary">{a}</p>
                <Pagination align={a} variant="compact" page={3} pageCount={12} onPageChange={() => {}} />
              </div>
            ))}
          </div>
        </ExampleBlock>
      </section>
    </div>
  );
}

function WindowWalkthrough() {
  const [page, setPage] = React.useState(1);
  return (
    <div className="w-full">
      <Pagination page={page} pageCount={24} onPageChange={setPage} totalItems={240} pageSize={10} onPageSizeChange={() => {}} />
    </div>
  );
}

function ClampDemo() {
  const [page, setPage] = React.useState(3);
  return (
    <div className="flex flex-col gap-3">
      <Pagination page={page} pageCount={12} onPageChange={setPage} />
      <p className="text-sm text-fg-muted">
        Current page: <span className="font-medium text-fg tabular-nums">{page}</span> — the field never reports an out-of-range value upward.
      </p>
    </div>
  );
}
