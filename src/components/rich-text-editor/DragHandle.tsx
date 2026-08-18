/**
 * **The drag handle — a grip in the gutter that moves whole blocks.**
 *
 * `@tiptap/extension-drag-handle-react` exists (MIT since June 2025) and is deliberately not a
 * dependency, for the reason `engine.ts` records about `BubbleMenu`: it ships its own Floating-UI
 * positioning, and a second overlay system in this library is a cost that outlives whatever it saved.
 *
 * **The grip picks up a `NodeSelection`, and this file also owns the DROP.** It did not at first — the
 * drop was left to ProseMirror's own handler and the indicator to StarterKit's `dropcursor` — and that
 * is the arrangement the reorder audit took apart. Both halves are recorded below, because both look
 * like extra work until you have watched them fail.
 *
 * **1. A stock drop resolves DEPTH from the pointer's X, and the pointer is in the GUTTER.** Measured
 * in Chromium over a document whose second block is a list with a nested list inside it: holding the
 * pointer at one fixed `y` and moving it only horizontally produced *three different* drop targets —
 * the gap above the whole list at the far left, a slot in the nested list 60px in, and a different
 * nested slot 200px in. Three answers on one line, none of them the one the user is pointing at, and
 * the leftmost — which is where a gutter drag actually lives — was pinned to "before the list" for the
 * list's entire height. The same X-resolved depth is what let a paragraph dropped over a list become a
 * LIST ITEM: this file's `blockAt` refuses to pick a list item UP for exactly that reason
 * ("half of that is worse than none — a handle that sometimes flattens a list"), and the drop was
 * quietly doing the inverse. So a handle drag now resolves **from Y alone, always to a top-level gap**:
 * one answer per pointer position, and the thing you dragged out of the top level goes back into it.
 *
 * That is also why the indicator is ours (`DROP_LINE`) rather than `dropcursor`'s: our `dragover` runs
 * in the CAPTURE phase on the shell and stops there, so the plugin never sees the event and cannot
 * paint a second, differently-placed line. `dropcursor` still handles every drag that is NOT ours — a
 * pasted image, a text selection dragged inside the document — which is why it stays configured.
 *
 * **2. The pickup itself is four lines, and each fails visibly if it is missing:**
 *
 * 1. `NodeSelection` on the block, not a text range. A text selection drags the paragraph's *words* and
 *    leaves an empty paragraph where they were.
 * 2. `dataTransfer.setData`. Chrome refuses to start a drag at all if the payload is empty, and the
 *    symptom is a grip that simply does nothing. **Both flavours are written**: `text/plain` alone
 *    meant a block dropped into any other application arrived as unformatted text, with the bold, the
 *    links and the list structure gone. The HTML comes off the block's own rendered element, which is
 *    exactly what the editor would have serialized and needs no `prosemirror-model` import.
 * 3. `setDragImage`, given a real GHOST. Handing it the raw block element (the first version) produces
 *    a transparent snapshot of unstyled text pinned to the cursor — 36px away from the block it came
 *    out of, because the cursor is in the gutter. The ghost is a card: the block's own markup, on the
 *    surface roles, at the block's own width.
 * 4. Clearing the session on `dragend`, or an abandoned drag leaves the editor believing a move is
 *    still in flight and the NEXT paste behaves as one.
 *
 * **3. The grip does not blink in the gaps between blocks.** `posAtCoords` answers a depth-0 position
 * for a point in the 8px margin between two blocks, so `blockAt` returns `null` there and the first
 * version cleared the target — on a 24px block at a 32px pitch that is one pointer position in four,
 * and moving down the gutter made the grip flicker. `blockNear` falls back to the nearest block, and
 * only ever BETWEEN the first block's top and the last one's bottom, so no magic threshold is involved
 * and dead space below the document still shows nothing.
 *
 * **jsdom cannot test the gesture.** There is no layout, so `posAtCoords` has no coordinates to answer
 * from and `DataTransfer` carries nothing (a lesson this repo has already recorded once). What IS pure
 * is the geometry — which block a position belongs to, which gap a `y` falls in, and what the move
 * transaction does — and `table.test.ts`'s sibling `drag.test.ts` covers those against a real headless
 * editor; the gesture itself is a browser-matrix row.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { cn } from "../../lib/cn";
import { GripVerticalIcon } from "../icons/core";

import { NodeSelection } from "./engine";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/**
 * The gutter the grip lives in, added to the document's own padding when the feature is on.
 *
 * A real indent rather than a grip that floats over the text: 20px of glyph in a 14px padding would
 * either clip at the box's edge or sit on top of the first character of every line. Notion's answer,
 * and the only one that does not make the text move when the grip appears.
 */
