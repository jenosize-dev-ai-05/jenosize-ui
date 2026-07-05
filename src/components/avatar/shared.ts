/* Shared Avatar geometry, tokens, and helpers used by Avatar, AvatarGroup, and
 * AvatarLabelGroup. Intentionally NOT re-exported by the package barrel — the
 * style maps stay internal; only the public *types* are re-exported (from
 * Avatar.tsx) so consumers can refer to `AvatarSize` etc. */

export type AvatarSize = "xxs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
export type AvatarShape = "circle" | "square";
export type AvatarStatus = "online" | "offline";

/** Per-size geometry. `dot ≈ box ÷ 4`, `icon ≈ box × 0.6` and the initials
 *  `text` scale both mirror Untitled UI's avatar size map 1:1. `text` is unused
 *  at `xxs` (initials are suppressed — see Avatar's `useInitials` gate) and
 *  present only for type completeness. */
export const AVATAR_SIZE: Record<AvatarSize, { box: string; text: string; icon: string; dot: string }> = {
  xxs: { box: "size-4", text: "text-xs", icon: "size-2.5", dot: "size-1" },
  xs: { box: "size-6", text: "text-xs", icon: "size-4", dot: "size-1.5" },
  sm: { box: "size-8", text: "text-sm", icon: "size-5", dot: "size-2" },
  md: { box: "size-10", text: "text-md", icon: "size-6", dot: "size-2.5" },
  lg: { box: "size-12", text: "text-lg", icon: "size-7", dot: "size-3" },
  xl: { box: "size-14", text: "text-xl", icon: "size-8", dot: "size-3.5" },
  "2xl": { box: "size-16", text: "text-2xl", icon: "size-8", dot: "size-4" },
};

export const AVATAR_SHAPE: Record<AvatarShape, string> = {
  circle: "rounded-full",
  // Untitled UI's non-rounded avatar uses Tailwind-default `rounded-md` (6px) —
  // our 6px stop is `rounded-sm` (our --radius-md is 8px).
  square: "rounded-sm",
};

/** Per-size inner padding for the `border` prop (Untitled UI `rootWithBorder`):
 *  the root gains a `ring-1 ring-border-alt` hairline and the content circle
 *  shrinks by this padding so the ring reads as an outer frame. */
export const BORDER_PAD: Record<AvatarSize, string> = {
  xxs: "p-px",
  xs: "p-px",
  sm: "p-px",
  md: "p-px",
  lg: "p-[1.5px]",
  xl: "p-0.5",
  "2xl": "p-0.5",
};

export const STATUS: Record<AvatarStatus, { dot: string; label: string }> = {
  // Untitled UI online dot = success-500 (the dedicated --color-status-online role,
  // one step brighter than the success-600 solid fill).
  online: { dot: "bg-status-online", label: "Online" },
  // Light neutral dot (≈ gray-300) — a touch lighter than `fg-subtle`/gray-500.
  offline: { dot: "bg-border-strong", label: "Offline" },
};

/** Diameter of the bottom-right badge slot (verified check / custom badge), per
 *  size. Kept compact so the indicator sits on the edge without overwhelming the
 *  avatar (the presence dot uses the smaller `AVATAR_SIZE.dot` instead). */
export const INDICATOR_BOX: Record<AvatarSize, string> = {
  xxs: "size-2",
  xs: "size-2.5",
  sm: "size-3",
  md: "size-3.5",
  lg: "size-4",
  xl: "size-4.5",
  "2xl": "size-5",
};

/** Constant contrast cutout around every indicator (dot, verified, badge),
 *  painted in the page background so it reads on any avatar in light + dark. */
export const INDICATOR_RING = "ring-[1.5px] ring-bg";

/** First letter of the first and last word, uppercased (up to 2 letters). */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase();
  return (parts[0]!.charAt(0) + parts.at(-1)!.charAt(0)).toUpperCase();
}
