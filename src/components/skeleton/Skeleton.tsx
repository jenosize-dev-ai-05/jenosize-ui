import * as React from "react";

import { cn } from "../../lib/cn";
import { warnPositiveInt } from "../../lib/dev-warn";
import { skeletonWidth } from "../../lib/skeleton";

/* -------------------------------------------------------------------------- */
/*  Skeleton — the loading placeholder, promoted from `src/lib/skeleton.ts`.  */
/*                                                                             */
/*  The library owns the RHYTHM (pulse timing, radius, fill, the staggered      */
/*  width set); the caller owns the BOX, through `className`. That split is     */
/*  what makes a skeleton read as "loading" rather than as broken content —     */
/*  four components already drew one before this was public and every copy      */
/*  had to agree, which is why the recipe was extracted internally first.       */
/*                                                                             */
/*  It is public now because a page-shaped skeleton (a dashboard's stat tiles,  */
/*  a detail page's field grid) is the APP's to compose: the library cannot     */
/*  know those shapes, so it ships the block rather than the building.          */
/*  The inverse — where a component DOES know its own shape, because it         */
/*  derives it from data it owns (`Table`'s columns, `Tree`'s depth) — stays a  */
/*  built-in `loading` prop, and those built-ins render this same component.    */
/* -------------------------------------------------------------------------- */

/** Corner treatment. `bar` is the text/box placeholder; `circle` is for an avatar or a dot. */
export type SkeletonShape = "bar" | "circle";

/** Line height for a {@link SkeletonText} stack, on the library's usual three-step ladder. */
export type SkeletonTextSize = "sm" | "md" | "lg";

const SHAPE: Record<SkeletonShape, string> = { bar: "rounded-lg", circle: "rounded-full" };

// One placeholder line per text size. Deliberately a touch under the matching
// line-height: a bar that fills the whole leading reads as a filled block, not as text.
const TEXT_LINE: Record<SkeletonTextSize, string> = { sm: "h-3", md: "h-4", lg: "h-5" };

/* `animate-pulse` runs forever, which is exactly the case WCAG 2.2.2 is about, so it
   yields to `prefers-reduced-motion`. The bar stays visible — only the animation stops —
   because the placeholder is still carrying the "content is coming" meaning. */
const BASE = "animate-pulse bg-tertiary motion-reduce:animate-none";

export interface SkeletonProps {
  /** Corner treatment — `bar` for text and boxes, `circle` for an avatar or a dot. @default "bar" */
  shape?: SkeletonShape;
  /**
   * The BOX: sizing/spacing classes, merged via `cn()` — `h-4 w-32`, `size-10`, `w-3/5`.
   * A skeleton has no intrinsic size, so this is how it gets one; with no height class it
   * collapses to nothing.
   */
  className?: string;
}

/**
 * One loading placeholder.
 *
 * Always `aria-hidden`: a skeleton carries no accessible content, and announcing a dozen empty
 * boxes is worse than announcing nothing. **Put `aria-busy` on the region that is loading** — that
 * is what tells assistive tech "loading", once, in the right place.
 *
 * ```tsx
 * <div aria-busy="true" className="flex items-center gap-3">
 *   <Skeleton shape="circle" className="size-10" />
 *   <Skeleton className="h-4 w-40" />
 * </div>
 * ```
 */
export function Skeleton({ shape = "bar", className }: SkeletonProps) {
  return <div aria-hidden="true" className={cn(BASE, SHAPE[shape], className)} />;
}

Skeleton.displayName = "Skeleton";

export interface SkeletonTextProps {
  /**
   * How many lines to draw. @default 3
   *
   * Open `number` by necessity (TypeScript has no positive-integer type) — `src/lib/dev-warn.ts`
   * reports a zero/negative/fractional value in dev instead of silently rendering nothing.
   */
  lines?: number;
  /** Line height, matching the text this stands in for. @default "md" */
  size?: SkeletonTextSize;
  /** Layout/spacing only (the stack's own margin/width bound), merged via `cn()`. */
  className?: string;
}

/**
 * A stack of placeholder lines at staggered widths, for a run of prose — a card body, a
 * description, a comment.
 *
 * The widths come from the library's fixed set (`src/lib/skeleton.ts`) rather than from a prop:
 * the whole point is that every text skeleton has the same rhythm, and a `widths` prop would be a
 * knob nobody tunes. The last line is short, the way a real paragraph's is.
 */
export function SkeletonText({ lines = 3, size = "md", className }: SkeletonTextProps) {
  // `lines` feeds `Array.from({ length })`: 0 renders an empty stack that silently occupies no
  // space, which reads as "this region has no loading state" rather than as a mistake.
  warnPositiveInt("SkeletonText", "lines", lines);

  return (
    <div aria-hidden="true" className={cn("flex flex-col gap-2", className)}>
      {Array.from({ length: Math.max(0, Math.floor(lines)) }, (_, index) => (
        <Skeleton key={index} className={cn(TEXT_LINE[size], skeletonWidth(index))} />
      ))}
    </div>
  );
}

SkeletonText.displayName = "SkeletonText";
