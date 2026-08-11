import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const BREADCRUMB_LABELS = {
  /** The "…" trigger. The English default owns its own `count === 1` branch — a language with a
   *  different plural rule owns the whole function, which is why this is not a string. */
  showHidden: (ctx: { count: number }) => `Show ${ctx.count} hidden breadcrumb${ctx.count === 1 ? "" : "s"}`,
} satisfies LabelTable;

export type BreadcrumbLabels = LabelOverrides<typeof BREADCRUMB_LABELS>;
