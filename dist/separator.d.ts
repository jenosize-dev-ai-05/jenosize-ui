import * as React from 'react';
import { SeparatorProps as SeparatorProps$1 } from '@base-ui/react/separator';
import { R as RuleTexture, b as RuleTone, c as RuleWeight } from './rule-BqzaIwJy.js';

type SeparatorOrientation = "horizontal" | "vertical";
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
type SeparatorLength = "sm" | "md" | "full";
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
interface SeparatorProps<O extends SeparatorOrientation = "horizontal"> {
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
    render?: SeparatorProps$1["render"];
}
declare function Separator<O extends SeparatorOrientation = "horizontal">(props: SeparatorProps<O>): React.JSX.Element;
declare namespace Separator {
    var displayName: string;
}

export { Separator, type SeparatorLength, type SeparatorOrientation, type SeparatorProps };
