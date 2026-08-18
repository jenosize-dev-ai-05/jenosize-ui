/**
 * **The emoji menu** — `:` followed by at least two characters opens the curated set at the caret.
 *
 * The thinnest of the three suggestion surfaces, because the decision that makes it thin was taken in
 * `emoji.ts`: an emoji is TEXT. There is no node, no schema change and nothing for a renderer to
 * understand — choosing a row types the character, exactly as if the operating system's picker had.
 *
 * The two-character floor is the only behaviour that is genuinely this surface's own, and
 * `EMOJI_MIN_QUERY` explains why it exists.
 *
 * **The empty-result row is CONDITIONAL on that floor, and getting it wrong is what "the emoji menu
 * keeps closing" was.** The surface used to carry no `emptyMessage` at all, so "no rows" and "no menu"
 * were the same state — and because a name here is two or three words and the trigger refused a space,
 * one more correct-looking keystroke emptied the list and the menu vanished mid-word. Measured,
 * typing `:smiley face` one character at a time: open at `:sm`, open through `:smile`, **gone at the
 * `y`**, and gone for good — the space could never bring it back. Both halves are fixed
 * (`suggestion.ts` takes the space, `emoji.ts` matches per token), and this row is the third: past the
 * floor, "nothing matched" is an ANSWER and the surface stays to give it. Below the floor it is still
 * absent, so a bare `:` opens nothing — `SuggestionMenu`'s `hasStatusRow` reads exactly that
 * distinction.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { EMOJI_MIN_QUERY, filterEmoji, type EmojiEntry } from "./emoji";
import { useSuggestionMenu, useTriggerQuery, type SuggestionMenuState, type SuggestionRow } from "./SuggestionMenu";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** The glyph in the row's left slot. Sized at `text-md` because an emoji is rendered by the platform's
 *  own colour font — it is not `currentColor` foreground and no COLOUR token applies to it — and the
 *  row's `size-4` box would otherwise clip a character drawn at the paragraph's size.
 *
 *  The step is ours, not Tailwind's: `--text-md` is `1rem`, the same number the framework's own
 *  same-sized default resolves to, so this is the identical glyph off the declared ladder rather than
 *  off Tailwind's. `leading-none` overrides the line-height either way. Nothing here is irreducible,
 *  so it needs no `text-step-ok` — the declared step simply exists.
 *
 *  (Naming that framework class in this comment would fail `typography:check`: the gate is a line
 *  regex with no comment awareness, so it reads prose as a call site.) */
const EMOJI_GLYPH = "text-md leading-none";

export interface UseEmojiMenuOptions {
  editor: Editor | null;
  /** `false` turns the surface off entirely — no open state, no key listener. */
  enabled: boolean;
  labels: Labels;
  containerRef: React.RefObject<HTMLElement | null>;
}

export function useEmojiMenu(options: UseEmojiMenuOptions): SuggestionMenuState {
  const { editor, enabled, labels, containerRef } = options;

  const query = useTriggerQuery(editor, enabled, ":");
  const queryText = query?.query ?? "";
  const hasQuery = query !== null;

  const entries = React.useMemo(() => (hasQuery ? filterEmoji(queryText) : []), [hasQuery, queryText]);

  const rows = React.useMemo<readonly SuggestionRow[]>(
    () =>
      entries.map((entry) => ({
        id: entry.char,
        label: entry.name,
        // Not `aria-hidden`: the character IS the row's subject, and the name beside it is a
        // description of it rather than a replacement (AGENTS §4 · Slots — a slot never hides the
        // node it was given).
        leading: <span className={EMOJI_GLYPH}>{entry.char}</span>,
      })),
    [entries]
  );

  const byId = React.useMemo(() => new Map<string, EmojiEntry>(entries.map((entry) => [entry.char, entry])), [entries]);

  const onCommit = React.useCallback(
    (row: SuggestionRow, instance: Editor) => {
      const entry = byId.get(row.id);
      if (!entry) return;
      // The trailing space is the same decision `insertMention` records: it separates the inserted
      // character from whatever is typed next, and stops a following `:` reading as a fresh trigger
      // glued to the emoji.
      instance.chain().focus().insertContent(`${entry.char} `).run();
    },
    [byId]
  );

  /** Past the floor the surface owes an answer; below it, it owes silence — see the file header. The
   *  `.trim()` matches `filterEmoji`'s own, so the two cannot disagree about what "two characters"
   *  means for a query that ends in the space the trigger now allows. */
  const searchable = queryText.trim().length >= EMOJI_MIN_QUERY;

  return useSuggestionMenu({
    editor,
    enabled,
    trigger: ":",
    query,
    rows,
    containerRef,
    emptyMessage: searchable ? labels.emojiEmpty : undefined,
    ariaLabel: labels.emojiMenu,
    onCommit,
  });
}
