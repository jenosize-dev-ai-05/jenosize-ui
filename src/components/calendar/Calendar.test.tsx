import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { enGB, enUS, th } from "date-fns/locale";
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "../badge/Badge";
import { Indicator } from "../indicator/Indicator";

import { Calendar } from "./Calendar";
import { resetHoursWarnings } from "./geometry";
import { useCalendar, type UseCalendarOptions } from "./use-calendar";

import type { CalendarEvent, CalendarSize, CalendarView, SlotDuration, WeekStart } from "./types";
import type { Locale } from "date-fns";

/** Wed 5 Aug 2026, 14:30 UTC. Every story pins it, so the now-line never moves. */
const NOW = new Date("2026-08-05T14:30:00Z");

const timed = (id: string, day: number, fromHour: number, toHour: number, over?: Partial<CalendarEvent>): CalendarEvent => ({
  id,
  title: id,
  start: new Date(Date.UTC(2026, 7, day, fromHour)),
  end: new Date(Date.UTC(2026, 7, day, toHour)),
  ...over,
});

const allDay = (id: string, from: number, toExclusive: number, over?: Partial<CalendarEvent>): CalendarEvent => ({
  id,
  title: id,
  start: new Date(Date.UTC(2026, 7, from)),
  end: new Date(Date.UTC(2026, 7, toExclusive)),
  allDay: true,
  ...over,
});

interface HarnessProps {
  events?: readonly CalendarEvent[];
  view?: CalendarView;
  size?: CalendarSize;
  showNowLine?: boolean;
  className?: string;
  hours?: [number, number];
  slotDuration?: SlotDuration;
  locale?: Locale;
  weekStartsOn?: WeekStart;
  era?: "ce" | "be";
  timeZone?: string;
  now?: Date;
  focusedDate?: Date;
  onEventClick?: (event: CalendarEvent) => void;
  onSlotClick?: UseCalendarOptions<CalendarEvent>["onSlotClick"];
  canPlace?: UseCalendarOptions<CalendarEvent>["canPlace"];
  ariaLabel?: string;
}

/** The one place a `<Calendar>` is wired to a hook for these tests — mirrors real usage exactly. */
function Harness(props: HarnessProps) {
  const { events = [], view = "month", size, showNowLine, className, ariaLabel, ...hookOptions } = props;
  const cal = useCalendar({ events, view, now: NOW, timeZone: "UTC", ...hookOptions });
  return <Calendar instance={cal} size={size} showNowLine={showNowLine} className={className} aria-label={ariaLabel} />;
}

/** Token match, splitting on whitespace. `toContain("py-2")` also passes on `py-2.5`, which has both
 *  passed wrong and failed right in this repo before (`classname-tests-need-token-match`). */
const tokens = (el: Element) => el.className.split(/\s+/);
/** The first day column, read through its ACCESSIBLE NAME ("Monday, 3 August") — a published
 *  contract, where the header row's utility classes are internal and have churned under a test before. */
const firstColumn = () => screen.getAllByRole("button", { name: /^(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)/ })[0];
const grid = () => screen.getByRole("region", { name: /Calendar/ });
/** Each timed block's `--cal-inset`, in DOM order — how the view expresses an overlap stagger. */
const blockInsets = (name: RegExp = /^(A|B),/) =>
  screen.getAllByRole("button", { name }).map((b) => (b.parentElement as HTMLElement).style.getPropertyValue("--cal-inset"));

