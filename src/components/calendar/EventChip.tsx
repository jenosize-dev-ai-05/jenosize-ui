import * as React from "react";

import { cn } from "../../lib/cn";
import { formatIn } from "../../lib/date";
import { Slot } from "../../lib/slot";
import { ChevronLeftIcon, ChevronRightIcon } from "../icons";

import { BAR_PAD, BAR_TEXT, CHIP_BASE, CHIP_DISABLED, CHIP_PAD, CHIP_TEXT, CHIP_TIME, CHIP_VARIANT, chipAccent, chipTone, type ChipVariant } from "./shared";

import type { CalendarConfig, CalendarEvent, CalendarSize } from "./types";

/**
 * One event, in whichever of the three shapes its view needs: a month **bar**, a week/day **block**,
 * or an agenda **row**.
 *
 * ## Slots only — there is no `renderEvent`
 *
 * The chip's content is `title` ＋ `color` ＋ the `leading`/`trailing` node slots, and that is the
 * whole surface. A render prop would be a data→node carve-out to argue about; the slots express every
 * case that has come up (a status `<Indicator>`, an `<Avatar>`, a `<Badge seamless>` count) and keep
 * the api-policy story clean.
 *
 * ## Two a11y rules the slots follow
 *
 * - **A slot never `aria-hidden`s the caller's node** (`docs/slot-policy.md`). A count
 *   `<Badge seamless>N</Badge>` in `trailing` must be announced; a decorative node hides itself
 *   (`<Indicator>`) or has no accessible name (a bare `<svg>`).
 * - **The chip's OWN fixed glyph is not a slot.** The continuation chevron on a clipped multi-day bar
 *   keeps `aria-hidden` and does not go through `<Slot>`, because it is the component's mark, not the
 *   caller's node.
 */
export interface EventChipProps<E extends CalendarEvent> {
  event: E;
  size: CalendarSize;
  variant: ChipVariant;
  config: CalendarConfig;
  /**
   * Print the time inside the chip — the **range** for a block or an agenda row, the **start only**
   * for a bar (see `timeStart`).
   *
   * Defaults off for a `bar`, because the caller that draws bars draws two different things through
   * it: a month cell's single-day chip, which has room for a start time and reads better with one,
   * and a MULTI-DAY spanning bar, which does not — its start is on another day, and it is usually
   * all-day anyway. `MonthView` opts the first in explicitly rather than this default guessing.
   */
  showTime?: boolean;
  /** A clipped multi-day bar: draw a continuation chevron on the cut end and drop that corner. */
  clipStart?: boolean;
  clipEnd?: boolean;
  /** This chip is the live drag source. */
  dragging?: boolean;
  /** Grab mode is holding this chip. */
  grabbed?: boolean;
  onActivate?: (event: E) => void;
  /** Pointer/touch handlers from the drag layer, spread onto the button. */
  dragHandlers?: { onMouseDown: (e: React.MouseEvent) => void; onTouchStart: (e: React.TouchEvent) => void };
  onKeyDown?: (e: React.KeyboardEvent) => void;
  /** Grab mode must not survive losing focus, so the host releases it here. */
  onBlur?: () => void;
  /** Resize handles, rendered by the view for a `block` only. */
  children?: React.ReactNode;
  className?: string;
  tabIndex?: number;
}

/** `"09:00 – 10:30"`, or `"All day"`. The en dash again, not a hyphen. */
function timeRange<E extends CalendarEvent>(event: E, cfg: CalendarConfig): string {
  if (event.allDay === true) return "All day";
  const { timeZone: tz, locale } = cfg;
  return `${formatIn(event.start, tz, "HH:mm", locale)} – ${formatIn(event.end, tz, "HH:mm", locale)}`;
}

/**
 * A **bar**'s time: the START only.
 *
 * A month cell is ~150px wide and the title has first claim on it. A full range spends roughly half
 * of what is left restating an end time the reader can see from the next row down, so the bar prints
 * `"17:30"` where a block prints `"17:30 – 18:30"`. The accessible name is unaffected — {@link
 * chipLabel} always speaks the full range, so nothing is lost to a screen reader by shortening what
 * is drawn.
 */
function timeStart<E extends CalendarEvent>(event: E, cfg: CalendarConfig): string {
  if (event.allDay === true) return "";
  return formatIn(event.start, cfg.timeZone, "HH:mm", cfg.locale);
}

