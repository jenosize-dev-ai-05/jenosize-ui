/**
 * The camera reconciler — props → imperative calls, without a feedback loop.
 *
 * `02-engine-and-style.md` §2.4 states the two rules this file exists to hold. Both are the kind
 * that look like nothing in code review and manifest as "the map stutters when I drag it".
 *
 * ## 1. Never write back what the user just did
 *
 * A user pan fires `move`. If that is echoed into React state which then re-issues `jumpTo`, the
 * engine and React take turns overwriting each other — a feedback loop whose symptom is stutter
 * under the pointer, and which no test in this repo's harness can see (jsdom has no engine, and the
 * pixel gate cannot see a canvas).
 *
 * The fix is a **mode**, not a guard: the camera is either
 *
 * - **initial** (`defaultCenter`/`defaultZoom`): applied ONCE at load, then the engine owns the
 *   camera outright and nothing is ever pushed again, or
 * - **controlled** (`center`/`zoom`): the caller owns it, every change is pushed, and the
 *   component's job is to push only what actually CHANGED.
 *
 * This is the same shape the rest of the library uses for value props, and the honest API is one of
 * the two named as such — which is also why there is no `onMove` that writes back into a
 * `center` prop by default. A caller who wires that up has chosen the loop.
 *
 * ## 2. `prefers-reduced-motion` collapses every animated move to a jump
 *
 * Nothing else in the library animates a viewport, so this is the first place it matters. The
 * collapse happens HERE rather than in `engine.ts`: it is a rendering decision that depends on a
 * media query, and the adapter must stay free of "what the user prefers".
 *
 * A `fly` and an `ease` both become a `jump`; a `fitBounds` becomes `linear` with duration 0. Note
 * that a jump is NOT merely "duration 0" for `fitBounds` — the arc is what reduced motion objects
 * to, so `linear: true` is required as well.
 */
import { devWarn } from "../../lib/dev-warn";

import type { CameraMove, CameraPosition, CameraTarget, CameraTransition, FitBoundsMove } from "./engine-types";

/** How close is "the same place". Two thresholds, because the units are not comparable and one
 *  epsilon for both is how a reconciler either chatters or goes deaf.
 *
 *  `1e-6` degrees is ~11 cm at the equator — well under a pixel at any zoom this component
 *  supports, so a difference smaller than this cannot be seen and must not cost a camera call.
 *  Zoom is a log scale, so `1e-3` of a level is likewise sub-pixel. */
const CENTER_EPSILON = 1e-6;
const ZOOM_EPSILON = 1e-3;
const ANGLE_EPSILON = 1e-3;

const near = (a: number, b: number, epsilon: number) => Math.abs(a - b) < epsilon;

/**
 * What actually needs pushing. Returns `undefined` when the engine is already where the props say —
 * which is the common case on every unrelated re-render, and returning `undefined` there is what
 * keeps a parent's state change from restarting an animation mid-flight.
 */
export function diffCamera(current: CameraPosition, target: CameraTarget): CameraTarget | undefined {
  const out: {
    center?: readonly [number, number];
    zoom?: number;
    bearing?: number;
    pitch?: number;
  } = {};

  if (target.center && !(near(target.center[0], current.center[0], CENTER_EPSILON) && near(target.center[1], current.center[1], CENTER_EPSILON))) {
    out.center = target.center;
  }
  if (target.zoom !== undefined && !near(target.zoom, current.zoom, ZOOM_EPSILON)) out.zoom = target.zoom;
  if (target.bearing !== undefined && !near(target.bearing, current.bearing, ANGLE_EPSILON)) out.bearing = target.bearing;
  if (target.pitch !== undefined && !near(target.pitch, current.pitch, ANGLE_EPSILON)) out.pitch = target.pitch;

  return Object.keys(out).length === 0 ? undefined : out;
}

/** Collapse a transition under reduced motion. Exported separately from `resolveMove` because the
 *  drill-down's `fitBounds` needs the same answer without building a `CameraMove`. */
export function resolveTransition(transition: CameraTransition | undefined, reducedMotion: boolean): CameraTransition {
  if (reducedMotion) return "jump";
  return transition ?? "ease";
}

