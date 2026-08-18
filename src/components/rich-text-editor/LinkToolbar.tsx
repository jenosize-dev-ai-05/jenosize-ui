/**
 * **The strip over a link the caret is sitting in** — where it goes, and the three things you can do
 * about it.
 *
 * **Why it exists.** Until it did, a link was the one thing in this document you could create and then
 * not reach: `BubbleToolbar` bails on a collapsed selection (`readSelectionState` returns
 * `NO_SELECTION` for `empty`), and `LinkPopover` only opens on demand from a toolbar button. So fixing
 * a typo in a URL meant *first selecting the link text* — the one step nobody thinks to take, because
 * every other editor on earth shows the link's chrome the moment you put the caret in it. `ImageToolbar`
 * had already answered the same question for the other object in this document with state of its own;
 * this is its sibling, and it takes three things from it verbatim (the fixed contents, the
 * not-gated-on-`bubbleToolbar` rule, and the `dismissible={false}` + capture-Escape pair — see that
 * file for the measurement behind each).
 *
 * **What is genuinely different here, and both are the reason it is not a `ToolbarView`:**
 *
 * 1. **It carries a READOUT.** The point of the surface is to see where a link goes without following
 *    it, and no `RichTextTool` renders text. The three controls are not tool members either — *Open
 *    link* on a band toolbar would be a button that is dead on every document — so they cannot come
 *    from `TOOL_REGISTRY` without putting three permanently-inert members in the union. They still
 *    wear the band's own `BUTTON` recipe, imported rather than re-spelled, so the paint cannot drift.
 * 2. **One control is a LINK, not a button.** *Open* has a destination, so it is an `<a>` — a
 *    `window.open` in a click handler would lose middle-click, "open in new window", and "copy link
 *    address", all of which a user reaching for this strip is plausibly after. It goes through
 *    `useLinkElement` like every other href in the library (AGENTS §4), which for a `target="_blank"`
 *    destination is a plain anchor by that layer's own rule — stated there once, rather than assumed
 *    here.
 *
 * **The href is filtered before it is offered, and it is the SECOND of two layers.** Measured: the
 * Link extension's own `protocols` allowlist (`extensions.ts`) refuses a `javascript:` href at parse
 * time, so today the mark never exists and this guard never fires. It stays because the two lists live
 * in different files and are configured for different reasons — widening `protocols` there must not
 * silently make our own chrome the thing that renders a live `javascript:` anchor, which is the stored
 * XSS `url.ts` exists to refuse for the image node, whose `<a>` has no such upstream layer at all. An
 * unsafe destination would still SHOW — you cannot fix what you cannot see — it just gets no Open
 * control.
 *
 * **What it hangs from is the whole link, not the caret** (`linkRangeAt` → `createRangeAnchor`), so
 * the strip holds still while the user arrows through the word it is describing. A range anchor also
 * has nothing to detach: *Remove link* destroys the very mark this surface is about, and an element
 * anchor pointing at the vanished `<a>` would measure all zeros and park the exit animation in the
 * viewport's top-left corner — the failure this component has already recorded twice.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLinkElement } from "../../lib/link";
import { CONTROL_ICON, CONTROL_TEXT } from "../field/control-size";
import { ExternalLinkIcon, PencilIcon, Unlink2Icon } from "../icons/core";
import { Popover } from "../popover/Popover";
import { Tooltip } from "../tooltip/Tooltip";

import { createRangeAnchor } from "./anchors";
import { useEditorFocus } from "./BubbleToolbar";
import { useEditorState } from "./engine";
import { linkRangeAt, preventFocusSteal, type LinkRange } from "./range";
import { BUBBLE_GAP, BUTTON, BUTTON_SIZE } from "./Toolbar";
import { LINK_REL, safeHref } from "./url";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { PopoverTool } from "./tools";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** How wide the destination may read before it is cut. A URL is unbounded and the strip floats over a
 *  document, so the readout is the one part that has to be told to stop; the truncation is CSS rather
 *  than a slice, so the full string stays in the DOM for a screen reader and for a copy. */
const READOUT = "min-w-0 max-w-56 truncate px-1.5 text-secondary";

/**
 * The subscription's value — a WRAPPER around the answer rather than the answer itself, and it is
 * load-bearing.
 *
 * `useEditorState` returns `null` until its store has seen a TRANSACTION, not merely until the editor
 * exists. A selector answering `LinkRange | null` therefore has two meanings for `null` — "no link
 * here" and "nothing read yet" — and they need opposite handling: the first is the resting state, the
 * second has to fall back to a direct read or the strip never appears at all until the user types.
 * Measured: with the bare shape, mounting a document that is already a link and clicking into it
 * produced no strip, because the caret had not moved since mount and no transaction had run.
 */
interface LinkReading {
  link: LinkRange | null;
}

function readingsEqual(a: LinkReading | null, b: LinkReading | null): boolean {
  const left = a?.link ?? null;
  const right = b?.link ?? null;
  if (left === null || right === null) return left === right;
  return left.from === right.from && left.to === right.to && left.href === right.href;
}

export interface LinkToolbarProps {
  editor: Editor;
  size: ControlSize;
  labels: Labels;
  /** Opens the host's link popover **at the caret** — never at this button, which is unmounted by the
   *  time Base UI measures it (the detached-anchor failure `BubbleToolbar` records). The caret is
   *  inside the link by construction, so the popover lands on it either way. */
  onOpenPopover: (id: PopoverTool) => void;
}

