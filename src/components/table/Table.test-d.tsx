/* Type-level probes for the Table generics. Checked by `pnpm typecheck`, not run by vitest
 * (the `include` glob is `*.test.{ts,tsx}`, which this deliberately does not match).
 *
 * Every `@ts-expect-error` here MUST error. If a guarantee regresses, the unused-directive check
 * turns the silent loss into a build failure — that is the whole point of the file. */
import * as React from "react";

import { Table } from "./Table";
import { useTable } from "./use-table";

import type { TableColumns } from "./columns";

interface User {
  id: string;
  name: string;
  status: "active" | "invited";
  seats: number;
}

const rows: readonly User[] = [];
const getRowId = (row: User) => row.id;

/* `as const`-style narrow key union — this is what makes the probes below bite. A widened
 * annotation (`TableColumns<User>`) degrades `K` to `string` and silently kills every guarantee,
 * which is exactly the failure mode recorded for the list controls' `value`↔`options` generic. */
const columns = [
  { key: "name", header: "Name", sortable: true },
  { key: "status", header: "Status", cell: (row: User) => <span>{row.status}</span> },
  { key: "seats", header: "Seats", align: "end", sortable: true },
] as const satisfies TableColumns<User, "name" | "status" | "seats">;

export function Probe() {
  // ── sort key is checked against the declared columns ──────────────────────
  useTable({ rows, columns, getRowId, defaultSort: { key: "name", dir: "asc" } });
  // @ts-expect-error — "nope" is not a declared column key
  useTable({ rows, columns, getRowId, defaultSort: { key: "nope", dir: "asc" } });
  // @ts-expect-error — "sideways" is not a SortDirection
  useTable({ rows, columns, getRowId, defaultSort: { key: "name", dir: "sideways" } });

  const table = useTable({ rows, columns, getRowId });

  // ── the imperative surface is keyed the same way ──────────────────────────
  table.toggleSort("seats");
  // @ts-expect-error — not a declared column key
  table.toggleSort("email");
  table.setFilter("status", { kind: "facet", values: ["active"] });
  // @ts-expect-error — not a declared column key
  table.setFilter("email", { kind: "text", value: "x" });
  // @ts-expect-error — a facet filter value carries `values`, not `value`
  table.setFilter("status", { kind: "facet", value: "active" });
  table.setColumnVisible("seats", false);
  // @ts-expect-error — not a declared column key
  table.setColumnVisible("nope", false);

  return null;
}

/**
 * ONE state owner. `<Table>` renders an engine and takes nothing that could describe a second one —
 * the duplicate channel was real (`<Table table rows columns getRowId expansion />`), and it let a
 * caller hand the view a different `getRowId` from the one driving selection.
 */
export function StateOwnerProbes() {
  const table = useTable({ rows, columns, getRowId, selection: "multiple" });

  <Table table={table} pagination />;
  <Table table={table} pagination="compact" />;
  <Table table={table} pagination={{ goto: true, align: "end", color: "neutral", siblingCount: 0 }} />;

  /* `pagination={{ … }}` is VIEW-only, and this block is the only thing enforcing that: `state:check`
   * compares top-level prop names and cannot see inside an object, so a `pageSize` there would be a
   * second state owner with every gate green. */
  // @ts-expect-error — `pageSize` is the engine's; `useTable({ pageSize })` owns it
  <Table table={table} pagination={{ pageSize: 25 }} />;
  // @ts-expect-error — so is the page itself
  <Table table={table} pagination={{ page: 2 }} />;
  // @ts-expect-error — and whether to slice at all
  <Table table={table} pagination={{ paginate: false }} />;
  // @ts-expect-error — `pageSizeOptions` stays a top-level prop, so the select's contents have ONE home
  <Table table={table} pagination={{ pageSizeOptions: [5, 10] }} />;

  // @ts-expect-error — the engine is not optional; there is no self-managed mode
  <Table pagination />;
  // @ts-expect-error — `rows` lives on `useTable`, never on the view
  <Table table={table} rows={rows} />;
  // @ts-expect-error — `columns` too
  <Table table={table} columns={columns} />;
  // @ts-expect-error — and `getRowId`, which is exactly the one that could silently disagree
  <Table table={table} getRowId={getRowId} />;
  // @ts-expect-error — `expansion` is engine config: it decides sub-rows, not just chrome
  <Table table={table} expansion={() => null} />;
  // @ts-expect-error — `manual`/`rowCount`/`defaultSort`/`defaultPageSize` were silently dead here
  <Table table={table} manual rowCount={99} />;
  // @ts-expect-error — `selection` decides what selecting MEANS, so the engine owns it too
  <Table table={table} selection="single" />;

  return null;
}

