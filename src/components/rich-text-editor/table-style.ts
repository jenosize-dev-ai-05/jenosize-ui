/**
 * **A table's own look — treatment, cell fill, vertical alignment and column width — and every pure
 * function over them.**
 *
 * The editor could build a table and reshape it (`table.ts` owns those eleven structural ops) and
 * then do nothing else to it. Every table any document ever stored rendered as the same hairline
 * grid with the same header band: correct, and the only answer on offer. This file is the other half
 * — the four axes that decide what a table LOOKS like — and it is deliberately a sibling of
 * `table.ts` rather than part of it, because the two answer different questions. `table.ts` changes
 * the table's SHAPE (a row appears, a cell merges); nothing here moves a single character of
 * content.
 *
 * ## The storage is `hr.ts`'s, applied to four axes instead of three
 *
 * That file already had to answer "how does a block node carry a look through a stored document",
 * and every one of its answers transfers verbatim:
 *
 * - **A closed set is a `data-*` attribute the STYLESHEET is the only interpreter of**
 *   (`data-treatment`, `data-valign`), so `@utility jz-prose` paints a stored table with zero
 *   JavaScript — the same reason a divider's texture is not an inline style.
 * - **Absence IS the resting state.** No `data-treatment` means `grid`, no `data-valign` means
 *   `top`, no class means no fill. This is what leaves every table in every existing document
 *   byte-identical: a stamped `data-treatment="grid"` on every table would move every stored
 *   `value` and every pixel baseline for no visible change.
 * - **A colour is NOT a new vocabulary.** A cell's fill is a {@link ProseColorValue} written through
 *   `color.ts`'s own serializer — `class="jz-cell jz-cell--blue"`, or `jz-cell--custom` plus a
 *   `--jz-cell` custom property for a literal. So a filled cell gets the palette, the `colors` prop,
 *   the `CSS_COLOR` grammar and the dark-awareness of a NAME for free, and this file adds no second
 *   way to spell a colour. It is the THIRD user of that cascade after the two text marks and the
 *   rule, which is why `ColorPopover` grew a `cell` target rather than a fourth surface.
 *
 * ## Why the fill reads from the HIGHLIGHT roles, not the text ones
 *
 * A cell fill sits BEHIND text, exactly as a `<mark>` does, so it paints from `--color-prose-*-mark`
 * — the wash half of the palette, already tuned so `text-primary` stays legible on it in both
 * themes. Painting from `--color-prose-*` (the text half) would put body copy on a saturated -600
 * and fail contrast in light mode at every one of the eight names. The chips in the picker read the
 * same roles for the same reason, which is what makes what you press what you get.
 *
 * ## The two guards, stated once
 *
 * {@link applyColumnWidth} and `table-move.ts` both refuse a table that carries a MERGED cell, and
 * that is a real limitation rather than an oversight. Both need to know which COLUMN a cell is in,
 * and with a `colspan`/`rowspan` in play a cell's index within its row is not its column index —
 * prosemirror-tables answers that with a `TableMap`, which lives behind the import boundary
 * `engine.ts` owns. Guessing the index instead would silently widen the wrong column. So the
 * capability reports itself unavailable (the menu row greys out) rather than acting on a guess,
 * which is the same posture `tableShape` takes about the two deletes `can()` lies about.
 *
 * Pure on purpose — no React, no DOM beyond reading an element's attributes — like `hr.ts` and
 * `image.ts`.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import {
  AlignVerticalJustifyCenterIcon,
  AlignVerticalJustifyEndIcon,
  AlignVerticalJustifyStartIcon,
  ChevronsLeftRightIcon,
  ChevronsRightLeftIcon,
  MoveHorizontalIcon,
  Rows3Icon,
  TableIcon,
  TableRowsSplitIcon,
} from "../icons/core";

import { proseValueAttributes, readProseValue, sameProseColor, type ProseColorValue } from "./color";
import { Extension, TableView } from "./engine";

import type { Editor, EditorState, ProseMirrorNode } from "./engine";
import type { StringLabelKey } from "./tools";
import type { IconComponent } from "../icons/shared";

/** The node type names, spelled once. All four are prosemirror-tables', not ours — we only add
 *  attributes to them, so a rename upstream fails here rather than in four render sites. */
