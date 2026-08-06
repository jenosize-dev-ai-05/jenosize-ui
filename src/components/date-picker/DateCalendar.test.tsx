import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { th } from "date-fns/locale";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { DateCalendar } from "./DateCalendar";
import { DateRangeCalendar } from "./DateRangeCalendar";

/* ────────────────────────────────────────────────────────────────────────────────────────────────
 * Both grids live in one file: they share this harness, and a range regression is usually a
 * single-date regression wearing a second month.
 *
 * Days are addressed by their `data-day="YYYY-MM-DD"` cell attribute rather than by their visible
 * numeral, because "5" appears twice in a `fixedWeeks` grid (August's 5th and the outside-day 5th of
 * the neighbouring month). The attribute is the engine's own local-calendar key, so it is also
 * timezone-independent.
 * ──────────────────────────────────────────────────────────────────────────────────────────────── */

const AUG = new Date(2026, 7, 1);

/** The `<td>` for a day, or `null`. */
const cell = (day: string) => document.querySelector<HTMLElement>(`[data-day="${CSS.escape(day)}"]`);
/** The day BUTTON — what a user clicks. */
const dayButton = (day: string) => cell(day)?.querySelector("button") ?? null;
/** Class tokens of a day cell, split on whitespace: a TOKEN match, never `toContain`. `"py-2"` is a
 *  substring of `"py-2.5"`, which has both passed wrong and failed right in this codebase before. */
const tokens = (el: Element | null) => (el?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DateCalendar — the month", () => {
  it("renders the current month when nothing is selected", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 5, 12));
    render(<DateCalendar />);
    expect(screen.getByRole("grid", { name: "August 2026" })).toBeTruthy();
  });

  it("`defaultMonth` overrides it", () => {
    render(<DateCalendar defaultMonth={new Date(2026, 0, 1)} />);
    expect(screen.getByRole("grid", { name: "January 2026" })).toBeTruthy();
  });

  it("a controlled `value` renders `aria-selected` on the right cell — and only that one", () => {
    render(<DateCalendar defaultMonth={AUG} value={new Date(2026, 7, 5)} />);
    expect(cell("2026-08-05")?.dataset.selected).toBe("true");
    expect(cell("2026-08-06")?.dataset.selected).toBeUndefined();
  });

  it("ignores internal state while controlled — the caller drives", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateCalendar defaultMonth={AUG} value={new Date(2026, 7, 5)} onValueChange={onValueChange} />);
    await user.click(dayButton("2026-08-12")!);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    // The 5th is still the selected cell: nothing moved without the caller.
    expect(cell("2026-08-05")?.dataset.selected).toBe("true");
    expect(cell("2026-08-12")?.dataset.selected).toBeUndefined();
  });

  it("navigates with the prev/next arrows", async () => {
    const user = userEvent.setup();
    render(<DateCalendar defaultMonth={AUG} />);
    await user.click(screen.getByLabelText(/next month/i));
    expect(screen.getByRole("grid", { name: "September 2026" })).toBeTruthy();
    await user.click(screen.getByLabelText(/previous month/i));
    expect(screen.getByRole("grid", { name: "August 2026" })).toBeTruthy();
  });
});

describe("DateCalendar — selection", () => {
  it("clicking a day emits a LOCAL-MIDNIGHT Date", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateCalendar defaultMonth={AUG} onValueChange={onValueChange} />);
    await user.click(dayButton("2026-08-05")!);

    const emitted = onValueChange.mock.calls[0]?.[0] as Date;
    expect([emitted.getFullYear(), emitted.getMonth(), emitted.getDate()]).toEqual([2026, 7, 5]);
    // The whole `toISOString()` ban in one assertion: local midnight, in whichever zone this runs.
    expect(emitted.getHours()).toBe(0);
    expect(emitted.getMinutes()).toBe(0);
  });

  it("clicking the SELECTED day clears it to null", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateCalendar defaultMonth={AUG} defaultValue={new Date(2026, 7, 5)} onValueChange={onValueChange} />);
    await user.click(dayButton("2026-08-05")!);
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(cell("2026-08-05")?.dataset.selected).toBeUndefined();
  });

  it("normalizes a `value` that arrived with a clock, so the grid and the value agree", () => {
    // A server timestamp is the usual source. Without normalizing, `isSameDay` highlighting and any
    // downstream `format(d, "yyyy-MM-dd")` can land on different days.
    render(<DateCalendar defaultMonth={AUG} value={new Date(2026, 7, 5, 23, 59)} />);
    expect(cell("2026-08-05")?.dataset.selected).toBe("true");
  });
});