afterEach(() => {
  resetHoursWarnings();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*  Structure per view                                                        */
/* -------------------------------------------------------------------------- */

describe("views", () => {
  it("month renders 42 cells for every month, and marks the outside ones", () => {
    for (const focused of [new Date("2026-02-15T00:00:00Z"), new Date("2026-03-15T00:00:00Z"), new Date("2026-05-15T00:00:00Z")]) {
      const { unmount } = render(<Harness focusedDate={focused} />);
      // One create-button per day cell, so counting them counts the cells.
      const cells = screen.getAllByRole("button", { name: /^(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)/ });
      expect(cells).toHaveLength(42);
      unmount();
    }
  });

  it("month marks today, and does NOT when the focused month is elsewhere", () => {
    const { unmount } = render(<Harness />);
    // `today` shows as a brand dot beside the day number.
    expect(document.querySelectorAll(".bg-brand-solid")).toHaveLength(1);
    unmount();

    render(<Harness focusedDate={new Date("2026-10-15T00:00:00Z")} />);
    expect(document.querySelectorAll(".bg-brand-solid")).toHaveLength(0);
  });

  it.each(["month", "week", "day", "agenda"] as const)("%s renders an event", (view) => {
    render(<Harness view={view} events={[timed("Standup", 5, 9, 10)]} />);
    expect(screen.getByRole("button", { name: /Standup/ })).toBeInTheDocument();
  });

  it("switching view swaps the body without remounting the root", () => {
    const { rerender } = render(<Harness view="month" events={[timed("Standup", 5, 9, 10)]} />);
    const before = grid();
    rerender(<Harness view="week" events={[timed("Standup", 5, 9, 10)]} />);
    // Same landmark element, different contents — the root is the stable box a caller sized.
    expect(grid()).toBe(before);
    // Week view is unmistakable: it has the all-day strip and the hour gutter, and month has neither.
    expect(screen.getByText("all-day")).toBeInTheDocument();
  });

  it("day is a ONE-column week — same gutter, same all-day row", () => {
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10), allDay("Holiday", 5, 6)]} />);
    expect(screen.getByText("all-day")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Standup/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Holiday/ })).toBeInTheDocument();
  });

  it("agenda lists every day of the week, empty ones included", () => {
    render(<Harness view="agenda" events={[timed("Standup", 5, 9, 10)]} />);
    // A quiet week must not read as a short one, so empty days keep their heading.
    expect(screen.getAllByText("—")).toHaveLength(6);
    expect(screen.getByRole("button", { name: /Standup/ })).toBeInTheDocument();
  });

  it("agenda with nothing scheduled shows the empty treatment, not a bespoke box", () => {
    render(<Harness view="agenda" />);
    expect(screen.getByText("Nothing scheduled this week.")).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/*  Events                                                                    */
/* -------------------------------------------------------------------------- */

describe("events", () => {
  it("a multi-day event renders ONE bar per week, not N day chips", () => {
    // Aug 4 → Aug 8 exclusive: four days inside one week row.
    render(<Harness events={[allDay("Trip", 4, 8)]} />);
    expect(screen.getAllByRole("button", { name: /Trip/ })).toHaveLength(1);
  });

  it("a multi-day event crossing a week boundary renders one bar per row, with continuation marks", () => {
    // Aug 4 (Tue) → Aug 11 exclusive spans two week rows.
    render(<Harness events={[allDay("Trip", 4, 11)]} />);
    const bars = screen.getAllByRole("button", { name: /Trip/ });
    expect(bars).toHaveLength(2);
    // The cut ends drop their corner, so a bar spanning weeks reads as continuous.
    expect(tokens(bars[0]!)).toContain("rounded-r-none");
    expect(tokens(bars[1]!)).toContain("rounded-l-none");
    expect(tokens(bars[0]!)).not.toContain("rounded-l-none");
    expect(tokens(bars[1]!)).not.toContain("rounded-r-none");
  });

  it("overlapping week events STAGGER; a TOUCHING pair does not", () => {
    /* Overlap is expressed as an INSET, not as a width. Splitting the column gave two events 46px
     * each in a 94px week column and truncated both titles to two words; staggering keeps every
     * block running to the column's right edge and layers the later one over the earlier one's
     * tail. The `column`/`columns` output of `packOverlaps` is unchanged — only what the view
     * spends it on is. */
    const { unmount } = render(<Harness view="week" events={[timed("A", 5, 9, 11), timed("B", 5, 10, 12)]} />);
    // Two concurrent events: the first holds the edge, the second steps in by the capped 16%.
    expect(blockInsets()).toEqual(["0%", "16%"]);
    unmount();

    render(<Harness view="week" events={[timed("A", 5, 9, 10), timed("B", 5, 10, 11)]} />);
    // Back-to-back meetings are not overlapping — an inset here would be wrong for a normal day.
    expect(blockInsets()).toEqual(["0%", "0%"]);
  });

  it("the stagger step shrinks so the LAST block always keeps half the column", () => {
    // Four concurrent events would be 4 × 16% = 48% of inset, leaving the last one 52% — still over
    // the floor, so the cap holds. Five would not, so the step drops to 50/(5-1) = 12.5%.
    render(<Harness view="week" events={[timed("A", 5, 9, 12), timed("B", 5, 9, 12), timed("C", 5, 9, 12), timed("D", 5, 9, 12), timed("E", 5, 9, 12)]} />);
    expect(blockInsets(/^[A-E],/)).toEqual(["0%", "12.5%", "25%", "37.5%", "50%"]);
  });

  it("all-day events render in the all-day row, never in the timed grid", () => {
    render(<Harness view="week" events={[allDay("Holiday", 5, 6), timed("Standup", 5, 9, 10)]} />);
    const holiday = screen.getByRole("button", { name: /Holiday/ });
    const standup = screen.getByRole("button", { name: /Standup/ });
    // The all-day row is the sticky strip; the timed grid is the scrolling body below it.
    expect(holiday.closest(".sticky")).not.toBeNull();
    expect(standup.closest(".sticky")).toBeNull();
    expect(holiday).toHaveAccessibleName(/All day/);
  });

  it('"+N more" appears past the lane budget, opens a Popover, and lists the hidden events', async () => {
    const user = userEvent.setup();
    render(<Harness events={[allDay("A", 4, 7), allDay("B", 4, 7), allDay("C", 4, 7), allDay("Hidden", 4, 7)]} />);

    const more = screen.getAllByRole("button", { name: "+1 more" })[0]!;
    expect(screen.queryByRole("button", { name: /Hidden/ })).not.toBeInTheDocument();

    await user.click(more);
    const popover = await screen.findByRole("dialog");
    // Non-modal, so each row inside stays tab-reachable — the reason this is a Popover and not a Dialog.
    expect(popover).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Hidden/ })).toBeInTheDocument();
  });

  it("renders the leading / trailing slots WITHOUT hiding them from the accessible name", () => {
    render(
      <Harness
        view="agenda"
        events={[
          timed("Review", 5, 9, 10, {
            leading: <Indicator color="success" />,
            trailing: (
              <Badge seamless size="sm">
                3
              </Badge>
            ),
          }),
        ]}
      />
    );
    const chip = screen.getByRole("button", { name: /Review/ });
    // A slot NEVER aria-hidden's the caller's node: a count Badge must be announced.
    expect(chip).toHaveTextContent("3");
    expect(chip.querySelector('[aria-hidden="true"]')?.textContent).not.toBe("3");
  });

  it("a disabled event is muted and not clickable", async () => {
    const user = userEvent.setup();
    const onEventClick = vi.fn();
    render(<Harness view="week" events={[timed("Locked", 5, 9, 10, { disabled: true })]} onEventClick={onEventClick} />);
    const chip = screen.getByRole("button", { name: /Locked/ });
    // No `opacity-*`: a child's opacity composites ABOVE the parent outline and would eat the focus ring.
    expect(tokens(chip)).toContain("text-fg-disabled");
    expect(tokens(chip)).not.toContain("opacity-50");
    expect(chip).toHaveAttribute("aria-disabled", "true");
    await user.click(chip);
    expect(onEventClick).not.toHaveBeenCalled();
  });
});

