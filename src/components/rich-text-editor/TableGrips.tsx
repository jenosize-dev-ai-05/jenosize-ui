/**
 * **The grips — a bar per column along the table's top edge, one per row down its left, and a corner
 * that takes the lot.** Google Docs' affordance, and the answer to "how do I select a row?".
 *
 * Before this, a whole row or column could only be selected by DRAGGING across every cell in it: the
 * ops that act on a band (delete, move, fill, align) were reachable only after a gesture that gets
 * harder the bigger the band is, and impossible to discover. A grip is one click, and it is where every
 * spreadsheet and every document editor has taught people to look.
 *
 * **Why it is not a menu row.** "Select row" as an op would put the SELECTION in the same list as the
 * things you do to a selection, one level down a submenu, and it would still leave the table with no
 * visible handle. The affordance is the point.
 *
 * **Geometry comes from the DOM, and the grid comes from the MAP** — those are different questions and
 * mixing them is the bug this file is written to avoid. How WIDE column 3 is, is a rendered fact
 * (`table-fixed` plus a colgroup plus whatever the author set); WHICH cells column 3 contains is a
 * document fact, because a merged cell is one `<td>` covering two columns. So the boxes are measured
 * off `HTMLTableElement` and the selection is built by `selectBand` from `TableMap`.
 *
 * **The column boundaries come from a row that actually has one cell per column**, and there may not be
 * one: a table whose every row merges columns 2–3 has no rendered edge between them. The fallback is an
 * equal division of the table's width, which is exactly right for the `table-fixed` default and only
 * approximate for a table carrying explicit column widths AND a merge in every row — a shape that also
 * has no visible boundary to point at, so no grip could be honest about it either.
 *
 * **Positioned against the SHELL**, like `DragHandle`, because that is the positioned ancestor an
 * `absolute` child resolves against — and because the grips live OUTSIDE the editable element (they are
 * chrome, and a `contenteditable` may not contain a button that is not content). The shell's scroller
 * has 12px/14px of padding, which is where the 8px bars sit.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { cn } from "../../lib/cn";

import { useEditorFocus } from "./BubbleToolbar";
import { useEditorState } from "./engine";
import { preventFocusSteal } from "./range";
import { selectedTable, tableShape } from "./table";
import { selectBand, selectedBands } from "./table-selection";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** How thick a bar is, and how far it sits outside the table's edge. The gap is what keeps the bar off
 *  the table's own hairline — flush, the two read as one thick border. 8 ＋ 3 fits the scroller's own
 *  padding (12px / 14px), which is the only space there is: the grips are outside the editable box.
 *
 *  `GAP` does that job on BOTH axes of the same question, and deliberately with one number: it is also
 *  the seam between two neighbouring bars (see {@link seamed}). The corner has always sat 3px off its
 *  neighbours while every other grip butted against the next one, so the strip read with two rhythms —
 *  a discrete target at the corner and an unbroken rail after it, whose only interruption was
 *  `rounded-xs` pinching each seam to a 4px waist. A pinch is a rendering artefact; a gap is a
 *  boundary. Minting a second constant for the seam would let the two drift apart again. */
const GRIP = 8;
const GAP = 3;

/** The narrowest a grip may be squeezed to. A column can be narrower than the seam itself, and a bar
 *  of zero length is not a smaller target — it is no target at all. */
const GRIP_MIN = 2;

/**
 * A grip's face.
 *
 * Quiet at rest and brand when its band IS the selection, because the grip has two jobs and they are not
 * the same job: it is a target you have to be able to find, and a readout of what is selected. The hover
 * wash is the translucent ghost role, which is what lets one hover paint sit correctly on the editor's
 * surface in both themes.
 */
const GRIP_FACE =
  "absolute z-2 cursor-pointer rounded-xs bg-tertiary transition-colors duration-100 ease-linear " +
  "hover:bg-brand-primary outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-1";

/** The band this grip stands for is the current selection. */
const GRIP_ON = "bg-brand-solid hover:bg-brand-solid";

/** One measured band: where its bar goes, in shell coordinates. */
interface GripBox {
  /** `left`/`top` of the bar, and the length of its long axis. */
  offset: number;
  length: number;
}

interface Measured {
  /** The table's own box, shell-relative — where the row bars and the corner hang from. */
  table: { left: number; top: number };
  columns: GripBox[];
  rows: GripBox[];
}

/**
 * Measure the table's columns and rows against the shell.
 *
 * Exported so `TableGrips.test.ts` can hand it STUBBED rects: jsdom has no layout, so the component
 * itself renders nothing there, but the derivation is a pure function of four rect sets — and the case
 * worth pinning is the one a real page will not give you on demand, a table whose every row merges a
 * column and therefore has no rendered boundary to measure.
 */