describe("DateCalendar — bounds", () => {
  it("`min`/`max` disable out-of-range days AND stop navigation at the boundary month", async () => {
    // BOTH halves, in one test on purpose: `startMonth`/`endMonth` bound navigation while the
    // `disabled` matcher bounds selection, and a test that checks only one lets the other regress
    // silently — a user could then reach a month where every day is dead, or pick a day in a month
    // they can still see.
    render(<DateCalendar defaultMonth={AUG} min={new Date(2026, 7, 3)} max={new Date(2026, 7, 20)} />);

    expect(dayButton("2026-08-02")?.hasAttribute("disabled")).toBe(true);
    expect(dayButton("2026-08-03")?.hasAttribute("disabled")).toBe(false);
    expect(dayButton("2026-08-20")?.hasAttribute("disabled")).toBe(false);
    expect(dayButton("2026-08-21")?.hasAttribute("disabled")).toBe(true);

    expect(screen.getByLabelText(/previous month/i).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByLabelText(/next month/i).getAttribute("aria-disabled")).toBe("true");
  });

  it("a bounded month's arrow stays reachable when only ONE side is bounded", () => {
    render(<DateCalendar defaultMonth={AUG} min={new Date(2026, 7, 3)} />);
    expect(screen.getByLabelText(/previous month/i).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByLabelText(/next month/i).getAttribute("aria-disabled")).toBeNull();
  });

  it("`disabledDates` as an ARRAY of blackout days", () => {
    render(<DateCalendar defaultMonth={AUG} disabledDates={[new Date(2026, 7, 10), new Date(2026, 7, 11)]} />);
    expect(dayButton("2026-08-10")?.hasAttribute("disabled")).toBe(true);
    expect(dayButton("2026-08-11")?.hasAttribute("disabled")).toBe(true);
    expect(dayButton("2026-08-12")?.hasAttribute("disabled")).toBe(false);
  });

  it("`disabledDates` as a PREDICATE (weekends)", () => {
    render(<DateCalendar defaultMonth={AUG} disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6} />);
    // Aug 8 2026 is a Saturday, Aug 9 a Sunday, Aug 10 a Monday.
    expect(dayButton("2026-08-08")?.hasAttribute("disabled")).toBe(true);
    expect(dayButton("2026-08-09")?.hasAttribute("disabled")).toBe(true);
    expect(dayButton("2026-08-10")?.hasAttribute("disabled")).toBe(false);
  });

  it("a disabled day cannot be selected, and is NOT in the tab order", async () => {
    // Deliberately different from `Tabs`, where arrow keys deliberately LAND on a disabled tab. The
    // engine owns roving focus here: rdp puts the real `disabled` attribute on the button and its
    // `getNextFocus` recursion skips a disabled day outright. Matching Tabs would mean overriding
    // `DayButton` AND re-implementing the focus model — fighting the engine, not configuring it. So
    // the behaviour is asserted as it is, and the spec documents the divergence.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateCalendar defaultMonth={AUG} disabledDates={[new Date(2026, 7, 10)]} onValueChange={onValueChange} />);

    await user.click(dayButton("2026-08-10")!);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(dayButton("2026-08-10")?.getAttribute("tabindex")).toBe("-1");
  });

  it("shows a YEAR dropdown only when min/max span more than two years", () => {
    const { unmount } = render(<DateCalendar defaultMonth={AUG} min={new Date(2026, 0, 1)} max={new Date(2026, 11, 31)} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    unmount();

    // Over an unbounded range rdp would default the list to 100 years, so the threshold is the point.
    render(<DateCalendar defaultMonth={AUG} min={new Date(2020, 0, 1)} max={new Date(2030, 11, 31)} />);
    expect(screen.getAllByRole("combobox").length).toBeGreaterThan(0);
  });
});

