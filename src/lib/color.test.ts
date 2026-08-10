import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { FEATURED_HALO } from "../components/progress-steps/shared";

import { SKEUOMORPHIC_LAYERS } from "./color";

/* `SKEUOMORPHIC_LAYERS` is the ONE deliberate duplication of a token value in this library: it spells
 * out what `shadow-skeuomorphic` expands to, because a site that needs the skeuomorphic box AND an
 * outer halo has to put both in a single `box-shadow` value.
 *
 * Two facts force that, both measured rather than assumed:
 *   · `src/lib/cn.ts` registers `skeuomorphic` in the box-shadow merge group, so two `shadow-*`
 *     classes never both survive `cn()`.
 *   · `--shadow-skeuomorphic` is an `@theme` shadow, and Tailwind v4 inlines those into the utility
 *     instead of publishing a `:root` custom property — so `shadow-[var(--shadow-skeuomorphic),…]`
 *     resolves to `none` in the browser.
 *
 * A duplication that nothing checks is a duplication that drifts, so this reads `theme.css` and pins
 * the two against each other. If the token is ever retuned, this fails and names the new value. */

// Read from the repo root: vitest runs there, and `import.meta.url` is not a file: URL under the
// jsdom transform, which is how the first spelling of this line failed.
const THEME = readFileSync("src/styles/theme.css", "utf8");

/** The token's value, normalised the way a Tailwind arbitrary value has to spell it: no spaces
 *  (underscores stand in), and no space around the `/` of an alpha slash. */
function normalise(cssValue: string): string {
  return cssValue
    .trim()
    .replaceAll(/\s*\/\s*/g, "/")
    .replaceAll(/,\s+/g, ",")
    .replaceAll(/\s+/g, "_");
}

describe("SKEUOMORPHIC_LAYERS", () => {
  it("matches --shadow-skeuomorphic in theme.css exactly", () => {
    const declared = /--shadow-skeuomorphic:\s*([^;]+);/.exec(THEME)?.[1];
    expect(declared, "--shadow-skeuomorphic is no longer declared in theme.css").toBeTruthy();
    expect(SKEUOMORPHIC_LAYERS).toBe(normalise(declared!));
  });

  // A Tailwind arbitrary value cannot contain a bare space, so a layer list that grew one would
  // compile to nothing at all — silently, which is the failure mode this whole file exists to catch.
  it("is spellable as a Tailwind arbitrary value", () => {
    expect(SKEUOMORPHIC_LAYERS).not.toContain(" ");
    expect(SKEUOMORPHIC_LAYERS.split(",").length).toBe(3);
  });

  /* The reason this constant exists: `FEATURED_HALO` must carry the skeuomorphic layers itself, because
   * two `shadow-*` classes cannot both survive `cn()`. It must ALSO be a COMPLETE literal — building it
   * as an interpolated template compiles to no CSS at all, which is how it first shipped: the class name
   * in the DOM, one layer painted, and nothing failing anywhere. */
  it("is carried, verbatim, by the composed featured halo", () => {
    expect(FEATURED_HALO).toContain(SKEUOMORPHIC_LAYERS);
    expect(FEATURED_HALO).not.toContain("${");
    expect(FEATURED_HALO.startsWith("shadow-[")).toBe(true);
    expect(FEATURED_HALO).toContain("0_0_0_4px_var(--color-fg-brand-secondary)");
  });
});
