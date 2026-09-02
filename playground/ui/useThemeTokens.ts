import * as React from "react";

/**
 * Read `@theme` custom properties **off a real element**, so a value follows whatever theme that
 * element is actually in.
 *
 * ## Why this exists rather than a `mode: "light" | "dark"` argument
 *
 * The map's posters (`StaticMap`) paint SVG `fill` attributes, which are VALUES — a class cannot
 * reach them, so the ink has to be resolved in JS. It was resolved against a hard-coded `"light"`,
 * and because `captureBeyondViewport` does not scroll, **twelve of the thirteen maps in the page's
 * dark `fullPage` baseline are posters**: the dark baseline recorded light-mode ink and proved almost
 * nothing about the dark component.
 *
 * A `mode` argument would only have moved the problem, because this page has **two** independent
 * theme switches and a global hook can only see one:
 *
 * | switch | where the class lands | a `<html>` observer sees it |
 * | ------ | --------------------- | --------------------------- |
 * | the app's theme toggle | `.dark` on `<html>` | yes |
 * | `ExampleBlock`'s per-block preview | `.dark` on that block's wrapper | **no** |
 *
 * Reading `getComputedStyle` on the element itself sees both, because that is what the cascade is
 * for. Nothing has to know which switch moved, or that there are two.
 *
 * ## Why it re-reads on every render
 *
 * The two switches fail in opposite directions. The block toggle is React state, so the subtree
 * re-renders but no dependency of a `[]`-effect changes; the app toggle mutates a class on `<html>`,
 * which React never hears about at all. So: re-read after every commit (a handful of
 * `getPropertyValue` calls) **and** subscribe to `<html>`'s class. Either alone leaves one switch
 * broken, which is exactly how the first version of this shipped.
 */
export function useThemeTokens(ref: React.RefObject<Element | null>, names: readonly string[]): readonly string[] {
  const [values, setValues] = React.useState<readonly string[]>(() => names.map(() => ""));

  // The names are usually an inline array literal, so identity is useless as a dependency — the
  // CONTENT is what decides whether anything changed.
  const signature = names.join(",");

  const read = React.useCallback(() => {
    const node = ref.current;
    if (!node) return;
    const style = getComputedStyle(node);
    const next = names.map((name) => style.getPropertyValue(name).trim());
    setValues((current) => (current.length === next.length && current.every((v, i) => v === next[i]) ? current : next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, signature]);

  // After every commit — the per-block toggle's only signal.
  React.useLayoutEffect(read);

  // And the app-wide toggle, which mutates a class React never re-renders for.
  React.useEffect(() => {
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [read]);

  return values;
}

/** The five stops `MAP_DATA_SCALE` is cut from, as custom-property names. Kept beside the hook rather
 *  than at a call site because two posters and a swatch row all want the same ladder. */
export const DATA_SCALE_TOKENS = [
  "--color-utility-brand-300",
  "--color-utility-brand-400",
  "--color-utility-brand-500",
  "--color-utility-brand-600",
  "--color-utility-brand-700",
] as const;

/** A semantic tone's solid fill — `TONE_STOPS.fill` is stop 500, and these are the hues
 *  `gen-map-style.mjs`'s `TONE_HUES` maps the six tones onto. */
export const TONE_FILL_TOKENS = {
  neutral: "--color-utility-neutral-500",
  brand: "--color-utility-brand-500",
  success: "--color-utility-green-500",
  warning: "--color-utility-amber-500",
  error: "--color-utility-red-500",
  info: "--color-utility-blue-500",
} as const;

/**
 * Which theme an element is actually in — `"light"` or `"dark"`.
 *
 * For the places that must index a GENERATED table (`MAP_SEQUENTIAL_SCALES[mode]`,
 * `MAP_TONE_COLORS[mode]`) rather than read a token: those tables are the authority on what the map
 * paints, so a reference that showed CSS-resolved values instead would be documenting the cascade
 * rather than the component.
 *
 * Derived from the page surface's own LIGHTNESS rather than from a `.dark` lookup, for the reason
 * `useThemeTokens` exists: `ExampleBlock`'s per-block preview puts `.dark` on a wrapper, so
 * `documentElement.classList` gives the wrong answer inside it. Lightness is what the cascade already
 * resolved, and it cannot disagree with what the reader sees.
 */
export function useResolvedMode(ref: React.RefObject<Element | null>): "light" | "dark" {
  const [page] = useThemeTokens(ref, ["--color-bg-primary"]);
  return lightnessOf(page ?? "") < 0.5 ? "dark" : "light";
}

/** A rough 0–1 lightness for the two forms `theme.css` actually emits — `oklch(L …)` and `#rrggbb`.
 *  Rough is enough: the only question is which side of the middle the page surface sits on, and the
 *  two answers are near-white and near-black. Anything unparseable reads as light, which is the same
 *  default `useThemeTokens` starts at before its first read. */
function lightnessOf(value: string): number {
  const oklch = /^oklch\(\s*([\d.]+)(%?)/.exec(value);
  if (oklch) return Number(oklch[1]) / (oklch[2] === "%" ? 100 : 1);
  const hex = /^#([\da-f]{6})$/i.exec(value.trim());
  if (!hex) return 1;
  const n = Number.parseInt(hex[1] ?? "ffffff", 16);
  // Rec. 601 luma — cheap, and precise enough for a two-way test.
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
