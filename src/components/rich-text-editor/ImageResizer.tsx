/**
 * **The resize grips over a selected picture** — and the keyboard path that must exist beside them.
 *
 * An overlay, not a NodeView, which is the same call `DragHandle.tsx` makes and for a stronger reason
 * here: a NodeView would mount a React tree inside **every image in every document** — including a
 * read-only one — so that two grips can exist while exactly one node is selected. The grips are
 * absolutely positioned in the editor's shell and measured against the `<img>`'s own rect, which is
 * also what lets them follow a resize without a re-render (the observer below repositions them).
 *
 * **The gesture, and the three things it must get right.**
 *
 * 1. **No transaction while dragging.** The live preview is an inline `style.width` written straight
 *    onto the element; the document is touched exactly once, on release, by `applyImageWidth`. A
 *    transaction per pointer-move would re-emit the whole document through `onChange` at pointer
 *    frequency and push one undo entry per frame — ⌘Z would then need sixty presses to undo one drag.
 *    Draft-then-commit, the shape `src/lib/picker-draft.ts` already uses.
 * 2. **`preventDefault` on the press.** Two different failures ride on it: without it the mousedown on
 *    a div outside the contenteditable BLURS the editor, which drops the node selection and unmounts
 *    the grip mid-gesture; and a pointer starting on an image inside a contenteditable is a native
 *    HTML5 image drag in Chromium, which hijacks everything after it.
 * 3. **Snap in domain units.** `widthFromDrag` converts the pointer delta to a percentage of the
 *    column and snaps there — the value is never derived a second time from pixels somewhere else,
 *    which is the inversion `src/lib/drag.ts` exists to enforce.
 *
 * **The keyboard path is required, not a nicety.** A pointer-only resize is unreachable without a
 * mouse, which fails WCAG 2.1.1 — `docs/components/calendar.md` states the house position and this
 * follows it exactly, including the part people get wrong: the grips themselves are `aria-hidden` and
 * take **no tab stop**. A focusable handle per image would put two extra stops between every two
 * paragraphs. `Shift`+←/→ on the selected node is the path, and it is a **capture-phase** listener on
 * the view's own DOM so it is consulted before ProseMirror's own keydown handling turns the same
 * chord into a selection extension.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { cn } from "../../lib/cn";
import { useDrag, type Point } from "../../lib/drag";

import { useEditorState } from "./engine";
import {
  applyImageWidth,
  IMAGE_WIDTH_MAX,
  IMAGE_WIDTH_MIN,
  imageWidthFloor,
  resizeEdges,
  selectedImage,
  stepImageWidth,
  widthFromDrag,
  type ImageAlign,
  type ResizeEdge,
} from "./image";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/**
 * The grip.
 *
 * `bg-brand-solid` with a `ring-bg-primary` halo, which is the Avatar/Indicator recipe: a marker that
 * has to stay visible against an unknown photograph needs a second edge in the SURFACE colour, or it
 * disappears into any picture that happens to share its hue. `touch-none` because a grip is not
 * something to scroll the page with — the one place that class is correct (it is deliberately NOT put
 * on the document, for the reason `src/lib/drag.ts` records about draggable-covered scrollers).
 */
const GRIP = "absolute z-2 w-1.5 cursor-ew-resize touch-none rounded-full bg-brand-solid ring-2 ring-bg-primary";

/** How tall a grip gets, and the cap that keeps it inside a short picture. */
const GRIP_HEIGHT = 32;
const GRIP_MIN_HEIGHT = 12;

/** What the overlay needs from the document — flat primitives, so the subscription's `equalityFn` can
 *  compare shallowly and skip every transaction that changed neither. */
interface ImageTarget {
  pos: number;
  align: ImageAlign;
  width: number | null;
}

function readTarget(editor: Editor): ImageTarget | null {
  const image = selectedImage(editor);
  return image ? { pos: image.pos, align: image.align, width: image.width } : null;
}

