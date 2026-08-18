/**
 * The **rule** — the paint every divider, separator and connector in the library is drawn with.
 *
 * Full policy, including the register of what is deliberately NOT in this system and why:
 * **`docs/rule-policy.md`**.
 *
 * ## Why the paint is custom properties and not classes
 *
 * Three consumer shapes need the same paint and cannot share one class string:
 *
 *   (a) a real element — `<Separator>`, a nav's `<hr>`
 *   (b) a pseudo-element — a panel header's `::after`, a table row's `[&>td]:after:*`
 *   (c) an absolutely-positioned connector that brings its own geometry — ProgressSteps, a nav guide
 *
 * A variant prefix cannot be interpolated, and Tailwind's JIT scans source TEXT, so no class may be
 * built from fragments (`panel.tsx:72` records what an interpolated fragment costs — `md:${GAP[x]}`
 * compiles to nothing). But **custom properties inherit into pseudo-elements**, so making texture and
 * tone property SETTERS makes them prefix-free by construction, and only the tiny reader class ever
 * needs a prefix. That is the whole trick, and it is already the house idiom — `date-picker/shared.ts`
 * publishes `[--dot:…]` and reads it back through `[&>button]:after:bg-(color:--dot)` for exactly
 * this reason.
 *
 * It is also why the colour is NOT `currentColor`. On a pseudo, `bg-current` resolves against the
 * host's `color` — near-black — so it would need a paired `after:text-border-secondary`, filing a
 * BORDER role into the `text-*` family (the mis-file AGENTS §7 exists to prevent). The repo has
 * already ruled against `bg-current` twice on the same grounds: `date-picker/shared.ts` ("it followed
 * the numeral") and `Tree.tsx`'s guide dot, whose mark belongs to the LEVEL, not the row.
 *
 * ## The invariant: all three properties, or none
 *
 * A rule site sets `--rule-image` AND `--rule-size` AND `--rule` together. All three INHERIT, so a
 * `dot` header inside a `line` panel would otherwise leak `5px 2px` down into every descendant rule.
 * That is why {@link RULE_TEXTURE}'s `line` spells `[--rule-size:auto]` explicitly rather than
 * leaning on the reader's fallback, and why {@link rulePaint} always emits a tone.
 *
 * ## What this does NOT own: placement
 *
 * Same boundary `src/lib/drop-line.ts` draws and justifies. A connector's offsets, a pseudo's
 * `absolute inset-x-0`, a separator's margins — all stay the host's. This module is paint.
 *
 * ## Not to be confused with `drop-line.ts`
 *
 * A drop line is a **cursor**, not a divider: transient, brand-coloured, solid by construction, and
 * its entire job is to advertise where a dragged thing will land. It shares "thin bar" with this
 * module and nothing else, so it stays its own file rather than importing a texture machine it can
 * never use.
 */

/** The three textures. One vocabulary library-wide — a nav separator, a panel divider and a step
 *  connector all spell them the same way, so callers never guess. */
export type RuleTexture = "line" | "dot" | "dashed";

/** The three textures as a VALUE, in the order a picker offers them — plainest first.
 *
 *  It exists because a consumer that lets a person CHOOSE a texture has to enumerate them, and a
 *  hand-typed list at that call site is a fourth texture waiting to be forgotten. The type is
 *  derived from this rather than the other way round, so the two cannot drift.
 *  (`RichTextEditor`'s divider strip is the first such consumer.) */
export const RULE_TEXTURES = ["line", "dashed", "dot"] as const satisfies readonly RuleTexture[];

/** `y` — a HORIZONTAL rule, separating stacked rows. `x` — a VERTICAL one, separating side-by-side
 *  columns. Named after the axis a rule SEPARATES, never the dimension it sets: `h-px` reads as a
 *  height and tells the reader nothing about which way the list runs. Same convention as
 *  `drop-line.ts`'s `DROP_LINE_Y` / `DROP_LINE_X`. */
export type RuleAxis = "y" | "x";

/**
 * The two STRUCTURAL tones: `default` is the library hairline (`border-secondary`) and `strong` is
 * the emphatic edge (`border-strong` — neutral-400 / dark neutral-600).
 *
 * `strong` is not decoration — it is what a rule inside a dense inline run needs to stay visible
 * against the text beside it (`FileList`'s meta tick).
 *
 * **It is deliberately NOT `border-primary`.** It was, and that made the tone axis a no-op: one ramp
 * stop off the default measures ΔL 5.2 in light, and at 1px the eye cannot resolve it — the prop
 * moved and the page did not change. A tone axis whose members are indistinguishable is a type that
 * promises two weights and ships one, so `theme.css` mints a real fourth edge rather than this table
 * borrowing the nearest one. (`border-primary` keeps its own job: the STRONG box edge. A rule and a
 * box perimeter are different affordances — `docs/rule-policy.md` says why a gradient can never be a
 * perimeter at all.)
 *
 * A rule that carries STATUS rather than structure — a ProgressSteps done-connector, a drop line —
 * publishes `--rule` from its own table instead. That is a status, not a tone, and mixing the two
 * would put a brand colour in a list of neutrals.
 */