/** The `<thead>` is `aria-hidden` (rdp's call — every day button's own name already carries its
 *  weekday), so the headers are read as elements rather than as `columnheader` roles. */
function weekdayHeaders() {
  return [...document.querySelectorAll("thead th")].map((h) => h.textContent);
}

describe("DateCalendar — locale and era", () => {
  it("`locale` supplies the weekday names — but NOT the week start", () => {
    render(<DateCalendar defaultMonth={AUG} locale={th} />);
    const headers = weekdayHeaders();
    expect(headers).toHaveLength(7);
    // จ. = Monday. The house default holds even though CLDR puts `th` on Sunday, because language
    // and layout are separate questions (`src/lib/date.ts`'s `WeekStart`).
    expect(headers[0]).toBe("จ.");
    expect(screen.getByRole("grid", { name: /สิงหาคม 2026/ })).toBeTruthy();
  });

  it('`weekStartsOn` moves the first column, and `"locale"` hands it back to the locale', () => {
    const { unmount } = render(<DateCalendar defaultMonth={AUG} weekStartsOn="sunday" />);
    expect(weekdayHeaders()[0]).toBe("Su");
    unmount();

    // enUS is a Sunday locale, so deferring to it reproduces the same column…
    const deferred = render(<DateCalendar defaultMonth={AUG} weekStartsOn="locale" />);
    expect(weekdayHeaders()[0]).toBe("Su");
    deferred.unmount();

    // …while the default does not.
    render(<DateCalendar defaultMonth={AUG} />);
    expect(weekdayHeaders()[0]).toBe("Mo");
  });

  it('`era="be"` prints the Buddhist year while `onValueChange` still emits CE', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateCalendar defaultMonth={AUG} era="be" onValueChange={onValueChange} />);

    expect(screen.getByRole("grid", { name: "August 2569" })).toBeTruthy();
    await user.click(dayButton("2026-08-05")!);
    expect((onValueChange.mock.calls[0]?.[0] as Date).getFullYear()).toBe(2026);
  });

  it('`era="be"` reaches a day\'s ACCESSIBLE NAME too, so the caption and the screen reader agree', () => {
    render(<DateCalendar defaultMonth={AUG} era="be" />);
    expect(dayButton("2026-08-05")?.getAttribute("aria-label")).toContain("2569");
  });

  it("`locale` + `era` compose", () => {
    render(<DateCalendar defaultMonth={AUG} locale={th} era="be" />);
    expect(screen.getByRole("grid", { name: "สิงหาคม 2569" })).toBeTruthy();
  });
});

