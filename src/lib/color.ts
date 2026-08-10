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
 * `bg-utility-blue-600`, NOT the sub-AA verified seal). Proven by `pnpm contrast`. */
/* ── `info` is the one tone with NO named roles of its own, and this is where that knowledge lives ──
 *
 * The other five tones name their fills (`bg-brand-solid`, `bg-error-solid`, …). `info` reaches the
 * `blue` ramp directly, because its former roles — `bg-info`, `bg-info-hover`, `bg-info-solid`,
 * `fg-info`, `verified` — were six `var()` aliases plus three literal hexes that dissolved the moment
 * `blue` became a real ramp. Nothing public changed: `info` is still a `SemanticColor`.
 *
 * WHAT THE TOKEN NAMES USED TO CARRY, AND NOW ONLY THIS COMMENT DOES — there were TWO info blues and
 * they are not interchangeable:
 *   · `blue-500` (#2b7fff) is the SEAL / decorative dot — the conventional "verified blue". Under a
 *     white label it measures 3.76, so it must NEVER back one. It is the `ACCENT` cell below.
 *   · `blue-600` (#155dfc) is the LABEL-BEARING solid — 5.25 under white, clears AA. It is this cell
 *     and `FG` below; `blue-700` (6.83) is its hover.
 * Picking the seal blue for a Button label is the mistake this paragraph exists to prevent. */
export const SOLID: Record<SemanticColor, string> = {
  neutral: "bg-secondary-solid text-fg-white",
  brand: "bg-brand-solid text-fg-white",
  success: "bg-success-solid text-fg-white",
  warning: "bg-warning-solid text-fg-white",
  error: "bg-error-solid text-fg-white",
  info: "bg-utility-blue-600 text-fg-white",
};

/** The `hover:` + `data-[loading]:` fill for a SOLID surface — Button `primary` (a
 *  loading button takes its hover surface, UUI parity). */
export const SOLID_HOVER: Record<SemanticColor, string> = {
  neutral: "hover:bg-secondary-solid_hover data-[loading]:bg-secondary-solid_hover",
  brand: "hover:bg-brand-solid_hover data-[loading]:bg-brand-solid_hover",
  success: "hover:bg-success-solid_hover data-[loading]:bg-success-solid_hover",
  warning: "hover:bg-warning-solid_hover data-[loading]:bg-warning-solid_hover",
  error: "hover:bg-error-solid_hover data-[loading]:bg-error-solid_hover",
  info: "hover:bg-utility-blue-700 data-[loading]:bg-utility-blue-700",
};

/* ── the CONTROL BOX — the fixed layers a fill wears to read as a control ────────
 *
 * These were inline literals in `Button.tsx`. They live here, beside the colour tables they compose
 * with, because a SECOND consumer arrived: a `ProgressSteps` `marker="featured"` box is deliberately
 * the same control box, mapped per status onto the Button variant it corresponds to. A copy of the
 * string is how two boxes drift; the old featured marker copied it and then diverged on the STATE
 * grammar, which is exactly the failure this prevents.
 *
 * Not to be confused with `controlBoxClasses()` in `src/components/field/shell.tsx` — that is the
 * FIELD shell (input/select geometry, focus-within, invalid outline). This is the button-shaped box.
 */

/** The fixed box a SOLID fill wears — Button `primary`. The transparent inset ring is load-bearing:
 *  it makes a solid box-size identically to the outlined `secondary`. */
export const SOLID_BOX = "shadow-skeuomorphic ring-1 ring-transparent ring-inset";

/** The top-lit gloss over a solid fill — an inset hairline masked to fade downward. `rounded-[7px]`
 *  is `rounded-lg` minus the 1px inset, so it only fits a `rounded-lg` host (Button, and the featured
 *  step marker, which is also `rounded-lg`). */
export const SOLID_GLOSS =
  "before:pointer-events-none before:absolute before:inset-px before:rounded-[7px] " +
  "before:border before:border-white/12 before:[mask-image:linear-gradient(to_bottom,black,transparent)]";

/** The BOXED white surface — Button `secondary`, `ButtonUtility.secondary`, `Pagination`'s arrow, and
 *  a featured step marker ahead of the cursor. Pair with {@link BOX_RING} for the hairline tone. */