export type RuleTone = "default" | "strong";

/* ── the paint ────────────────────────────────────────────────────────────────────────────────
 *
 * Every cell is a COMPLETE literal. Tailwind's JIT scans source text: joining whole class tokens
 * with `${}` is fine, splitting one is not. `src/lib/rule.test.ts` asserts this.
 *
 * The `var(--rule, …)` fallback inside each gradient is deliberate belt-and-braces on top of the
 * invariant above: a texture that somehow arrives without a tone paints the house hairline rather
 * than blanking (an unresolvable `var()` makes the whole declaration invalid at computed-value time,
 * which for `background-image` means `none`). */

/**
 * Texture → axis → the two property setters.
 *
 * **Never `border-dotted` / `border-dashed`.** At hairline weight a dotted border is 1px SQUARES
 * with 1px gaps, which renders as a fuzzy dash at fractional DPR and never as dots; a dashed one is
 * engine-defined, does not tile evenly and clips at both ends. A gradient pins the geometry — 2px
 * round dots on a 5px pitch, or 3px on / 3px off — so it looks the same at any DPR and any length.
 * (The recipe was proven in `SidebarNavigation`, which is where it was first written down.)
 *
 * "Any DPR" is a claim the geometry has to EARN, and the dot's first spelling did not: its tile was
 * as tall as the dot, so device-pixel snapping shaved an edge off every dot at DPR 1 / 1.25 / 1.5.
 * The tile now carries a spare pixel — {@link RULE_WEIGHT} has the measurements.
 *
 * `line` sets `--rule-image: initial` rather than a gradient: `initial` on a custom property IS the
 * guaranteed-invalid value, so the reader's `var(--rule-image, …)` takes its fallback branch and the
 * long solid-colour expression lives once, in `theme.css`, instead of in two cells here.
 *
 * **`dot` is 3px on its thin axis where `line` and `dashed` are 1px** — a 2px dot on a 3px tile, so it
 * carries 0.5px of HEADROOM at each edge. See {@link RULE_WEIGHT} for why that headroom is the whole
 * point and not slack.
 */
export const RULE_TEXTURE: Record<RuleTexture, Record<RuleAxis, string>> = {
  line: {
    y: "[--rule-image:initial] [--rule-size:auto]",
    x: "[--rule-image:initial] [--rule-size:auto]",
  },
  dot: {
    y: "[--rule-image:radial-gradient(circle,var(--rule,var(--color-border-secondary))_1px,transparent_1px)] [--rule-size:5px_3px]",
    x: "[--rule-image:radial-gradient(circle,var(--rule,var(--color-border-secondary))_1px,transparent_1px)] [--rule-size:3px_5px]",
  },
  dashed: {
    y: "[--rule-image:repeating-linear-gradient(to_right,var(--rule,var(--color-border-secondary))_0_3px,transparent_3px_6px)] [--rule-size:auto]",
    x: "[--rule-image:repeating-linear-gradient(to_bottom,var(--rule,var(--color-border-secondary))_0_3px,transparent_3px_6px)] [--rule-size:auto]",
  },
};

/** Tone → the colour setter. Read by the reader utility, and inherited into a `::after`. */
export const RULE_TONE: Record<RuleTone, string> = {
  default: "[--rule:var(--color-border-secondary)]",
  strong: "[--rule:var(--color-border-strong)]",
};

/** The READER. One class; everything else about the rule already inherited. */
export const RULE_PAINT: Record<RuleAxis, string> = { y: "rule-y", x: "rule-x" };

/** The pseudo reader — the ONLY member of this module that ever carries a variant prefix, which is
 *  the entire reason texture and tone are properties rather than classes. Pair it with the host's
 *  own `after:absolute` placement; the setters stay unprefixed and inherit in. */
export const RULE_PAINT_AFTER: Record<RuleAxis, string> = { y: "after:rule-y", x: "after:rule-x" };

