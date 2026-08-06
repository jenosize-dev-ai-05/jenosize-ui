/* `jenosizeui/icons` — the core catalogue (the 1,100+ Untitled UI line icons).
 *
 * The other five families are siblings of this subpath: `jenosizeui/icons/payment`, `/app`,
 * `/integration`, `/flag`, `/file`. They are NOT re-exported here — one barrel holding ~1,900
 * exports would make every consumer's editor resolve all of them for a single import, and the
 * family prefix exists precisely so each family can stay in its own module. See docs/icon-policy.md.
 *
 * NOT the internal house glyph set (`src/components/icons/house.tsx`), which stays private so the
 * library's own chrome never depends on an optional peer. */
export * from "../components/icons/core";
export type { IconProps, IconComponent, GlyphProps, GlyphComponent, BrandIconProps } from "../components/icons/shared";