export const TABLE_NODE = "table";
export const TABLE_ROW_NODE = "tableRow";
export const TABLE_CELL_NODE = "tableCell";
export const TABLE_HEADER_NODE = "tableHeader";

/** Both cell types, as one list. A header cell is a cell for every purpose in this file — it takes a
 *  fill, a vertical alignment and a width exactly as a body cell does — and the two are only ever
 *  reached together, so the pair is written once. */
export const CELL_NODES = [TABLE_CELL_NODE, TABLE_HEADER_NODE] as const;

/** The attribute names the schema writes and `sanitize.ts` allows — shared constants, so a rename
 *  cannot leave one of them behind. */
export const TABLE_TREATMENT_ATTR = "data-treatment";
export const CELL_ALIGN_ATTR = "data-valign";

/** The base class a filled cell carries, beside its `jz-cell--<name>` modifier. Public API in the
 *  same sense `jz-color` is: a consuming site's own CSS names it, and `docs/components/rich-text-editor.md`
 *  documents it. */
export const CELL_CLASS = "jz-cell";

/* ------------------------------------------------------------------ axis 1 · the table's treatment */

/**
 * How the table's own rules are drawn — the axis that decides whether it reads as a data grid or as
 * editorial prose.
 *
 * Three members and not four: `grid` is the hairline grid this component has always painted,
 * `striped` adds a zebra wash to the body rows (the one thing that makes a long table scannable),
 * and `plain` removes the cell rules entirely and keeps a single strong rule under the header — the
 * look a magazine uses and the one a bordered grid can never be talked into. A "borderless" fourth
 * member was considered and cut: it is `plain` without the header rule, i.e. a table nobody can read
 * the columns of.
 *
 * **`grid`, not `default`** — the resting state gets a real NAME (AGENTS §4: "the neither state gets
 * a name" rather than being an unspellable default). `ProseTableTreatment` rather than
 * `TableTreatment` for the other half of the same rule: `src/components/table/shared.ts` already
 * owns that word for the `<Table>` COMPONENT's `divided | striped` axis, and one name for two
 * different closed sets is how a reader comes to believe they are the same set. `striped` means the
 * same thing in both and paints from the same `bg-secondary` role, which is the point of aligning
 * the one member they share.
 */
export const PROSE_TABLE_TREATMENTS = ["grid", "striped", "plain"] as const;
export type ProseTableTreatment = (typeof PROSE_TABLE_TREATMENTS)[number];

/** The treatments a table may be STORED with. `grid` is the resting state and is stored as
 *  absence, so it is not a member — the same shape `hr.ts` gives `STORED_HR_TEXTURES`. */
export const STORED_TABLE_TREATMENTS = PROSE_TABLE_TREATMENTS.filter((treatment) => treatment !== "grid");

/** Read a treatment off a node's attributes, resolving absence to the resting state. Anything out of
 *  set reads as `grid` too: an unknown value paints nothing, so reporting it as itself would tick
 *  a menu row for a state the document is not in. */
export function readTableTreatment(attrs: Record<string, unknown>): ProseTableTreatment {
  const raw = attrs.treatment ?? attrs[TABLE_TREATMENT_ATTR];
  return raw === "striped" || raw === "plain" ? raw : "grid";
}

/** The schema's `parseHTML` side. Separate from the reader for the reason `hr.ts` gives: parsing is
 *  about what a DOCUMENT may say, reading is about what a NODE currently holds. `grid` parses
 *  back to `null`, because storing it would re-introduce the stamped default absence exists to
 *  avoid. */
