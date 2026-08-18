/**
 * **Find & replace — the search half, which is a DECORATION and not a document change.**
 *
 * The distinction is the whole design. A match is not content: it is a highlight over content the user
 * has not agreed to alter. Implemented with marks — the obvious first idea — searching a document
 * would dirty it, push an entry onto the undo stack, and emit a new `value` through `onChange` for
 * every keystroke in the search field. As decorations it does none of those: the overlay lives in the
 * view, never in the document, so a search leaves `value` byte-identical.
 *
 * **Matching is done per TEXT BLOCK, not per text node**, and that is load-bearing. A paragraph's text
 * is split into several nodes wherever a mark starts or ends, so `wo<strong>rd</strong>` is two nodes —
 * and a per-node search cannot find `word` in it at all. `textBetween` flattens the block and inline
 * atoms stand in as one character each (`￼`), which keeps the offset arithmetic exact: inside a
 * textblock at `pos`, content offset `i` is document position `pos + 1 + i`, because every inline child
 * contributes exactly as many positions as it contributes characters.
 *
 * What it deliberately does NOT do: regular expressions, whole-word matching, and matching ACROSS
 * blocks. The first two are a second search grammar to specify and test; the third cannot be replaced
 * safely (a replacement spanning a paragraph boundary has to invent structure). Case sensitivity is
 * offered because it is the one option people reach for constantly.
 */
import { Decoration, DecorationSet, Extension, Plugin, PluginKey } from "./engine";

import type { Editor, EditorState, ProseMirrorNode } from "./engine";

/** One match, in document positions. */
export interface FindMatch {
  from: number;
  to: number;
}

/** What the plugin holds. `index` is the CURRENT match — the one Enter replaces and the arrows walk. */
export interface FindState {
  term: string;
  caseSensitive: boolean;
  matches: readonly FindMatch[];
  index: number;
}

const EMPTY_STATE: FindState = { term: "", caseSensitive: false, matches: [], index: 0 };

/** The class every match wears, and the one the current match wears on top of it. Real class names
 *  rather than Tailwind arbitrary variants because a `Decoration` takes a plain string; the rules they
 *  name are authored beside the prose styles (`PROSE` in `prose.ts`), the same arrangement the blurred
 *  `Selection` decoration already uses. */
export const FIND_MATCH_CLASS = "jz-rte-match";
export const FIND_CURRENT_CLASS = "jz-rte-match-current";

/**
 * Every match of `term` in `doc`.
 *
 * Returned in document order, which is what makes "next" and "previous" a simple index walk, and what
 * lets `replaceAll` run BACKWARDS — replacing from the last match to the first is the only order in
 * which earlier positions stay valid.
 */
export function findMatches(doc: ProseMirrorNode, term: string, caseSensitive: boolean): readonly FindMatch[] {
  if (term.length === 0) return [];
  const matches: FindMatch[] = [];
  const needle = caseSensitive ? term : term.toLowerCase();

  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    // `￼` (OBJECT REPLACEMENT CHARACTER) for inline atoms — one character for one position, which is
    // what keeps the offsets below exact. The same stand-in `suggestion.ts` uses, for the same reason.
    const raw = node.textBetween(0, node.content.size, undefined, "￼");
    const haystack = caseSensitive ? raw : raw.toLowerCase();
    let at = haystack.indexOf(needle);
    while (at !== -1) {
      matches.push({ from: pos + 1 + at, to: pos + 1 + at + term.length });
      // `+ term.length`, so overlapping matches are not reported: searching `aa` in `aaa` finds one,
      // which is what a replace-all must see or it would corrupt the text it just wrote.
      at = haystack.indexOf(needle, at + term.length);
    }
    // A textblock has no textblock inside it, so there is nothing below this to search.
    return false;
  });

  return matches;
}

/* ------------------------------------------------------------------ the plugin */

export const FIND_PLUGIN_KEY = new PluginKey<FindState>("jzFindReplace");

/** Keep the current index inside the match list — after an edit removes matches, after a term change,
 *  and when walking off either end (which WRAPS, because a search that stops at the bottom makes the
 *  user scroll back up to keep going). */
function clampIndex(index: number, count: number): number {
  if (count === 0) return 0;
  return ((index % count) + count) % count;
}

/** Built where the doc is in hand, which is the plugin's `decorations` prop — and the only place that
 *  knows the two class names. */
function decorationsFor(doc: ProseMirrorNode, state: FindState): DecorationSet {
  if (state.matches.length === 0) return DecorationSet.empty;
  return DecorationSet.create(
    doc,
    state.matches.map((match, position) =>
      Decoration.inline(match.from, match.to, {
        class: position === state.index ? `${FIND_MATCH_CLASS} ${FIND_CURRENT_CLASS}` : FIND_MATCH_CLASS,
      })
    )
  );
}

