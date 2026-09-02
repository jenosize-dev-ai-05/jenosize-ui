import { describe, expect, it, vi } from "vitest";

import { chromePadding, diffCamera, resolveFit, resolveMove, resolveTransition, warnCamera } from "./camera";

import type { CameraPosition } from "./engine-types";

const AT: CameraPosition = { center: [100.5, 13.75], zoom: 6, bearing: 0, pitch: 0 };

describe("diffCamera", () => {
  it("returns undefined when the engine is already where the props say", () => {
    // The common case on every unrelated re-render. Returning undefined here is what stops a
    // parent's state change from restarting an animation mid-flight.
    expect(diffCamera(AT, { center: [100.5, 13.75], zoom: 6 })).toBeUndefined();
  });

  it("ignores a sub-pixel difference", () => {
    // ~1 cm of longitude and a thousandth of a zoom level: invisible at any zoom this component
    // supports, so it must not cost a camera call. A reconciler without an epsilon chatters.
    expect(diffCamera(AT, { center: [100.5 + 1e-9, 13.75], zoom: 6 + 1e-6 })).toBeUndefined();
  });

  it("pushes ONLY what changed", () => {
    // Not the whole target: re-issuing an unchanged `zoom` alongside a changed `center` is how a
    // pan cancels a zoom animation that was still running.
    expect(diffCamera(AT, { center: [101, 13.75], zoom: 6 })).toEqual({ center: [101, 13.75] });
    expect(diffCamera(AT, { center: [100.5, 13.75], zoom: 9 })).toEqual({ zoom: 9 });
  });

  it("treats each axis independently", () => {
    expect(diffCamera(AT, { bearing: 45 })).toEqual({ bearing: 45 });
    expect(diffCamera(AT, { pitch: 0 })).toBeUndefined();
  });
});

describe("reduced motion", () => {
  it("collapses every animated transition to a jump", () => {
    expect(resolveTransition("fly", true)).toBe("jump");
    expect(resolveTransition("ease", true)).toBe("jump");
    expect(resolveTransition(undefined, true)).toBe("jump");
  });

  it("defaults to ease when motion is allowed", () => {
    expect(resolveTransition(undefined, false)).toBe("ease");
    expect(resolveTransition("fly", false)).toBe("fly");
  });

  it("DROPS the duration rather than zeroing it", () => {
    // A leftover `duration: 0` on a jump reads as "still animated, just fast" to the next person
    // to open the file, and `jumpTo` ignores it anyway.
    const move = resolveMove({ center: [1, 2], transition: "fly", duration: 800 }, true);
    expect(move.transition).toBe("jump");
    expect("duration" in move).toBe(false);
  });

  it("keeps the duration on a real animation", () => {
    expect(resolveMove({ zoom: 4, transition: "ease", duration: 300 }, false)).toEqual({
      zoom: 4,
      transition: "ease",
      duration: 300,
    });
  });

  it("forces the fit INSTANT, not merely zero-duration", () => {
    // The arc is what reduced motion objects to, and zeroing the duration alone leaves the curve —
    // so the intro member is required, and this assertion is the one that would catch its removal.
    // (`intro: "instant"` is what the engine adapter turns into MapLibre's `linear: true`.)
    const fit = resolveFit({ bounds: [0, 0, 1, 1], duration: 600 }, true);
    expect(fit).toEqual({ bounds: [0, 0, 1, 1], duration: 0, intro: "instant" });
  });

  it("leaves a fit untouched when motion is allowed", () => {
    const fit = { bounds: [0, 0, 1, 1] as const, duration: 600 };
    expect(resolveFit(fit, false)).toBe(fit);
  });
});

describe("chromePadding", () => {
  it("clears the legend on the side it is actually on", () => {
    const right = chromePadding({ legendWidth: 200, legendSide: "right", breadcrumbHeight: 40 });
    expect(right.right).toBe(200);
    expect(right.left).toBe(24);

    const left = chromePadding({ legendWidth: 200, legendSide: "left", breadcrumbHeight: 40 });
    expect(left.left).toBe(200);
    expect(left.right).toBe(24);
  });

  it("takes the WIDER of two things sharing an edge, never the sum", () => {
    // Controls and the legend can overlap on the right. Padding is clearance, not a budget.
    expect(chromePadding({ legendWidth: 200, legendSide: "right", controlsWidth: 48 }).right).toBe(200);
    expect(chromePadding({ legendWidth: 40, legendSide: "right", controlsWidth: 48 }).right).toBe(48);
  });

  it("keeps a floor when the chrome measures 0", () => {
    // Chrome measured before layout reports 0, and a fit with no padding puts the outermost
    // polygons hard against the canvas edge — visibly wrong even with no legend present.
    expect(chromePadding({})).toEqual({ top: 24, right: 24, bottom: 24, left: 24 });
  });

  it("honours a caller's minimum", () => {
    expect(chromePadding({}, 8)).toEqual({ top: 8, right: 8, bottom: 8, left: 8 });
  });
});

/* The tripwire the three OPEN camera scalars owe: `zoom`, `bearing` and `pitch` are continuous
 * ranges no union can describe, which `OPEN_BY_DESIGN` permits only on condition that a bad value is
 * not absorbed silently — and the engine clamps, so it would be. */
const captured = (move: Parameters<typeof warnCamera>[0]) => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  warnCamera(move);
  const lines = warn.mock.calls.flat().join("\n");
  warn.mockRestore();
  return lines;
};

describe("warnCamera", () => {
  it("names a zoom or pitch the engine will clamp, rather than letting it look applied", () => {
    expect(captured({ zoom: 40 })).toMatch(/zoom 40 is outside/);
    expect(captured({ pitch: 120 })).toMatch(/pitch 120 is outside/);
  });

  it("says nothing about a bearing outside 0–360, because bearing WRAPS", () => {
    // 361° and 1° are the same heading. Warning there would train the reader to ignore the channel.
    expect(captured({ bearing: 361 })).toBe("");
    expect(captured({ bearing: -90 })).toBe("");
    expect(captured({ bearing: NaN })).toMatch(/not a finite number/);
  });

  it("is silent for a camera inside every range — the floor under the assertions above", () => {
    expect(captured({ zoom: 6, pitch: 45, bearing: 180 })).toBe("");
  });

  it("runs on every resolved move, which is what makes it reach MapHandle.setCamera too", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    resolveMove({ zoom: 99 }, false);
    expect(warn.mock.calls.flat().join("\n")).toMatch(/zoom 99 is outside/);
    warn.mockRestore();
  });
});
