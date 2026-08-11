import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const COMBOBOX_LABELS = {
  /** The trigger that opens the list without typing. */
  showOptions: "Show options",
  /** The ✕ that empties the input. */
  clear: "Clear",
  /** A multi-value chip's remove button, named after the value it drops. */
  removeValue: (ctx: { label: string }) => `Remove ${ctx.label}`,
  /** The free-text creation row. */
  create: (ctx: { query: string }) => `Create “${ctx.query}”`,
  /** Defaults behind the `placeholder`, `emptyMessage` and loading props — each prop still wins. */
  placeholder: "Search…",
  emptyMessage: "No results found.",
  loading: "Loading…",
} satisfies LabelTable;

export type ComboboxLabels = LabelOverrides<typeof COMBOBOX_LABELS>;
