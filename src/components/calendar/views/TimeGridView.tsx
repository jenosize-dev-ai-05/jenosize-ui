import * as React from "react";

import { cn } from "../../../lib/cn";
import { formatIn } from "../../../lib/date";
import { warnStickyNoScrollport } from "../../../lib/dev-warn";
import { useLabels } from "../../../lib/labels";
import { ScrollView } from "../../../lib/scroll-area";
import { useIsomorphicLayoutEffect } from "../../../lib/use-isomorphic-layout-effect";
import { DAY_ATTR, useCalendarDrag } from "../drag";
import { LaneGhost, TimeGhost } from "../DragGhost";
import { EventChip } from "../EventChip";
import { initialScrollTop, nowOffset, slotCount, windowMinutesToInstant } from "../geometry";
import { useGrabMode } from "../grab";
import { CALENDAR_LABELS } from "../labels";
import {
  ALL_DAY_ROW,
  BAR_GAP_PX,
  BAR_PX,
  BLOCK_POSITION,
  DAY_NUMBER,
  DAY_NUMBER_DISC,
  FOCUS_RING,
  GRID_LINE,
  GRID_LINE_SUBTLE,
  GUTTER_W,
  HOUR_GUTTER,
  NOW_DOT,
  NOW_LINE,
  RESIZE_ZONE,
  SCROLLER_ROOT,
  SCROLLER_VIEWPORT,
  SLOT_HOVER,
  SLOT_PX,
  SLOT_UNAVAILABLE,
  WEEKDAY_HEADER,
  WEEK_NARROW_COLS,
  WEEK_NARROW_HIDE,
  blockInsetPercent,
  slotRuleEvery,
} from "../shared";

import type { CalendarEvent } from "../types";
import type { ViewProps } from "./shared";

/**
 * The **time grid** — week view, and day view as a `dayCount` of 1.
 *
 * Day view is not a second implementation: it is this component with one column. Same gutter, same
 * `packOverlaps` widths, same all-day row.
 *
 * ## Structure
 *
 * ```
 * [sticky day header      ]  ← weekday + date, one per column
 * [sticky all-day row     ]  ← fed by the SAME laneMultiDay as month's bars
 * [scroller               ]  ← the vertical scrollport; a CHILD of the host, never the Card itself
 *   [sticky hour gutter][day columns with absolutely-positioned blocks]
 * ```
 *
 * ## Three things that are easy to get wrong here
 *
 * 1. **The scroller must be a child of the host, not the `Card`.** A full-bleed `<Card>` that IS the
 *    scroller slides its `::after` hairline across the content as you scroll.
 * 2. **Both sticky elements owe a dev warning.** Sticky resolves against the nearest ancestor
 *    *scrollport*, and CSS gives no way to ask which box that is — so a calendar dropped into an
 *    `overflow-hidden` panel silently loses the gutter and the all-day row with every gate green.
 *    `warnStickyNoScrollport` is the existing tripwire (`Tabs` is the other caller).
 * 3. **The grid opens ON the now-line** when there is one — a third of the way down the scrollport —
 *    and falls back to `hours[0]`, or 08:00 on the default window. Mount only: re-running it on
 *    navigation would yank the reader back every time they moved a week. This is deterministic
 *    because `now` is a config value that a story/test/SSR render is required to pin; the earlier
 *    "no scroll-to-now" rule left the line ~200px below the fold of a bounded grid, where nobody
 *    ever saw it. The arithmetic lives in `initialScrollTop`, pure, in `geometry.ts`.
 */
