import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { S as SemanticColor } from './color-CtSxc1Rh.js';
import { O as OverflowMode } from './overflow-Df0h42Oi.js';

/** Emphasis / shape — orthogonal to `color` (the tone). `primary` = solid fill ·
 *  `secondary` = outlined white box · `tertiary` = ghost · `link` = inline text. */
type ButtonVariant = "primary" | "secondary" | "tertiary" | "link";
type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
interface ButtonProps extends useRender.ComponentProps<"button"> {
    /** Emphasis / shape. @default "primary" */
    variant?: ButtonVariant;
    /**
     * Semantic tone — one of the library's six (`neutral`/`brand`/`success`/`warning`/
     * `error`/`info`). Orthogonal to `variant`: `<Button color="error">` is the old
     * "destructive", `<Button variant="secondary" color="error">` the old
     * "secondary-destructive", `<Button variant="link" color="neutral">` the old
     * "link-gray". Its **default is variant-aware** — `brand` for the brand-forward
     * `primary`/`link`, `neutral` for the quiet `secondary`/`tertiary` — so a bare
     * `<Button variant="…">` keeps its familiar look. Pass `color` to override.
     */
    color?: SemanticColor;
    /**
     * Control size. For box variants this drives height/padding/text/icon size.
     * For link variants (no box) only the text size, gap, and underline offset
     * scale — links have no height/padding. @default "md"
     */
    size?: ButtonSize;
    /** Icon before the label; also the icon source when `iconOnly`. */
    leading?: React.ReactNode;
    /** Icon after the label. Ignored when `iconOnly`. */
    trailing?: React.ReactNode;
    /** Square button showing only `leading`. Requires `aria-label`. @default false */
    iconOnly?: boolean;
    /**
     * Loading state: sets `aria-busy`, disables interaction, keeps full opacity with
     * the hover fill, hides the content (`invisible` — width stays stable), and
     * centers a spinner. See {@link showTextWhileLoading} for the inline mode.
     * @default false
     */
    loading?: boolean;
    /**
     * Opt-in inline loading mode: keeps the label visible and shows the spinner
     * in-flow in the leading slot (icons are hidden) instead of hiding everything
     * behind a centered spinner. @default false
     */
    showTextWhileLoading?: boolean;
    /**
     * Drops the label span's 2px horizontal padding (`px-0.5`) for tight
     * compositions (e.g. inside input groups). Link variants always omit it.
     * @default false
     */
    noTextPadding?: boolean;
    /** Stretches to `w-full` of the container. @default false */
    fullWidth?: boolean;
    /**
     * What the label does when it is wider than the button — see {@link OverflowMode}.
     *
     * Defaults to **`truncate`**, which only bites when the button is actually BOUNDED
     * (`fullWidth` inside a narrow parent, a `max-w-*`, or `className="min-w-0"` in a flex row).
     * Unbounded, a button still sizes to its label exactly as before — the default costs nothing
     * and removes the failure where a too-long label painted OUTSIDE the button's own background
     * (white-on-white, indistinguishable from a clipped box).
     *
     * `wrap` releases the fixed height to `min-h-*` + matching padding so the second line has
     * somewhere to go, and left-aligns the label (a centred ragged block reads worse than a
     * centred single line). Ignored when `iconOnly` — there is no visible label to lay out.
     * @default "truncate"
     */
    overflow?: OverflowMode;
    /**
     * Drop this button's own box (radius/shadow/ring/bg + the offset focus outline) so it sits
     * FLUSH inside an `<Input>` add-on slot. Inside a slot it auto-adds the size-matched divider +
     * bleed + `self-stretch` and defers focus to the host's ring; standalone it keeps an inset
     * focus ring. Intended for the box variants (primarily `secondary`). See `docs/seamless-policy.md`.
     * @default false
     */
    seamless?: boolean;
}
declare function Button(props: ButtonProps): React.ReactElement<unknown, string | React.JSXElementConstructor<any>>;

export { Button as B, type ButtonProps as a, type ButtonSize as b, type ButtonVariant as c };
