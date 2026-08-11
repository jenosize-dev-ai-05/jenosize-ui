import * as React from "react";

import { cn } from "../../../lib/cn";
import { dayKey, formatIn } from "../../../lib/date";
import { useLabels } from "../../../lib/labels";
import { Popover } from "../../popover/Popover";
import { DAY_ATTR, useCalendarDrag } from "../drag";
import { LaneGhost } from "../DragGhost";
import { EventChip } from "../EventChip";
import { useGrabMode } from "../grab";
import { CALENDAR_LABELS } from "../labels";
import {
  BAR_GAP_PX,
  BAR_PX,
  DAY_NUMBER,
  DAY_NUMBER_DISC,
  DAY_NUMBER_OUTSIDE,
  FOCUS_RING,
  GRID_LINE,
  MONTH_CHIP_NARROW,
  MONTH_DOT_NARROW,
  MORE_TRIGGER,
  OUTSIDE_CELL,
  SLOT_HOVER,
  SLOT_UNAVAILABLE,
  WEEKDAY_HEADER,
  chipAccent,
  monthRowTemplate,
} from "../shared";
import { endOfDayExclusive } from "../use-calendar";

import type { CalendarEvent } from "../types";
import type { ViewProps } from "./shared";

/**
 * How many rows of content one month cell shows before the rest become "+N more".
 *
 * Counts BARS AND CHIPS together — see the note beside `chipBudget`.
 */
const MONTH_CELL_BUDGET = 4;

/**
 * Month view — a 7-column × **6-row** grid.
 *
 * Always 6 rows (`monthGrid` guarantees it), so navigating from a 5-row month to a 6-row one never
 * jumps the grid's height and the cells do not move under a mid-click pointer.
 *
 * ## The six rows are EQUAL, and that is a grid template
 *
 * `grid-template-rows: repeat(6, minmax(<floor>, 1fr))` on the container, not a `min-h-*` on each
 * cell. The `min-h` form only ever set a floor, so a week holding four chips measured 169px against
 * 104px for the empty weeks beside it — six rows of three different heights, which reads as ragged
 * rather than as a month. In an auto-height grid every `1fr` track resolves to the tallest track's
 * content, so one busy week now sets the height for all six and the floor still catches an empty
 * month. See `MONTH_CELL_MIN_PX`.
 *
 * ## How a spanning bar is placed
 *
 * Each week is its own `grid grid-cols-7`, with an **absolutely positioned overlay grid** on top of
 * it. A bar takes `grid-column: dayIndex+1 / span N`, which is what makes it cross day boundaries
 * exactly — the alternative (a percentage width inside the first cell) has to hand-add the grid
 * lines and the cell padding it crosses, and lands a pixel or two out at every span.
 *
 * The overlay is `pointer-events-none` and each bar re-enables its own, so the empty grid underneath
 * still receives the create click.
 *
 * ## "+N more" is a `Popover`
 *
 * Chosen over the two alternatives, both rejected in planning: a `Dialog` is the wrong weight (it
 * traps focus and blanks the page to show three rows), and having no overflow surface at all would
 * mean the month view silently hides events. The popover is non-modal, so every row in it is
 * Tab-reachable without a focus trap.
 */
