/**
 * The editor CHROME ProseMirror expects us to paint — and nothing else.
 *
 * **The document's own typography is NOT here any more; it is `@utility jz-prose` in `theme.css`.**
 * Read that block before adding anything to this file. The split is not organisational: every rule
 * that used to live here was prefixed `[&_.ProseMirror_…]`, so it could only ever paint inside a live
 * `EditorView` — which meant a saved document rendered by anything else came out completely unstyled,
 * silently. Phase 7 moved the typography to a class that paints in any tree, in any stack, with no
 * JavaScript, and the editor now WEARS that same class so the two cannot drift.
 *
 * **What stays here is what only an editor can show:** the caret, the placeholder, the gapcursor, the
 * blurred-selection and find-match decorations, and every `.ProseMirror-selectednode` state. A
 * selected node is a thing you can only select in an editor; painting it in a renderer would describe
 * a state the reader can never reach. The editable BOX (`PROSE_PAD`, `PROSE_MIN_H`) stays too — that
 * is the control's geometry, not the document's.
 *
 * **Every class here is written out as a complete literal.** Tailwind scans source TEXT, so an
 * arbitrary variant assembled from fragments (`` `[&_.ProseMirror_${tag}]:...` ``) compiles to
 * nothing at all — silently, with no build error and no styling. That is the same failure
 * `src/lib/rule.ts` guards with a test, and the reason this file is one long string per concern
 * rather than a clever generator.
 *
 * **Colour comes from semantic roles only** (AGENTS §7), and the two families do NOT interchange:
 * `text-*` is TYPE — the prose, the headings, the placeholder — and `fg-*` is NON-TEXT FOREGROUND,
 * which is why the caret and the gapcursor below use `fg-*`. They carry the same value in light and
 * DIVERGE in dark, so a mis-filed site is invisible in the light baseline and wrong in the dark one.
 */
import { BLURRED_SELECTION_CLASS } from "./extensions";

import type { ControlSize } from "../field/control-size";

/**
 * The editable surface itself.
 *
 * `outline-none` because the focus ring belongs to the FRAME (the box the user sees), not to the
 * contenteditable inside it — a ring on both draws two rings.
 */
const SURFACE = "[&_.ProseMirror]:outline-none [&_.ProseMirror]:whitespace-pre-wrap [&_.ProseMirror]:break-words";

/**
 * The placeholder.
 *
 * **`pointer-events-none` is load-bearing, not tidiness:** the hint is an absolutely-positioned
 * `::before`, so without it the pseudo-element sits over the empty line and SWALLOWS the click that
 * would place the caret — an empty editor you cannot click into, which is the worst possible first
 * impression and looks like the editor is broken rather than styled.
 *
 * `is-empty` + `is-editor-empty` are the Placeholder extension's own classes.
 */
const PLACEHOLDER =
  "[&_.ProseMirror_.is-editor-empty:first-child::before]:pointer-events-none [&_.ProseMirror_.is-editor-empty:first-child::before]:float-left [&_.ProseMirror_.is-editor-empty:first-child::before]:h-0 [&_.ProseMirror_.is-editor-empty:first-child::before]:text-quaternary [&_.ProseMirror_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]";

/**
 * The gapcursor — the caret shown beside a block node that has no text position of its own.
 *
 * **The extension is free; this paint is not.** StarterKit enables `gapcursor` by default, but the
 * visible caret comes from `prosemirror-gapcursor/style/gapcursor.css`, which we deliberately do NOT
 * import — the same rule `date-picker/day-picker.tsx` records for react-day-picker's stylesheet ("the
 * stylesheet is never imported"; an unstyled key must render unstyled rather than wrongly styled).
 * Without these rules the gap SELECTION works and is completely invisible, which reads as "clicking
 * beside the image does nothing".
 *
 * ProseMirror renders the gapcursor as a `<div class="ProseMirror-gapcursor">` containing nothing; the
 * caret is its `::after`.
 *
 * **It does not blink, deliberately.** ProseMirror's own stylesheet animates it, and the first draft
 * of this file reached for `animate-caret-blink` — a class that **does not exist in this repo**. That
 * is the worst kind of mistake to make in a class string: a class naming a non-existent utility is
 * *invisible* — no warning, no error, no gate — it simply renders nothing
 * (`~/.claude/.../class-naming-a-nonexistent-token-is-invisible.md`). Rather than mint a keyframe
 * token for one 2px bar, it is a static brand-coloured bar: unmistakably a caret position, and honest.
 * Revisit in phase 3, which is when block nodes (tables, images) actually exercise it.
 */