export function parseTableTreatment(raw: string | null): ProseTableTreatment | null {
  const treatment = readTableTreatment({ treatment: raw });
  return treatment === "grid" ? null : treatment;
}

/* --------------------------------------------------------------- axis 2 · the cell's vertical align */

/**
 * Where a cell's content sits in a row taller than itself.
 *
 * `top` is the resting state because that is what `jz-prose` already paints (`align-top` on every
 * cell), so absence and the stylesheet agree with no migration. The axis matters the moment a table
 * has one tall cell — a one-word cell floating at the top of a five-line row is the single most
 * common complaint about an authored table, and there was no way to answer it.
 *
 * Deliberately NOT the same axis as the four align tools: those set `text-align` on the PARAGRAPH
 * inside the cell (horizontal), which already works inside a table and is untouched here.
 */
export const CELL_ALIGNS = ["top", "middle", "bottom"] as const;
export type CellAlign = (typeof CELL_ALIGNS)[number];

/** The alignments a cell may be STORED with — `top` is the resting state, stored as absence. */
export const STORED_CELL_ALIGNS = CELL_ALIGNS.filter((align) => align !== "top");

export function readCellAlign(attrs: Record<string, unknown>): CellAlign {
  const raw = attrs.valign ?? attrs[CELL_ALIGN_ATTR];
  return raw === "middle" || raw === "bottom" ? raw : "top";
}

export function parseCellAlign(raw: string | null): CellAlign | null {
  const align = readCellAlign({ valign: raw });
  return align === "top" ? null : align;
}

/* ------------------------------------------------------------------------ axis 3 · the cell's fill */

/**
 * Read a cell's fill off an element — `color.ts`'s parser, pointed at our base class.
 *
 * Unlike a rule, a cell **keeps gradients**: `jz-color--gradient` is refused on an `<hr>` because a
 * rule's `background-image` is where its texture lives, and a cell has no texture competing for that
 * channel. So all three {@link ProseColorValue} kinds are storable here, and the picker offers the
 * caller's full `customColors` set rather than the solid-only subset the rule takes.
 */
export function parseCellFill(element: HTMLElement): ProseColorValue | null {
  return readProseValue(element, CELL_CLASS);
}

/* ---------------------------------------------------------------------- axis 4 · the column's width */

/**
 * How wide a column is — three named steps rather than a drag handle, and the handle is why.
 *
 * `TableKit` is configured `resizable: false` (`extensions.ts`) because the resize plugin paints its
 * own `.column-resize-handle` and wraps the table in its own `TableView` div — an affordance we do
 * not paint is worse than one we do not offer. That left column width reachable only by a document
 * arriving with one. Three steps are what a menu can express: a step is a decision, where a drag is
 * a gesture, and a menu has nowhere to put a gesture.
 *
 * The values land in prosemirror-tables' own `colwidth` attribute, so they round-trip through the
 * `<colgroup>` the table node already renders and through `sanitize.ts`, which has allowed
 * `colwidth` since the node shipped.
 */
export const COLUMN_WIDTHS = ["auto", "narrow", "wide"] as const;
export type ColumnWidth = (typeof COLUMN_WIDTHS)[number];

/**
 * What each step is worth, in px. `auto` is absence — no `colwidth`, which is what makes the column
 * share the remaining space.
 *
 * 120 and 320 rather than a ratio, because `colwidth` is a pixel array by prosemirror-tables' own
 * definition and there is nothing to express a ratio in. They are read against `jz-prose`'s
 * `table-fixed w-full`, where an explicit `<col width>` is honoured and the unset columns divide
 * what is left — so "narrow" and "wide" are relative in practice even though they are absolute in
 * storage.
 */
export const COLUMN_WIDTH_PX: Record<Exclude<ColumnWidth, "auto">, number> = { narrow: 120, wide: 320 };

