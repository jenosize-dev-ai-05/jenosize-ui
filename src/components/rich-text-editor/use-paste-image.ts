/**
 * The paste/drop handlers for a URL that is an image — the wiring half of `paste-image.ts`.
 *
 * Split out of `RichTextEditor.tsx` for the same reason `sync.ts` is: this is a small state machine
 * (a position that has to survive later edits, a probe that has to be cancelled, an announcement that
 * has to fire once) and it reads far worse inlined in a component that is already the chrome for four
 * surfaces.
 *
 * **No `@tiptap/*` import**, per the containment gate in `engine.ts` — only the `Editor` TYPE, the way
 * `ImagePopover` and `range.ts` take it. Everything else is reached structurally off the instance:
 * `editor.view.posAtCoords` for a drop position, and the `transaction.mapping` handed to the
 * `"transaction"` listener for the position tracking below.
 *
 * **Why the handlers claim the paste (`return true`) instead of letting the default run.** For the
 * probe path we need to know exactly where the link landed so it can be replaced later, and a link
 * produced by Link's `autolink` appears after our handler has already returned. Inserting it ourselves
 * — the same `insertContent` shape `LinkPopover` uses for an empty selection — makes the range exact
 * rather than inferred. The one case that falls through to the default is `pasteImageUrl: "link"`,
 * which must behave byte-identically to the editor before this feature existed.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { devWarn } from "../../lib/dev-warn";

import { closeHistory } from "./engine";
import { classifyPastedUrl, createImageProbe, hasBase64Image } from "./paste-image";

import type { Editor } from "./engine";

/** What a pasted image URL becomes. A closed set of outcomes, so a union rather than a boolean — and
 *  `"link"` is a real member rather than an unspellable "feature off" (AGENTS §4). */
export type RichTextPasteImageUrl = "image" | "link";

/** A link this editor inserted and is still waiting on an answer for. `from`/`to` are re-mapped on
 *  every document change, so the user may type above, below or around it while the probe is in
 *  flight. */
interface PendingSwap {
  from: number;
  to: number;
  url: string;
  /** Set when a later edit replaced or removed the link. The probe may still answer; the answer is
   *  then about text that no longer exists, so it is dropped. */
  dead?: boolean;
}

export interface UsePasteImageOptions {
  editor: Editor | null;
  mode: RichTextPasteImageUrl;
  /** Opens the image popover on the node just inserted, so alt text is one keystroke away. Called
   *  ONLY on the synchronous path — see the announcement note below. */
  onImageInserted: () => void;
  /** Copy for the live region, from `labels.imagePasteReplaced`. */
  replacedMessage: string;
}

export interface PasteImageHandlers {
  /** For `editorProps.handlePaste`. `true` means "handled, do nothing else". */
  handlePaste: (event: ClipboardEvent) => boolean;
  /** For `editorProps.handleDrop`. */
  handleDrop: (event: DragEvent) => boolean;
  /** Non-empty for one second after the probe swapped a link for an image. */
  announcement: string;
}