const GAPCURSOR =
  "[&_.ProseMirror-gapcursor]:pointer-events-none [&_.ProseMirror-gapcursor]:relative [&_.ProseMirror-gapcursor]:block [&_.ProseMirror-gapcursor]:text-fg-brand-secondary [&_.ProseMirror-gapcursor]:after:absolute [&_.ProseMirror-gapcursor]:after:top-[-2px] [&_.ProseMirror-gapcursor]:after:block [&_.ProseMirror-gapcursor]:after:h-[1.2em] [&_.ProseMirror-gapcursor]:after:w-0.5 [&_.ProseMirror-gapcursor]:after:bg-current [&_.ProseMirror-gapcursor]:after:content-['']";

/**
 * The selection that stays visible while the editor is blurred — painted by the `Selection`
 * extension's class, which is what lets a user see what they are formatting from inside the link
 * popover.
 *
 * **Written out as a LITERAL, not interpolated from {@link BLURRED_SELECTION_CLASS}.** The first draft
 * built it with a template literal, which is precisely the failure this file's header warns about:
 * Tailwind scans source text, so `` `[&_.${CONST}]:bg-brand-primary` `` compiles to nothing at all.
 * The two must agree, so `prose.test.ts` asserts it rather than trusting the comment.
 *
 * `bg-brand-primary` rather than the native `::selection` blue: the extension clears the native
 * selection on blur precisely so the two do not overlap, so this IS the selection at that moment and
 * it should look like the library.
 */
const BLURRED_SELECTION = "[&_.jz-rte-selection]:bg-brand-primary [&_.jz-rte-selection]:text-primary";

/**
 * The find & replace highlight.
 *
 * Two weights, because "every match" and "the one you are on" are different questions and a single
 * colour answers neither: with one weight the arrows appear to do nothing. The quiet one is the
 * warning wash (a found-but-not-current hit is an annotation, not a state), the current one is the
 * brand fill with `fg-white` text — the same pairing `bg-brand-solid` carries everywhere else, which
 * is what keeps the contrast honest in both themes rather than depending on the text underneath it.
 *
 * Painted here rather than by the decoration itself for the reason `BLURRED_SELECTION` records: a
 * ProseMirror `Decoration` takes a plain class string, so the class is a real name and its rules live
 * beside the rest of the document's paint.
 */
const FIND_MATCH = [
  "[&_.jz-rte-match]:rounded-xs [&_.jz-rte-match]:bg-warning-primary [&_.jz-rte-match]:text-primary",
  "[&_.jz-rte-match-current]:bg-brand-solid [&_.jz-rte-match-current]:text-fg-white",
].join(" ");