/**
 * The tripwire the three open camera scalars owe (`props:check` → OPEN_BY_DESIGN).
 *
 * `zoom`, `bearing` and `pitch` are continuous ranges MapLibre defines, so no union can describe
 * them — which the type-safety policy allows, on condition that a bad value is not absorbed in
 * silence. It would be: the engine CLAMPS `zoom` to its scale and `pitch` to 85, so
 * `setCamera({ pitch: 120 })` renders as 85 and reports nothing, and a caller is left wondering why
 * their tilt did not take. A clamp hides the mistake; a warning names it.
 *
 * `bearing` is deliberately NOT range-checked: it wraps, so 361° and 1° are the same heading and
 * neither is an error. Only a non-finite value is.
 */
export function warnCamera(target: CameraTarget): void {
  const { zoom, pitch, bearing } = target;
  if (zoom !== undefined && (!Number.isFinite(zoom) || zoom < 0 || zoom > 24)) {
    devWarn(`<DataMap> camera zoom ${zoom} is outside MapLibre's 0–24 scale; the engine will clamp it.`);
  }
  if (pitch !== undefined && (!Number.isFinite(pitch) || pitch < 0 || pitch > 85)) {
    devWarn(`<DataMap> camera pitch ${pitch} is outside MapLibre's 0–85 range; the engine will clamp it.`);
  }
  if (bearing !== undefined && !Number.isFinite(bearing)) {
    devWarn(`<DataMap> camera bearing ${bearing} is not a finite number; it wraps, so any real angle is valid.`);
  }
}

/** A `CameraMove` with reduced motion applied. `duration` is dropped rather than zeroed — a
 *  `jumpTo` ignores it, and leaving a stale duration on the object invites a later reader to think
 *  the move is still animated. */
export function resolveMove(move: CameraMove, reducedMotion: boolean): CameraMove {
  // Every camera move in the component and every `MapHandle.setCamera` passes through here, so this
  // is the one place the check reaches all of them.
  warnCamera(move);
  const transition = resolveTransition(move.transition, reducedMotion);
  if (transition === "jump") {
    const { duration: _duration, ...rest } = move;
    return { ...rest, transition };
  }
  return { ...move, transition };
}

/** A `fitBounds` with reduced motion applied. **`intro: "instant"` is not optional here** — the arc
 *  is precisely what reduced motion objects to, so zeroing the duration alone is not the fix; the
 *  engine adapter turns that member into MapLibre's `linear` + `duration: 0` pair. */
export function resolveFit(move: FitBoundsMove, reducedMotion: boolean): FitBoundsMove {
  if (!reducedMotion) return move;
  return { ...move, duration: 0, intro: "instant" };
}

/**
 * Legend-aware padding — §8.
 *
 * `fitBounds` centres a bbox in the CANVAS, but the legend and the breadcrumb overlay that canvas.
 * Without padding, a drilled province sits half under the legend and the user's instinct is to pan,
 * which is the component failing at the one job it took over. So padding is computed from the chrome
 * that is actually rendered, never a constant.
 *
 * `minimum` exists because chrome that is measured before layout reports 0, and a fit with no
 * padding at all puts the outermost polygons hard against the canvas edge — visibly wrong even with
 * no legend present.
 */
export function chromePadding(
  chrome: {
    readonly legendWidth?: number;
    readonly legendSide?: "left" | "right";
    readonly breadcrumbHeight?: number;
    readonly controlsWidth?: number;
    readonly attributionHeight?: number;
    /** The time bar's measured height. It is docked to the BOTTOM of the canvas and is opaque, so a
     *  fit that ignores it hides the southern edge of the data behind a scrubber. */
    readonly timeHeight?: number;
  },
  minimum = 24
): { top: number; right: number; bottom: number; left: number } {
  const legend = chrome.legendWidth ?? 0;
  const controls = chrome.controlsWidth ?? 0;
  const onLeft = chrome.legendSide === "left";
  return {
    top: Math.max(minimum, chrome.breadcrumbHeight ?? 0),
    // Controls and the legend can share a side; the padding owed is whichever is wider, not the sum.
    right: Math.max(minimum, onLeft ? controls : Math.max(legend, controls)),
    // The attribution and the time bar BOTH sit along the bottom edge and the bar is the taller of
    // the two, so — as with the right edge — the debt is the larger, not the sum.
    bottom: Math.max(minimum, chrome.attributionHeight ?? 0, chrome.timeHeight ?? 0),
    left: Math.max(minimum, onLeft ? legend : 0),
  };
}
