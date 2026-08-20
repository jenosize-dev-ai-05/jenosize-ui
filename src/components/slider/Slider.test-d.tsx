/* TYPE-level test — no runtime assertions, no vitest run (its include glob is `*.test.tsx`,
 * and this file is `*.test-d.tsx`). It lives here so `pnpm typecheck` fails the moment one of
 * these guarantees regresses: every `@ts-expect-error` below MUST error, and every other line
 * MUST compile.
 *
 * What it pins:
 *  · the three modes are EXCLUSIVE — with `stops` set, every numeric knob is `never`, and the
 *    numeric branch refuses both `stops` and `anchors` (AGENTS §11, "exclusive, not additive")
 *  · `value` / `defaultValue` are checked against the values in `stops`, for inline arrays and
 *    for an `as const` table, with `NoInfer` load-bearing: without it TypeScript would infer the
 *    stop union from `value` too and widen it to include the typo, so the expect-errors below
 *    would stop erroring — which is exactly the regression net we want
 *  · a stop may be a `number`, a `string`, or a MIX of both (the `500+` case this mode exists for)
 *  · a WIDENED annotation still compiles with any stop, so the check never blocks a caller whose
 *    stop data isn't literal-typed
 *  · the callback mirrors the value SHAPE — a number for one thumb, a `readonly number[]` for a range
 *  · the ANCHORED branch refuses `min`/`max`/`marks`/`minStepsBetweenValues` (its list answers all
 *    four) and refuses a one-entry list, because one boundary is not a scale
 */
import { Slider, type SliderStop } from "./Slider";

const TIERS = [
  { value: 150, label: "150 Users" },
  { value: 300, label: "300 Users" },
  { value: "unlimited", label: "500+" },
] as const;

/** The uneven scale: six boundaries, five equal bands, a tail that steps by its own width. */
const SEATS = [{ value: 0 }, { value: 150, label: "150 Users" }, { value: 500, label: "500 Users", step: 500 }, { value: 1000, label: "500+" }] as const;

/** A widened annotation — the historical, unchecked behaviour. */
const WIDE: readonly SliderStop<string | number>[] = TIERS;