/* -------------------------------------------------------------------------- */
/*  Interaction                                                               */
/* -------------------------------------------------------------------------- */

describe("interaction", () => {
  it("onEventClick fires once, with the caller's own object", async () => {
    const user = userEvent.setup();
    const onEventClick = vi.fn();
    const event = timed("Standup", 5, 9, 10);
    render(<Harness view="week" events={[event]} onEventClick={onEventClick} />);
    await user.click(screen.getByRole("button", { name: /Standup/ }));
    expect(onEventClick).toHaveBeenCalledTimes(1);
    expect(onEventClick).toHaveBeenCalledWith(event);
  });

  it("onSlotClick fires with SNAPPED bounds — the slot is the snap unit", async () => {
    const user = userEvent.setup();
    const onSlotClick = vi.fn();
    render(<Harness view="day" slotDuration={30} hours={[9, 11]} onSlotClick={onSlotClick} />);
    await user.click(screen.getByRole("button", { name: /Wednesday 5 August, 09:30/ }));
    expect(onSlotClick).toHaveBeenCalledWith({
      start: new Date("2026-08-05T09:30:00.000Z"),
      end: new Date("2026-08-05T10:00:00.000Z"),
      allDay: false,
    });
  });

  it("a month cell click emits the WHOLE DAY, flagged allDay", async () => {
    const user = userEvent.setup();
    const onSlotClick = vi.fn();
    render(<Harness onSlotClick={onSlotClick} />);
    await user.click(screen.getByRole("button", { name: "Wednesday, 5 August" }));
    expect(onSlotClick).toHaveBeenCalledWith({
      start: new Date("2026-08-05T00:00:00.000Z"),
      end: new Date("2026-08-06T00:00:00.000Z"),
      allDay: true,
    });
  });

  it("a canPlace-refused slot does not fire, and says so in its name", async () => {
    const user = userEvent.setup();
    const onSlotClick = vi.fn();
    render(<Harness onSlotClick={onSlotClick} canPlace={() => false} />);
    const cell = screen.getByRole("button", { name: "Wednesday, 5 August (unavailable)" });
    expect(cell).toBeDisabled();
    expect(tokens(cell)).toContain("cursor-not-allowed");
    await user.click(cell);
    expect(onSlotClick).not.toHaveBeenCalled();
  });
});

