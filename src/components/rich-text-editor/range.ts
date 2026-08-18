/**
 * **The focus/range helper.** Every control that opens a real popover needs it, and it is born here —
 * at the link tool, where the surface is simple and provable — rather than in phase 4's bubble
 * toolbar, which is the hardest consumer.
 *
 * The problem it solves: opening a popover moves DOM focus out of the editor. ProseMirror keeps its
 * own selection across that, but two things go wrong without help.
 *
 * 1. **The browser paints no selection in a blurred contenteditable**, so the user cannot see what
 *    they are about to format. That half is NOT solved here — it is the `Selection` extension in
 *    `extensions.ts`, which decorates the range with a class while blurred. Recorded here because
 *    this is the file people will look in.
 * 2. **A command run while blurred applies to the right range but leaves focus in the popover**, so
 *    the user's next keystroke goes to the page. `restoreRange` puts both the caret and the focus
 *    back in one transaction.
 *
 * Deliberately NOT a hook, and deliberately not holding state: the range is owned by whoever opened
 * the popover, because the LIFETIME of a saved range is the lifetime of that one interaction. A hook
 * with a ref inside would make two popovers open at once share one slot.
 */
import { clampSelection } from "./sync";

import type { Editor } from "./engine";
import type * as React from "react";

/** A saved document range, in ProseMirror positions. Our own shape rather than a ProseMirror
 *  `Selection` — a `Selection` is bound to the document instance it was created against, so holding
 *  one across an edit is a stale reference; two integers survive. */
export interface SavedRange {
  from: number;
  to: number;
  /** Whether the saved range covered any content. A collapsed range means "apply at the caret",
   *  which for the link tool is the difference between wrapping the selected words and inserting new
   *  ones — so the caller needs it and should not have to recompute `from === to`. */
  empty: boolean;
}

/** Snapshot the current selection before focus leaves. */
export function saveRange(editor: Editor): SavedRange {
  const { from, to } = editor.state.selection;
  return { from, to, empty: from === to };
}

/**
 * Put the caret and the focus back.
 *
 * Clamped through {@link clampSelection}, because the document may have changed while the popover was
 * open — the link popover itself can replace the covered text. Note that Tiptap's own
 * `setTextSelection` clamps too, so this is not a crash guard; see `clampSelection`'s TSDoc for what
 * it actually buys.
 */
export function restoreRange(editor: Editor, range: SavedRange): void {
  const { from, to } = clampSelection(range.from, range.to, editor.state.doc.content.size);
  editor.chain().focus().setTextSelection({ from, to }).run();
}

/**
 * The one prop every toolbar control gets, and the reason is worth stating once rather than at
 * thirteen call sites: **pressing a button blurs the editor, and a blurred contenteditable collapses
 * its selection**, so by the time the click handler runs there is nothing selected to format. Killing
 * the mousedown's default prevents the focus change and the collapse with it.
 *
 * It is `onMouseDown` rather than `onPointerDown` on purpose: the focus change is a mousedown default
 * action, and cancelling the pointer event does not cancel it in Safari.
 */
export const preventFocusSteal = { onMouseDown: (event: React.MouseEvent) => event.preventDefault() };

/**
 * The current link's href, or `undefined` when the selection carries no link mark. Used to decide
 * whether the popover opens in "add" or "edit" mode, and to prefill the field.
 *
 * `getAttributes` returns `{}` rather than `undefined` for an absent mark, which is why this checks
 * the property rather than the object.
 */
export function currentLinkHref(editor: Editor): string | undefined {
  const href = editor.getAttributes("link").href as unknown;
  return typeof href === "string" && href.length > 0 ? href : undefined;
}

/** A link mark under the caret: where it starts, where it ends, and where it points. */
export interface LinkRange {
  from: number;
  to: number;
  href: string;
}

/**
 * The whole link the caret sits in, or `null`.
 *
 * **Why this is not `currentLinkHref` plus `extendMarkRange`.** That pair answers a COMMAND's question
 * — "widen the selection to the mark before you run" — and it answers it by dispatching. A floating
 * surface needs the same range as a READ, on every transaction, without touching the document; and it
 * needs the two ends, because what it hangs from is the link's box rather than the caret's (a strip
 * that re-anchored to the caret would slide sideways as the user arrowed through the word it is
 * describing).
 *
 * **Written on `editor.state` rather than imported.** Tiptap's own `getMarkRange` does exactly this
 * walk, and `engine.ts` is the only file allowed to name `@tiptap/*` — so the walk is here, in the
 * three lines it takes, rather than as a fourteenth entry in that barrel. Its boundary rule is
 * copied deliberately and is not an accident of the port: a caret at the seam between a link and the
 * plain text after it is **outside** the link (Tiptap's Link mark is non-inclusive, so typing there
 * does not extend it) — but a caret at the very end of a paragraph that ENDS in a link is inside it,
 * because there is no next child to belong to instead.
 *
 * Collapsed selections only. A selection that spans text is the bubble toolbar's, and two floating
 * strips answering to one gesture is the collision `BubbleToolbar` already avoids with images.
 */
export function linkRangeAt(editor: Editor): LinkRange | null {
  const { selection, schema } = editor.state;
  if (!selection.empty) return null;

  const linkMark = schema.marks.link;
  if (!linkMark) return null;

  const $pos = selection.$from;
  const { parent, parentOffset } = $pos;
  let child = parent.childAfter(parentOffset);
  // The seam case. `childAfter` at an exact boundary answers with the child on the RIGHT, which at the
  // end of a paragraph is nothing at all — so look left instead, and only then.
  if (!child.node?.isText && child.offset === parentOffset) child = parent.childBefore(parentOffset);
  if (!child.node?.isText) return null;

  const mark = child.node.marks.find((candidate) => candidate.type === linkMark);
  const href = mark?.attrs.href as unknown;
  // A mark with no destination is not a link anyone can open, edit meaningfully or be told about.
  if (!mark || typeof href !== "string" || href.length === 0) return null;

  let startIndex = child.index;
  let from = $pos.start() + child.offset;
  let to = from + child.node.nodeSize;
  // Outwards in both directions while the SAME mark instance is in the set — same instance, so a link
  // that abuts a different link ends where the href changes rather than swallowing its neighbour.
  while (startIndex > 0 && mark.isInSet(parent.child(startIndex - 1).marks)) {
    startIndex -= 1;
    from -= parent.child(startIndex).nodeSize;
  }
  for (let endIndex = child.index + 1; endIndex < parent.childCount && mark.isInSet(parent.child(endIndex).marks); endIndex++) {
    to += parent.child(endIndex).nodeSize;
  }
  return { from, to, href };
}
