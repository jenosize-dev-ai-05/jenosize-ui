import * as React from 'react';
import { C as ControlSize } from './control-size-CaxQhkKh.js';

type VerificationCodeInputSize = ControlSize;
/** What each slot accepts. Drives `inputMode`, the hidden input's validation `pattern`, and which
 *  characters a paste keeps. `"none"` accepts anything. */
type VerificationCodeValidationType = "numeric" | "alpha" | "alphanumeric" | "none";
/** Which glyph a masked slot shows in place of its character. The switch and its setting are ONE
 *  prop (`mask?: false | VerificationCodeMask`), like `useTable({ paginate: false | {…} })` — a
 *  separate `maskGlyph` would be silently dead whenever masking is off (AGENTS §11). */
type VerificationCodeMask = "star" | "dot";
interface VerificationCodeInputProps extends Omit<React.ComponentPropsWithoutRef<"div">, "onChange" | "defaultValue" | "children"> {
    /**
     * Slot count. A NUMBER renders one flat row (`6` → ▢▢▢▢▢▢). An ARRAY renders groups separated by
     * a dash (`[3, 3]` → ▢▢▢ – ▢▢▢) and the total length is the SUM, so a `length`/`groups`
     * disagreement is unspellable and there is no dev-warn policing a state the type invented.
     *
     * REQUIRED, with no default: a code's length is dictated by whatever service issues it, never by
     * a house opinion.
     */
    length: number | readonly number[];
    /** Box size + inter-box gap + text size. @default "md" */
    size?: VerificationCodeInputSize;
    /** Controlled value — the whole code as one string, shorter than the total while incomplete. */
    value?: string;
    /** Uncontrolled initial value (same shape as {@link VerificationCodeInputProps.value}). */
    defaultValue?: string;
    /** Fires with the WHOLE code on every edit, never a single character. */
    onValueChange?: (value: string) => void;
    /**
     * Fires the moment the last slot fills — including on a paste that completes the code.
     *
     * Prefer this over the group's `onBlur` for validation: blur bubbles, so `onBlur` also fires on
     * every move between slots and would validate mid-entry.
     */
    onComplete?: (value: string) => void;
    /** What each slot accepts. @default "numeric" */
    validationType?: VerificationCodeValidationType;
    /**
     * Hide the entered characters, for PIN entry — `"star"` (✳) or `"dot"` (●), `false` to show them.
     *
     * Either mode renders the slots as `type="password"`, so the real characters stay unreadable and
     * uncopyable; the browser's own bullets are then hidden and WE draw the glyph, because a browser
     * offers no way to choose it (and draws a different one per platform).
     *
     * @default false
     */
    mask?: false | VerificationCodeMask;
    /** Submit the owning `<form>` the instant the code completes. @default false */
    autoSubmit?: boolean;
    /** Show the value but refuse edits. @default false */
    readOnly?: boolean;
    /** Visible label (`Field.Label`), which names the slot group. */
    label?: string;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Marks the field required for form submission. @default false */
    required?: boolean;
    /** Suppress the visual required `*` while keeping `required` semantics. @default false */
    hideRequiredIndicator?: boolean;
    /** Error state: red edge + error focus ring and `aria-invalid` on every slot. @default false */
    invalid?: boolean;
    /** Optional error message (`Field.Error`). A non-empty `error` also implies `invalid`. */
    error?: string;
    /** Disables every slot. @default false */
    disabled?: boolean;
    /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
    fullWidth?: boolean;
    /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
    className?: string;
    /** Name of the hidden submission input `OTPField.Root` renders (form integration). */
    name?: string;
    /** Id of the first slot; the rest derive theirs from it (`{id}-2`, `{id}-3`, …). */
    id?: string;
}
declare function VerificationCodeInput(props: VerificationCodeInputProps): React.JSX.Element;

export { VerificationCodeInput, type VerificationCodeInputProps, type VerificationCodeInputSize, type VerificationCodeMask, type VerificationCodeValidationType };
