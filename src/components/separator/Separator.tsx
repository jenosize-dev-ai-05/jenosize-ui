import { Separator as BaseSeparator, type SeparatorProps as BaseSeparatorProps } from "@base-ui/react/separator";

import { cn } from "../../lib/cn";
import { ruleBox, rulePaint, type RuleTexture, type RuleTone, type RuleWeight } from "../../lib/rule";

/* -------------------------------------------------------------------------- */
/*  Separator — the library's one visible rule between two peer contents.      */
/*                                                                             */
/*  It owns the ELEMENT. The paint it wears is the shared vocabulary in        */
/*  `src/lib/rule.ts` (`line` · `dot` · `dashed`), the same one a nav's        */
/*  `{ separator: true }` row, a panel's `dividers` and a step connector take, */
/*  so a rule looks the same wherever it is drawn and a caller never guesses.  */
/*                                                                             */
/*  What this is NOT for, and why there is no prop for it: a box's perimeter   */
/*  (that is a `ring`/`border` — a gradient cannot follow a radius), a grid's  */
/*  cell edges, and a drop cursor (`src/lib/drop-line.ts`). The full register  */
/*  of every rule in the library lives in `docs/rule-policy.md`.               */
/* -------------------------------------------------------------------------- */

export type SeparatorOrientation = "horizontal" | "vertical";

/**
 * How tall a VERTICAL separator stands. Horizontal always fills its line, so this does nothing there.
 *
 * The component owns this rather than handing it to `className`, because the library already learned
 * the trap: `self-stretch` in a toolbar of unequal-height children draws a rule taller than the text
 * beside it, and a 36px rule against 20px text stops reading as punctuation and starts reading as a
 * table border. `Pagination` writes that lesson down at its own tick.
 *
 * `sm` is a 12px tick for a dense inline run (a `2.4 MB · Complete` meta row); `md` matches the
 * `text-sm` line box, which is the one to reach for beside body text; `full` is the deliberate
 * opt-in to the host's height, and needs a flex parent to have anything to stretch to.
 */
export type SeparatorLength = "sm" | "md" | "full";

const VERTICAL_LENGTH: Record<SeparatorLength, string> = {
  sm: "h-3",
  md: "h-5",
  full: "self-stretch",
};

// `shrink-0` because a rule in a flex row is furniture, not content — a separator that squeezed to
// 0.4px would vanish at exactly the density it exists to survive.
//
// `border-none` because Tailwind's preflight gives `<hr>` a `border-top-width: 1px`, and the whole
// point of `render={<hr />}` is that the paint comes from the shared rule, not from a border we
// cannot texture. Harmless on the default `<div>`.
const BASE = "shrink-0 border-none";

/**
 * `O` is threaded from `orientation` so that `length` is only REACHABLE on a vertical rule — AGENTS §4's
 * "a set defined by a sibling prop is a generic threaded from it", the same mechanism every list
 * control's `value` takes from its `options`.
 *
 * `length` is ignored entirely when the rule is horizontal (a horizontal rule fills its line), and a
 * prop that is silently dropped is the shape `useTable({ paginate: false })` already refuses to have:
 * a switch and its settings travel together, so a setting nobody reads must not be spellable. The
 * playground had disabled the control to say so; the type says it now.
 *
 * A discriminated UNION (`{orientation?: "horizontal"} | {orientation: "vertical"; length?: …}`) expresses
 * the same rule and was the first draft. It is not what shipped: `SeparatorProps` would become a type
 * ALIAS, and `scripts/check-docs-props.mjs` only reads `ts.isInterfaceDeclaration` — Separator would have
 * dropped out of the docs↔source prop gate without failing anything, which is the silent kind of hole
 * AGENTS §10 exists to avoid. A generic interface keeps the guarantee AND the gate.
 *
 * One consequence, and it is the honest answer rather than a gap: a caller whose `orientation` is a
 * RUNTIME value (`SeparatorOrientation`, as the playground's own config is) infers `O` as the full
 * union, and the conditional distributes to `SeparatorLength` — so `length` stays legal there. It has
 * to: which member applies is genuinely unknown at compile time.
 */
