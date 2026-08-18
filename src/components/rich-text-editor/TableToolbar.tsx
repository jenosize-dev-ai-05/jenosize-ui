/**
 * **The strip under a table the caret is inside** — the third floating surface, and the one the other
 * two make inevitable.
 *
 * **Why it exists.** A picture gets its grips and its strip the moment it is selected
 * (`ImageToolbar`); a link gets one the moment the caret lands in it (`LinkToolbar`). A table got
 * neither: every one of its twelve ops lived behind the band toolbar's Table button, and `table` is a
 * member of the `full` preset only — so `toolbar="none"`, the embedded/CMS case this component exists
 * for, could INSERT a table (`/table`) and then never add a row to it. Measured before this file
 * existed: with the band hidden there was no affordance on or near a table at all.
 *
 * Three things it takes from its two siblings verbatim, each with its measurement recorded there:
 *
 * 1. **Its contents are fixed and it is not gated on `bubbleToolbar`.** They are the ops that apply to
 *    a table, which is not a preference a caller expresses — see `ImageToolbar`.
 * 2. **`dismissible={false}` plus a capture-phase Escape.** The caret lands on `mousedown`, so the
 *    strip is already open when the matching `mouseup` arrives and Base UI reads that as an outside
 *    press: clicking into a cell would open and close it in one gesture.
 * 3. **The anchor is the NODE's box** (`createNodeAnchor`), not the selection's. A caret inside a cell
 *    is a zero-width point in the middle of the grid, so a range anchor would park the strip there.
 *
 * **What is its own: it hangs BELOW the table, and that is a collision rule rather than a taste.** The
 * bubble strip floats ABOVE a text selection, and a text selection inside a cell is an ordinary thing
 * to have — two surfaces both anchored above the same region would sit on top of each other. Below the
 * table they cannot meet, and it also leaves the row being edited uncovered. `LinkToolbar` made the
 * same call for the same kind of reason.
 *
 * **It is icon-only, and the ops that had no unambiguous glyph got a COLOUR instead.** Lucide ships no
 * delete-row / delete-column mark, so those two wear the row and column glyphs in the error role: the
 * glyph says which axis, the colour says what happens to it, and the tooltip says both. The
 * alternative — a strip mixing icons and text buttons — is what the popover already looked like, and
 * that is the surface this audit started from.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import * as React from "react";

import { cn } from "../../lib/cn";
import { CONTROL_ICON } from "../field/control-size";
import { Popover } from "../popover/Popover";
import { Separator } from "../separator/Separator";
import { Tooltip } from "../tooltip/Tooltip";

import { createNodeAnchor } from "./anchors";
import { useEditorFocus } from "./BubbleToolbar";
import { useEditorState } from "./engine";
import { preventFocusSteal } from "./range";
import { readTableFlags, selectedTable, tableFlagsEqual, TABLE_OPS, type TableOp, type TableOpFlags } from "./table";
import { BUBBLE_GAP, BUTTON, BUTTON_SIZE } from "./Toolbar";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** A destructive op's glyph. `fg-*` and not `text-*`: an icon is NON-TEXT foreground, and the two
 *  families carry the same value in light and diverge in dark (AGENTS §7), so filing it as type would
 *  be invisible in the light baseline and wrong in the dark one. The hover pair is repeated because
 *  `BUTTON` sets its own, and the later class in the string does not automatically win — tailwind-merge
 *  resolves by utility group, and these are the same group. */
const DESTRUCTIVE = "text-fg-error-secondary hover:text-fg-error-secondary data-[disabled]:hover:text-fg-error-secondary";

/** Eleven controls rather than the bubble's four, so this is the one floating strip that may WRAP: the
 *  popup is capped at the real collision boundary (`size="panel"` → `--available-width`), and a strip
 *  that overflows it would put a delete behind an invisible edge. The bubble stays `flex-nowrap`
 *  because four buttons cannot reach that bound. */
const STRIP = "flex max-w-full flex-wrap items-center";

export interface TableToolbarProps {
  editor: Editor;
  size: ControlSize;
  labels: Labels;
}

