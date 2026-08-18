/**
 * **The image node's layout vocabulary — alignment and width — and every pure function over it.**
 *
 * Two attributes, both CLOSED sets, both stored as `data-*` rather than as an inline `style`. The
 * reason is not stylistic:
 *
 * 1. `sanitize.ts` allows `style` on `p` / `h1..h6` / `col` and nowhere else, so an `<img style="…">`
 *    round-trips inside the editor and then **vanishes** the first time the document is sanitized on
 *    write — the worst possible failure, because it looks correct until it is stored.
 * 2. Decision 12a in the plan rejected a stored inline literal on the harder ground that "an inline
 *    `style` beats every rule in the sheet". A closed attribute set is that argument's opposite: the
 *    stylesheet stays the only place the value is interpreted, so `@utility jz-prose` can paint a
 *    stored document with **zero JavaScript**, and an out-of-set value paints nothing and falls back
 *    to the resting state rather than to something arbitrary.
 *
 * That second point is also why the width SNAPS rather than being continuous. CSS cannot read a
 * `data-*` value into a length (`attr()` is not usable for `width` at the versions we target), so an
 * arbitrary percentage would force the inline style back in. The step is what turns the vocabulary
 * into a table the sheet can enumerate — {@link IMAGE_WIDTHS} is seventeen rules in `theme.css` and
 * nothing else.
 *
 * **Absence is the resting state for both, and that is what leaves existing documents byte-identical.**
 * No `data-align` means left; no `data-width` means the image's own size, capped by `max-width: 100%`
 * — which is NOT the same as `data-width="100"`, because that one forces the column width and so
 * upscales a small image. Both spellings are wanted; only one of them is the default.
 *
 * Pure on purpose — no React, no DOM beyond reading editor state — because the geometry is the half
 * jsdom can actually test (`getBoundingClientRect` returns all zeros there, the lesson `DragHandle.tsx`
 * already records). The measuring belongs to the caller's closures, exactly as `src/lib/drag.ts`
 * requires.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import { snapToStep } from "../../lib/drag";

import { NodeSelection } from "./engine";

import type { Editor, ProseMirrorNode } from "./engine";

/** The node type name, spelled once. */
export const IMAGE_NODE = "image";

/** The two attribute names, spelled once — `sanitize.ts`'s allowlist and `paste.ts`'s scrub read the
 *  same constants, so a rename cannot leave one of the three behind. */
export const IMAGE_ALIGN_ATTR = "data-align";
export const IMAGE_WIDTH_ATTR = "data-width";

/**
 * Where the picture hangs.
 *
 * `left` is the resting state and is stored as **absence**, the same shape `TextAlign`'s
 * `defaultAlignment: null` gives a paragraph and for the same reason: the attribute is emitted for
 * any truthy value, so a stamped default would rewrite every image in every document for no visible
 * change.
 */
export type ImageAlign = "left" | "center" | "right";

/** The stored alignments — `left` is absent, so it is not a member here. */
export const STORED_IMAGE_ALIGNS = ["center", "right"] as const;

/** Narrowest the width may go. A picture below this is a thumbnail nobody meant to make, and a floor
 *  is what stops a fast drag past the left edge from resolving to zero (`calendar/geometry.ts`'s rule:
 *  clamp once, in domain units, so nothing downstream needs a defensive `Math.min`). */
export const IMAGE_WIDTH_MIN = 20;
export const IMAGE_WIDTH_MAX = 100;
/** The snap, in percentage points. Fine enough that a drag reads as continuous, coarse enough that
 *  the whole vocabulary is seventeen CSS rules. */
export const IMAGE_WIDTH_STEP = 5;

/** Every width the sheet paints. Derived, never hand-listed — `theme.css` is generated from this set
 *  by hand today, and `image.test.ts` asserts the two agree. */
export const IMAGE_WIDTHS: readonly number[] = Array.from(
  { length: (IMAGE_WIDTH_MAX - IMAGE_WIDTH_MIN) / IMAGE_WIDTH_STEP + 1 },
  (_unused, index) => IMAGE_WIDTH_MIN + index * IMAGE_WIDTH_STEP
);

/**
 * A percentage from anywhere — a drag, a keystroke, a stored document — reduced to a member of
 * {@link IMAGE_WIDTHS}.
 *
 * Snap first, THEN clamp. The other order lets a value just below the floor snap up to it and a value
 * just above the ceiling snap past it, so the clamp would be undoing the snap's work at both ends.
 * A non-finite input resolves to the ceiling rather than to `NaN`, which would otherwise reach a
 * `data-` attribute as the literal string `"NaN"` and paint nothing.
 *
 * `floor` is {@link imageWidthFloor}'s answer for the picture being resized, and defaults to the
 * global one. It exists because a fixed floor does not merely refuse to shrink a small picture — it
 * ENLARGES it. Measured on a real 80×80 in a 796px column: one 5px nudge of the grip took it to
 * 159px, twice its natural size and visibly upscaled, with no way back.
 */
