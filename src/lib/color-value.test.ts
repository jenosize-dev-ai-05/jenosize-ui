import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ALPHA_STEPS,
  clampAlpha,
  convertKind,
  formatColor,
  hsvaToRgba,
  hueColor,
  parseColor,
  parseCss,
  readableOn,
  relativeLuminance,
  rgbaToHsva,
  sameColor,
  toCss,
  toHex,
  type ColorFormat,
  type Hsva,
} from "./color-value";

const PURPLE = { r: 127, g: 86, b: 217, a: 1 };

describe("parseColor", () => {
  it.each([
    ["#7f56d9", { r: 127, g: 86, b: 217, a: 1 }],
    ["#7F56D9", { r: 127, g: 86, b: 217, a: 1 }],
    ["#0c5", { r: 0, g: 204, b: 85, a: 1 }],
    ["#0c58", { r: 0, g: 204, b: 85, a: 0.53 }],
    ["#7f56d980", { r: 127, g: 86, b: 217, a: 0.5 }],
    ["rgb(127, 86, 217)", { r: 127, g: 86, b: 217, a: 1 }],
    ["rgba(127, 86, 217, 0.5)", { r: 127, g: 86, b: 217, a: 0.5 }],
    ["rgb(127 86 217)", { r: 127, g: 86, b: 217, a: 1 }],
    ["rgb(127 86 217 / 50%)", { r: 127, g: 86, b: 217, a: 0.5 }],
    ["rgb(127, 86, 217 / 0.5)", { r: 127, g: 86, b: 217, a: 0.5 }],
    ["transparent", { r: 0, g: 0, b: 0, a: 0 }],
    ["  #7F56D9  ", { r: 127, g: 86, b: 217, a: 1 }],
  ])("parses %s", (css, expected) => {
    expect(parseColor(css)).toEqual(expected);
  });

  it("parses hsl in both syntaxes", () => {
    expect(parseColor("hsl(0, 100%, 50%)")).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor("hsl(120 100% 50% / 0.5)")).toEqual({ r: 0, g: 255, b: 0, a: 0.5 });
  });

  it("parses our own hsb display notation, so the value input round-trips", () => {
    expect(parseColor("hsb(0, 100%, 100%)")).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor("hsv(240, 100%, 100%)")).toEqual({ r: 0, g: 0, b: 255, a: 1 });
  });

  it("wraps hue and clamps out-of-range channels rather than producing NaN", () => {
    expect(parseColor("hsl(-90, 100%, 50%)")).toEqual(parseColor("hsl(270, 100%, 50%)"));
    expect(parseColor("rgb(300, -20, 217)")).toEqual({ r: 255, g: 0, b: 217, a: 1 });
  });

  it.each(["red", "rebeccapurple", "#12345", "rgb(1, 2)", "rgb(1, 2, 3, 4, 5)", "oklch(0.7 0.1 250)", ""])("returns null for %s", (css) => {
    expect(parseColor(css)).toBeNull();
  });
});