describe("DateCalendar — appearance", () => {
  it.each([
    ["sm", "size-8"],
    ["md", "size-10"],
    ["lg", "size-11"],
  ] as const)("`size=%s` puts %s on the cell", (size, expected) => {
    render(<DateCalendar defaultMonth={AUG} size={size} />);
    expect(tokens(cell("2026-08-05"))).toContain(expected);
  });

  it("`className` is layout-only and cannot recolour a cell", () => {
    render(<DateCalendar defaultMonth={AUG} className="mt-4" value={new Date(2026, 7, 5)} />);
    expect(tokens(screen.getByRole("group"))).toContain("mt-4");
    // The className lands on the ROOT, so a day cell keeps exactly its own state classes.
    expect(tokens(cell("2026-08-05"))).not.toContain("mt-4");
  });

  it("draws NO box — the surface belongs to whoever places it", () => {
    render(<DateCalendar defaultMonth={AUG} />);
    const root = tokens(screen.getByRole("group"));
    for (const boxy of ["border", "rounded-xl", "shadow-lg", "p-4", "bg-primary_alt"]) {
      expect(root).not.toContain(boxy);
    }
  });

  it("today is marked, and the marker SURVIVES that day being selected", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 5, 12));
    const { unmount } = render(<DateCalendar defaultMonth={AUG} />);
    expect(cell("2026-08-05")?.dataset.today).toBe("true");
    // A brand dot and the weight — and NO fill of its own. The grid's two neutral washes are spent on
    // the hover and the range band; a third static one made today read as a permanently-hovered cell.
    const resting = tokens(cell("2026-08-05"));
    expect(resting).toContain("[--dot:var(--color-text-brand-secondary)]");
    expect(resting.some((t) => /^\[&.*\]:bg-/.test(t))).toBe(false);
    unmount();

    // The dot travels on `--dot`: `today` publishes it on the cell, `SELECTED_FILL` republishes it on
    // the button, and an own declaration beats an inherited one — so the dot goes white on the brand
    // chip rather than being hidden. Hiding it deleted the "and it is also today" marker outright.
    render(<DateCalendar defaultMonth={AUG} value={new Date(2026, 7, 5)} />);
    const cls = tokens(cell("2026-08-05"));
    expect(cls).toContain("[&>button]:after:bg-(color:--dot)");
    expect(cls).toContain("[&>button]:[--dot:var(--color-fg-white)]");
    expect(cls).not.toContain("[&>button]:after:hidden");
    // …and the numeral beside it is the on-brand one.
    expect(cls).toContain("[&>button]:text-fg-white");
  });
});

