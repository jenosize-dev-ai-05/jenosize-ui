import * as React from 'react';
import { O as OverflowMode } from './overflow-Df0h42Oi.js';
import { o as TagLabels } from './labels-B2I8j-S4.js';
import { b as Option } from './options-CPEIgjtd.js';

type TagSize = "sm" | "md" | "lg";

interface TagProps extends Omit<React.ComponentPropsWithoutRef<"span">, "children" | "color"> {
    /** Label (keep short). */
    children?: React.ReactNode;
    /** Control size. @default "md" */
    size?: TagSize;
    /** Leading node (decorative) — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an
     *  icon. The caller composes and sizes the node; the tag just places it (`aria-hidden`, `shrink-0`). */
    leading?: React.ReactNode;
    /** Trailing node — a count `<Badge seamless size="sm">`, a glyph. `seamless` makes the badge take
     *  the pill's own color (it inherits it) instead of its `color`/`variant`, exactly like a `seamless`
     *  control in an `<Input>` add-on slot. Rendered before the close button.
     *
     *  The chip's `size` is the caller's (inheritance can't carry a padding step) and it steps with the
     *  TAG, not with itself: `sm`/`md` tags take `size="sm"`, an `lg` tag takes `size="md"` — UUI's own
     *  count span is `text-xs` at the first two sizes and `text-sm` at `lg`. Unlike a tab or sidebar
     *  chip this one keeps the default `shape="badge"` (UUI's tight bespoke span, not the pill badge). */
    trailing?: React.ReactNode;
    /** When set, renders a trailing close `<button>` that calls this on activate. */
    onRemove?: () => void;
    /** Accessible label for the close button. @default `Remove ${children}` (string label) or "Remove tag". */
    removeLabel?: string;
    /** Override the component's own copy — what the remove button is named when `removeLabel` is
     *  absent. Merges under `<JenosizeUIProvider labels={{ tag }}>`; see `docs/i18n-policy.md`. */
    labels?: TagLabels;
    /** Take the close button out of the tab order (removal is driven elsewhere, e.g. `TagInput`'s Backspace). @default false */
    removeExcludeFromTabOrder?: boolean;
    /** `cursor-not-allowed` + disables the close button (the pill keeps full color, per UUI). @default false */
    disabled?: boolean;
    /**
     * What the label does when it exceeds the pill's width — see {@link OverflowMode}. Either
     * non-`visible` mode needs a bounded width (a `max-w-*` in `className`, or a constrained
     * parent) to have anything to act against. When wrapping, the leading slot, count, and close
     * button stay **vertically centered** against the whole multi-line pill. @default "visible"
     */
    overflow?: OverflowMode;
    /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
    className?: string;
}
declare function Tag(props: TagProps): React.JSX.Element;
declare namespace Tag {
    var displayName: string;
}
/** A data-first option for `TagGroup` `options` — the flat-props shape each
 *  selectable pill takes. `label` (base `Option.label`) becomes the pill content. */
interface TagOption<V extends string = string> extends Option<V> {
    /** Leading node (decorative) — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an icon. */
    leading?: React.ReactNode;
    /** Trailing node — a count `<Badge seamless size="sm">` (inherits the pill's color; `size="md"`
     *  under an `lg` tag), a glyph. */
    trailing?: React.ReactNode;
    /** How this item's label handles an over-long value. Overrides the group's `overflow`. */
    overflow?: OverflowMode;
    /** **Layout/spacing only** for this pill (margin, order, basis), merged via `cn()`. Never restyles internals. */
    className?: string;
}
interface TagGroupProps<V extends string = string> extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "dir" | "color" | "children"> {
    /** Controlled selected keys. **Checked against `options`** — `V` is inferred from the values you
     *  passed there, so a key that matches no pill is a compile error rather than a selection that
     *  never shows. `NoInfer` keeps this prop out of inference so the union can't widen to admit it.
     *  A widened `options` annotation leaves `V = string`. See `docs/type-safety-policy.md`. */
    value?: NoInfer<V>[];
    /** Initial selected keys (uncontrolled) — checked against `options` like {@link value}. @default [] */
    defaultValue?: NoInfer<V>[];
    /** Fires with the full selected-key array whenever it changes. */
    onValueChange?: (value: V[]) => void;
    /** Allow more than one selected tag at a time. `false` = single-select, which
     *  also disallows an empty selection (clicking the pressed tag keeps it, per UUI). @default true */
    multiple?: boolean;
    /** Control size; inherited by every pill. @default "md" */
    size?: TagSize;
    /** Disables every item in the group. @default false */
    disabled?: boolean;
    /** Show the persistent mini checkbox on every item (UUI's selection indicator).
     *  Set `false` to fall back to the house brand-tint selected look instead. @default true */
    showCheck?: boolean;
    /** Loop arrow-key focus at the ends. @default true */
    loopFocus?: boolean;
    /** How every item's label handles an over-long value (group default; a `TagOption` can
     *  override). Needs a bounded item width to act against. @default "visible" */
    overflow?: OverflowMode;
    /** Data-first options — the canonical (and only) API: renders one selectable
     *  pill per entry. `TagGroup` is flat-only (no compound parts). */
    options?: readonly TagOption<V>[];
    /** **Layout/spacing only**, merged via `cn()`. */
    className?: string;
}
declare function TagGroupRoot<V extends string = string>(props: TagGroupProps<V>): React.JSX.Element;
declare namespace TagGroupRoot {
    var displayName: string;
}
/** Data-first, flat-only (AGENTS §11 / docs/api-policy.md): `<TagGroup options=… />`
 *  renders the whole selectable-pill set from data. No public compound parts. */
declare const TagGroup: typeof TagGroupRoot;

export { Tag, TagGroup, type TagGroupProps, type TagOption, type TagProps, type TagSize };