/**
 * Thin-axis extent, for a consumer that does NOT bring its own geometry.
 *
 * A connector, a drop line and a Table pseudo all bring theirs and ignore this. A host that brings
 * its own must be **≥ 3px on the thin axis to wear `dot`** — one px MORE than the dot's own 2px
 * diameter — or the dots clip back to the fuzzy look the gradient exists to avoid.
 *
 * **That spare pixel is the whole point, and a 2px box (which is what this shipped as) is the bug.**
 * A 2px dot on a 2px tile in a 2px box fits EXACTLY, and an exact fit has nothing to give when the
 * browser snaps the paint rect to device pixels. Measured in Chromium across four DPRs and four
 * sub-pixel offsets:
 *
 *   DPR 1     — the dot painted as a 1×2 **vertical bar**. Never round, at any offset.
 *   DPR 1.25  — three device rows, one edge solid and the other FAINT, and which edge flipped with
 *               the element's sub-pixel `y`. That is the reported "the bottom is cut off".
 *   DPR 1.5   — three or four rows depending on the offset, i.e. the dot changed shape down the page.
 *   DPR 2     — correct, which is why this survived review on a retina display at 100% zoom.
 *
 * Shrinking the DOT instead (r = 0.8/0.9px inside the same 2px box) was measured and does **not**
 * fix it: the clipping is the box snapping, not the circle overflowing, so the asymmetry survives
 * and the dot loses ~⅔ of its ink for nothing. Only the taller box works — and at DPR 2 it is
 * pixel-identical to what shipped, because the extra px is transparent.
 */
export const RULE_WEIGHT: Record<RuleTexture, Record<RuleAxis, string>> = {
  line: { y: "h-px", x: "w-px" },
  dot: { y: "h-[3px]", x: "w-[3px]" },
  dashed: { y: "h-px", x: "w-px" },
};

/** {@link RULE_WEIGHT}, prefixed for a pseudo-element rule. */
export const RULE_WEIGHT_AFTER: Record<RuleTexture, Record<RuleAxis, string>> = {
  line: { y: "after:h-px", x: "after:w-px" },
  dot: { y: "after:h-[3px]", x: "after:w-[3px]" },
  dashed: { y: "after:h-px", x: "after:w-px" },
};

/* ── the weight step ──────────────────────────────────────────────────────────────────────────
 *
 * {@link RULE_WEIGHT} above is the `hairline` step — what every rule in the library has always drawn
 * and still draws by default. This is the second step, and it is **`<Separator>`-only on purpose**:
 * `dividers`, `connector` and a nav row's `texture` do NOT take it. `docs/rule-policy.md`'s register
 * records that asymmetry per site, because it cuts against "one vocabulary" and a reader who learns
 * `weight` on a Separator will look for it on a Card divider and not find it.
 *
 * All three textures take it. Additive tables rather than a third dimension on `RULE_WEIGHT`/`RULE_TEXTURE`: those two are read
 * at 57 call sites across 11 files, and re-keying them would touch every rule consumer to express a
 * step only one of them can reach. The `hairline` row lives in ONE place either way — there is no
 * second copy of it here to drift. */

/** The two weight steps. `thick` doubles the ink (1px → 2px) for a deliberate heavy break; the colour
 *  axis for emphasis is {@link RuleTone}, and the two are independent. */
export type RuleWeight = "hairline" | "thick";

/** The two weight steps as a VALUE, lightest first — {@link RULE_TEXTURES}' reason, applied to the
 *  other axis a picker has to enumerate. */
export const RULE_WEIGHTS = ["hairline", "thick"] as const satisfies readonly RuleWeight[];

/*
 * **All three textures take a weight, `dot` included.** An earlier draft excluded it on the grounds
 * that "a dot's ink is already 2px, so it is already at the thick step" — which conflated the rule's
 * BOX with its INK. For a dot the ink IS the dot, so `thick` means a bigger dot, exactly as it means a
 * longer dash for `dashed`. Scaling one and refusing the other was the inconsistency, not the dot.
 *
 * The dot's geometry was measured before it was written down (Chromium, DPR 1 / 1.25 / 1.5 / 2 × four
 * sub-pixel offsets, per-row ink of one tile):
 *
 *   4px dot / **5px** box / 10px pitch — a symmetric, offset-stable profile at every DPR
 *                                        (`[0, 4, 4, 4, 0]` at DPR 1; `[0,4,6,8,8,8,8,6,4,0]` at 2)
 *   4px dot / 4px box  / 10px pitch    — CLIPPED FLAT top and bottom (`[2, 4, 4, 2]` at DPR 1)
 *
 * The 4px box is the same exact-fit failure {@link RULE_WEIGHT} documents at 2px, so the thick step
 * inherits the same rule: **one spare px on the thin axis**, 2px dot in 3px, 4px dot in 5px.
 */

