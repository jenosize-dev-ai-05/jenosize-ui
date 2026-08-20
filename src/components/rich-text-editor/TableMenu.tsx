/**
 * **The table ops as a MENU — two levels, one builder, two surfaces.**
 *
 * Both places a table op can be reached now render from this file: the band toolbar's Table button
 * (the whole menu at once — a group row per axis pair, with the ops behind it) and the floating strip
 * under the table (one trigger per group, each opening that group's level 2 directly). The
 * items themselves are built by {@link tableOpItems} / {@link tableMenuItems} from `TABLE_OPS`, so the
 * two surfaces cannot disagree about which op exists, where it sits, or whether it is available —
 * which is the same rule `table.ts` was split out for.
 *
 * **Why a menu and not the flat list it replaced.** The popover showed eleven full-width rows in one
 * column (`max-h` scrolling, so the last two were below the fold) and the strip showed eleven
 * icon-only buttons in a wrapping row. Both asked the reader to scan every op to find the axis they
 * were after, and the strip's four `between-*` marks are only distinguishable from EACH OTHER, never
 * at a glance. Level 1 names the axis pair once ("Insert row or column"), so the second click is a
 * choice between two or four rows that differ in one word.
 *
 * **Delete table is NOT a group.** It is the one op whose group holds a single member, and a submenu
 * of one would cost a hover delay and a second click to reach the most final action here — so it is a
 * top-level destructive row after a separator, and its own button on the strip
 * ({@link TABLE_STANDALONE_OPS}).
 *
 * **Every table menu is opened by a TRIGGER, never anchored to a button** — and that is an upstream
 * constraint with a measurement, not a preference. A Base UI menu written trigger-less (positioned by
 * `Menu.Positioner anchor`, which is how our `<Popover>` hangs off a toolbar button) registers **no
 * floating node id**: `MenuTrigger.js:80-90` is the only place that writes `floatingNodeId` into the
 * menu store. So when a submenu opens, its `parentNodeId` is `undefined`, the ROOT's
 * `floatingParentNodeId` is `undefined` too, and `MenuPositioner.js:128` reads that equality as
 * "a SIBLING menu opened" and closes the root. Measured in Chromium against the real page: opening
 * *Insert row or column* closed the whole menu and returned focus to the document, and the reason Base
 * UI reported was `sibling-open`. It reproduced identically at `modal={true}`, so the trap is the
 * missing trigger and nothing else. That is why the band toolbar's Table button IS this menu's trigger
 * (`Toolbar.tsx`) rather than an anchor passed to it, and why a two-level anchored menu is not a thing
 * this library can ship today.
 *
 * **An op does NOT close the menu, and that is the same decision the two old surfaces recorded.** A
 * structural op is rarely the only one you want — add a row, then another, then a header — so every
 * row is `closeOnClick: false` and the commands run against ProseMirror's stored selection, which the
 * menu taking DOM focus does not disturb. `op.closes` (delete the table) is the exception: it ends the
 * state the surface was showing ops for.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { DropdownMenu, type DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { PaintbrushIcon, PaletteIcon } from "../icons/core";

import { useEditorState } from "./engine";
import { readTableFlags, tableFlagsEqual, TABLE_MENU_GROUPS, TABLE_STANDALONE_OPS, type TableOp, type TableOpFlags } from "./table";
import { readTableStyle, TABLE_STYLE_AXES, tableStyleEqual, type TableStyleReading, type TableStyleValue } from "./table-style";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** Runs one op. Never re-focuses while the menu stays open — see the file header; focus goes back to
 *  the document only when an op ends the state the menu was showing ops for. */
export type RunTableOp = (op: TableOp) => void;

/**
 * **Level 2** — one action row per op.
 *
 * `?? true` rather than `?? false` on the availability read, for the reason both old surfaces gave:
 * before the first transaction there is no reading, and greying every op on a table the user just
 * clicked into reads as broken.
 *
 * Generic in the menu's radio value only so these rows can sit in the SAME array as the style group's
 * clusters: `DropdownMenuItem<V>` is invariant in `V` (a radio option's `value` is both read and
 * written), so a `DropdownMenuItem<string>[]` will not go where a `DropdownMenuItem<TableStyleValue>[]`
 * is wanted. Nothing here produces a radio, so `V` is unconstrained and the parameter costs nothing.
 */
