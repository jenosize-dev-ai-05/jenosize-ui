import { test, expect, type Page } from "@playwright/test";

/**
 * Tier 3 — **the table's selection marks and its grips, measured in a real browser.**
 *
 * Everything here is a fact jsdom cannot answer, which is the whole membership test for this file:
 *
 * - **Whether a class PAINTS.** `table-selection.test.ts` proves the right cells carry the right
 *   classes; it would pass identically against a stylesheet that drew nothing. A class naming a
 *   non-existent utility is invisible to every gate we have — so the outline width and the perimeter
 *   border widths are read off `getComputedStyle` here.
 * - **Where the grips ARE.** Their geometry is measured from the rendered table (column widths, row
 *   heights), and jsdom reports every rect as zero, so a bar's position is only assertable here. This is
 *   also the defect that shipped in the first version: the table element was captured once, a node view
 *   replaced its DOM, and every bar rendered at the negative of the shell's own offset.
 * - **That the ring waits for a click.** A document that opens with a table has a selection before
 *   anyone touches it, and the mark used to ring cell 1,1 on load. The assertion is about the state of
 *   the page BEFORE any interaction, which is exactly what a browser load gives you.
 *
 * Takes no screenshots, so it adds no baselines and is immune to platform font differences — it lives
 * in `tests/visual/` only because that is where the Playwright project is rooted.
 */

const URL = "/components/rich-text-editor";

/** The story whose editor holds a plain 2-column table, by the id `ExampleBlock` derives from its
 *  title (`playground/ui/anchor.tsx` `slugify`). */
const STORY = "#table-one-tool-two-surfaces";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("jz-theme", "light");
      localStorage.setItem("jz-changed", "off");
    } catch {
      /* ignore */
    }
  });
  await page.goto(URL);
  await page.waitForLoadState("networkidle");
});

/** A cell in the story's table, by the text it holds. */
function cell(page: Page, text: string) {
  return page.locator(`${STORY} .ProseMirror td p`, { hasText: new RegExp(`^${text}$`) }).first();
}

test("no cell is ringed until the editor has been touched", async ({ page }) => {
  // The page carries several editors whose documents START with a table, so this is the real state a
  // reader meets first: ProseMirror has put a selection in cell 1,1 of each, and none of them may show
  // it. Scoped to the whole page on purpose — the bug was per editor, so one leaking is one too many.
  await expect(page.locator(".jz-rte-cell-active")).toHaveCount(0);

  await cell(page, "toggle").click();
  await expect(page.locator(`${STORY} .jz-rte-cell-active`)).toHaveCount(1);
});

test("the caret's cell paints a 1px outline ON its own border, not a ring beside it", async ({ page }) => {
  await cell(page, "toggle").click();
  const active = page.locator(`${STORY} .jz-rte-cell-active`);
  await expect(active).toHaveCount(1);

  const paint = await active.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset, shadow: style.boxShadow };
  });
  // A width with no STYLE paints nothing in Tailwind v4 (`--tw-outline-style` resolves to `none`), which
  // is the trap this assertion exists for.
  expect(paint.style).toBe("solid");
  expect(paint.width).toBe("1px");
  // Negative, so the line lands on the cell's own hairline and covers it rather than doubling it.
  expect(paint.offset).toBe("-1px");
});