export function ColumnProbes() {
  const bad = [
    // @ts-expect-error — `align` is start | end; centring a column is never the right call
    { key: "name", header: "Name", align: "center" },
  ] as const satisfies TableColumns<User, "name">;

  const badPin = [
    // @ts-expect-error — `pin` is start | end
    { key: "name", header: "Name", pin: "middle" },
  ] as const satisfies TableColumns<User, "name">;

  const badCell = [
    // @ts-expect-error — `notAField` does not exist on User
    { key: "name", header: "Name", cell: (row: User) => <span>{row.notAField}</span> },
  ] as const satisfies TableColumns<User, "name">;

  const badOverflow = [
    // @ts-expect-error — `overflow` is the OverflowMode union, not a boolean
    { key: "name", header: "Name", overflow: true },
  ] as const satisfies TableColumns<User, "name">;

  // One level of banding only — a group may not contain another group.
  const banded = [
    { header: "Contact", columns: [{ key: "name", header: "Name" }] },
    // @ts-expect-error — a group inside a group is not a TableColumn
    { header: "Nested", columns: [{ header: "Deeper", columns: [{ key: "seats" }] }] },
  ] as const satisfies TableColumns<User, "name" | "seats">;

  void bad;
  void badPin;
  void badCell;
  void badOverflow;
  void banded;
  return null;
}

export function ExpansionProbes() {
  interface Dept {
    id: string;
    name: string;
    children?: Dept[];
    lines?: React.ReactNode;
  }
  const depts: readonly Dept[] = [];
  const deptColumns = [{ key: "name", header: "Name" }] as const satisfies TableColumns<Dept, "name">;

  // A tree branch…
  useTable({
    rows: depts,
    columns: deptColumns,
    getRowId: (d: Dept) => d.id,
    expansion: (row) => (row.children?.length ? { children: row.children } : null),
  });

  // …or a detail panel…
  useTable({
    rows: depts,
    columns: deptColumns,
    getRowId: (d: Dept) => d.id,
    expansion: (row) => ({ detail: <div>{row.name}</div> }),
  });

  // …but NEVER both. This is the guarantee the `never` members buy: the contradiction is
  // unrepresentable, so no dev-warn has to police a state the type invented (AGENTS §4).
  useTable({
    rows: depts,
    columns: deptColumns,
    getRowId: (d: Dept) => d.id,
    // @ts-expect-error — `children` and `detail` are mutually exclusive by construction
    expansion: (row) => ({ children: row.children ?? [], detail: <div /> }),
  });

  return null;
}

