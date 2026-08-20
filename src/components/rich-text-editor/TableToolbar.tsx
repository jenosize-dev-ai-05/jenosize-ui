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
 * **It is FOUR group triggers plus one button, not eleven buttons.** It shipped icon-only and flat:
 * eleven marks in a wrapping row, of which the four `between-*` insert glyphs are distinguishable from
 * EACH OTHER but never at a glance, and the two deletes wore the row/column glyph in the error role
 * because Lucide ships no delete-row mark at all. Grouping is what fixes the scan — a trigger per axis
 * pair (`TABLE_MENU_GROUPS`), each opening that group's ops as a real menu with names on them, and the
 * rows/columns question answered once before the four-way one. The strip is now 5 controls wide instead
 * of 11 and cannot wrap at all.
 *
 * **The one op with no group keeps its own button** — deleting the table is final, and a submenu of one
 * would put a hover delay in front of it (`TABLE_STANDALONE_OPS`).
 *
 * **A group menu taking focus must not close the strip.** The strip is open while the editor is FOCUSED
 * (`useEditorFocus`), and a menu popup moves DOM focus into itself — so opening one would blur the
 * editor, close the strip, and unmount the trigger the menu hangs from, all in one click. That is what
 * `openGroup` is for: it is a second reason to stay open, and it is controlled per group so two menus
 * can never be open at once.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import * as React from "react";

import { cn } from "../../lib/cn";
import { CONTROL_ICON } from "../field/control-size";
import { ChevronDownIcon, PaintbrushIcon } from "../icons/core";
import { Popover } from "../popover/Popover";
import { Separator } from "../separator/Separator";
import { Tooltip } from "../tooltip/Tooltip";

import { createNodeAnchor } from "./anchors";
import { useEditorFocus } from "./BubbleToolbar";
import { useEditorState } from "./engine";
import { preventFocusSteal } from "./range";
import { readTableFlags, selectedTable, tableFlagsEqual, TABLE_MENU_GROUPS, TABLE_STANDALONE_OPS, type TableOpFlags } from "./table";
import { TableMenu, tableOpItems, tableStyleItems, useTableStyle, type RunTableOp } from "./TableMenu";
import { BUBBLE_GAP, BUTTON, BUTTON_SIZE } from "./Toolbar";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { PopoverSurface } from "./tools";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** A destructive op's glyph. `fg-*` and not `text-*`: an icon is NON-TEXT foreground, and the two
 *  families carry the same value in light and diverge in dark (AGENTS §7), so filing it as type would
 *  be invisible in the light baseline and wrong in the dark one. The hover pair is repeated because
 *  `BUTTON` sets its own, and the later class in the string does not automatically win — tailwind-merge
 *  resolves by utility group, and these are the same group. */
const DESTRUCTIVE = "text-fg-error-secondary hover:text-fg-error-secondary data-[disabled]:hover:text-fg-error-secondary";

/** Five controls now that the ops are grouped, so wrapping is kept rather than needed: the popup is
 *  still capped at the real collision boundary (`size="panel"` → `--available-width`), and a strip that
 *  overflowed it would put a delete behind an invisible edge. It cost nothing to keep and it is the
 *  only thing standing between a translated group tooltip and a clipped control. */
const STRIP = "flex max-w-full flex-wrap items-center";

/** A group trigger is the only control here that is NOT square: it carries the group's glyph plus the
 *  caret that says it opens something. Same HEIGHT as every op button (the ladder's `size-*` is a
 *  square, so only the width moves), because a strip whose controls differ in height reads as two
 *  strips. The caret is 12px at every step — it is punctuation, not a glyph, and scaling it with the
 *  mark makes it read as a second icon. */
const GROUP_TRIGGER: Record<ControlSize, string> = {
  sm: "h-7 gap-px px-1",
  md: "h-8 gap-0.5 px-1.5",
  lg: "h-9 gap-0.5 px-1.5",
};

/** The group glyph's own cap. `[&>svg]` would hit the caret too, so the two are sized where they are
 *  written rather than by a rule on the button. Same steps as `CONTROL_ICON`. */
const GROUP_ICON: Record<ControlSize, string> = { sm: "size-4 [stroke-width:2.25px]", md: "size-5", lg: "size-5" };

export interface TableToolbarProps {
  editor: Editor;
  size: ControlSize;
  labels: Labels;
  /** Opens the shared colour surface on the selected cells. Routed through the host, exactly as
   *  `HrToolbar` routes the divider's colour: one surface may be open at a time, and the popup that
   *  opens is anchored at the CARET, so it survives this strip closing underneath it. */
  onOpenPopover: (id: PopoverSurface) => void;
}

