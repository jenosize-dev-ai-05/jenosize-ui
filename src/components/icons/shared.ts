/* The prop contract every icon in this library takes — Tier 1 (the internal house glyphs in
 * `house.tsx`) and Tier 2 (the generated public catalogue) alike. Deliberately NARROW: it is
 * `className` for size + colour and nothing else.
 *
 * What it excludes, and why (AGENTS §4 / §7):
 *   - no `size={16}` — a bare number for a vocabulary we own; `className="size-4"` already says it
 *   - no `color="#000"` — an arbitrary colour prop, forbidden outright; icons inherit `currentColor`
 *   - no `...SVGProps` spread — a caller could then override `viewBox`/`stroke`/`fill`, and
 *     `className` is layout-only, never a way to restyle internals
 *
 * Untitled UI's own icons ship `FC<SVGProps<SVGSVGElement> & { color?: string; size?: number }>`.
 * Assigning one to `IconComponent` needs no cast: by prop contravariance a component that accepts
 * MORE props is assignable where one accepting FEWER is expected. That is what lets the generated
 * catalogue re-export upstream components under our narrower public type.
 */
import type * as React from "react";

export interface IconProps {
  /** Sizing/colour classes for the `<svg>` (e.g. `size-4 text-quaternary`). */
  className?: string;
  /** Stroke weight. Default 2; components that need a heavier glyph pass their own. */
  strokeWidth?: number;
}

export type IconComponent = React.FC<IconProps>;

/**
 * A glyph whose stroke weight is baked into the drawing (set on the `<path>`, or expressed as a
 * fill) rather than being a caller-tunable axis. It takes `className` and nothing else.
 *
 * This is a separate type on purpose: declaring `strokeWidth` on a glyph that ignores it would be
 * a prop that lies, which is the failure mode §4 exists to prevent.
 */
export interface GlyphProps {
  className?: string;
}

export type GlyphComponent = React.FC<GlyphProps>;

/**
 * A brand mark — a card network, an app logo, an integration. Not a glyph and not tone-able through
 * `currentColor`: these are multi-colour trademarks, so they carry their own literal hex (the
 * sanctioned exception to the token rule, annotated `raw-ramp-ok` at each site).
 *
 * They also do NOT sit on one grid. A payment mark is 34×24, an app mark 20×20 or 24×24 — the aspect
 * ratios genuinely differ and normalising them would distort the trademark. So size a non-square
 * mark on ONE axis (`className="h-6"`) and let the other follow its `viewBox`.
 */
export interface BrandIconProps {
  /** Sizing classes for the `<svg>`. Layout only. */
  className?: string;
  /**
   * `color` is the trademark as published; `mono` is the flat single-colour cut, for a dense row or a
   * disabled state. Only the marks that upstream draws twice accept it — the rest ignore it because
   * there is no second drawing to switch to.
   * @default "color"
   */
  tone?: "color" | "mono";
}