export const DRAG_GUTTER = "pl-9";

/** The grip. `text-fg-quaternary` because a grip is NON-TEXT foreground — the `text-*` and `fg-*`
 *  families carry the same value in light and diverge in dark (AGENTS §7), so filing it as type would
 *  be invisible in the light baseline and wrong in the dark one. */
const GRIP =
  "absolute left-2 z-2 flex size-5 cursor-grab items-center justify-center rounded-sm text-fg-quaternary " +
  "transition-opacity duration-100 ease-linear hover:bg-ghost-hover active:cursor-grabbing " +
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

/** Where the grip sits relative to the block's own top — a line's worth of optical centring on the
 *  first row, so it lines up with a paragraph AND with an `<h1>` rather than splitting the difference. */
const GRIP_OFFSET = 2;

/**
 * Where the block will land.
 *
 * The same weight and the same brand fill `dropcursor` is configured with in `extensions.ts`, because
 * it means the same thing and a user must not learn two indicators. It spans the shell rather than the
 * text column so it reads as a full-width insertion — which, for a handle drag, is exactly what it is.
 */
const DROP_LINE = "pointer-events-none absolute inset-x-2 z-2 h-0.5 -translate-y-px rounded-full bg-brand-solid";

/**
 * The card the cursor carries.
 *
 * Built imperatively and parked off-screen because `setDragImage` snapshots a REAL, laid-out element —
 * `display: none` and `visibility: hidden` both produce no image at all, and the element has to
 * survive until the browser has taken the snapshot, which is why it is removed a frame later rather
 * than in the same tick. It wears `jz-prose` for the same reason `RichTextContent` does: the clone is
 * outside the editor, so the document's typography has to travel with it.
 */
const GHOST =
  "pointer-events-none max-h-24 overflow-hidden rounded-lg bg-primary px-3 py-2 text-sm text-primary shadow-lg ring-1 ring-secondary_alt ring-inset jz-prose";

/** Where the cursor sits inside the ghost — just inside its corner, so the card reads as being carried
 *  rather than as hanging off the pointer. `0,0` puts the corner exactly under the crosshair, which
 *  looks like a rendering slip. */
const GHOST_GRAB = 12;

/** The block under a point, as a document position — or `null` when the point is over no block.
 *
 *  Depth 1 on purpose: the grip moves TOP-LEVEL blocks. A list item's own grip would need the drop
 *  logic to understand list structure (dropping an item beside a list, between two lists, into a
 *  deeper level), and half of that is worse than none — a handle that sometimes flattens a list. */
export function blockAt(editor: Editor, left: number, top: number): number | null {
  const { view } = editor;
  const coords = view.posAtCoords({ left, top });
  if (!coords) return null;
  // **`pos`, never `inside`.** They are not two spellings of the same answer: `inside` is the position
  // BEFORE the node the point falls in, so resolving it lands at that node's PARENT depth — for a
  // top-level paragraph that is depth 0, and `before(1)` on a depth-0 position is not a thing. `pos` is
  // a position *within* the text, which resolves at depth ≥ 1 and whose `before(1)` is exactly the
  // top-level block. Getting this backwards is a grip that never appears, with no error anywhere.
  const $pos = view.state.doc.resolve(coords.pos);
  if ($pos.depth < 1) return null;
  return $pos.before(1);
}

