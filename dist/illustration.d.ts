import * as React from 'react';

/**
 * A line-art illustration — the large, wordless visual at the top of a state block.
 *
 * It is the heavier alternative to a glyph: a `Callout`'s icon says "this region is empty", an
 * illustration says it at page scale. Reach for it on a first-run screen, a 404 body, or a
 * whole-page empty state; keep the icon inside a card or a table body, where artwork would
 * out-shout the surrounding UI.
 *
 * **Four drawings, and deliberately only four.** They are re-expressed from Untitled UI's MIT
 * illustration set — geometry 1:1, paint re-tokenized onto our ramp — because an illustration is
 * authored artwork, not something a caller can spell. Each is drawn three times over, once per
 * size, exactly as the source does: `sm` is not `lg` scaled down, it is a simpler picture.
 *
 * **One palette, and no tone axis.** The drawing is always the reference gray, as the source is.
 * A coloured variant shipped here briefly and was reverted: a drawing is not a status signal — the
 * tone belongs to the copy and the actions beside it, and a red cloud says the same thing twice.
 * That is also why `Callout` excludes `tone` from its illustration branch (AGENTS §4: a prop with
 * nothing to do should not be spellable).
 *
 * **It is decoration and announces nothing.** The heading beside it carries the message, so the
 * root is always `aria-hidden` and there is no `alt`/`label` prop — the same rule as a component's
 * own fixed glyph (AGENTS §4).
 */
type IllustrationType = "box" | "cloud" | "credit-card" | "documents";
/** Canonical order — playground reference grids + docs iterate this. */
declare const ILLUSTRATION_TYPES: readonly ["box", "cloud", "credit-card", "documents"];
type IllustrationSize = "sm" | "md" | "lg";
interface IllustrationProps {
    /** Which drawing. */
    type: IllustrationType;
    /**
     * The drawing's own box. Each step is separately drawn, not scaled.
     * (Untitled UI defaults theirs to `lg`; ours is `md`, because the default size is always called
     * `md` across this library — AGENTS §4.)
     * @default "md"
     */
    size?: IllustrationSize;
    /** Layout/spacing only, merged via `cn()`. Never restyles internals. */
    className?: string;
}
declare function Illustration({ type, size, className }: IllustrationProps): React.JSX.Element;
declare namespace Illustration {
    var displayName: string;
}

export { ILLUSTRATION_TYPES, Illustration, type IllustrationProps, type IllustrationSize, type IllustrationType };
