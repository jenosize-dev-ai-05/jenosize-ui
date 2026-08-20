/**
 * **The bubble toolbar** — the same strip, floating over a text selection.
 *
 * It is deliberately not a second toolbar implementation: it renders `ToolbarView` with
 * `surface="bubble"`, so the button recipe, the group rules, the `aria-pressed` semantics and the
 * focus-steal prevention are all the band's, and the two cannot drift. What is bubble-specific lives
 * here and is only three things — **when it shows, what it hangs from, and how it goes away.**
 *
 * **When.** A non-empty selection that actually contains text, while the editor has focus. The text
 * check is what keeps it off a selected image (a `<Badge>` of formatting buttons over a picture is
 * chrome for a thing none of them can format), and the focus check is what stops it hanging over the
 * document after the user clicks something else — ProseMirror keeps its selection through a blur, so
 * "there is a selection" is not the same question as "the user is working in here".
 *
 * **What it hangs from.** The host's caret/selection anchor — a virtual element over the selected
 * range (`anchors.ts`). Passing the SELECTION rather than a button is what lets a popover opened from
 * this strip outlive it: pressing *Link* blurs the editor, which hides the bubble, and a link popover
 * anchored to the bubble's own button would have been left anchored to an element that no longer
 * exists.
 *
 * **How it goes away.** Losing the selection, losing focus, or Escape — the last of which needs its
 * own state, because the selection and the focus are both still there afterwards.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { Popover } from "../popover/Popover";

import { useEditorState } from "./engine";
import { ToolbarView, type ToolbarSnapshot } from "./Toolbar";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { PopoverTool, RichTextTool, RichTextViewState, ViewTool } from "./tools";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";
import type { PopoverAnchor } from "../popover/Popover";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** What the strip needs to know about the selection, and nothing more — one flat object of primitives
 *  so the subscription's `equalityFn` can compare it shallowly and skip the re-render on the
 *  transactions that changed neither. */
interface SelectionState {
  /** Non-empty AND containing text — see the header for why an image selection is neither. */
  active: boolean;
  from: number;
  to: number;
}

const NO_SELECTION: SelectionState = { active: false, from: 0, to: 0 };

export function readSelectionState(editor: Editor): SelectionState {
  const { selection, doc } = editor.state;
  const { from, to, empty } = selection;
  if (empty) return NO_SELECTION;
  // `" "` as the block separator, so a selection spanning two empty paragraphs does not read as text.
  return { active: doc.textBetween(from, to, " ").trim().length > 0, from, to };
}

function selectionsEqual(a: SelectionState | null, b: SelectionState | null): boolean {
  if (a === null || b === null) return a === b;
  return a.active === b.active && a.from === b.from && a.to === b.to;
}

/**
 * Whether the editor currently holds DOM focus.
 *
 * Event-driven rather than read from `editor.isFocused`, and that is not a preference: `isFocused`
 * goes through `view.hasFocus()`, and before `EditorContent` has mounted the view Tiptap's `view`
 * getter returns a proxy that THROWS for any property it does not stub. Sibling effects run in render
 * order, so this hook's effect runs before that mount — reading it eagerly would throw on first paint.
 * The events cannot fire before the view exists either, which makes `false` the correct initial answer
 * rather than a guess.
 *
 * Exported for `ImageToolbar`, which needs the same answer for the same reason — ProseMirror keeps a
 * node selection through a blur, so "an image is selected" is not "the user is working in here". One
 * hook rather than two, because the `view`-proxy hazard above is exactly the kind of thing a second
 * copy gets wrong.
 */
export function useEditorFocus(editor: Editor): boolean {
  const [focused, setFocused] = React.useState(false);
  React.useEffect(() => {
    const onFocus = () => setFocused(true);
    const onBlur = () => setFocused(false);
    editor.on("focus", onFocus);
    editor.on("blur", onBlur);
    return () => {
      editor.off("focus", onFocus);
      editor.off("blur", onBlur);
    };
  }, [editor]);
  return focused;
}

export interface BubbleToolbarProps {
  editor: Editor;
  /** Already resolved from the `bubbleToolbar` prop — inner arrays are visual groups. */
  groups: readonly (readonly RichTextTool[])[];
  size: ControlSize;
  labels: Labels;
  /** The same snapshot the band renders from: the host reads ONE snapshot covering both strips' tools,
   *  so a transaction does not pay for two subscriptions. */
  snapshot: ToolbarSnapshot;
  /** The host's selection anchor — see the header for why it is the selection and not a button. */
  anchor: PopoverAnchor | undefined;
  /**
   * Opens one of the host's surfaces **at the caret**, and takes no element — unlike the band's
   * version, which anchors to the button that was pressed.
   *
   * **Measured, not assumed.** Wired to the button first, and in Chromium the link popover opened at
   * the viewport's top-left corner every time: pressing the button blurs the editor, blurring closes
   * this strip, and the anchor element is therefore DETACHED by the time Base UI measures it — a
   * detached element's rect is all zeros, so the positioner parks at the origin and paints there at
   * full opacity. A caret anchor cannot be detached, because it is not an element.
   */
  onOpenPopover: (id: PopoverTool) => void;
  /** The host's chrome state — see `RichTextToolbarViewProps.view`. Threaded rather than defaulted so a
   *  `fullscreen` tool listed in `bubbleToolbar` is the same live button it is on the band. */
  view: RichTextViewState;
  /** Toggle a view tool. The host owns the state. */
  onToggleView: (id: ViewTool) => void;
}

export function BubbleToolbar({ editor, groups, size, labels, snapshot, anchor, view, onOpenPopover, onToggleView }: BubbleToolbarProps) {
  const selection = useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? readSelectionState(instance) : NO_SELECTION),
    equalityFn: selectionsEqual,
  });
  const focused = useEditorFocus(editor);

  /** Escape, or an outside press that somehow did not blur us. Reset by the selection MOVING, which is
   *  what makes the dismissal about this one selection rather than about the feature. */
  const [dismissed, setDismissed] = React.useState(false);
  const { active = false, from = 0, to = 0 } = selection ?? {};
  React.useEffect(() => {
    setDismissed(false);
  }, [from, to]);

  const open = active && focused && !dismissed;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (!next) setDismissed(true);
      }}
      anchor={anchor}
      // The selection is the thing being formatted; taking focus would collapse it in the
      // contenteditable and grey out every button on the strip. Same reason as the slash menu.
      autoFocus={false}
      // Above the selection, so the strip never covers the words it is about to change. It flips
      // below on collision, which is Base UI's job and not ours.
      side="top"
      align="center"
      size="lg"
      // The strip brings its own gaps and its buttons their own hover fill, so the panel's `p-4` would
      // turn a 32px row of buttons into a 96px card. `padding="none"` hands the spacing over; `p-1` is
      // the 4px a hovered button needs to not touch the ring.
      padding="none"
      className="p-1"
      aria-label={labels.bubbleToolbar}
    >
      <ToolbarView
        editor={editor}
        groups={groups}
        size={size}
        labels={labels}
        snapshot={snapshot}
        // A bubble only exists while the editor is editable — a disabled editor has no selection to
        // format — so there is no disabled state for it to paint.
        disabled={false}
        surface="bubble"
        ariaLabel={labels.bubbleToolbar}
        view={view}
        onOpenPopover={onOpenPopover}
        onToggleView={onToggleView}
      />
    </Popover>
  );
}
