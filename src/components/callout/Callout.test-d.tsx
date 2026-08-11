/* Type-level contract for `Callout`'s visual slot. Runs under `pnpm typecheck`: every
 * `@ts-expect-error` below MUST error, so the guarantee cannot regress silently.
 *
 * The guarantee: the visual is ONE choice. `icon` and `illustration` answer the same question and
 * only one can occupy the slot, so the pair is an exclusive union rather than two independent
 * props — the contradiction does not compile, and the component owes no dev-warn to police it. */
import { Callout } from "./Callout";

function Glyph() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" />;
}

export function Valid() {
  return (
    <>
      {/* Neither: a Callout can be copy alone. */}
      <Callout title="No approvals waiting" />
      {/* Icon only. */}
      <Callout title="No approvals waiting" icon={<Glyph />} />
      {/* Icon + tone: the one branch where a tone has something to colour. */}
      <Callout title="Something went wrong" icon={<Glyph />} color="error" />
      {/* Illustration only — its type is the closed set, and `size` still crosses over. */}
      <Callout title="No files yet" illustration="cloud" size="lg" />
    </>
  );
}

export function Invalid() {
  return (
    <>
      {/* Both — the contradiction the union exists to forbid. */}
      {/* @ts-expect-error `icon` and `illustration` are mutually exclusive. */}
      <Callout title="No results" icon={<Glyph />} illustration="cloud" />
      {/* A drawing we do not ship. */}
      {/* @ts-expect-error `illustration` is a closed union, not an open string. */}
      <Callout title="No results" illustration="rocket" />
      {/* @ts-expect-error `illustration` is a type name, not a node. */}
      <Callout title="No results" illustration={<Glyph />} />
      {/* A drawing has no tone axis, so `tone` has nothing to colour on this branch — and a prop
          that would sit there doing nothing must not be spellable (AGENTS §4). */}
      {/* @ts-expect-error `tone` is excluded when `illustration` is set. */}
      <Callout title="No results" illustration="cloud" tone="error" />
    </>
  );
}
