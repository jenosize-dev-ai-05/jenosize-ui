import { cn } from "./cn";

/* The shared loading placeholder bar.
 *
 * There were three hand-rolled copies of this before it existed — a private one in `SidebarNavigation.tsx`,
 * an ad-hoc `SkeletonRows` in the Select playground page, and the table's. One definition keeps the
 * pulse timing, the radius and the fill identical everywhere, which is the whole reason a skeleton
 * reads as "loading" rather than as broken content.
 *
 * Internal (not barrel-exported). A public `<Skeleton>` component is a separate decision — this is
 * the primitive the components that already need one share. */

export interface SkeletonBarProps {
  /** Sizing/spacing classes — `h-6 w-3/5`, `size-6`, … */
  className?: string;
}

/**
 * One placeholder bar. Always `aria-hidden`: a skeleton has no accessible content, and the region
 * it fills should carry `aria-busy` so assistive tech hears "loading" once instead of hearing a
 * dozen empty boxes.
 */
export function SkeletonBar({ className }: SkeletonBarProps) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-lg bg-tertiary", className)} />;
}

/**
 * Staggered widths so a stack of bars reads as content rather than as a barcode.
 *
 * A fixed set on purpose: a `widths` prop would be a knob nobody tunes, and the whole point is
 * that every skeleton in the library has the same rhythm. Index into it with `% length`.
 */
export const SKELETON_WIDTHS = ["w-3/5", "w-4/5", "w-2/3", "w-11/12", "w-1/2", "w-3/4"] as const;

/** The staggered width for row `index`, wrapping around the fixed set. */
export function skeletonWidth(index: number): string {
  return SKELETON_WIDTHS[index % SKELETON_WIDTHS.length]!;
}
