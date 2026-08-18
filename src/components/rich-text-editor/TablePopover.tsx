/**
 * The table tool's surface — **one tool, two states**.
 *
 * Outside a table it is an insert grid (rows × columns × header row); inside one it is the op list.
 * That is the whole reason `table` is a single `TOOL_REGISTRY` member whose `isActive` answers "the
 * caret is in a table": the alternative is a dozen conditional toolbar buttons, which would fight the
 * "presets ARE the grouping" model in `TOOLBAR_PRESETS` and put eleven greyed buttons in front of
 * every user who is not currently editing a table.
 *
 * **The ops do NOT re-focus the editor, and that is the difference from `LinkPopover`.** A structural
 * op is rarely the only one you want — you add a row, then another, then a header — so the surface
 * stays open and the commands run against ProseMirror's stored selection, which a DOM blur does not
 * disturb. Asking for focus mid-op would move focus out of the popup and dismiss it after the first
 * click. Focus is claimed back once, when the surface actually closes.
 *
 * **The op list is ONE COLUMN, and it used to be a 2×N grid of text buttons.** Measured in Chromium at
 * the default zoom: `size="sm"` caps the popup at `max-w-64` (256px), each grid cell resolved to 109px
 * and `px-3` left 85px of text box — against label widths of 105 · 110 · 120 · 101 px. Every one
 * truncated, so *Add row above* and *Add row below* both rendered the string **"Add row …"**, and the
 * two column buttons both rendered "Add colu…": four controls, two visible names, and no way to tell
 * from the screen which one you were about to press. A column plus a glyph per row is the fix that
 * cannot come back — a row grows to its content, and the icon carries the meaning if the text is ever
 * translated longer.
 *
 * **The ops themselves live in `table.ts`** — the floating strip (`TableToolbar`) renders the same
 * table, and two copies of a list like this is how the two surfaces come to disagree about which op is
 * available (AGENTS §4).
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { Button } from "../button/Button";
import { Checkbox } from "../checkbox/Checkbox";
import { NumberInput } from "../number-input/NumberInput";
import { Popover } from "../popover/Popover";
import { Separator } from "../separator/Separator";

import { useEditorState } from "./engine";
import { readTableFlags, tableFlagsEqual, TABLE_OPS, type TableOp, type TableOpFlags } from "./table";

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

export interface TablePopoverProps {
  editor: Editor;
  labels: Labels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The toolbar's table button. See `LinkPopover.anchor` — a surface with neither trigger nor anchor
   *  paints at `opacity: 0`. */
  anchor: PopoverAnchor | undefined;
}

export function TablePopover({ editor, labels, open, onOpenChange, anchor }: TablePopoverProps) {
  const [rows, setRows] = React.useState(DEFAULT_ROWS);
  const [columns, setColumns] = React.useState(DEFAULT_COLUMNS);
  const [withHeaderRow, setWithHeaderRow] = React.useState(true);

  /**
   * Which ops are available, plus whether the caret is in a table at all — the same selector
   * subscription the toolbar uses, for the same reason: the surface has to re-render when a
   * transaction changes the answer (add a row and `deleteRow` becomes possible), and re-rendering on
   * every keystroke instead would be the cost `useEditorState` exists to avoid.
   */
  const flags: TableOpFlags | null = useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? readTableFlags(instance) : null),
    equalityFn: tableFlagsEqual,
  });

  const inTable = flags?.inTable ?? editor.isActive("table");

  // See `LinkPopover.refocus`. Set only by the actions that finish an interaction, so Esc and an
  // outside press leave focus where the user put it.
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

  const runOp = React.useCallback(
    (op: TableOp) => {
      // No `.focus()` — see the file header. The command applies to the stored selection and the
      // surface stays open for the next one.
      op.run(editor);
      if (op.closes) {
        refocus.current = true;
        onOpenChange(false);
      }
    },
    [editor, onOpenChange]
  );

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      anchor={anchor}
      title={inTable ? labels.tableEdit : labels.table}
      side="bottom"
      align="start"
      // `md` (`max-w-80`) in BOTH states rather than `sm`, and the op list is why: at `sm` every op
      // label was cut — see the file header. The insert grid keeps the same width so the surface does
      // not resize under the caret when a table is inserted from inside one.
      //
      // **The cap is a cap on the BOX, never on what is inside it.** The insert grid's own content
      // was never measured against this number, and it overflowed it by 158px — the popup is
      // `w-max max-w-80`, so a child that cannot shrink simply spills past the edge and the body's
      // vertical-only scroller shows nothing. Widening the surface was not the fix (`lg` is 384px,
      // still short of what two unbounded fields asked for, and it would resize the op list under
      // the caret); bounding the fields is. See the insert grid below.
      size="md"
      footer={
        inTable ? undefined : (
          <Button size="sm" onClick={insert}>
            {labels.tableInsert}
          </Button>
        )
      }
    >
      {inTable ? (
        <div className="flex flex-col gap-0.5">
          {TABLE_OPS.map((op, index) => {
            const previous = TABLE_OPS[index - 1];
            return (
              <React.Fragment key={op.key}>
                {/* The group breaks the ops already declare (`table.ts`), drawn from the rule
                    vocabulary rather than a hand-spelled hairline (AGENTS §4 / `rule:check`). Same
                    breaks as the floating strip, because they are a fact about the op and not about
                    the surface. */}
                {previous && previous.group !== op.group ? <Separator className="my-1" /> : null}
                <Button
                  variant="tertiary"
                  // The same fact the strip paints, read from the same table rather than re-decided
                  // here — a destructive op that reads as destructive on one surface and neutral on
                  // the other is exactly the drift `table.ts` exists to prevent (AGENTS §4).
                  color={op.destructive ? "error" : undefined}
                  size="sm"
                  // The glyph is the row's own fixed mark rather than a caller slot — it still goes
                  // through Button's `leading`, which is the ONE wrapper a leading node is placed by.
                  leading={<op.icon aria-hidden />}
                  // Layout only: a full-width row with its text at the left edge, so eleven ops read as
                  // a list rather than as a grid of buttons.
                  className="justify-start"
                  disabled={!(flags?.[op.key] ?? true)}
                  onClick={() => runOp(op)}
                >
                  {labels[op.label]}
                </Button>
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* **Both fields are BOUNDED, and the row may wrap.** A Field control fills its column by
              default, and under the popup's `w-max` sizing "fill" means each one contributes its own
              intrinsic width: a bare number input carries no `size` attribute, so the UA's default
              (`size=20`) sizes it off the font before the `w-7` stepper column and the step gap.
              MEASURED in Chromium, not estimated: the row wanted 446px inside a body 289px across, so
              the second field lost 158px of itself — and it was CLIPPED
              rather than scrolled, because a panel body only ever renders a vertical bar. A width in
              `className` is how a field is bounded (`field/field.tsx`), and it is layout only, so it
              is `cn()`-merged rather than restyling anything. `w-28` is generous for a value the
              control itself clamps to 1–10. `flex-wrap` is what the row does INSTEAD of clipping if a
              translated label ever outgrows it — the same answer the floating strip already gives for
              its eleven buttons. Not `min-w-0`: in a flex ROW that floors the item at zero. */}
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
      )}
    </Popover>
  );
}
