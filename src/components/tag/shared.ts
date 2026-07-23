/* Shared Tag geometry, tokens, and presentational pieces used by `Tag` (the
 * removable/display pill, a <span>) and `TagGroup.Item` (the selectable pill, a
 * Base UI Toggle <button>). Intentionally NOT re-exported by the package barrel —
 * the style maps stay internal; only the public `TagSize` / `TagDotColor` types are
 * re-exported (from Tag.tsx). Every value is a 1:1 map of Untitled UI's Tag onto
 * our semantic @theme roles (see docs/components/tag.md "Tokens used"):
 *   bg-primary→bg-bg · text-secondary→fg-secondary · ring-primary→border-strong
 *   fg-quaternary→fg-quaternary · fg-quaternary_hover→fg-subtle
 *   bg-primary_hover→bg-subtle · bg-tertiary→bg-muted
 *   checkbox selected: bg-brand-solid→bg-bg-brand · ring-brand-solid→border-brand-solid
 *   rounded-md(6px)→rounded-sm · checkbox rounded(4px)→rounded-xs · close/count rounded-[3px]
 */

import { cn } from "../../lib/cn";

export type TagSize = "sm" | "md" | "lg";

/** Constrained dot-color union over the `--color-utility-*-accent` roles (house
 *  extension of UUI's arbitrary `dotClassName` escape hatch). */
export type TagDotColor = "gray" | "brand" | "success" | "warning" | "error" | "blue" | "indigo" | "purple" | "pink" | "orange" | "teal";

/** Dot fill per color. `success` (the default) keeps UUI's exact
 *  `text-fg-success-secondary` role (flips -500 → -400 in dark); the other ten map
 *  to the mode-constant `utility-*-accent` roles. */
export const TAG_DOT_COLOR: Record<TagDotColor, string> = {
  success: "text-fg-success-secondary",
  gray: "text-utility-gray-accent",
  brand: "text-utility-brand-accent",
  warning: "text-utility-warning-accent",
  error: "text-utility-error-accent",
  blue: "text-utility-blue-accent",
  indigo: "text-utility-indigo-accent",
  purple: "text-utility-purple-accent",
  pink: "text-utility-pink-accent",
  orange: "text-utility-orange-accent",
  teal: "text-utility-teal-accent",
};

// UUI root: flex items-center gap-0.75 rounded-md bg-primary text-secondary ring-1 ring-primary ring-inset.
// The pill stays NEUTRAL at every state (no hover, no selected tint) — selection is
// conveyed by the persistent mini checkbox (`tagCheckboxBoxClass`). `group/tag` lets
// the checkbox react to the Toggle's `data-pressed` / `data-disabled`.
// `whitespace-nowrap` is NOT here — it is applied conditionally in `tagRootClass`
// (a wrapping pill drops it), mirroring Badge's wrap/truncate support.
export const TAG_BASE =
  "group/tag inline-flex items-center gap-0.75 rounded-sm bg-bg text-fg-secondary " +
  "ring-1 ring-inset ring-border-strong font-sans font-medium select-none " +
  "transition duration-50 ease-linear";

interface TagSizeStyle {
  /** Root base padding + text (before per-slot pad overrides). */
  root: string;
  padCheckbox: string;
  padAvatar: string;
  padDot: string;
  padCount: string;
  padClose: string;
  /** Gap inside the content wrapper (checkbox·leading·label·count). */
  content: string;
  /** Count badge padding + text. */
  count: string;
  /** Mini-checkbox box (persistent in selectable mode). */
  checkboxBox: string;
  /** Check glyph inside the mini checkbox. */
  checkIcon: string;
  /** Close button padding + icon (size + stroke width). */
  closeRoot: string;
  closeIcon: string;
}

export const TAG_SIZE: Record<TagSize, TagSizeStyle> = {
  sm: {
    root: "px-2 py-0.75 text-xs",
    padCheckbox: "pl-1.25",
    padAvatar: "pl-1",
    padDot: "pl-1.5",
    padCount: "pr-1",
    padClose: "pr-1",
    content: "gap-1",
    count: "px-1 text-xs",
    checkboxBox: "size-3.5",
    checkIcon: "size-2.5",
    closeRoot: "p-0.5",
    closeIcon: "size-2.5 stroke-[3.6px]",
  },
  md: {
    root: "px-2.25 py-0.5 text-sm",
    padCheckbox: "pl-1",
    padAvatar: "pl-1.25",
    padDot: "pl-1.75",
    padCount: "pr-0.75",
    padClose: "pr-1",
    content: "gap-1.25",
    count: "px-1.25 text-xs",
    checkboxBox: "size-4",
    checkIcon: "size-3",
    closeRoot: "p-0.5",
    closeIcon: "size-3 stroke-[2.86px]",
  },
  lg: {
    root: "px-2.5 py-1 text-sm",
    padCheckbox: "pl-1.25",
    padAvatar: "pl-1.75",
    padDot: "pl-2.25",
    padCount: "pr-1",
    padClose: "pr-1",
    content: "gap-1.5",
    count: "px-1.5 text-sm",
    checkboxBox: "size-4.5",
    checkIcon: "size-3.5",
    closeRoot: "p-0.75",
    closeIcon: "size-3.5 stroke-3",
  },
};

export interface TagRootFlags {
  withCheckbox?: boolean;
  withAvatar?: boolean;
  withDot?: boolean;
  withCount?: boolean;
  withClose?: boolean;
  disabled?: boolean;
  /** Let the label wrap onto multiple lines — drops `whitespace-nowrap`. */
  wrap?: boolean;
  /** Single-line truncation (needs a bounded width). Wins nothing over `wrap`. */
  truncate?: boolean;
}

