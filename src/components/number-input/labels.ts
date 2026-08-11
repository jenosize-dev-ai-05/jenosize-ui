import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** The stepper's two affordances. Both increment buttons (the ±  pair and the chevron stack) share
 *  one name — they are the same action drawn twice, and a screen reader should not learn two. */
export const NUMBER_INPUT_LABELS = {
  decrease: "Decrease",
  increase: "Increase",
} satisfies LabelTable;

export type NumberInputLabels = LabelOverrides<typeof NUMBER_INPUT_LABELS>;
