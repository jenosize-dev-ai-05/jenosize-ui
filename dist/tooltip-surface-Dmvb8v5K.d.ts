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
 *   library's other floating readouts (`Progress`'s value bubble, `DRAG_GHOST`, `Card` elevated), so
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
type TooltipTone = "surface" | "inverse";

export type { TooltipTone as T };
