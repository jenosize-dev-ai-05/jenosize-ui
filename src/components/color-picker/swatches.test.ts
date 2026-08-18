import { describe, expect, it, vi } from "vitest";

import { token } from "../../lib/token";

import {
  emitPick,
  gradientSwatchColors,
  gradientSwatchMeta,
  normalizeGradientSwatch,
  normalizeSwatch,
  resolveCssColor,
  resolveGradientSwatch,
  sameGradient,
  swatchMeta,
} from "./swatches";

import type { GradientValue } from "./GradientPicker";

const RED_BLUE: GradientValue = {
  kind: "gradient",
  type: "linear",
  angle: 90,
  stops: [
    { color: "#ff0000", offset: 0 },
    { color: "#0000ff", offset: 1 },
  ],
};

describe("normalizeSwatch", () => {
  it("takes the static parse for a literal, so a literal never touches the DOM", () => {
    expect(normalizeSwatch("#7F56D9")).toEqual({ color: "#7F56D9", label: undefined, literal: "#7f56d9" });
    // The caller's own string is kept for PAINTING; `literal` is the canonical form used for matching.
    expect(normalizeSwatch("rgb(127, 86, 217)").literal).toBe("#7f56d9");
  });

  it("leaves `literal` null for anything the pure parser refuses — a var, a CSS colour name, a typo", () => {
    // `token("brand-600")` is included as itself, not as a hand-written string: the helper's output is
    // a `var()` like any other, and the pure parser refuses it like any other.
    for (const color of [token("brand-600"), "red", "oklch(0.5 0.2 30)", "not-a-color"]) {
      expect(normalizeSwatch(color).literal).toBeNull();
    }
  });

  it("carries a label through, and treats the two input shapes as one", () => {
    expect(normalizeSwatch({ color: "#7f56d9", label: "Brand" }).label).toBe("Brand");
    expect(normalizeSwatch("#7f56d9").label).toBeUndefined();
  });
});

describe("swatchMeta", () => {
  it("is undefined for a plain literal — there is nothing to report that the colour does not say", () => {
    expect(swatchMeta(normalizeSwatch("#7f56d9"))).toBeUndefined();
  });

  it("reports the reference as `token` only when the swatch was one", () => {
    expect(swatchMeta(normalizeSwatch({ color: "var(--brand-hero)", label: "Hero" }))).toEqual({
      token: "var(--brand-hero)",
      label: "Hero",
    });
    // A LABELLED literal is still worth reporting — the label is the caller's own, and only they can
    // map it back — but it carries no token, because a hex is not a reference to anything.
    expect(swatchMeta(normalizeSwatch({ color: "#7f56d9", label: "Brand" }))).toEqual({ label: "Brand" });
  });
});

describe("normalizeGradientSwatch", () => {
  it("treats the bare value and the named form as one shape", () => {
    expect(normalizeGradientSwatch(RED_BLUE).label).toBeUndefined();
    expect(normalizeGradientSwatch({ gradient: RED_BLUE, label: "Sunset" }).label).toBe("Sunset");
    expect(normalizeGradientSwatch({ gradient: RED_BLUE }).gradient).toEqual(RED_BLUE);
  });

  it("SORTS the ramp, because a stop's offset is its identity", () => {
    // The same ramp, declared end-first. Sorted here rather than at every read, so an unsorted swatch
    // and the value it produced are one gradient and can be compared.
    const unsorted: GradientValue = {
      ...RED_BLUE,
      stops: [
        { color: "#0000ff", offset: 1 },
        { color: "#ff0000", offset: 0 },
      ],
    };
    expect(normalizeGradientSwatch(unsorted).gradient.stops).toEqual(RED_BLUE.stops);
  });

  it("takes the static parse per stop, and leaves a `var()` for the probe", () => {
    expect(normalizeGradientSwatch(RED_BLUE).literals).toEqual(["#ff0000", "#0000ff"]);
    const withVar = normalizeGradientSwatch({
      ...RED_BLUE,
      stops: [
        { color: "var(--brand-hero)", offset: 0 },
        { color: "rgb(0, 0, 255)", offset: 1 },
      ],
    });
    // The caller's own string is kept for PAINTING — CSS resolves the var with nothing from us.
    expect(withVar.gradient.stops[0]?.color).toBe("var(--brand-hero)");
    expect(withVar.literals).toEqual([null, "#0000ff"]);
  });
});

