/**
 * The link tool's surface — and the first place the range helper earns its keep.
 *
 * **Why this is the hard one.** Opening it moves DOM focus out of the editor, and three things break
 * without deliberate handling:
 *
 * 1. The contenteditable collapses its selection on blur, so the mark would apply to nothing. Handled
 *    by `saveRange` on open plus `preventFocusSteal` on the trigger.
 * 2. The browser paints no selection in a blurred contenteditable, so the user cannot see what they
 *    are about to link. Handled by the `Selection` extension (`extensions.ts`), which decorates the
 *    range with a class while blurred — that is why `prose.ts` paints `.jz-rte-selection`.
 * 3. Applying while blurred leaves focus in the popover, so the next keystroke goes to the page.
 *    Handled by `restoreRange`, which re-focuses and re-selects in one chain.
 *
 * Phase 4's bubble toolbar is the hardest consumer of the same helper, which is why it is built here
 * first, where the surface is simple and provable.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { Button } from "../button/Button";
import { Input } from "../input/Input";
import { Popover } from "../popover/Popover";

import { currentLinkHref, linkRangeAt, restoreRange, saveRange, type SavedRange } from "./range";
// The URL policy moved to its own module when the image node grew an `href` — one owner for two
// askers. The mark needs only the normalisation; the allowlist half is `safeHref`, and the image node
// is the one that needs it (see `url.ts`).
import { normalizeHref } from "./url";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { PopoverAnchor } from "../popover/Popover";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

export interface LinkPopoverProps {
  editor: Editor;
  labels: Labels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Whatever opened this surface — the toolbar's link button, a bubble strip's, or the caret a slash
   * row was typed at.
   *
   * It cannot be a `<Popover trigger>`: the button lives inside `ToolbarView`, which is memoised on
   * a snapshot and knows nothing about the saved range, while the popover has to sit beside the
   * EDITOR that owns `open`. So the two are wired by the anchor instead — and passing nothing is not
   * an option while OPEN, because a trigger-less popover with no anchor is painted at `opacity: 0`
   * (see `Popover.anchor`), which is exactly how the link tool read as inert. `undefined` is only the
   * state before anything has opened it, where the surface is closed anyway.
   */
  anchor: PopoverAnchor | undefined;
}

