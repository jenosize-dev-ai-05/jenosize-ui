import type { LabelOverrides, LabelTable } from "../../lib/labels";

export const AVATAR_LABELS = {
  /** The verified indicator's accessible name — the one Avatar marker that carries meaning. */
  verified: "Verified",
  /** The `+N` tile's trigger, when the group's overflow opens a list. */
  showMore: (ctx: { count: number }) => `Show ${ctx.count} more`,
  /** The `+N` tile itself, which is a `role="img"` and needs a name of its own. */
  overflowCount: (ctx: { count: number }) => `${ctx.count} more`,
  /** The overflow list with nothing in it. */
  empty: "No one to show",
  /** A revealed avatar that carries no `name`. */
  unknownName: "Unknown",
  /** The presence dot's two states — the marker is a dot, so its name is all it says. */
  online: "Online",
  offline: "Offline",
} satisfies LabelTable;

export type AvatarLabels = LabelOverrides<typeof AVATAR_LABELS>;