/**
 * The states that exist ONLY in an editor — a node you have selected.
 *
 * These are the four rules that did NOT move to `@utility jz-prose` with the rest of the document's
 * paint, and the test for membership is exactly that: `ProseMirror-selectednode` is a class the engine
 * puts on a node while the user has it selected, and `selectedCell` is what `prosemirror-tables` marks
 * a multi-cell selection with. A reader of a stored document can never reach either state, so painting
 * them in the renderer would be describing something that cannot happen.
 *
 * An atom has no text selection to paint, so its selected state is a real ring — the same answer for
 * the image, the mention and the rule. `prosemirror-tables` ships no stylesheet we import, so without
 * the last rule selecting cells to merge shows nothing at all.
 *
 * **The cell overlay is TRANSLUCENT, and that is not polish.** An absolutely-positioned `::after` on
 * a `position: relative` cell paints ABOVE the cell's content, so an opaque fill there is a sheet
 * over the text: it shipped as `bg-brand-primary` (`brand-50`, no alpha) and a selected row rendered
 * with its words, its collapsed borders and a `<th>`'s own band all hidden underneath it. Upstream
 * `prosemirror-tables` paints the same overlay at `rgba(200,200,255,.4)` for exactly this reason.
 * Painting the CELL's background instead would sit behind the text, but it would have to out-specify
 * `jz-prose`'s `table th` band and would take the borders' paint with it — the overlay is the shape
 * that leaves both alone.
 *
 * **`bg-brand-solid` and not `bg-brand-primary`, because ONE alpha has to serve both themes.** The
 * wash role flips ramp ends between them (`brand-50` ⇄ `brand-950`), so any fixed opacity reads as
 * two different weights; `--color-bg-brand-solid` is `brand-600` in light AND dark (`theme.css` only
 * redefines its `_hover` in the dark block), so the tint is the same colour at the same strength over
 * whatever the cell already is.
 *
 * **`/25` is MEASURED, not picked.** Composited in Chromium against the real surface (canvas
 * source-over, i.e. the browser's own arithmetic) across `.15`/`.2`/`.25`/`.3`:
 *
 * | α    | light             | dark              |
 * | ---- | ----------------- | ----------------- |
 * | .15  | `#ece6f9` · 1.22× | `#1b1528` · 1.12× |
 * | .25  | `#dfd5f5` · 1.40× | `#271d3d` · 1.25× |
 * | .30  | `#d8ccf4` · 1.51× | `#2c2048` · 1.33× |
 *
 * (× is the tinted cell against the idle one.) The floor is the DARK column: `bg-selected`, the
 * library's own neutral selected wash, lands near 1.05× and a hover is quieter still, so anything
 * under ~1.2 there reads as a hover rather than a selection. The ceiling is legibility, and it never
 * binds — `text-primary` through the tint measures 12.8:1 light / 15.1:1 dark, both far above AA, and
 * the cell borders keep their own separation (1.23× / 1.33× against the tint they sit under).
 */
const SELECTED_NODE = [
  /* **The rule's selected state is a RING WITH CLEARANCE, and it must not touch `--rule`.**
   *
   * Two wrong answers shipped here before this one, and each was right about the previous one's bug:
   *
   * 1. `border-brand` — worked only while the `<hr>` was a 1px BORDER. Once `jz-prose` paints it from
   *    the house rule vocabulary (a `background-image`, because a border cannot carry a texture) a
   *    border colour paints nothing at all, at any texture.
   * 2. `[--rule:var(--color-border-brand)]` — reached every texture and weight at once, since they
   *    all read `--rule`. But a rule's colour is now a thing the author SETS, and this overwrote it:
   *    the divider strip's colour surface hands you a palette, and the rule it is pointing at stayed
   *    brand purple for as long as it was selected, i.e. for the whole time you were choosing. You
   *    could only see the colour you had picked by clicking away from the rule. A selection mark that
   *    hides the one property being edited is not a selection mark.
   *
   * So the mark moves OFF the ink. `outline-offset-2` is what makes that possible on a 1px box: a
   * ring hugs the hairline, and a 2px ring around a 1px line is a 5px band whose middle stripe — the
   * actual rule — is swamped by it. The offset leaves the rule reading as itself with a brand box
   * around it, which is also what the image and the mention get, and what the comment above this
   * table has claimed all along.
   *
   * **`outline-solid` is load-bearing, not noise.** Tailwind v4 paints an outline WIDTH through
   * `--tw-outline-style`, so a width and an offset with no style resolve against `none` and draw
   * NOTHING — the defect that once left every toolbar button here with no visible focus ring. */
  "[&_.ProseMirror_hr.ProseMirror-selectednode]:outline-solid [&_.ProseMirror_hr.ProseMirror-selectednode]:outline-2 [&_.ProseMirror_hr.ProseMirror-selectednode]:outline-offset-2 [&_.ProseMirror_hr.ProseMirror-selectednode]:outline-focus-ring",
  "[&_.ProseMirror_img.ProseMirror-selectednode]:ring-2 [&_.ProseMirror_img.ProseMirror-selectednode]:ring-focus-ring",
  "[&_.ProseMirror_[data-mention].ProseMirror-selectednode]:ring-2 [&_.ProseMirror_[data-mention].ProseMirror-selectednode]:ring-focus-ring",
  "[&_.ProseMirror_table_.selectedCell]:relative [&_.ProseMirror_table_.selectedCell]:after:pointer-events-none [&_.ProseMirror_table_.selectedCell]:after:absolute [&_.ProseMirror_table_.selectedCell]:after:inset-0 [&_.ProseMirror_table_.selectedCell]:after:bg-brand-solid/25 [&_.ProseMirror_table_.selectedCell]:after:content-['']",
].join(" ");