/** The `thick` step's box — twice the hairline's ink on the thin axis, and for `dot` that means the
 *  measured 5px (a 4px dot plus its one spare px), not 2×3=6. */
const RULE_WEIGHT_THICK: Record<RuleTexture, Record<RuleAxis, string>> = {
  line: { y: "h-0.5", x: "w-0.5" },
  dot: { y: "h-[5px]", x: "w-[5px]" },
  dashed: { y: "h-0.5", x: "w-0.5" },
};

/**
 * The `thick` step's texture, where it differs from the hairline's.
 *
 * **`line` is deliberately absent** — it paints through the reader's `var(--rule-image, …)` fallback,
 * which is a solid fill, so it scales to any box height with no gradient of its own. Nothing to write.
 *
 * `dashed` and `dot` DO need their own cells, and both are a clean 2× of the hairline:
 *
 *   `dashed` — `3px on / 3px off` → `6px on / 6px off`. Left alone in a 2px box the dash keeps its duty
 *              cycle but the ASPECT RATIO collapses from 3:1 toward square, which reads as a coarse dot
 *              rule rather than a dash.
 *   `dot`    — r=1px on a `5px` pitch → r=2px on a `10px` pitch, so the dot doubles AND its gap
 *              doubles with it (2px dot / 3px gap → 4px dot / 6px gap). Scaling the dot without the
 *              pitch would leave a 4px dot in a 5px stride, i.e. very nearly a solid line.
 *
 * The tile's thin axis matches its box (3px / 5px) — see the note above {@link RULE_WEIGHT_THICK} for the DPR
 * measurements that fixed 5 rather than 4.
 */
const RULE_TEXTURE_THICK: Partial<Record<RuleTexture, Record<RuleAxis, string>>> = {
  dot: {
    y: "[--rule-image:radial-gradient(circle,var(--rule,var(--color-border-secondary))_2px,transparent_2px)] [--rule-size:10px_5px]",
    x: "[--rule-image:radial-gradient(circle,var(--rule,var(--color-border-secondary))_2px,transparent_2px)] [--rule-size:5px_10px]",
  },
  dashed: {
    y: "[--rule-image:repeating-linear-gradient(to_right,var(--rule,var(--color-border-secondary))_0_6px,transparent_6px_12px)] [--rule-size:auto]",
    x: "[--rule-image:repeating-linear-gradient(to_bottom,var(--rule,var(--color-border-secondary))_0_6px,transparent_6px_12px)] [--rule-size:auto]",
  },
};

/** The thin-axis box for a texture at a weight — {@link RULE_WEIGHT} at `hairline`, the step above it
 *  at `thick`. Every texture has both. */
export function ruleBox(texture: RuleTexture, axis: RuleAxis, weight: RuleWeight = "hairline"): string {
  return (weight === "thick" ? RULE_WEIGHT_THICK : RULE_WEIGHT)[texture][axis];
}

export interface RuleOptions {
  /** @default "line" */
  texture?: RuleTexture;
  /** @default "y" — a horizontal rule. */
  axis?: RuleAxis;
  /** @default "default" */
  tone?: RuleTone;
  /**
   * @default "hairline" — every existing caller omits this and gets a byte-identical string, which is
   * what keeps the thick step additive rather than a re-key of the whole paint table.
   */
  weight?: RuleWeight;
}

/**
 * The paint with no geometry: reader ＋ texture ＋ tone, in one string.
 *
 * Always emits all three parts, which is what upholds the inheritance invariant — a caller cannot
 * accidentally set a texture without a tone and leak the previous one down the tree.
 */
export function rulePaint({ texture = "line", axis = "y", tone = "default", weight = "hairline" }: RuleOptions = {}): string {
  return `${RULE_PAINT[axis]} ${ruleTexture(texture, axis, weight)} ${RULE_TONE[tone]}`;
}

/** The texture cell for a texture at a weight — the `thick` override where one exists, else the
 *  hairline. One reader so `rulePaint` and `rulePaintAfter` cannot disagree about a step. */
function ruleTexture(texture: RuleTexture, axis: RuleAxis, weight: RuleWeight): string {
  // `line` has no thick cell on purpose — it paints through the reader's solid-fill fallback, which
  // scales to any box height, so the box alone is the whole change.
  if (weight === "thick") return RULE_TEXTURE_THICK[texture]?.[axis] ?? RULE_TEXTURE[texture][axis];
  return RULE_TEXTURE[texture][axis];
}

