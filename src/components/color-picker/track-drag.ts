/* The pointer primitive every colour surface shares — the saturation area, the hue track, the alpha
 * track, and (phase 2) the gradient stop rail.
 *
 * **Why this is not `src/lib/drag.ts`.** That hook is a draft-then-commit DnD gesture, and each of
 * its three defining behaviours is the exact inverse of what a colour surface needs:
 *
 *   | `useDrag`                                                     | a colour track            |
 *   | ------------------------------------------------------------- | ------------------------- |
 *   | pointer-down only records an origin; `advance` runs on a MOVE  | pointer-down IS the change |
 *   | `advance` gates on `hypot(…) < threshold` — a click is not a drag | every move writes live |
 *   | touch waits 250ms and ABORTS on movement, so the scroller wins  | the track owns the gesture |
 *
 * `threshold: 0` does not bridge that: it passes the gate but still requires a move event, so the
 * press itself would set nothing. Bridging it properly would mean firing `onStart` from pointerdown,
 * making `commit` fire for a gesture that never moved, and inverting the whole touch path including
 * adding `touch-action: none` — which `drag.ts`'s own header argues at length must NOT be on a
 * calendar surface. That is a second hook wearing the first one's name, in a file with four
 * consumers all built on "a click is never a drag".
 *
 * **This hook DOES read `getBoundingClientRect()`**, which `drag.ts` deliberately refuses to. The
 * reason they differ: `useDrag`'s domain is minutes, rows and columns, so the mapping is genuinely
 * per-consumer — while a TRACK has exactly one mapping, px → fraction of its own box. Pushing that
 * read into four caller closures would retype the same three lines four times and let each of them
 * disagree about clamping.
 */
import * as React from "react";

/** A position inside a track, both axes normalised to `[0, 1]`. `y` is measured from the TOP. */
export interface TrackPoint {
  x: number;
  y: number;
}

export interface TrackDragConfig {
  /**
   * Fires on pointerdown AND on every move, already clamped.
   *
   * `phase` exists so a caller can stash an undo origin on `"start"`. It must NEVER decide whether
   * to write — a press that never moves is still a change.
   */
  onDrag: (pt: TrackPoint, phase: "start" | "move") => void;
  /** Released. Exactly once per gesture, always after ≥1 `onDrag`, never after a cancel. */
  onEnd?: () => void;
  /** Escape, `pointercancel`, or unmount mid-gesture. */
  onCancel?: () => void;
  disabled?: boolean;
}

export interface TrackDragState {
  /** Spread onto the TRACK — the box whose rect defines the mapping. */
  trackProps: {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
    className: string;
  };
  /** The thumb's `data-dragging` hook, and what arms the Escape guard. */
  dragging: boolean;
}

/**
 * `touch-none` so a finger on the track never scrolls the page instead of painting, and
 * `select-none` so a drag across the panel does not sweep a text selection through it.
 *
 * Part of the contract, not decoration — and this is the one case `drag.ts` names as fine for
 * PointerEvents, because a colour surface genuinely owns the gesture where a calendar must not.
 */
const TRACK_GESTURE = "touch-none select-none";

const clamp01 = (n: number) => (n < 0 ? 0 : Math.min(n, 1));

