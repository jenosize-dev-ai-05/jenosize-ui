/* The library's semantic COLOR system — the single source of truth for the `color`
 * axis shared by `Badge`, `Button`, and `Indicator` (AGENTS §7 token discipline).
 *
 * Six SEMANTIC tones, orthogonal to a component's `variant` (emphasis/shape):
 *   neutral · brand · success · warning · error · info
 *
 * There is no free-form / arbitrary color — that is the opinionated golden rule. The
 * old categorical palette (blue/indigo/purple/pink/orange/teal) was removed; `info`
 * is the one blue tone (it aliases the categorical `blue` ramp in `theme.css`).
 *
 * Each record below is a per-tone map of Tailwind utilities over @theme SEMANTIC roles
 * ONLY (no raw ramp stops, no hex). A component picks the surface(s) it supports and
 * composes them with `cn()` alongside its own geometry — exactly like `avatar/shared.ts`.
 * This kills the per-color `Record<Color,string>` maps each component used to re-declare.
 */

export type SemanticColor = "neutral" | "brand" | "success" | "warning" | "error" | "info";

/** Canonical order — playground reference grids + docs iterate this. */
export const SEMANTIC_COLORS = ["neutral", "brand", "success", "warning", "error", "info"] as const;

export function isSemanticColor(x: unknown): x is SemanticColor {
  return typeof x === "string" && (SEMANTIC_COLORS as readonly string[]).includes(x);
}

/* ── SOLID — a filled surface with a white (`fg-on-brand`) label ────────────────
 * Button `primary`, Badge `solid`, Indicator fill. Every fill clears WCAG AA for a
 * white label (success/warning are the -700 stops; `info` is the label-safe blue-600
 * `bg-info`, NOT the sub-AA verified seal). Proven by `pnpm contrast`. */
export const SOLID: Record<SemanticColor, string> = {
  neutral: "bg-bg-neutral-solid text-fg-on-brand",
  brand: "bg-bg-brand text-fg-on-brand",
  success: "bg-bg-success-solid text-fg-on-brand",
  warning: "bg-bg-warning-solid text-fg-on-brand",
  error: "bg-bg-error text-fg-on-brand",
  info: "bg-bg-info text-fg-on-brand",
};

/** The `hover:` + `data-[loading]:` fill for a SOLID surface — Button `primary` (a
 *  loading button takes its hover surface, UUI parity). */
export const SOLID_HOVER: Record<SemanticColor, string> = {
  neutral: "hover:bg-bg-neutral-solid-hover data-[loading]:bg-bg-neutral-solid-hover",
  brand: "hover:bg-bg-brand-hover data-[loading]:bg-bg-brand-hover",
  success: "hover:bg-bg-success-solid-hover data-[loading]:bg-bg-success-solid-hover",
  warning: "hover:bg-bg-warning-solid-hover data-[loading]:bg-bg-warning-solid-hover",
  error: "hover:bg-bg-error-hover data-[loading]:bg-bg-error-hover",
  info: "hover:bg-bg-info-hover data-[loading]:bg-bg-info-hover",
};

/* ── SUBTLE — a soft-wash chip (bg · text · hairline ring) ───────────────────────
 * Badge `subtle`; the soft hover wash for Button `secondary`/`tertiary` derives from
 * the same `utility-*-soft` layer (see SOFT_HOVER_BG). */
export const SUBTLE: Record<SemanticColor, string> = {
  neutral: "bg-utility-gray-soft text-utility-gray-fg ring-1 ring-inset ring-utility-gray-border",
  brand: "bg-utility-brand-soft text-utility-brand-fg ring-1 ring-inset ring-utility-brand-border",
  success: "bg-utility-success-soft text-utility-success-fg ring-1 ring-inset ring-utility-success-border",
  warning: "bg-utility-warning-soft text-utility-warning-fg ring-1 ring-inset ring-utility-warning-border",
  error: "bg-utility-error-soft text-utility-error-fg ring-1 ring-inset ring-utility-error-border",
  info: "bg-utility-info-soft text-utility-info-fg ring-1 ring-inset ring-utility-info-border",
};

/** Just the soft wash background (no text/ring) — the `hover:` surface for a boxed
 *  ghost/outline control (Button `tertiary`/`secondary`). */
export const SOFT_HOVER_BG: Record<SemanticColor, string> = {
  neutral: "bg-bg-subtle",
  brand: "bg-bg-brand-soft",
  success: "bg-bg-success-soft",
  warning: "bg-bg-warning-soft",
  error: "bg-bg-error-soft",
  info: "bg-utility-info-soft",
};