describe("DateRangeCalendar", () => {
  it("renders TWO months by default, with ONE pair of arrows spanning them", () => {
    render(<DateRangeCalendar defaultMonth={AUG} />);
    expect(screen.getAllByRole("grid").map((g) => g.getAttribute("aria-label"))).toEqual(["August 2026", "September 2026"]);
    expect(screen.getAllByLabelText(/month/i)).toHaveLength(2); // prev + next, not two per month
  });

  it("`months={1}` renders one grid", () => {
    render(<DateRangeCalendar defaultMonth={AUG} months={1} />);
    expect(screen.getAllByRole("grid")).toHaveLength(1);
  });

  it("the first click is HALF-OPEN, and the second extends", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangeCalendar defaultMonth={AUG} onValueChange={onValueChange} />);

    await user.click(dayButton("2026-08-05")!);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual({ start: new Date(2026, 7, 5), end: null });

    await user.click(dayButton("2026-08-09")!);
    expect(onValueChange.mock.calls[1]?.[0]).toEqual({ start: new Date(2026, 7, 5), end: new Date(2026, 7, 9) });
  });

  it("a second click BEFORE the start swaps the ends rather than inverting the range", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangeCalendar defaultMonth={AUG} onValueChange={onValueChange} />);

    await user.click(dayButton("2026-08-09")!);
    await user.click(dayButton("2026-08-05")!);
    expect(onValueChange.mock.calls[1]?.[0]).toEqual({ start: new Date(2026, 7, 5), end: new Date(2026, 7, 9) });
  });

  it("a THIRD click starts a new range instead of stretching the finished one", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangeCalendar defaultMonth={AUG} onValueChange={onValueChange} />);

    await user.click(dayButton("2026-08-05")!);
    await user.click(dayButton("2026-08-09")!);
    await user.click(dayButton("2026-08-20")!);
    expect(onValueChange.mock.calls[2]?.[0]).toEqual({ start: new Date(2026, 7, 20), end: null });
  });

  it("emits local-midnight Dates on both ends", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangeCalendar defaultMonth={AUG} onValueChange={onValueChange} />);
    await user.click(dayButton("2026-08-05")!);
    await user.click(dayButton("2026-08-09")!);

    const { start, end } = onValueChange.mock.calls[1]?.[0] as { start: Date; end: Date };
    expect(start.getHours()).toBe(0);
    expect(end.getHours()).toBe(0);
  });

  it("paints a continuous band: NEUTRAL middle, brand ends, and no competing fill on any cell", () => {
    render(<DateRangeCalendar defaultMonth={AUG} value={{ start: new Date(2026, 7, 5), end: new Date(2026, 7, 9) }} />);

    // The band is neutral and the brand belongs to the two ENDS alone — a purple band next to purple
    // endpoints left the only two days the user actually chose with nothing to stand out against.
    expect(tokens(cell("2026-08-05"))).toEqual(expect.arrayContaining(["rounded-l-lg", "bg-ghost-hover", "[&>button]:bg-brand-solid"]));
    expect(tokens(cell("2026-08-07"))).toEqual(expect.arrayContaining(["bg-ghost-hover", "[&>button]:hover:bg-selected"]));
    expect(tokens(cell("2026-08-09"))).toEqual(expect.arrayContaining(["rounded-r-lg", "bg-ghost-hover", "[&>button]:bg-brand-solid"]));
    // Nothing in the band is brand-tinted any more.
    expect(tokens(cell("2026-08-07"))).not.toContain("bg-brand-primary");

    // The reason `selected` is empty in range mode: rdp puts it on the range's cells TOO, and joins
    // its class strings without tailwind-merge — so a middle cell carrying both a brand fill and a
    // transparent override would be decided by Tailwind's emission order, not by our map.
    expect(tokens(cell("2026-08-07"))).not.toContain("[&>button]:bg-brand-solid");
  });

  it("paints the start day while the range is still HALF-OPEN", async () => {
    // The regression: rdp gates `range_start`/`range_end` on BOTH ends being set, and `range_middle`
    // on a `to` existing, so a half-open range emits no range class at all. A `selected` blanked for
    // the whole of range mode therefore left the day just clicked wearing nothing — the first click of
    // every range read as a no-op until the second one landed.
    const user = userEvent.setup();
    render(<DateRangeCalendar defaultMonth={AUG} />);
    await user.click(dayButton("2026-08-05")!);

    const start = tokens(cell("2026-08-05"));
    expect(start).toContain("[&>button]:bg-brand-solid");
    // …and it is the plain chip, not half a band: no range class exists yet to round one side only.
    expect(start).not.toContain("rounded-l-lg");
    expect(start).not.toContain("bg-ghost-hover");
    // No other cell is painted — `isSelected` on a half-open range matches the start day alone.
    expect(tokens(cell("2026-08-06"))).not.toContain("[&>button]:bg-brand-solid");
  });

  it("a single-day range takes BOTH end classes and renders one rounded square", async () => {
    const user = userEvent.setup();
    render(<DateRangeCalendar defaultMonth={AUG} />);
    await user.click(dayButton("2026-08-05")!);
    await user.click(dayButton("2026-08-05")!);

    const only = tokens(cell("2026-08-05"));
    expect(only).toEqual(expect.arrayContaining(["rounded-l-lg", "rounded-r-lg", "[&>button]:bg-brand-solid"]));
  });

  it("`minNights` counts NIGHTS — a 1-night range is accepted at minNights={1}", async () => {
    // The off-by-one this asserts explicitly: rdp's `min`/`max` are compared against
    // `differenceInCalendarDays`, which IS a night count even though its own TSDoc says "days". A
    // `+ 1` in the mapping would silently reject every legitimate shortest stay.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangeCalendar defaultMonth={AUG} minNights={1} onValueChange={onValueChange} />);

    await user.click(dayButton("2026-08-05")!);
    await user.click(dayButton("2026-08-06")!);
    expect(onValueChange.mock.calls[1]?.[0]).toEqual({ start: new Date(2026, 7, 5), end: new Date(2026, 7, 6) });
  });

  it("`minNights={2}` restarts the range from a too-close second click", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangeCalendar defaultMonth={AUG} minNights={2} onValueChange={onValueChange} />);

    await user.click(dayButton("2026-08-05")!);
    await user.click(dayButton("2026-08-06")!); // 1 night — too short
    expect(onValueChange.mock.calls[1]?.[0]).toEqual({ start: new Date(2026, 7, 6), end: null });

    await user.click(dayButton("2026-08-08")!); // 2 nights from the 6th — accepted
    expect(onValueChange.mock.calls[2]?.[0]).toEqual({ start: new Date(2026, 7, 6), end: new Date(2026, 7, 8) });
  });

  it("`maxNights` restarts the range from a too-far second click", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangeCalendar defaultMonth={AUG} maxNights={3} onValueChange={onValueChange} />);

    await user.click(dayButton("2026-08-05")!);
    await user.click(dayButton("2026-08-08")!); // exactly 3 nights — accepted
    expect(onValueChange.mock.calls[1]?.[0]).toEqual({ start: new Date(2026, 7, 5), end: new Date(2026, 7, 8) });

    await user.click(dayButton("2026-08-10")!); // a new range (the third click)
    await user.click(dayButton("2026-08-20")!); // 10 nights — too long
    expect(onValueChange.mock.calls[3]?.[0]).toEqual({ start: new Date(2026, 7, 20), end: null });
  });

  it("carries `min`/`max`/`disabledDates`/`locale`/`era` exactly as the single grid does", () => {
    render(<DateRangeCalendar defaultMonth={AUG} months={1} locale={th} era="be" min={new Date(2026, 7, 3)} disabledDates={[new Date(2026, 7, 10)]} />);
    expect(screen.getByRole("grid", { name: "สิงหาคม 2569" })).toBeTruthy();
    expect(dayButton("2026-08-02")?.hasAttribute("disabled")).toBe(true);
    expect(dayButton("2026-08-10")?.hasAttribute("disabled")).toBe(true);
  });
});