test("a selected column paints ONE continuous perimeter, on the table's own hairline", async ({ page }) => {
  await cell(page, "toggle").click();
  await page.locator(`${STORY} button[aria-label="Select column 2"]`).click();

  const selected = page.locator(`${STORY} .jz-rte-cell-sel`);
  // A 3-row table: the header plus two body rows.
  await expect(selected).toHaveCount(3);

  const edges = await selected.evaluateAll((cells) =>
    cells.map((element) => {
      // TWO layers, and which is which matters: `::before` is the wash at `inset-0` (two of them may
      // not overlap, or a translucent wash counted twice draws the interior grid), `::after` is the
      // ring on a box EXPANDED by 1px so the line lands on the table's hairline instead of beside it.
      const ring = getComputedStyle(element, "::after");
      const wash = getComputedStyle(element, "::before");
      return {
        text: element.textContent,
        inset: [ring.top, ring.right, ring.bottom, ring.left].join(" "),
        top: ring.borderTopWidth,
        right: ring.borderRightWidth,
        bottom: ring.borderBottomWidth,
        left: ring.borderLeftWidth,
        washInset: wash.top,
        wash: wash.backgroundColor,
      };
    })
  );

  for (const edge of edges) {
    // Expanded by a pixel on every side — this is what makes the rails CONTINUOUS. At `inset-0` each
    // cell's overlay stopped 1px short of its neighbour's and the line was interrupted by a notch at
    // every row boundary (visible only at zoom, which is how it shipped once).
    expect(edge.inset).toBe("-1px -1px -1px -1px");
    // 1px, the same weight as the caret cell's outline — a 2px bar beside a 1px hairline reads as two
    // borders arguing rather than one range marked.
    expect(edge.left).toBe("1px");
    expect(edge.right).toBe("1px");
    // The wash is its own layer, unexpanded, and a real painted colour rather than `transparent`.
    expect(edge.washInset).toBe("0px");
    expect(edge.wash).not.toBe("rgba(0, 0, 0, 0)");
  }
  // Only the first cell has a top rail and only the last a bottom one: the interior boundaries carry
  // none, which is what makes the four arms read as one box rather than N.
  expect(edges.at(0)?.top).toBe("1px");
  expect(edges.at(0)?.bottom).toBe("0px");
  expect(edges.at(-1)?.bottom).toBe("1px");
  expect(edges.at(-1)?.top).toBe("0px");
  for (const edge of edges.slice(1, -1)) {
    expect(edge.top).toBe("0px");
    expect(edge.bottom).toBe("0px");
  }
});