/* ── OUTLINE — a card chip: `bg` surface + a 1px INSET RING + tone text, no fill ─
 * Badge `outline` — the library's ONE unfilled chip since the separate `modern`
 * variant was retired (2026-08-01). It absorbed `modern`'s chrome, so `neutral` IS
 * that chip (surface + gray-300 hairline), and the five tones are the same card with
 * the tone's pale `-200` hairline and `-700` label — i.e. exactly `SUBTLE` minus the
 * fill. Every tone therefore colors the BOX, which the old `modern` could not (it was
 * neutral for all six, so `color` silently did nothing unless a dot/icon was present).
 *
 * The `shadow-xs` that used to live in each cell here is now Badge's own badge-wide
 * `ELEVATION` (every variant carries it, `seamless` excepted) — don't re-add it per tone.
 *
 * A RING, not a `border`: a border grows the border-box by 1px per side, so an
 * outline badge rendered 2px taller and wider than its `subtle`/`solid` siblings in
 * the same row. `ring-inset` paints inside the padding box — every variant is now
 * pixel-identical in size. Do not reintroduce `border` here. */
export const OUTLINE: Record<SemanticColor, string> = {
  neutral: "bg-bg text-fg-secondary ring-1 ring-inset ring-border-strong",
  brand: "bg-bg text-utility-brand-fg ring-1 ring-inset ring-utility-brand-border",
  success: "bg-bg text-utility-success-fg ring-1 ring-inset ring-utility-success-border",
  warning: "bg-bg text-utility-warning-fg ring-1 ring-inset ring-utility-warning-border",
  error: "bg-bg text-utility-error-fg ring-1 ring-inset ring-utility-error-border",
  info: "bg-bg text-utility-info-fg ring-1 ring-inset ring-utility-info-border",
};

/* ── FG / FG_HOVER — the on-neutral-surface text color for a tone ────────────────
 * Button `tertiary`/`link` label, and any colored text on the page surface. `neutral`
 * is the muted→secondary ramp (matching UUI's tertiary/link-gray, not a saturated gray).
 * Only `brand` has a dedicated darker `-hover` fg role; the others darken via the
 * on-tint `-700` (`utility-*-fg`) token, which is also what a hover wash sits under. */
export const FG: Record<SemanticColor, string> = {
  neutral: "text-fg-muted",
  brand: "text-fg-brand",
  success: "text-fg-success",
  warning: "text-fg-warning",
  error: "text-fg-error",
  info: "text-fg-info",
};

export const FG_HOVER: Record<SemanticColor, string> = {
  neutral: "hover:text-fg-secondary",
  brand: "hover:text-fg-brand-hover",
  success: "hover:text-utility-success-fg",
  warning: "hover:text-utility-warning-fg",
  error: "hover:text-utility-error-fg",
  info: "hover:text-utility-info-fg",
};

/* ── ACCENT — the saturated -500 dot / leading-icon tint (soft surfaces) ─────────
 * Badge leading dot/icon, Indicator, any status glyph. */
export const ACCENT: Record<SemanticColor, string> = {
  neutral: "text-utility-gray-accent",
  brand: "text-utility-brand-accent",
  success: "text-utility-success-accent",
  warning: "text-utility-warning-accent",
  error: "text-utility-error-accent",
  info: "text-utility-info-accent",
};

/* ── DISMISS — a Badge/Tag dismiss-X tint (UUI addonButton) ──────────────────────
 * Resting glyph one stop lighter (-400) → hover restores the -500 accent over a -100
 * soft wash. */
export const DISMISS: Record<SemanticColor, string> = {
  neutral: "text-utility-gray-accent-muted hover:text-utility-gray-accent hover:bg-utility-gray-soft-hover",
  brand: "text-utility-brand-accent-muted hover:text-utility-brand-accent hover:bg-utility-brand-soft-hover",
  success: "text-utility-success-accent-muted hover:text-utility-success-accent hover:bg-utility-success-soft-hover",
  warning: "text-utility-warning-accent-muted hover:text-utility-warning-accent hover:bg-utility-warning-soft-hover",
  error: "text-utility-error-accent-muted hover:text-utility-error-accent hover:bg-utility-error-soft-hover",
  info: "text-utility-info-accent-muted hover:text-utility-info-accent hover:bg-utility-info-soft-hover",
};
