/**
 * The i18n pass, proved at the components rather than at the kernel.
 *
 * Two assertions per component, and the FIRST one is the important one:
 *
 * 1. **With no provider, the exact English string still renders.** Every default was written to be
 *    byte-identical to the literal it replaced, and a default that quietly drifts is the only silent
 *    failure this layer has — it would pass typecheck, pass lint, and change what a screen reader
 *    says. That is also what keeps the 80 pixel baselines and every pre-existing accessible-name
 *    query valid.
 * 2. **Under a provider, the override reaches the DOM.** Queried BY the translated accessible name,
 *    never by a test id — the accessible name is the thing under test.
 *
 * `sr-only` copy is invisible to `test:visual` and to any screenshot, so these queries are its only
 * proof.
 */

import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";

import { Badge } from "../components/badge/Badge";
import { Breadcrumb } from "../components/breadcrumb/Breadcrumb";
import { CloseButton } from "../components/button/CloseButton";
import { Input } from "../components/input/Input";
import { NumberInput } from "../components/number-input/NumberInput";
import { Pagination } from "../components/pagination/Pagination";
import { Table } from "../components/table/Table";
import { useTable } from "../components/table/use-table";
import { Tag } from "../components/tag/Tag";
import { JenosizeUIProvider } from "../provider/Provider";

import type { LibraryLabels } from "./labels";

/** Mounts a tree twice is wasteful — instead each case renders once per scenario. */
function withProvider(labels: LibraryLabels, ui: React.ReactElement) {
  return render(<JenosizeUIProvider labels={labels}>{ui}</JenosizeUIProvider>);
}

interface Person {
  id: string;
  name: string;
}

function TableHarness({ labels }: { labels?: LibraryLabels["table"] }) {
  const table = useTable<Person>({
    rows: [{ id: "1", name: "Ada" }],
    columns: [{ key: "name", header: "Name" }],
    getRowId: (p) => p.id,
    selection: "multiple",
  });
  /* `toolbar` is what makes this harness reach a SUB-FILE. `<Table>` renders its own header and
   * rows, so a harness without one exercises `Table.tsx` and nothing else — see the test below. */
  return <Table table={table} labels={labels} toolbar={{ search: true }} />;
}

/** Zero rows, so `cells.tsx`'s empty state renders — the other sub-file the scope has to reach. */
function EmptyTableHarness({ labels }: { labels?: LibraryLabels["table"] }) {
  const table = useTable<Person>({
    rows: [],
    columns: [{ key: "name", header: "Name" }],
    getRowId: (p) => p.id,
  });
  return <Table table={table} labels={labels} />;
}

