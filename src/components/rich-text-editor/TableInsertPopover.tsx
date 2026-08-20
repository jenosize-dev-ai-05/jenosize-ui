/**
 * **The table tool's INSERT surface** — a popover with rows × columns × a header-row switch.
 *
 * `table` is one `TOOL_REGISTRY` member whose `isActive` answers "the caret is in a table", and that
 * one button therefore has two surfaces: this popover outside a table, and the two-level op MENU
 * inside one (`TableMenu`, whose trigger IS the button — see its header for why an anchored menu
 * cannot hold submenus). The alternative was a dozen conditional toolbar buttons, which would fight
 * the "presets ARE the grouping" model in `TOOLBAR_PRESETS` and put eleven greyed buttons in front of
 * every user who is not currently editing a table.
 *
 * **Which surface opens is decided by the TOOLBAR, not here** (`Toolbar.tsx` reads the same
 * `snapshot.active.table` the button's own pressed state comes from), so this file no longer carries a
 * subscription of its own. The one path that reaches it from inside a table is the slash menu's
 * `/table`, and there the insert grid is the honest answer to what was typed.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { Button } from "../button/Button";
import { Checkbox } from "../checkbox/Checkbox";
import { NumberInput } from "../number-input/NumberInput";
import { Popover } from "../popover/Popover";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { PopoverAnchor } from "../popover/Popover";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** Bounds for the insert grid. A table is a document structure, not a spreadsheet: twenty columns
 *  inside a bordered field is a horizontal scroll nobody wanted, and the numbers are clamped by the
 *  control rather than warned about because these ARE the whole valid range. */
const MIN_SIZE = 1;
const MAX_SIZE = 10;
const DEFAULT_ROWS = 3;
const DEFAULT_COLUMNS = 3;

export interface TableInsertPopoverProps {
  editor: Editor;
  labels: Labels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The toolbar's table button. See `LinkPopover.anchor` — a surface with neither trigger nor anchor
   *  paints at `opacity: 0`. */
  anchor: PopoverAnchor | undefined;
}

export function TableInsertPopover({ editor, labels, open, onOpenChange, anchor }: TableInsertPopoverProps) {
  const [rows, setRows] = React.useState(DEFAULT_ROWS);
  const [columns, setColumns] = React.useState(DEFAULT_COLUMNS);
  const [withHeaderRow, setWithHeaderRow] = React.useState(true);

  // See `LinkPopover.refocus`. Set only by inserting, so Esc and an outside press leave focus where the
  // user put it.
  const refocus = React.useRef(false);

  React.useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    if (!editor.isDestroyed) editor.commands.focus();
  }, [open, editor]);

  const insert = React.useCallback(() => {
    refocus.current = true;
    editor.chain().focus().insertTable({ rows, cols: columns, withHeaderRow }).run();
    onOpenChange(false);
  }, [editor, rows, columns, withHeaderRow, onOpenChange]);

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      anchor={anchor}
      title={labels.table}
      side="bottom"
      align="start"
      // **The cap is a cap on the BOX, never on what is inside it.** The insert grid's own content was
      // never measured against this number, and it overflowed it by 158px — the popup is `w-max
      // max-w-80`, so a child that cannot shrink simply spills past the edge and the body's
      // vertical-only scroller shows nothing. Widening the surface was not the fix (`lg` is 384px,
      // still short of what two unbounded fields asked for); bounding the fields is. See below.
      size="md"
      footer={
        <Button size="sm" onClick={insert}>
          {labels.tableInsert}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        {/* **Both fields are BOUNDED, and the row may wrap.** A Field control fills its column by
            default, and under the popup's `w-max` sizing "fill" means each one contributes its own
            intrinsic width: a bare number input carries no `size` attribute, so the UA's default
            (`size=20`) sizes it off the font before the `w-7` stepper column and the step gap.
            MEASURED in Chromium, not estimated: the row wanted 446px inside a body 289px across, so
            the second field lost 158px of itself — and it was CLIPPED rather than scrolled, because a
            panel body only ever renders a vertical bar. A width in `className` is how a field is
            bounded (`field/field.tsx`), and it is layout only, so it is `cn()`-merged rather than
            restyling anything. `w-28` is generous for a value the control itself clamps to 1–10.
            `flex-wrap` is what the row does INSTEAD of clipping if a translated label ever outgrows
            it. Not `min-w-0`: in a flex ROW that floors the item at zero. */}
        <div className="flex flex-wrap items-start gap-2">
          <NumberInput
            label={labels.tableRows}
            value={rows}
            onValueChange={(next) => setRows(next ?? DEFAULT_ROWS)}
            min={MIN_SIZE}
            max={MAX_SIZE}
            size="sm"
            className="w-28"
          />
          <NumberInput
            label={labels.tableColumns}
            value={columns}
            onValueChange={(next) => setColumns(next ?? DEFAULT_COLUMNS)}
            min={MIN_SIZE}
            max={MAX_SIZE}
            size="sm"
            className="w-28"
          />
        </div>
        <Checkbox label={labels.tableHeaderRow} checked={withHeaderRow} onCheckedChange={(next) => setWithHeaderRow(next)} />
      </div>
    </Popover>
  );
}