describe("dev warnings", () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // `vi.spyOn` hands back the SAME spy on a second call in one file, so re-installing it per test
    // without restoring would accumulate calls across cases.
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    warn.mockRestore();
  });

  it("warns by name for a named colour, and says what to pass instead", () => {
    expect(parseColor("red")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("Named colours are not supported");
  });

  it("names WHICH unsupported shape a gradient carried, rather than just refusing it", () => {
    expect(parseCss("linear-gradient(to bottom right, #ff0000 0%, #0000ff 100%)")).toBeNull();
    expect(String(warn.mock.calls[0]?.[0])).toContain("keyword direction");
  });

  it("stays quiet on every value it can parse, gradients included", () => {
    parseColor("#7f56d9");
    parseColor("rgba(1, 2, 3, 0.5)");
    parseCss("#7f56d9");
    parseCss("linear-gradient(135deg, #ff0000 0%, #0000ff 100%)");
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("alpha is quantised to 1%", () => {
  it("is the coarsest of the three notations, so every hop is a fixed point", () => {
    expect(ALPHA_STEPS).toBe(100);
    for (let step = 0; step <= ALPHA_STEPS; step++) {
      const a = step / ALPHA_STEPS;
      // hex is the lossiest hop — 8 bits in, 1% back out.
      expect(parseColor(toHex({ ...PURPLE, a }))?.a).toBe(a);
    }
  });

  it("clamps and repairs a non-finite alpha instead of poisoning the channel", () => {
    expect(clampAlpha(2)).toBe(1);
    expect(clampAlpha(-1)).toBe(0);
    expect(clampAlpha(NaN)).toBe(1);
    expect(clampAlpha(0.333)).toBe(0.33);
  });
});

describe("round trips", () => {
  // 1. HSV survives a round trip through 8-bit RGB, including at every degenerate corner — which is
  //    only true because the previous HSVA is carried back in.
  it.each([
    { h: 259, s: 0.6, v: 0.85, a: 1 },
    { h: 259, s: 0, v: 1, a: 1 }, // white — s undefined
    { h: 259, s: 0.6, v: 0, a: 1 }, // black — h AND s undefined
    { h: 0, s: 0, v: 0.5, a: 0.5 }, // grey, half alpha
    { h: 360, s: 1, v: 1, a: 0 }, // fully transparent red
  ])("hsva survives a round trip: %o", (hsva: Hsva) => {
    const back = rgbaToHsva(hsvaToRgba(hsva), hsva);
    // Hue is the COARSEST axis of the three, so its bound is half a degree, not five decimals: it is
    // derived from ratios BETWEEN 8-bit channels, so the trip quantises it twice. The degenerate rows
    // below come back exact — but only because the carry hands the old hue straight back, which is
    // the thing being tested. Tightening this would just re-assert the carry and hide the real bound.
    expect(back.h).toBeCloseTo(wrap(hsva.h), 0);
    expect(back.s).toBeCloseTo(hsva.s, 2);
    expect(back.v).toBeCloseTo(hsva.v, 2);
    expect(back.a).toBe(hsva.a);
  });

  // 2. hex / rgb / css are LOSSLESS — they serialize 8-bit channels directly.
  it.each(["hex", "rgb", "css"] as const)("%s is exact", (format: ColorFormat) => {
    const rgba = { r: 127, g: 86, b: 217, a: 0.5 };
    expect(parseColor(formatColor(rgba, format))).toEqual(rgba);
    expect(parseColor(formatColor({ ...rgba, a: 1 }, format))).toEqual({ ...rgba, a: 1 });
  });

  // 3. hsl / hsb are LOSSY BY CONSTRUCTION and the invariant is a TOLERANCE, not equality.
  //    They serialize to rounded integer degrees and percentages, so demanding equality here would
  //    encode a false invariant — and the test would have to be weakened later under pressure, which
  //    is strictly worse than stating the real bound now. Do not "fix" this to `toEqual`.
  it.each(["hsl", "hsb"] as const)("%s round-trips within 1/255 per channel", (format: ColorFormat) => {
    const rgba = { r: 127, g: 86, b: 217, a: 0.5 };
    const back = parseColor(formatColor(rgba, format));
    expect(back).not.toBeNull();
    for (const k of ["r", "g", "b"] as const) expect(Math.abs(back![k] - rgba[k])).toBeLessThanOrEqual(1);
    // Alpha is NOT part of the tolerance — it is quantised, so it must be exact in all five formats.
    expect(back!.a).toBe(rgba.a);
  });
});

const wrap = (h: number) => ((h % 360) + 360) % 360;

describe("rgbaToHsva sticky carry", () => {
  it("keeps the hue when the colour goes grey", () => {
    const prev = { h: 259, s: 0.6, v: 0.85, a: 1 };
    expect(rgbaToHsva({ r: 128, g: 128, b: 128, a: 1 }, prev).h).toBe(259);
  });

  it("keeps BOTH hue and saturation at black, so a drag into the corner comes back out", () => {
    const prev = { h: 259, s: 0.6, v: 0.85, a: 1 };
    const black = rgbaToHsva({ r: 0, g: 0, b: 0, a: 1 }, prev);
    expect(black.h).toBe(259);
    expect(black.s).toBe(0.6);
    expect(black.v).toBe(0);
  });

  it("reports the raw undefined 0 when there is no previous value to carry", () => {
    expect(rgbaToHsva({ r: 0, g: 0, b: 0, a: 1 }).h).toBe(0);
  });

  it("does not touch a hue that IS defined", () => {
    const prev = { h: 12, s: 1, v: 1, a: 1 };
    expect(rgbaToHsva({ r: 0, g: 0, b: 255, a: 1 }, prev).h).toBe(240);
  });
});

describe("formatColor", () => {
  it.each([
    ["hex", "#7f56d9"],
    ["rgb", "rgb(127, 86, 217)"],
    ["css", "rgb(127 86 217)"],
    ["hsl", "hsl(259, 63%, 59%)"],
    ["hsb", "hsb(259, 60%, 85%)"],
  ])("renders %s", (format, expected) => {
    expect(formatColor(PURPLE, format as ColorFormat)).toBe(expected);
  });

  it.each([
    ["hex", "#7f56d980"],
    ["rgb", "rgba(127, 86, 217, 0.5)"],
    ["css", "rgb(127 86 217 / 0.5)"],
    ["hsl", "hsla(259, 63%, 59%, 0.5)"],
    ["hsb", "hsb(259, 60%, 85%, 0.5)"],
  ])("renders %s with alpha", (format, expected) => {
    expect(formatColor({ ...PURPLE, a: 0.5 }, format as ColorFormat)).toBe(expected);
  });

  it("emits lowercase hex, so two equal colours are also two equal strings", () => {
    expect(toHex({ r: 255, g: 171, b: 0, a: 1 })).toBe("#ffab00");
  });
});

describe("sameColor — the echo guard", () => {
  it("matches across notations", () => {
    expect(sameColor("#7F56D9", "rgb(127, 86, 217)")).toBe(true);
    expect(sameColor("#7f56d980", "rgba(127, 86, 217, 0.5)")).toBe(true);
  });

  it("separates colours that differ only in alpha", () => {
    expect(sameColor("#7f56d9", "#7f56d980")).toBe(false);
  });

  it("calls two UNPARSEABLE strings different, or a typo would read as unchanged", () => {
    expect(sameColor("nope", "nope")).toBe(false);
  });
});

describe("hueColor / readableOn", () => {
  it.each([
    [0, "#ff0000"],
    [120, "#00ff00"],
    [240, "#0000ff"],
    [360, "#ff0000"],
  ])("hueColor(%s)", (h, expected) => {
    expect(hueColor(h)).toBe(expected);
  });

  it("picks the readout tone from luminance, not from a hard-coded white", () => {
    expect(readableOn({ r: 255, g: 255, b: 0, a: 1 })).toBe("dark"); // bright yellow
    expect(readableOn({ r: 127, g: 86, b: 217, a: 1 })).toBe("light");
    expect(readableOn({ r: 0, g: 0, b: 0, a: 1 })).toBe("light");
  });

  it("agrees with WCAG at the endpoints", () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0, a: 1 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255, a: 1 })).toBeCloseTo(1, 6);
  });
});