function targetsEqual(a: ImageTarget | null, b: ImageTarget | null): boolean {
  if (a === null || b === null) return a === b;
  return a.pos === b.pos && a.align === b.align && a.width === b.width;
}

/**
 * The width of the box the picture is laid out in — its parent's CONTENT box.
 *
 * The parent rather than `.ProseMirror`, because an image is a block node and the schema lets one sit
 * inside a blockquote or a list item; measuring the document would then compute a percentage of the
 * wrong column and the drag would run at the wrong rate. `clientWidth` excludes the scrollbar but
 * INCLUDES padding, which is why the two paddings come off it.
 */
function hostWidthOf(element: HTMLElement): number {
  let parent = element.parentElement;
  // **Skip INLINE ancestors.** A linked picture's parent is the `<a>` the schema renders, and an inline
  // box establishes no containing block — its `clientWidth` is 0. Measured: the grip on a linked banner
  // was visibly dead, because the drag divided by nothing and the guard below returned the start value
  // every frame. CSS resolves the image's percentage width against the nearest BLOCK container (which
  // is why the width itself was still correct), so that is the box to measure.
  while (parent && getComputedStyle(parent).display === "inline") parent = parent.parentElement;
  if (!parent) return 0;
  const style = getComputedStyle(parent);
  // `parseFloat`, not `Number` — a computed length is `"14px"`, and `Number("14px")` is `NaN`, which
  // would propagate straight into the percentage and out to a `data-` attribute.
  // eslint-disable-next-line unicorn/prefer-number-coercion -- see above; the input is a CSS length, not a numeric string.
  return parent.clientWidth - Number.parseFloat(style.paddingLeft || "0") - Number.parseFloat(style.paddingRight || "0");
}

/**
 * The image element for a document position, or `null` when the position no longer holds one.
 *
 * **The second branch is not defensive, it is the linked case.** `nodeDOM` answers with the OUTERMOST
 * element a node renders to, and a picture carrying an `href` renders `<a><img></a>` — so the strict
 * `instanceof HTMLImageElement` test answered `null` and no grip appeared on a linked banner at all.
 */
function imageElementAt(editor: Editor, pos: number): HTMLImageElement | null {
  if (editor.isDestroyed) return null;
  const node = editor.view.nodeDOM(pos);
  if (node instanceof HTMLImageElement) return node;
  return node instanceof HTMLElement ? node.querySelector("img") : null;
}

/** The picture's box, in the shell's coordinates — what the grips are placed against. */
interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * How wide the picture is on its own, as a percentage of its column — the input to
 * {@link imageWidthFloor}.
 *
 * `naturalWidth` is 0 until the image has loaded, and a floor computed from 0 would be the global one
 * — which is the correct fallback, not a bug: an unloaded picture has no size to protect.
 */
function naturalPercentOf(element: HTMLImageElement, hostWidth: number): number {
  if (hostWidth <= 0 || element.naturalWidth <= 0) return IMAGE_WIDTH_MAX;
  return (element.naturalWidth / hostWidth) * 100;
}

interface ResizeDraft {
  edge: ResizeEdge;
  align: ImageAlign;
  element: HTMLImageElement;
  hostWidth: number;
  /** The smallest width THIS picture may reach — see `imageWidthFloor`. */
  floor: number;
  origin: Point;
  /** Where the picture started, as a percentage of its column — MEASURED, never read off the
   *  attribute. An image with no `data-width` is at its natural size, so the attribute has no number
   *  to start from and a drag would jump to 100% on its first pixel. */
  startWidth: number;
  /** The snapped percentage the gesture has reached. */
  width: number;
}

export interface ImageResizerProps {
  editor: Editor;
  /** The editor's shell — the POSITIONED ancestor the grips are placed against, and it must be the
   *  same element they are measured against, for the reason `DragHandle` records. */
  containerRef: React.RefObject<HTMLElement | null>;
  labels: Labels;
  /** Publishes into the host's ONE live region. A second region for this would be a second element
   *  answering the same question — see `RichTextEditor`'s note on `role="status"`. */
  onAnnounce: (message: string) => void;
}