/**
 * How an ordered list COUNTS. A closed set, so a named union whose member owns every behaviour
 * derived from it (AGENTS §4) — there is one table below and nothing re-derives a second answer.
 */
export type RichTextNumbering = "decimal" | "outline";

/**
 * The marker for each member — the ONE table. Both members are now `@utility` names in `theme.css`
 * rather than class strings, because both have to paint under `jz-prose` in a stack with no editor.
 *
 * `decimal` is a native `<ol>` marker, and a native marker only ever counts its OWN list: nest one and
 * it restarts at `1.`, which is what `indent` inside a numbered list has always produced. That is the
 * correct default (it is what every other renderer of the stored HTML will show), and this string is
 * the same declaration that used to sit inline here, so nothing moves by default.
 *
 * `outline` is the `1.` / `1.1.` / `1.1.1.` form, and it is a COUNTER rather than a list-style —
 * `counters()` walks the whole nesting chain, which no `list-style-type` can express. The recipe is
 * `@utility jz-prose-outline` in `theme.css`, for the reason written there: a CSS counter is not a
 * value Tailwind has a utility for.
 *
 * **The document is untouched either way.** Both members paint the same `<ol><li>` tree, so `value`,
 * copy/paste and anything else that reads the HTML are identical — a reader that does not ship this
 * CSS sees plain restarting decimals. Numbering here is a rendering decision, never a content one,
 * which is also why it is not a toolbar tool.
 */
export const PROSE_NUMBERING: Record<RichTextNumbering, string> = {
  decimal: "jz-prose-decimal",
  outline: "jz-prose-outline",
};

/** Vertical rhythm of the editable box, by control size. The editor is a BOX control like
 *  `Textarea`, so it takes Textarea's padding step rather than a bar control's — see
 *  `field/control-size.ts`. */
export const PROSE_PAD: Record<ControlSize, string> = {
  sm: "px-3 py-3",
  md: "px-3.5 py-3",
  lg: "px-4 py-3",
};

/** The minimum editable height, by size. A rich text box that opens one line tall reads as an input
 *  and invites a sentence; these are the same 3/4/5-row steps `Textarea` uses, resolved to a height
 *  because the content here is not rows of a fixed line-height. */
export const PROSE_MIN_H: Record<ControlSize, string> = {
  sm: "[&_.ProseMirror]:min-h-20",
  md: "[&_.ProseMirror]:min-h-28",
  lg: "[&_.ProseMirror]:min-h-36",
};

/** Everything that does not vary by size.
 *
 *  `caret-text-primary` is the shipped idiom for a text caret — `VerificationCodeInput.tsx:199` uses
 *  exactly that spelling, and its note records why `caret-*` is load-bearing there. A caret is TYPE,
 *  so it takes a `text-*` role and not an `fg-*` one (AGENTS §7: the two families carry the same value
 *  in light and diverge in dark, so getting this wrong is invisible in one baseline and wrong in the
 *  other). */
export const PROSE = ["jz-prose", SURFACE, PLACEHOLDER, GAPCURSOR, BLURRED_SELECTION, FIND_MATCH, SELECTED_NODE, "caret-text-primary"].join(" ");
