import type { ColorToken } from "./token.generated";

export type { ColorToken } from "./token.generated";

/**
 * A house colour as a CSS **value** — `token("utility-blue-600")` → `"var(--color-utility-blue-600)"`.
 *
 * **Why this exists.** Almost everything in this library is coloured by a Tailwind class over a
 * semantic role, and that is still the right answer wherever a class can reach. But a few places
 * take a colour as a *value* rather than as a class — a chart `palette`, a `style` a caller has to
 * write themselves — and there a class is no help at all. This is the one supported way to spell a
 * house colour there, so a consumer never has to hand-write `var(--color-…)` and never has to guess
 * whether a name exists.
 *
 * **Why the argument is a closed, GENERATED union.** `var(--color-nope)` is perfectly valid CSS. It
 * does not throw, does not warn and fails no gate — the declaration is simply invalid at
 * computed-value time and the element keeps its inherited colour. That is the same silent-failure
 * shape as an undeclared Tailwind token, and the same answer applies: the vocabulary is ours, so it
 * is a type. `token.generated.ts` is emitted from `theme.css` by `scripts/build-tokens.mjs` and
 * gated by `pnpm tokens:check`, so the union cannot drift from what the stylesheet declares.
 *
 * The set is exactly what `@theme` declares — **primitive ramp stops included**, because this is a
 * consumer-facing escape hatch and not component source. AGENTS §7's "no raw ramp stops" governs
 * `src/components/**`; it does not govern what an app may ask for. Tailwind's own stock palette is
 * deliberately absent: `--color-neutral-950` resolves at build time but is only emitted when some
 * class pulled it in, so it is a name that works right up until nothing uses it.
 *
 * Colours only. A radius, a shadow or a type step would each need its own prefix, and one function
 * that guessed the prefix from the name would be two vocabularies wearing one name — if those are
 * ever wanted they get their own helper.
 *
 * ```tsx
 * <BarChart data={rows} series={series} palette={[token("utility-blue-600"), token("brand-500")]} />
 * ```
 */
export function token(name: ColorToken): string {
  return `var(--color-${name})`;
}
