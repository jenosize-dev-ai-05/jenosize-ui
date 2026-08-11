import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * The Field frame's own copy. It lives on `FieldFrame` / `FieldGroupFrame`, so ONE table serves all
 * 14 Field controls — this is deliberately NOT a per-control `labels` prop, because the frame-parity
 * contract (AGENTS §6) is about the shared frame PROPS and this string is the frame's own.
 */
export const FIELD_LABELS = {
  /** Appended to a required control's accessible name, visually hidden. Leading comma included:
   *  it is a name FRAGMENT ("Email, required"), not a sentence. */
  required: ", required",
} satisfies LabelTable;

export type FieldLabels = LabelOverrides<typeof FIELD_LABELS>;
