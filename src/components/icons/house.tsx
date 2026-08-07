/* TIER 1 — the glyph set the LIBRARY'S OWN CHROME draws: chevrons, checks, spinners, the password
 * eye, the toast type marks. Internal (NOT re-exported by the package barrel).
 *
 * **Almost all of it is now a typed re-export of `lucide-react`.** Tier 1 used to be 43 inline-SVG
 * drawings, and that existed for one reason: the public catalogue re-exported `@untitledui/icons`,
 * an OPTIONAL peer, so a consumer who installed nothing else would have got a chevron-less
 * `<Select>`. `lucide-react` is ISC and a plain `dependency`, so that constraint is gone and the
 * duplication with it — `SunIcon`, `CheckIcon` and ~12 others used to exist TWICE in this repo with
 * different geometry, one copy here and one in `icons/core`. Now there is one source.
 *
 * The narrowing is what this module still buys. Lucide's components take `size`, `color` and the
 * whole SVG spread; `IconComponent` takes `className` + `strokeWidth` and nothing else (AGENTS §4 /
 * §7). Assigning theirs to ours needs no cast: by prop contravariance a component accepting MORE
 * props is assignable where one accepting FEWER is expected.
 *
 * **The export NAMES are unchanged on purpose.** 34 component files import from `../icons`; keeping
 * `ChevronDownIcon`, `EyeIcon`, `AlertTriangleIcon` … meant the migration touched no call site.
 * Where our name and Lucide's differ (`EllipsisVerticalIcon` → `EllipsisVertical`, `HelpCircleIcon` →
 * `CircleHelp`) the alias is the whole point — do not rename these to match upstream.
 *
 * What is still DRAWN here, and why each earns it — the test is "Lucide has no equivalent", not
 * "ours looks different":
 *   - the two spinners: animation structure (a static track + an `animate-spin` arc), not a glyph
 *   - the `*Sm` cuts: a 14/20 grid with a lighter stroke, because Lucide's 24-grid stroke-2 reads
 *     too heavy inside a 14px checkbox — scaling down is not the same drawing
 *   - `XSmIcon`: a 10/24 span against Lucide's 12/24, the lighter ✕ every removable pill draws
 *   - `DotIcon`: a constant 8×8 fill that does NOT scale with its host
 *
 * Licence: Lucide is ISC (＋ Feather MIT for the icons Lucide derives from it) — both notices are in
 * THIRD-PARTY-NOTICES.md. The geometry below is ours. See `docs/icon-policy.md`. */

import {
  ArrowDown,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CircleX,
  Clock,
  Columns3,
  EllipsisVertical,
  Eye,
  EyeOff,
  GripVertical,
  Inbox,
  Info,
  Menu,
  Minus,
  Moon,
  PanelLeft,
  Plus,
  Search,
  Slash,
  Sun,
  TriangleAlert,
  User,
  X,
} from "lucide-react";

import { cn } from "../../lib/cn";

import type { GlyphProps, IconComponent } from "./shared";

/* Re-exported for the components that annotate a local glyph variable with it. */
export type { IconProps } from "./shared";

const SVG = "0 0 24 24";

/* ------------------------------------------------------------------ chevrons and directions */

export const ChevronDownIcon: IconComponent = ChevronDown;
export const ChevronUpIcon: IconComponent = ChevronUp;
export const ChevronLeftIcon: IconComponent = ChevronLeft;
export const ChevronRightIcon: IconComponent = ChevronRight;
/** The double-chevron pair a collapsible panel toggles with. */
export const ChevronsLeftIcon: IconComponent = ChevronsLeft;
export const ChevronsRightIcon: IconComponent = ChevronsRight;
/** A `<Select>` trigger's up/down pair — NOT a plain chevron. */
export const ChevronsUpDownIcon: IconComponent = ChevronsUpDown;
export const ArrowDownIcon: IconComponent = ArrowDown;
export const ArrowRightIcon: IconComponent = ArrowRight;

/* ------------------------------------------------------------------------- marks and states */

export const CheckIcon: IconComponent = Check;
export const XIcon: IconComponent = X;
export const PlusIcon: IconComponent = Plus;
export const MinusIcon: IconComponent = Minus;
export const SlashIcon: IconComponent = Slash;

/** A heavy centred check — the `verified` seal's glyph, white on the scalloped info fill. The
 *  weight is the whole point, so it is baked in rather than left to the caller. */
export function CheckBoldIcon({ className }: GlyphProps) {
  return <Check className={className} strokeWidth={3.5} aria-hidden="true" />;
}

/* ------------------------------------------------------------------------ feedback and info */

export const AlertTriangleIcon: IconComponent = TriangleAlert;
export const AlertCircleIcon: IconComponent = CircleAlert;
export const CheckCircleIcon: IconComponent = CircleCheck;
export const XCircleIcon: IconComponent = CircleX;
export const InfoIcon: IconComponent = Info;
/** The label tooltip trigger on a Field frame. */
export const HelpCircleIcon: IconComponent = CircleHelp;

/* -------------------------------------------------------------------------- chrome and menus */

export const MenuIcon: IconComponent = Menu;
export const SearchIcon: IconComponent = Search;
export const InboxIcon: IconComponent = Inbox;
export const CalendarIcon: IconComponent = Calendar;
export const ClockIcon: IconComponent = Clock;
export const BellIcon: IconComponent = Bell;
export const UserIcon: IconComponent = User;
/** Sidebar collapse — a panel with its leading column split off. */
export const PanelLeftIcon: IconComponent = PanelLeft;
/** A Table's column-visibility control. */
export const ColumnsIcon: IconComponent = Columns3;
/** An overflow / "more actions" trigger. */
export const EllipsisVerticalIcon: IconComponent = EllipsisVertical;
/** A drag grip — six dots in two columns. */
export const DotsGridIcon: IconComponent = GripVertical;

/* ------------------------------------------------------------------ the password eye pair */

export const EyeIcon: IconComponent = Eye;
export const EyeOffIcon: IconComponent = EyeOff;

/* ------------------------------------------------------------- the day/night pair (ThemeToggle) */

export const SunIcon: IconComponent = Sun;
export const MoonIcon: IconComponent = Moon;

/* ══════════════════════════════════════════════════════ genuinely house-drawn, from here down ══ */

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

/** A 10/24 span, deliberately lighter than {@link XIcon} (12/24). Every removable pill draws THIS
 *  one: `Tag`'s close and Combobox's chip remove. Stroke width comes from the host's `[&_svg]`
 *  class, so it is not set here. */
export function XSmIcon({ className }: GlyphProps) {
  return (
    <svg viewBox={SVG} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M17 7 7 17M7 7l10 10" />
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

/** A constant 8×8 with a 2.5r circle (a 5px visual dot), the SAME at every host size. Filled, so
 *  there is no stroke axis. */
export function DotIcon({ className }: GlyphProps) {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <circle cx="4" cy="4" r="2.5" fill="currentColor" stroke="currentColor" />
    </svg>
  );
}

/* ------------------------------------------------------------------------------ the spinners */

/** A full track circle at opacity-30 plus a spinning arc (dasharray 12.5/50, round caps) on a 20
 *  grid. `animate-spin` rides the ARC, not the `<svg>`, so the track stays still. This is Button's
 *  in-flight glyph. */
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
