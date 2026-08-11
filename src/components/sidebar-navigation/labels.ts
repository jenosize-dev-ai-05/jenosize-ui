import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** The rail's collapse toggle. The `<nav>` landmark's own name is already an `aria-label` prop
 *  (defaulting to "Main") and stays there — a landmark name is the app's, not the library's. */
export const SIDEBAR_NAVIGATION_LABELS = {
  expand: "Expand sidebar",
  collapse: "Collapse sidebar",
} satisfies LabelTable;

export type SidebarNavigationLabels = LabelOverrides<typeof SIDEBAR_NAVIGATION_LABELS>;
