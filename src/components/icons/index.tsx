/* Shared inline-SVG glyphs used by more than one component. Internal (NOT re-exported
 * by the package barrel) — like avatar/shared.ts or the field scaffold. Each icon is a
 * bare 24×24 stroke glyph inheriting `currentColor`; callers control size via `className`
 * (on the <svg> or a wrapping slot) and, where a component intentionally uses a heavier
 * or lighter weight, via `strokeWidth`. Keeping ONE definition per glyph ends the
 * copy-paste drift (XIcon was defined 5×, ChevronDownIcon 4×, CheckIcon 3×).
 *
 * Genuinely-different variants stay local to their component (e.g. Tag's smaller X on a
 * 7→17 path) — this module is for the shared canonical glyphs, not a universal icon set. */

export interface IconProps {
  /** Sizing/color classes for the <svg> (e.g. `size-4 text-fg-quaternary`). */
  className?: string;
  /** Stroke weight. Default 2; components that need a heavier glyph pass their own. */
  strokeWidth?: number;
}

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