/** Compose the root pill class. Slot pad-overrides are appended in UUI's exact
 *  order so tailwind-merge resolves left/right padding conflicts identically
 *  (checkbox `pl` wins over avatar/dot `pl`; count `pr` wins over close `pr`). */
export function tagRootClass(size: TagSize, flags: TagRootFlags): string {
  const s = TAG_SIZE[size];
  return cn(
    TAG_BASE,
    // nowrap unless wrapping; a bounded label (wrap OR truncate) needs `min-w-0`
    // so the root can shrink inside a `max-w-*` / constrained parent.
    !flags.wrap && "whitespace-nowrap",
    (flags.wrap || flags.truncate) && "min-w-0",
    s.root,
    flags.withAvatar && s.padAvatar,
    flags.withClose && s.padClose,
    flags.withDot && s.padDot,
    flags.withCount && s.padCount,
    flags.withCheckbox && s.padCheckbox,
    flags.disabled && "cursor-not-allowed"
  );
}

/** HOUSE FALLBACK (not UUI): selected-state tint for `TagGroup` `showCheck={false}`,
 *  keyed off the Toggle's `data-pressed` — soft brand surface + brand border + brand
 *  text (same roles as Badge `brand` subtle). With the checkbox hidden, this is the
 *  only remaining selection indicator. Never applied while the checkbox shows. */
export const TAG_SELECTED = "data-[pressed]:bg-bg-brand-soft data-[pressed]:text-fg-brand data-[pressed]:ring-border-brand";

/** Inner content wrapper (checkbox·leading·label·count) — the close button is a
 *  sibling OUTSIDE this wrapper (UUI structure). Pass `shrink` (wrap/truncate mode)
 *  so the wrapper can shrink below its content and let the label span truncate/wrap. */
export function tagContentClass(size: TagSize, shrink = false): string {
  return cn("flex items-center", shrink && "min-w-0", TAG_SIZE[size].content);
}

/** Label span used only in wrap/truncate mode — `min-w-0` so it can shrink; `wrap` adds
 *  `break-words` so a long unbreakable token (URL / id) still breaks instead of overflowing
 *  onto the count/close slots; `truncate` clamps it to one line with an ellipsis. In plain
 *  (nowrap) mode the label stays a bare child, so this adds no wrapper. */
export function tagLabelClass(wrap: boolean, truncate: boolean): string {
  return cn("min-w-0", wrap && "break-words", truncate && "truncate");
}

/* ── Presentational class builders ──────────────────────────────────────────── */

/** Persistent mini-checkbox box (UUI TagCheckbox): neutral `bg-primary ring-primary`
 *  box that fills `bg-brand-solid ring-brand-solid` when the parent Toggle is
 *  `data-pressed`. Disabled dims ONLY the checkbox (UUI keeps the pill full-color):
 *  opacity-50 + a `bg-tertiary` wash while unselected. */
export function tagCheckboxBoxClass(size: TagSize): string {
  return cn(
    "flex shrink-0 cursor-pointer appearance-none items-center justify-center rounded-xs bg-bg ring-1 ring-border-strong ring-inset",
    "transition duration-50 ease-linear",
    "group-data-[pressed]/tag:bg-bg-brand group-data-[pressed]/tag:ring-border-brand-solid",
    "group-data-[disabled]/tag:cursor-not-allowed group-data-[disabled]/tag:opacity-50",
    "group-data-[disabled]/tag:not-group-data-[pressed]/tag:bg-bg-muted",
    TAG_SIZE[size].checkboxBox
  );
}

/** Check glyph inside the mini checkbox — fades `opacity-0` → `opacity-100` on
 *  `data-pressed` (UUI `transition-inherit-all` on a white check). */
export function tagCheckboxGlyphClass(size: TagSize): string {
  return cn(
    "pointer-events-none absolute text-fg-on-brand opacity-0 transition duration-50 ease-linear",
    "group-data-[pressed]/tag:opacity-100",
    TAG_SIZE[size].checkIcon
  );
}

/** Count badge. */
export function tagCountClass(size: TagSize): string {
  return cn("inline-flex shrink-0 items-center justify-center rounded-[3px] bg-bg-muted text-center", TAG_SIZE[size].count);
}

/** Trailing close/remove button. Self-contained: styles its own `<svg>` child via
 *  a `[&_svg]:` selector so any consumer (the `Tag` close, Combobox's `ChipRemove`)
 *  gets the right icon size/stroke without threading a className through.
 *  Disabled = `cursor-not-allowed` only — UUI's TagCloseX keeps full color. */
export function tagCloseClass(size: TagSize): string {
  const s = TAG_SIZE[size];
  const iconSel = s.closeIcon
    .split(" ")
    .map((c) => `[&_svg]:${c}`)
    .join(" ");
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-fg-quaternary outline-none",
    "transition duration-100 ease-linear hover:bg-bg-subtle hover:text-fg-subtle",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "disabled:cursor-not-allowed",
    s.closeRoot,
    iconSel
  );
}

/** Leading avatar (fixed 16px, UUI's contrast hairline). */
export const TAG_AVATAR_BOX =
  "relative inline-flex size-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-muted " +
  "outline-[0.5px] -outline-offset-[0.5px] outline-black/16"; /* raw-ramp-ok: constant contrast cutout, not a ramp color */