export function measureGrips(table: HTMLTableElement, shell: HTMLElement, columns: number, rows: number): Measured | null {
  if (columns < 1 || rows < 1) return null;
  const tableRect = table.getBoundingClientRect();
  const shellRect = shell.getBoundingClientRect();
  const left = tableRect.left - shellRect.left;
  const top = tableRect.top - shellRect.top;

  /** A row whose cells map 1:1 onto columns — see the file header on why one may not exist. */
  const plainRow = [...table.rows].find((row) => row.cells.length === columns && [...row.cells].every((cell) => cell.colSpan === 1));
  const columnBoxes: GripBox[] = plainRow
    ? [...plainRow.cells].map((cell) => {
        const rect = cell.getBoundingClientRect();
        return { offset: rect.left - shellRect.left, length: rect.width };
      })
    : Array.from({ length: columns }, (_, index) => ({ offset: left + (tableRect.width / columns) * index, length: tableRect.width / columns }));

  // Rows are simple: a `<tr>` has its own box whatever its cells span, so `rowspan` never distorts it.
  const rowBoxes: GripBox[] = [...table.rows].map((row) => {
    const rect = row.getBoundingClientRect();
    return { offset: rect.top - shellRect.top, length: rect.height };
  });

  return { table: { left, top }, columns: seamed(columnBoxes), rows: seamed(rowBoxes.slice(0, rows)) };
}

/**
 * Open a seam between neighbours.
 *
 * Every grip but the LAST gives up `GAP` from its far end, so each interior seam is the same 3px the
 * corner already sits off the first bar and the whole strip has ONE rhythm. The last keeps its full
 * length, so the strip still ENDS where the table ends: the outer edges are what the selection
 * perimeter is read against, and a rail stopping short of the table reads as a bug rather than as a
 * gap. The cost, taken deliberately: the last bar is `GAP` longer than its equal-width siblings.
 *
 * Applied to the measured boxes rather than at the call site, because the bars read `offset`/`length`
 * verbatim — one place decides geometry, and it is the one the unit test can drive with stubbed rects.
 */
function seamed(boxes: GripBox[]): GripBox[] {
  return boxes.map((box, index) => (index === boxes.length - 1 ? box : { offset: box.offset, length: Math.max(box.length - GAP, GRIP_MIN) }));
}

export interface TableGripsProps {
  editor: Editor;
  /** The editor's shell — the positioned ancestor the bars are placed against, and the same element
   *  `DragHandle` measures itself into. Both must be the same element or every bar is a toolbar's
   *  height out of place. */
  containerRef: React.RefObject<HTMLElement | null>;
  labels: Labels;
}

