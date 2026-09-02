/**
 * The cluster bubble's colour — **the one defect a pixel baseline actively hides.**
 *
 * A baseline records what was painted, never whether it could be read, so a white numeral on a
 * near-white bubble passes it forever. That is what shipped: `bg-utility-brand-{300,500,700}` against
 * `text-fg-white`, measuring **3.90 / 3.33 / 1.70** in dark. Across the six hues a cluster can take,
 * the pairing failed **22 of 36** hue × band × mode cells.
 *
 * The cause is one sentence, and it is the rule worth keeping: **never pair a theme-CONSTANT
 * foreground with a token that inverts.** `fg-white` is white in both modes; every `utility-*` stop
 * swaps. The contrast numbers themselves are proven by `pnpm contrast` and by `gen-map-style.mjs`
 * (which fails the build rather than emitting an unreadable cell). What THIS file proves is the
 * structural half those two cannot see: that the DOM renderer and the WebGL renderer still describe
 * the same bubble.
 */
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BUBBLE_FILL, MapMarker } from "./markers";
import { MAP_CLUSTER_FILLS } from "./style-colors.generated";

import type { MapTone } from "./style-colors.generated";

const TONES: readonly MapTone[] = ["neutral", "brand", "success", "warning", "error", "info"];

describe("the cluster bubble", () => {
  it("covers every tone — a missing key is a bubble with no fill and no error", () => {
    for (const tone of TONES) expect(BUBBLE_FILL[tone], tone).toBeTruthy();
    expect(new Set(Object.keys(BUBBLE_FILL))).toEqual(new Set(TONES));
  });

  it("names the SAME stop the WebGL renderer resolves — a layer crossing ~300 points must not change colour", () => {
    /* `paint.ts` reads `MAP_CLUSTER_FILLS` as hex; `markers.tsx` writes classes over the same tokens.
     * They cannot be compared by value (one is `#e9d7fe`, the other is `bg-utility-brand-200`), so
     * what is checked is that both name the same HUE and the same STOP — which is the thing that
     * would actually drift. The generator's own doc records why the stop is 200. */
    for (const tone of TONES) {
      const hue = { neutral: "neutral", brand: "brand", success: "green", warning: "amber", error: "red", info: "blue" }[tone];
      expect(BUBBLE_FILL[tone], tone).toContain(`bg-utility-${hue}-200`);
      // And the generated table really does hold that tone, in both modes.
      expect(MAP_CLUSTER_FILLS.light[tone].fill, tone).toMatch(/^#[0-9a-f]{6}$/);
      expect(MAP_CLUSTER_FILLS.dark[tone].fill, tone).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("takes a label colour that INVERTS with the theme, which is the whole bug", () => {
    /* `text-primary` resolves near-black in light and near-white in dark, so the pair tracks the fill
     * instead of desynchronising from it. A CONSTANT foreground is what shipped, and it was wrong in
     * one theme for four of the six hues — this inequality is the structural statement of the fix. */
    for (const tone of TONES) {
      expect(MAP_CLUSTER_FILLS.light[tone].text, tone).not.toBe(MAP_CLUSTER_FILLS.dark[tone].text);
    }
  });

  it("does NOT step its tint by count — that was measured impossible, and the diameter carries it", () => {
    /* Only stops 50–300 clear 4.5 for every hue in both themes, and that pale window is where amber
     * and green bunch — so no three-stop ladder is both readable and separable. If this ever becomes
     * a per-band table again, the contrast floors in `gen-map-style.mjs` are what must justify it. */
    const distinct = new Set(TONES.map((tone) => BUBBLE_FILL[tone]));
    expect(distinct.size).toBe(TONES.length);
  });
});

describe("the ring shape", () => {
  it("carries its `tone` on the element the border reads from", () => {
    /* `borderColor: "currentColor"` with the tone class on an `sr-only` CHILD painted the ring in
     * whatever text colour it inherited — a child cannot set its parent's colour. One of the seven
     * shapes silently ignored its `tone`, and the appendix's old hand-rolled swatch hid it by
     * hard-coding brand instead of rendering this component. */
    for (const [tone, expected] of [
      ["error", "text-utility-red-500"],
      ["success", "text-utility-green-500"],
    ] as const) {
      const { container, unmount } = render(<MapMarker shape="ring" tone={tone} />);
      const ring = container.querySelector<HTMLElement>("[style*='border-color']");
      expect(ring, tone).not.toBeNull();
      // The class that resolves `currentColor` must be on the SAME element as the border.
      expect(ring?.className, tone).toContain(expected);
      unmount();
    }
  });

  it("gives every shape the same outer geometry, so the anchor cannot drift per shape", () => {
    // One wrapper for all seven — a shape that rendered its own is how one of them ends up untappable.
    for (const shape of ["pin", "dot", "ring", "teardrop", "label", "icon", "avatar"] as const) {
      const { container, unmount } = render(<MapMarker shape={shape} tone="brand" name="x" />);
      const outer = container.firstElementChild;
      expect(outer?.className, shape).toContain("relative");
      // The 44px hit pad is inside every one of them.
      expect(container.querySelector(".size-11"), shape).not.toBeNull();
      unmount();
    }
  });
});
