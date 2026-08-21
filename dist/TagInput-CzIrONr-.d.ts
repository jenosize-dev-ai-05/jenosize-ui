import * as React from 'react';
import { r as TagInputLabels } from './labels-C992bt7G.js';

type TagInputSize = "sm" | "md" | "lg";
/** Which keystroke commits the draft into a tag. A NAMED set, not raw `string[]`: the old shape
 *  mixed two vocabularies in one array (`"Enter"` is a `KeyboardEvent.key`, `","` is a literal
 *  character), so `"Comma"`/`"Spacebar"`/`"COMMA"` all type-checked and all silently did nothing —
 *  and whether a separator ALSO split a pasted list was derived from `s.length === 1`, i.e. from
 *  spelling rather than intent. Each name now owns exactly one key AND one paste character. */
type TagInputSeparator = "enter" | "comma" | "semicolon" | "space" | "tab";
/** Props shared by `TagInput` (pills inside the field) and `TagInputOuter` (pills below). */
interface TagInputBaseProps {
    /** Control height/padding/text size. @default "md" */
    size?: TagInputSize;
    /** Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`;
     *  a per-instance key wins. See `docs/i18n-policy.md`. */
    labels?: TagInputLabels;
    /** Controlled tags. */
    value?: string[];
    /** Uncontrolled initial tags. */
    defaultValue?: string[];
    /** Fires with the full tag list whenever it changes. */
    onValueChange?: (tags: string[]) => void;
    /** Fires with the single tag just committed (typed, separator, or paste-split). */
    onTagAdded?: (tag: string) => void;
    /** Fires with the single tag just removed (pill ✕, or Delete/Backspace on a focused pill). */
    onTagRemoved?: (tag: string) => void;
    /** Which keystrokes commit the draft into a tag — each also splits a pasted list on its own
     *  character (`enter` → newline, `tab` → tab). @default ["enter", "comma"] */
    separators?: TagInputSeparator[];
    /** Maximum number of tags. */
    max?: number;
    /** Allow the same tag more than once. @default false */
    allowDuplicates?: boolean;
    /** Reject a candidate tag when this returns false — the input-side filter.
     *  (Named like the native `accept` attribute: what the control will take in. The form
     *  layer's `validate` bag is a different axis — what PASSES on submit.) */
    accept?: (tag: string) => boolean;
    /** Placeholder shown when empty. @default "Add tag…" */
    placeholder?: string;
    /** Visible label (`Field.Label`), auto-associated with the draft input. */
    label?: string;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Error state: red border + error ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
    error?: string;
    /** Marks the field required; shows a `*` (brand → red when invalid). @default false */
    required?: boolean;
    /** Suppress the visual `*` while keeping `required` semantics — for forms where every
     *  field is required and the asterisks become noise (UUI parity). @default false */
    hideRequiredIndicator?: boolean;
    /** Disables the field and removal. @default false */
    disabled?: boolean;
    /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
    fullWidth?: boolean;
    /** Start slot: a **node** renders as an icon (`fg-quaternary`); a **string** as a muted text
     *  affix. Sits before the pill row. */
    leading?: React.ReactNode;
    /** End slot: a **node** renders as an icon; a **string** as a muted text affix. */
    trailing?: React.ReactNode;
    /** Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`, or
     *  an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. @see InputAddon */
    leadingAddon?: React.ReactNode;
    /** Bordered/interactive segment flush to the END edge (a "Clear all" button, a scope select, …). @see InputAddon */
    trailingAddon?: React.ReactNode;
    /** Cap the visible height to N rows of tags — the same contract as `Select`/`Combobox`
     *  (`field/tag-row.tsx`): unset = pills wrap and the control grows · `1` = one row, scrolling
     *  sideways · `n>1` = n rows, then scrolling vertically. Inner: scrolls the field shell.
     *  Outer: scrolls the pill block below. */
    maxRows?: number;
    /** Form name — one hidden `<input>` per tag is emitted under it. */
    name?: string;
    /** Id of the draft input. */
    id?: string;
    /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
    className?: string;
}

type TagInputProps = TagInputBaseProps;
/** Tag input with removable pills rendered INSIDE the field, before the caret.
 *  Type + Enter/comma to add; Backspace/ArrowLeft on an empty draft focuses the
 *  last pill (UUI roving model) — Delete/Backspace then removes it, ArrowRight
 *  returns to the input. */
declare function TagInput(props: TagInputProps): React.JSX.Element;

export { TagInput as T, type TagInputProps as a, type TagInputSeparator as b, type TagInputSize as c, type TagInputBaseProps as d };
