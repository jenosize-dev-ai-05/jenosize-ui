import * as React from 'react';
import { I as InputLabels } from './labels-B2I8j-S4.js';

type InputSize = "sm" | "md" | "lg";
interface InputProps extends Omit<React.ComponentPropsWithoutRef<"input">, "size" | "prefix" | "value" | "defaultValue"> {
    /** Control height/padding/text/icon size. @default "md" */
    size?: InputSize;
    /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
    fullWidth?: boolean;
    /** Native input type (fixed allow-list). `"password"` adds a reveal toggle. For numeric entry use `<NumberInput>`. @default "text" */
    type?: "text" | "email" | "password";
    /** Visible label (`Field.Label`), auto-associated with the control. */
    label?: string;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the field (`Field.Description`). Accepts rich content (e.g. a checklist); hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Error state: red border + error ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
    error?: string;
    /** Start slot: a **node** renders as an icon (`fg-quaternary`); a **string** renders as a
     *  muted text affix (e.g. `"https://"`, `"$"`). */
    leading?: React.ReactNode;
    /** End slot: a **node** renders as an icon; a **string** as a muted text affix (`"USD"`,
     *  `".00"`). Ignored when `type="password"`. */
    trailing?: React.ReactNode;
    /**
     * Bordered/interactive segment flush to the START edge — a unit, a `<select>`,
     * or an icon `<Button>`. Wrap static content in `<InputAddon>` (it reads the edge
     * + size from the slot); pass a `<Button>`/`<select>` directly. @see InputAddon
     */
    leadingAddon?: React.ReactNode;
    /** Bordered/interactive segment flush to the END edge (Copy button, currency `<select>`, …). @see InputAddon */
    trailingAddon?: React.ReactNode;
    /** Fade the trailing (and leading, once scrolled) edge of overflowing text as a scroll hint,
     *  instead of the text hard-clipping at the border. @default false */
    scrollFade?: boolean;
    /** Suppress the visual required `*` while keeping `required` semantics — for forms
     *  where every field is required and the asterisks become noise. @default false */
    hideRequiredIndicator?: boolean;
    /** Override the component's own copy — the password toggle's two names. Merges under
     *  `<JenosizeUIProvider labels={{ input }}>`; see `docs/i18n-policy.md`. */
    labels?: InputLabels;
    value?: string | number;
    defaultValue?: string | number;
}
interface InputAddonProps {
    /** Must match the sibling `<Input size>` so the bleed cancels its padding exactly.
     *  Defaults from the host slot. @default "md" */
    size?: InputSize;
    /** Addon content: a unit/currency label, an icon, or short static text. */
    children: React.ReactNode;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
}
/** The STATIC content of a bordered, full-height segment that butts flush against an
 *  `<Input>` edge — the "input group" add-on. This only lays out the content (padding +
 *  text size); the divider, bleed, muted tone, and clipped corners belong to the host
 *  add-on slot. For an INTERACTIVE add-on, pass a `<Button seamless>` / `<NativeSelect
 *  seamless>` to `leading/trailingAddon` directly instead of wrapping it here (avoids
 *  double padding) — see `docs/seamless-policy.md`. */
declare function InputAddon({ size: sizeProp, children, className }: InputAddonProps): React.JSX.Element;
declare function Input(props: InputProps): React.JSX.Element;

export { Input, InputAddon, type InputAddonProps, type InputProps, type InputSize };
