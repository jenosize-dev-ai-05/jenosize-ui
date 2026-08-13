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
type RuleTexture = "line" | "dot" | "dashed";
/** `y` — a HORIZONTAL rule, separating stacked rows. `x` — a VERTICAL one, separating side-by-side
 *  columns. Named after the axis a rule SEPARATES, never the dimension it sets: `h-px` reads as a
 *  height and tells the reader nothing about which way the list runs. Same convention as
 *  `drop-line.ts`'s `DROP_LINE_Y` / `DROP_LINE_X`. */
type RuleAxis = "y" | "x";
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
type RuleTone = "default" | "strong";
/** The two weight steps. `thick` doubles the ink (1px → 2px) for a deliberate heavy break; the colour
 *  axis for emphasis is {@link RuleTone}, and the two are independent. */
type RuleWeight = "hairline" | "thick";

export type { RuleTexture as R, RuleAxis as a, RuleTone as b, RuleWeight as c };
