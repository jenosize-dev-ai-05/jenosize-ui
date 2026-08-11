import type { LabelOverrides, LabelTable } from "../lib/labels";

/**
 * The form layer's authored CHROME copy.
 *
 * Deliberately separate from `src/form/messages.tsx`, which is not the same thing under a different
 * name: that file holds VALIDATION copy, keyed by rule ("required", "minLength"), and it shipped this
 * exact cascade before `src/lib/labels.ts` generalised it. What lives here is the furniture — a row's
 * remove button, an array's add button, a file field's trigger and its empty text — none of which is
 * a rule name and none of which had anywhere to go.
 *
 * These were unreachable for a different reason than the components': the gate's scan root was
 * `src/components`, so the whole `jenosize-ui/form` subpath was never read at all. A scan root is a
 * claim about coverage, and that one quietly excluded a public entry point.
 */
export const FORM_LABELS = {
  /** `FormArray`'s per-row remove button, when it renders icon-only and has no visible text. */
  removeRow: "Remove row",
  /** Default behind `FormArray`'s `addLabel` prop — the caller's own prop still wins. */
  addRow: "Add",
  /** Defaults behind `Form.FileInput`'s `buttonLabel` / `placeholder` props — each prop still wins. */
  uploadButton: "Upload",
  filePlaceholder: "Choose a file",
} satisfies LabelTable;

export type FormLabels = LabelOverrides<typeof FORM_LABELS>;