/**
 * {@link rulePaint} read from a `::after`. The setters stay UNPREFIXED on purpose — they inherit
 * into the pseudo, and prefixing an arbitrary-property class would only set it on the pseudo itself.
 */
export function rulePaintAfter({ texture = "line", axis = "y", tone = "default", weight = "hairline" }: RuleOptions = {}): string {
  return `${RULE_PAINT_AFTER[axis]} ${ruleTexture(texture, axis, weight)} ${RULE_TONE[tone]}`;
}

/* ── The EDGE rule — a band's own seam, textured ─────────────────────────────────────────────────
 *
 * The shape every piece of header/footer/band chrome in the library wants: a rule on ONE edge of an
 * element that already exists (a panel header, a menu's pinned footer, a table's toolbar).
 *
 * It cannot simply be `border-b`, because **a border cannot carry a texture** — a gradient needs a
 * background. But it cannot simply drop the border either: a pseudo takes NO layout height, and the
 * gutter rhythm of every one of those bands is measured against a real 1px.
 *
 * So the border BOX stays and only its PAINT moves. `border-transparent` keeps the 1px of layout;
 * an absolutely-positioned `::after` paints inside it. An abspos pseudo is placed against the
 * PADDING box, so a 1px rule at `-bottom-px` lands exactly in the border strip — `texture="line"` is
 * pixel-identical to the `border-b` it replaces, which is what let five components migrate without
 * moving a baseline.
 *
 * `dot` is the one texture that needs its own offset: its box is 3px (see {@link RULE_WEIGHT}), so
 * it sits at `-2px` to stay centred on the same 1px axis rather than hanging 2px into the content. */

/** Which edge of the host the rule paints on. */
export type RuleEdge = "top" | "bottom" | "left" | "right";

const EDGE_AXIS: Record<RuleEdge, RuleAxis> = { top: "y", bottom: "y", left: "x", right: "x" };

/** The 1px of LAYOUT — kept, and made transparent, so the host's gutter arithmetic is unchanged. */
const EDGE_BORDER: Record<RuleEdge, string> = {
  top: "border-t",
  bottom: "border-b",
  left: "border-l",
  right: "border-r",
};

/** The pseudo stretches along the edge it sits on. */
const EDGE_SPAN: Record<RuleEdge, string> = {
  top: "after:inset-x-0",
  bottom: "after:inset-x-0",
  left: "after:inset-y-0",
  right: "after:inset-y-0",
};

/** …and is pulled out into the border strip. `dot`'s 3px box needs 2px to stay centred on the same
 *  axis a 1px rule occupies; spelled out per texture because Tailwind cannot see an interpolation. */
const EDGE_OFFSET: Record<RuleTexture, Record<RuleEdge, string>> = {
  line: { top: "after:-top-px", bottom: "after:-bottom-px", left: "after:-left-px", right: "after:-right-px" },
  dot: { top: "after:-top-[2px]", bottom: "after:-bottom-[2px]", left: "after:-left-[2px]", right: "after:-right-[2px]" },
  dashed: { top: "after:-top-px", bottom: "after:-bottom-px", left: "after:-left-px", right: "after:-right-px" },
};

/**
 * A textured rule on ONE edge of the host, painted inside the host's own transparent border box.
 *
 * The host keeps its layout (the border is still 1px, just invisible) and gains a rule it can
 * re-texture. Returns `""` for `"none"` so a caller can pass its prop straight through.
 *
 * ```ts
 * cn("flex items-center px-4 py-3", ruleEdge(dividers, "bottom"))
 * ```
 */
export function ruleEdge(texture: RuleTexture | "none", edge: RuleEdge, tone: RuleTone = "default"): string {
  if (texture === "none") return "";
  // Read the row into a variable and null-check it rather than trusting the type: an internal
  // component rendered straight from a test can arrive with the prop absent, and a shared helper
  // that THROWS there turns a missing default into three unrelated red tests. Absent means "no
  // rule", same as "none". The annotation is what keeps that branch reachable to TS.
  const offset: Record<RuleEdge, string> | undefined = EDGE_OFFSET[texture];
  if (!offset) return "";
  const axis = EDGE_AXIS[edge];
  return [
    // `relative` so the pseudo positions against THIS box, not some distant ancestor.
    "relative",
    EDGE_BORDER[edge],
    "border-transparent",
    "after:pointer-events-none after:absolute",
    EDGE_SPAN[edge],
    offset[edge],
    RULE_WEIGHT_AFTER[texture][axis],
    rulePaintAfter({ texture, axis, tone }),
  ].join(" ");
}
