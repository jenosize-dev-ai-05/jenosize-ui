/**
 * **The trigger-query read — the half of a suggestion surface that is a pure function.**
 *
 * Phase 4 shipped this logic once, inside `slash.ts`, for `/`. Phase 5 needs it three times (`/`
 * commands, `@` mentions, `:` emoji) and the rules are identical in every one of them: a trigger
 * character only counts at a word boundary, never inside a code block, never during a composition,
 * never across a selection. So the read moved here and takes the character as a parameter, rather
 * than being copied twice with two chances to drift.
 *
 * Same posture as `sync.ts` and the file this was lifted from: *an invariant that lives inside a
 * `useEffect` is hopeful; an invariant that is a pure function is assertable.* Every rule below is a
 * named case in `suggestion.test.ts`.
 */
import type { Editor } from "./engine";

/** The characters a suggestion surface may open on. A closed set, not a `string`: each member owns a
 *  compiled pattern in {@link TRIGGER_PATTERN} and a surface that reads it, so an open type would let
 *  a caller name a trigger nothing answers to (AGENTS §4). */
export type SuggestionTrigger = "/" | "@" | ":";

/** A live `<trigger>query` in the document. */
export interface TriggerQuery {
  /** Position of the trigger character itself — where the surface anchors, and where the replacement
   *  starts. */
  from: number;
  /** The caret — the end of the text the chosen row replaces. */
  to: number;
  /** What has been typed after the trigger, without it. */
  query: string;
}

/**
 * How long a query may get before the surface gives up.
 *
 * Not a performance bound — a filter over a few hundred rows costs nothing. It is what stops a menu
 * from hanging over a document while someone types `/usr/local/bin`, an email address or a time: past
 * this many characters with no space, the trigger was almost certainly part of the prose, and a
 * surface that refuses to leave is worse than one that never opened.
 */
const MAX_QUERY = 24;

/**
 * One compiled pattern per trigger, built once.
 *
 * Written out per member rather than assembled from a template, for the same reason `prose.ts` writes
 * its class strings out in full: a value built at call time is a value nothing can read statically.
 * Here the cost of getting it wrong is smaller but the shape is worth keeping — and a `Record` over
 * the union is EXHAUSTIVE, so a fourth trigger fails to compile until it brings its pattern.
 *
 * Each one says the same three things: the trigger opens a token (start of block or after whitespace),
 * the query runs to the caret, and the query may not contain the trigger again. That last clause is
 * what keeps `and/or`, `user@host.com` and `12:30` out of the menu.
 *
 * **`:` is the one that admits a single interior SPACE, and that is a fix rather than a looseness.**
 * Every emoji in the curated set is NAMED in two or three words — "party popper", "thinking face",
 * "red heart" — and the menu shows those names, so refusing a space meant the surface advertised a
 * search term it could not accept: typing `:smiling face` closed the menu on the space bar and no
 * amount of continuing brought it back. One space, and the query must still OPEN with a non-space, so
 * `foo : bar` (a colon with nothing attached) still matches nothing and `12:30` still cannot match at
 * all — the colon there is not at a word boundary. Two spaces end it, which is what stops a menu
 * hanging over a sentence.
 *
 * The `+` on that first group is load-bearing with it: a bare `:` no longer produces an EMPTY query,
 * so "the user typed a colon" and "the user is searching" are different states — see
 * `EmojiMenu`, whose empty-result row must appear for the second and never for the first.
 */
const TRIGGER_PATTERN: Record<SuggestionTrigger, RegExp> = {
  "/": /(?:^|\s)\/([^\s/]*)$/,
  "@": /(?:^|\s)@([^\s@]*)$/,
  // The second word may be EMPTY (`[^\s:]*`, not `+`), so the space bar itself does not close the
  // surface for one keystroke and then reopen it on the next letter — a one-frame blink is the same
  // complaint as the vanishing this whole change is about. A SECOND space still ends the query,
  // because the group runs once and cannot hold one.
  ":": /(?:^|\s):([^\s:]+(?: [^\s:]*)?)$/,
};

/**
 * The `<trigger>query` under the caret, or `null`.
 *
 * Six reasons it is `null`, each one a case in the tests:
 *
 * 1. **A selection.** A suggestion surface replaces text at a caret; with a range selected the same
 *    keystroke is a replacement, and there is nothing to filter against.
 * 2. **A composition is open.** Guarded on `view.composing` exactly as `sync.ts` guards its writes — a
 *    Thai or Japanese IME buffer contains characters the user has not committed, and popping a menu
 *    over it (or worse, letting Enter be stolen by the menu) breaks the input method itself. This is
 *    the same rule, applied to a second family of surfaces.
 * 3. **A code block.** Every one of these characters is punctuation there, not a command — and it is
 *    the one place a user is most likely to type paths, decorators and time literals.
 * 4. **The block cannot hold text** (an image, a horizontal rule).
 * 5. **No trigger at a word boundary before the caret** — see {@link TRIGGER_PATTERN}.
 * 6. **The query got too long** — see {@link MAX_QUERY}.
 */
export function readTriggerQuery(editor: Editor, trigger: SuggestionTrigger): TriggerQuery | null {
  if (editor.isDestroyed) return null;
  const { selection } = editor.state;
  if (!selection.empty) return null;
  // Safe before the view is mounted: Tiptap's `view` getter falls back to a proxy that stubs
  // `composing: false` (and throws only for the properties it does not stub — `coordsAtPos` is one,
  // which is why `anchors.ts` catches). So this reads correctly in a headless test too.
  if (editor.view.composing) return null;

  const { $from } = selection;
  const parent = $from.parent;
  if (!parent.isTextblock) return null;
  if (parent.type.spec.code === true) return null;

  // The block's text up to the caret. `￼` (OBJECT REPLACEMENT CHARACTER) stands in for inline atoms so
  // that an image or a mention counts as one non-space character rather than collapsing to nothing —
  // which would make `x@` look like `@` at the start of the block.
  const before = parent.textBetween(0, $from.parentOffset, undefined, "￼");
  const match = TRIGGER_PATTERN[trigger].exec(before);
  if (!match) return null;

  const query = match[1] ?? "";
  if (query.length > MAX_QUERY) return null;
  // `+ 1` for the trigger itself; the caret is at the end of the query by construction.
  return { from: $from.pos - query.length - 1, to: $from.pos, query };
}

/** Shallow, over the three primitives — a fresh object every transaction otherwise re-renders a
 *  surface on keystrokes that did not change what it shows. */
export function triggerQueriesEqual(a: TriggerQuery | null, b: TriggerQuery | null): boolean {
  if (a === null || b === null) return a === b;
  return a.from === b.from && a.to === b.to && a.query === b.query;
}
