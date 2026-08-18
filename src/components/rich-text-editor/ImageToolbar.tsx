/**
 * **The strip over a selected picture** — align, and a way back into the image popover.
 *
 * The spec used to say the bubble toolbar deliberately does not appear over an image, "a row of
 * formatting buttons for a thing none of them can change". That was true while nothing could change
 * it. Now three of them can, so the answer is not to widen the TEXT bubble — every other button on it
 * is still inert over a picture — but to give the node its own strip with a fixed set.
 *
 * **Two things it does NOT take from `bubbleToolbar`, and both are deliberate.**
 *
 * 1. **Its contents are fixed.** They are the tools that apply to a picture, which is not a preference
 *    a caller expresses; a configurable list here would let someone build a strip of buttons that do
 *    nothing to the thing it is pointing at.
 * 2. **It is not gated on that prop being set.** `bubbleToolbar` defaults to `"none"`, so gating would
 *    make image alignment unreachable in a `toolbar="none"` editor — which is the embedded/CMS case
 *    this component exists for. A resize grip already appears on selection unconditionally; this is
 *    its sibling, not a second formatting surface.
 *
 * Everything else is `BubbleToolbar`'s, on purpose: the same `ToolbarView surface="bubble"` paint, the
 * same selection anchor (a pressed button is DETACHED by the time Base UI measures it — see that
 * file), and the same Escape-dismissal shape.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { Popover } from "../popover/Popover";

import { createNodeAnchor } from "./anchors";
import { useEditorFocus } from "./BubbleToolbar";
import { useEditorState } from "./engine";
import { selectedImage } from "./image";
import { ToolbarView, type ToolbarSnapshot } from "./Toolbar";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { PopoverTool, RichTextTool } from "./tools";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/**
 * What the strip shows — the whole of it.
 *
 * `alignJustify` is absent rather than disabled here: the band toolbar greys it because it sits in a
 * row of four whose fourth member would otherwise vanish and move the other three, and a strip built
 * for pictures has no such row to keep. `image` reopens the URL/alt popover. There is no remove
 * button, because Backspace on a selected node already deletes it — a button for the one operation
 * the platform already binds is a button that teaches the wrong shortcut.
 *
 * Exported so the host can fold it into the ONE toolbar snapshot it reads: a tool nobody has read is
 * a button painting its resting state forever.
 */
export const IMAGE_TOOLBAR_GROUPS: readonly (readonly RichTextTool[])[] = [["alignLeft", "alignCenter", "alignRight"], ["image"]];

export interface ImageToolbarProps {
  editor: Editor;
  size: ControlSize;
  labels: Labels;
  /** The same snapshot both other strips render from — see {@link IMAGE_TOOLBAR_GROUPS}. */
  snapshot: ToolbarSnapshot;
  onOpenPopover: (id: PopoverTool) => void;
}

export function ImageToolbar({ editor, size, labels, snapshot, onOpenPopover }: ImageToolbarProps) {
  /** The selected image's POSITION, or `null`. A position rather than the node: it is the cheapest
   *  thing that changes when the user selects a different picture, which is what has to reset the
   *  dismissal below. */
  const pos = useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? (selectedImage(instance)?.pos ?? null) : null),
  });
  // ProseMirror keeps a node selection through a blur, so without this the strip would hang over the
  // document after the user clicked something else entirely — `BubbleToolbar`'s reasoning verbatim.
  const focused = useEditorFocus(editor);

  /**
   * **Its OWN anchor — the picture's box, not the host's selection anchor.**
   *
   * The host's is a range anchor, and a range over a `NodeSelection` measures the two CARETS around
   * the node, which for a block sit at the ends of its line. Measured: a right-aligned image 318px
   * wide in an 796px column produced a 796px anchor, so the strip floated over the middle of the
   * column with the picture off to one side. See `createNodeAnchor`.
   *
   * `posRef` rather than `pos` in the closure so the anchor OBJECT stays stable — Base UI memoises its
   * positioning effect on that identity, and a new one per render restarts it every keystroke.
   */
  const posRef = React.useRef<number | null>(pos);
  posRef.current = pos;
  const anchor = React.useMemo(() => createNodeAnchor(editor, () => posRef.current), [editor]);

  /** Escape. Reset by selecting a DIFFERENT picture, which is what makes the dismissal about this one
   *  rather than about the feature — `BubbleToolbar`'s shape exactly. */
  const [dismissed, setDismissed] = React.useState(false);
  React.useEffect(() => {
    setDismissed(false);
  }, [pos]);

  /**
   * **Escape is handled here because `dismissible={false}` below vetoes it.**
   *
   * Measured, not assumed: with the primitive's dismissal left on, CLICKING a picture opened the strip
   * and closed it again in the same gesture — the selection lands on `mousedown`, so the strip is
   * already open when the matching `mouseup` arrives, and Base UI reads that as an outside press.
   * Selecting the same image with an arrow key opened it and left it open, which is what named the
   * cause. Vetoing the gesture layer is the fix, and Escape has to come back some other way because
   * `EXPLICIT_CLOSE` (`overlay/close-reasons.ts`) deliberately does not allowlist `escape-key`.
   *
   * Capture phase on the view's DOM, the same idiom `ImageResizer` uses — and it does NOT
   * `preventDefault`, because Escape means other things to the editor too (cancelling a drag, closing
   * a menu) and this surface is not focused, so it has no claim to the key.
   */
  React.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor]);

  return (
    <Popover
      open={pos !== null && focused && !dismissed}
      onOpenChange={(next) => {
        if (!next) setDismissed(true);
      }}
      // See the Escape note above — the gesture layer would dismiss this on the very click that opens
      // it. Nothing is lost by turning it off: the strip's lifetime is the node selection's, and both
      // clicking elsewhere in the document (the selection moves) and clicking outside the editor (the
      // focus check) already close it.
      dismissible={false}
      anchor={anchor}
      // Taking focus would collapse the node selection, which is the thing every button here acts on.
      autoFocus={false}
      side="top"
      align="center"
      size="lg"
      // See `BubbleToolbar` — the strip brings its own gaps, so the panel hands the spacing over.
      padding="none"
      className="p-1"
      aria-label={labels.imageToolbar}
    >
      <ToolbarView
        editor={editor}
        groups={IMAGE_TOOLBAR_GROUPS}
        size={size}
        labels={labels}
        snapshot={snapshot}
        // The strip only exists while the editor is editable; there is no disabled state to paint.
        disabled={false}
        surface="bubble"
        ariaLabel={labels.imageToolbar}
        onOpenPopover={onOpenPopover}
      />
    </Popover>
  );
}
