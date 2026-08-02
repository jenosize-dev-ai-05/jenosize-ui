/* The shared vocabulary for the library's DATA-FIRST list controls (AGENTS §11 /
 * `docs/api-policy.md`): Select, Combobox, RadioGroup, CheckboxGroup, TagGroup
 * all take a canonical `options` prop whose entries derive from one base shape here.
 *
 * Intentionally NOT re-exported wholesale by the package barrel — like
 * `control-size.ts` / `option-row.tsx` it is an internal building block. Only
 * the *public* group primitives (`Option` / `OptionGroup` / `OptionOrGroup` /
 * `isOptionGroup`) are re-exported by `src/index.ts`; each component re-exports
 * its own option type (`SelectOption`, `ComboboxOption`, …) via `export *`.
 *
 * Why a shared BASE and not one universal Option: the controls carry genuinely
 * different display metadata (Select/Combobox: `supporting` + `leading`/`trailing`
 * nodes; Radio/CheckboxGroup: `hint`; Tag: `leading`/`trailing` nodes). So `Option`
 * is only the irreducible identity (`value` + `label` + `disabled`); every control EXTENDS
 * it with its own fields. This also ends the old Select→Combobox back-dependency
 * (Combobox used to import `SelectOption` from Select). */

import type * as React from "react";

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
export interface Option<V extends string = string> {
  /** Unique value submitted / selected. */
  value: V;
  /** Visible label. Falls back to `value` when omitted. */
  label?: React.ReactNode;
  /** Marks the option unselectable + dimmed. @default false */
  disabled?: boolean;
}

/** A titled cluster of options (nested-group shape — AGENTS §11). Renders a
 *  group label followed by its options (Select / Combobox only). */
export interface OptionGroup<O extends Option = Option> {
  /** Group heading. */
  label: string;
  /** The options in this group. `readonly` so an `as const` options table — the way you get the
   *  literal value union that {@link Option}'s `V` infers from — is assignable here. */
  options: readonly O[];
}

/** An `options` entry: either a bare option or a titled group of them. */
export type OptionOrGroup<O extends Option = Option> = O | OptionGroup<O>;

/** The shape every control's `options` prop takes. `readonly` for the same reason as
 *  {@link OptionGroup.options}: `as const` produces a `readonly` tuple, and that is precisely the
 *  input that makes the value check bite. A mutable array is assignable to it, so this is strictly
 *  more permissive than the old `OptionOrGroup<O>[]`. */
export type OptionList<O extends Option = Option> = readonly OptionOrGroup<O>[];

/** A pinned footer action row for the listbox controls (Select / Combobox) — the bounded
 *  replacement for a free-form footer: create / see-all / manage / bulk / load-more. The
 *  component owns the row's look + keyboard focus; the caller supplies label + intent. */
export interface ListboxAction {
  /** Row label (e.g. "Create new role", "See all results"). */
  label: React.ReactNode;
  /** Fired when the row is activated. */
  onClick: () => void;
  /** Optional leading glyph (no default — a generic action isn't always "＋"). */
  icon?: React.ReactNode;
}

/** Narrows an `options` entry to a group. */
export function isOptionGroup<O extends Option>(entry: OptionOrGroup<O>): entry is OptionGroup<O> {
  return typeof entry === "object" && entry !== null && "options" in entry && Array.isArray((entry as OptionGroup<O>).options);
}

/** Display metadata shared by the TWO listbox controls (Select + Combobox).
 *  Radio/Tag do NOT use this — they extend {@link Option} with their own fields.
 *
 *  Deliberately node-slot, not typed: the caller drops whatever they want into
 *  `leading` / `trailing` — an `<Avatar>`, a `<Badge>`, an icon, a status dot —
 *  and the control just places it (aria-hidden, `shrink-0`). You size the node;
 *  a bare `<svg>` icon auto-sizes to the control, composed components render as
 *  built. The node is rendered as-is in the row AND mirrored into the trigger /
 *  multi-select chip, so keep it small (e.g. `<Avatar size="xs">`). */
export interface ListboxOption<V extends string = string> extends Option<V> {
  /** Secondary muted text (or node) after the label. */
  supporting?: React.ReactNode;
  /** Leading node at the row's start — `<Avatar>`, `<Badge>`, icon, or a status dot. */
  leading?: React.ReactNode;
  /** Trailing node at the row's end, before the selection marker — a `<Badge>`, ⌘K, count, … */
  trailing?: React.ReactNode;
}

/** Flattens `options` (groups included) into a `value → option` map — the
 *  channel that feeds the trigger mirror / chips / per-row enrichment. */
export function buildOptionMap<O extends Option>(options?: OptionList<O>): Map<string, O> {
  const map = new Map<string, O>();
  if (options) {
    for (const entry of options) {
      if (isOptionGroup(entry)) {
        for (const opt of entry.options) map.set(opt.value, opt);
      } else {
        map.set(entry.value, entry);
      }
    }
  }
  return map;
}

/** Shared flat/grouped iterator: branches group-vs-option ONCE so each control
 *  only supplies its own leaf renderers. The `item` renderer must key its node
 *  by `option.value`; the `group` renderer must key by its label (both unique). */
export function mapOptions<O extends Option>(
  options: OptionList<O>,
  render: {
    item: (option: O) => React.ReactNode;
    group: (label: string, children: React.ReactNode) => React.ReactNode;
  }
): React.ReactNode {
  return options.map((entry) =>
    isOptionGroup(entry)
      ? render.group(
          entry.label,
          entry.options.map((opt) => render.item(opt))
        )
      : render.item(entry)
  );
}