export function TableToolbar({ editor, size, labels }: TableToolbarProps) {
  /**
   * The table's POSITION and every op's availability, in ONE subscription.
   *
   * Wrapped in an object rather than returned as `number | null`, for the reason `LinkToolbar` records
   * about its own reading: `useEditorState` answers `null` until its store has seen a TRANSACTION, not
   * merely until the editor exists — so a bare nullable answer has two meanings and they need opposite
   * handling. Mounting a document that already contains a table and clicking into it produced no strip
   * with the bare shape, because the caret had not moved since mount.
   */
  const reading = useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? { pos: selectedTable(instance), flags: readTableFlags(instance) } : null),
    equalityFn: (a, b) => (a === null || b === null ? a === b : a.pos === b.pos && tableFlagsEqual(a.flags, b.flags)),
  });
  const pos = reading ? reading.pos : selectedTable(editor);
  const flags: TableOpFlags | null = reading?.flags ?? null;

  // ProseMirror keeps its selection through a blur, so "the caret is in a table" is not "the user is
  // working in here" — `ImageToolbar`'s reasoning verbatim, and `BubbleToolbar`'s before it.
  const focused = useEditorFocus(editor);

  /** `posRef` rather than `pos` in the closure so the anchor OBJECT stays stable: Base UI memoises its
   *  positioning effect on that identity, and a new one per render restarts it every keystroke. */
  const posRef = React.useRef<number | null>(pos);
  posRef.current = pos;
  const anchor = React.useMemo(() => createNodeAnchor(editor, () => posRef.current), [editor]);

  /** Escape. Reset by the TABLE changing — which includes leaving one entirely (`pos` goes `null`), so
   *  a dismissed strip comes back when the caret returns rather than staying hidden for the session. */
  const [dismissed, setDismissed] = React.useState(false);
  React.useEffect(() => {
    setDismissed(false);
  }, [pos]);

  // Escape is handled here because `dismissible={false}` below vetoes the primitive's own — see the
  // file header, and `ImageToolbar` for the measurement.
  React.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor]);

  /**
   * Run an op **without re-focusing**, which is the difference from every band-toolbar tool.
   *
   * A structural op is rarely the only one you want — add a row, then another, then a header — so the
   * strip stays put and the commands run against ProseMirror's stored selection, which the prevented
   * `mousedown` has already kept intact. `TablePopover` records the same decision; deleting the table
   * is the one op that ends the state the surface was showing ops for, and it takes focus back.
   */
  const runOp = React.useCallback(
    (op: TableOp) => {
      op.run(editor);
      if (op.closes && !editor.isDestroyed) editor.commands.focus();
    },
    [editor]
  );

  return (
    <Popover
      open={pos !== null && focused && !dismissed}
      onOpenChange={(next) => {
        if (!next) setDismissed(true);
      }}
      dismissible={false}
      anchor={anchor}
      // Taking focus would collapse the caret out of the cell every op here acts on.
      autoFocus={false}
      // Below, and never above — see the file header on why that is a collision rule.
      side="bottom"
      align="start"
      // The ladder's OFF state with a real name: eleven buttons exceed `lg`'s `max-w-96`, and the cap
      // that matters here is the viewport's, which `panel` is (`--available-width`).
      size="panel"
      // See `BubbleToolbar` — the strip brings its own gaps, so the panel hands the spacing over.
      padding="none"
      className="p-1"
      aria-label={labels.tableToolbar}
    >
      <BaseToolbar.Root aria-label={labels.tableToolbar} className={cn(STRIP, BUBBLE_GAP[size])}>
        {TABLE_OPS.map((op, index) => {
          const previous = TABLE_OPS[index - 1];
          const name = labels[op.label];
          return (
            <React.Fragment key={op.key}>
              {previous && previous.group !== op.group ? (
                // The rule vocabulary, not a hand-spelled `w-px bg-border-secondary` (AGENTS §4 /
                // `rule:check`) — and the same spelling the band strip uses between its groups.
                <Separator orientation="vertical" length="full" className="mx-1 self-stretch" />
              ) : null}
              <Tooltip content={name}>
                <BaseToolbar.Button
                  // The glyph is the component's OWN fixed mark, not a caller slot, so it keeps
                  // `aria-hidden` and the button carries the name (AGENTS §4 · Slots).
                  aria-label={name}
                  // `?? true` rather than `?? false`: before the first transaction there is no reading,
                  // and greying every op on a table the user just clicked into would read as broken.
                  disabled={!(flags?.[op.key] ?? true)}
                  className={cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size], op.destructive && DESTRUCTIVE)}
                  onClick={() => runOp(op)}
                  {...preventFocusSteal}
                >
                  <op.icon aria-hidden />
                </BaseToolbar.Button>
              </Tooltip>
            </React.Fragment>
          );
        })}
      </BaseToolbar.Root>
    </Popover>
  );
}