export const BOXED_BOX = "bg-primary shadow-skeuomorphic ring-1 ring-inset";

/** The hairline ring TONE for a boxed control. Distinct from {@link OUTLINE}, which is the soft
 *  `utility-*-200` chip ring — these are the stronger control rims. */
export const BOX_RING: Record<SemanticColor, string> = {
  neutral: "ring-primary",
  brand: "ring-brand",
  success: "ring-success",
  warning: "ring-warning",
  error: "ring-error_subtle",
  info: "ring-utility-blue-200",
};

/**
 * The three layers `shadow-skeuomorphic` expands to, spelled for a site that must COMPOSE it with a
 * second shadow in one value.
 *
 * Why this duplication exists at all: `--shadow-skeuomorphic` is an `@theme` shadow, and Tailwind v4
 * inlines those into the utility rather than emitting a `:root` custom property — measured, the var
 * resolves to nothing at runtime, so `shadow-[var(--shadow-skeuomorphic),…]` composes to `none`. And
 * `src/lib/cn.ts` deliberately registers `skeuomorphic` in the box-shadow merge group, so two
 * `shadow-*` classes can never both survive. A single composed value is the only way to wear the
 * skeuomorphic box AND an outer halo.
 *
 * `color.test.ts` pins these layers against `theme.css`, so the copy cannot drift silently.
 */
export const SKEUOMORPHIC_LAYERS = "0_1px_2px_0_oklch(0_0_0/0.05),inset_0_0_0_1px_oklch(0_0_0/0.18),inset_0_-2px_0_0_oklch(0_0_0/0.05)";

/* ── SUBTLE — a soft-wash chip (bg · text · hairline ring) ───────────────────────
 * Badge `subtle`; the soft hover wash for Button `secondary`/`tertiary` derives from
 * the same `utility-*-soft` layer. */
export const SUBTLE: Record<SemanticColor, string> = {
  neutral: "bg-utility-neutral-50 text-utility-neutral-700 ring-1 ring-inset ring-utility-neutral-200",
  brand: "bg-utility-brand-50 text-utility-brand-700 ring-1 ring-inset ring-utility-brand-200",
  success: "bg-utility-green-50 text-utility-green-700 ring-1 ring-inset ring-utility-green-200",
  warning: "bg-utility-amber-50 text-utility-amber-700 ring-1 ring-inset ring-utility-amber-200",
  error: "bg-utility-red-50 text-utility-red-700 ring-1 ring-inset ring-utility-red-200",
  info: "bg-utility-blue-50 text-utility-blue-700 ring-1 ring-inset ring-utility-blue-200",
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
  neutral: "bg-primary text-secondary ring-1 ring-inset ring-primary",
  brand: "bg-primary text-utility-brand-700 ring-1 ring-inset ring-utility-brand-200",
  success: "bg-primary text-utility-green-700 ring-1 ring-inset ring-utility-green-200",
  warning: "bg-primary text-utility-amber-700 ring-1 ring-inset ring-utility-amber-200",
  error: "bg-primary text-utility-red-700 ring-1 ring-inset ring-utility-red-200",
  info: "bg-primary text-utility-blue-700 ring-1 ring-inset ring-utility-blue-200",
};

/* ── FG — the on-neutral-surface text color for a tone ────────────────
 * Button `tertiary`/`link` label, and any colored text on the page surface. `neutral`
 * is the muted→secondary ramp (matching UUI's tertiary/link-gray, not a saturated gray).
 * Only `brand` has a dedicated darker `-hover` fg role; the others darken via the
 * on-tint `-700` (`utility-*-fg`) token, which is also what a hover wash sits under. */
export const FG: Record<SemanticColor, string> = {
  neutral: "text-tertiary",
  brand: "text-brand-secondary",
  success: "text-success-primary",
  warning: "text-warning-primary",
  error: "text-error-primary",
  info: "text-utility-blue-600",
};

/* ── ACCENT — the saturated -500 dot / leading-icon tint (soft surfaces) ─────────
 * Badge leading dot/icon, Indicator, any status glyph. */