export function LinkPopover({ editor, labels, open, onOpenChange, anchor }: LinkPopoverProps) {
  const [href, setHref] = React.useState("");
  const range = React.useRef<SavedRange | null>(null);
  const existing = open ? currentLinkHref(editor) : undefined;

  // Snapshot the range as the popover opens, and prefill from the mark already under the caret. Keyed
  // on `open` alone: re-reading while it is open would clobber what the user is typing.
  React.useEffect(() => {
    if (!open) return;
    range.current = saveRange(editor);
    setHref(currentLinkHref(editor) ?? "");
  }, [open, editor]);

  /**
   * Set by `apply`/`remove` only, and consumed once the popover has actually closed.
   *
   * The command chains below all ask for focus, but they run BEFORE the close — and closing moves
   * focus, because the button the user clicked is unmounting and a trigger-less popover has no
   * trigger to hand it back to. So a mouse Apply ended with focus on `<body>`, the document blurred
   * and its blurred-selection wash still painted: the caret was gone and the next keystroke went
   * nowhere. Re-asking in an effect is what lands, since a passive effect runs after the layout
   * effects that tear the surface down.
   *
   * A flag rather than "refocus whenever it closes", because Esc and an outside press must NOT drag
   * focus back — an outside press has already put it on another control, which is the same yank
   * `NO_RETURN_FOCUS` exists to prevent in `Popover` itself.
   */
  const refocus = React.useRef(false);

  React.useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    if (!editor.isDestroyed) editor.commands.focus();
  }, [open, editor]);

  const close = React.useCallback(() => {
    refocus.current = true;
    onOpenChange(false);
  }, [onOpenChange]);

  const apply = React.useCallback(() => {
    const next = normalizeHref(href);
    const saved = range.current;
    if (saved) restoreRange(editor, saved);
    if (next.length === 0) {
      editor.chain().focus().unsetLink().run();
    } else if (saved?.empty && linkRangeAt(editor) !== null) {
      /**
       * **A caret INSIDE an existing link is an edit, not an insertion** — and until the link strip
       * gave people an obvious way to reach this surface from that position, the branch below quietly
       * got it wrong. The popover already opened in "edit" mode (`existing` is read from the same
       * caret, so the heading said *Edit link* and the field was prefilled), and then Apply INSERTED
       * the new URL as fresh linked text in the middle of the old link — the one outcome nobody asked
       * for. Reachable long before the strip existed: put the caret in a link, press ⌘K, fix the typo.
       *
       * `extendMarkRange` is what makes the caret enough to reach the whole mark, exactly as it does
       * in `remove` below. The condition is `linkRangeAt` rather than `isActive("link")` because that
       * is the same question `extendMarkRange` itself answers — `isActive` is true one position
       * further out, at the seam after a link, where the widening would find nothing and `setLink`
       * would apply to a zero-width range: nothing at all, which is the failure this branch exists to
       * stop being.
       */
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: next })
        // …and put the caret back where it was. `extendMarkRange` WIDENS the selection to the whole
        // mark, which would otherwise leave the link fully selected afterwards — a state the user did
        // not ask for, and one that hides the link strip (it wants a collapsed caret) while showing the
        // bubble strip instead, so the surface that just confirmed the edit is replaced by a different
        // one. Setting the mark changes no text, so the saved position is still the same character.
        .setTextSelection(saved.from)
        .run();
    } else if (saved?.empty) {
      // Nothing was selected, so there is no text to wrap — insert the URL as its own linked text.
      // Without this branch the mark is applied to a zero-width range and nothing appears at all,
      // which reads as the button being broken.
      editor
        .chain()
        .focus()
        .insertContent({ type: "text", text: next, marks: [{ type: "link", attrs: { href: next } }] })
        .run();
    } else {
      editor.chain().focus().setLink({ href: next }).run();
    }
    close();
  }, [editor, href, close]);

  const remove = React.useCallback(() => {
    const saved = range.current;
    if (saved) restoreRange(editor, saved);
    // `extendMarkRange` first, so removing works from a caret INSIDE the link rather than only from a
    // selection that happens to cover all of it — which is how a user actually reaches this button.
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    close();
  }, [editor, close]);

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      anchor={anchor}
      title={existing ? labels.editLink : labels.link}
      side="bottom"
      align="start"
      size="sm"
      footer={
        <div className="flex items-center gap-2">
          {existing ? (
            <Button variant="tertiary" size="sm" onClick={remove}>
              {labels.linkRemove}
            </Button>
          ) : null}
          <Button size="sm" onClick={apply}>
            {labels.linkApply}
          </Button>
        </div>
      }
    >
      {/* **No `autoFocus` here, and it must not come back.** Base UI already puts initial focus on
          the popup's first tabbable element — this field — and it does so AFTER the anchor has been
          measured. React's `autoFocus` fires during the mount commit instead, while the popup is
          still at the document origin, so the browser scrolls to reveal it and the whole page jumps
          to the top (measured: `scrollY` 393 → 0 with the editor mid-screen). It read as the popover
          opening somewhere else entirely, and it is also what made the surface flip to `side="top"`:
          after the jump the toolbar sat low in the viewport, so bottom no longer fit. */}
      <Input
        label={labels.linkUrl}
        value={href}
        onChange={(event) => setHref(event.target.value)}
        placeholder="https://example.com"
        // Enter is the expected commit gesture in a one-field popover; without it the user has to
        // reach for the mouse to finish a keyboard-initiated action (⌘K).
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            // Base UI owns the dismissal itself; this only claims the caret back, on the same terms
            // as Apply — see {@link refocus}. A keyboard cancel that leaves focus on `<body>` is the
            // worse half of the bug, because the user's whole interaction was keyboard.
            refocus.current = true;
            return;
          }

          if (event.key !== "Enter") {
            return;
          }

          event.preventDefault();
          apply();
        }}
      />
    </Popover>
  );
}
