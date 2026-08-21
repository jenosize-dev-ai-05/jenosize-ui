import * as React from 'react';

/** Corner treatment. `bar` is the text/box placeholder; `circle` is for an avatar or a dot. */
type SkeletonShape = "bar" | "circle";
/** Line height for a {@link SkeletonText} stack, on the library's usual three-step ladder. */
type SkeletonTextSize = "sm" | "md" | "lg";
interface SkeletonProps {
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
declare function Skeleton({ shape, className }: SkeletonProps): React.JSX.Element;
declare namespace Skeleton {
    var displayName: string;
}
interface SkeletonTextProps {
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
declare function SkeletonText({ lines, size, className }: SkeletonTextProps): React.JSX.Element;
declare namespace SkeletonText {
    var displayName: string;
}

export { Skeleton, type SkeletonProps, type SkeletonShape, SkeletonText, type SkeletonTextProps, type SkeletonTextSize };