export function TableToolbar({ editor, size, labels, onOpenPopover }: TableToolbarProps) {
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

  /** The four style axes, in their own subscription — the same reading the band menu's style group
   *  ticks from, so a cluster cannot show one answer here and another there. */
  const style = useTableStyle(editor);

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
   * Which group's menu is open — **and it is a second reason for the strip to STAY open.**
   *
   * A menu popup moves DOM focus into itself, so `focused` goes false the moment a group is opened:
   * without this the strip would close, unmount the trigger the menu hangs from, and the menu would
   * close with it — one click, nothing on screen. It is one piece of state rather than one flag per
   * group because only one may be open at a time (AGENTS §4: mutually exclusive ⇒ one value, and
   * `null` is the named "neither").
   */
  const [openGroup, setOpenGroup] = React.useState<string | null>(null);
  // Leaving this table closes whatever was open — the menu describes THAT table's ops.
  React.useEffect(() => {
    setOpenGroup(null);
  }, [pos]);

  /**
   * Run an op **without re-focusing**, which is the difference from every band-toolbar tool.
   *
   * A structural op is rarely the only one you want — add a row, then another, then a header — so the
   * menu stays open (`closeOnClick: false`, in `tableOpItems`) and the commands run against
   * ProseMirror's stored selection, which taking focus does not disturb. `TableSurface` records the
   * same decision; deleting the table is the one op that ends the state the surface was showing ops
   * for, so it closes the menu and takes focus back.
   */
  const run = React.useCallback<RunTableOp>(
    (op) => {
      op.run(editor);
      if (op.closes && !editor.isDestroyed) {
        setOpenGroup(null);
        editor.commands.focus();
      }
    },
    [editor]
  );

  return (
    <Popover
      open={pos !== null && (focused || openGroup !== null) && !dismissed}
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
      // The ladder's OFF state with a real name: the cap that matters for a strip is the viewport's,
      // which `panel` is (`--available-width`) — a house `max-w-*` would clip a control instead.
      size="panel"
      // See `BubbleToolbar` — the strip brings its own gaps, so the panel hands the spacing over.
      padding="none"
      className="p-1"
      aria-label={labels.tableToolbar}
    >
      <BaseToolbar.Root aria-label={labels.tableToolbar} className={cn(STRIP, BUBBLE_GAP[size])}>
        {TABLE_MENU_GROUPS.map((spec) => {
          const name = labels[spec.label];
          return (
            <TableMenu
              key={spec.group}
              editor={editor}
              labels={labels}
              size={size}
              // ONE group's level 2 — here the group IS the trigger, so the level-1 row would be a
              // second name for the button beside it. Same builder as the band menu's submenu.
              items={(flags_, labels_, run_) => tableOpItems(spec.ops, flags_, labels_, run_)}
              open={openGroup === spec.group}
              onOpenChange={(next) => setOpenGroup(next ? spec.group : null)}
              // `<DropdownMenu trigger={<Tooltip><button/></Tooltip>}>` is the documented composition —
              // `Tooltip` forwards every prop it does not name onto the trigger, which is what lets the
              // menu's own `aria-haspopup`/`aria-expanded`, ref and handlers reach the button.
              trigger={
                <Tooltip content={name}>
                  <BaseToolbar.Button
                    // The glyph is the component's OWN fixed mark, not a caller slot, so it keeps
                    // `aria-hidden` and the button carries the name (AGENTS §4 · Slots).
                    aria-label={name}
                    // Dead only when every op behind it is dead — see `tableMenuItems`, which derives
                    // the same answer for the band menu's group row. `?? true` because before the first
                    // transaction there is no reading, and greying a table the user just clicked into
                    // reads as broken.
                    disabled={spec.ops.every((op) => !(flags?.[op.key] ?? true))}
                    className={cn(BUTTON, GROUP_TRIGGER[size], spec.destructive && DESTRUCTIVE)}
                    {...preventFocusSteal}
                  >
                    <spec.icon aria-hidden className={GROUP_ICON[size]} />
                    {/* The affordance that says this button opens something. Decorative — the name is
                        the group's, and the menu's own semantics say the rest. */}
                    <ChevronDownIcon aria-hidden className="size-3 shrink-0" />
                  </BaseToolbar.Button>
                </Tooltip>
              }
            />
          );
        })}
        {/* The style group — the one trigger whose level 2 is not built from `TABLE_OPS`, because its
            members are axes rather than verbs (see `tableStyleItems`). It sits last among the
            triggers for the reason it sits last in the band menu: a table is shaped before it is
            dressed. */}
        <TableMenu
          editor={editor}
          labels={labels}
          size={size}
          items={() => tableStyleItems(editor, style, labels, () => onOpenPopover("cellColor"))}
          open={openGroup === "style"}
          onOpenChange={(next) => setOpenGroup(next ? "style" : null)}
          trigger={
            <Tooltip content={labels.tableGroupStyle}>
              <BaseToolbar.Button aria-label={labels.tableGroupStyle} className={cn(BUTTON, GROUP_TRIGGER[size])} {...preventFocusSteal}>
                <PaintbrushIcon aria-hidden className={GROUP_ICON[size]} />
                <ChevronDownIcon aria-hidden className="size-3 shrink-0" />
              </BaseToolbar.Button>
            </Tooltip>
          }
        />
        {TABLE_STANDALONE_OPS.map((op) => {
          const name = labels[op.label];
          return (
            <React.Fragment key={op.key}>
              {/* The rule vocabulary, not a hand-spelled `w-px bg-border-secondary` (AGENTS §4 /
                  `rule:check`) — and the same spelling the band strip uses between its groups. One
                  seam, because the four group triggers are one band and the finality is the other. */}
              <Separator orientation="vertical" length="full" className="mx-1 self-stretch" />
              <Tooltip content={name}>
                <BaseToolbar.Button
                  aria-label={name}
                  disabled={!(flags?.[op.key] ?? true)}
                  className={cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size], op.destructive === true && DESTRUCTIVE)}
                  onClick={() => run(op)}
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