/** One top-level block, as the two things the geometry needs: where it is in the DOCUMENT and where it
 *  is on SCREEN. */
export interface BlockBox {
  /** The position BEFORE the node — what a `NodeSelection` and an insertion both take. */
  pos: number;
  /** The position AFTER it. */
  end: number;
  top: number;
  bottom: number;
}

/**
 * Every top-level block, in document order, with its rendered box.
 *
 * Walked through `doc.child(i)` + `view.nodeDOM(pos)` rather than over `view.dom.children`, and the
 * difference is not cosmetic: a widget decoration renders a real DOM child (the gapcursor is one), so
 * the DOM index and the document index are not the same list and pairing them by position would
 * silently shift every block by one whenever a caret sat beside an image.
 */
export function topLevelBlocks(editor: Editor): BlockBox[] {
  if (editor.isDestroyed) return [];
  const { view } = editor;
  const { doc } = view.state;
  const boxes: BlockBox[] = [];
  let pos = 0;
  for (let index = 0; index < doc.childCount; index++) {
    const child = doc.child(index);
    const dom = view.nodeDOM(pos);
    if (dom instanceof HTMLElement) {
      const rect = dom.getBoundingClientRect();
      boxes.push({ pos, end: pos + child.nodeSize, top: rect.top, bottom: rect.bottom });
    }
    pos += child.nodeSize;
  }
  return boxes;
}

/**
 * The block the grip should point at — {@link blockAt}, plus the answer it cannot give.
 *
 * See the file header: a point in the margin BETWEEN two blocks resolves at depth 0, so the direct
 * read is `null` there and the grip used to vanish. The fallback is bounded by the document's own
 * extent rather than by a pixel threshold, which is what keeps "the pointer is in a gap" and "the
 * pointer is in the empty space below the last paragraph" different questions.
 */
export function blockNear(editor: Editor, left: number, top: number): number | null {
  const direct = blockAt(editor, left, top);
  if (direct !== null) return direct;
  const boxes = topLevelBlocks(editor);
  const first = boxes[0];
  const last = boxes.at(-1);
  if (!first || !last || top < first.top || top > last.bottom) return null;
  let best: BlockBox | null = null;
  let bestDistance = Infinity;
  for (const box of boxes) {
    const distance = top < box.top ? box.top - top : top > box.bottom ? top - box.bottom : 0;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = box;
    }
  }
  return best?.pos ?? null;
}

/**
 * Where a handle drag would insert, for a given vertical position — **the whole of the drop rule.**
 *
 * `y` is where the indicator paints, in viewport coordinates. Above a block's own midline the drop
 * goes before it; past the last midline it goes after the last block. One answer per `y`, no X and no
 * depth, which is the point (see the file header).
 */
export function dropGapAt(editor: Editor, top: number): { pos: number; y: number } | null {
  const boxes = topLevelBlocks(editor);
  if (boxes.length === 0) return null;
  for (const box of boxes) {
    if (top < (box.top + box.bottom) / 2) return { pos: box.pos, y: box.top };
  }
  const last = boxes.at(-1);
  return last ? { pos: last.end, y: last.bottom } : null;
}

/**
 * Move the block at `from` to `to`, as ONE transaction.
 *
 * One transaction rather than a delete and an insert, so it is one undo step and the document is never
 * momentarily missing the block. `to` is mapped THROUGH the deletion — the raw number is a position in
 * the old document, and using it unmapped moves the block by its own size whenever it travels forward.
 *
 * A drop inside the dragged block's own range is a no-op rather than an error: it is what happens when
 * you pick a block up and put it back, which is the most ordinary thing a user does with a grip.
 */