/**
 * Which step a stored `colwidth` corresponds to, or `null` for a width we did not write.
 *
 * `null` is a real answer and not a fallback to `auto`: a table pasted from another tool can carry
 * any pixel count, and ticking `auto` for a column that is plainly 214px wide would be the menu
 * lying about the document. No step is ticked, and pressing one still works.
 */
export function readColumnWidth(colwidth: unknown): ColumnWidth | null {
  if (colwidth === null || colwidth === undefined) return "auto";
  if (!Array.isArray(colwidth) || colwidth.length === 0) return "auto";
  const first = Number(colwidth[0]);
  if (!Number.isFinite(first) || first <= 0) return "auto";
  for (const step of ["narrow", "wide"] as const) if (COLUMN_WIDTH_PX[step] === first) return step;
  return null;
}

/* -------------------------------------------------------------------------------- reading the caret */

/** What an ancestor walk found. */
interface FoundNode {
  /** The position BEFORE the node, which is what `setNodeMarkup` and `createNodeAnchor` both take. */
  pos: number;
  node: ProseMirrorNode;
  /** The depth it was found at. Only {@link applyColumnWidth} needs it — a cell's index within its
   *  row is `$anchor.index(depth - 1)`, and there is no other way back to it. */
  depth: number;
}

/** The nearest ancestor of one of `names`, walking out from the selection's anchor.
 *
 *  The same walk `table.ts` does for its own readers, written again rather than imported so this file
 *  stays a LEAF that `table.ts` may depend on (it does — the move ops are `TABLE_OPS` members) without
 *  a cycle. */
function findAncestorIn(state: EditorState, names: readonly string[]): FoundNode | null {
  const { $anchor } = state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    const node = $anchor.node(depth);
    if (names.includes(node.type.name)) return { pos: $anchor.before(depth), node, depth };
  }
  return null;
}

function findAncestor(editor: Editor, names: readonly string[]): FoundNode | null {
  return editor.isDestroyed ? null : findAncestorIn(editor.state, names);
}

/** What every style surface subscribes to — all four axes in ONE reading, or `null` outside a table.
 *
 *  One object rather than four readers for the reason `TableToolbar` records about its own
 *  subscription: a surface that re-renders on four separate selectors re-renders four times per
 *  transaction, and the four answers must be consistent with each other or the menu ticks two rows
 *  of one radio. */
export interface TableStyleReading {
  treatment: ProseTableTreatment;
  /**
   * Whether the caret is inside a CELL, and not merely inside the table.
   *
   * Its own field rather than something read off `align`, because `align` cannot answer it: `null`
   * there would mean both "no cell" and "a cell at the resting alignment", and the two need opposite
   * handling — one disables the axis, the other ticks its first row. ProseMirror does put the
   * selection inside a table and outside every cell, transiently, while a gapcursor is placed.
   */
  inCell: boolean;
  /** `null` only when {@link inCell} is false. */
  align: CellAlign | null;
  fill: ProseColorValue | null;
  /** `null` for a stored width that is none of the three steps — see {@link readColumnWidth}. */
  width: ColumnWidth | null;
  /** False when the table carries a merged cell, which is what {@link applyColumnWidth} and the two
   *  move ops refuse — see the file header. Read once here so every surface greys the same rows. */
  simple: boolean;
}

export function readTableStyle(editor: Editor): TableStyleReading | null {
  const table = findAncestor(editor, [TABLE_NODE]);
  if (!table) return null;
  const cell = findAncestor(editor, CELL_NODES);
  return {
    treatment: readTableTreatment(table.node.attrs as Record<string, unknown>),
    inCell: cell !== null,
    align: cell ? readCellAlign(cell.node.attrs as Record<string, unknown>) : null,
    fill: cell ? ((cell.node.attrs.background as ProseColorValue | null | undefined) ?? null) : null,
    width: cell ? readColumnWidth(cell.node.attrs.colwidth) : null,
    simple: isSimpleTable(table.node),
  };
}