describe("toCss / parseCss", () => {
  it("round-trips a solid", () => {
    expect(toCss({ kind: "solid", color: "#7f56d9" })).toBe("#7f56d9");
    expect(parseCss("rgb(127, 86, 217)")).toEqual({ kind: "solid", color: "#7f56d9" });
  });

  it("serializes every gradient type, approximating diamond as a closest-side radial", () => {
    const stops = [
      { color: "#ff0000", offset: 0 },
      { color: "#0000ff", offset: 1 },
    ];
    expect(toCss({ kind: "gradient", type: "linear", angle: 135, stops })).toBe("linear-gradient(135deg, #ff0000 0%, #0000ff 100%)");
    expect(toCss({ kind: "gradient", type: "angular", angle: 90, stops })).toBe("conic-gradient(from 90deg, #ff0000 0%, #0000ff 100%)");
    expect(toCss({ kind: "gradient", type: "radial", angle: 0, stops })).toBe("radial-gradient(#ff0000 0%, #0000ff 100%)");
    expect(toCss({ kind: "gradient", type: "diamond", angle: 0, stops })).toBe("radial-gradient(closest-side, #ff0000 0%, #0000ff 100%)");
  });
});

describe("parseCss — the gradient half", () => {
  const STOPS = [
    { color: "#ff0000", offset: 0 },
    { color: "#0000ff", offset: 1 },
  ];

  // The invariant the whole union exists to buy: a value survives the string and comes back itself.
  it.each([
    { kind: "gradient", type: "linear", angle: 135, stops: STOPS },
    { kind: "gradient", type: "angular", angle: 90, stops: STOPS },
    { kind: "gradient", type: "radial", angle: 0, stops: STOPS },
    { kind: "gradient", type: "diamond", angle: 0, stops: STOPS },
  ] as const)("round-trips a $type gradient", (value) => {
    expect(parseCss(toCss(value))).toEqual(value);
  });

  it("round-trips three stops and a translucent one", () => {
    const value = {
      kind: "gradient",
      type: "linear",
      angle: 45,
      stops: [
        { color: "#ff0000", offset: 0 },
        { color: "#00ff0080", offset: 0.5 },
        { color: "#0000ff", offset: 1 },
      ],
    } as const;
    expect(parseCss(toCss(value))).toEqual(value);
  });

  it("normalises the angle, so 720deg and 0deg are one value", () => {
    const spun = toCss({ kind: "gradient", type: "linear", angle: 720, stops: STOPS });
    expect(spun).toBe("linear-gradient(0deg, #ff0000 0%, #0000ff 100%)");
    expect(parseCss(spun)).toEqual({ kind: "gradient", type: "linear", angle: 0, stops: STOPS });
  });

  it("reads a stop written in a NON-hex notation, and a comma inside it", () => {
    expect(parseCss("linear-gradient(90deg, rgb(255, 0, 0) 0%, rgb(0, 0, 255) 100%)")).toEqual({
      kind: "gradient",
      type: "linear",
      angle: 90,
      stops: STOPS,
    });
  });

  it("spaces stops evenly when the CSS omits their percentages", () => {
    expect(parseCss("linear-gradient(90deg, #ff0000, #00ff00, #0000ff)")?.kind).toBe("gradient");
    const v = parseCss("linear-gradient(90deg, #ff0000, #00ff00, #0000ff)");
    expect(v?.kind === "gradient" && v.stops.map((s) => s.offset)).toEqual([0, 0.5, 1]);
  });

  // The four refusals are PINNED, not discovered: each returns null rather than a wrong value.
  it.each([
    ["a keyword direction", "linear-gradient(to bottom right, #ff0000 0%, #0000ff 100%)"],
    ["an interpolation hint", "linear-gradient(in oklab, #ff0000 0%, #0000ff 100%)"],
    ["a radial shape and position", "radial-gradient(circle at 30% 40%, #ff0000 0%, #0000ff 100%)"],
    ["a bare-percentage colour hint", "linear-gradient(90deg, #ff0000 0%, 30%, #0000ff 100%)"],
  ])("refuses %s", (_why, css) => {
    expect(parseCss(css)).toBeNull();
  });

  it("refuses a gradient with fewer than two stops", () => {
    expect(parseCss("linear-gradient(90deg, #ff0000 0%)")).toBeNull();
  });

  it("still refuses a gradient function it does not model", () => {
    expect(parseCss("repeating-linear-gradient(90deg, #ff0000 0%, #0000ff 100%)")).toBeNull();
  });
});