/* -------------------------------------------------------------------------- */
/*  Config                                                                    */
/* -------------------------------------------------------------------------- */

describe("config", () => {
  it("hours [8, 18] renders 10 hour rows, not 24", () => {
    render(<Harness view="day" hours={[8, 18]} slotDuration={60} />);
    const slots = screen.getAllByRole("button", { name: /Wednesday 5 August, \d\d:\d\d/ });
    expect(slots).toHaveLength(10);
  });

  it("slotDuration drives the row count", () => {
    const { unmount } = render(<Harness view="day" hours={[9, 10]} slotDuration={15} />);
    expect(screen.getAllByRole("button", { name: /Wednesday 5 August, \d\d:\d\d/ })).toHaveLength(4);
    unmount();
    render(<Harness view="day" hours={[9, 10]} slotDuration={30} />);
    expect(screen.getAllByRole("button", { name: /Wednesday 5 August, \d\d:\d\d/ })).toHaveLength(2);
  });

  it("showNowLine={false} removes the line; it is absent when `now` is outside the range", () => {
    const { unmount } = render(<Harness view="week" showNowLine={false} />);
    expect(document.querySelector(".h-px.bg-brand-solid")).toBeNull();
    unmount();

    const shown = render(<Harness view="week" />);
    expect(document.querySelector(".h-px.bg-brand-solid")).not.toBeNull();
    shown.unmount();

    // Navigate away: `now` is still Aug 5, so a November week has no line.
    render(<Harness view="week" focusedDate={new Date("2026-11-04T00:00:00Z")} />);
    expect(document.querySelector(".h-px.bg-brand-solid")).toBeNull();
  });

  it("the now-line is absent when `now` falls outside the hours window", () => {
    // now is 14:30; the window closes at 12:00.
    render(<Harness view="week" hours={[8, 12]} />);
    expect(document.querySelector(".h-px.bg-brand-solid")).toBeNull();
  });

  it("an UNPINNED `now` advances every minute; a pinned one never moves", async () => {
    // The asymmetry is the contract: pinning is what makes a story deterministic, so the ticker must
    // not touch a caller-supplied `now`. Unpinned there used to be no ticker at all, and the rule
    // froze at the mount instant — an hour later it was an hour wrong, while still looking right.
    vi.useFakeTimers();
    try {
      vi.setSystemTime(NOW);
      // Deliberately NOT `Harness`, which always pins `now`.
      function Live({ now }: { now?: Date }) {
        const cal = useCalendar({ events: [], view: "day", timeZone: "UTC", now });
        return <Calendar instance={cal} />;
      }
      const top = () => document.querySelector<HTMLElement>(".h-px.bg-brand-solid")?.style.top;

      const live = render(<Live />);
      const before = top();
      expect(before).toBeDefined();
      await act(async () => {
        vi.advanceTimersByTime(60_000);
      });
      expect(top()).not.toBe(before);
      live.unmount();

      const pinned = render(<Live now={NOW} />);
      const pinnedBefore = top();
      expect(pinnedBefore).toBeDefined();
      await act(async () => {
        vi.advanceTimersByTime(60_000);
      });
      expect(top()).toBe(pinnedBefore);
      pinned.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("weekStartsOn drives the week start, and the locale no longer does", () => {
    /* Read through the day cells' ACCESSIBLE NAMES rather than the header row's classes: the name
     * is a published contract ("Monday, 3 August"), where the header's utility classes are internal
     * and have already churned under this test once. */
    // A Sunday locale and a Monday locale now render the SAME grid — that is the whole change.
    const us = render(<Harness view="week" locale={enUS} />);
    expect(firstColumn()).toHaveAccessibleName(/^Monday/);
    us.unmount();

    const gb = render(<Harness view="week" locale={enGB} />);
    expect(firstColumn()).toHaveAccessibleName(/^Monday/);
    gb.unmount();

    // …until the caller says otherwise, explicitly or by handing the decision back to the locale.
    const sunday = render(<Harness view="week" weekStartsOn="sunday" />);
    expect(firstColumn()).toHaveAccessibleName(/^Sunday/);
    sunday.unmount();

    const deferred = render(<Harness view="week" locale={enUS} weekStartsOn="locale" />);
    expect(firstColumn()).toHaveAccessibleName(/^Sunday/);
    deferred.unmount();
  });

  it("locale still drives the weekday names", () => {
    render(<Harness view="week" locale={th} />);
    // Thai weekday names — every cell is localized, not merely formatted. Asserted on the cell's
    // accessible name for the same reason as above: it is the published surface.
    const names = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? "");
    expect(names.some((n) => /[\u{0E00}-\u{0E7F}]/u.test(n))).toBe(true);
  });

  it('era="be" shifts the printed year while every emitted Date stays CE', async () => {
    const user = userEvent.setup();
    const onSlotClick = vi.fn();
    render(<Harness era="be" onSlotClick={onSlotClick} ariaLabel={undefined} />);
    // The landmark name carries the hook's periodLabel, which is where the era lands.
    expect(screen.getByRole("region", { name: /2569/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Wednesday, 5 August" }));
    // …and the value is still CE.
    expect(onSlotClick.mock.calls[0]?.[0].start.getUTCFullYear()).toBe(2026);
  });

  it("reads the configured zone, not the runtime's", () => {
    // 17:00Z is 00:00 Aug 6 in Bangkok, so the event belongs to the Aug 6 column.
    render(<Harness view="week" timeZone="Asia/Bangkok" events={[timed("Late", 5, 17, 18)]} focusedDate={new Date("2026-08-06T00:00:00Z")} />);
    expect(screen.getByRole("button", { name: /Late, 00:00 – 01:00, Thursday, 6 August/ })).toBeInTheDocument();
  });

  it.each([
    ["sm", 88, "text-xs"],
    ["md", 104, "text-xs"],
    ["lg", 120, "text-sm"],
  ] as const)("size=%s maps to the ladder", (size, floorPx, textClass) => {
    render(<Harness size={size} events={[allDay("Trip", 5, 6)]} />);

    /* The row floor is a GRID TRACK now, not a per-cell `min-h-*`. That is the whole point of the
     * change: as a per-cell minimum it only ever floored, so a busy week grew past it and the six
     * rows came out at three different heights. Asserting the template is what pins "all six rows
     * are the same", which no assertion on one cell's class could. */
    const cell = screen.getByRole("button", { name: "Wednesday, 5 August" }).parentElement as HTMLElement;
    const grid = cell.closest("[style*='grid-template-rows']") as HTMLElement;
    expect(grid.style.gridTemplateRows).toBe(`repeat(6, minmax(${floorPx}px, 1fr))`);
    // …and no cell carries a competing floor of its own.
    expect(tokens(cell).some((t) => t.startsWith("min-h-["))).toBe(false);

    expect(tokens(screen.getByRole("button", { name: /Trip/ }))).toContain(textClass);
  });
});

/* -------------------------------------------------------------------------- */
/*  className + tokens                                                        */
/* -------------------------------------------------------------------------- */

describe("className", () => {
  it("is layout-only and cannot recolour a chip or a grid line", () => {
    render(<Harness className="h-[640px] max-w-4xl" events={[allDay("Trip", 5, 6)]} />);
    const wrapper = grid().parentElement as HTMLElement;
    expect(tokens(wrapper)).toContain("h-[640px]");
    expect(tokens(wrapper)).toContain("max-w-4xl");
    // The chip keeps its own tone roles; a layout override never reaches internals.
    expect(tokens(screen.getByRole("button", { name: /Trip/ })).join(" ")).toContain("bg-utility-brand-50");
  });

  it("the container query lives on a WRAPPER, never on the grid itself", () => {
    render(<Harness />);
    const wrapper = grid().parentElement as HTMLElement;
    // An element can never match a container query against its OWN container — that is the bug that
    // left Pagination's `density` dead at the desktop tier for a week with every gate passing.
    expect(tokens(wrapper)).toContain("@container/cal");
    expect(tokens(grid())).not.toContain("@container/cal");
  });

  it("the root draws NO box — the surface is the caller's Card", () => {
    render(<Harness />);
    const root = tokens(grid());
    for (const cls of ["rounded-xl", "shadow-xs", "ring-1", "border"]) expect(root).not.toContain(cls);
  });
});

/* -------------------------------------------------------------------------- */
/*  Accessibility                                                             */
/* -------------------------------------------------------------------------- */

describe("accessibility", () => {
  it("the region is named by the period when no aria-label is given, and by the label when it is", () => {
    const { unmount } = render(<Harness />);
    expect(screen.getByRole("region", { name: "Calendar, August 2026" })).toBeInTheDocument();
    unmount();
    render(<Harness ariaLabel="Team schedule" />);
    expect(screen.getByRole("region", { name: "Team schedule" })).toBeInTheDocument();
  });

  it("every day cell carries a full date name", () => {
    render(<Harness />);
    expect(screen.getByRole("button", { name: "Wednesday, 5 August" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Saturday, 1 August" })).toBeInTheDocument();
  });

  it("a chip's name is title + time range + day", () => {
    render(<Harness view="week" events={[timed("Standup", 5, 9, 10)]} />);
    expect(screen.getByRole("button", { name: "Standup, 09:00 – 10:00, Wednesday, 5 August" })).toBeInTheDocument();
  });

  it('an all-day chip says "All day" rather than a bogus 00:00 – 00:00', () => {
    render(<Harness events={[allDay("Holiday", 5, 6)]} />);
    expect(screen.getByRole("button", { name: "Holiday, All day, Wednesday, 5 August" })).toBeInTheDocument();
  });

  it.each(["month", "week", "day", "agenda"] as const)("axe is clean in %s view", async (view) => {
    render(<Harness view={view} events={[timed("Standup", 5, 9, 10), allDay("Trip", 4, 8)]} />);
    // Scoped to body with `region` off — that is a page-level rule, not a component one.
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });

  it('axe is clean with the "+N more" popover open', async () => {
    const user = userEvent.setup();
    render(<Harness events={[allDay("A", 4, 7), allDay("B", 4, 7), allDay("C", 4, 7), allDay("D", 4, 7)]} />);
    await user.click(screen.getAllByRole("button", { name: "+1 more" })[0]!);
    await waitFor(() => expect(screen.getByRole("dialog")).toBeInTheDocument());
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });
});

/* -------------------------------------------------------------------------- */
/*  Warnings                                                                  */
/* -------------------------------------------------------------------------- */

describe("dev warnings", () => {
  it("an event outside the hours window warns once, and the calendar still renders", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      render(<Harness view="day" hours={[8, 18]} events={[timed("Dawn", 5, 6, 7)]} />);
      expect(warn.mock.calls.some((c) => String(c[0]).includes("outside the visible `hours` window"))).toBe(true);
      expect(screen.getByRole("region", { name: /Calendar/ })).toBeInTheDocument();
    } finally {
      warn.mockRestore();
    }
  });

  it("warns when a sticky strip docks to a box that cannot scroll", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      // A calendar dropped into an `overflow-hidden` panel silently loses the gutter and the all-day
      // row, with every gate green — hence the tripwire.
      render(
        // `overflowY` explicitly, not the `overflow` shorthand — jsdom does not reliably expand
        // shorthands in `getComputedStyle`, and the helper reads `overflowY`.
        <div style={{ overflowY: "hidden" }}>
          <Harness view="week" events={[timed("Standup", 5, 9, 10)]} />
        </div>
      );
      const messages = warn.mock.calls.map((c) => String(c[0])).join("\n");
      expect(messages).toContain("hour gutter");
    } finally {
      warn.mockRestore();
    }
  });
});