test("the grips line up with the table they belong to", async ({ page }) => {
  await cell(page, "toggle").click();

  const boxes = await page.evaluate((story) => {
    const section = document.querySelector(story);
    const table = section?.querySelector(".ProseMirror table");
    if (!(table instanceof HTMLTableElement)) return null;
    const rect = table.getBoundingClientRect();
    const grip = (label: string) => {
      const element = section?.querySelector(`button[aria-label="${label}"]`);
      if (!(element instanceof HTMLElement)) return null;
      const box = element.getBoundingClientRect();
      return { left: box.left, top: box.top, width: box.width, height: box.height };
    };
    const firstColumnCell = table.rows[0]?.cells[0]?.getBoundingClientRect();
    const lastColumnCell = table.rows[0]?.cells[1]?.getBoundingClientRect();
    const secondRow = table.rows[1]?.getBoundingClientRect();
    const lastRow = table.rows[2]?.getBoundingClientRect();
    return {
      table: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width },
      column1: grip("Select column 1"),
      column2: grip("Select column 2"),
      row2: grip("Select row 2"),
      row3: grip("Select row 3"),
      corner: grip("Select all cells"),
      firstColumnCell: firstColumnCell && { left: firstColumnCell.left, width: firstColumnCell.width },
      lastColumnCell: lastColumnCell && { right: lastColumnCell.right },
      secondRow: secondRow && { top: secondRow.top, height: secondRow.height },
      lastRow: lastRow && { bottom: lastRow.bottom },
    };
  }, STORY);

  expect(boxes).not.toBeNull();
  const { table, column1, column2, row2, row3, corner, firstColumnCell, lastColumnCell, secondRow, lastRow } = boxes ?? {};

  /** The seam between two neighbouring bars, and the gap the corner has always sat off the first one.
   *  `GAP` in `TableGrips.tsx` — ONE number doing both jobs is the whole point of the geometry. */
  const SEAM = 3;

  // A column bar starts on its column exactly — the assertion that fails when a merged row is measured
  // naively, and the one that failed at `left: -339px` when a stale table element was measured. It ends
  // one seam short, because the bar after it starts at the boundary.
  expect(column1?.left).toBeCloseTo(firstColumnCell?.left ?? -1, 0);
  expect(column1?.width).toBeCloseTo((firstColumnCell?.width ?? -1) - SEAM, 0);
  // A row bar spans its row less the seam, and sits OUTSIDE the table's left edge rather than over a cell.
  expect(row2?.top).toBeCloseTo(secondRow?.top ?? -1, 0);
  expect(row2?.height).toBeCloseTo((secondRow?.height ?? -1) - SEAM, 0);
  expect(row2?.left ?? 0).toBeLessThan(table?.left ?? 0);
  // The corner is outside both edges — it is the only grip that belongs to neither axis.
  expect(corner?.left ?? 0).toBeLessThan(table?.left ?? 0);
  expect(corner?.top ?? 0).toBeLessThan(table?.top ?? 0);

  // ONE rhythm: the gap the corner leaves is the gap every other seam leaves. Only a real browser can
  // answer this — the bars are sized from measured cell and row rects, not from anything declared.
  expect((column2?.left ?? 0) - ((column1?.left ?? 0) + (column1?.width ?? 0))).toBeCloseTo(SEAM, 0);
  expect((row3?.top ?? 0) - ((row2?.top ?? 0) + (row2?.height ?? 0))).toBeCloseTo(SEAM, 0);
  // The corner's own gap is measured off the TABLE's box while a column bar starts on its CELL, and a
  // collapsed border puts the cell half a hairline inside the table — so this one is `SEAM` plus that
  // half pixel, not `SEAM` exactly. Bounded rather than approximated, because the half is a real fact.
  const cornerGap = (column1?.left ?? 0) - ((corner?.left ?? 0) + (corner?.width ?? 0));
  expect(cornerGap).toBeGreaterThanOrEqual(SEAM);
  expect(cornerGap).toBeLessThanOrEqual(SEAM + 1);

  // The LAST bar on each axis keeps its whole band, so the strip still ends where the table ends — the
  // outer edge is what the selection perimeter is read against, and a rail stopping short reads as a bug.
  expect((column2?.left ?? 0) + (column2?.width ?? 0)).toBeCloseTo(lastColumnCell?.right ?? -1, 0);
  expect((row3?.top ?? 0) + (row3?.height ?? 0)).toBeCloseTo(lastRow?.bottom ?? -1, 0);
});

test("a grip selects its band, says so, and leaves the caret in the document", async ({ page }) => {
  await cell(page, "toggle").click();

  const rowGrip = page.locator(`${STORY} button[aria-label="Select row 3"]`);
  await rowGrip.click();
  await expect(rowGrip).toHaveAttribute("aria-pressed", "true");
  // The row's own two cells, and nothing above them.
  await expect(page.locator(`${STORY} .jz-rte-cell-sel`)).toHaveCount(2);
  // Focus never left the document — which is what lets the op menu act on this selection. (A grip
  // prevents its own `mousedown` default for exactly this reason.)
  await expect(page.locator(`${STORY} .ProseMirror`)).toBeFocused();

  // The corner takes every cell, and every band then reads as selected because every band IS.
  await page.locator(`${STORY} button[aria-label="Select all cells"]`).click();
  await expect(page.locator(`${STORY} .jz-rte-cell-sel`)).toHaveCount(6);
  await expect(page.locator(`${STORY} button[aria-label="Select column 1"]`)).toHaveAttribute("aria-pressed", "true");
});

test("the grips are gone when the caret is not in a table", async ({ page }) => {
  await cell(page, "toggle").click();
  await expect(page.locator(`${STORY} button[aria-label="Select all cells"]`)).toBeVisible();

  // The story seeds a paragraph after the table for exactly this kind of move.
  await page.locator(`${STORY} .ProseMirror p`, { hasText: "Put the caret in a cell" }).click();
  await expect(page.locator(`${STORY} button[aria-label="Select all cells"]`)).toHaveCount(0);
});
