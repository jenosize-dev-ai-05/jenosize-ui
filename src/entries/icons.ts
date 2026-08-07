/* `jenosize-ui/icons` — the core catalogue (the 2,007 Lucide line icons, ISC).
 *
 * The other four families are siblings of this subpath: `jenosize-ui/icons/payment`, `/app`,
 * `/integration`, `/flag`. They are NOT re-exported here — one barrel holding all 2,643 exports
 * would make every consumer's editor resolve all of them for a single import, and the family prefix
 * exists precisely so each family can stay in its own module. See docs/icon-policy.md.
 *
 * This is the ONLY tier. The library's own chrome imports from `../components/icons/core` too —
 * there is no private house glyph set holding a second drawing of a glyph that already ships here. */
export * from "../components/icons/core";
export type { IconProps, IconComponent, GlyphProps, GlyphComponent, BrandIconProps } from "../components/icons/shared";
