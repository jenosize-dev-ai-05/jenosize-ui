/* TYPE-level test — no runtime assertions, no vitest run (its include glob is `*.test.tsx`,
 * and this file is `*.test-d.tsx`). It lives here so `pnpm typecheck` fails the moment the
 * value↔options guarantee regresses: every `@ts-expect-error` below MUST error, and every
 * other line MUST compile.
 *
 * What it pins (docs/type-safety-policy.md):
 *  · `value` / `defaultValue` are checked against the values in `options`
 *  · that holds for inline options, `as const` consts, and nested groups
 *  · `NoInfer` is load-bearing: without it TypeScript infers `Value` from `value` too and
 *    widens the union to include the typo, so the @ts-expect-error lines below would stop
 *    erroring and this file would fail — which is exactly the regression net we want
 *  · a WIDENED annotation still compiles with any string (the historical behaviour), so the
 *    check never blocks a caller whose option data isn't literal-typed
 */
import { Select, type SelectOption } from "./Select";

const OPTIONS = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
] as const;

export function Probe() {
  return (
    <>
      {/* inline options — the union is inferred from the array */}
      <Select options={[{ value: "a" }, { value: "b" }]} value="a" />
      {/* @ts-expect-error "c" is not one of the option values */}
      <Select options={[{ value: "a" }, { value: "b" }]} value="c" />

      {/* a shared `as const` options table */}
      <Select options={OPTIONS} value="design" />
      <Select options={OPTIONS} defaultValue="engineering" />
      {/* @ts-expect-error "marketing" is not in OPTIONS */}
      <Select options={OPTIONS} value="marketing" />
      {/* @ts-expect-error defaultValue is checked the same way */}
      <Select options={OPTIONS} defaultValue="marketing" />

      {/* nested `{ label, options }` groups — the union spans every group */}
      <Select
        options={[
          { label: "Team", options: [{ value: "design" }, { value: "engineering" }] },
          { label: "Other", options: [{ value: "ops" }] },
        ]}
        value="ops"
      />
      <Select
        options={[
          { label: "Team", options: [{ value: "design" }, { value: "engineering" }] },
          { label: "Other", options: [{ value: "ops" }] },
        ]}
        // @ts-expect-error "sales" is in no group. NOTE: inside a multi-line element the directive
        // must sit on the ATTRIBUTE line — a `{/* @ts-expect-error */}` above the element only
        // covers the element's own line and reports as unused.
        value="sales"
      />

      {/* multiple: the value becomes an array of the SAME union */}
      <Select multiple options={OPTIONS} value={["design", "engineering"]} />
      {/* @ts-expect-error one bad member is enough */}
      <Select multiple options={OPTIONS} value={["design", "nope"]} />

      {/* onValueChange receives the narrowed union, not `string` — the annotation IS the assertion */}
      <Select
        options={OPTIONS}
        onValueChange={(v) => {
          const ok: "design" | "engineering" | null = v;
          void ok;
        }}
      />

      {/* Graceful degradation: a WIDENED annotation opts out — `Value` stays `string`, so this
          compiles exactly as it did before the generic existed. Nothing breaks for callers
          whose option data isn't literal-typed. */}
      <Select options={WIDE} value="anything-at-all" />
    </>
  );
}

const WIDE: SelectOption[] = [{ value: "design" }, { value: "engineering" }];