export function tableOpItems<V extends string = string>(
  ops: readonly TableOp[],
  flags: TableOpFlags | null,
  labels: Labels,
  run: RunTableOp
): DropdownMenuItem<V>[] {
  return ops.map((op) => ({
    id: op.key,
    label: labels[op.label],
    // The op's own fixed mark, not a caller slot — but it still travels through the row's `leading`,
    // which is the ONE wrapper a leading node is placed by (AGENTS §4 · Slots).
    leading: <op.icon aria-hidden />,
    // The same fact the strip paints, read from the same table rather than re-decided here.
    variant: op.destructive === true ? ("destructive" as const) : undefined,
    disabled: !(flags?.[op.key] ?? true),
    // See the file header: an op leaves the menu open unless it is the one that ends the table.
    closeOnClick: op.closes === true,
    onClick: () => run(op),
  }));
}

/**
 * **The style group** — level 2 is three radio clusters and one row that opens a surface.
 *
 * It is the one level-1 group NOT derived from `TABLE_OPS`, and the shape is why: its members are
 * axes, not verbs. An op is "add a row" — it has an availability and no state, and it is never *on*.
 * An axis has a current answer and exactly one member on at a time, which is a `type: "radio"`
 * cluster and not a list of action rows. `table-style.ts` states the same distinction from the data
 * side; this is the render side of it.
 *
 * **Cell fill is a ROW, not a fourth cluster**, because a colour is not a closed set: the surface it
 * opens offers eight names, a full picker and every literal already in the document. It is the same
 * `<ColorPopover>` the two text marks and the divider use, reached the same way `HrToolbar` reaches
 * it — through the host's one-surface-at-a-time channel, never as a popover nested in this menu. So
 * it is the one row here with `closeOnClick: true`: the menu is handing over to another surface, and
 * two dismissable layers over the same caret is the defect that channel exists to prevent.
 *
 * `disabled` on a cluster is real and reachable: the two cell axes need the caret inside a CELL, and
 * column width additionally needs a table with no merged cell, because a merge makes the column index
 * unknowable outside prosemirror-tables' own `TableMap`. Disabled rather than hidden, so the menu's
 * shape does not move under the pointer between two carets in the same table.
 */
export function tableStyleItems(
  editor: Editor,
  reading: TableStyleReading | null,
  labels: Labels,
  onOpenCellColor: (() => void) | undefined
): DropdownMenuItem<TableStyleValue>[] {
  const items: DropdownMenuItem<TableStyleValue>[] = [];
  if (onOpenCellColor) {
    items.push(
      {
        id: "cellFill",
        label: labels.tableCellFill,
        leading: <PaletteIcon aria-hidden />,
        // A cell must be under the caret for there to be anything to fill.
        disabled: !(reading?.inCell ?? true),
        closeOnClick: true,
        onClick: onOpenCellColor,
      },
      { separator: true }
    );
  }
  for (const axis of TABLE_STYLE_AXES) {
    const available = reading === null || axis.available(reading);
    items.push({
      type: "radio",
      id: axis.key,
      label: labels[axis.label],
      // Controlled, never `defaultValue`: the answer lives in the document, so a menu opened twice on
      // two different cells must show two different ticks. An uncontrolled cluster would show the
      // first cell's answer for the rest of the session.
      //
      // `undefined` when the axis reads a value that is none of its members — a pasted column at some
      // arbitrary pixel width — which renders the cluster with nothing ticked rather than ticking
      // `auto` for a column that is plainly not auto.
      value: reading === null ? undefined : (axis.read(reading) ?? undefined),
      options: axis.members.map((member) => ({
        value: member.value,
        label: labels[member.label],
        leading: <member.icon aria-hidden />,
        disabled: !available,
      })),
      // The MEMBER owns its command (AGENTS §4), so nothing here narrows the value back down — the
      // lookup is the whole of the dispatch.
      onValueChange: (value) => axis.members.find((member) => member.value === value)?.apply(editor),
    });
  }
  return items;
}

/**
 * **The whole menu** — level 1 (a submenu per group) plus the standalone ops under a separator.
 *
 * The separator is drawn from the menu's own `{ separator: true }` item rather than our `<Separator>`,
 * because `role="menu"` may own only items, groups and separators (`DropdownMenu` records the axe
 * failure that taught this) — and it still takes the shared rule paint.
 */
export function tableMenuItems(
  flags: TableOpFlags | null,
  labels: Labels,
  run: RunTableOp,
  style?: { editor: Editor; reading: TableStyleReading | null; onOpenCellColor: (() => void) | undefined }
): DropdownMenuItem<TableStyleValue>[] {
  const groups: DropdownMenuItem<TableStyleValue>[] = TABLE_MENU_GROUPS.map((spec) => ({
    id: spec.group,
    label: labels[spec.label],
    leading: <spec.icon aria-hidden />,
    items: tableOpItems<TableStyleValue>(spec.ops, flags, labels, run),
    // A group is unreachable only when every op behind it is — a submenu that opens onto four dead
    // rows is worse than a dead trigger, and this is derived rather than declared for the same reason
    // the group's own destructive tone is.
    disabled: spec.ops.every((op) => !(flags?.[op.key] ?? true)),
  }));
  // Last of the level-1 rows, after every structural axis: you shape a table before you dress it, and
  // the row order is the only thing that says so.
  if (style)
    groups.push({
      id: "style",
      label: labels.tableGroupStyle,
      leading: <PaintbrushIcon aria-hidden />,
      items: tableStyleItems(style.editor, style.reading, labels, style.onOpenCellColor),
    });
  // Explicit `V`: nothing at this `const` gives TypeScript a contextual type, so the default `string`
  // would win and the spread below would widen the whole array back out of the menu's radio union.
  const standalone = tableOpItems<TableStyleValue>(TABLE_STANDALONE_OPS, flags, labels, run);
  return standalone.length > 0 ? [...groups, { separator: true }, ...standalone] : groups;
}

