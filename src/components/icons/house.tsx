/* TIER 1 — the house glyph set. Every fixed glyph the LIBRARY'S OWN CHROME draws lives here:
 * chevrons, checks, spinners, the password eye, the toast type marks. Internal (NOT re-exported by
 * the package barrel) — like avatar/shared.ts or the field scaffold.
 *
 * **This tier has ZERO dependencies, and that is the point.** The public catalogue
 * (`jenosizeui/icons`, Tier 2) re-exports `@untitledui/icons`, which is an OPTIONAL peer — so if
 * the chrome drew from it, a consumer who installed `jenosizeui` and nothing else would get a
 * `<Select>` with no chevron. Tier 1 is inline SVG for exactly that reason. The two tiers overlap
 * (both ship a `ChevronDownIcon`) and their geometry differs slightly; that is documented and
 * accepted, not a bug to fix. See `docs/icon-policy.md`.
 *
 * **One definition per glyph, no exceptions.** The old rule here was "shared glyphs live in this
 * module, single-consumer variants stay local" — and "single-consumer" is true right up until it
 * isn't. It let 15 glyphs re-accumulate across the component tree, including the 14×14 check
 * defined SIX times (Checkbox, Select, Combobox, DropdownMenu, Tree, Tag) and the indeterminate
 * dash twice. So the rule is now flat: a fixed glyph belongs here even with one consumer, and
 * `pnpm icons:check` fails a `<svg>` glyph component defined anywhere else under `src/components/`.
 *
 * Genuinely-different DRAWINGS get a distinct NAME here rather than a distinct location. The
 * `*Sm` suffix means a lighter, tighter cut of the same glyph meant for a small box — `CheckSmIcon`
 * is the marker inside a 14px checkbox, not `CheckIcon` scaled down.
 *
 * Not in this module: a shape that is not a glyph at all — Tooltip's arrow (a 100×100 wedge),
 * Indicator's scallop mark, Illustration's artwork. Those are component geometry, not icons.
 *
 * Most glyphs are a bare 24×24 stroke drawing inheriting `currentColor`; callers control size via
 * `className` and, where a component wants a heavier weight, via `strokeWidth`. Glyphs whose stroke
 * is baked into the path take `GlyphProps` (`className` only) instead — see `shared.ts`. */

import { cn } from "../../lib/cn";

import type { GlyphProps, IconProps } from "./shared";

const SVG = "0 0 24 24";

export function ChevronDownIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function CheckIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function XIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

/** A panel with its leading column split off — the canonical "toggle the sidebar"
 *  glyph. Deliberately static: it shows WHAT it controls, not which way it will move. */
export function PanelLeftIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
    </svg>
  );
}

export function PlusIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function ChevronLeftIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

/** First page — a chevron pair. Pairs with {@link ChevronsRightIcon}. */
export function ChevronsLeftIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m11 17-5-5 5-5M18 17l-5-5 5-5" />
    </svg>
  );
}

/** Last page — a chevron pair. Pairs with {@link ChevronsLeftIcon}. */
export function ChevronsRightIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m13 17 5-5-5-5M6 17l5-5-5-5" />
    </svg>
  );
}

/** The UNSORTED affordance on a sortable table header — an up/down chevron pair, always
 *  visible (not hover-revealed) so a sortable column is discoverable without a pointer.
 *  Once sorted it is replaced by {@link ArrowDownIcon}, rotated for ascending. */
export function ChevronsUpDownIcon({ className, strokeWidth = 3 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m7 15 5 5 5-5M7 9l5-5 5 5" />
    </svg>
  );
}

/** The SORTED affordance — descending as drawn, `rotate-180` for ascending, so one glyph
 *  animates between the two states instead of swapping. */
export function ArrowDownIcon({ className, strokeWidth = 3 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 5v14M19 12l-7 7-7-7" />
    </svg>
  );
}

