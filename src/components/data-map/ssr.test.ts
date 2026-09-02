// @vitest-environment node
/**
 * The SSR proof — `02-engine-and-style.md` §2.3.
 *
 * A `"use client"` component still renders on the server in Next.js: the first pass runs in Node,
 * with no `window` and no `document`. `pnpm boundary:check` only asserts the `"use client"` banner
 * exists; it cannot see a `window` reference that throws, and **no other gate covers this**. So this
 * file runs in a genuinely DOM-free environment — note the docblock above, without which vitest's
 * global `jsdom` would make every assertion here vacuous.
 */
import { describe, expect, it, vi } from "vitest";

describe("the map modules are importable with no DOM", () => {
  it("has no document and no window (the harness itself is the first thing to prove)", () => {
    // Without this, a mis-set environment would make the whole file pass while proving nothing —
    // the `an-exclusion-from-a-gate-needs-replacement-coverage` failure mode, one level down.
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  it("imports the engine adapter without evaluating maplibre-gl", async () => {
    const engine = await import("./engine");
    expect(typeof engine.loadEngine).toBe("function");
    // Nothing has been loaded: the import is inside `loadEngine`, not at module scope. If someone
    // converts it to a static import, this flips — which is the whole point of asserting it.
    expect(engine.isEngineLoaded()).toBe(false);
  });

  it("imports the camera reconciler and the lifecycle hook", async () => {
    await expect(import("./camera")).resolves.toBeDefined();
    await expect(import("./use-map-engine")).resolves.toBeDefined();
  });

  it("reports the renderer as unsupported instead of throwing on `document`", async () => {
    // The server render IS the static fallback (proposed decision 13), so this must answer, not
    // crash. `isEngineSupported` reaches for `document.createElement`; the guard is what makes the
    // first paint a labelled placeholder rather than an exception.
    const { isEngineSupported } = await import("./engine");
    expect(isEngineSupported()).toBe(false);
  });

  it("tears down safely when there is nothing to tear down", async () => {
    // The cleanup path runs after a load that resolved post-unmount, and after StrictMode's second
    // pass. Both hand it `undefined`.
    const { destroyMap } = await import("./engine");
    expect(() => destroyMap(undefined)).not.toThrow();
  });

  it("never calls the engine loader as a side effect of import", async () => {
    // A stronger statement than `isEngineLoaded() === false`: prove the module specifier is never
    // requested at all during import.
    const spy = vi.fn();
    vi.doMock("maplibre-gl", () => {
      spy();
      return { Map: class {} };
    });
    vi.resetModules();
    await import("./engine");
    await import("./use-map-engine");
    expect(spy).not.toHaveBeenCalled();
    vi.doUnmock("maplibre-gl");
  });
});
