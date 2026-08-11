import type { LabelOverrides, LabelReader, LabelTable } from "../../lib/labels";

export const TREE_LABELS = {
  /** The default behind the `emptyMessage` prop. */
  emptyMessage: "Nothing here",
  /** The OTHER empty state: "nothing matched" and "there is nothing here" are different sentences. */
  noMatches: (ctx: { query: string }) => `No matches for “${ctx.query}”`,
  /** A branch whose lazy children failed to load, and the button beside it. */
  loadError: "Couldn’t load",
  retry: "Retry",
  /** The name a moved node falls back to when its label is a node, not a string. */
  itemFallback: "Item",
  /**
   * The reorder live region.
   *
   * The ctx carries the raw `position` union, not an English preposition — a translation should not
   * have to parse `"into"`, so the position → verb mapping is this default's job.
   */
  moved: (ctx: { name: string; position: "child" | "before" | "after"; target: string }) =>
    `${ctx.name} moved ${ctx.position === "child" ? "into" : ctx.position} ${ctx.target}`,
  /** The same move with no named target. */
  movedRoot: (ctx: { name: string }) => `${ctx.name} moved`,
} satisfies LabelTable;

export type TreeLabels = LabelOverrides<typeof TREE_LABELS>;

/** The resolved reader, carried down on the row context — the object rows already take. */
export type TreeLabelReader = LabelReader<typeof TREE_LABELS>;