export function snapImageWidth(percent: number, floor: number = IMAGE_WIDTH_MIN): number {
  if (!Number.isFinite(percent)) return IMAGE_WIDTH_MAX;
  const snapped = snapToStep(percent, IMAGE_WIDTH_STEP);
  return Math.min(Math.max(snapped, floor), IMAGE_WIDTH_MAX);
}

/**
 * The smallest width **this** picture may be dragged to, given how wide it is naturally.
 *
 * `IMAGE_WIDTH_MIN` is a statement about deliberate sizing — "20% of the column is the smallest size
 * worth choosing" — and it is right for a photograph. It is wrong as a hard floor, because a picture
 * can already be narrower than that on its own: an 80×80 icon is 10% of a 796px column, and clamping
 * a gesture at 20% would double it on the first pixel of a drag. So the floor is whichever is
 * SMALLER, and a small picture can be grown and returned but never ballooned.
 *
 * Never below one step: a floor of 0 would let a drag resolve to nothing, and `snapToStep` on a 1%
 * picture answers 0 exactly.
 */
export function imageWidthFloor(naturalPercent: number): number {
  if (!Number.isFinite(naturalPercent) || naturalPercent <= 0) return IMAGE_WIDTH_MIN;
  return Math.max(Math.min(IMAGE_WIDTH_MIN, snapToStep(naturalPercent, IMAGE_WIDTH_STEP)), IMAGE_WIDTH_STEP);
}

/** Read an alignment off a node's attributes, resolving absence to the resting state. Anything that is
 *  not a member reads as `left` too — an unknown value paints nothing, so reporting it as itself would
 *  light a toolbar button for a state the document is not in. */
export function readImageAlign(attrs: Record<string, unknown>): ImageAlign {
  const raw = attrs.align ?? attrs[IMAGE_ALIGN_ATTR];
  return raw === "center" || raw === "right" ? raw : "left";
}

/**
 * Read a width off a node's attributes — `null` when the image has none.
 *
 * `null` is not `100`: an image with no width renders at its own size (capped by `max-width: 100%`),
 * while `100` forces the column and upscales a small picture. Collapsing them would make "reset"
 * unable to get back to the resting state.
 */
export function readImageWidth(attrs: Record<string, unknown>): number | null {
  const raw = attrs.width ?? attrs[IMAGE_WIDTH_ATTR];
  // A parsed attribute arrives as a string and a freshly-written one as whatever `updateAttributes`
  // was handed, so both spellings are read; anything else — a `null` default, an object from a broken
  // document — is absence.
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  if (raw === "") return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return null;
  return snapImageWidth(parsed);
}

/**
 * Read the two attributes off raw HTML — the schema's `parseHTML` side.
 *
 * **Normalising here is what keeps the vocabulary closed.** A document from another authoring tool can
 * carry `data-width="52"` or `data-width="999"`, and without this the value would round-trip verbatim
 * and paint nothing at all, because the stylesheet enumerates seventeen exact steps. Snapping instead
 * of dropping preserves the author's intent (52 was a request for "about half"), and the ceiling
 * catches the nonsense case. Anything that is not a number becomes absence.
 *
 * They are separate from {@link readImageWidth} on purpose even though one delegates to the other:
 * parsing is about what a DOCUMENT may say, reading is about what a NODE currently holds, and the two
 * will not stay the same function the first time a legacy spelling has to be migrated.
 */
export function parseImageAlign(raw: string | null): ImageAlign | null {
  const align = readImageAlign({ align: raw });
  // `left` is stored as absence, so parsing one back into the attribute would re-introduce exactly
  // the stamped default the resting state exists to avoid.
  return align === "left" ? null : align;
}

export function parseImageWidth(raw: string | null): number | null {
  return readImageWidth({ width: raw });
}

/** What the selection is, when it is one image. */
export interface SelectedImage {
  /** The node's own position, which is what `updateAttributes` and `view.nodeDOM` both take. */
  pos: number;
  node: ProseMirrorNode;
  align: ImageAlign;
  /** `null` while the image is at its natural size — see {@link readImageWidth}. */
  width: number | null;
}

/**
 * The selected image, or `undefined`.
 *
 * A `NodeSelection` and nothing else: a text selection that happens to SPAN an image is a range of
 * content, not a picture the user is pointing at, and aligning "the image inside this selection"
 * would be a guess about which one. Clicking an image in ProseMirror produces exactly this selection,
 * so the strict reading is also the one that matches what a user did.
 */
