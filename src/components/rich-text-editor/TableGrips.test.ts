/**
 * The grips' GEOMETRY, with the rects stubbed — the half a browser cannot conveniently produce.
 *
 * jsdom has no layout, so every `getBoundingClientRect` answers zeros and the component itself renders
 * nothing there by design (a zero-width table is one that is not laid out, and bars measured from it
 * would be nonsense). What that leaves worth testing here is `measureGrips` as a FUNCTION: hand it rects
 * and check the boxes it derives. `tests/visual/rte-table-selection.spec.ts` covers the rendered
 * article — that a bar lands on its column, that a click selects the band, that the marks paint.
 *
 * The case this file exists for is the one a real page will not give you on demand: a table where EVERY
 * row merges a column, so there is no rendered boundary to measure and the fallback has to invent one.
 */
import { describe, expect, it } from "vitest";

import { measureGrips } from "./TableGrips";

/** Stub one element's box. Written as a helper because the whole point is to control the numbers the
 *  function reads, and jsdom's own are all zero. */
function withRect<T extends HTMLElement>(element: T, rect: { left: number; top: number; width: number; height: number }): T {
  element.getBoundingClientRect = () =>
    ({
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      x: rect.left,
      y: rect.top,
      toJSON: () => "",
    }) as DOMRect;
  return element;
}

/**
 * A table whose rows and cells carry the rects given.
 *
 * `spans` is per row: a list of colspans. A row of `[1, 1]` is two ordinary cells; `[2]` is one cell
 * covering both columns — the shape that has no boundary between them.
 */
function makeTable(options: { left: number; top: number; width: number; rowHeight: number; spans: number[][] }): {
  table: HTMLTableElement;
  shell: HTMLElement;
} {
  const { left, top, width, rowHeight, spans } = options;
  const shell = withRect(document.createElement("div"), { left: 100, top: 200, width: 900, height: 500 });
  const table = document.createElement("table");
  const body = document.createElement("tbody");
  const columns = Math.max(...spans.map((row) => row.reduce((sum, span) => sum + span, 0)));
  const columnWidth = width / columns;
  for (const [rowIndex, row] of spans.entries()) {
    const tr = withRect(document.createElement("tr"), { left, top: top + rowIndex * rowHeight, width, height: rowHeight });
    let column = 0;
    for (const span of row) {
      const td = document.createElement("td");
      td.colSpan = span;
      withRect(td, { left: left + column * columnWidth, top: top + rowIndex * rowHeight, width: columnWidth * span, height: rowHeight });
      tr.append(td);
      column += span;
    }
    body.append(tr);
  }
  table.append(body);
  withRect(table, { left, top, width, height: rowHeight * spans.length });
  shell.append(table);
  return { table, shell };
}

describe("measureGrips", () => {
  it("gives one box per column and per row, in order, SHELL-relative", () => {
    const { table, shell } = makeTable({
      left: 140,
      top: 260,
      width: 600,
      rowHeight: 40,
      spans: [
        [1, 1, 1],
        [1, 1, 1],
      ],
    });
    const measured = measureGrips(table, shell, 3, 2);
    expect(measured).not.toBeNull();
    // Shell is at (100, 200), table at (140, 260) → 40 / 60 inside it.
    expect(measured?.table).toEqual({ left: 40, top: 60 });
    expect(measured?.columns).toEqual([
      { offset: 40, length: 197 },
      { offset: 240, length: 197 },
      { offset: 440, length: 200 },
    ]);
    expect(measured?.rows).toEqual([
      { offset: 60, length: 37 },
      { offset: 100, length: 40 },
    ]);
  });

  it("measures columns off a row that has one cell per column, not off the FIRST row", () => {
    // Row 0 merges columns 1–2, row 1 does not: the boundaries must come from row 1, or the middle bar
    // would be twice its column's width and the last one would not exist.
    const { table, shell } = makeTable({
      left: 140,
      top: 260,
      width: 600,
      rowHeight: 40,
      spans: [
        [1, 2],
        [1, 1, 1],
      ],
    });
    const measured = measureGrips(table, shell, 3, 2);
    expect(measured?.columns).toEqual([
      { offset: 40, length: 197 },
      { offset: 240, length: 197 },
      { offset: 440, length: 200 },
    ]);
  });

  it("falls back to an equal division when NO row has one cell per column", () => {
    // Every row merges the last two columns, so no rendered boundary exists between them. The bars are
    // an equal split of the table's width — right for the `table-fixed` default, and the only honest
    // answer available for a shape whose boundary is not painted either.
    const { table, shell } = makeTable({
      left: 140,
      top: 260,
      width: 600,
      rowHeight: 40,
      spans: [
        [1, 2],
        [1, 2],
      ],
    });
    const measured = measureGrips(table, shell, 3, 2);
    expect(measured?.columns).toEqual([
      { offset: 40, length: 197 },
      { offset: 240, length: 197 },
      { offset: 440, length: 200 },
    ]);
  });

  it("leaves the SAME seam between neighbours that the corner sits off the first bar", () => {
    // The affordance's one rhythm: every interior gap is `GAP` (3), and the strip still ends where the
    // table ends. Before this the corner was 3px off its neighbour while every other bar butted against
    // the next one, and the only thing breaking a seam was a 2px radius pinching the bar to a waist.
    const { table, shell } = makeTable({
      left: 140,
      top: 260,
      width: 600,
      rowHeight: 40,
      spans: [
        [1, 1, 1],
        [1, 1, 1],
        [1, 1, 1],
      ],
    });
    const measured = measureGrips(table, shell, 3, 3);
    for (const boxes of [measured?.columns ?? [], measured?.rows ?? []]) {
      const interior = boxes.slice(0, -1);
      for (const [index, box] of interior.entries()) {
        expect(box.offset + box.length + 3).toBe(boxes[index + 1]?.offset);
      }
    }
    // The LAST bar keeps its full band, so the strip's far edge is the table's own — 440 + 200 is the
    // table's right (140 + 600, shell-relative 40 + 600), and 180 + 40 its bottom.
    expect(measured?.columns.at(-1)).toEqual({ offset: 440, length: 200 });
    expect(measured?.rows.at(-1)).toEqual({ offset: 140, length: 40 });
  });

  it("floors a bar that is narrower than the seam rather than squeezing it to nothing", () => {
    // A 2px column is narrower than the 3px seam, and `width - GAP` would be negative — a bar with no
    // length is not a smaller target, it is no target at all.
    const { table, shell } = makeTable({
      left: 140,
      top: 260,
      width: 4,
      rowHeight: 40,
      spans: [
        [1, 1],
        [1, 1],
      ],
    });
    expect(measureGrips(table, shell, 2, 2)?.columns).toEqual([
      { offset: 40, length: 2 },
      { offset: 42, length: 2 },
    ]);
  });

  it("never reports more row boxes than the document says there are rows", () => {
    // The DOM can be ahead of the state for a frame (a node view rebuilding), and a bar for a row that
    // does not exist selects nothing.
    const { table, shell } = makeTable({
      left: 140,
      top: 260,
      width: 600,
      rowHeight: 40,
      spans: [
        [1, 1],
        [1, 1],
        [1, 1],
      ],
    });
    expect(measureGrips(table, shell, 2, 2)?.rows).toHaveLength(2);
  });

  it("answers null for a table with no rows or no columns", () => {
    const { table, shell } = makeTable({ left: 140, top: 260, width: 600, rowHeight: 40, spans: [[1, 1]] });
    expect(measureGrips(table, shell, 0, 1)).toBeNull();
    expect(measureGrips(table, shell, 1, 0)).toBeNull();
  });
});