/** Two readings, compared — what an `equalityFn` needs so the surface does not re-render per
 *  keystroke. `fill` goes through `color.ts`'s own `sameProseColor`, which is the same function that
 *  decides whether a picker chip is ticked: a second copy of "are these the same colour" is exactly
 *  the drift this file's storage decisions exist to avoid. */
export function tableStyleEqual(a: TableStyleReading | null, b: TableStyleReading | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    a.treatment === b.treatment &&
    a.inCell === b.inCell &&
    a.align === b.align &&
    a.width === b.width &&
    a.simple === b.simple &&
    sameProseColor(a.fill, b.fill)
  );
}

/**
 * Does this table carry only 1×1 cells?
 *
 * The guard both column width and the two move ops read — see the file header for why a merged cell
 * makes a column INDEX unknowable outside prosemirror-tables' own `TableMap`. Exported because
 * `table-move.ts` asks the same question of the same node and two copies of it would be two
 * definitions of "simple".
 */
export function isSimpleTable(table: ProseMirrorNode): boolean {
  for (let rowIndex = 0; rowIndex < table.childCount; rowIndex++) {
    const row = table.child(rowIndex);
    for (let cellIndex = 0; cellIndex < row.childCount; cellIndex++) {
      const { colspan, rowspan } = row.child(cellIndex).attrs;
      if (Number(colspan) > 1 || Number(rowspan) > 1) return false;
    }
  }
  return true;
}

/* --------------------------------------------------------------------------------------- writing */

/**
 * **None of the four writers chains `.focus()`, and that is the surface's decision rather than an
 * omission.**
 *
 * Every one of them is reached from a MENU, and `TableMenu` already states the rule for everything it
 * runs: a structural op is rarely the only one you want, so the menu stays open and the command runs
 * against ProseMirror's stored selection — which a DOM blur does not disturb. Every member of
 * `TABLE_OPS` has always worked that way (`e.commands.addRowBefore()`, no chain), and a style axis
 * that grabbed focus back would be the same list of controls behaving two different ways.
 *
 * It also removes a failure that had nothing to do with focus. `chain().focus()` makes Tiptap append
 * a **`scrollIntoView`**, which sends the view through `coordsAtPos` → `singleRect` →
 * `getClientRects` on a DOM node — a method jsdom does not give a text node. Under vitest that threw
 * ASYNCHRONOUSLY, so the suite reported 3762 passed and exited 1: an unhandled error, intermittent,
 * green on `pre-commit` about half the time and red on `pre-push` at random. Bisected by a peer
 * session against the whole tree, and reproduced here 2 runs in 3.
 *
 * Where focus genuinely has to come back, the SURFACE owns it: `ColorPopover` sets its `refocus` ref
 * and focuses once, when it closes.
 */

/**
 * Set the table's treatment.
 *
 * `grid` writes `null`, which REMOVES the attribute — the reset `applyHrLayout` performs and for
 * the identical reason: the resting state must leave no trace in the document.
 */
export function applyTableTreatment(editor: Editor, treatment: ProseTableTreatment): void {
  editor.commands.updateAttributes(TABLE_NODE, { treatment: treatment === "grid" ? null : treatment });
}

/**
 * Set the vertical alignment of every cell in the current selection.
 *
 * `setCellAttribute` is prosemirror-tables' own command and it acts on the **whole `CellSelection`**,
 * which is the behaviour that makes the tool worth having: drag across a row, press Middle, and the
 * row is aligned. With a plain caret it acts on the one cell the caret is in.
 */
export function applyCellAlign(editor: Editor, align: CellAlign): void {
  editor.commands.setCellAttribute("valign", align === "top" ? null : align);
}

/** Set (or clear, with `null`) the fill of every cell in the current selection. Same command, same
 *  multi-cell reach — which is what makes "fill this row" one gesture. */
export function applyCellFill(editor: Editor, value: ProseColorValue | null): void {
  editor.commands.setCellAttribute("background", value);
}

