/**
 * The measure cap for a block's `description` prose. ONE constant, because the four blocks that
 * render a sub-line are the same kind of text and must not disagree.
 *
 * It exists because the cap used to live on the PAGE COLUMN (`layout/Shell.tsx`), not on the prose —
 * and that column is `max-w-[1600px]` on the 12 `wide` pages. `wide` is a claim about the DATA (a
 * table, a chart, an icon grid genuinely needs the room); the prose beside it still wants a readable
 * line. One prop was deciding both, so opting a page into `wide` silently pushed its sub-lines from
 * ~121 characters per line to ~222, against a readable measure of 45–90. `PageHeader` was the only
 * block that capped itself (`max-w-2xl`) — evidence someone hit this once and fixed it locally
 * instead of here.
 *
 * `max-w-prose` is 65ch, so it tracks the font size rather than pinning a px width that would be
 * wrong at a different step.
 */
export const PROSE = "max-w-prose";
