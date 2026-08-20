import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** The three strings a slider authors that the caller never passes in.
 *
 *  `minimum` / `maximum` name the two thumbs of a RANGE — a single-thumb slider takes its name from
 *  the field label instead and needs neither. Base UI already announces which end a thumb is
 *  through `aria-valuetext` ("1,500 start range"), but that string is hard-coded English inside the
 *  primitive, so it cannot be the only channel that says it: these are the translatable ones. */
export const SLIDER_LABELS = {
  /** `getAriaLabel(0)` on a range — the lower thumb. */
  minimum: "Minimum",
  /** `getAriaLabel(1)` on a range — the upper thumb. */
  maximum: "Maximum",
  /** The `editable` bubble's text input. It is a SECOND focusable control inside the slider, so it
   *  owes its own name — the thumbs keep theirs. */
  editValue: "Edit value",
} satisfies LabelTable;

export type SliderLabels = LabelOverrides<typeof SLIDER_LABELS>;
