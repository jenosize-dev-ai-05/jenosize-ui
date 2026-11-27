import * as React from 'react';
import { E as Era } from './date-utils-7hTFTXNK.js';
export { D as DateOrder, H as HourCycle, P as ParsedFormat } from './date-utils-7hTFTXNK.js';
import { g as DateInputLabels } from './labels-B2I8j-S4.js';

type DateInputSize = "sm" | "md" | "lg";

interface DateInputProps {
    /** Control height/padding/text size. @default "md" */
    size?: DateInputSize;
    /** Controlled value in the canonical shape the {@link DateInputProps.format} implies —
     *  `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm[:ss]`, or `HH:mm[:ss]` for a time-only field —
     *  or `null` while any segment is still empty. */
    value?: string | null;
    /** Uncontrolled initial value (same shape as {@link DateInputProps.value}). */
    defaultValue?: string;
    /** Fires with the canonical string, or `null` while incomplete or while the field is reporting a
     *  problem (impossible day, a segment out of range, outside `min`/`max`). Always Gregorian; era only
     *  affects display. */
    onValueChange?: (value: string | null) => void;
    /** Earliest allowed ISO date (always CE). An earlier complete date is kept as typed, emits `null`
     *  and reports `labels.outOfRange`; ↑/↓ on the year stops at this year. */
    min?: string;
    /** Latest allowed ISO date (always CE), inclusive — a date-only bound admits any time on its day.
     *  Same reporting as `min`. */
    max?: string;
    /**
     * What this field IS, as a token string: which segments exist, in what order, with
     * what separators — one prop instead of a boolean-per-feature.
     *
     * Tokens (date-fns spelling): `yyyy` `MM` `dd` · `HH` (24h) or `hh`＋`a` (12h) ·
     * `mm` `ss`. Everything else is a literal separator, so the punctuation is written,
     * not chosen from an enum. A date needs all three of `yyyy`/`MM`/`dd` (or none), a
     * time needs `HH|hh` ＋ `mm`, `ss` needs `mm`, and `hh` needs `a`.
     *
     * `"MM/dd/yyyy"` · `"dd/MM/yyyy"` · `"dd/MM/yyyy HH:mm"` · `"HH:mm"` (time-only) ·
     * `"hh:mm a"` · `"yyyy-MM-dd HH:mm:ss"`. An unparseable format warns in dev and
     * falls back to the default. @default "MM/dd/yyyy"
     */
    format?: string;
    /** Year era shown/typed in the year segment: `"ce"` (ค.ศ.) or `"be"` (พ.ศ. = ค.ศ. + 543).
     *  Not a `format` token — the era is a calendar, not a layout. The emitted value is always CE. @default "ce" */
    era?: Era;
    /** Override the component's own copy — the seven segment names a screen reader announces. Merges
     *  under `<JenosizeUIProvider labels={{ dateInput }}>`; see `docs/i18n-policy.md`. */
    labels?: DateInputLabels;
    /** Start slot: a **node** renders as an icon (e.g. a calendar, `fg-quaternary`); a **string** as a
     *  muted text affix. */
    leading?: React.ReactNode;
    /** End slot: a **node** renders as an icon; a **string** as a muted text affix. */
    trailing?: React.ReactNode;
    /**
     * Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`,
     * or an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. @see InputAddon
     */
    leadingAddon?: React.ReactNode;
    /** Bordered/interactive segment flush to the END edge (a "Today" button, a timezone select, …). @see InputAddon */
    trailingAddon?: React.ReactNode;
    /** Visible label (`Field.Label`), auto-associated with the control. */
    label?: string;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Error state: red border + error ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. While the field
     *  is reporting its own problem (impossible day, segment out of range, outside `min`/`max`) its message
     *  is shown instead — reword it with `labels`. */
    error?: string;
    /** Marks the field required for form submission. @default false */
    required?: boolean;
    /** Suppress the visual required `*` while keeping `required` semantics — for forms
     *  where every field is required and the asterisks become noise. @default false */
    hideRequiredIndicator?: boolean;
    /** Disables the field. @default false */
    disabled?: boolean;
    /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
    fullWidth?: boolean;
    /** Name of the hidden ISO input (form integration). */
    name?: string;
    /** Id of the field group. */
    id?: string;
    /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
    className?: string;
}
declare function DateInput(props: DateInputProps): React.JSX.Element;

export { DateInput, type DateInputProps, type DateInputSize, Era };