export function selectedImage(editor: Editor): SelectedImage | undefined {
  const { selection } = editor.state;
  if (!(selection instanceof NodeSelection)) return undefined;
  const { node } = selection;
  if (node.type.name !== IMAGE_NODE) return undefined;
  const attrs = node.attrs as Record<string, unknown>;
  return { pos: selection.from, node, align: readImageAlign(attrs), width: readImageWidth(attrs) };
}

/** Which side of the picture a resize grip may sit on. */
export type ResizeEdge = "left" | "right";

/**
 * **The grip's side is DERIVED from the alignment, never configured.**
 *
 * A left-hung image has its left edge pinned by the column, so a grip there would be a control the
 * layout refuses to move — the same defect that deleted `ProgressSteps`' `align` prop. Centred is the
 * one case with two free edges, and both are offered because the picture grows away from the middle
 * in both directions at once.
 */
export function resizeEdges(align: ImageAlign): readonly ResizeEdge[] {
  if (align === "center") return ["left", "right"];
  return align === "right" ? ["left"] : ["right"];
}

/**
 * The width a drag has reached, as a snapped percentage of the column.
 *
 * The pointer delta is converted in DOMAIN units — percent of the host — rather than the ghost being
 * moved in pixels and the value derived a second time somewhere else. That inversion is exactly what
 * `src/lib/drag.ts` exists to enforce, and it is why there is one number here and not two.
 *
 * A centred image moves BOTH edges, so one pointer-pixel is two picture-pixels; without the doubling
 * the grip visibly lags the cursor by half. `hostWidth <= 0` returns the start value untouched —
 * jsdom rects are all zeros and dividing by one propagates `NaN` into an attribute.
 */
export function widthFromDrag(options: { startWidth: number; dx: number; hostWidth: number; align: ImageAlign; edge: ResizeEdge; floor?: number }): number {
  const { startWidth, dx, hostWidth, align, edge, floor } = options;
  if (hostWidth <= 0) return snapImageWidth(startWidth, floor);
  const direction = edge === "right" ? 1 : -1;
  const reach = align === "center" ? 2 : 1;
  return snapImageWidth(startWidth + ((dx * direction * reach) / hostWidth) * 100, floor);
}

/** One keyboard step. Takes the CURRENT width already resolved to a number (the caller measures when
 *  the attribute is absent), so this stays pure and the measurement stays in one place. */
export function stepImageWidth(width: number, direction: -1 | 1, floor?: number): number {
  return snapImageWidth(snapImageWidth(width, floor) + direction * IMAGE_WIDTH_STEP, floor);
}

/**
 * Write an alignment onto the selected image. `left` writes `null`, which REMOVES the attribute — the
 * same reset the `alignLeft` tool already performs for text, and for the identical reason: left is the
 * resting state, so returning to it must leave no trace in the document.
 *
 * Every mutation of an image's layout goes through this file, so there is one place that knows an
 * empty value means absence.
 */
export function applyImageAlign(editor: Editor, align: ImageAlign): void {
  editor
    .chain()
    .focus()
    .updateAttributes(IMAGE_NODE, { align: align === "left" ? null : align })
    .run();
}

/**
 * Write a width onto the selected image, or `null` to return it to its natural size.
 *
 * **Exactly one call per gesture.** A resize drag must not route through here on every pointer move: a
 * transaction per move re-emits the whole document through `onChange` at pointer frequency and pushes
 * one undo entry per frame, so ⌘Z would then need sixty presses to undo one drag. The live preview is
 * an inline style written straight onto the element; this is the commit. Same draft-then-commit shape
 * as `src/lib/picker-draft.ts`.
 */
export function applyImageWidth(editor: Editor, width: number | null): void {
  /* **Below the smallest step the stylesheet paints is not a width — it is "natural size".**
   *
   * This is the ONE place that decides it, and putting it here is what makes the invariant true by
   * construction: a stored `data-width` is always a member of `IMAGE_WIDTHS`, or absent. A value the
   * sheet has no rule for would paint nothing and fall back to the natural size anyway, so writing it
   * would only be a lie in the document — and it would leave the picture in a state no control could
   * describe. It is also the RESET: dragging a small picture back down to its own size, or pressing
   * `Shift`+← at its floor, removes the attribute rather than pinning a number to it. */
  const value = width === null || width < IMAGE_WIDTH_MIN ? null : String(snapImageWidth(width));
  editor.chain().focus().updateAttributes(IMAGE_NODE, { width: value }).run();
}
