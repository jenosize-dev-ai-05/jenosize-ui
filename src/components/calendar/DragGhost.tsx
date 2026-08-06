import { cn } from "../../lib/cn";
import { dayKey, formatIn } from "../../lib/date";

import { instantToWindowMinutes } from "./geometry";
import { BAR_PX, GHOST, GHOST_INVALID, chipTone } from "./shared";

import type { CalendarConfig, CalendarDay, CalendarDraft, CalendarEvent, CalendarSize } from "./types";

/**
 * The snapped preview of a gesture in progress.
 *
 * **Not a portal.** It is an absolutely-positioned element inside the view's own scrollport, because it
 * must scroll with the grid — a viewport-positioned overlay would need continuous viewport↔grid
 * coordinate conversion, which is one of the reasons `<DragOverlay>`-style libraries were rejected in
 * planning (see `src/lib/drag.ts`).
 *
 * Its position is a **derived** value of the snapped minutes (`instantToWindowMinutes` → a pixel
 * offset), so there is exactly one source of truth for where the event will land. `transition-none`
 * comes from `GHOST`: a transition on a snapping element reads as lag.
 *
 * `aria-hidden` throughout — it is a preview, not content. The announcement comes from the live region.
 */

interface TimeGhostProps<E extends CalendarEvent> {
  draft: CalendarDraft<E>;
  config: CalendarConfig;
  days: readonly CalendarDay[];
  size: CalendarSize;
  /** Height of one `slotDuration` row, in px — what converts minutes to pixels. */
  slotHeight: number;
}

/** The week/day ghost: a block in the timed grid, in the target day's column. */
export function TimeGhost<E extends CalendarEvent>({ draft, config, days, slotHeight }: TimeGhostProps<E>) {
  // An all-day draft belongs to the all-day row, which has its own ghost; drawing it here as well
  // would put two previews on screen for one gesture.
  if (draft.allDay) return null;

  const columnIndex = days.findIndex((d) => d.key === dayKey(draft.start, config.timeZone));
  if (columnIndex === -1) return null;

  const startMinutes = instantToWindowMinutes(draft.start, config);
  const endMinutes = instantToWindowMinutes(draft.end, config);
  const top = (startMinutes / config.slotDuration) * slotHeight;
  const height = Math.max(slotHeight / 2, ((endMinutes - startMinutes) / config.slotDuration) * slotHeight);

  return (
    <div
      aria-hidden="true"
      data-invalid={draft.valid ? undefined : "true"}
      // Tone FIRST, then GHOST: `cn()` is tailwind-merge, so the LAST ring class wins — with GHOST
      // first, `chipTone`'s own `ring-1 ring-inset ring-utility-*-border` erased the brand ring
      // point 3 of the spec asks for, and the ghost was indistinguishable from a resting chip.
      className={cn(chipTone(draft.event?.color), GHOST, !draft.valid && GHOST_INVALID)}
      style={{
        top,
        height,
        left: `${(columnIndex / days.length) * 100}%`,
        width: `${(1 / days.length) * 100}%`,
      }}
    >
      <span className="flex h-full items-center gap-1 px-2 text-xs font-medium">
        {/* The ghost prints the time it will LAND on, which is the whole question a reader is asking
            mid-drag. `tabular-nums` so the digits do not jitter as it snaps. */}
        <span className="tabular-nums">{formatIn(draft.start, config.timeZone, "HH:mm", config.locale)}</span>
        {draft.event ? <span className="truncate">{draft.event.title}</span> : null}
      </span>
    </div>
  );
}

interface LaneGhostProps<E extends CalendarEvent> {
  draft: CalendarDraft<E>;
  config: CalendarConfig;
  /** The row this ghost may draw in. */
  row: readonly CalendarDay[];
  size: CalendarSize;
}

/**
 * The all-day / month-row ghost: a bar placed with `grid-column`, the same mechanism the real bars use.
 *
 * Reusing `grid-column` rather than a percentage width is what makes it span day boundaries exactly —
 * see the note in `MonthView`.
 */
export function LaneGhost<E extends CalendarEvent>({ draft, config, row, size }: LaneGhostProps<E>) {
  if (!draft.allDay) return null;

  const startKey = dayKey(draft.start, config.timeZone);
  // `end` is exclusive, so the last covered day is the one before it.
  const lastKey = dayKey(new Date(draft.end.getTime() - 1), config.timeZone);
  const from = row.findIndex((d) => d.key === startKey);
  const to = row.findIndex((d) => d.key === lastKey);
  // Neither end in this row → the ghost belongs to another row (or is off-grid entirely).
  if (from === -1 && to === -1) return null;

  // A range that starts before this row or ends after it is clipped to the row's own edges.
  const first = from === -1 ? 0 : from;
  const last = to === -1 ? row.length - 1 : to;
  if (last < first) return null;

  return (
    <div
      aria-hidden="true"
      data-invalid={draft.valid ? undefined : "true"}
      // Tone first, then GHOST — see the note on `TimeGhost`.
      className={cn(chipTone(draft.event?.color), GHOST, "px-px", !draft.valid && GHOST_INVALID)}
      style={{ gridColumn: `${first + 1} / span ${last - first + 1}`, gridRow: 1, position: "relative", height: BAR_PX[size] }}
    >
      <span className="flex h-full items-center px-2 text-xs font-medium">
        <span className="truncate">{draft.event?.title ?? formatIn(draft.start, config.timeZone, "d MMM", config.locale)}</span>
      </span>
    </div>
  );
}

TimeGhost.displayName = "TimeGhost";
LaneGhost.displayName = "LaneGhost";