export function RowActionProbes() {
  const table = useTable({ rows, columns, getRowId });

  const icon = <svg />;

  // `rowActions` IS the resolver — there is no wrapper object left, because there are no options.
  // A click action, optionally confirm-guarded…
  <Table table={table} rowActions={(row) => [{ display: "icon", label: "Edit", icon, onClick: () => void row }]} />;
  <Table table={table} rowActions={() => [{ display: "icon", label: "Delete", icon, color: "error", onClick: () => {}, confirm: { title: "Sure?" } }]} />;

  // …or a link, which may still carry an `onClick` for the analytics/side-effect case.
  <Table table={table} rowActions={(row) => [{ display: "icon", label: "Open", icon, href: `/u/${row.id}` }]} />;
  <Table table={table} rowActions={(row) => [{ display: "link", label: "Open", href: `/u/${row.id}`, onClick: () => {} }]} />;

  // THE point of the collapse: one row, three presentations, in the caller's order.
  <Table
    table={table}
    rowActions={(row) => [
      { display: "icon", label: "Edit", icon, onClick: () => {} },
      { display: "icon", label: "Copy", icon, onClick: () => {} },
      { display: "link", label: "View report", href: `/r/${row.id}` },
      { display: "menu", items: [{ label: "Duplicate", onClick: () => {} }] },
    ]}
  />;

  // …but NEVER a confirmed link. A confirmation dialog is a JavaScript gate and the browser
  // follows a link before any gate can run, so the combination cannot work — unrepresentable
  // rather than dev-warned, same construction as `RowExpansion` (AGENTS §4). Both inline
  // presentations are held to it.
  // @ts-expect-error — `href` and `confirm` are mutually exclusive by construction
  <Table table={table} rowActions={() => [{ display: "icon", label: "Open", icon, href: "/u/1", confirm: { title: "Sure?" } }]} />;
  // @ts-expect-error — …and the same on a link slot
  <Table table={table} rowActions={() => [{ display: "link", label: "Open", href: "/u/1", confirm: { title: "Sure?" } }]} />;

  // An `icon` slot renders the glyph AS the button, so an icon-less one is a blank 32px square —
  // the defect that made the whole Table page's actions column invisible. A TYPE error, not a
  // dev-warn.
  // @ts-expect-error — `icon` is required on an `icon` slot
  <Table table={table} rowActions={() => [{ display: "icon", label: "Edit", onClick: () => {} }]} />;

  // `display` is REQUIRED and has no default, so a slot that omits it — or misspells it with the
  // old plural — fails naming the discriminant rather than falling through to a default branch and
  // then complaining about a missing `icon`, which points at the wrong prop.
  // @ts-expect-error — every slot must say how it draws itself
  <Table table={table} rowActions={() => [{ label: "Edit", icon, onClick: () => {} }]} />;
  // @ts-expect-error — the old container variant was `"icons"`; the slot member is `"icon"`
  <Table table={table} rowActions={() => [{ display: "icons", label: "Edit", icon, onClick: () => {} }]} />;

  // A `link` slot carries its label, so there the icon stays optional — and when present it is
  // RENDERED (it used to be accepted and then thrown away).
  <Table table={table} rowActions={() => [{ display: "link", label: "Edit", onClick: () => {} }]} />;
  <Table table={table} rowActions={() => [{ display: "link", label: "Edit", icon, onClick: () => {} }]} />;

  // A `menu` slot renders through `DropdownMenu`, so it takes DropdownMenu's whole item vocabulary
  // — at least, and not less. All six kinds, discriminated structurally.
  <Table
    table={table}
    rowActions={(row) => [
      {
        display: "menu",
        items: [
          { group: "Manage", items: [{ label: "Edit", icon, onClick: () => void row }] },
          { separator: true },
          { label: "Move to", icon, items: [{ label: "Archive", onClick: () => {} }] },
          { type: "checkbox", label: "Pinned", defaultChecked: true },
          { type: "radio", label: "Priority", options: [{ value: "high", label: "High" }], defaultValue: "high" },
          { label: "Delete", icon, color: "error", onClick: () => {}, confirm: { title: "Sure?" } },
        ],
      },
    ]}
  />;

  // …and it may name its own trigger, or keep it in place while unavailable.
  <Table table={table} rowActions={() => [{ display: "menu", label: "Member actions", disabled: true, items: [{ label: "Edit" }] }]} />;

  // A group / submenu nests `RowMenuItem`s, NOT bare menu rows — so `confirm` survives one level
  // down. That is the whole reason those two kinds are re-declared instead of reused.
  <Table
    table={table}
    rowActions={() => [
      { display: "menu", items: [{ group: "Danger", items: [{ label: "Delete", color: "error", onClick: () => {}, confirm: { title: "Sure?" } }] }] },
    ]}
  />;

  // …and the confirmed-link rule still holds at depth.
  <Table
    table={table}
    // @ts-expect-error — `href` and `confirm` are mutually exclusive, nested or not
    rowActions={() => [{ display: "menu", items: [{ group: "Danger", items: [{ label: "Open", href: "/u/1", confirm: { title: "Sure?" } }] }] }]}
  />;

  // A menu is not an action. Each of these is `never` rather than merely absent, so a copy-pasted
  // icon slot with `display` swapped is rejected instead of silently carrying a dead prop.
  // @ts-expect-error — a trigger that both opens a menu and does something else is two controls
  <Table table={table} rowActions={() => [{ display: "menu", items: [{ label: "Edit" }], onClick: () => {} }]} />;
  // @ts-expect-error — …and it is not a link either
  <Table table={table} rowActions={() => [{ display: "menu", items: [{ label: "Edit" }], href: "/u/1" }]} />;
  // @ts-expect-error — a JavaScript gate on OPENING a popup gates nothing
  <Table table={table} rowActions={() => [{ display: "menu", items: [{ label: "Edit" }], confirm: { title: "Sure?" } }]} />;
  // @ts-expect-error — a red ⋮ mislabels a mixed menu; a destructive ROW tints itself
  <Table table={table} rowActions={() => [{ display: "menu", items: [{ label: "Edit" }], color: "error" }]} />;
  // @ts-expect-error — the ⋮ is the component's OWN fixed glyph, and in a mixed row it is what says "menu"
  <Table table={table} rowActions={() => [{ display: "menu", items: [{ label: "Edit" }], icon }]} />;
  // @ts-expect-error — a menu with no rows is not a menu
  <Table table={table} rowActions={() => [{ display: "menu", label: "Member actions" }]} />;

  // The reverse copy-paste — a MENU slot left spelled `display: "link"` — is why both inline members
  // close `items` off with a `never` instead of leaving it merely absent. An object literal loses
  // its freshness on the way out of the resolver, so the excess-property rule never sees it; without
  // the `never` this type-checks and renders a lone link while the whole menu silently vanishes.
  // @ts-expect-error — `items` is the menu's channel; an inline slot has no children
  <Table table={table} rowActions={() => [{ display: "link", label: "Edit", items: [{ label: "Archive" }] }]} />;

  // The extra kinds belong INSIDE a menu. A separator is meaningless as a top-level slot.
  // @ts-expect-error — `{ separator: true }` is not a `RowActionSlot`
  <Table table={table} rowActions={() => [{ separator: true }]} />;

  /* `max` is gone entirely — the row is the table's overflow mechanism. It defaulted to 3 and its
   * `slice()` kept the HEAD, so the trailing destructive action is what silently vanished.
   *
   * There is deliberately NO probe for `rowActions={() => [{ …, max: 2 }]}`. It would not fail: a
   * stray property on a slot is an EXCESS property, not a type conflict, and freshness is lost on
   * the way out of the resolver (measured — the same reason `items?: never` above is real typing
   * rather than a probe). An `@ts-expect-error` that can never fire is worse than no probe, because
   * it reads as a guarantee. The container object below IS a conflict, so that one bites. */

  // `rowActions` is the resolver itself — the old wrapper object is gone.
  // @ts-expect-error — an object is not a `(row) => RowActionSlot[]`
  <Table table={table} rowActions={{ variant: "icons", items: () => [{ label: "Edit", icon }] }} />;

  return null;
}

