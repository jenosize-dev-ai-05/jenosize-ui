/**
 * The screen-reader data table — **internal, never exported.**
 *
 * An SVG is unreadable to a screen reader no matter how many ARIA attributes it carries. The honest
 * version is to ship the numbers as a real table, so this renders `sr-only` beside every plot.
 *
 * It is formatted by the **same** `formatX` / `formatValue` the plot uses, from one prop each. A
 * table showing raw `1204` beside an axis showing `1.2k` is exactly the drift the single-source rule
 * exists to prevent.
 */

export interface ChartDataTableProps {
  /** Captions the table. Same string that names the `<figure>`. */
  caption?: string;
  /** The row-header column's name — `xLabel`, or the `x` key when no label was given. */
  rowHeader: string;
  /** One per value column: a series label (cartesian) or just "Value" (polar). */
  columns: readonly string[];
  /** `[rowHeader, …values]`, already formatted. */
  rows: readonly (readonly string[])[];
}

export function ChartDataTable({ caption, rowHeader, columns, rows }: ChartDataTableProps) {
  /*
   * `sr-only` goes on a WRAPPING DIV, not on the `<table>`.
   *
   * Table layout treats `width`/`height` as MINIMUMS, so `sr-only`'s `1px` box is ignored and the
   * table keeps its full intrinsic size (measured: 336×167 for a 12-row chart). `clip-path:
   * inset(50%)` still hides it and it still takes no pointer events, so nothing was visibly wrong —
   * but it left a full-size absolutely-positioned element parked against whatever the nearest
   * positioned ancestor happened to be. A `<div>` honours the 1px box, so the hidden node is
   * actually 1px.
   */
  return (
    <div className="sr-only">
      <table>
        {caption ? <caption>{caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col">{rowHeader}</th>
            {columns.map((column, i) => (
              <th key={`${column}-${i}`} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              <th scope="row">{row[0]}</th>
              {row.slice(1).map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
