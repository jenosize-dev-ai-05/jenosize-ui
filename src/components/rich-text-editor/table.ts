/**
 * **The table op table — the ONE place a table operation's glyph, label, command and availability
 * live** (AGENTS §4: a closed set is a named union whose member owns EVERY behaviour derived from it,
 * in one table).
 *
 * It was inside `TablePopover.tsx` until the caret gained a second surface. Two readers now render the
 * same twelve ops — the popover opened from the band toolbar's Table button, and the floating strip
 * that hangs under a table the caret is inside — and two copies of a list like this is exactly how the
 * two come to disagree about which op is available.
 *
 * Pure, so it is assertable: `table.test.ts` covers `tableShape` and `selectedTable` against a real
 * headless editor, which is the same posture `range.ts`, `find.ts` and `image.ts` hold.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import {
  BetweenHorizontalEndIcon,
  BetweenHorizontalStartIcon,
  BetweenVerticalEndIcon,
  BetweenVerticalStartIcon,
  Columns3Icon,
  PanelLeftIcon,
  PanelTopIcon,
  Rows3Icon,
  TableCellsMergeIcon,
  TableCellsSplitIcon,
  Trash2Icon,
} from "../icons/core";

import type { Editor, ProseMirrorNode } from "./engine";
import type { StringLabelKey } from "./tools";
import type { IconComponent } from "../icons/shared";

/**
 * The table's shape at the caret — rows, and columns counted through `colspan`.
 *
 * It exists because **`editor.can()` LIES about the two delete ops**, which the browser pass caught:
 * prosemirror-tables writes its "would this empty the table" guard INSIDE `if (dispatch)`
 * (`deleteColumn` at `prosemirror-tables/dist/index.js:1393`, `deleteRow` at :1510), and Tiptap's
 * `can()` calls every command with `dispatch: undefined` — so the guard never runs and the answer
 * comes back `true`. Measured: on a 1×3 table the Delete column button rendered live, and clicking it
 * did nothing at all. That is the `indent` defect again, and `can().chain()` is not a way out —
 * `createCan` passes `shouldDispatch: false`, so that path has no dispatch either.
 *
 * Read off `editor.state` rather than through a `@tiptap/*` import, so the containment rule holds.
 * Columns are summed through `colspan` because a merged cell is one child covering two columns, and a
 * naive `childCount` would report a two-column table as one and disable a legal delete.
 */
export function tableShape(editor: Editor): { rows: number; columns: number } | null {
  const found = findTable(editor);
  if (!found) return null;
  const { node } = found;
  let columns = 0;
  // Indexed rather than `node.forEach` — ProseMirror's is a node iterator, not `Array#forEach`, but
  // `unicorn/no-for-each` cannot tell them apart and a `for…of` needs an iterable, which it is not.
  for (let rowIndex = 0; rowIndex < node.childCount; rowIndex++) {
    const row = node.child(rowIndex);
    let width = 0;
    for (let cellIndex = 0; cellIndex < row.childCount; cellIndex++) {
      const span = Number(row.child(cellIndex).attrs.colspan);
      width += Number.isFinite(span) && span > 0 ? span : 1;
    }
    columns = Math.max(columns, width);
  }
  return { rows: node.childCount, columns };
}

/**
 * The **document position** of the table the selection sits in, or `null`.
 *
 * A position rather than the node, and rather than a boolean, because it is what `createNodeAnchor`
 * reads: the floating strip hangs from the TABLE's own box, and a range anchor would measure the two
 * carets around the selection instead — which for a caret inside a cell is a zero-width point in the
 * middle of the grid. Same reasoning `ImageToolbar` records for a picture, and the same helper.
 *
 * `$anchor` rather than `$from`: a `CellSelection` spanning several cells has both ends inside the
 * table, so either works, but `$anchor` is the cell the user started in and is the one prosemirror-
 * tables' own commands are relative to.
 */
export function selectedTable(editor: Editor): number | null {
  return findTable(editor)?.pos ?? null;
}

/** The shared walk. Both readers above want the same ancestor and differ only in what they take from
 *  it, so the loop is written once — a second copy is how "am I in a table" and "which table" drift. */
function findTable(editor: Editor): { pos: number; node: ProseMirrorNode } | null {
  if (editor.isDestroyed) return null;
  const { $anchor } = editor.state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    const node = $anchor.node(depth);
    if (node.type.name === "table") return { pos: $anchor.before(depth), node };
  }
  return null;
}

/**
 * One op.
 *
 * `can` is what keeps this honest: `mergeCells` on a single cell is a silent no-op in ProseMirror, and
 * a button that looks live and does nothing is the defect this component has already paid for once
 * with `indent`. The two deletes need MORE than `can()` — see {@link tableShape} for why the engine's
 * own answer is wrong there.
 */
export interface TableOp {
  key: string;
  /** Key into the label table — the accessible name AND the tooltip. A `StringLabelKey`, so a renamed
   *  label fails to compile here instead of rendering `undefined` as a button's name. */
  label: StringLabelKey;
  /** From `../icons/core`, never an inline `<svg>` (`icons:check` fails one in `src/`). */
  icon: IconComponent;
  /** Which visual group the op belongs to. A named union rather than a hand-written separator list at
   *  each render site: both surfaces draw the same breaks, and a break is a fact about the op. */
  group: TableOpGroup;
  /** Destructive ops paint their glyph in the error role. `deleteRow`/`deleteColumn` are the reason the
   *  strip can be icon-only at all — the glyph says WHICH axis and the colour says what happens to it,
   *  which one Lucide mark cannot do on its own. */
  destructive?: boolean;
  run: (editor: Editor) => void;
  can: (editor: Editor) => boolean;
  /** Set for the one op that ends the table's existence — it closes the popover, because the state it
   *  was showing ops for is gone. */
  closes?: boolean;
}