export interface SeparatorProps<O extends SeparatorOrientation = "horizontal"> {
  /**
   * Which way the rule runs. `horizontal` separates stacked rows and fills its line;
   * `vertical` separates side-by-side content and takes its height from `length`.
   * @default "horizontal"
   */
  orientation?: O;
  /**
   * The ink — the library-wide texture vocabulary. All three draw the SAME token, so mixing them
   * reads as two weights of one rule rather than two colours: mark a major seam with `line` and a
   * minor one with `dot` or `dashed`.
   *
   * Never a CSS `border-dotted`/`border-dashed`, which at hairline weight is 1px squares with 1px
   * gaps and renders as fuzz at fractional DPR. `dot` is 3px on its thin axis where the other two
   * are 1px — one px more than the dot's own diameter, so the circle still has somewhere to go when
   * the browser snaps the paint rect to device pixels.
   * @default "line"
   */
  texture?: RuleTexture;
  /**
   * The rule's weight in the page. `default` is the library hairline (`border-secondary`); `strong` is
   * the emphatic edge (`border-strong`), for a rule inside a dense inline run — a `2.4 MB · Complete`
   * meta row — where the hairline disappears against the text beside it.
   *
   * Two WEIGHTS of one rule, never two colours: both tones draw a neutral, so mixing them ranks two
   * seams without introducing a second hue. Same reason `texture` changes the ink and not the token.
   * @default "default"
   */
  tone?: RuleTone;
  /**
   * How much ink the rule lays down: **`hairline`** (1px — the library default, and what every other
   * rule in the house draws) or `thick` (2px, the same texture at 2×) for a deliberate heavy break.
   *
   * **Every texture takes it, `dot` included** — for a dot the ink IS the dot, so `thick` is a bigger
   * dot (4px on a 10px pitch, in a 5px box), exactly as it is a longer dash for `dashed`. An earlier
   * draft excluded `dot` on the grounds that its ink was "already 2px", which confused the rule's BOX
   * with its INK; the 5px box rather than 6 comes from the DPR measurements in `src/lib/rule.ts`.
   *
   * This is the ONE axis `<Separator>` has that the rest of the rule vocabulary does not — `dividers`,
   * `connector` and a nav row's `texture` are hairline-only. `docs/rule-policy.md` records why.
   * @default "hairline"
   */
  weight?: RuleWeight;
  /**
   * How tall a VERTICAL rule stands. Unreachable on a horizontal one, which fills its line and ignores
   * this — see the note on {@link SeparatorProps}. To bound a horizontal rule, put a width in
   * `className` (`className="w-12"`), which is layout and therefore already the caller's.
   * @default "md"
   */
  length?: O extends "vertical" ? SeparatorLength : never;
  /**
   * Hide the rule from assistive tech. Reach for it when the rule PUNCTUATES one line of content —
   * a `2.4 MB · Complete` meta row, a pager's metadata strip — rather than separating two regions.
   * A screen reader announcing "separator" between two halves of one sentence is noise.
   * @default false
   */
  decorative?: boolean;
  /** Layout/spacing only (the margins around the rule), merged via `cn()`. */
  className?: string;
  /**
   * Render as a different element where the host's markup requires one — `render={<hr />}` in a
   * document flow, `render={<li />}` inside a `<ul>`. Base UI's polymorphism; there is no `as` prop.
   *
   * Typed off the primitive rather than off `useRender.RenderProp` because the function form is
   * handed Base UI's own `SeparatorState`, which a hand-written `RenderProp<ComponentProps<"div">>`
   * cannot describe.
   */
  render?: BaseSeparatorProps["render"];
}

export function Separator<O extends SeparatorOrientation = "horizontal">(props: SeparatorProps<O>) {
  // ONE cast, at the boundary: inside the function `O` is still an unresolved type parameter, so
  // `length` reads as the un-narrowed conditional and cannot index `VERTICAL_LENGTH`. The runtime
  // behaviour is unchanged either way — a horizontal rule never reads `length`.
  const {
    orientation = "horizontal",
    texture = "line",
    tone = "default",
    length = "md",
    weight = "hairline",
    decorative = false,
    className,
    render,
  } = props as SeparatorProps<"vertical">;

  // A HORIZONTAL separator is drawn by a rule on the `y` axis — the axis it SEPARATES, not the
  // dimension it sets. Same convention as `drop-line.ts`; reading it the other way inverts the dots.
  const axis = orientation === "horizontal" ? "y" : "x";

  return (
    <BaseSeparator
      orientation={orientation}
      render={render}
      // `aria-hidden` rather than dropping the role: a hidden element leaves the a11y tree entirely,
      // so the role becomes moot and this stays ONE code path instead of two.
      aria-hidden={decorative || undefined}
      className={cn(
        BASE,
        orientation === "horizontal" ? "w-full" : VERTICAL_LENGTH[length],
        ruleBox(texture, axis, weight),
        rulePaint({ texture, axis, tone, weight }),
        className
      )}
    />
  );
}

Separator.displayName = "Separator";