export function moveBlock(editor: Editor, from: number, to: number): boolean {
  const { view } = editor;
  const { state } = view;
  // **Bounds first, because `nodeAt` THROWS rather than answering `null`** for a position the document
  // does not contain (`RangeError: Position N outside of fragment`). The gesture spans real time — a
  // collaborator's edit, a `value` replacement, an undo — so `from` is a number read before the
  // document the drop lands in, and an uncaught throw here is inside a DOM event handler.
  if (from < 0 || from >= state.doc.content.size) return false;
  const node = state.doc.nodeAt(from);
  if (!node) return false;
  const end = from + node.nodeSize;
  if (to >= from && to <= end) return false;
  const tr = state.tr;
  tr.delete(from, end);
  // No `assoc` argument: it only decides which side of a DELETED range a position falls to, and the
  // guard above has already excluded every `to` inside this one. (It also reads as `Array#map`'s
  // `thisArg` to `unicorn/no-array-method-this-argument`, which this is not.)
  const target = tr.mapping.map(to);
  tr.insert(target, node);
  try {
    tr.setSelection(NodeSelection.create(tr.doc, target));
  } catch {
    // Not every node is selectable at every position, and a selection is a nicety here — the move is
    // the thing. A throw would take the editor down inside a DOM event handler.
  }
  view.dispatch(tr.scrollIntoView());
  return true;
}

export interface DragHandleProps {
  editor: Editor;
  /** The editor's shell — the POSITIONED ancestor the grip is placed against, and the element its
   *  pointer listener attaches to. Both, and they have to be the same element: `top` is measured
   *  against whatever the absolute box resolves to, so measuring against one element and painting
   *  against another puts the grip a toolbar's height out of place.
   *
   *  It is also the only element the drag listeners can go on: they must run in the CAPTURE phase
   *  BEFORE ProseMirror's own, and a listener on the editable element itself loses that race whatever
   *  phase it claims (see `SuggestionMenu` for the same constraint and the same answer). */
  containerRef: React.RefObject<HTMLElement | null>;
  labels: Labels;
}