describe("convertKind", () => {
  it("seeds a gradient from the solid the user was looking at, turning the hue for the far stop", () => {
    expect(convertKind({ kind: "solid", color: "#7f56d9" }, "gradient")).toEqual({
      kind: "gradient",
      type: "linear",
      angle: 90,
      stops: [
        { color: "#7f56d9", offset: 0 },
        // 60° round from 259°, at the SAME saturation and value — two opaque ends, not one colour
        // dissolving. A fade to transparent was the old seed and is now an authored choice.
        { color: "#d956b0", offset: 1 },
      ],
    });
  });

  it("steps VALUE instead where there is no hue to turn, so a grey seed is still two colours", () => {
    // s === 0, so every rotation lands back on the same grey; the same branch catches a near-black,
    // where a turned hue is invisible for want of light to carry it.
    expect(convertKind({ kind: "solid", color: "#808080" }, "gradient")).toMatchObject({
      stops: [
        { color: "#808080", offset: 0 },
        { color: "#151515", offset: 1 },
      ],
    });
    expect(convertKind({ kind: "solid", color: "#000000" }, "gradient")).toMatchObject({
      stops: [
        { color: "#000000", offset: 0 },
        { color: "#6b6b6b", offset: 1 },
      ],
    });
  });

  it("carries the ALPHA into the far stop — a tab switch does not discard the opacity you set", () => {
    expect(convertKind({ kind: "solid", color: "#7f56d980" }, "gradient")).toMatchObject({
      stops: [
        { color: "#7f56d980", offset: 0 },
        { color: "#d956b080", offset: 1 },
      ],
    });
  });

  it("takes the FIRST stop going back, which is the answer a swatch can predict", () => {
    const grad = {
      kind: "gradient",
      type: "linear",
      angle: 90,
      stops: [
        { color: "#00ff00", offset: 0 },
        { color: "#0000ff", offset: 1 },
      ],
    } as const;
    expect(convertKind(grad, "solid")).toEqual({ kind: "solid", color: "#00ff00" });
  });

  it("is the identity when the kind already matches", () => {
    const v = { kind: "solid", color: "#7f56d9" } as const;
    expect(convertKind(v, "solid")).toBe(v);
  });
});
