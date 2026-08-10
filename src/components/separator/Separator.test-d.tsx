import { Separator, type SeparatorOrientation, type SeparatorProps } from "./Separator";

/* Type-level guarantees. Every `@ts-expect-error` here MUST error — `pnpm typecheck` fails if one
 * stops erroring, which is how a guarantee that silently regresses gets caught.
 *
 * The `as` prop is deliberately NOT tested here: it is blocked at edit time by
 * `.claude/hooks/guard-visual-contract.mjs` and at commit time by eslint, so writing one down even
 * as a negative case trips the guard. Polymorphism is Base UI's `render`. */

// The three textures are the whole vocabulary, and they are the SAME three everywhere in the
// library (a nav separator's `texture`, a panel's `dividers`, a step `connector`).
<Separator texture="line" />;
<Separator texture="dot" />;
<Separator texture="dashed" />;

// @ts-expect-error — a CSS border style is not a texture: at hairline weight it renders as fuzz,
// which is the entire reason the paint is a gradient. See `src/lib/rule.ts`.
<Separator texture="dotted" />;

// @ts-expect-error — "none" is not a texture. A rule that should not be drawn is not rendered;
// there is no invisible separator.
<Separator texture="none" />;

<Separator tone="default" />;
<Separator tone="strong" />;

// @ts-expect-error — tone is STRUCTURAL. A rule that carries status (a done-connector, a drop
// cursor) publishes `--rule` from its own table rather than widening this union.
<Separator tone="brand" />;

<Separator orientation="horizontal" />;
<Separator orientation="vertical" length="sm" />;
<Separator orientation="vertical" length="md" />;
<Separator orientation="vertical" length="full" />;

// @ts-expect-error — `length` is a closed ladder, not a free measurement. Bound a rule with
// `className` if you need an exact height.
<Separator orientation="vertical" length="h-8" />;

// `length` is REACHABLE ONLY ON A VERTICAL RULE. A horizontal one fills its line and ignores it, and
// a prop that is accepted then silently dropped is the shape `useTable({ paginate: false })` already
// refuses (AGENTS §11 — a switch and its settings travel together). `SeparatorProps<O>` threads the
// generic from `orientation` to say so.
//
// @ts-expect-error — no orientation means horizontal, which has no length.
<Separator length="sm" />;

// @ts-expect-error — the same thing said out loud.
<Separator orientation="horizontal" length="full" />;

// A RUNTIME orientation is the one case that stays legal, and it has to: `O` infers the whole union,
// the conditional distributes, and which member applies is genuinely unknown at compile time. The
// component ignores the height on a horizontal rule — asserted in `Separator.test.tsx` instead.
const dynamic: SeparatorProps<SeparatorOrientation> = { orientation: "vertical", length: "full" };
<Separator {...dynamic} />;

<Separator render={<hr />} />;

// @ts-expect-error — the paint is not open. A colour comes from `tone`, never from the caller.
<Separator color="red" />;

// Ink is a two-step ladder, and `line`/`dashed` both have a second step.
<Separator weight="hairline" />;
<Separator weight="thick" />;
<Separator texture="dashed" weight="thick" />;
<Separator orientation="vertical" length="full" weight="thick" />;

// @ts-expect-error — a free measurement is not a weight. Two steps, named.
<Separator weight={2} />;

// @ts-expect-error — and there is no third step.
<Separator weight="hairline-plus" />;

// EVERY texture takes a weight, `dot` included — for a dot the ink IS the dot, so `thick` is a bigger
// dot (4px on a 10px pitch). An earlier draft made these two a compile error, on the grounds that a
// dot's ink was "already 2px"; that confused the rule's BOX with its INK, and the two `@ts-expect-error`
// directives guarding it went UNUSED the moment the dot got its real step — which is the whole reason
// they are written as directives rather than as prose.
<Separator texture="dot" weight="thick" />;
<Separator texture="dot" weight="hairline" />;

// @ts-expect-error — thickness is not a free number, and it is not spelled `thickness`: the axis is
// `weight`, in weight WORDS, because a rule's ink is not a bar-control `size` ladder.
<Separator thickness={2} />;
