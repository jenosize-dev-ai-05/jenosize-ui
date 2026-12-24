import * as React from 'react';

type TextareaSize = "sm" | "md" | "lg";
type TextareaResize = "none" | "vertical";
interface TextareaProps extends Omit<React.ComponentPropsWithoutRef<"textarea">, "rows" | "size"> {
    /** Padding/text/radius and the fixed visible row count. @default "md" */
    size?: TextareaSize;
    /** Override the visible row count from the size map (sm=3 · md=4 · lg=5) —
     *  an escape hatch for a taller/shorter fixed-height box (UUI forwards `rows` freely). */
    rows?: number;
    /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the field with a width in `className` (`max-w-prose`). @default true */
    fullWidth?: boolean;
    /** Visible label (`Field.Label`), auto-associated with the control. */
    label?: string;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Suppress the visual `*` while keeping `required` semantics — for forms where every
     *  field is required and the asterisks become noise (UUI parity). @default false */
    hideRequiredIndicator?: boolean;
    /** Error state: red border + error ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
    error?: string;
    /** Grow to fit content; removes the manual resize handle (forces `resize="none"`). @default false */
    autoResize?: boolean;
    /** Manual resize affordance. Ignored when `autoResize` is `true`. @default "vertical" */
    resize?: TextareaResize;
    /** Fade the top/bottom edge of overflowing text as a scroll hint (moves the border onto a
     *  wrapper so it stays crisp). No effect with `autoResize` (it grows instead of scrolling). @default false */
    scrollFade?: boolean;
}
declare function Textarea(props: TextareaProps): React.JSX.Element;

export { Textarea, type TextareaProps, type TextareaResize, type TextareaSize };
