import * as React from 'react';

/** The irreducible identity every list option shares. Individual controls
 *  extend this with their own display metadata.
 *
 *  **Generic in the value** so a control can tie its `value` prop to the options it was
 *  actually given: with a literal-typed `options` (an inline array, `as const`, or a
 *  `satisfies`), `V` infers to the union of those values and a typo in `value` is a compile
 *  error. A widened annotation (`const OPTS: SelectOption[]`) leaves `V = string`, i.e. the
 *  historical behaviour — the check appears where the data is precise and never blocks where
 *  it isn't. `Option<"a">` is assignable to `Option<string>`, so every `<O extends Option>`
 *  helper below keeps working unchanged. Full rationale: `docs/type-safety-policy.md`. */
interface Option<V extends string = string> {
    /** Unique value submitted / selected. */
    value: V;
    /** Visible label. Falls back to `value` when omitted. */
    label?: React.ReactNode;
    /** Marks the option unselectable + dimmed. @default false */
    disabled?: boolean;
}
/** A titled cluster of options (nested-group shape — AGENTS §11). Renders a
 *  group label followed by its options (Select / Combobox only). */
interface OptionGroup<O extends Option = Option> {
    /** Group heading. */
    label: string;
    /** The options in this group. `readonly` so an `as const` options table — the way you get the
     *  literal value union that {@link Option}'s `V` infers from — is assignable here. */
    options: readonly O[];
}
/** An `options` entry: either a bare option or a titled group of them. */
type OptionOrGroup<O extends Option = Option> = O | OptionGroup<O>;
/** The shape every control's `options` prop takes. `readonly` for the same reason as
 *  {@link OptionGroup.options}: `as const` produces a `readonly` tuple, and that is precisely the
 *  input that makes the value check bite. A mutable array is assignable to it, so this is strictly
 *  more permissive than the old `OptionOrGroup<O>[]`. */
type OptionList<O extends Option = Option> = readonly OptionOrGroup<O>[];
/** A pinned footer action row for the listbox controls (Select / Combobox) — the bounded
 *  replacement for a free-form footer: create / see-all / manage / bulk / load-more. The
 *  component owns the row's look + keyboard focus; the caller supplies label + intent. */
interface ListboxAction {
    /** Row label (e.g. "Create new role", "See all results"). */
    label: React.ReactNode;
    /** Fired when the row is activated. */
    onClick: () => void;
    /** Optional leading glyph (no default — a generic action isn't always "＋"). */
    icon?: React.ReactNode;
}
/** Narrows an `options` entry to a group. */
declare function isOptionGroup<O extends Option>(entry: OptionOrGroup<O>): entry is OptionGroup<O>;
/** Display metadata shared by the TWO listbox controls (Select + Combobox).
 *  Radio/Tag do NOT use this — they extend {@link Option} with their own fields.
 *
 *  Deliberately node-slot, not typed: the caller drops whatever they want into
 *  `leading` / `trailing` — an `<Avatar>`, a `<Badge>`, an icon, a status dot —
 *  and the control just places it (aria-hidden, `shrink-0`). You size the node;
 *  a bare `<svg>` icon auto-sizes to the control, composed components render as
 *  built. The node is rendered as-is in the row AND mirrored into the trigger /
 *  multi-select chip, so keep it small (e.g. `<Avatar size="xs">`). */
interface ListboxOption<V extends string = string> extends Option<V> {
    /** Secondary muted text (or node) after the label. */
    supporting?: React.ReactNode;
    /** Leading node at the row's start — `<Avatar>`, `<Badge>`, icon, or a status dot. */
    leading?: React.ReactNode;
    /** Trailing node at the row's end, before the selection marker — a `<Badge>`, ⌘K, count, … */
    trailing?: React.ReactNode;
}

export { type ListboxOption as L, type OptionList as O, type ListboxAction as a, type Option as b, type OptionGroup as c, type OptionOrGroup as d, isOptionGroup as i };
