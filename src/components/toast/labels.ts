import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const TOAST_LABELS = {
  /** The close affordance on every toast. */
  dismiss: "Dismiss",
  /** The viewport landmark. A secondary viewport names its corner so two regions are tellable
   *  apart; the ctx carries the raw `position`, and the space-separated rendering is this default's
   *  decision, not the caller's. */
  region: (ctx: { position: string; primary: boolean }) => (ctx.primary ? "Notifications" : `Notifications (${ctx.position.replace("-", " ")})`),
} satisfies LabelTable;

export type ToastLabels = LabelOverrides<typeof TOAST_LABELS>;