export function ImageResizer({ editor, containerRef, labels, onAnnounce }: ImageResizerProps) {
  const target = useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? readTarget(instance) : null),
    equalityFn: targetsEqual,
  });
  const [box, setBox] = React.useState<Box | null>(null);

  /** The element currently wearing an inline preview. Held in a ref because `onCancel` is handed no
   *  draft — an Escape mid-drag has to be able to undo the preview it never committed. */
  const preview = React.useRef<HTMLImageElement | null>(null);

  const pos = target?.pos ?? null;

  /**
   * Measure, and keep measuring.
   *
   * A `ResizeObserver` rather than a one-shot read, because three things change the picture's box
   * after this effect runs and every one of them would otherwise leave the grips behind: the image
   * finishing its LOAD (until then it has no intrinsic size at all), the column changing width, and
   * the drag itself writing an inline width.
   *
   * **It observes the SHELL as well as the image, and that second target is not redundancy.** A
   * picture at its natural size does not resize when the window narrows until the column crosses
   * under it — but it MOVES the whole time, and a grip is placed by position, not by size. One
   * observer with two targets is also what makes a `window.addEventListener("resize")` unnecessary,
   * which is the right trade: a window listener misses a column that changed because a sidebar
   * opened.
   */
  React.useEffect(() => {
    if (pos === null || editor.isDestroyed) {
      setBox(null);
      return;
    }
    const shell = containerRef.current;
    const element = imageElementAt(editor, pos);
    if (!shell || !element) {
      setBox(null);
      return;
    }
    // `EditorContent`'s own wrapper — the element that scrolls under the overlay.
    const scroller = editor.view.dom.parentElement;

    const measure = () => {
      const rect = element.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      setBox({ top: rect.top - shellRect.top, left: rect.left - shellRect.left, width: rect.width, height: rect.height });
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(shell);
    scroller?.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      scroller?.removeEventListener("scroll", measure);
    };
    // `target?.width` is in the list on purpose: committing a width replaces the `<img>` element, so
    // the observer has to be re-attached to the new one.
  }, [editor, containerRef, pos, target?.width, target?.align]);

  const announceWidth = React.useCallback(
    (width: number) => {
      // A value the stylesheet has no rule for means "natural size" (see `applyImageWidth`), so the
      // announcement has to say that rather than read out a percentage the picture is not at.
      if (width < IMAGE_WIDTH_MIN) {
        onAnnounce(labels.imageNaturalWidth);
        return;
      }
      // Formatted here, handed to the label as a display string — the component owns the locale, the
      // label only orders the words (`docs/i18n-policy.md`).
      onAnnounce(labels.imageWidth({ width: `${width}%` }));
    },
    [labels, onAnnounce]
  );

  /**
   * Which grip was pressed.
   *
   * A ref written by the press, NOT read off the event `onStart` is handed: `useDrag` calls `onStart`
   * from the document-level `mousemove` that crossed the threshold, so that event's `target` is
   * whatever the pointer is over four pixels later — which on a shrinking image is the picture, or the
   * page. One hook instance still serves both edges; only the answer has to be recorded earlier.
   */
  const pressedEdge = React.useRef<ResizeEdge>("right");

  const drag = useDrag<ResizeDraft>({
    onStart: (point) => {
      const image = selectedImage(editor);
      if (!image) return null;
      const element = imageElementAt(editor, image.pos);
      if (!element) return null;
      const hostWidth = hostWidthOf(element);
      const startWidth = hostWidth > 0 ? (element.getBoundingClientRect().width / hostWidth) * 100 : IMAGE_WIDTH_MAX;
      const floor = imageWidthFloor(naturalPercentOf(element, hostWidth));
      preview.current = element;
      return { edge: pressedEdge.current, align: image.align, element, hostWidth, floor, origin: point, startWidth, width: startWidth };
    },
    onMove: (draft, point) => {
      const width = widthFromDrag({
        startWidth: draft.startWidth,
        dx: point.x - draft.origin.x,
        hostWidth: draft.hostWidth,
        align: draft.align,
        edge: draft.edge,
        floor: draft.floor,
      });
      // The one imperative write in the gesture, and it is the point of the design: React does not own
      // this element — ProseMirror does — so the preview cannot be a rendered prop.
      draft.element.style.width = `${width}%`;
      return { ...draft, width };
    },
    onEnd: (draft) => {
      // Commit BEFORE clearing the preview: both happen in one task so nothing paints between them,
      // but this order means a throw in the commit leaves the picture where the user let go rather
      // than snapping it back to a width they had already left.
      applyImageWidth(editor, draft.width);
      draft.element.style.removeProperty("width");
      preview.current = null;
      announceWidth(draft.width);
    },
    onCancel: () => {
      // Escape. The document was never touched, so undoing the gesture is undoing the preview.
      preview.current?.style.removeProperty("width");
      preview.current = null;
    },
  });

  /**
   * `Shift`+←/→ resizes the selected picture.
   *
   * **Capture phase, on the view's own DOM.** ProseMirror listens for keydown on that same element in
   * the bubble phase, so capture is what gets there first; without it the chord is swallowed as a
   * selection extension and the arrow never reaches this. `preventDefault` fires as soon as the chord
   * is claimed — including at the floor and the ceiling, where the width does not change — because a
   * clamped press must not fall through and extend the selection instead.
   */
  React.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;

    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.shiftKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      // Word-wise and line-wise selection chords are the platform's, not ours.
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const image = selectedImage(editor);
      if (!image) return;
      const element = imageElementAt(editor, image.pos);
      if (!element) return;
      event.preventDefault();
      event.stopPropagation();

      const hostWidth = hostWidthOf(element);
      // The attribute when there is one, the MEASURED width when there is not — an image at its
      // natural size has no number to step from, and defaulting to 100 would jump a small picture to
      // full column on the first keypress.
      const current = image.width ?? (hostWidth > 0 ? (element.getBoundingClientRect().width / hostWidth) * 100 : IMAGE_WIDTH_MAX);
      const floor = imageWidthFloor(naturalPercentOf(element, hostWidth));
      const next = stepImageWidth(current, event.key === "ArrowRight" ? 1 : -1, floor);
      // `image.width` is `null` at natural size, and `next` is below the smallest painted step in
      // exactly that state — so this also covers "already at the floor, nothing to say".
      if (next === image.width || (image.width === null && next < IMAGE_WIDTH_MIN)) return;
      applyImageWidth(editor, next);
      announceWidth(next);
    };

    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor, announceWidth]);

  if (!target || !box) return null;

  const height = Math.max(Math.min(GRIP_HEIGHT, box.height - 8), GRIP_MIN_HEIGHT);
  const centre = box.top + box.height / 2;

  return (
    <>
      {resizeEdges(target.align).map((edge) => (
        <span
          key={edge}
          // `aria-hidden`, and no `tabIndex` — the keyboard path is the chord above, not a stop per
          // picture. `docs/components/calendar.md` states the rule; the same one is applied here.
          aria-hidden
          className={cn(GRIP)}
          style={{
            top: centre - height / 2,
            left: edge === "left" ? box.left : box.left + box.width,
            height,
            // Centred on the edge itself, so the grip reads as belonging to it rather than sitting
            // just inside or just outside the picture.
            transform: "translateX(-50%)",
          }}
          onMouseDown={(event) => {
            // See the header, reason 2 — this single call is what keeps the editor focused AND stops
            // Chromium starting a native image drag.
            event.preventDefault();
            pressedEdge.current = edge;
            drag.handlers.onMouseDown(event);
          }}
          onTouchStart={(event) => {
            pressedEdge.current = edge;
            drag.handlers.onTouchStart(event);
          }}
        />
      ))}
    </>
  );
}
