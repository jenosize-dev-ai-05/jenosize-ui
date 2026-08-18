import { token } from "./token";
/**
 * The tooltip surface — **ONE recipe, two tones**, shared by `<Tooltip>` (the real, triggered one)
 * and by the chart family's internal `ChartTooltipContent`.
 *
 * Why this file exists: the two used to be *parallel* strings that happened to match, with a comment
 * in each promising they'd stay that way. Nothing gated it — `chart/shared.ts`'s `TOOLTIP.surface`
 * and `tooltip/Tooltip.tsx`'s `POPUP` could drift on any edit and no test, gate or baseline would
 * notice, because the two never render in the same screenshot. A promise between two files is not a
 * contract; one exported table is.
 *
 * **`tone` is a prop, not a media query.** The light/dark split is already inside the tokens — every
 * role below is theme-paired in `theme.css`, so BOTH tones render correctly in BOTH themes. What
 * `tone` picks is which *relationship to the page* the tooltip has:
 *
 * - **`surface`** (default) — a raised panel: it reads as sitting ABOVE its host. Same recipe as the
 *   library's other floating readouts (`Progress`'s value bubble, `DRAG_GHOST`, a lifted `Card`), so
 *   a tooltip and a drag ghost over the same page are the same object. `bg-primary_alt` rather than
 *   `bg-primary` for the documented reason: in dark, `bg-primary` IS the page (neutral-950) and a
 *   black `shadow-lg` is invisible against it, so the fill has to do the elevating — `_alt` steps one
 *   stop up.
 * - **`inverse`** — the older always-dark chip. Kept because it is genuinely the right answer over an
 *   image, a video frame, or a `bg-primary-solid` stage (the playground's own dark Button stages),
 *   where a raised light panel competes with the content instead of annotating it.
 *
 * §4: the union member owns EVERY behaviour derived from it, in ONE table — so a tone's arrow fill
 * lives here beside its surface class, and nothing outside this file re-derives a colour from the
 * tone's name.
 */

/**
 * Which relationship to the page the tooltip has. Both members are correct in both themes — see the
 * file comment for why this is a prop and not a `prefers-color-scheme` branch.
 */
export type TooltipTone = "surface" | "inverse";

/**
 * The swatch dot in a multi-row chart tooltip. NOT in the tone table: it is `bg-current` under the
 * series' own colour class, so it is the same string at every tone — putting it in the table would
 * claim `tone` derives it, and §4 reserves that table for what the member actually owns.
 */
export const TOOLTIP_SWATCH = "block size-1.5 shrink-0 rounded-full bg-current";

/** Shape/elevation/layout every tone shares. Only colour is the tone's. */
const TOOLTIP_BOX = "rounded-lg shadow-lg";

interface TooltipToneRecipe {
  /** The popup box: shape + elevation + this tone's fill and edge. Padding is the HOST's (`size`). */
  surface: string;
  /** The primary line. */
  title: string;
  /**
   * The supporting line. Applied TWICE in the chart tooltip on purpose — once on the row (so a bare
   * row inherits it) and once on the inner `<span>`, because the row's own `text-*` is overwritten by
   * the series colour that the `bg-current` swatch reads from.
   */
  supporting: string;
  /** The `<Tooltip>` arrow's fill, as a raw `var()` — an SVG `fill` cannot take a Tailwind class. */
  arrowFill: string;
  /**
   * The arrow's edge, or `null` where the tone has none. Drawn as a SEPARATE open path: stroking the
   * closed triangle would paint its top edge straight across the popup's own fill, which is the seam
   * the 1px overlap (see `ARROW` in `Tooltip.tsx`) exists to prevent.
   */
  arrowStroke: string | null;
}

export const TOOLTIP_TONE: Record<TooltipTone, TooltipToneRecipe> = {
  surface: {
    surface: `${TOOLTIP_BOX} bg-primary_alt ring-1 ring-inset ring-secondary_alt`,
    title: "text-xs font-semibold text-primary",
    supporting: "text-xs font-medium text-tertiary",
    arrowFill: token("bg-primary_alt"),
    arrowStroke: token("border-secondary_alt"),
  },
  inverse: {
    surface: `${TOOLTIP_BOX} bg-primary-solid`,
    title: "text-xs font-semibold text-fg-white",
    supporting: "text-xs font-medium text-tooltip-supporting-text",
    arrowFill: token("bg-primary-solid"),
    arrowStroke: null,
  },
};