export function Probe() {
  return (
    <>
      {/* ── ordinal: the value is checked against the stops ───────────────── */}
      <Slider aria-label="Tier" stops={TIERS} value={300} />
      <Slider aria-label="Tier" stops={TIERS} defaultValue="unlimited" />
      {/* @ts-expect-error 900 is not one of the stops */}
      <Slider aria-label="Tier" stops={TIERS} value={900} />
      {/* @ts-expect-error "enterprise" is not one of the stops */}
      <Slider aria-label="Tier" stops={TIERS} defaultValue="enterprise" />

      {/* inline stops — the union is inferred from the array */}
      <Slider
        aria-label="Tier"
        stops={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
        value="a"
      />
      <Slider
        aria-label="Tier"
        stops={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
        // The directive sits on the ATTRIBUTE, not above the tag: once prettier reflows the JSX
        // across lines, the error is reported at `value`, and a `{/* … */}` above `<Slider` becomes
        // an unused directive that fails `typecheck` on its own.
        // @ts-expect-error "c" is not one of the option values
        value="c"
      />

      {/* a range in ordinal mode is the same code path, so the array is checked too */}
      <Slider aria-label="Tier" stops={TIERS} defaultValue={[150, 300]} />
      {/* @ts-expect-error every member is checked, not just the first */}
      <Slider aria-label="Tier" stops={TIERS} defaultValue={[150, 999]} />

      {/* a widened annotation degrades to the unchecked behaviour rather than erroring */}
      <Slider aria-label="Tier" stops={WIDE} value="anything at all" />

      {/* ── every numeric knob is dead in ordinal mode ────────────────────── */}
      {/* @ts-expect-error `min` is dead — the option list IS the scale */}
      <Slider aria-label="Tier" stops={TIERS} min={0} />
      {/* @ts-expect-error `max` is dead */}
      <Slider aria-label="Tier" stops={TIERS} max={10} />
      {/* @ts-expect-error `step` is dead */}
      <Slider aria-label="Tier" stops={TIERS} step={2} />
      {/* @ts-expect-error `largeStep` is dead */}
      <Slider aria-label="Tier" stops={TIERS} largeStep={5} />
      {/* @ts-expect-error `minStepsBetweenValues` is dead */}
      <Slider aria-label="Tier" stops={TIERS} minStepsBetweenValues={1} />
      {/* A stop's `label` IS its text, and no `(value: number) => string` could produce the
          `"unlimited"` stop's label anyway. The directive must be a ONE-LINE comment: TS anchors a
          multi-line `{/* … *\/}` to its FIRST line, so a two-line one lands on its own second line
          and stops suppressing anything. */}
      {/* @ts-expect-error `format` is dead in ordinal mode */}
      <Slider aria-label="Tier" stops={TIERS} format={(v) => v.toFixed(0)} />
      {/* @ts-expect-error `formatValue` was collapsed INTO `format`; the old name is gone from both branches */}
      <Slider aria-label="Level" defaultValue={50} formatValue={String} />
      {/* @ts-expect-error `marks` is dead — the band IS the stops */}
      <Slider aria-label="Tier" stops={TIERS} marks="ends" />
      {/* @ts-expect-error `editable` is dead — there is nothing to type */}
      <Slider aria-label="Tier" stops={TIERS} editable />

      {/* ── numeric mode refuses both list channels ───────────────────────── */}
      {/* @ts-expect-error the modes do not compose */}
      <Slider aria-label="Level" min={0} max={10} stops={TIERS} />
      {/* @ts-expect-error the modes do not compose */}
      <Slider aria-label="Level" min={0} max={10} anchors={SEATS} />

      {/* ── anchored mode: the list answers `min`, `max` and `marks` ───────── */}
      <Slider aria-label="Seats" anchors={SEATS} defaultValue={186} step={1} largeStep={10} format={String} editable />
      <Slider aria-label="Seats" anchors={SEATS} defaultValue={[100, 900]} onValueChange={(value) => value.at(0)} />
      {/* @ts-expect-error the FIRST anchor is the minimum */}
      <Slider aria-label="Seats" anchors={SEATS} min={0} />
      {/* @ts-expect-error the LAST anchor is the maximum */}
      <Slider aria-label="Seats" anchors={SEATS} max={1000} />
      {/* @ts-expect-error the anchors ARE the band */}
      <Slider aria-label="Seats" anchors={SEATS} marks="ends" />
      {/* @ts-expect-error a constant INTERNAL gap is a different value gap per band, so it is not offered */}
      <Slider aria-label="Seats" anchors={SEATS} minStepsBetweenValues={2} />
      {/* @ts-expect-error the two list channels do not compose either */}
      <Slider aria-label="Seats" anchors={SEATS} stops={TIERS} />
      {/* @ts-expect-error one boundary is not a scale — the minimum is TWO, in the type */}
      <Slider aria-label="Seats" anchors={[{ value: 0 }]} />
      {/* @ts-expect-error an anchor's value is a position on a numeric axis, never a name */}
      <Slider aria-label="Seats" anchors={[{ value: 0 }, { value: "unlimited" }]} />

      {/* ── the ORDINAL callback is typed, which the single-signature form lost ── */}
      {/* A props type that IS a union blocks contextual typing of a callback inside it, so the
          component ships two overloads instead. Without them `value` here is an implicit `any` —
          and under `noImplicitAny` that is an error, so these two lines ARE the regression net. */}
      <Slider aria-label="Tier" stops={TIERS} onValueChange={(value) => JSON.stringify(value)} />
      <Slider aria-label="Tier" stops={TIERS} onValueCommitted={(value) => (Array.isArray(value) ? value.length : String(value))} />

      {/* ── the numeric callback mirrors the value SHAPE ───────────────────── */}
      <Slider aria-label="Level" defaultValue={50} onValueChange={(value) => value.toFixed(1)} />
      <Slider aria-label="Level" defaultValue={[10, 40]} onValueChange={(value) => value.at(0)} />
      {/* @ts-expect-error a range emits an array, which has no `toFixed` */}
      <Slider aria-label="Level" defaultValue={[10, 40]} onValueChange={(value) => value.toFixed(1)} />
      {/* @ts-expect-error a single thumb emits a number, which has no `at` */}
      <Slider aria-label="Level" defaultValue={50} onValueChange={(value) => value.at(0)} />

      {/* ── `band` is shared chrome, so it reaches ALL THREE modes ─────────
          It rides `SliderBaseProps`, not a mode branch: it says what the band SHOWS, and all three
          modes have one. Ordinal is the reason it exists at all — a stop's `label` is required, so
          `band` is the only way that mode can draw a notch. */}
      <Slider aria-label="Tier" stops={TIERS} defaultValue={300} band="both" />
      <Slider aria-label="Seats" anchors={SEATS} defaultValue={186} band="both" />
      <Slider aria-label="Level" defaultValue={50} marks="ends" band="ticks" />
      {/* @ts-expect-error `band` is a closed union — a boolean would make "neither" unspellable */}
      <Slider aria-label="Tier" stops={TIERS} defaultValue={300} band />
      {/* @ts-expect-error "notches" is not a member; the ticks-only state is named `ticks` */}
      <Slider aria-label="Tier" stops={TIERS} defaultValue={300} band="notches" />

      {/* ── the chrome accepts no arbitrary style, and no children ─────────── */}
      {/* @ts-expect-error there are no public parts, so there is nothing to nest */}
      <Slider aria-label="Level" defaultValue={50}>
        <span />
      </Slider>
      {/* @ts-expect-error `valuePosition` is a closed union — "top" is not a member */}
      <Slider aria-label="Level" defaultValue={50} valuePosition="top" />
      {/* @ts-expect-error `size` is a closed union — the toggle ladder's names are not this one's */}
      <Slider aria-label="Level" defaultValue={50} size="xs" />
    </>
  );
}