/**
 * The extension.
 *
 * Always mounted, like `Mention` and `Placeholder`: the extension set's LENGTH must not change with a
 * prop (invariant 5), and a plugin holding an empty term costs one `if` per transaction.
 *
 * **Matches are recomputed on every doc change**, not mapped through the transaction. Mapping is
 * cheaper and wrong: an edit inside a match can destroy it, and an edit anywhere can CREATE one, so a
 * mapped set drifts from the document the moment the user types. The recompute is one pass over the
 * text blocks with an `indexOf` per block, which is not the expensive part of a keystroke.
 */
export const FindReplace = Extension.create({
  name: "jzFindReplace",

  addProseMirrorPlugins() {
    return [
      new Plugin<FindState>({
        key: FIND_PLUGIN_KEY,
        state: {
          init: () => EMPTY_STATE,
          apply(transaction, value, _oldState, newState) {
            const meta = transaction.getMeta(FIND_PLUGIN_KEY) as Partial<FindState> | undefined;
            if (!meta && !transaction.docChanged) return value;
            const term = meta?.term ?? value.term;
            const caseSensitive = meta?.caseSensitive ?? value.caseSensitive;
            const matches =
              meta?.term === undefined && meta?.caseSensitive === undefined && !transaction.docChanged
                ? value.matches
                : findMatches(newState.doc, term, caseSensitive);
            return { term, caseSensitive, matches, index: clampIndex(meta?.index ?? value.index, matches.length) };
          },
        },
        props: {
          decorations(state: EditorState) {
            const found = FIND_PLUGIN_KEY.getState(state);
            return found ? decorationsFor(state.doc, found) : DecorationSet.empty;
          },
        },
      }),
    ];
  },
});

/* ------------------------------------------------------------------ the commands */

/** Read the current search state — `null` only if the extension is somehow absent. */
export function readFindState(editor: Editor): FindState {
  return FIND_PLUGIN_KEY.getState(editor.state) ?? EMPTY_STATE;
}

/** Push a new term / option into the plugin. A meta transaction, so it is not an edit: `docChanged` is
 *  false, the undo stack is untouched and `onChange` never fires. */
export function setFindTerm(editor: Editor, term: string, caseSensitive: boolean): void {
  const transaction = editor.state.tr.setMeta(FIND_PLUGIN_KEY, { term, caseSensitive, index: 0 });
  editor.view.dispatch(transaction);
}

/**
 * Walk to another match and put the caret on it.
 *
 * The selection move is what scrolls the match into view — ProseMirror's own `scrollIntoView` on a
 * selection is the only thing here that knows the editor is its own scroller. It is a real
 * transaction, but a selection-only one, so it still changes no content.
 */
export function stepFindMatch(editor: Editor, delta: number): void {
  const state = readFindState(editor);
  if (state.matches.length === 0) return;
  const index = clampIndex(state.index + delta, state.matches.length);
  const match = state.matches[index];
  if (!match) return;
  const transaction = editor.state.tr.setMeta(FIND_PLUGIN_KEY, { index });
  editor.view.dispatch(transaction);
  editor.chain().setTextSelection({ from: match.from, to: match.to }).scrollIntoView().run();
}

/** Replace the current match, then leave the index where it is — which now points at what WAS the next
 *  match, so pressing Replace repeatedly walks forward without the user touching the arrows. */
export function replaceCurrent(editor: Editor, replacement: string): void {
  const state = readFindState(editor);
  const match = state.matches[state.index];
  if (!match) return;
  // `insertText`, never `insertContent`: a replacement is TEXT the user typed into a field, and
  // `insertContent` would parse `<b>` in it as markup. That is the same distinction `value` draws —
  // markup is the caller's channel, a form field is not.
  editor.view.dispatch(editor.state.tr.insertText(replacement, match.from, match.to));
}

/**
 * Replace every match, in ONE transaction.
 *
 * Two things make it correct. **Backwards**, so that replacing a match never shifts the positions of
 * the matches still to come — forwards, every replacement whose text differs in length invalidates
 * every position after it. And **one transaction**, so the whole thing is a single undo step: a user
 * who replaces 200 occurrences and regrets it presses ⌘Z once, not 200 times.
 */
export function replaceAllMatches(editor: Editor, replacement: string): void {
  const state = readFindState(editor);
  if (state.matches.length === 0) return;
  const transaction = editor.state.tr;
  for (let index = state.matches.length - 1; index >= 0; index -= 1) {
    const match = state.matches[index];
    if (!match) continue;
    transaction.insertText(replacement, match.from, match.to);
  }
  editor.view.dispatch(transaction);
}