export function DotsVerticalIcon({ className }: IconProps) {
  return (
    <svg viewBox={SVG} fill="currentColor" aria-hidden="true" className={className}>
      <circle cx="12" cy="5" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="12" cy="19" r="1.75" />
    </svg>
  );
}

/** A 2×3 dot grid — the drag grip. `fill`, like {@link DotsVerticalIcon}: dots have no stroke. */
export function DotsGridIcon({ className }: IconProps) {
  return (
    <svg viewBox={SVG} fill="currentColor" aria-hidden="true" className={className}>
      <circle cx="9" cy="5" r="1.5" />
      <circle cx="15" cy="5" r="1.5" />
      <circle cx="9" cy="12" r="1.5" />
      <circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="19" r="1.5" />
      <circle cx="15" cy="19" r="1.5" />
    </svg>
  );
}

export function SearchIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/** A framed grid split into columns — the "which columns are visible" trigger. */
export function ColumnsIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16M15 4v16" />
    </svg>
  );
}

export function AlertCircleIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16.25h.01" />
    </svg>
  );
}

/** The default glyph for an empty collection — a tray with its lip. */
export function InboxIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 13h4l2 3h6l2-3h4" />
      <path d="M5.5 5h13l2.5 8v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4L5.5 5Z" />
    </svg>
  );
}

/** The hamburger. `PanelLeftIcon` is the SidebarNavigation's collapse handle (it depicts a
 *  column); this one is the mobile disclosure a header hangs its nav sheet off. */
export function MenuIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

/** A month grid with a bound edge — the calendar affordance on a date field or a view switcher. */
export function CalendarIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M8 2v4M16 2v4" />
      <rect x="3" y="6" width="18" height="16" rx="2" />
      <path d="M3 11h18" />
    </svg>
  );
}

/** A clock face at 10:00 — the time half of a calendar's vocabulary (a slot, a duration, a now-line). */
export function ClockIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export function ChevronUpIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

export function MinusIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14" />
    </svg>
  );
}

export function ArrowRightIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

/** Untitled UI's `help-circle` — the label tooltip trigger on a Field frame. */
export function HelpCircleIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  );
}

/** A single diagonal — Breadcrumb's alternate divider. No `strokeLinejoin`: one segment has no join. */
export function SlashIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg viewBox={SVG} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M16.5 4.5 7.5 19.5" />
    </svg>
  );
}

/** The default Avatar fallback — a head and shoulders. Sized by its wrapper. */
export function UserIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

/* ------------------------------------------------------------------ the password eye pair */

/** Untitled UI's wide, flat `eye` (not the lucide silhouette). Pairs with {@link EyeOffIcon}. */
export function EyeIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M2.42 12.713c-.136-.215-.204-.323-.242-.49a1.2 1.2 0 0 1 0-.446c.038-.167.106-.275.242-.49C3.546 9.504 6.895 5 12 5s8.455 4.505 9.58 6.287c.137.216.205.323.243.49a1.2 1.2 0 0 1 0 .447c-.038.166-.106.274-.242.49C20.455 14.495 17.105 19 12 19s-8.455-4.505-9.58-6.287Z" />
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
    </svg>
  );
}

/** `eye-off` — the UUI cut with a rounded-corner slash. Pairs with {@link EyeIcon}. */
export function EyeOffIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M10.743 5.092C11.149 5.032 11.569 5 12 5c5.105 0 8.455 4.505 9.58 6.287.137.216.205.323.243.49a1.2 1.2 0 0 1 0 .447c-.038.166-.107.275-.244.492-.3.474-.757 1.14-1.363 1.864M6.724 6.715c-2.162 1.467-3.63 3.504-4.303 4.57-.137.217-.205.325-.243.491a1.2 1.2 0 0 0 0 .447c.038.166.106.274.243.49C3.546 14.495 6.895 19 12 19c2.059 0 3.832-.732 5.289-1.723M3 3l18 18M9.879 9.879A3 3 0 0 0 12 15c.828 0 1.578-.336 2.121-.879" />
    </svg>
  );
}