export function MonthView<E extends CalendarEvent>({ instance, size, focusRef }: ViewProps<E>) {
  const t = useLabels("calendar", CALENDAR_LABELS, undefined);
  const { config, layout, visibleEvents, onEventClick, onSlotClick, canPlace, draft } = instance;
  const { monthRows, lanes } = layout;

  /* Month has no minute axis, so `axis: "day"` — a move steps by whole days and `resizeHandlers`
   * returns no-ops. `gridRef` is unused on this axis (the day comes from `data-cal-day`), but the
   * hook takes it either way. */
  const gridRef = React.useRef<HTMLDivElement | null>(null);
  const drag = useCalendarDrag({ instance, size, gridRef, days: monthRows.flat(), axis: "day" });
  const grab = useGrabMode(instance);

  const barHeight = BAR_PX[size];
  const laneRows = lanes.maxLane + 1;
  const laneStripHeight = laneRows * (barHeight + BAR_GAP_PX);

  // The weekday header reads the FIRST row's own days, so it follows the locale's week start for
  // free rather than needing week-start arithmetic of its own.
  const headerDays = monthRows[0] ?? [];

  /** Events drawn as single-day chips — the spanning ones are bars, and a bar is drawn once. */
  const spanningIds = React.useMemo(() => new Set(lanes.segments.map((s) => s.event.id)), [lanes.segments]);
  // eslint-disable-next-line unicorn/prefer-iterator-to-array -- `Iterator#toArray` needs ES2025; the lib target is ES2021
  const hiddenIds = React.useMemo(() => new Set([...lanes.hidden.values()].flat().map((e) => e.id)), [lanes.hidden]);

  /* The cell budget covers BARS AND CHIPS TOGETHER, which is a view-level concern rather than a
   * layout one: `laneMultiDay` only knows about the spanning events it was asked to lane, so
   * budgeting there alone left a cell with ten single-day events rendering all ten and growing
   * unboundedly past its floor. The bars already used `laneRows` of the budget, so what is left for
   * chips is whatever remains — and anything past that joins the same "+N more" count, which is what
   * makes that count honest about the cell rather than about the bars only. */
  const chipBudget = Math.max(1, MONTH_CELL_BUDGET - laneRows);

  return (
    <div ref={focusRef} className="flex min-w-0 flex-col">
      {/* ONE live region, debounced to the last committed grab-mode move (see `grab.ts`). */}
      <span aria-live="polite" className="sr-only">
        {grab.announcement}
      </span>

      <div className={cn("grid grid-cols-7 border-b", GRID_LINE)}>
        {headerDays.map((d) => (
          <div key={d.key} className={cn("px-2 py-2 text-center", WEEKDAY_HEADER)}>
            {formatIn(d.date, config.timeZone, "EEEEEE", config.locale)}
          </div>
        ))}
      </div>

      {/* One grid, not a column of rows — `minmax(floor, 1fr)` tracks are what make all six EQUAL. */}
      <div ref={gridRef} className={cn("grid min-w-0 border-l", GRID_LINE)} style={{ gridTemplateRows: monthRowTemplate(size) }}>
        {monthRows.map((row, rowIndex) => (
          <div key={row[0]?.key ?? rowIndex} className="relative grid min-h-0 grid-cols-7">
            {row.map((day) => {
              const ofDay = visibleEvents.filter((e) => !spanningIds.has(e.id) && !hiddenIds.has(e.id) && dayKey(e.start, config.timeZone) === day.key);
              const single = ofDay.slice(0, chipBudget);
              const clipped = ofDay.slice(chipBudget);
              const hiddenHere = [...(lanes.hidden.get(day.key) ?? []), ...clipped];
              const moreCount = hiddenHere.length;
              const wholeDay = { start: day.date, end: endOfDayExclusive(day.date, config), allDay: true };
              const placeable = canPlace({ event: null, ...wholeDay });
              const dayName = formatIn(day.date, config.timeZone, "EEEE, d MMMM", config.locale);

              return (
                <div
                  key={day.key}
                  // `data-cal-day` is how a gesture names the day under the pointer — exact, where
                  // rect maths would have to re-derive the column from the row's width.
                  {...{ [DAY_ATTR]: day.key }}
                  className={cn("relative flex min-h-0 min-w-0 flex-col gap-1 border-r border-b p-1", GRID_LINE, day.outside && OUTSIDE_CELL)}
                >
                  {/* The cell's empty area is the create affordance — a real `<button>`, so it is
                      keyboard-reachable and announces its own date. */}
                  <button
                    type="button"
                    aria-label={placeable ? dayName : t.unavailable({ name: dayName })}
                    disabled={!placeable}
                    onClick={placeable ? () => onSlotClick(wholeDay) : undefined}
                    // A press-and-sweep across cells becomes a multi-day create; a press that never
                    // crosses the threshold stays the click above.
                    {...(placeable ? drag.createHandlers(day, null) : {})}
                    className={cn(
                      // No radius: the wash fills the whole square cell, and a rounded one left
                      // four unpainted corners against the grid lines.
                      "absolute inset-0",
                      // A refused day now SHOWS that it is refused. It used to carry a cursor and
                      // nothing else, so the only reader who found out was one already pointing at it.
                      placeable ? SLOT_HOVER : SLOT_UNAVAILABLE,
                      FOCUS_RING,
                      // Inset, because this cell's edge is its neighbour's too — an OFFSET outline
                      // would paint over the grid line and read as a 2px-wide rule.
                      "focus-visible:-outline-offset-2"
                    )}
                  />

                  <div className="pointer-events-none relative flex items-center px-0.5">
                    {/* Today is the DISC — one mark, on the numeral itself. The old form was brand
                        text plus a loose dot pushed to the far end of this row, which read as an
                        unrelated status dot and had no equivalent in the week header. */}
                    <span className={cn(DAY_NUMBER, day.outside && DAY_NUMBER_OUTSIDE, day.today && DAY_NUMBER_DISC)}>
                      {formatIn(day.date, config.timeZone, "d", config.locale)}
                    </span>
                  </div>

                  {/* Reserved lane space, in EVERY cell of the row — so single-day chips in a cell
                      with no bar still start on the same baseline as the chips beside a bar. */}
                  {laneRows > 0 ? <div aria-hidden="true" style={{ height: laneStripHeight }} /> : null}

                  {/* Wide: real chips. Narrow: coloured dots, with the day's list reachable through
                      the "+N more" popover. One container query, no ResizeObserver, no JS. */}
                  <div className={cn("relative flex min-w-0 flex-col gap-1", MONTH_CHIP_NARROW)}>
                    {single.map((event) => (
                      <EventChip
                        key={event.id}
                        event={event}
                        size={size}
                        variant="bar"
                        config={config}
                        // A single-day chip HAS a start time worth printing and the room to print it;
                        // the spanning bars below deliberately do not (their start is another day's,
                        // and they are usually all-day). Same variant, different answer — which is
                        // why this is passed here rather than defaulted inside the chip.
                        showTime={event.allDay !== true}
                        onActivate={onEventClick}
                        dragging={drag.draggingId === event.id}
                        grabbed={grab.grabbedId === event.id}
                        dragHandlers={drag.moveHandlers(event)}
                        onKeyDown={grab.keyHandler(event)}
                        onBlur={grab.blurHandler(event)}
                      />
                    ))}
                  </div>
                  <div className={cn("relative flex-wrap items-center gap-1 px-1", MONTH_DOT_NARROW)}>
                    {single.map((event) => (
                      <span key={event.id} aria-hidden="true" className={cn("size-1.5 rounded-full bg-current", chipAccent(event.color))} />
                    ))}
                  </div>

                  {moreCount > 0 ? (
                    <Popover
                      trigger={
                        <button type="button" className={cn("relative", MORE_TRIGGER, FOCUS_RING)}>
                          +{moreCount} more
                        </button>
                      }
                      side="bottom"
                      align="start"
                      size="sm"
                      title={dayName}
                    >
                      <ul className="flex flex-col gap-1">
                        {hiddenHere.map((event) => (
                          <li key={event.id}>
                            <EventChip event={event} size={size} variant="row" config={config} onActivate={onEventClick} />
                          </li>
                        ))}
                      </ul>
                    </Popover>
                  ) : null}
                </div>
              );
            })}

            {/* The bar overlay: the same 7 columns, so `grid-column` spans days exactly. Click-through
                by default; each bar re-enables its own pointer events. */}
            {laneRows > 0 ? (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-7 px-1 pt-7">
                {lanes.segments
                  .filter((s) => s.rowIndex === rowIndex)
                  .map((segment) => (
                    <div
                      key={segment.event.id}
                      className="pointer-events-auto px-px"
                      style={{
                        gridColumn: `${segment.dayIndex + 1} / span ${segment.span}`,
                        gridRow: 1,
                        height: barHeight,
                        marginTop: segment.lane * (barHeight + BAR_GAP_PX),
                      }}
                    >
                      <EventChip
                        event={segment.event}
                        size={size}
                        variant="bar"
                        config={config}
                        onActivate={onEventClick}
                        clipStart={!segment.isStart}
                        clipEnd={!segment.isEnd}
                        dragging={drag.draggingId === segment.event.id}
                        grabbed={grab.grabbedId === segment.event.id}
                        dragHandlers={drag.moveHandlers(segment.event)}
                        onKeyDown={grab.keyHandler(segment.event)}
                        onBlur={grab.blurHandler(segment.event)}
                      />
                    </div>
                  ))}
              </div>
            ) : null}

            {/* The ghost rides the SAME 7-column overlay the bars use, so it spans days exactly. */}
            {draft ? (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-7 px-1 pt-7">
                <LaneGhost draft={draft} config={config} row={row} size={size} />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

MonthView.displayName = "MonthView";
