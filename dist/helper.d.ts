type ColorToken = "brand-50" | "brand-100" | "brand-200" | "brand-300" | "brand-400" | "brand-500" | "brand-600" | "brand-700" | "brand-800" | "brand-900" | "brand-950" | "bg-primary" | "bg-primary_alt" | "bg-sunken" | "bg-secondary" | "bg-tertiary" | "bg-quaternary" | "bg-ghost-hover" | "bg-selected" | "bg-selected-hover" | "bg-brand-solid" | "bg-brand-solid_hover" | "bg-brand-primary" | "bg-primary-solid" | "bg-success-primary" | "bg-warning-primary" | "bg-error-primary" | "bg-error-solid" | "bg-error-solid_hover" | "bg-secondary-solid" | "bg-secondary-solid_hover" | "bg-success-solid" | "bg-success-solid_hover" | "bg-warning-solid" | "bg-warning-solid_hover" | "bg-overlay" | "bg-overlay-soft" | "bg-on-color" | "text-primary" | "text-secondary" | "text-secondary_hover" | "text-tertiary" | "text-quaternary" | "text-placeholder" | "text-brand-secondary" | "text-brand-secondary_hover" | "text-brand-tertiary" | "text-success-primary" | "text-warning-primary" | "text-error-primary" | "fg-secondary" | "fg-secondary_hover" | "fg-quaternary" | "fg-quaternary_hover" | "fg-disabled" | "fg-white" | "fg-on-color" | "fg-success-primary" | "fg-warning-primary" | "fg-error-primary" | "fg-success-primary_hover" | "fg-warning-primary_hover" | "fg-error-primary_hover" | "fg-brand-primary_alt" | "fg-brand-secondary" | "fg-brand-secondary_hover" | "fg-error-secondary" | "fg-success-secondary" | "border-secondary" | "border-primary" | "border-strong" | "border-tertiary" | "border-secondary_alt" | "border-on-color" | "border-brand" | "border-error_subtle" | "border-success" | "border-warning" | "focus-ring" | "focus-ring-error" | "tooltip-supporting-text" | "utility-neutral-50" | "utility-neutral-100" | "utility-neutral-200" | "utility-neutral-300" | "utility-neutral-400" | "utility-neutral-500" | "utility-neutral-600" | "utility-neutral-700" | "utility-brand-50" | "utility-brand-100" | "utility-brand-200" | "utility-brand-300" | "utility-brand-400" | "utility-brand-500" | "utility-brand-600" | "utility-brand-700" | "utility-red-50" | "utility-red-100" | "utility-red-200" | "utility-red-300" | "utility-red-400" | "utility-red-500" | "utility-red-600" | "utility-red-700" | "utility-amber-50" | "utility-amber-100" | "utility-amber-200" | "utility-amber-300" | "utility-amber-400" | "utility-amber-500" | "utility-amber-600" | "utility-amber-700" | "utility-green-50" | "utility-green-100" | "utility-green-200" | "utility-green-300" | "utility-green-400" | "utility-green-500" | "utility-green-600" | "utility-green-700" | "utility-blue-50" | "utility-blue-100" | "utility-blue-200" | "utility-blue-300" | "utility-blue-400" | "utility-blue-500" | "utility-blue-600" | "utility-blue-700" | "prose-neutral" | "prose-neutral-mark" | "prose-brand" | "prose-brand-mark" | "prose-red" | "prose-red-mark" | "prose-amber" | "prose-amber-mark" | "prose-green" | "prose-green-mark" | "prose-blue" | "prose-blue-mark" | "prose-purple" | "prose-purple-mark" | "prose-pink" | "prose-pink-mark" | "prose-syntax-keyword" | "prose-syntax-string" | "prose-syntax-comment" | "prose-syntax-name" | "prose-syntax-value" | "illustration-neutral-1" | "illustration-neutral-2" | "illustration-neutral-3" | "illustration-neutral-4" | "slider-handle-bg" | "slider-handle-border";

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
declare function token(name: ColorToken): string;

export { type ColorToken, token };