/**
 * The accessible name: **title, then when, then which day.**
 *
 * A chip inside a grid cell inherits no date from its position for a screen-reader user, so the label
 * has to carry it. Era-aware through `formatIn`'s locale + the config's era handling upstream.
 */
function chipLabel<E extends CalendarEvent>(event: E, cfg: CalendarConfig): string {
  const day = formatIn(event.start, cfg.timeZone, "EEEE, d MMMM", cfg.locale);
  return `${event.title}, ${timeRange(event, cfg)}, ${day}`;
}

export function EventChip<E extends CalendarEvent>(props: EventChipProps<E>) {
  const {
    event,
    size,
    variant,
    config,
    showTime = variant !== "bar",
    clipStart = false,
    clipEnd = false,
    dragging = false,
    grabbed = false,
    onActivate,
    dragHandlers,
    onKeyDown,
    onBlur,
    children,
    className,
    tabIndex,
  } = props;

  const disabled = event.disabled === true;

  return (
    <button
      type="button"
      // Interactive: the caller decides what a click opens (a Popover, a Dialog, a route) — that is
      // deliberately not this component's concern.
      onClick={disabled ? undefined : () => onActivate?.(event)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      onMouseDown={disabled ? undefined : dragHandlers?.onMouseDown}
      onTouchStart={disabled ? undefined : dragHandlers?.onTouchStart}
      aria-label={chipLabel(event, config)}
      aria-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      data-grabbed={grabbed || undefined}
      tabIndex={tabIndex}
      className={cn(
        CHIP_BASE,
        CHIP_VARIANT[variant],
        // A bar runs one type step below a block and pads to match, so a single-day chip and the
        // spanning bar above it in the same cell share one height (`BAR_PX`).
        variant === "bar" ? BAR_PAD[size] : CHIP_PAD[size],
        variant === "bar" ? BAR_TEXT[size] : CHIP_TEXT[size],
        chipTone(event.color),
        // A clipped end reads as continuing, so it loses its corner. `isStart`/`isEnd` from
        // `laneMultiDay` are what drive these.
        clipStart && "rounded-l-none",
        clipEnd && "rounded-r-none",
        disabled && CHIP_DISABLED,
        dragging && "opacity-50",
        // The grab-mode ring is the chip's own state, not a focus ring — a grabbed chip may lose
        // :focus-visible to the arrow keys while still being held.
        grabbed && "ring-2 ring-border-brand",
        className
      )}
    >
      {/* The chip's OWN continuation mark — `aria-hidden`, and NOT through `<Slot>`. */}
      {clipStart ? <ChevronLeftIcon className={cn("size-3 shrink-0", chipAccent(event.color))} /> : null}

      {event.leading != null ? <Slot className={cn("[&>svg]:size-3.5", chipAccent(event.color))}>{event.leading}</Slot> : null}

      <span className={cn("flex min-w-0 flex-1", variant === "block" ? "flex-col items-start" : "items-center gap-1.5")}>
        {/* A bar and a block clip; an agenda row wraps. One line each, from the variant. */}
        {/* `flex-1` on ONE line only. In the `block`'s COLUMN it makes the title eat the free
            height and shoves the time to the floor of the box — which is where "14:00 – 15:00" ended
            up, a whole event-height away from the title it belongs to. On a bar or a row the axis is
            horizontal and growing is exactly right: it is what lets the title absorb the overflow
            instead of the time. */}
        <span className={cn("min-w-0 truncate", variant !== "block" && "flex-1", variant === "row" && "whitespace-normal")}>{event.title}</span>
        {showTime ? (
          // On one line the time is pushed to the far end and never squeezed: `shrink-0` so the
          // TITLE absorbs the overflow. A time truncated to "17:3…" tells the reader nothing, while
          // a truncated title still tells them roughly what it is.
          <span className={cn(CHIP_TIME, variant === "block" ? "min-w-0 truncate" : "ml-auto shrink-0")}>
            {variant === "bar" ? timeStart(event, config) : timeRange(event, config)}
          </span>
        ) : null}
      </span>

      {event.trailing != null ? <Slot className="[&>svg]:size-3.5">{event.trailing}</Slot> : null}

      {clipEnd ? <ChevronRightIcon className={cn("size-3 shrink-0", chipAccent(event.color))} /> : null}

      {children}
    </button>
  );
}

EventChip.displayName = "EventChip";