export function useTrackDrag(cfg: TrackDragConfig): TrackDragState {
  const [dragging, setDragging] = React.useState(false);

  // The live config, so the listeners installed for one gesture never read a stale `onDrag`.
  const cfgRef = React.useRef(cfg);
  cfgRef.current = cfg;

  /** Everything one live gesture needs to be torn down from anywhere — including unmount. */
  const gesture = React.useRef<{ end: (reason: "end" | "cancel") => void } | null>(null);

  React.useEffect(() => () => gesture.current?.end("cancel"), []);

  const onPointerDown = React.useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (cfgRef.current.disabled === true || e.button !== 0 || gesture.current !== null) return;

    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    // jsdom reports an all-zero rect, and a zero divisor emits `NaN` — which propagates into `hsva`
    // and unmounts a thumb. A guard, not a doctrine: the pointer path is proven in Playwright and
    // the ratio maths in Vitest, through pure functions.
    if (rect.width === 0 || rect.height === 0) return;

    // Kills the text-selection and image-drag defaults. It also stops focus moving to the track,
    // which is why the Escape guard below listens on the document rather than on this element.
    e.preventDefault();
    el.setPointerCapture(e.pointerId);

    const { pointerId } = e;
    const emit = (clientX: number, clientY: number, phase: "start" | "move") => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      cfgRef.current.onDrag({ x: clamp01((clientX - r.left) / r.width), y: clamp01((clientY - r.top) / r.height) }, phase);
    };

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId) emit(ev.clientX, ev.clientY, "move");
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId) end("end");
    };
    const onLost = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId) end("cancel");
    };
    /**
     * Escape mid-drag, on the DOCUMENT in the CAPTURE phase — both halves are load-bearing.
     *
     * `document`, because `preventDefault()` on pointerdown means focus never moved to the track, so
     * a React `onKeyDown` on it would simply never fire during a mouse drag — the very case this
     * guards. **Capture phase plus `stopPropagation()`**, because Base UI's dismiss listens for
     * `keydown` on the document in the BUBBLE phase: without getting in first, Escape would cancel
     * the drag AND close the enclosing Popover. Only while a gesture is live — Escape must still
     * close the panel the rest of the time.
     */
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      ev.preventDefault();
      end("cancel");
    };

    const end = (reason: "end" | "cancel") => {
      if (gesture.current === null) return;
      gesture.current = null;
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onLost);
      el.removeEventListener("lostpointercapture", onLost);
      document.removeEventListener("keydown", onKey, true);
      if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
      setDragging(false);
      if (reason === "end") cfgRef.current.onEnd?.();
      else cfgRef.current.onCancel?.();
    };

    gesture.current = { end };
    // Capture retargets every subsequent event to THIS element, which is what lets these be element
    // listeners where `useDrag` needed document ones. `lostpointercapture` also fires on a normal
    // release — `end()` is idempotent through the `gesture.current` null check, so the pointerup
    // path always wins the race and `onEnd` never doubles up with `onCancel`.
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onLost);
    el.addEventListener("lostpointercapture", onLost);
    document.addEventListener("keydown", onKey, { capture: true });

    setDragging(true);
    emit(e.clientX, e.clientY, "start");
  }, []);

  return { trackProps: { onPointerDown, className: TRACK_GESTURE }, dragging };
}

/* --------------------------------------------------------------------------------------- keyboard */

export interface TrackKeyOptions {
  /** `"x"` for a 1-D track (↑ means MORE); `"xy"` for the area (↑ means UP, i.e. less `y`). */
  axis: "x" | "xy";
  /** One arrow press, in normalised track units. */
  step: number;
  /** One Page Up / Page Down, in normalised track units. */
  largeStep: number;
}

export type TrackKeyResult = { dx: number; dy: number } | { absolute: "min" | "max" };

/**
 * A keyboard step in NORMALISED track units, or `null` for a key we do not own.
 *
 * Pure — no DOM, no rect, no React — so the entire keyboard model is unit-testable in jsdom, where
 * every rect is zero and the pointer path cannot be.
 */
export function trackKeyStep(key: string, opts: TrackKeyOptions): TrackKeyResult | null {
  const { axis, step, largeStep } = opts;
  switch (key) {
    case "ArrowLeft": {
      return { dx: -step, dy: 0 };
    }
    case "ArrowRight": {
      return { dx: step, dy: 0 };
    }
    // On a 1-D track ↑/↓ are a second spelling of →/←, which is what every slider does. On the area
    // they move the OTHER axis, and up means up — `y` grows downward, so the sign flips here rather
    // than at two call sites.
    case "ArrowUp": {
      return axis === "x" ? { dx: step, dy: 0 } : { dx: 0, dy: -step };
    }
    case "ArrowDown": {
      return axis === "x" ? { dx: -step, dy: 0 } : { dx: 0, dy: step };
    }
    case "PageUp": {
      return axis === "x" ? { dx: largeStep, dy: 0 } : { dx: 0, dy: -largeStep };
    }
    case "PageDown": {
      return axis === "x" ? { dx: -largeStep, dy: 0 } : { dx: 0, dy: largeStep };
    }
    case "Home": {
      return { absolute: "min" };
    }
    case "End": {
      return { absolute: "max" };
    }
    default: {
      return null;
    }
  }
}
