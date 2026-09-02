/**
 * Fonts, and the one runtime dependency this component has that is not a package.
 *
 * MapLibre renders every label from **SDF glyph atlases** fetched from the style's `glyphs` URL
 * template (`…/{fontstack}/{range}.pbf`, 256 codepoints per range). It does **not** use the page's
 * webfonts — the canvas cannot see them — so the map's type is a separate decision from the app's.
 *
 * Phase 0 chose **OpenFreeMap's hosted atlas** (option (a) of `02-engine-and-style.md` §4), and the
 * Thai question that section called "the single most embarrassing failure mode available here" was
 * settled by decoding the actual `.pbf` rather than trusting a `200`:
 *
 * | Probe | Result |
 * | ----- | ------ |
 * | `Noto Sans Regular`, range `3584-3839` | **87 of 87** assigned Thai codepoints, ALL with bitmaps |
 * | Combining marks — U+0E31, 0E34, 0E38–0E3A, 0E47–0E4C | **15 of 15**, advances 0–3 so they stack |
 * | `Noto Sans Bold`, same range | full — the stack resolves to Noto Sans **Thai** Bold |
 *
 * So จังหวัด / อำเภอ / ตำบล render, with their vowels and tone marks. Re-run that probe if the
 * `GLYPHS_URL` below ever changes; it takes ten minutes and the failure it catches is silent
 * (a missing glyph renders as **nothing** — not a tofu box).
 *
 * ## Three facts the style generator must be written against
 *
 * 1. **Only THREE fontstacks exist**: `Noto Sans Regular`, `Noto Sans Bold`, `Noto Sans Italic`.
 *    There is **no Medium**, and `Inter` 404s. So a label hierarchy is Regular vs Bold — ask for a
 *    weight the atlas cannot serve and MapLibre falls back **silently**, which is why `FONT` below is
 *    a closed union rather than a string.
 * 2. **The fontstack name is a 23-font COMPOSITE** ("Noto Sans Regular, Noto Naskh Arabic Regular, …,
 *    Noto Sans Thai Regular, …") and the atlas is keyed by that whole string — but the server expands
 *    the short name, so request `"Noto Sans Regular"`. `"Noto Sans Thai Regular"` is **not** a served
 *    stack and asking for it gets nothing.
 * 3. **`maplibre-gl-rtl-text` does not help Thai.** Thai is LTR; that plugin is for Arabic and
 *    Hebrew. It is a plausible wrong turn, so it is named here to be refused.
 *
 * ## The §8 deviation, written down
 *
 * Map labels are **Noto Sans**; the app's Latin type is **Inter**. AGENTS §8 cares about exactly this
 * kind of inconsistency, so it is recorded rather than hidden — and it is narrower than
 * `02-engine-and-style.md` §4 feared: `--font-sans` is
 * `"Inter", "Inter Variable", "Noto Sans Thai", …`, so **Thai app text already renders in Noto Sans
 * Thai** and the map's Thai labels match a `<Table>` beside them exactly. **The mismatch is
 * Latin-only.**
 *
 * ## The other cost, which is not typographic
 *
 * A runtime dependency on `tiles.openfreemap.org` — free, no API key, and **no SLA**. That is why the
 * URL and the three stack names are ONE constant each: moving to self-hosted atlases, or to a
 * caller-supplied URL, is a config change and not a refactor.
 */

/** The glyph atlas. One constant — see the header for why that matters. */
export const GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";

/**
 * The three stacks the atlas actually serves. A closed union, not a string: asking for a weight that
 * does not exist (there is no Medium) fails **silently** — MapLibre substitutes and the label renders
 * in something else — which is precisely the case AGENTS §4 says must not be spelled `string`.
 */
export const FONT = {
  /** Body labels — places, roads, water. */
  regular: "Noto Sans Regular",
  /** The one emphasis step available. Countries, and the current drill level's own label. */
  bold: "Noto Sans Bold",
  /** Hydrography, by century-old cartographic convention — which is how water labels stay legible
   *  without spending colour on them (see `gen-map-style.mjs`'s header). */
  italic: "Noto Sans Italic",
} as const;

export type MapFont = (typeof FONT)[keyof typeof FONT];

/**
 * The label a feature shows, as a MapLibre expression.
 *
 * OpenMapTiles carries `name` (local), `name:en`, `name:latin`, `name:nonlatin` and per-language
 * `name:xx`. The reference styles stack Latin and non-Latin on **two lines**
 * (`concat(name:latin, "\n", name:nonlatin)`), which doubles every label's height and roughly doubles
 * collisions — on a province map that is the difference between labelled and not.
 *
 * **So the map speaks ONE language: the one the app already chose.** `locale` rides the provider
 * (AGENTS §4 — `src/lib/locale.ts`), so a Thai dashboard gets Thai place names with no extra prop,
 * and the fallback chain ends at `name`, which every feature has.
 *
 * `name:latin` sits in the chain ahead of `name` for a non-Latin locale's benefit: it is present far
 * more often than `name:en` and is the better romanisation when the requested language is missing.
 */
export function labelExpression(locale: string): unknown {
  // `"th-TH"` → `"th"`. OpenMapTiles keys are bare language subtags.
  const language = locale.split("-", 1)[0]?.toLowerCase() ?? "en";
  return [
    "coalesce",
    ["get", `name:${language}`],
    // Only useful when the requested language IS Latin-script; harmless otherwise, because
    // `coalesce` skips a missing property.
    ["get", "name:latin"],
    ["get", "name"],
  ];
}
