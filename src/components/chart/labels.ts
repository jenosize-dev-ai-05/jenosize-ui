import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** One scope for all six charts — they share `ChartFrame`, so they share the sentence it renders
 *  in place of a plot. The per-instance `emptyMessage` prop still wins. */
export const CHART_LABELS = {
  empty: "No data to display",
} satisfies LabelTable;

export type ChartLabels = LabelOverrides<typeof CHART_LABELS>;