/**
 * Set the width of the column the caret is in — **every cell of it, in every row.**
 *
 * That fan-out is not a convenience: `createColGroup` (`@tiptap/extension-table`) builds the
 * `<colgroup>` from the FIRST row's cells only, so a `colwidth` written on the caret's own cell
 * changes nothing at all unless the caret happens to be in row 1 — a tool that works on the top row
 * and silently no-ops everywhere else. Writing the whole column is also what keeps the document
 * self-consistent if a later edit deletes row 1.
 *
 * Refuses a table with a merged cell, and answers `false` when it does — see the file header. The
 * caller does not need to check first: {@link TableStyleReading.simple} is what greys the menu rows,
 * and this is the second boundary behind it.
 *
 * @returns whether the width was (or could be) applied.
 */
export function applyColumnWidth(editor: Editor, width: ColumnWidth): boolean {
  return editor.commands.command(({ tr, state, dispatch }) => {
    const table = findAncestorIn(state, [TABLE_NODE]);
    const cell = findAncestorIn(state, CELL_NODES);
    if (!table || !cell || !isSimpleTable(table.node)) return false;

    if (!dispatch) return true;

    // The cell's index within its row. Sound ONLY because the table is simple — with a colspan in
    // play this is not the column index, which is the whole of the guard above.
    const column = state.selection.$anchor.index(cell.depth - 1);
    // `null` REMOVES the width, which is what makes `auto` share the remaining space rather than
    // pinning the column at whatever it happened to measure.
    const value = width === "auto" ? null : [COLUMN_WIDTH_PX[width]];

    // `setNodeMarkup` never changes a node's size, so every position computed here stays valid for
    // the whole walk — which is why this can run forwards without re-resolving after each write.
    let rowPos = table.pos + 1;
    for (let rowIndex = 0; rowIndex < table.node.childCount; rowIndex++) {
      const row = table.node.child(rowIndex);
      let cellPos = rowPos + 1;
      for (let cellIndex = 0; cellIndex < row.childCount; cellIndex++) {
        const node = row.child(cellIndex);
        if (cellIndex === column) tr.setNodeMarkup(cellPos, undefined, { ...node.attrs, colwidth: value });
        cellPos += node.nodeSize;
      }
      rowPos += row.nodeSize;
    }
    return true;
  });
}

/**
 * The four attributes, added to prosemirror-tables' nodes rather than replacing them.
 *
 * **`addGlobalAttributes`, not `TableKit.configure`.** `configure()` sets extension OPTIONS, and an
 * attribute is a schema field — the same wall `code`'s `excludes` hits in `extensions.ts`. Unlike
 * `code` there is nothing to take out and re-add here: four ordinary attributes on three existing
 * node types is precisely what a global attribute is, and this route keeps `TableKit` the single
 * bundled import `engine.ts` documents.
 *
 * Every `renderHTML` returns `{}` for the resting state rather than a `null` value, which is what
 * keeps an untouched table byte-identical to the HTML this component emitted before this pass.
 */
export const TableStyleAttributes = Extension.create({
  name: "tableStyle",
  addGlobalAttributes() {
    return [
      {
        types: [TABLE_NODE],
        attributes: {
          treatment: {
            default: null,
            // Normalised on the way IN, never stored verbatim: a document from another tool cannot
            // smuggle a `data-treatment="zebra"` the stylesheet has no rule for.
            parseHTML: (element: HTMLElement) => parseTableTreatment(element.getAttribute(TABLE_TREATMENT_ATTR)),
            renderHTML: (attributes: Record<string, unknown>) => (attributes.treatment ? { [TABLE_TREATMENT_ATTR]: attributes.treatment } : {}),
          },
        },
      },
      {
        types: [...CELL_NODES],
        attributes: {
          valign: {
            default: null,
            parseHTML: (element: HTMLElement) => parseCellAlign(element.getAttribute(CELL_ALIGN_ATTR)),
            renderHTML: (attributes: Record<string, unknown>) => (attributes.valign ? { [CELL_ALIGN_ATTR]: attributes.valign } : {}),
          },
          background: {
            default: null,
            parseHTML: (element: HTMLElement) => parseCellFill(element),
            // The class-and-style pair `color.ts` already writes for a coloured run, on a `<td>`.
            // Sharing the serializer is what keeps ONE spelling of a stored colour in the document.
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.background ? proseValueAttributes(attributes.background as ProseColorValue, CELL_CLASS) : {},
          },
        },
      },
    ];
  },
});