describe("resolveGradientSwatch", () => {
  it("hands back the canonical ramp, resolving only the stops that owe a probe", () => {
    const resolve = vi.fn().mockReturnValue("#00ff00");
    const swatch = normalizeGradientSwatch({
      ...RED_BLUE,
      stops: [
        { color: "var(--brand-hero)", offset: 0 },
        { color: "#0000ff", offset: 1 },
      ],
    });
    expect(resolveGradientSwatch(swatch, resolve)?.stops).toEqual([
      { color: "#00ff00", offset: 0 },
      { color: "#0000ff", offset: 1 },
    ]);
    // A literal never reaches the resolver at all — `normalizeGradientSwatch` already parsed it.
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it("refuses the WHOLE ramp when one stop resolved to nothing real", () => {
    // All-or-nothing on purpose: emitting the rest would write a `var()` into a value whose stops
    // promise hex, and every stop row below it would then read black.
    const swatch = normalizeGradientSwatch({
      ...RED_BLUE,
      stops: [
        { color: "var(--nope)", offset: 0 },
        { color: "#0000ff", offset: 1 },
      ],
    });
    expect(resolveGradientSwatch(swatch, () => null)).toBeNull();
  });
});

describe("gradientSwatchColors", () => {
  it("flattens every stop of every swatch, which is what the probe hook takes", () => {
    expect(gradientSwatchColors([normalizeGradientSwatch(RED_BLUE), normalizeGradientSwatch(RED_BLUE)])).toEqual(["#ff0000", "#0000ff", "#ff0000", "#0000ff"]);
  });
});

describe("gradientSwatchMeta", () => {
  it("reports the label and nothing else — a ramp has no single reference to echo", () => {
    expect(gradientSwatchMeta(normalizeGradientSwatch(RED_BLUE))).toBeUndefined();
    expect(gradientSwatchMeta(normalizeGradientSwatch({ gradient: RED_BLUE, label: "Sunset" }))).toEqual({ label: "Sunset" });
  });
});

describe("sameGradient", () => {
  it("compares what the ramp IS, not how it was spelled", () => {
    expect(
      sameGradient(RED_BLUE, {
        ...RED_BLUE,
        stops: [
          { color: "#0000ff", offset: 1 },
          { color: "#ff0000", offset: 0 },
        ],
      })
    ).toBe(true);
    // Below what the chip can draw: 33.3% and 33.4% both serialize to 33%.
    const at = (offset: number): GradientValue => ({
      ...RED_BLUE,
      stops: [
        { color: "#ff0000", offset: 0 },
        { color: "#0000ff", offset },
      ],
    });
    expect(sameGradient(at(0.333), at(0.334))).toBe(true);
  });

  it("separates every member of the type union, and both differing angles", () => {
    expect(sameGradient(RED_BLUE, { ...RED_BLUE, angle: 45 })).toBe(false);
    for (const type of ["radial", "angular", "diamond"] as const) {
      expect(sameGradient(RED_BLUE, { ...RED_BLUE, type })).toBe(false);
    }
    expect(sameGradient({ ...RED_BLUE, type: "radial" }, { ...RED_BLUE, type: "diamond" })).toBe(false);
  });

  it("ignores the angle where CSS itself does — a radial carries none", () => {
    // Stated rather than discovered: two radials differing only in angle paint identically, so a
    // swatch that produced one must match the other.
    expect(sameGradient({ ...RED_BLUE, type: "radial" }, { ...RED_BLUE, type: "radial", angle: 45 })).toBe(true);
  });
});

describe("emitPick", () => {
  it("calls with ONE argument when there is no meta", () => {
    const emit = vi.fn();
    emitPick(emit, "#7f56d9", undefined);
    // Not a nicety: `f(x, undefined)` is a different call to `toHaveBeenCalledWith` and to a `.length`
    // check, so an explicit trailing undefined would change the shape of every existing emission.
    expect(emit).toHaveBeenCalledWith("#7f56d9");
    expect(emit.mock.calls[0]).toHaveLength(1);
  });

  it("passes the meta through when there is one, and tolerates no handler at all", () => {
    const emit = vi.fn();
    emitPick(emit, "#7f56d9", { token: "var(--x)" });
    expect(emit).toHaveBeenCalledWith("#7f56d9", { token: "var(--x)" });
    expect(() => emitPick(undefined, "#7f56d9", undefined)).not.toThrow();
  });
});

describe("resolveCssColor", () => {
  it("short-circuits on the pure parser, appending nothing to the host", () => {
    const host = document.createElement("div");
    document.body.append(host);
    expect(resolveCssColor(host, "rgb(127, 86, 217)")).toBe("#7f56d9");
    expect(host.childElementCount).toBe(0);
  });

  it("rejects a value the CSSOM refuses, rather than inheriting a plausible colour through it", () => {
    const host = document.createElement("div");
    host.style.color = "rgb(255, 0, 0)";
    document.body.append(host);
    // The probe is a FRESH element per call, so a rejected assignment leaves `style.color` empty —
    // which is how a typo is told apart from a real colour that happens to match the surrounding text.
    expect(resolveCssColor(host, "not-a-color")).toBeNull();
    // Whatever the answer, the probe never survives the call: it would be a stray zero-sized node in
    // the caller's tree, and it is measured by `test:visual` as part of every picker page.
    expect(host.childElementCount).toBe(0);
  });

  it("RESOLVES a named CSS colour, which is the one place a swatch outruns the value", () => {
    const host = document.createElement("div");
    document.body.append(host);
    // `parseColor` refuses `red` by design — 148 keywords is a table this library will not ship — so it
    // is not a legal `value.color`. But the probe does not parse, it ASKS THE BROWSER, and the browser
    // hands back `rgb(255, 0, 0)`. So a named swatch is pickable and emits the hex it resolved to. The
    // dev warning must not claim otherwise: it named this case for months while the code accepted it.
    expect(resolveCssColor(host, "red")).toBe("#ff0000");
    expect(resolveCssColor(host, "rebeccapurple")).toBe("#663399");
  });
});