export function LinkToolbar({ editor, size, labels, onOpenPopover }: LinkToolbarProps) {
  /** The link under the caret, re-read on every transaction — the same selector subscription the
   *  toolbar uses, so a keystroke that changes nothing about the link costs no re-render. */
  const reading = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({ link: instance ? linkRangeAt(instance) : null }),
    equalityFn: readingsEqual,
  });
  /** …with the pre-first-transaction read the wrapper exists to make possible — see {@link LinkReading}.
   *  A pure query of editor state, and it stops the moment the subscription yields its first value. */
  const range = reading ? reading.link : linkRangeAt(editor);

  // ProseMirror keeps its selection through a blur, so "the caret is in a link" is not "the user is
  // working in here" — `ImageToolbar`'s reasoning verbatim, and `BubbleToolbar`'s before it.
  const focused = useEditorFocus(editor);

  const { from = -1, to = -1, href = "" } = range ?? {};

  /** `rangeRef` rather than `range` in the closure, so the anchor OBJECT stays stable: Base UI memoises
   *  its positioning effect on that identity and a new one per render restarts it every keystroke. */
  const rangeRef = React.useRef<LinkRange | null>(range);
  rangeRef.current = range;
  const anchor = React.useMemo(() => createRangeAnchor(editor, () => rangeRef.current), [editor]);

  /** Escape. Reset by the RANGE moving — which includes leaving the link entirely (`from` goes to
   *  `-1`), so a dismissed strip comes back when the user returns to the same link rather than staying
   *  hidden for the rest of the session. */
  const [dismissed, setDismissed] = React.useState(false);
  React.useEffect(() => {
    setDismissed(false);
  }, [from, to]);

  // Escape is handled here because `dismissible={false}` below vetoes the primitive's own — and that
  // veto is load-bearing for the same measured reason `ImageToolbar` gives: the caret lands on
  // `mousedown`, so the strip is already open when the matching `mouseup` arrives and Base UI reads
  // that as an outside press. Clicking a link would open and close it in one gesture.
  React.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor]);

  /** The destination, or `null` when it is one we must not make clickable — see the file header. */
  const destination = href.length > 0 ? safeHref(href) : null;
  const linkElement = useLinkElement(destination ?? undefined, { target: "_blank" }) as
    React.ReactElement<React.AnchorHTMLAttributes<HTMLAnchorElement>> | undefined;

  const edit = React.useCallback(() => onOpenPopover("link"), [onOpenPopover]);

  const remove = React.useCallback(() => {
    // `extendMarkRange` rather than this strip's own `from`/`to`: the command is the same one
    // `LinkPopover` runs, and one spelling of "remove this link" is what stops the two disagreeing
    // about the edge cases (a link split across marks, a stale range after an intervening edit).
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
  }, [editor]);

  return (
    <Popover
      open={range !== null && focused && !dismissed}
      onOpenChange={(next) => {
        if (!next) setDismissed(true);
      }}
      dismissible={false}
      anchor={anchor}
      // Taking focus would collapse the caret out of the link every button here acts on.
      autoFocus={false}
      // BELOW the link, unlike the two strips that float above their subject: those cover text the user
      // is about to change, while this one describes text they are reading — and the line above a link
      // is the sentence it belongs to.
      side="bottom"
      align="start"
      size="lg"
      // See `BubbleToolbar` — the strip brings its own gaps, so the panel hands the spacing over.
      padding="none"
      className="p-1"
      aria-label={labels.linkToolbar}
    >
      <BaseToolbar.Root aria-label={labels.linkToolbar} className={cn("flex max-w-full flex-nowrap items-center", BUBBLE_GAP[size])}>
        {/* Not a control and deliberately not the Open link's accessible NAME: a truncated URL read
            out as a button's label is a name that changes with the viewport, and the two things a
            reader wants — "what does this button do" and "where does this go" — are different
            sentences. It is plain text in the toolbar, so both are available. */}
        <span className={cn(READOUT, CONTROL_TEXT[size])}>{href}</span>
        {linkElement ? (
          <Tooltip content={labels.linkOpen}>
            <BaseToolbar.Link
              render={React.cloneElement(linkElement, { target: "_blank", rel: LINK_REL })}
              aria-label={labels.linkOpen}
              className={cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size])}
              {...preventFocusSteal}
            >
              <ExternalLinkIcon aria-hidden />
            </BaseToolbar.Link>
          </Tooltip>
        ) : null}
        <Tooltip content={labels.editLink}>
          <BaseToolbar.Button aria-label={labels.editLink} className={cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size])} onClick={edit} {...preventFocusSteal}>
            <PencilIcon aria-hidden />
          </BaseToolbar.Button>
        </Tooltip>
        <Tooltip content={labels.linkRemove}>
          <BaseToolbar.Button
            aria-label={labels.linkRemove}
            className={cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size])}
            onClick={remove}
            {...preventFocusSteal}
          >
            <Unlink2Icon aria-hidden />
          </BaseToolbar.Button>
        </Tooltip>
      </BaseToolbar.Root>
    </Popover>
  );
}
