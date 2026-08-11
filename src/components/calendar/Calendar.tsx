import * as React from "react";

import { cn } from "../../lib/cn";
import { LabelsContext, useLabels, usePublishedLabels } from "../../lib/labels";

import { CALENDAR_LABELS, type CalendarLabels } from "./labels";
import { CONTAINER, ROOT } from "./shared";
import { AgendaView } from "./views/AgendaView";
import { MonthView } from "./views/MonthView";
import { TimeGridView } from "./views/TimeGridView";

import type { CalendarEvent, CalendarSize } from "./types";
import type { UseCalendarResult } from "./use-calendar";

export type { CalendarEvent, CalendarSize, CalendarView, CalendarConfig, CalendarDay, SlotDuration, Era, WeekStart } from "./types";
export type { UseCalendarOptions, UseCalendarResult, CalendarLayout } from "./use-calendar";
export { useCalendar } from "./use-calendar";
export { serializeEvent, parseEvent, isWireDate, type WireDates } from "./serialize";

/* -------------------------------------------------------------------------- */
/*  Calendar — the VIEW. Flat, no compound parts, one required instance.      */
/* -------------------------------------------------------------------------- */

export interface CalendarProps<E extends CalendarEvent> {
  /**
   * The `useCalendar()` instance — **required and exclusive.**
   *
   * There is no `events` / `view` / `focusedDate` / `timeZone` prop beside it, and that is the point:
   * a second channel means props that are silently dead (whichever half is not driving reads them and
   * nothing happens) and duplicates that can disagree. The instance echoes back everything a view
   * needs, so there is nothing to reconcile. Same posture `<Table>` holds with `useTable()`; see
   * `docs/api-policy.md` § one state owner, enforced by `pnpm state:check`.
   */
  instance: UseCalendarResult<E>;
  /** The house size ladder — slot height, cell height, chip type scale. @default "md" */
  size?: CalendarSize;
  /** Draw the current-time rule in week and day view. @default true */
  showNowLine?: boolean;
  /** Override the component's own copy — the landmark name, the agenda empty line, the
   *  "(unavailable)" suffix, the week readout and every sentence the keyboard grab announces.
   *  Merges under `<JenosizeUIProvider labels={{ calendar }}>`; see `docs/i18n-policy.md`. */
  labels?: CalendarLabels;
  /** Layout/spacing only, merged via `cn()`. Cannot restyle a chip or a grid line. */
  className?: string;
  /** Accessible name for the grid. */
  "aria-label"?: string;
}

/**
 * An event calendar: **month · week · day · agenda**, on a `useCalendar()` instance.
 *
 * ```tsx
 * const cal = useCalendar({ events });
 * <Calendar instance={cal} />
 * ```
 *
 * ## The caller owns the toolbar
 *
 * There is no built-in header. The instance echoes `periodLabel` / `prev()` / `next()` / `today()` /
 * `view` / `setView`, so a caller composes the toolbar out of the library's own `Button`, `Tabs` and
 * `ButtonUtility` and needs no date-fns of its own. That is what earns the hook its keep.
 *
 * ## No box of its own
 *
 * The root carries type and layout only. The surface is the caller's — usually a `<Card>` — because a
 * calendar is dropped into a page shell whose edge and elevation are already decided. Note that in
 * week/day view the SCROLLER is a child of this root, never the Card: a full-bleed Card that is
 * itself the scroller slides its `::after` hairline across the content.
 *
 * ## Responsive is pure CSS, and `cal.view` is never mutated
 *
 * The `@container` query lives on a wrapper `<div>` — an element can never match a container query
 * against its own container, which is the bug that left `Pagination`'s `density` dead at the desktop
 * tier for a week with every gate passing. Because it is CSS-only there is no `ResizeObserver`, no
 * first-paint flash, no hydration mismatch, no `effectiveView`, and a caller's view switcher never
 * visibly jumps to "Day".
 */
export function Calendar<E extends CalendarEvent>(props: CalendarProps<E>) {
  const { instance, size = "md", showNowLine = true, labels, className } = props;
  const t = useLabels("calendar", CALENDAR_LABELS, labels);
  // The three views and `useGrabMode` all read this table from several levels down, so the instance
  // override is republished rather than threaded through every view prop list.
  const publishedLabels = usePublishedLabels("calendar", labels);
  const ariaLabel = props["aria-label"];

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const view = instance.view;

  const body =
    view === "month" ? (
      <MonthView instance={instance} size={size} showNowLine={showNowLine} focusRef={rootRef} />
    ) : view === "agenda" ? (
      <AgendaView instance={instance} size={size} showNowLine={showNowLine} focusRef={rootRef} />
    ) : (
      // Week and day are ONE implementation — day is a `dayCount` of 1, not a second grid.
      <TimeGridView instance={instance} size={size} showNowLine={showNowLine} focusRef={rootRef} />
    );

  return (
    <LabelsContext.Provider value={publishedLabels}>
      <div className={cn(CONTAINER, className)}>
        <section
          // A landmark with the period in its name, so a screen-reader user can find the grid and knows
          // which period it is showing without walking into it.
          aria-label={ariaLabel ?? t.nav({ period: instance.periodLabel })}
          className={cn(ROOT, "h-full")}
        >
          {body}
        </section>
      </div>
    </LabelsContext.Provider>
  );
}

Calendar.displayName = "Calendar";
