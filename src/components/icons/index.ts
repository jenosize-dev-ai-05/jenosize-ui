/* Tier 1 — the internal house glyph set. Kept as a barrel so the ~22 existing
 * `from "../icons"` import sites are untouched by the split into house.tsx + shared.ts.
 *
 * NOT the public icon surface: that is Tier 2 (`@jenosize/ui/icons`), which re-exports the
 * generated catalogue from `./core`. See `docs/icon-policy.md` for why the two are separate. */
export * from "./house";
export type { GlyphProps, IconProps, GlyphComponent, IconComponent } from "./shared";