export function ColumnWidthProbes() {
  // Every member of the ONE sizing union is accepted: a number (a proportion), and the two named
  // regimes. `"fit"` is the default, named so it can be written rather than only omitted.
  const sized = [
    { key: "name", header: "Name", width: "grow" },
    { key: "status", header: "Status", width: 240 },
    { key: "seats", header: "Seats", width: "fit" },
  ] as const satisfies TableColumns<User, "name" | "status" | "seats">;
  useTable({ rows, columns: sized, getRowId });

  // The contradiction the old `width` + `grow` pair could spell is now unrepresentable. It mattered
  // because the loser was SILENT: an inline `style.width` beats the `w-full` class, so `grow` died
  // and the table rendered as plain proportional — green tests, green gates, wrong layout.
  useTable({
    rows,
    columns: [
      // @ts-expect-error — there is no `grow` prop; `"grow"` is a member of `width`
      { key: "name", header: "Name", width: 220, grow: true },
    ] as const satisfies TableColumns<User, "name">,
    getRowId,
  });

  // And a string outside the union is rejected rather than absorbed as a CSS length.
  useTable({
    rows,
    // @ts-expect-error — `"100%"` is not a member: a number is a proportion, not a CSS length
    columns: [{ key: "name", header: "Name", width: "100%" }] as const satisfies TableColumns<User, "name">,
    getRowId,
  });

  return null;
}
