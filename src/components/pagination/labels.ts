import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const PAGINATION_LABELS = {
  /** The `<nav>` landmark. */
  nav: "Pagination",
  /** VISIBLE — the readout word before the page number. */
  page: "Page",
  /**
   * VISIBLE — the words AFTER the page number, carrying the total: `Page` [3] `of 12`.
   *
   * Two keys bracketing the number rather than one whole-sentence key, because under `goto` the
   * middle of that sentence is an `<input>`. A label returns a STRING, so it cannot wrap a node —
   * the field has to sit between two labels. Thai keeps the same order (`หน้า` 3 `จาก 12`), so the
   * bracket is a fit here and not a compromise; a language that puts the total first would need
   * this pair rethought, and the existing `page` key already carried that constraint.
   */
  ofTotal: (ctx: { total: number }) => `of ${ctx.total}`,
  /** The jump input's accessible name. */
  goToPage: "Go to page",
  /** Each numbered button. */
  pageNumber: (ctx: { page: number }) => `Page ${ctx.page}`,
  /** VISIBLE and also the select's accessible name — one key, both sites, because they are one
   *  phrase and a translation that split them would be saying two things. */
  rowsPerPage: "Rows per page",
  /**
   * VISIBLE — the result count beside the pager.
   *
   * `formatted` arrives already locale-grouped (`"1,204"`), because formatting is the component's
   * decision and a translator must never have to reimplement `toLocaleString`. `count` is the raw
   * number, there for a plural rule: English owns its own two-form branch here, so a language with
   * three forms overrides the whole function rather than fighting a hard-coded `s`.
   */
  results: (ctx: { count: number; formatted: string }) => `${ctx.formatted} ${ctx.count === 1 ? "result" : "results"}`,
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
} satisfies LabelTable;

export type PaginationLabels = LabelOverrides<typeof PAGINATION_LABELS>;
