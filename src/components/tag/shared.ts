/* Shared Tag geometry, tokens, and presentational pieces used by `Tag` (the
 * removable/display pill, a <span>) and by `TagGroup`'s internal selectable pill (a
 * Base UI Toggle <button>). Intentionally NOT re-exported by the package barrel —
 * the style maps stay internal; only the public `TagSize` type is re-exported (from
 * Tag.tsx). Every value is a 1:1 map of Untitled UI's Tag onto
 * our semantic @theme roles (see docs/components/tag.md "Tokens used"):
 *   bg-primary→bg-primary · text-secondary→fg-secondary · ring-primary→border-strong
 *   fg-quaternary→fg-quaternary · fg-quaternary_hover→fg-subtle
 *   bg-primary_hover→bg-subtle · bg-tertiary→bg-muted
 *   checkbox selected: bg-brand-solid→bg-brand-solid · ring-brand-solid→border-brand-solid
 *   rounded-md(6px)→rounded-sm · checkbox rounded(4px)→rounded-xs · close/count rounded-[3px]
 */

import { cn } from "../../lib/cn";
import { overflowClasses, type OverflowMode } from "../../lib/overflow";

export type TagSize = "sm" | "md" | "lg";

// UUI root: flex items-center gap-0.75 rounded-md bg-primary text-secondary ring-1 ring-primary ring-inset.
// The pill stays NEUTRAL at every state (no hover, no selected tint) — selection is
// conveyed by the persistent mini checkbox (`tagCheckboxBoxClass`). `group/tag` lets
// the checkbox react to the Toggle's `data-pressed` / `data-disabled`.
// `whitespace-nowrap` is NOT here — it comes from the `overflow` table
// (`src/lib/overflow.ts`) via `tagRootClass`, since a wrapping pill drops it.
export const TAG_BASE =
  "group/tag inline-flex items-center gap-0.75 rounded-sm bg-primary text-secondary " +
  "ring-1 ring-inset ring-primary font-sans font-medium select-none " +
  "transition duration-50 ease-linear";

interface TagSizeStyle {
  /** Root base padding + text (before per-slot pad overrides). */
  root: string;
  padCheckbox: string;
  /** Leading-slot left pad — one value for any leading node (an 8px `<Indicator size="sm"/>`
   *  dot, a 16px `<Avatar size="xxs"/>`, an icon). A compromise between UUI's old per-kind
   *  pads (the 8px dot wants a touch more pad than the 16px avatar); the generic node-slot
   *  can't know the kind, so it splits the ~2px difference. */
  padLeading: string;
  padTrailing: string;
  padClose: string;
  /** Gap inside the content wrapper (checkbox·leading·label·trailing). */
  content: string;
  /** Count-badge padding + text (the recipe a hosted `<Badge>` in `trailing` adopts). */
  /** Mini-checkbox box (persistent in selectable mode). */
  checkboxBox: string;
  /** Check glyph inside the mini checkbox. */
  checkIcon: string;
  /** Leading/trailing slot cap for a **bare `<svg>`** the caller drops in, as a literal
   *  `[&>svg]:` class. DIRECT-child on purpose: a composed node (`<Avatar>`, `<Indicator>`,
   *  `<Badge>`) owns its own size and contains svgs of its own (Avatar's fallback glyph!),
   *  which a descendant rule would wrongly resize. Same literal-string rule as
   *  {@link TagSizeStyle.closeIcon}. */
  slotIcon: string;
  /** Close button padding. */
  closeRoot: string;
  /** Close-button icon size + stroke, written as **literal `[&_svg]:` classes**. They must stay
   *  spelled out here: Tailwind scans source TEXT, so a variant composed at runtime
   *  (`` `[&_svg]:${size}` ``) generates NO css — `sm`'s glyph silently rendered at 0px until
   *  another file happened to contain the same literal. Never rebuild these programmatically. */
  closeIcon: string;
}

export const TAG_SIZE: Record<TagSize, TagSizeStyle> = {
  sm: {
    root: "px-2 py-0.75 text-xs",
    padCheckbox: "pl-1.25",
    padLeading: "pl-1.25",
    padTrailing: "pr-1",
    padClose: "pr-1",
    content: "gap-1",
    checkboxBox: "size-3.5",
    checkIcon: "size-2.5",
    slotIcon: "[&>svg]:size-3",
    closeRoot: "p-0.5",
    closeIcon: "[&_svg]:size-2.5 [&_svg]:stroke-[3.6px]",
  },
  md: {
    root: "px-2.25 py-0.5 text-sm",
    padCheckbox: "pl-1",
    padLeading: "pl-1.5",
    padTrailing: "pr-0.75",
    padClose: "pr-1",
    content: "gap-1.25",
    checkboxBox: "size-4",
    checkIcon: "size-3",
    slotIcon: "[&>svg]:size-3.5",
    closeRoot: "p-0.5",
    closeIcon: "[&_svg]:size-3 [&_svg]:stroke-[2.86px]",
  },
  lg: {
    root: "px-2.5 py-1 text-sm",
    padCheckbox: "pl-1.25",
    padLeading: "pl-2",
    padTrailing: "pr-1",
    padClose: "pr-1",
    content: "gap-1.5",
    checkboxBox: "size-4.5",
    checkIcon: "size-3.5",
    slotIcon: "[&>svg]:size-4",
    closeRoot: "p-0.75",
    closeIcon: "[&_svg]:size-3.5 [&_svg]:stroke-3",
  },
};

