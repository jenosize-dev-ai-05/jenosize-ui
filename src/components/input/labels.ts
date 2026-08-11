import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** The password reveal toggle, whose name flips with state — it names the ACTION, not the state. */
export const INPUT_LABELS = {
  showPassword: "Show password",
  hidePassword: "Hide password",
} satisfies LabelTable;

export type InputLabels = LabelOverrides<typeof INPUT_LABELS>;