/* ------------------------------------------------------- the day/night pair (ThemeToggle) */

export function SunIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export function MoonIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  );
}

/* ------------------------------------------------------------- the toast type marks (24×24) */

/** A notification with no verdict attached — the `neutral` toast. */
export function BellIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M10.268 21a2 2 0 0 0 3.464 0" />
      <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
    </svg>
  );
}

/** An `i` in a ring. Distinct from {@link AlertCircleIcon}, whose mark is a `!`. */
export function InfoCircleIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

export function CheckCircleIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function AlertTriangleIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

export function XCircleIcon({ className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  );
}

/* ------------------------------------------- the small-box cuts: stroke baked into the path */

/** The check INSIDE a 14px marker box (Checkbox, Select/Combobox/DropdownMenu rows, Tree, Tag).
 *  Its own 14 grid, not {@link CheckIcon} scaled down — this one geometry was copy-pasted into
 *  SIX components before it landed here. */
export function CheckSmIcon({ className }: GlyphProps) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M11.6666 3.5 5.24992 9.91667 2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The indeterminate dash, on the same 14 grid as {@link CheckSmIcon}. */
export function DashSmIcon({ className }: GlyphProps) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M2.91675 7H11.0834" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** UUI's `XClose` — a 10/24 span, deliberately lighter than {@link XIcon} (12/24). Every removable
 *  pill draws THIS one: `Tag`'s close and Combobox's chip remove. Stroke width comes from the
 *  host's `[&_svg]` class, so it is not set here. */
export function XSmIcon({ className }: GlyphProps) {
  return (
    <svg viewBox={SVG} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M17 7 7 17M7 7l10 10" />
    </svg>
  );
}

/** A heavy centred check — the `verified` seal's glyph, white on the scalloped info fill. */
export function CheckBoldIcon({ className }: GlyphProps) {
  return (
    <svg
      viewBox={SVG}
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/** A fine-stroke alert ring on a 20 grid — the form-level root error, where the 24-grid
 *  {@link AlertCircleIcon} at stroke 2 reads too heavy beside 14px body text. */
export function AlertCircleSmIcon({ className }: GlyphProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 6.5v4M10 13.5h.008" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Untitled UI's foundations Dot at `sm`: a constant 8×8 with a 2.5r circle (a 5px visual dot),
 *  the SAME at every host size. Filled, so there is no stroke axis. */
export function DotIcon({ className }: GlyphProps) {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <circle cx="4" cy="4" r="2.5" fill="currentColor" stroke="currentColor" />
    </svg>
  );
}

/* ------------------------------------------------------------------------------ the spinners */

/** Untitled UI's spinner: a full track circle at opacity-30 plus a spinning arc (dasharray
 *  12.5/50, round caps) on a 20 grid. `animate-spin` rides the ARC, not the `<svg>`, so the track
 *  stays still. This is Button's in-flight glyph. */
export function SpinnerIcon({ className }: GlyphProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle className="stroke-current opacity-30" cx="10" cy="10" r="8" fill="none" strokeWidth="2" />
      <circle
        className="origin-center animate-spin stroke-current"
        cx="10"
        cy="10"
        r="8"
        fill="none"
        strokeWidth="2"
        strokeDasharray="12.5 50"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The 24-grid ring spinner — a faint full track plus a quarter arc, with `animate-spin` on the
 *  whole `<svg>`. Used where the glyph REPLACES a chevron in a control (Combobox's async search,
 *  Tree's lazy-children fetch) and so has to read at the chevron's own weight. */
export function SpinnerRingIcon({ className }: GlyphProps) {
  return (
    <svg viewBox={SVG} fill="none" aria-hidden="true" className={cn("animate-spin", className)}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-90" />
    </svg>
  );
}
