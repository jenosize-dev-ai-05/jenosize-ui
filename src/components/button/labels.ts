import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** `CloseButton` is what Dialog, AlertDialog, Drawer and Popover render, so this one key names
 *  every overlay's close affordance. The `label` prop remains the per-instance override. */
export const CLOSE_BUTTON_LABELS = {
  close: "Close",
} satisfies LabelTable;

export type CloseButtonLabels = LabelOverrides<typeof CLOSE_BUTTON_LABELS>;
