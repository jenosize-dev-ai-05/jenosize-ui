/* The WIDEST-CONTENT sizing layer.
 *
 * A control whose content is a CLOSED SET has a knowable intrinsic width — a Select's labels are
 * enumerable, a date field's value is bounded by its format. Left alone, such a control hugs its
 * CURRENT value, so it reflows every time the value changes: a `fullWidth={false}` Select measured
 * 112px on "Owner" and 116px on "Billing manager", i.e. the control moved under the cursor that was
 * picking from it. The fix is to size it to the WIDEST member of the set instead, which is what a
 * native `<select>` has always done.
 *
 * The mechanic: every candidate is rendered into ONE grid cell alongside the visible value, so the
 * grid column resolves to `max(candidates)`. The layer is `invisible` (still contributes inline
 * size, unlike `hidden`), `h-0` so it adds no height, and `aria-hidden` so the candidates are never
 * announced — the visible value is the only thing a screen reader sees.
 *
 * **It renders only when the column is NOT `fullWidth`.** A filled column takes its width from the
 * parent, so there is no intrinsic width to stabilize — and the layer is not free of consequence
 * there: it raises the column's MIN-CONTENT width, so a `fullWidth` field in a narrow grid cell
 * would refuse to shrink past its longest option. Sizing is only ever a hug-mode concern.
 */
import * as React from "react";

import { cn } from "./cn";

/** How many candidates are worth measuring. A 200-country Select would otherwise render 200 hidden
 *  nodes on every trigger render purely for layout. Past this cap the layer measures the LONGEST
 *  STRINGS instead of all of them — character count is not pixel width in a proportional font, so
 *  this is deliberately a heuristic, applied only where exactness stopped being affordable. The
 *  measured set stays a superset of the plausible winner: ties on length are all kept. */
const MEASURE_CAP = 24;

/** The candidates worth rendering: all of them under the cap, else the longest `MEASURE_CAP`. */
export function widestCandidates(labels: readonly string[]): readonly string[] {
  if (labels.length <= MEASURE_CAP) return labels;
  // eslint-disable-next-line unicorn/no-array-sort -- `toSorted` is ES2023; this repo targets ES2021.
  return [...labels].sort((a, b) => b.length - a.length).slice(0, MEASURE_CAP);
}

export interface IntrinsicWidthProps {
  /** Every string the control can display. Empty ⇒ nothing renders. */
  candidates: readonly string[];
  /** Extra classes the visible value carries that affect WIDTH (`font-medium`, `tabular-nums`).
   *  Weight changes glyph advance, so a layer in the wrong weight measures the wrong box. */
  className?: string;
}

/** The hidden half of a widest-content stack. Pair it with {@link IntrinsicWidthStack}. */
export function IntrinsicWidth({ candidates, className }: IntrinsicWidthProps) {
  if (candidates.length === 0) return null;
  return (
    <span aria-hidden="true" className={cn("invisible col-start-1 row-start-1 h-0 overflow-hidden", className)}>
      {widestCandidates(candidates).map((label, i) => (
        // `block` so each candidate is its own line box: the parent's max-content width then
        // resolves to the widest LINE, which is exactly the number we want.
        <span key={`${label}-${i}`} className="block whitespace-nowrap">
          {label}
        </span>
      ))}
    </span>
  );
}

/** The grid that stacks a visible value on top of an {@link IntrinsicWidth} layer. Both children
 *  must sit in `col-start-1 row-start-1`; the visible one keeps its own truncation. */
export const INTRINSIC_STACK = "grid min-w-0 flex-1";
/** Cell placement for the VISIBLE value inside {@link INTRINSIC_STACK}. */
export const INTRINSIC_CELL = "col-start-1 row-start-1 min-w-0";