export function TableGrips({ editor, containerRef, labels }: TableGripsProps) {
  /**
   * The table the caret is in, its grid size, and which bands are selected — ONE subscription, because
   * all three change on the same transaction and a second subscription could render a grip strip for
   * one table against the geometry of another.
   */
  const reading = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) return null;
      const pos = selectedTable(instance);
      if (pos === null) return null;
      const shape = tableShape(instance);
      if (!shape) return null;
      const bands = selectedBands(instance.state);
      return { pos, columns: shape.columns, rows: shape.rows, selected: bands };
    },
    equalityFn: (a, b) =>
      a === null || b === null
        ? a === b
        : a.pos === b.pos &&
          a.columns === b.columns &&
          a.rows === b.rows &&
          a.selected.whole === b.selected.whole &&
          a.selected.columns.join(",") === b.selected.columns.join(",") &&
          a.selected.rows.join(",") === b.selected.rows.join(","),
  });

  // ProseMirror keeps its selection through a blur, so "the caret is in a table" is not "the user is
  // working in here" — `TableToolbar`'s reasoning verbatim, and the grips are chrome for the same state.
  const focused = useEditorFocus(editor);
  const [measured, setMeasured] = React.useState<Measured | null>(null);

  const pos = reading?.pos ?? null;
  const columns = reading?.columns ?? 0;
  const rows = reading?.rows ?? 0;

  /**
   * Re-measure whenever anything that moves the table moves.
   *
   * Four sources, and each one is a real case: a transaction (typing reflows a row's height), the
   * window resizing, an ancestor scrolling (the bars are absolutely positioned, so they travel with the
   * shell but not with a scroll INSIDE it), and the table's own box changing without either — which is
   * what a `ResizeObserver` catches and nothing else does.
   */
  React.useEffect(() => {
    const shell = containerRef.current;
    if (pos === null || !shell || editor.isDestroyed) {
      setMeasured(null);
      return;
    }

    /**
     * **The table element is re-resolved on EVERY measure, never captured.**
     *
     * A table here is rendered by a node view (`ProseTableView`), and a node view may replace its own
     * DOM — after which a reference taken once points at a detached element, whose every rect is zero.
     * That is not theoretical: the first version captured it, and every bar rendered at the negative of
     * the shell's own offset (`left: -339px`, `width: 0`) because it was measuring a table that was no
     * longer in the document. Re-resolving costs one `nodeDOM` call per measure.
     */
    const measure = () => {
      if (editor.isDestroyed) return;
      const dom = editor.view.nodeDOM(pos);
      const element = dom instanceof HTMLTableElement ? dom : dom instanceof HTMLElement ? dom.querySelector("table") : null;
      // A zero-width box is a table that is not LAID OUT — a story's hidden pane, a `display: none`
      // ancestor, a measure that beat the first paint. Bars measured from it would be nonsense, and
      // `null` is the honest answer until it has a box.
      if (!element || element.getBoundingClientRect().width === 0) {
        setMeasured(null);
        return;
      }
      setMeasured(measureGrips(element, shell, columns, rows));
    };

    measure();
    // One frame later as well: fonts and images settle after the first paint, and a row's height is
    // whatever its content ended up being.
    const frame = requestAnimationFrame(measure);

    /**
     * Three sources, and the two that are NOT here are the interesting part.
     *
     * - **A `ResizeObserver` on the shell and the scroller** — the box changing is what moves a bar, and
     *   that covers the window resizing too (the shell is fluid), so there is no `resize` listener: it
     *   would be a second answer to a question already answered.
     * - **A transaction** — typing reflows a row's height, and no observer fires for that if the box
     *   stays the same size.
     * - **A scroll of the EDITOR's own scroller, and nothing else.** A page scroll needs no work at all:
     *   the bars are absolutely positioned inside the shell, so they travel with it. What does need work
     *   is the editor scrolling INTERNALLY (`overflow-y-auto`), which moves the table relative to the
     *   shell the bars are measured against.
     *
     * It observes the shell and the scroller rather than the TABLE for the same reason the element is
     * re-resolved on every measure: the table's DOM identity is not stable across a node-view rebuild.
     */
    const observer = new ResizeObserver(measure);
    observer.observe(shell);
    const scroller = editor.view.dom.parentElement;
    if (scroller) observer.observe(scroller);
    editor.on("transaction", measure);
    // A position, not a visibility — `IntersectionObserver` answers "is it in view", which is a
    // different question and cannot place a bar.
    // eslint-disable-next-line unicorn/prefer-observer-apis -- repositioning needs the scroll offset
    scroller?.addEventListener("scroll", measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      editor.off("transaction", measure);
      scroller?.removeEventListener("scroll", measure);
    };
  }, [editor, containerRef, pos, columns, rows]);

  if (pos === null || !focused || !measured) return null;
  const selected = reading?.selected ?? { columns: [], rows: [], whole: false };

  return (
    /* One overlay, so the bars share a coordinate space and nothing of theirs can intercept a click
       meant for the document — `pointer-events-none` here, restored per bar. */
    <div aria-hidden={false} className="pointer-events-none absolute inset-0">
      {/* The corner: every cell at once, which is what a style op wants when it means "the table". */}
      <button
        type="button"
        aria-label={labels.tableSelectAll}
        aria-pressed={selected.whole}
        className={cn(GRIP_FACE, "pointer-events-auto", selected.whole && GRIP_ON)}
        style={{ left: measured.table.left - GRIP - GAP, top: measured.table.top - GRIP - GAP, width: GRIP, height: GRIP }}
        onClick={() => selectBand(editor, { kind: "table" })}
        {...preventFocusSteal}
      />
      {measured.columns.map((box, index) => (
        <button
          key={`c${index}`}
          type="button"
          // The number a person would say, so 1-based — and formatted here rather than in the label,
          // because formatting is the component's decision and the label only orders words.
          aria-label={labels.tableSelectColumn({ index: String(index + 1) })}
          aria-pressed={selected.columns.includes(index)}
          className={cn(GRIP_FACE, "pointer-events-auto", selected.columns.includes(index) && GRIP_ON)}
          style={{ left: box.offset, top: measured.table.top - GRIP - GAP, width: box.length, height: GRIP }}
          onClick={() => selectBand(editor, { kind: "column", index })}
          {...preventFocusSteal}
        />
      ))}
      {measured.rows.map((box, index) => (
        <button
          key={`r${index}`}
          type="button"
          aria-label={labels.tableSelectRow({ index: String(index + 1) })}
          aria-pressed={selected.rows.includes(index)}
          className={cn(GRIP_FACE, "pointer-events-auto", selected.rows.includes(index) && GRIP_ON)}
          style={{ left: measured.table.left - GRIP - GAP, top: box.offset, width: GRIP, height: box.length }}
          onClick={() => selectBand(editor, { kind: "row", index })}
          {...preventFocusSteal}
        />
      ))}
    </div>
  );
}