export function DragHandle({ editor, containerRef, labels }: DragHandleProps) {
  /** The block the grip currently points at, and where to paint it. `null` means "nothing hovered", so
   *  one state answers both questions and they cannot disagree. */
  const [target, setTarget] = React.useState<{ pos: number; top: number } | null>(null);
  /** Where the dragged block would land, shell-relative. Separate from {@link target} because the two
   *  are live at different moments: no `mousemove` fires during an HTML5 drag, so the hover target is
   *  frozen at whatever it was when the gesture started. */
  const [drop, setDrop] = React.useState<{ pos: number; top: number } | null>(null);
  /** The block currently being dragged BY THE GRIP, or `null`. It is what makes the drop rules below
   *  ours only for our own gesture — a text drag or a file drop is still ProseMirror's. */
  const dragging = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (editor.isDestroyed) return;
    const shell = containerRef.current;
    // `EditorContent`'s own wrapper: the element that scrolls, and the one whose geometry says whether
    // the pointer is over the document at all.
    const scroller = editor.view.dom.parentElement;
    if (!shell || !scroller) return;

    /** Is a client point inside the scroller's box.
     *
     *  **Geometry, not `mouseleave`.** The grip is a child of the shell rather than of the scroller —
     *  it has to be, because the scroller is `EditorContent`'s own div and nothing of ours can go
     *  inside it — so moving the pointer ONTO the grip leaves the scroller's subtree and fires its
     *  `mouseleave`, even though the pointer never left its box. Listening that way makes the handle
     *  vanish exactly as you reach for it. Measured in Chromium; the rect test has no such hole. */
    const over = (clientX: number, clientY: number) => {
      const bounds = scroller.getBoundingClientRect();
      return clientX >= bounds.left && clientX <= bounds.right && clientY >= bounds.top && clientY <= bounds.bottom;
    };

    /** The probe is clamped INTO the editable box. The gutter and the grip both sit outside
     *  `.ProseMirror`, and ProseMirror's `posAtCoords` answers `null` for a point that is not over its
     *  own element — so asking it about the pointer's real X loses the block the moment the pointer
     *  crosses into the gutter, which is the moment it is reaching for the grip. Clamping also gives
     *  the behaviour people expect from the gutter itself: hovering the empty margin beside a
     *  paragraph shows THAT paragraph's grip. */
    const probeX = (clientX: number) => {
      const editable = editor.view.dom.getBoundingClientRect();
      return Math.min(Math.max(clientX, editable.left + 1), editable.right - 1);
    };

    const onMouseMove = (event: MouseEvent) => {
      if (!over(event.clientX, event.clientY)) {
        setTarget(null);
        return;
      }
      const pos = blockNear(editor, probeX(event.clientX), event.clientY);
      if (pos === null) {
        setTarget(null);
        return;
      }
      const node = editor.view.nodeDOM(pos);
      if (!(node instanceof HTMLElement)) {
        setTarget(null);
        return;
      }
      // Against the SHELL, because that is the positioned ancestor the grip's `absolute` resolves to.
      // Both rects are viewport-relative, so the document's own scroll is already in the difference.
      const blockRect = node.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      setTarget({ pos, top: blockRect.top - shellRect.top + GRIP_OFFSET });
    };

    /**
     * The drop rule, in the capture phase so `dropcursor` never sees the event — see the file header
     * for the three-answers-on-one-line measurement that made this ours.
     *
     * `preventDefault` on `dragover` is what makes the element a drop target at all; without it the
     * browser refuses the drop and plays the snap-back animation.
     */
    const onDragOver = (event: DragEvent) => {
      if (dragging.current === null) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      if (!over(event.clientX, event.clientY)) {
        setDrop(null);
        return;
      }
      const gap = dropGapAt(editor, event.clientY);
      const shellRect = shell.getBoundingClientRect();
      setDrop(gap ? { pos: gap.pos, top: gap.y - shellRect.top } : null);
    };

    const onDrop = (event: DragEvent) => {
      const from = dragging.current;
      if (from === null) return;
      event.preventDefault();
      event.stopPropagation();
      const gap = over(event.clientX, event.clientY) ? dropGapAt(editor, event.clientY) : null;
      // Cleared BEFORE the move: dispatching re-renders, and a session that is still open at that
      // moment would let a stray `dragover` from the same gesture repaint the indicator.
      dragging.current = null;
      editor.view.dragging = null;
      setDrop(null);
      if (gap) moveBlock(editor, from, gap.pos);
      editor.view.focus();
    };

    // Hidden rather than repositioned on scroll: the next mouse move recomputes it anyway, and a grip
    // that chases the document while nothing is hovered is motion with no meaning.
    const onLeave = () => setTarget(null);

    shell.addEventListener("mousemove", onMouseMove);
    shell.addEventListener("mouseleave", onLeave);
    shell.addEventListener("dragover", onDragOver, { capture: true });
    shell.addEventListener("drop", onDrop, { capture: true });
    scroller.addEventListener("scroll", onLeave);
    return () => {
      shell.removeEventListener("mousemove", onMouseMove);
      shell.removeEventListener("mouseleave", onLeave);
      shell.removeEventListener("dragover", onDragOver, { capture: true });
      shell.removeEventListener("drop", onDrop, { capture: true });
      scroller.removeEventListener("scroll", onLeave);
    };
  }, [editor, containerRef]);

  const selectBlock = React.useCallback(
    (pos: number, focus: boolean): NodeSelection | null => {
      const { view } = editor;
      if (pos < 0 || pos > view.state.doc.content.size) return null;
      let selection: NodeSelection;
      try {
        selection = NodeSelection.create(view.state.doc, pos);
      } catch {
        // The document moved under the pointer between the hover and the press. Nothing to select, and a
        // throw here would take the editor down inside a DOM event handler.
        return null;
      }
      view.dispatch(view.state.tr.setSelection(selection));
      // On a CLICK, yes — the user asked for the block and their next keystroke should reach it. On a
      // DRAGSTART, no: taking focus mid-gesture is a scroll and a repaint nobody asked for.
      if (focus) view.focus();
      return selection;
    },
    [editor]
  );

  return (
    <>
      {target ? (
        <button
          type="button"
          draggable
          aria-label={labels.dragBlock}
          className={cn(GRIP)}
          style={{ top: target.top }}
          // **No `preventDefault` on mousedown here**, unlike every other control in this component.
          // Cancelling the mousedown default is what stops the editor blurring — and it is ALSO what stops
          // a `draggable` element ever starting a drag, because beginning a drag IS that default action.
          // The grip does not need the guard the toolbar needs: it re-selects the block itself, and a drag
          // wants no focus at all.
          onClick={() => selectBlock(target.pos, true)}
          onDragStart={(event) => {
            const selection = selectBlock(target.pos, false);
            if (!selection) {
              event.preventDefault();
              return;
            }
            const { view } = editor;
            // Still set, even though our own `drop` handler is what runs: it is the protocol ProseMirror
            // reads if the block is dropped into a DIFFERENT editor on the page, and leaving it unset
            // there would turn a move into a copy.
            view.dragging = { slice: selection.content(), move: true };
            dragging.current = target.pos;
            event.dataTransfer.effectAllowed = "move";
            const node = view.nodeDOM(target.pos);
            const element = node instanceof HTMLElement ? node : null;
            // Chrome will not start a drag with an empty payload — and a block that arrives somewhere
            // else as bare text has lost the formatting that made it a block. Both flavours, off the
            // block's own rendered markup.
            event.dataTransfer.setData("text/plain", selection.node.textContent);
            if (element) {
              const clean = element.cloneNode(true) as HTMLElement;
              // ProseMirror's own selected-node marker is editor state, not content — it must not travel
              // into another application's clipboard or onto the ghost.
              clean.classList.remove("ProseMirror-selectednode");
              event.dataTransfer.setData("text/html", clean.outerHTML);
              showGhost(event.dataTransfer, clean, element.getBoundingClientRect().width);
            }
          }}
          // An abandoned drag must not leave the editor believing a move is still in flight — and this
          // fires whether the drop landed on us, on another application, or nowhere at all.
          onDragEnd={() => {
            dragging.current = null;
            editor.view.dragging = null;
            setDrop(null);
          }}
        >
          <GripVerticalIcon aria-hidden className="size-4" />
        </button>
      ) : null}
      {drop ? <div aria-hidden className={DROP_LINE} style={{ top: drop.top }} /> : null}
    </>
  );
}

/**
 * Hand the browser a card to carry.
 *
 * Separate from the handler because it is the one piece here that touches the document outside React,
 * and the lifetime is the subtle part: the element has to be attached and laid out when
 * `setDragImage` is called, and still attached when the browser takes its snapshot — which is not the
 * same tick. One animation frame is the shipped recipe for that everywhere; `queueMicrotask` is too
 * early and a timeout is a guess.
 */
function showGhost(transfer: DataTransfer, content: HTMLElement, width: number): void {
  if (typeof document === "undefined") return;
  const stage = document.createElement("div");
  stage.className = GHOST;
  stage.style.position = "fixed";
  stage.style.top = "-10000px";
  stage.style.left = "0px";
  // The block's own width, so the ghost is the thing you picked up rather than a shrink-wrapped
  // fragment of it — a wrapped paragraph re-wraps at a different width and stops looking like itself.
  stage.style.width = `${Math.round(width)}px`;
  stage.append(content);
  document.body.append(stage);
  transfer.setDragImage(stage, GHOST_GRAB, GHOST_GRAB);
  requestAnimationFrame(() => stage.remove());
}
