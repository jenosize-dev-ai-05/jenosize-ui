/* The shared vocabulary for the library's DATA-FIRST list controls (AGENTS §11 /
 * `docs/api-policy.md`): Select, Combobox, RadioGroup, TagGroup all take a
 * canonical `options` prop whose entries derive from one base shape here.
 *
 * Intentionally NOT re-exported wholesale by the package barrel — like
 * `control-size.ts` / `option-row.tsx` it is an internal building block. Only
 * the *public* group primitives (`Option` / `OptionGroup` / `OptionOrGroup` /
 * `isOptionGroup`) are re-exported by `src/index.ts`; each component re-exports
 * its own option type (`SelectOption`, `ComboboxOption`, …) via `export *`.
 *
 * Why a shared BASE and not one universal Option: the four controls carry
 * genuinely different display metadata (Select/Combobox: avatar/dot/supporting/
 * icons; Radio: hint; Tag: count/avatarSrc). So `Option` is only the
 * irreducible identity (`value` + `label` + `disabled`); every control EXTENDS
 * it with its own fields. This also ends the old Select→Combobox back-dependency
 * (Combobox used to import `SelectOption` from Select). */

import type * as React from "react";

/** The irreducible identity every list option shares. Individual controls
 *  extend this with their own display metadata. */
export interface Option {
  /** Unique value submitted / selected. */
  value: string;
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
  /** The options in this group. */
  options: O[];
}

/** An `options` entry: either a bare option or a titled group of them. */
export type OptionOrGroup<O extends Option = Option> = O | OptionGroup<O>;

/** Narrows an `options` entry to a group. */
export function isOptionGroup<O extends Option>(entry: OptionOrGroup<O>): entry is OptionGroup<O> {
  return typeof entry === "object" && entry !== null && "options" in entry && Array.isArray((entry as OptionGroup<O>).options);
}

/** Rich display metadata shared by the TWO listbox controls (Select + Combobox).
 *  Radio/Tag do NOT use this — they extend {@link Option} with their own fields. */
export interface ListboxOption extends Option {
  /** Secondary muted text after the label. */
  supportingText?: React.ReactNode;
  /** Leading avatar (wins over `leadingIcon` and `dot`). */
  avatar?: { src?: string; name?: string };
  /** Leading success status dot (ignored when `avatar` is set). */
  dot?: boolean;
  /** Leading icon (used when there's no `avatar`). */
  leadingIcon?: React.ReactNode;
  /** Trailing icon/badge/meta at the row's end, before the selection marker. */
  trailingIcon?: React.ReactNode;
}

/** Flattens `options` (groups included) into a `value → option` map — the
 *  channel that feeds the trigger mirror / chips / per-row enrichment. */
export function buildOptionMap<O extends Option>(options?: OptionOrGroup<O>[]): Map<string, O> {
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
  options: OptionOrGroup<O>[],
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