/** The ops available right now. It re-renders on a TRANSACTION rather than on every keystroke, which is
 *  what `useEditorState` exists for. Not exported: the menu is the only thing that needs the reading,
 *  and the floating strip already holds its own (it needs the table's POSITION in the same
 *  subscription). */
function useTableOpFlags(editor: Editor): TableOpFlags | null {
  return useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? readTableFlags(instance) : null),
    equalityFn: tableFlagsEqual,
  });
}

/**
 * All four style axes in ONE subscription — the reading every radio cluster ticks from.
 *
 * Exported because the floating strip's style trigger renders {@link tableStyleItems} directly (there
 * the group IS the trigger, so there is no level 1 to go through) and needs the same reading. One
 * hook and one `equalityFn` rather than four selectors: four subscriptions would re-render the menu
 * four times per transaction, and the four answers must be consistent with each other or a cluster
 * ticks a row the document is not on.
 */
export function useTableStyle(editor: Editor): TableStyleReading | null {
  return useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? readTableStyle(instance) : null),
    equalityFn: tableStyleEqual,
  });
}

export interface TableMenuProps {
  editor: Editor;
  labels: Labels;
  /** The editor's own control size — the menu's density. */
  size: ControlSize;
  /** The control that opens it: the band toolbar's Table button, or a group button on the floating
   *  strip. A trigger rather than an anchor — see the file header for the upstream reason. */
  trigger: React.ReactElement;
  /** Which ops this menu offers. Defaults to the whole two-level menu; the floating strip passes ONE
   *  group's level 2 instead, because there the group is the trigger. */
  items?: (flags: TableOpFlags | null, labels: Labels, run: RunTableOp) => DropdownMenuItem<TableStyleValue>[];
  /** Opens the shared colour surface on the selected cells. Routed through the HOST rather than
   *  mounted here, exactly as `HrToolbar` reaches the same surface: one surface may be open at a
   *  time, and a popover nested inside this menu would be a second dismissable layer over the same
   *  caret. Absent ⇒ no Cell fill row, which is what a caller with the colour tools turned off gets. */
  onOpenCellColor?: () => void;
  /** Controlled open state — the strip owns it, because a menu taking focus must not close the strip
   *  underneath it. The band toolbar leaves it uncontrolled. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A table menu, wherever it is opened from.
 *
 * `modal={false}`: a focus trap plus a background scroll lock is wrong for a menu whose commands act
 * on the document behind it — the caret is still in the cell, and the page must not jump. Focus DOES
 * move into the popup (Base UI's own keyboard model), which is harmless because ProseMirror keeps its
 * selection through a blur.
 *
 * It holds its OWN availability subscription rather than taking `flags` as a prop, and that is what
 * lets the band toolbar stay memoised on its snapshot: the strip re-renders on a transaction, this
 * leaf re-renders on a transaction, and the thirteen buttons beside it do not.
 */
export function TableMenu({ editor, labels, size, trigger, items, open, onOpenChange, onOpenCellColor }: TableMenuProps) {
  const flags = useTableOpFlags(editor);
  const style = useTableStyle(editor);

  /**
   * Run an op **without re-focusing**, which is the difference from every other toolbar tool.
   *
   * A structural op is rarely the only one you want — add a row, then another, then a header — so the
   * menu stays open (`closeOnClick: false`) and the commands run against ProseMirror's stored
   * selection, which the menu holding focus does not disturb. Deleting the table is the one op that
   * ends the state the menu was showing ops for, so it closes and takes focus back.
   */
  const run = React.useCallback<RunTableOp>(
    (op) => {
      op.run(editor);
      if (op.closes && !editor.isDestroyed) editor.commands.focus();
    },
    [editor]
  );

  return (
    <DropdownMenu
      items={items ? items(flags, labels, run) : tableMenuItems(flags, labels, run, { editor, reading: style, onOpenCellColor })}
      trigger={trigger}
      size={size}
      side="bottom"
      align="start"
      modal={false}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}
