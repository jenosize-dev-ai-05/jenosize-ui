/**
 * **The virtual anchors phase 4's two surfaces hang from.**
 *
 * A slash menu is anchored to a `/` and a bubble toolbar to a range of text. Neither of those is an
 * ELEMENT — they are positions inside one contenteditable — so neither can be a `<Popover trigger>` or
 * even a ref. What they are is a rect, and Base UI's positioner takes exactly that: its `anchor`
 * accepts a `VirtualElement`, i.e. any object with a `getBoundingClientRect()`
 * (`utils/useAnchorPositioning.d.ts`). That is what makes decision 5 hold — **no hand-positioned
 * overlay anywhere in this build**, and no second overlay system beside the house `<Popover>`.
 *
 * Three things here are deliberate and each one is a bug avoided:
 *
 * 1. **The object is STABLE and the rect is FRESH.** `getBoundingClientRect` re-reads the document on
 *    every call rather than closing over a measured rect, so a surface follows its text as the
 *    document reflows around it. Returning a NEW virtual element per read instead would churn the
 *    identity Base UI memoises its positioning effect on.
 * 2. **`contextElement` is supplied**, because our editable region is its own scroller
 *    (`EditorContent` is `overflow-y-auto`). Floating UI discovers the scroll parents to watch through
 *    that property; without it the only ancestors watched are the popup's own, so scrolling the
 *    DOCUMENT would leave the surface behind — pinned in the viewport while its text scrolls away.
 * 3. **Every read is failure-tolerant.** `coordsAtPos` throws for a position the current document does
 *    not contain, and a surface's anchor is read on frames where the document has already changed
 *    under it (a command ran, the value was replaced). A throw inside a positioner effect takes the
 *    whole editor down; an off-screen rect just parks a surface that is about to close anyway.
 */
import type { Editor } from "./engine";
import type { PopoverAnchor } from "../popover/Popover";

/** What `getBoundingClientRect` has to return — the eight fields Floating UI reads. Written out rather
 *  than constructing a real `DOMRect`, which needs a DOM constructor we would then have to guard for
 *  SSR and for jsdom. */
interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The rect used when the position cannot be measured — see note 3 in the header. Off-screen rather
 *  than at the origin, so a stale read parks the surface out of the way instead of painting it in the
 *  top-left corner of the viewport, which reads as a rendering bug rather than as nothing. */
const UNMEASURABLE: Rect = { x: -9999, y: -9999, width: 0, height: 0, top: -9999, right: -9999, bottom: -9999, left: -9999 };

function toRect(left: number, top: number, right: number, bottom: number): Rect {
  return { x: left, y: top, width: right - left, height: bottom - top, top, right, bottom, left };
}

/**
 * The rect covering `from`…`to` in the CURRENT document, or `null` when it cannot be measured.
 *
 * The union of the two endpoints' caret rects, not the browser's own selection rect: a
 * `window.getSelection()` read is empty the moment the editor blurs — which is exactly when a surface
 * opened from the selection needs to stay put — while `coordsAtPos` answers from the document.
 *
 * A selection spanning several lines therefore measures as the BOX enclosing its first and last caret,
 * which is what a bubble toolbar wants (it centres over the whole selection) and is why this does not
 * try to be per-line clever.
 */
export function rangeRect(editor: Editor, from: number, to: number): Rect | null {
  if (editor.isDestroyed) return null;
  try {
    const start = editor.view.coordsAtPos(from);
    const end = from === to ? start : editor.view.coordsAtPos(to);
    return toRect(Math.min(start.left, end.left), Math.min(start.top, end.top), Math.max(start.right, end.right), Math.max(start.bottom, end.bottom));
  } catch {
    // A position the document no longer contains. See note 3 — never let this reach a positioner.
    return null;
  }
}

/**
 * A stable anchor over a range the caller re-reads on every measurement.
 *
 * `read` returns `null` when there is nothing to anchor to — and that is the NORMAL state on the way
 * out, not an error: choosing a slash row deletes the `/query` it was anchored to, and pressing a
 * bubble button collapses the selection it was anchored to, both of which happen a frame or two before
 * the surface has finished animating away. So the **last measurable range is latched** and re-used
 * once `read` goes quiet. Without the latch the exit animation plays from `UNMEASURABLE` — the surface
 * jumps off-screen and fades out where nobody can see it, which reads as it vanishing instantly.
 */
export function createRangeAnchor(editor: Editor, read: () => { from: number; to: number } | null): PopoverAnchor {
  let latched: { from: number; to: number } | null = null;
  return {
    getBoundingClientRect: () => {
      const range = read() ?? latched;
      if (range) latched = range;
      return (range && rangeRect(editor, range.from, range.to)) ?? UNMEASURABLE;
    },
    // A getter, not a value: `editor.view` throws before the view is mounted, and these anchors are
    // built in a `useMemo` during the first render — which is one render BEFORE `EditorContent` mounts
    // it. Read lazily, the property is only ever touched while a surface is actually open.
    get contextElement(): Element | undefined {
      return editor.isDestroyed ? undefined : editor.view.dom;
    },
  };
}

/**
 * A stable anchor over a whole NODE — its rendered element's box, not its endpoints' carets.
 *
 * **`createRangeAnchor` is wrong for this and the difference is visible.** It unions
 * `coordsAtPos(from)` with `coordsAtPos(to)`, and for a `NodeSelection` those are the caret positions
 * *before* and *after* the node — which for a block node sit at the two ends of its LINE, not at the
 * two ends of the thing. Measured in Chromium: a right-aligned image 318px wide in an 796px column
 * anchored a strip to the full 796px, so it appeared centred over the column with the picture off to
 * one side. An element's own rect is the honest answer, and it is available because a block node has
 * a DOM node (`view.nodeDOM`) in a way a text range does not.
 *
 * The position is re-read on every measurement rather than the element being captured, because
 * committing an attribute REPLACES the `<img>`: a captured element would be detached after the first
 * resize, and a detached element's rect is all zeros — which parks the surface at the viewport's
 * origin, the failure `docs/components/rich-text-editor.md` already records for a pressed button.
 */
export function createNodeAnchor(editor: Editor, read: () => number | null): PopoverAnchor {
  let latched: number | null = null;
  return {
    getBoundingClientRect: () => {
      // Latched for the same reason `createRangeAnchor` latches — the exit animation plays a frame or
      // two after the selection has already moved off the node.
      const pos = read() ?? latched;
      if (pos !== null) latched = pos;
      if (pos === null || editor.isDestroyed) return UNMEASURABLE;
      const dom = editor.view.nodeDOM(pos);
      if (!(dom instanceof HTMLElement)) return UNMEASURABLE;
      const rect = dom.getBoundingClientRect();
      return toRect(rect.left, rect.top, rect.right, rect.bottom);
    },
    // A getter, not a value: `editor.view` throws before the view is mounted, and these anchors are
    // built in a `useMemo` during the first render — which is one render BEFORE `EditorContent` mounts
    // it. Read lazily, the property is only ever touched while a surface is actually open.
    get contextElement(): Element | undefined {
      return editor.isDestroyed ? undefined : editor.view.dom;
    },
  };
}