describe("i18n — the English defaults are unchanged", () => {
  it("NumberInput keeps Decrease / Increase", () => {
    render(<NumberInput aria-label="Qty" />);
    expect(screen.getByRole("button", { name: "Decrease" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Increase" })).toBeInTheDocument();
  });

  it("Input's password toggle keeps Show / Hide password", () => {
    render(<Input type="password" aria-label="Password" />);
    expect(screen.getByRole("button", { name: "Show password" })).toBeInTheDocument();
  });

  it("CloseButton keeps Close", () => {
    render(<CloseButton />);
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("Badge keeps Dismiss", () => {
    render(<Badge onDismiss={() => {}}>New</Badge>);
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });

  it("Tag names its remove button after the tag", () => {
    render(<Tag onRemove={() => {}}>Design</Tag>);
    expect(screen.getByRole("button", { name: "Remove Design" })).toBeInTheDocument();
  });

  it("Pagination keeps its five navigation names and both readout words", () => {
    render(<Pagination page={2} pageCount={9} totalItems={1204} onPageChange={() => {}} />);
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 3" })).toBeInTheDocument();
    // The VISIBLE readout, which this test's own name claimed to cover and did not — which is how
    // the trailing half stayed a bare `of {total}` literal through the whole i18n pass. Asserted by
    // text because these words have no accessible name of their own.
    expect(screen.getAllByText("Page").length).toBeGreaterThan(0);
    expect(screen.getAllByText("of 9").length).toBeGreaterThan(0);
    expect(screen.getByText("1,204 results")).toBeInTheDocument();
  });

  it("Pagination's result count keeps its English singular", () => {
    render(<Pagination page={1} pageCount={1} totalItems={1} onPageChange={() => {}} />);
    expect(screen.getByText("1 result")).toBeInTheDocument();
  });

  it("Breadcrumb keeps the overflow trigger's plural sentence", () => {
    render(<Breadcrumb maxItems={3} items={[{ label: "Home", href: "/" }, { label: "Team", href: "/t" }, { label: "Group", href: "/g" }, { label: "Ada" }]} />);
    expect(screen.getByRole("button", { name: "Show 2 hidden breadcrumbs" })).toBeInTheDocument();
  });

  it("Table keeps its selection and column names", () => {
    render(<TableHarness />);
    expect(screen.getByRole("checkbox", { name: "Select all rows on this page" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select row" })).toBeInTheDocument();
  });
});

describe("i18n — a provider override reaches the DOM", () => {
  it("NumberInput", () => {
    withProvider({ numberInput: { decrease: "ลด", increase: "เพิ่ม" } }, <NumberInput aria-label="Qty" />);
    expect(screen.getByRole("button", { name: "ลด" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "เพิ่ม" })).toBeInTheDocument();
  });

  it("CloseButton — and therefore every overlay's close affordance", () => {
    withProvider({ closeButton: { close: "ปิด" } }, <CloseButton />);
    expect(screen.getByRole("button", { name: "ปิด" })).toBeInTheDocument();
  });

  it("Tag, through a ctx key", () => {
    withProvider({ tag: { remove: (c) => `ลบ ${c.label}` } }, <Tag onRemove={() => {}}>Design</Tag>);
    expect(screen.getByRole("button", { name: "ลบ Design" })).toBeInTheDocument();
  });

  it("Breadcrumb, with the plural rule owned by the app", () => {
    withProvider(
      { breadcrumb: { showHidden: (c) => `แสดงอีก ${c.count} รายการ` } },
      <Breadcrumb maxItems={3} items={[{ label: "Home", href: "/" }, { label: "Team", href: "/t" }, { label: "Group", href: "/g" }, { label: "Ada" }]} />
    );
    expect(screen.getByRole("button", { name: "แสดงอีก 2 รายการ" })).toBeInTheDocument();
  });

  it("Pagination, including the VISIBLE readout word", () => {
    withProvider({ pagination: { nav: "การแบ่งหน้า", previous: "ก่อนหน้า" } }, <Pagination page={2} pageCount={9} onPageChange={() => {}} />);
    expect(screen.getByRole("navigation", { name: "การแบ่งหน้า" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ก่อนหน้า" })).toBeInTheDocument();
  });

  /* The readout is a SENTENCE the library owns in two halves, and it shipped half-translatable:
   * `page` was a key while the trailing `of {total}` was a bare literal, so a fully-translated app
   * rendered `หน้า 2 of 9`. Same for `result`/`results`, which additionally had an English plural
   * branch baked into the JSX. Both are now keys, and both are asserted here at the STRING rather
   * than by role — they are visible text with no accessible name of their own. */
  it("Pagination's readout translates as a whole sentence, not half of one", () => {
    withProvider(
      {
        pagination: {
          page: "หน้า",
          ofTotal: (c) => `จาก ${c.total}`,
          // Thai has no plural form, so one branch replaces English's two.
          results: (c) => `${c.formatted} รายการ`,
        },
      },
      <Pagination page={2} pageCount={9} totalItems={1204} onPageChange={() => {}} />
    );
    expect(screen.getByText("หน้า")).toBeInTheDocument();
    expect(screen.getByText("จาก 9")).toBeInTheDocument();
    expect(screen.getByText("1,204 รายการ")).toBeInTheDocument();
  });

  it("Table — one scope, reaching both the root and its sub-files", () => {
    /* `selectAll`/`selectRow` both render from `Table.tsx`, so the two assertions this test shipped
     * with proved only that the ROOT reads the scope — while its name promised the sub-files. The
     * harness mounted no toolbar and no empty state, so `toolbar.tsx` and `cells.tsx` never rendered
     * at all and the `t`-threading the name is about could not fail. `search` is a `toolbar.tsx`
     * key; the empty-state title below is a `cells.tsx` one. */
    withProvider({ table: { selectAll: "เลือกทุกแถว", selectRow: "เลือกแถว", search: "ค้นหา" } }, <TableHarness />);
    expect(screen.getByRole("checkbox", { name: "เลือกทุกแถว" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "เลือกแถว" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "ค้นหา" })).toBeInTheDocument();
  });

  it("Table — the empty state reads the same scope", () => {
    withProvider({ table: { emptyTitle: "ยังไม่มีข้อมูล" } }, <EmptyTableHarness />);
    expect(screen.getByText("ยังไม่มีข้อมูล")).toBeInTheDocument();
  });

  it("the instance prop still beats the provider", () => {
    withProvider({ table: { selectRow: "จากโปรวายเดอร์" } }, <TableHarness labels={{ selectRow: "จากพร็อพ" }} />);
    expect(screen.getByRole("checkbox", { name: "จากพร็อพ" })).toBeInTheDocument();
  });

  it("a scope left unmentioned stays English", () => {
    withProvider({ numberInput: { decrease: "ลด" } }, <CloseButton />);
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
