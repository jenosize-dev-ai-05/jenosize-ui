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
 * **The table has TWO selection marks, and neither is the flat wash it shipped with.**
 *
 * 1. **The caret's cell wears a ring** (`jz-rte-cell-active`, from `table-selection.ts`). It had no mark
 *    at all, which was a correctness gap rather than a cosmetic one: every table op is relative to that
 *    cell — *Add row above* means above THAT row — so the menu that runs them pointed at a cell the user
 *    could only infer from a caret. A `ring` is a `box-shadow`, so it paints above the cell's own fill
 *    and BELOW its content: it marks the cell without touching a word of it.
 * 2. **A selected RECTANGLE wears one 1px ring around the whole range**, painted from the four edge
 *    classes the same plugin publishes — on an overlay expanded by 1px, so the line lands on the
 *    table's own hairline exactly as the caret ring does — plus a whisper of tint inside it. `prosemirror-tables` marks every cell
 *    of the selection with one flat `selectedCell` and nothing else, so a ring drawn per cell would draw
 *    the interior grid lines too and read as N boxes rather than one range.
 *
 * **The wash is `bg-selected` — the library's OWN selected wash, not a brand tint of its own.** It was
 * `bg-brand-solid/25`, then `/10`, and both were the same mistake at two strengths: a brand-coloured
 * sheet over a cell whose FILL the author chose shifts that colour's HUE, which is the complaint that
 * started this. A neutral wash cannot — it moves lightness only. Measured in Chromium against the real
 * surface (canvas source-over, i.e. the browser's own arithmetic), a red-filled cell under each:
 *
 * | wash                 | red cell, light      | selected cell, light | selected cell, dark  |
 * | -------------------- | -------------------- | -------------------- | -------------------- |
 * | `bg-brand-solid/10`  | `#fef2f2` → `#f1e2ef`| `#f2eefb` (0.87×)    | `#16121f` (2.31×)    |
 * | **`bg-selected`**    | `#fef2f2` → `#f7ebeb`| `#f8f8f8` (0.94×)    | `#1b1b1b` (3.61×)    |
 *
 * The brand wash pulls a red cell towards purple; `bg-selected` leaves it red. And it is a DECLARED
 * role rather than an alpha spelled at the call site, which is the difference between a number that was
 * measured once and one the contrast gate keeps measuring: `check-contrast.mjs` can only take a row
 * whose both sides are real tokens, and the ring-on-wash pair is now one of its rows.
 *
 * `text-primary` reads 16.88:1 light / 16.5:1 dark through it, and the perimeter ring measures 4.67:1 /
 * 3.47:1 against it — both clear of §1.4.11's 3:1 for a non-text mark, which `focus-ring` was not
 * (2.91:1 against the old wash).
 *
 * **It is still an `::after`, not a `background-color`, and that is load-bearing twice over.** An opaque
 * fill over the content is a sheet over the text (it shipped that way once: a selected row rendered with
 * its words, its collapsed borders and a `<th>`'s band all hidden). And painting the CELL's background
 * instead would have to out-order `jz-prose`'s header band, its zebra stripe and the `.jz-cell` fill
 * readers — every one of them `:where()` at specificity 0, where source order is the only tie-break
 * (`theme.css`). An overlay competes with none of them.
 *
 * **`bg-brand-solid` and not `bg-brand-primary`, because ONE alpha has to serve both themes.** The wash
 * role flips ramp ends between them (`brand-50` ⇄ `brand-950`), so any fixed opacity reads as two
 * different weights; `--color-bg-brand-solid` is `brand-600` in light AND dark (`theme.css` only
 * redefines its `_hover` in the dark block), so the tint is the same colour at the same strength over
 * whatever the cell already is.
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
  /* The caret's cell — **an outline pulled back ONTO the cell's own hairline, not a ring beside it.**
     A `ring` is a `box-shadow`, and a box-shadow can only sit inside or outside the border box: at
     `ring-2 ring-inset` (the first version) the cell wore a 2px brand bar with the table's grey 1px
     line still drawn beside it, which reads as two borders arguing rather than as one cell being
     marked. An `outline` paints ABOVE the border, and a NEGATIVE offset moves it back over the border
     box — so `-outline-offset-1` puts a 1px brand line exactly where the grey one is and covers it.
     One line, the cell's own, in the mark's colour.

     `outline-solid` is load-bearing, not noise: Tailwind v4 paints an outline WIDTH through
     `--tw-outline-style`, so a width and an offset with no style resolve against `none` and draw
     nothing at all (the same trap that once left every toolbar button here with no focus ring). */
  "[&_.ProseMirror_table_.jz-rte-cell-active]:outline-1 [&_.ProseMirror_table_.jz-rte-cell-active]:outline-solid [&_.ProseMirror_table_.jz-rte-cell-active]:-outline-offset-1 [&_.ProseMirror_table_.jz-rte-cell-active]:outline-focus-ring",
  /* The selected rectangle, in TWO layers per cell, because the wash and the ring want opposite boxes.
   *
   * **The ring is the caret cell's trick, per side.** That mark works because an `outline` at
   * `-outline-offset-1` lands ON the cell's own hairline and covers it; a perimeter cannot use an
   * outline (there is no per-side outline), so the equivalent is an overlay whose box is EXPANDED by
   * 1px — `-inset-px` — carrying a 1px border only on the sides that are on the range's edge. Same
   * weight, same place, same result: one line, the table's own, in the mark's colour.
   *
   * Two artefacts of the first version are what this fixes, both visible only at zoom: the border sat
   * INSIDE the cell (`inset-0` ＋ `border-2`), so a 2px brand bar ran alongside the grey hairline
   * rather than over it — the same "two borders arguing" the caret ring already learned — and because
   * each cell's overlay stopped 1px short of its neighbour's, the left and right rails were
   * INTERRUPTED by a notch at every row boundary.
   *
   * **The wash stays at `inset-0`, and must not join the ring's layer.** At `-inset-px` two adjacent
   * washes overlap by 1px, and a translucent wash counted twice paints a darker line — which would
   * draw the interior grid of the selection in exactly the colour this design removed. So: `::before`
   * is the wash (no overlap), `::after` is the ring, and that order is also the paint order — the ring
   * is drawn last and is never veiled by the wash of the cell it belongs to. */
  "[&_.ProseMirror_table_.jz-rte-cell-sel]:relative",
  "[&_.ProseMirror_table_.jz-rte-cell-sel]:before:pointer-events-none [&_.ProseMirror_table_.jz-rte-cell-sel]:before:absolute [&_.ProseMirror_table_.jz-rte-cell-sel]:before:inset-0 [&_.ProseMirror_table_.jz-rte-cell-sel]:before:bg-selected [&_.ProseMirror_table_.jz-rte-cell-sel]:before:content-['']",
  "[&_.ProseMirror_table_.jz-rte-cell-sel]:after:pointer-events-none [&_.ProseMirror_table_.jz-rte-cell-sel]:after:absolute [&_.ProseMirror_table_.jz-rte-cell-sel]:after:-inset-px [&_.ProseMirror_table_.jz-rte-cell-sel]:after:border-brand-solid [&_.ProseMirror_table_.jz-rte-cell-sel]:after:content-['']",
  "[&_.ProseMirror_table_.jz-rte-cell-sel-t]:after:border-t",
  "[&_.ProseMirror_table_.jz-rte-cell-sel-r]:after:border-r",
  "[&_.ProseMirror_table_.jz-rte-cell-sel-b]:after:border-b",
  "[&_.ProseMirror_table_.jz-rte-cell-sel-l]:after:border-l",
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
