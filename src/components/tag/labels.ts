import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const TAG_LABELS = {
  /** Names the remove button after the tag it removes, so a row of five is five distinct names. */
  remove: (ctx: { label: string }) => `Remove ${ctx.label}`,
  /** The fallback when the tag's children are a node, which has no text to name it with. */
  removeGeneric: "Remove tag",
} satisfies LabelTable;

export type TagLabels = LabelOverrides<typeof TAG_LABELS>;
