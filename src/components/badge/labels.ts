import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** The default behind the `dismissLabel` prop — the prop is still the per-instance answer. */
export const BADGE_LABELS = {
  dismiss: "Dismiss",
} satisfies LabelTable;

export type BadgeLabels = LabelOverrides<typeof BADGE_LABELS>;
