import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * Four strings. The accessible name is the interesting one: it is a sentence with a hole, so it is a
 * `Label<Ctx>` function rather than a `{token}` grammar — a grammar cannot express a plural and `Intl`
 * belongs to the app. Its ctx carries the value as an already-FORMATTED display string, never a URL
 * object, because reordering words is all a translator should have to do.
 */
export const QR_CODE_LABELS = {
  /** The `sr-only` text the `role="img"` svg is named by. */
  name: (ctx: { value: string }) => `QR code for ${ctx.value}`,
  /** Shown in place of the name when `value` did not encode. */
  unavailable: "QR code unavailable",
  downloadPng: "Download PNG",
  downloadSvg: "Download SVG",
} satisfies LabelTable;

export type QrCodeLabels = LabelOverrides<typeof QR_CODE_LABELS>;
