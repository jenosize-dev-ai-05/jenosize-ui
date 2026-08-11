import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const DROPZONE_LABELS = {
  /** The bright half of the prompt — a real `<button>`, which is why it is its own key. */
  clickToUpload: "Click to upload",
  /**
   * The muted remainder of the same sentence.
   *
   * The two halves are ONE sentence split across an element boundary for styling, and the styled
   * action always comes first. A language that cannot keep that order sets `clickToUpload` to the
   * whole phrase and `dragAndDrop` to `""` (or the reverse) — deliberately a documented workaround
   * rather than a third "whole sentence" key, because interpolating a styled NODE would mean a ctx
   * carrying markup, which this layer does not do.
   */
  dragAndDrop: "or drag and drop",
  /** Appended to the zone's accessible name when the field is required. */
  required: ", required",
} satisfies LabelTable;

export type DropzoneLabels = LabelOverrides<typeof DROPZONE_LABELS>;

export const FILE_LIST_LABELS = {
  /** The three status words, visible beside each row's glyph. */
  statusUploading: "Uploading…",
  statusComplete: "Complete",
  statusFailed: "Failed",
  /** The row affordance's verb, which also composes into its accessible name. */
  cancel: "Cancel",
  remove: "Remove",
  /** The retry link under a failed row. */
  retry: "Try again",
  /** The fallback failure line, when the upload reported no error of its own. */
  uploadFailed: "Upload failed",
  /** A bare "Remove" makes a five-row list announce five identical buttons, so the file's name is
   *  part of the name. */
  actionForFile: (ctx: { verb: string; name: string }) => `${ctx.verb} ${ctx.name}`,
  /** The progress bar's name while a row uploads. */
  uploading: (ctx: { name: string }) => `Uploading ${ctx.name}`,
} satisfies LabelTable;

export type FileListLabels = LabelOverrides<typeof FILE_LIST_LABELS>;