/** The four bands the ops fall into. Declaration order below IS the render order in both surfaces. */
export type TableOpGroup = "insert" | "delete" | "cell" | "header" | "table";

/**
 * Every op, in render order.
 *
 * **The three header toggles are here and were not before**, which was a real capability hole rather
 * than a trade-off: `withHeaderRow` is asked once, in the insert grid, and a table that answered "no"
 * — or one that arrived in a `defaultValue` — could never gain a header afterwards. `TableKit` ships
 * `toggleHeaderRow` / `toggleHeaderColumn` (`@tiptap/extension-table` `dist/index.d.ts:184-198`) and
 * neither was offered.
 *
 * **`toggleHeaderCell` is deliberately NOT offered**, and that is the one omission worth stating: it
 * flips a single cell, so it produces a `<th>` in the middle of a body row — a shape `jz-prose` paints
 * and no reader of the stored HTML expects, reachable from no other affordance in this component. The
 * row and the column are the two honest questions.
 */
export const TABLE_OPS: readonly TableOp[] = [
  // Lucide's `between-*` family names the direction the new thing ENTERS from, not the axis of what is
  // already there: `between-vertical-start` is two side-by-side columns with a chevron pointing DOWN
  // into the space above them, i.e. a row inserted at the top. Read off the glyph geometry
  // (`lucide-react/dist/esm/icons/*.mjs`), not off the name, because the name reads backwards.
  {
    key: "addRowBefore",
    label: "tableAddRowBefore",
    icon: BetweenVerticalStartIcon,
    group: "insert",
    run: (e) => void e.commands.addRowBefore(),
    can: (e) => e.can().addRowBefore(),
  },
  {
    key: "addRowAfter",
    label: "tableAddRowAfter",
    icon: BetweenVerticalEndIcon,
    group: "insert",
    run: (e) => void e.commands.addRowAfter(),
    can: (e) => e.can().addRowAfter(),
  },
  {
    key: "addColumnBefore",
    label: "tableAddColumnBefore",
    icon: BetweenHorizontalStartIcon,
    group: "insert",
    run: (e) => void e.commands.addColumnBefore(),
    can: (e) => e.can().addColumnBefore(),
  },
  {
    key: "addColumnAfter",
    label: "tableAddColumnAfter",
    icon: BetweenHorizontalEndIcon,
    group: "insert",
    run: (e) => void e.commands.addColumnAfter(),
    can: (e) => e.can().addColumnAfter(),
  },
  // The `> 1` clauses are the correction to `can()` — deleting the last row or column is refused by
  // the engine, silently, so the button must say so. "Delete the whole thing" already has its own
  // button in the last group.
  {
    key: "deleteRow",
    label: "tableDeleteRow",
    icon: Rows3Icon,
    group: "delete",
    destructive: true,
    run: (e) => void e.commands.deleteRow(),
    can: (e) => e.can().deleteRow() && (tableShape(e)?.rows ?? 0) > 1,
  },
  {
    key: "deleteColumn",
    label: "tableDeleteColumn",
    icon: Columns3Icon,
    group: "delete",
    destructive: true,
    run: (e) => void e.commands.deleteColumn(),
    can: (e) => e.can().deleteColumn() && (tableShape(e)?.columns ?? 0) > 1,
  },
  {
    key: "mergeCells",
    label: "tableMergeCells",
    icon: TableCellsMergeIcon,
    group: "cell",
    run: (e) => void e.commands.mergeCells(),
    can: (e) => e.can().mergeCells(),
  },
  {
    key: "splitCell",
    label: "tableSplitCell",
    icon: TableCellsSplitIcon,
    group: "cell",
    run: (e) => void e.commands.splitCell(),
    can: (e) => e.can().splitCell(),
  },
  {
    key: "toggleHeaderRow",
    label: "tableToggleHeaderRow",
    icon: PanelTopIcon,
    group: "header",
    run: (e) => void e.commands.toggleHeaderRow(),
    can: (e) => e.can().toggleHeaderRow(),
  },
  {
    key: "toggleHeaderColumn",
    label: "tableToggleHeaderColumn",
    icon: PanelLeftIcon,
    group: "header",
    run: (e) => void e.commands.toggleHeaderColumn(),
    can: (e) => e.can().toggleHeaderColumn(),
  },
  {
    key: "deleteTable",
    label: "tableDelete",
    icon: Trash2Icon,
    group: "table",
    destructive: true,
    run: (e) => void e.commands.deleteTable(),
    can: (e) => e.can().deleteTable(),
    closes: true,
  },
];

/** Which ops are currently available, plus whether the caret is in a table at all — the ONE shape both
 *  surfaces subscribe to, so a table op cannot be live on one surface and greyed on the other. */
export type TableOpFlags = Readonly<Record<string, boolean>>;

export function readTableFlags(editor: Editor): TableOpFlags {
  const next: Record<string, boolean> = { inTable: editor.isActive("table") };
  for (const op of TABLE_OPS) next[op.key] = op.can(editor);
  return next;
}

export function tableFlagsEqual(a: TableOpFlags | null, b: TableOpFlags | null): boolean {
  if (a === null || b === null) return a === b;
  const keys = Object.keys(a);
  // Length first — comparing only one side's keys is what made the toolbar's own `equalityFn`
  // asymmetric and froze the strip. Same shape of bug, same guard.
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) if (a[key] !== b[key]) return false;
  return true;
}
