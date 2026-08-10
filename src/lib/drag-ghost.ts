/**
 * The **pointer-following drag ghost** — one paint and one placement, shared by every component that
 * carries something under the cursor.
 *
 * ## Why placement is in here and not left to each host
 *
 * A ghost is `position: fixed`, so its coordinates are the viewport's and a naive `pointer + offset`
 * walks straight off the edge. Kanban learned that and clamped; Tree did not, and the two diverged
 * silently because nothing connected them. Measured on Tree at 1280×900, dragging a row into the
 * bottom-right corner: the preview landed at `left: 1284, top: 904` — off screen on **both** axes,
 * so the label the reader was carrying went invisible for exactly the part of the gesture that needs
 * it. Kanban's own note records the same defect from the other side (a 288px card ending up 276px
 * past the right edge, and a `fixed` box beyond the ICB handing the document a scrollbar of its own).
 *
 * One concern solved twice is one concern solved wrong once, so {@link ghostPosition} is the only
 * place a ghost's coordinates are computed. Hosts supply their own **size**, never their own maths.
 *
 * Lives in `src/lib/` beside `drag.ts` for the reason that file gives: it is invisible to the
 * dependency-graph gate, so two components can share a foundation without importing each other.
 */
import type { Point } from "./drag";
import type { CSSProperties } from "react";

/**
 * Gap between the pointer and the ghost's top-left, and the viewport margin it is clamped to.
 *
 * One number for both because they are the same intent — *"never flush against anything"* — and
 * splitting them invites a ghost that hugs the pointer but not the edge.
 */
export const GHOST_OFFSET = 12;

/**
 * The shared ghost paint: a raised, non-interactive chip above everything.
 *
 * `bg-primary_alt` because a black shadow is invisible in dark, which is why that role steps up a
 * stop there. `pointer-events-none` is load-bearing rather than cosmetic — the ghost sits under the
 * cursor, so a hit-testable one would `elementFromPoint` to itself and the drop target would resolve
 * to the thing being dragged.
 *
 * Hosts append their own character through `cn()` (a card's `rotate-2` tilt, a column's `rounded-xl`
 * ＋ its own `outlined` fill, a tree row's `max-w-64 truncate`); tailwind-merge lets those win. What they must NOT
 * re-spell is the `fixed z-50 pointer-events-none` core or the shadow — that is the drift this
 * const exists to stop (Tree shipped `shadow-md` against Kanban's `shadow-lg` for no recorded
 * reason; `shadow-lg` is the survivor, since a lifted object reads as lifted).
 */
export const DRAG_GHOST = "pointer-events-none fixed z-50 rounded-lg bg-primary_alt shadow-lg ring-1 ring-secondary ring-inset";

/**
 * The two attributes every ghost owes, spread rather than retyped.
 *
 * `aria-hidden` is a RULE, not a preference: each host already announces the drag through its own
 * live region, so a readable ghost says the label twice. Bundling it with the identifying attribute
 * is what stops a third ghost from shipping without it.
 *
 * `data-drag-ghost` exists because both components' tests were locating the ghost by a paint token
 * — `.shadow-md` in Tree, `.fixed.rotate-2` in the board — which made a styling change look like a
 * behavioural failure the moment the two paints were unified. A ghost's identity is that it is a
 * ghost; that is what a test should ask for.
 */
export const dragGhostProps = { "aria-hidden": true, "data-drag-ghost": "" } as const;

/**
 * Place a ghost near `point`, clamped so it stays wholly inside the viewport.
 *
 * `width` is the host's — a board column is `geometry.columnPx`, a tree preview is its `max-w-*` cap
 * — because only the host knows how wide the thing it is carrying renders. `height` is a floor
 * rather than a measurement: the ghost is one line of chrome in every current caller, and reserving
 * a fixed band beats a layout read that would have to happen on every pointer move.
 *
 * SSR-safe: with no `window` there is no viewport to clamp against, so it degrades to the plain
 * offset rather than clamping against `undefined` and emitting `NaN` — the same failure `snapToStep`
 * guards in `drag.ts`, where a `NaN` position silently unmounts the ghost.
 */
export function ghostPosition(point: Point, width: number, height: number = GHOST_OFFSET * 4): CSSProperties {
  if (globalThis.window === undefined) return { left: point.x + GHOST_OFFSET, top: point.y + GHOST_OFFSET };
  const left = Math.min(point.x + GHOST_OFFSET, globalThis.innerWidth - width - GHOST_OFFSET);
  const top = Math.min(point.y + GHOST_OFFSET, globalThis.innerHeight - height);
  // The `max` is not redundant with the `min`: on a viewport narrower than the ghost the `min` alone
  // returns a NEGATIVE coordinate, which walks off the opposite edge instead.
  return { left: Math.max(GHOST_OFFSET, left), top: Math.max(GHOST_OFFSET, top) };
}
