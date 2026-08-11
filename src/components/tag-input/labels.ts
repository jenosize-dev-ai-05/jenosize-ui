import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * One scope for both spellings of the control — `TagInput` and `TagInputOuter` — which is the whole
 * reason it is a scope rather than two defaults. The literal was written twice, once per file, so a
 * caller wanting a different word had to pass `placeholder` at every call site of BOTH.
 */
export const TAG_INPUT_LABELS = {
  /** Default behind the `placeholder` prop — the caller's own prop still wins. */
  placeholder: "Add tag…",
} satisfies LabelTable;

export type TagInputLabels = LabelOverrides<typeof TAG_INPUT_LABELS>;
