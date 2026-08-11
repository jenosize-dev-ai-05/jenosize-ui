import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const HEADER_NAVIGATION_LABELS = {
  /** The mobile drawer trigger's tooltip, which is also its accessible name. */
  openNavigation: "Open navigation",
  /** The brand lockup, which is a link with a logo inside and therefore no text of its own. */
  homepage: "Go to homepage",
} satisfies LabelTable;

export type HeaderNavigationLabels = LabelOverrides<typeof HEADER_NAVIGATION_LABELS>;