/* ------------------------------------------------------------------------- the axes, as ONE table */

/**
 * Every value any style axis can hold — a closed union of nine, and it is what `DropdownMenu`'s
 * menu-wide radio `V` is checked against.
 *
 * A single union rather than three, for a reason that is upstream's rather than ours: `items` is one
 * heterogeneous recursive array, so TypeScript infers ONE `V` across every radio cluster in the menu
 * (`DropdownMenuRadioItem` says so in its own TSDoc). Writing it out here is what makes a `value`
 * that matches no member a compile error rather than a cluster rendering nothing selected. It also
 * forces the nine to stay mutually distinct, which they must be for the same reason.
 */
export type TableStyleValue = ProseTableTreatment | CellAlign | ColumnWidth;

/**
 * One answer on one axis — and **the member owns its own command** (AGENTS §4), which is the whole
 * reason this shape works.
 *
 * The obvious alternative is an axis-level `apply(editor, value)`, and it cannot be typed: the three
 * axes take three different unions, the array holding them collapses to their join, and every call
 * site needs a cast back down. Handing each member its own zero-argument `apply` deletes the
 * question — there is no value to narrow, because the value never travels.
 */
export interface TableStyleMember {
  value: TableStyleValue;
  /** Key into the label table — the row's whole name, since the cluster's heading carries the axis. */
  label: StringLabelKey;
  /** From `../icons/core`, never an inline `<svg>` (`icons:check` fails one in `src/`). */
  icon: IconComponent;
  apply: (editor: Editor) => void;
}

/** One axis — a radio cluster in the style submenu. */
export interface TableStyleAxis {
  key: string;
  /** The cluster's heading. It names the AXIS, which is what lets each member below be one word. */
  label: StringLabelKey;
  members: readonly TableStyleMember[];
  /** Which member is currently on, or `null` for a stored value that is none of them — see
   *  {@link readColumnWidth}, the only axis where that is reachable. */
  read: (reading: TableStyleReading) => TableStyleValue | null;
  /** Whether the axis applies at all right now. Both answers are real: the cell axes need a caret
   *  inside a CELL (a gapcursor between tables is inside the table and inside no cell), and column
   *  width additionally needs a table with no merged cell — see the file header. A cluster that does
   *  not apply is disabled rather than hidden, so the menu's shape does not move under the pointer. */
  available: (reading: TableStyleReading) => boolean;
}

/**
 * The three axes, in render order.
 *
 * **They are NOT `TABLE_OPS` members, and that is a real distinction rather than a filing choice.**
 * An op is a verb with an availability (`can`) and no state — "add a row" is never *on*. An axis is a
 * radio: it has a current answer, exactly one member is on at a time, and pressing the member that is
 * already on is a no-op rather than a toggle. Forcing them into the op table would mean giving every
 * op an `active` it never uses, and then a render site deciding per op whether to draw a tick — the
 * second derivation from one string that AGENTS §4 exists to forbid.
 */