export function usePasteImage({ editor, mode, onImageInserted, replacedMessage }: UsePasteImageOptions): PasteImageHandlers {
  const [announcement, setAnnouncement] = React.useState("");
  const pending = React.useRef<PendingSwap[]>([]);
  const probe = React.useRef<ReturnType<typeof createImageProbe> | null>(null);
  const clearTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // One probe per editor, torn down with it. Created lazily so a `pasteImageUrl="link"` editor that
  // never pastes an image URL never allocates one.
  if (probe.current === null) probe.current = createImageProbe();

  React.useEffect(() => {
    const instance = probe.current;
    return () => {
      instance?.dispose();
      probe.current = null;
      if (clearTimer.current) clearTimeout(clearTimer.current);
    };
  }, []);

  /**
   * Keep every pending range pointing at the same text after someone else's edit.
   *
   * Without this the probe would replace whatever now occupies the ORIGINAL offsets — which, if the
   * user typed a paragraph above, is a slice of their sentence. `assoc` is `1` on the start and `-1`
   * on the end so text typed hard against either boundary stays outside the range.
   */
  React.useEffect(() => {
    if (!editor) return;
    const onTransaction = (props: {
      transaction: { docChanged: boolean; mapping: { mapResult(pos: number, assoc?: number): { pos: number; deleted: boolean } } };
    }) => {
      const { transaction } = props;
      if (!transaction.docChanged || pending.current.length === 0) return;
      // Mutated in place rather than rebuilt: the probe's callback closes over the swap OBJECT, so a
      // fresh one per transaction would leave it holding a stale copy.
      for (const swap of pending.current) {
        const start = transaction.mapping.mapResult(swap.from, 1);
        const end = transaction.mapping.mapResult(swap.to, -1);
        // `mapResult` over `map` for exactly this: it reports when the position was inside a replaced
        // range, which is how a link the user deleted stops being tracked instead of resolving to
        // whatever text later occupies those offsets.
        if (start.deleted || end.deleted) {
          swap.dead = true;
          continue;
        }
        swap.from = start.pos;
        swap.to = end.pos;
      }
    };
    editor.on("transaction", onTransaction);
    return () => {
      editor.off("transaction", onTransaction);
    };
  }, [editor]);

  const announce = React.useCallback((message: string) => {
    setAnnouncement(message);
    if (clearTimer.current) clearTimeout(clearTimer.current);
    // Cleared so a SECOND swap is a content change and gets announced too — re-setting an identical
    // string in a live region says nothing.
    clearTimer.current = setTimeout(() => setAnnouncement(""), 1000);
  }, []);

  /**
   * Put the link in, as its own undo step.
   *
   * Returns the range it occupies. Every path goes through here — the instant one replaces the link a
   * moment later, the probed one a few hundred milliseconds later — so the two can never drift into
   * different undo behaviour, which is exactly what they had before this existed.
   */
  const insertLink = React.useCallback((target: Editor, at: number | undefined): ((url: string) => PendingSwap) => {
    return (url: string) => {
      const content = { type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] };
      const start = at ?? target.state.selection.from;
      if (at === undefined) target.chain().focus().insertContent(content).run();
      else target.chain().focus().insertContentAt(at, content).run();
      return { from: start, to: start + url.length, url };
    };
  }, []);

  /**
   * Replace a link with the image, in a SEPARATE history event.
   *
   * `closeHistory` is the whole trick and the reason this is not just a second `insertContentAt`.
   * Without it both transactions fall inside prosemirror-history's 500 ms `newGroupDelay`, merge into
   * one undo event, and ⌘Z deletes the URL outright — leaving no way back to a link short of the
   * app-wide `pasteImageUrl="link"`. With it the transformation undoes before the content does, which
   * is what typing `# ` already does for a heading.
   */
  const swapToImage = React.useCallback((target: Editor, range: { from: number; to: number }, url: string, updateSelection: boolean) => {
    const transaction = closeHistory(target.state.tr);
    target.view.dispatch(transaction);
    target
      .chain()
      .insertContentAt(range, { type: "image", attrs: { src: url, alt: "" } }, { updateSelection })
      .run();
  }, []);

  /**
   * The instant path: link, then image, then the alt surface.
   *
   * It goes through the link even though nobody sees it — the paste and the swap are back to back, so
   * what a reader perceives is a picture appearing. What it buys is the undo step: ⌘Z once leaves the
   * link, which is the answer both to "I wanted a link here" and to a `.png` that turned out not to be
   * an image at all.
   */
  const insertImage = React.useCallback(
    (target: Editor, at: number | undefined, url: string) => {
      const range = insertLink(target, at)(url);
      // `alt: ""` matches what `ImagePopover` writes when its field is left empty, and the popover
      // opening on top is what stops that being a silent claim the user never made.
      swapToImage(target, range, url, true);
      onImageInserted();
    },
    [insertLink, swapToImage, onImageInserted]
  );

  /**
   * Insert the URL as a link now, and swap it for an image if the network says it is one.
   *
   * The swap deliberately does NOT focus, scroll or move the selection: by the time it lands the user
   * has been typing somewhere else for a few hundred milliseconds, and a caret that jumps backwards is
   * worse than an image that arrives quietly. That is also why this path announces and the synchronous
   * one opens a popover — the same event, at two very different moments.
   */
  const insertLinkThenProbe = React.useCallback(
    (target: Editor, at: number | undefined, url: string) => {
      const swap = insertLink(target, at)(url);
      pending.current = [...pending.current, swap];

      void probe.current?.check(url).then((isImage) => {
        pending.current = pending.current.filter((entry) => entry !== swap);
        if (!isImage || swap.dead || target.isDestroyed) return;
        // The user may have deleted or rewritten the link while we waited. Comparing the text at the
        // mapped range is the cheap, total check — anything but an exact match means the range is no
        // longer the thing we inserted, and the right move is to leave the document alone.
        if (swap.from >= swap.to || swap.to > target.state.doc.content.size) return;
        if (target.state.doc.textBetween(swap.from, swap.to) !== url) return;

        // `updateSelection: false` — see the note above. The history break matters here too: without
        // it, a probe that answers inside the 500 ms grouping window merges with the paste and ⌘Z
        // deletes the URL rather than restoring the link.
        swapToImage(target, { from: swap.from, to: swap.to }, url, false);
        announce(replacedMessage);
      });
    },
    [announce, replacedMessage, insertLink, swapToImage]
  );

  /** The shared decision, for both paste and drop. `at` is `undefined` for a paste (the caret). */
  const handleUrl = React.useCallback(
    (target: Editor, at: number | undefined, text: string): boolean => {
      const kind = classifyPastedUrl(text);
      if (kind === "no") return false;
      if (kind === "image") {
        insertImage(target, at, text.trim());
        return true;
      }
      insertLinkThenProbe(target, at, text.trim());
      return true;
    },
    [insertImage, insertLinkThenProbe]
  );

  const handlePaste = React.useCallback(
    (event: ClipboardEvent): boolean => {
      if (!editor || editor.isDestroyed) return false;
      const data = event.clipboardData;
      if (!data) return false;
      const text = data.getData("text/plain");

      if (hasBase64Image(text, data.getData("text/html"))) {
        devWarn(
          "<RichTextEditor> a pasted image with a `data:` source was discarded — the schema refuses base64 sources, because one would inline the whole file into `value` and re-emit it on every keystroke. Insert it with the image tool by URL, or host it first."
        );
        return false;
      }

      if (mode === "link") return false;
      // Pasting OVER a selection is "link this text", which is what the default already does, and an
      // image would destroy the words the user chose.
      if (!editor.state.selection.empty) return false;
      return handleUrl(editor, undefined, text);
    },
    [editor, mode, handleUrl]
  );

  const handleDrop = React.useCallback(
    (event: DragEvent): boolean => {
      if (!editor || editor.isDestroyed) return false;
      const data = event.dataTransfer;
      if (!data) return false;

      if (data.files.length > 0) {
        if ([...data.files].some((file) => file.type.startsWith("image/"))) {
          devWarn(
            "<RichTextEditor> a dropped image FILE was ignored — there is no upload path yet, and the schema refuses the base64 source a local file would need. Drop a link to a hosted image, or use the image tool."
          );
        }
        return false;
      }

      if (mode === "link") return false;
      // `text/uri-list` is what dragging a link or an image out of another tab actually carries;
      // `text/plain` is the fallback the same drag usually duplicates it into.
      const text = data.getData("text/uri-list") || data.getData("text/plain");
      const at = editor.view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
      if (at === undefined) return false;
      if (classifyPastedUrl(text) === "no") return false;

      // Claimed, so the browser must not also perform its own default drop of the same text.
      event.preventDefault();
      return handleUrl(editor, at, text);
    },
    [editor, mode, handleUrl]
  );

  return { handlePaste, handleDrop, announcement };
}