export interface TagRootFlags {
  withCheckbox?: boolean;
  /** Any leading node (`<Indicator size="sm"/>` dot / `<Avatar size="xxs"/>` / icon) — tightens the left pad. */
  withLeading?: boolean;
  /** Any trailing node (a count `<Badge>`, glyph) — tightens the right pad. */
  withTrailing?: boolean;
  withClose?: boolean;
  disabled?: boolean;
  /** How the label behaves when it exceeds the pill — drives `whitespace-nowrap` + `min-w-0`. @default "visible" */
  overflow?: OverflowMode;
}

/** Compose the root pill class. Slot pad-overrides are appended in UUI's exact
 *  order so tailwind-merge resolves left/right padding conflicts identically
 *  (checkbox `pl` wins over the leading pad; the trailing pad wins over close `pr`). */
export function tagRootClass(size: TagSize, flags: TagRootFlags): string {
  const s = TAG_SIZE[size];
  return cn(
    TAG_BASE,
    // nowrap + the `min-w-0` that lets the pill shrink inside a `max-w-*` / constrained
    // parent both come from the ONE overflow table.
    overflowClasses(flags.overflow ?? "visible").root,
    s.root,
    flags.withLeading && s.padLeading,
    flags.withClose && s.padClose,
    flags.withTrailing && s.padTrailing,
    flags.withCheckbox && s.padCheckbox,
    flags.disabled && "cursor-not-allowed"
  );
}

/** HOUSE FALLBACK (not UUI): selected-state tint for `TagGroup` `showCheck={false}`,
 *  keyed off the Toggle's `data-pressed` — soft brand surface + brand border + brand
 *  text (same roles as Badge `brand` subtle). With the checkbox hidden, this is the
 *  only remaining selection indicator. Never applied while the checkbox shows. */
export const TAG_SELECTED = "data-[pressed]:bg-brand-primary data-[pressed]:text-brand-secondary data-[pressed]:ring-brand";

/** Inner content wrapper (checkbox·leading·label·count) — the close button is a
 *  sibling OUTSIDE this wrapper (UUI structure). Pass `shrink` (any bounded `overflow` mode)
 *  so the wrapper can shrink below its content and let the label span truncate/wrap. */
export function tagContentClass(size: TagSize, shrink = false): string {
  return cn("flex items-center", shrink && "min-w-0", TAG_SIZE[size].content);
}

/** Leading/trailing slot wrapper. Places the caller's node (`shrink-0`, centered) and caps a
 *  BARE `<svg>` at the tag's own icon step, so `leading={<Palette />}` (lucide defaults to 24px)
 *  can't inflate a 24px pill to 28px. A composed node still owns its size — the cap is
 *  direct-child only, so `<Avatar size="xxs">` / `<Indicator>` / `<Badge>` and the svgs INSIDE
 *  them are untouched. Used by `Tag`, `TagGroup`'s pill, and Combobox's chip alike. */
export function tagSlotClass(size: TagSize): string {
  return cn("inline-flex shrink-0 items-center", TAG_SIZE[size].slotIcon);
}

/** Label span used only in a BOUNDED mode (`wrap` / `truncate`) — see `src/lib/overflow.ts` for
 *  the table. In `visible` mode the label stays a bare child, so this adds no wrapper. */
export function tagLabelClass(overflow: OverflowMode): string {
  return overflowClasses(overflow).label;
}

/* ── Presentational class builders ──────────────────────────────────────────── */

/** Persistent mini-checkbox box (UUI TagCheckbox): neutral `bg-primary ring-primary`
 *  box that fills `bg-brand-solid ring-brand-solid` when the parent Toggle is
 *  `data-pressed`. Disabled dims ONLY the checkbox (UUI keeps the pill full-color):
 *  opacity-50 + a `bg-tertiary` wash while unselected. */
export function tagCheckboxBoxClass(size: TagSize): string {
  return cn(
    "flex shrink-0 cursor-pointer appearance-none items-center justify-center rounded-xs bg-primary ring-1 ring-primary ring-inset",
    "transition duration-50 ease-linear",
    "group-data-[pressed]/tag:bg-brand-solid group-data-[pressed]/tag:ring-brand-solid",
    "group-data-[disabled]/tag:cursor-not-allowed group-data-[disabled]/tag:opacity-50",
    "group-data-[disabled]/tag:not-group-data-[pressed]/tag:bg-tertiary",
    TAG_SIZE[size].checkboxBox
  );
}

/** Check glyph inside the mini checkbox — fades `opacity-0` → `opacity-100` on
 *  `data-pressed` (UUI `transition-inherit-all` on a white check). */
export function tagCheckboxGlyphClass(size: TagSize): string {
  return cn(
    "pointer-events-none absolute text-fg-white opacity-0 transition duration-50 ease-linear",
    "group-data-[pressed]/tag:opacity-100",
    TAG_SIZE[size].checkIcon
  );
}

/** Trailing close/remove button. Self-contained: styles its own `<svg>` child via
 *  a `[&_svg]:` selector so any consumer (the `Tag` close, Combobox's `ChipRemove`)
 *  gets the right icon size/stroke without threading a className through.
 *  Disabled = `cursor-not-allowed` only — UUI's TagCloseX keeps full color. */
export function tagCloseClass(size: TagSize): string {
  const s = TAG_SIZE[size];
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-fg-quaternary outline-none",
    "transition duration-100 ease-linear hover:bg-secondary hover:text-quaternary",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
    "disabled:cursor-not-allowed",
    s.closeRoot,
    s.closeIcon
  );
}