export const TABLE_STYLE_AXES: readonly TableStyleAxis[] = [
  {
    key: "treatment",
    label: "tableTreatment",
    read: (reading) => reading.treatment,
    // The table always has a treatment, so this axis is never unavailable — the caret being anywhere
    // in the table is the whole precondition, and there is no reading without that.
    available: () => true,
    members: [
      // The glyphs draw the OUTCOME rather than naming it: a full grid, banded rows, and a single
      // rule. `TableRowsSplit` is the one Lucide mark that shows a table reduced to one horizontal
      // rule, which is exactly what `plain` paints.
      { value: "grid", label: "tableTreatmentGrid", icon: TableIcon, apply: (e) => applyTableTreatment(e, "grid") },
      { value: "striped", label: "tableTreatmentStriped", icon: Rows3Icon, apply: (e) => applyTableTreatment(e, "striped") },
      { value: "plain", label: "tableTreatmentPlain", icon: TableRowsSplitIcon, apply: (e) => applyTableTreatment(e, "plain") },
    ],
  },
  {
    key: "cellAlign",
    label: "tableCellAlign",
    read: (reading) => reading.align,
    available: (reading) => reading.inCell,
    members: [
      { value: "top", label: "tableAlignTop", icon: AlignVerticalJustifyStartIcon, apply: (e) => applyCellAlign(e, "top") },
      { value: "middle", label: "tableAlignMiddle", icon: AlignVerticalJustifyCenterIcon, apply: (e) => applyCellAlign(e, "middle") },
      { value: "bottom", label: "tableAlignBottom", icon: AlignVerticalJustifyEndIcon, apply: (e) => applyCellAlign(e, "bottom") },
    ],
  },
  {
    key: "columnWidth",
    label: "tableColumnWidth",
    read: (reading) => reading.width,
    // The one axis with a real unavailable state — see {@link applyColumnWidth} and the file header.
    available: (reading) => reading.inCell && reading.simple,
    members: [
      { value: "auto", label: "tableWidthAuto", icon: MoveHorizontalIcon, apply: (e) => void applyColumnWidth(e, "auto") },
      { value: "narrow", label: "tableWidthNarrow", icon: ChevronsRightLeftIcon, apply: (e) => void applyColumnWidth(e, "narrow") },
      { value: "wide", label: "tableWidthWide", icon: ChevronsLeftRightIcon, apply: (e) => void applyColumnWidth(e, "wide") },
    ],
  },
];

/**
 * **The table's node view, corrected in one line** — and the line is a `return false`.
 *
 * Upstream installs a `TableView` whenever resizing is OFF (`Table.addNodeView()` bails only on
 * `isResizable || !View`, and `View` defaults to the class), and that view writes the node's
 * attributes onto the `<table>` **in its constructor only**. Its `update(node)` re-runs
 * `updateColumns` and answers `true` for any node of the same type, so ProseMirror keeps the existing
 * element and the new attributes are never applied.
 *
 * Measured against the real page before this class existed: pressing *Striped* wrote
 * `data-treatment="striped"` into the document — `editor.getHTML()` agreed — and the rendered
 * `<table>` kept whatever it was built with, for ever. Nothing threw, nothing warned, and every gate
 * stayed green while the feature did nothing on screen. `table-style.test.ts` pins it now.
 *
 * `sameMarkup` rather than a check for `treatment` specifically: the question is "did the TABLE node
 * change in a way the DOM already reflects", and naming one attribute would leave the next one to
 * rediscover this the same way. A child cell changing does not alter the table's own markup, so that
 * path still reaches upstream's `update` — which is the whole reason the node view is kept rather
 * than turned off with `View: null`. Dropping it fixes attributes and breaks column widths: the
 * `<colgroup>` lives outside the table's contentDOM, so nothing would refresh it when a cell's
 * `colwidth` changed.
 */
export class ProseTableView extends TableView {
  override update(node: ProseMirrorNode): boolean {
    // Declining the update destroys this view and builds a new one, which is what re-runs the
    // attribute rendering. Cheap, and only on a deliberate act — nobody changes a table's treatment
    // per keystroke.
    if (!node.sameMarkup(this.node)) return false;
    return super.update(node);
  }
}