describe("a11y", () => {
  it("DateCalendar is axe-clean and its grid is named", async () => {
    const { container } = render(<DateCalendar defaultMonth={AUG} value={new Date(2026, 7, 5)} />);
    expect(await axe(container)).toHaveNoViolations();
    expect(screen.getByRole("grid", { name: "August 2026" })).toBeTruthy();
  });

  it("DateRangeCalendar is axe-clean with a range selected", async () => {
    const { container } = render(<DateRangeCalendar defaultMonth={AUG} value={{ start: new Date(2026, 7, 5), end: new Date(2026, 7, 9) }} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("a caller-supplied `aria-label` lands on a ROLE that can carry a name", async () => {
    // `aria-label` on a generic `<div>` is prohibited (axe `aria-prohibited-attr`) and dropped by AT,
    // so naming the grid means giving the root a role. This asserts both halves at once.
    const { container } = render(<DateCalendar defaultMonth={AUG} aria-label="Check-in date" />);
    expect(screen.getByRole("group", { name: "Check-in date" })).toBeTruthy();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("every day button has a full date in its accessible name", () => {
    render(<DateCalendar defaultMonth={AUG} />);
    expect(dayButton("2026-08-05")?.getAttribute("aria-label")).toBe("Wednesday, August 5th, 2026");
  });
});

describe("night bounds — the tripwire rdp does not have", () => {
  it.each([0, -1, 1.5] as const)("devWarns on minNights={%s}, which rdp would absorb silently", (bad) => {
    // `addToRange` guards its minimum with `min > 1`, so 0 and negatives disable the bound entirely and
    // a fraction can never be met by an integer day difference. A clamp would hide that; a warning
    // reports it.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<DateRangeCalendar defaultMonth={AUG} months={1} minNights={bad} />);
    expect(warn.mock.calls.flat().join(" ")).toContain("`minNights` must be a positive integer");
  });

  it("is silent on a real bound", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<DateRangeCalendar defaultMonth={AUG} months={1} minNights={2} maxNights={30} />);
    expect(warn).not.toHaveBeenCalled();
  });
});
