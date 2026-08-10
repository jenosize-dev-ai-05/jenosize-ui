/* The loading placeholder's shared RHYTHM — the half that is data rather than markup.
 *
 * The bar itself used to live here too, as an internal `SkeletonBar`, because there were three
 * hand-rolled copies of it before that (a private one in `SidebarNavigation.tsx`, an ad-hoc
 * `SkeletonRows` in the Select playground page, and the table's). It is now the PUBLIC
 * `<Skeleton>` in `src/components/skeleton/Skeleton.tsx` — one definition, reached the same way by
 * the library's own built-in loading states and by an app composing a page-shaped skeleton.
 *
 * What stays here is the width set, which is deliberately NOT public: it is the house rhythm
 * `<SkeletonText>` encapsulates, not a knob a caller tunes. */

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