export function TimeGridView<E extends CalendarEvent>({ instance, size, showNowLine, focusRef }: ViewProps<E>) {
  const t = useLabels("calendar", CALENDAR_LABELS, undefined);
  const { config, layout, onEventClick, onSlotClick, canPlace } = instance;
  const { days, timed, lanes } = layout;

  const slotHeight = SLOT_PX[size];
  const rows = slotCount(config);
  const gridHeight = rows * slotHeight;
  const barHeight = BAR_PX[size];
  /* At least ONE lane, always — the all-day row is unconditional for exactly the reason month view
   * is always 6 rows: a row that appears only when the week happens to hold an all-day event makes
   * the whole grid jump vertically as you navigate between weeks, and the cells move under the
   * pointer mid-click. One empty lane is cheap; a jumping grid is not. */
  const laneRows = Math.max(1, lanes.maxLane + 1);

  const scrollerRef = React.useRef<HTMLDivElement | null>(null);
  const gutterRef = React.useRef<HTMLDivElement | null>(null);
  const allDayRef = React.useRef<HTMLDivElement | null>(null);
  const gridRef = React.useRef<HTMLDivElement | null>(null);

  // Both sticky strips route through the shared tripwire. Verified in the BROWSER as well as under
  // Vitest — `isDev()` probed only `process` until recently, so every devWarn was a no-op exactly
  // where a designer would have read it.
  useIsomorphicLayoutEffect(() => {
    warnStickyNoScrollport("Calendar", "the hour gutter", gutterRef.current);
    warnStickyNoScrollport("Calendar", "the all-day row", allDayRef.current);
  }, []);

  /* Derived, not state: `nowOffset` is pure and the rect it takes is SYNTHETIC — the height is
   * `gridHeight`, which we already know, so there is no measurement to wait for. As state behind a
   * layout effect it was a commit late, which meant the first paint (and any SSR snapshot) drew no
   * line at all, and the mount-scroll below would have read `null` on the one pass that matters. */
  const nowPx = React.useMemo(
    // The rect is passed IN, per the geometry contract — the view is the only thing allowed to read
    // the DOM, and it hands a plain `Rect` to the pure function.
    () => (showNowLine ? nowOffset(config, { top: 0, left: 0, width: 1, height: gridHeight }, days) : null),
    [config, days, gridHeight, showNowLine]
  );

  /* Initial scroll: onto the now-line when there is one, else the window's own start. Once, on
   * mount — `nowPx` is in the deps so the effect sees the first non-null value, but `scrolledOnce`
   * keeps it to a single run: re-scrolling on navigation would yank the reader back every time they
   * moved a week. The measurements are the only DOM reads; the arithmetic is pure, in geometry. */
  const scrolledOnce = React.useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (scrolledOnce.current) return;
    const el = scrollerRef.current;
    const gridEl = gridRef.current;
    if (!el || !gridEl) return;
    scrolledOnce.current = true;
    // `offsetTop` is measured against the scroller (it is the nearest positioned ancestor — `SCROLLER`
    // carries `relative`), so it already IS the grid's top in content coordinates.
    const box = { viewportHeight: el.clientHeight, contentHeight: el.scrollHeight, gridTop: gridEl.offsetTop };
    el.scrollTop = initialScrollTop(nowPx, box, config, slotHeight);
  }, [config, nowPx, slotHeight]);

  const hourLabels = React.useMemo(() => {
    const [from] = config.hours;
    const perHour = 60 / config.slotDuration;
    const out: Array<{ key: number; label: string; top: number }> = [];
    for (let i = 0; i < rows; i += 1) {
      if (i % perHour !== 0) continue;
      const hour = from + i / perHour;
      out.push({
        key: hour,
        // `HH:mm` at every step, locale-formatted — a 12-hour locale gets its own am/pm through the
        // locale object rather than through a format flag we would have to expose.
        label: formatIn(windowMinutesToInstant(days[0]?.date ?? config.now, i * config.slotDuration, config), config.timeZone, "HH:mm", config.locale),
        top: i * slotHeight,
      });
    }
    return out;
  }, [config, days, rows, slotHeight]);

  const oneColumn = days.length === 1;
  const columnsClass = oneColumn ? "grid-cols-1" : WEEK_NARROW_COLS;
  /** In week view the six non-focused columns collapse at the narrow tier; day view has nothing to hide. */
  const narrowHide = oneColumn ? "" : WEEK_NARROW_HIDE;
  const focusedKey = days.find((d) => d.date.getTime() === instance.focusedDate.getTime())?.key ?? days[0]?.key;

  /* Gestures. `gridRef` is the box the VERTICAL position is measured against — one rect read per move,
   * inside `drag.ts`; the geometry itself still never touches the DOM. */
  const drag = useCalendarDrag({ instance, size, gridRef, days, axis: "time" });
  const grab = useGrabMode(instance);
  const { draft } = instance;

  return (
    <div ref={focusRef} className="flex min-h-0 min-w-0 flex-col">
      {/* ONE live region, updated once per COMMITTED grab-mode move (debounced in `grab.ts`) — an
          announcement per keystroke during a held arrow floods the buffer. */}
      <span aria-live="polite" className="sr-only">
        {grab.announcement}
      </span>

      {/* Day header */}
      <div
        className={cn("grid shrink-0 border-b", GRID_LINE, "grid-cols-[var(--cal-gutter)_1fr]")}
        style={{ "--cal-gutter": gutterWidth(size) } as React.CSSProperties}
      >
        <div className={cn(GUTTER_W[size], "border-r", GRID_LINE)} />
        <div className={cn("grid", columnsClass)}>
          {days.map((day) => (
            // ONE line — `Sun 2`, not `Sun` stacked over `2`. Two lines cost ~20px of vertical space
            // in a header that repeats above a scrolling grid, and the pair reads as one label
            // anyway. Today's numeral takes the same brand disc the month cell uses; it used to be a
            // colour shift only, which is the weakest of the three marks in the component.
            <div key={day.key} className={cn("flex items-center justify-center gap-1.5 border-r py-1.5", GRID_LINE, day.key !== focusedKey && narrowHide)}>
              <span className={WEEKDAY_HEADER}>{formatIn(day.date, config.timeZone, "EEE", config.locale)}</span>
              <span className={cn(DAY_NUMBER, day.today && DAY_NUMBER_DISC)}>{formatIn(day.date, config.timeZone, "d", config.locale)}</span>
            </div>
          ))}
        </div>
      </div>

      <ScrollView className={SCROLLER_ROOT} viewportClassName={SCROLLER_VIEWPORT} viewportRef={scrollerRef}>
        {/* All-day row — the SAME `laneMultiDay` output month view draws as spanning bars. */}
        <div
          ref={allDayRef}
          className={cn("grid", ALL_DAY_ROW, "grid-cols-[var(--cal-gutter)_1fr]")}
          style={{ "--cal-gutter": gutterWidth(size) } as React.CSSProperties}
        >
          <div className={cn(GUTTER_W[size], "border-r py-1 pr-2 text-right", GRID_LINE, HOUR_GUTTER, "static")}>{t.allDay}</div>
          <div className={cn("relative grid px-1 py-1", columnsClass)} style={{ minHeight: laneRows * (barHeight + BAR_GAP_PX) }}>
            {lanes.segments.map((segment) => (
              <div
                key={segment.event.id}
                className="px-px"
                style={{
                  gridColumn: oneColumn ? "1 / span 1" : `${segment.dayIndex + 1} / span ${segment.span}`,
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
            {/* An all-day draft previews HERE, not in the timed grid — one gesture, one ghost. */}
            {draft ? <LaneGhost draft={draft} config={config} row={days} size={size} /> : null}
          </div>
        </div>

        <div className={cn("grid", "grid-cols-[var(--cal-gutter)_1fr]")} style={{ "--cal-gutter": gutterWidth(size) } as React.CSSProperties}>
          {/* Hour gutter — sticky on the horizontal axis, so it survives a narrow overflow. */}
          <div ref={gutterRef} className={cn(GUTTER_W[size], "relative border-r", GRID_LINE, HOUR_GUTTER)} style={{ height: gridHeight }}>
            {hourLabels.map((h) => (
              // -translate-y-1/2 centres the label ON its rule rather than below it, and the first
              // label would otherwise be clipped by the scroller's top edge.
              <span key={h.key} className="absolute right-2 -translate-y-1/2" style={{ top: h.top }}>
                {h.top === 0 ? "" : h.label}
              </span>
            ))}
          </div>

          <div ref={gridRef} className={cn("relative grid", columnsClass)} style={{ height: gridHeight }}>
            {days.map((day) => {
              const positioned = timed.get(day.key) ?? [];
              return (
                // `data-cal-day` is how a gesture names the day under the pointer without measuring
                // 42 cells — see the note in `drag.ts`.
                <div key={day.key} {...{ [DAY_ATTR]: day.key }} className={cn("relative border-r", GRID_LINE, day.key !== focusedKey && narrowHide)}>
                  {/* One `<button>` per slot: the create affordance, snapped by construction because
                      the slot IS the snap unit. `onSlotClick` gets the exact range. */}
                  {Array.from({ length: rows }, (_, i) => {
                    const start = windowMinutesToInstant(day.date, i * config.slotDuration, config);
                    const end = new Date(start.getTime() + config.slotDuration * 60_000);
                    const placeable = canPlace({ event: null, start, end, allDay: false });
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={!placeable}
                        onClick={placeable ? () => onSlotClick({ start, end, allDay: false }) : undefined}
                        // A press-and-sweep from the same button becomes a create DRAG; a press that
                        // never crosses the 4px threshold stays the click above.
                        {...(placeable ? drag.createHandlers(day, i * config.slotDuration) : {})}
                        aria-label={t.slot({ when: formatIn(start, config.timeZone, "EEEE d MMMM, HH:mm", config.locale), placeable })}
                        className={cn(
                          "absolute inset-x-0 border-b",
                          // TWO weights, not one. The hour keeps the full rule; the half hour gets a
                          // subtler one. Ruling the hour ALONE (what this did) left a 40px-tall hour
                          // box with no internal reference, so an event on the half hour had nothing
                          // to land on — while ruling every `slotDuration` step turns a 15-minute
                          // grid into ruled paper. `slotRuleEvery` floors the interval at 30 minutes,
                          // which is what buys both.
                          (i + 1) % (60 / config.slotDuration) === 0
                            ? GRID_LINE
                            : (i + 1) % slotRuleEvery(config.slotDuration) === 0
                              ? GRID_LINE_SUBTLE
                              : "border-transparent",
                          placeable ? SLOT_HOVER : SLOT_UNAVAILABLE,
                          FOCUS_RING,
                          "focus-visible:-outline-offset-2"
                        )}
                        style={{ top: i * slotHeight, height: slotHeight }}
                      />
                    );
                  })}

                  {/* Timed blocks: absolutely positioned from `packOverlaps`, STAGGERED rather than
                      column-split. Every block runs to the column's right edge (`right-0`, from
                      `BLOCK_POSITION`) and is inset by its overlap index, so a later event layers
                      over the tail of an earlier one instead of halving it. Two overlapping events
                      used to get 46px each in a 94px week column and both truncated to two words.

                      DOM order does the stacking for free — `positioned` is sorted by start, so a
                      later event is painted later and therefore on top. Nothing moves on hover: a
                      block that resizes under the pointer takes the target out from under the cursor
                      you were aiming with. */}
                  {positioned.map((p) => (
                    <div
                      key={p.event.id}
                      className={BLOCK_POSITION}
                      style={
                        {
                          top: (p.startMinutes / config.slotDuration) * slotHeight,
                          height: Math.max(slotHeight / 2, ((p.endMinutes - p.startMinutes) / config.slotDuration) * slotHeight),
                          "--cal-inset": `${blockInsetPercent(p.column, p.columns)}%`,
                        } as React.CSSProperties
                      }
                    >
                      <EventChip
                        event={p.event}
                        size={size}
                        variant="block"
                        config={config}
                        onActivate={onEventClick}
                        dragging={drag.draggingId === p.event.id}
                        grabbed={grab.grabbedId === p.event.id}
                        dragHandlers={drag.moveHandlers(p.event)}
                        onKeyDown={grab.keyHandler(p.event)}
                        onBlur={grab.blurHandler(p.event)}
                      >
                        {/* The two resize edges. A 6px hit zone rather than a 1px border: an edge you
                            cannot reliably hit is not an affordance. `aria-hidden` because the keyboard
                            path is Shift+arrow in grab mode, not a focusable handle — a third tab stop
                            per event would swamp the grid. */}
                        {p.event.disabled === true ? null : (
                          <>
                            <span aria-hidden="true" className={cn(RESIZE_ZONE, "top-0")} {...drag.resizeHandlers(p.event, "start")} />
                            <span aria-hidden="true" className={cn(RESIZE_ZONE, "bottom-0")} {...drag.resizeHandlers(p.event, "end")} />
                          </>
                        )}
                      </EventChip>
                    </div>
                  ))}
                </div>
              );
            })}

            {/* The ghost lives INSIDE the scrollport, so it scrolls with the grid. */}
            {draft ? <TimeGhost draft={draft} config={config} days={days} size={size} slotHeight={slotHeight} /> : null}

            {/* The now-line spans every column — the hour it marks is the same hour in all of them —
                and its dot caps the rule at the axis, not at today's column: the header's brand disc
                already names the day, twice over in day view. It sits BEHIND the chips (`z-0`), so it
                never cuts across the event you are reading. */}
            {nowPx !== null ? (
              <div className={NOW_LINE} style={{ top: nowPx }} aria-hidden="true">
                <span className={NOW_DOT} />
              </div>
            ) : null}
          </div>
        </div>
      </ScrollView>
    </div>
  );
}

/** The gutter width as a CSS length, mirroring `GUTTER_W`'s Tailwind step for the grid template. */
function gutterWidth(size: "sm" | "md" | "lg"): string {
  return { sm: "3rem", md: "3.5rem", lg: "4rem" }[size];
}

TimeGridView.displayName = "TimeGridView";
