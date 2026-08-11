import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * `Select`'s one authored string.
 *
 * Small, and that is the point: `Select` was one of two Field controls with no scope at all, so an app
 * could configure `Combobox`'s and `DatePicker`'s placeholder app-wide and then had to pass
 * `<Select placeholder>` at every call site to reach the same word. A scope with one key is cheaper
 * than that asymmetry.
 */
export const SELECT_LABELS = {
  /** Default behind the `placeholder` prop — the caller's own prop still wins. */
  placeholder: "Select…",
} satisfies LabelTable;

export type SelectLabels = LabelOverrides<typeof SELECT_LABELS>;