export const ACCENT: Record<SemanticColor, string> = {
  neutral: "text-utility-neutral-500",
  brand: "text-utility-brand-500",
  success: "text-utility-green-500",
  warning: "text-utility-amber-500",
  error: "text-utility-red-500",
  info: "text-utility-blue-500",
};

/* ── GLYPH — an INTERACTIVE non-text glyph on a NEUTRAL surface, rest → hover ────
 * `ButtonUtility`'s icon, for BOTH variants: the box belongs to `variant`, the glyph to `color`.
 * One table rather than two, because both variants already carried the identical fg pair — a colour
 * axis restated per variant would be two tables for one fact.
 *
 * Sibling of DISMISS, which is the same interactive category on a TONE WASH; distinct from ACCENT,
 * which is a decorative dot with no hover and no §1.4.11 floor to clear.
 *
 * BOTH halves are load-bearing. WCAG 1.4.11 wants 3:1 for an interactive non-text control, and over
 * `bg-ghost-hover` — the wash a `tertiary` icon button takes — success and warning at REST measure
 * 2.97 / 2.95 in light. A glyph that only washed its box would therefore drop BELOW the floor at the
 * exact moment the pointer is on it. Stepping the glyph too is what keeps every co-occurring pair
 * ≥3:1, the same lesson DISMISS's comment records. Measured in both themes on both hover fills
 * (`bg-secondary` for `secondary`, `bg-ghost-hover` for `tertiary`) — see the PAIRS block in
 * `scripts/check-contrast.mjs`.
 *
 * The suffixes are deliberately NOT uniform (`-secondary` for brand, `-primary` for the feedback
 * three): each cell names the role that ALREADY exists at the right rank, and minting a parallel
 * `fg-brand-primary` would be a second name for a value we have.
 *
 * `info` reaches the `blue` ramp directly, exactly as FG/SOLID/ACCENT above — it was deliberately
 * dissolved as a token family and must not be re-created here.
 *
 * `neutral` is byte-for-byte what `ButtonUtility` shipped before this axis existed: an
 * ACCEPTED_NON_TEXT pair (2.58 light / 2.53 dark) whose rescue, `fg-quaternary_hover`, the gate
 * re-measures. */
export const GLYPH: Record<SemanticColor, string> = {
  neutral: "text-fg-quaternary hover:text-fg-quaternary_hover",
  brand: "text-fg-brand-secondary hover:text-fg-brand-secondary_hover",
  success: "text-fg-success-primary hover:text-fg-success-primary_hover",
  warning: "text-fg-warning-primary hover:text-fg-warning-primary_hover",
  error: "text-fg-error-primary hover:text-fg-error-primary_hover",
  info: "text-utility-blue-600 hover:text-utility-blue-700",
};

/* ── DISMISS — a Badge/Tag dismiss-X tint (UUI addonButton) ──────────────────────
 * Resting glyph one stop lighter (-400) → hover restores the -500 accent over a -100
 * soft wash.
 *
 * Hover targets `-fg` (-700 light / -300 dark), NOT `-accent` (-500 in both). The rest state had to
 * move to clear WCAG 1.4.11 — a dismiss ✕ is an interactive non-text control and needs 3:1 on its
 * own wash, and it was measuring 1.76–2.93 — which put it at or past `-accent`: gray/brand/error
 * would have hovered to their own colour (no feedback at all) and success/warning would have hovered
 * LIGHTER. `-fg` is one step further out in whichever direction the theme goes, so the transition
 * stays monotonic in both, and its contrast on the same wash is already gated as the badge LABEL
 * pair. */
export const DISMISS: Record<SemanticColor, string> = {
  neutral: "text-utility-neutral-600 hover:text-utility-neutral-700 hover:bg-utility-neutral-100",
  brand: "text-utility-brand-600 hover:text-utility-brand-700 hover:bg-utility-brand-100",
  success: "text-utility-green-600 hover:text-utility-green-700 hover:bg-utility-green-100",
  warning: "text-utility-amber-600 hover:text-utility-amber-700 hover:bg-utility-amber-100",
  error: "text-utility-red-600 hover:text-utility-red-700 hover:bg-utility-red-100",
  info: "text-utility-blue-600 hover:text-utility-blue-700 hover:bg-utility-blue-100",
};
