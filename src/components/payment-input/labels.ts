import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** The two validation sentences the control writes itself. Both already have per-instance props
 *  (`brandError` / `luhnError`); this is what those props default to. */
export const PAYMENT_INPUT_LABELS = {
  brandError: "This card type isn't accepted.",
  luhnError: "Check the card number — a digit looks wrong.",
} satisfies LabelTable;

export type PaymentInputLabels = LabelOverrides<typeof PAYMENT_INPUT_LABELS>;
