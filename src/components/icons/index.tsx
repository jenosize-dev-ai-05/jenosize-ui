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
