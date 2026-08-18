/**
 * The locale layer, proved at the components — the date twin of `labels.integration.test.tsx`, and
 * written in the same two-assertion shape for the same reason.
 *
 * `src/lib/locale.ts` shipped with no test file at all. It states its own contract twice over:
 *
 * > Resolution is `prop ?? provider ?? the shipped default`, which is why the components' default
 * > PARAMETERS had to go: `locale = enUS` fires on `undefined` and would shadow the provider
 * > entirely.
 *
 * Four of the five date components quoted that rule in a comment and then broke it for exactly one
 * field. `locale` and `era` were converted; **`weekStartsOn` was not** — `DatePicker`,
 * `DateRangePicker`, `DateCalendar` and `DateRangeCalendar` each kept
 * `weekStartsOn = DEFAULT_WEEK_START` in the destructure, which fires on `undefined`, which is what
 * an unset prop is. So `<JenosizeUIProvider weekStartsOn="sunday">` reached `useCalendar` and
 * nothing else, silently.
 *
 * That is the shape of bug a per-field table finds and a per-component test does not: all four files
 * already had a PASSING `weekStartsOn` test, because every one of them passed the prop directly.
 * Nothing anywhere asserted the field arriving through the context.
 *
 * Hence the axis of this file is the FIELD, not the component. Each is asserted three ways — the
 * shipped default with no provider (the guarantee the committed pixel baselines rest on), the
 * provider beating that default, and an explicit prop beating the provider.
 */

import { render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { enUS, th } from "date-fns/locale";
import * as React from "react";
import { describe, expect, it } from "vitest";

import { Calendar } from "../components/calendar/Calendar";
import { useCalendar } from "../components/calendar/use-calendar";
import { DateCalendar } from "../components/date-calendar/DateCalendar";
import { DateRangeCalendar } from "../components/date-calendar/DateRangeCalendar";
import { DatePicker } from "../components/date-picker/DatePicker";
import { DateRangePicker } from "../components/date-picker/DateRangePicker";
import { JenosizeUIProvider } from "../provider/Provider";

import type { WeekStart } from "./date";
import type { JenosizeUIProviderProps } from "../provider/Provider";

/** August 2026 — fixed, so nothing in this file reads the wall clock. */
const AUG = new Date(2026, 7, 1);
const DAY = new Date(2026, 7, 12);

/* All FOUR date fields. `timeZone` was missing from this alias, which is the same omission the file
 * itself had: the header promised each field three ways and this type could not even express the
 * fourth. `tsc` is the only layer that caught it — vitest does not typecheck, so the suite was green
 * while the type was wrong. */
type AppConfig = Pick<JenosizeUIProviderProps, "locale" | "timeZone" | "era" | "weekStartsOn">;

function withApp(app: AppConfig, ui: React.ReactElement) {
  return render(<JenosizeUIProvider {...app}>{ui}</JenosizeUIProvider>);
}

/** rdp marks the `<thead>` `aria-hidden` (every day button's own name already carries its weekday),
 *  so the headers are read as elements rather than by role. Same helper as `DateCalendar.test.tsx`. */
function weekdayHeaders(): (string | null)[] {
  return [...document.querySelectorAll("thead th")].map((h) => h.textContent);
}

/* ────────────────────────────────────────────────────────────────────────────────── weekStartsOn */

interface WeekGrid {
  name: string;
  /** `weekStartsOn` is threaded rather than fixed so one table can assert all three tiers. */
  render: (props: { weekStartsOn?: WeekStart }) => React.ReactElement;
  /** A picker keeps its grid in a popover, so there is no `thead` until the trigger is pressed —
   *  that indirection is part of why the bug survived. */
  open?: boolean;
}

/** The four rdp-backed grids: exactly the four that shadowed the provider. `Calendar` draws its own
 *  header and is asserted separately, below. */
const WEEK_GRIDS: readonly WeekGrid[] = [
  { name: "DateCalendar", render: (p) => <DateCalendar defaultMonth={AUG} {...p} /> },
  { name: "DateRangeCalendar", render: (p) => <DateRangeCalendar defaultMonth={AUG} {...p} /> },
  { name: "DatePicker", render: (p) => <DatePicker label="Start" defaultMonth={AUG} {...p} />, open: true },
  { name: "DateRangePicker", render: (p) => <DateRangePicker label="Trip" defaultMonth={AUG} {...p} />, open: true },
];

async function firstColumn(open: boolean | undefined): Promise<string | null> {
  if (open) {
    const user = userEvent.setup();
    await user.click(screen.getAllByRole("button")[0] as HTMLElement);
  }
  return weekdayHeaders()[0] ?? null;
}

describe("weekStartsOn — prop ?? provider ?? Monday", () => {
  it.each(WEEK_GRIDS)("$name starts on Monday with no provider", async ({ render: renderUi, open }) => {
    render(renderUi({}));
    // The byte-identical shipped default: Monday in EVERY locale, deliberately (`src/lib/date.ts`
    // records why). This is the assertion that keeps every committed baseline valid.
    expect(await firstColumn(open)).toBe("Mo");
  });

  it.each(WEEK_GRIDS)("$name follows the provider's weekStartsOn", async ({ render: renderUi, open }) => {
    // The case all four failed. No `weekStartsOn` anywhere on the element, so the context is the
    // only route to Sunday.
    withApp({ weekStartsOn: "sunday" }, renderUi({}));
    expect(await firstColumn(open)).toBe("Su");
  });

  it.each(WEEK_GRIDS)("$name lets an explicit prop outrank the provider", async ({ render: renderUi, open }) => {
    withApp({ weekStartsOn: "sunday" }, renderUi({ weekStartsOn: "monday" }));
    expect(await firstColumn(open)).toBe("Mo");
  });
});

/** `Calendar` is the control: `use-calendar.ts` resolved this field correctly all along. It draws
 *  its own weekday strip from the first row's days rather than an rdp `<thead>`, so it gets its own
 *  reader — and keeping it in the file is the point, because it is the diff that shows the other
 *  four what they should have looked like. */
function CalendarHarness(props: { weekStartsOn?: WeekStart }) {
  const instance = useCalendar({ events: [], defaultView: "month", defaultFocusedDate: AUG, now: DAY, ...props });
  return <Calendar instance={instance} />;
}

function calendarFirstColumn(): string | null {
  return document.querySelector(".grid-cols-7 > div")?.textContent ?? null;
}

describe("weekStartsOn — Calendar, the one that already worked", () => {
  it("starts on Monday with no provider", () => {
    render(<CalendarHarness />);
    expect(calendarFirstColumn()).toBe("Mo");
  });

  it("follows the provider", () => {
    withApp({ weekStartsOn: "sunday" }, <CalendarHarness />);
    expect(calendarFirstColumn()).toBe("Su");
  });

  it("lets an explicit prop outrank the provider", () => {
    withApp({ weekStartsOn: "sunday" }, <CalendarHarness weekStartsOn="monday" />);
    expect(calendarFirstColumn()).toBe("Mo");
  });
});

/* ─────────────────────────────────────────────────────────────────────────────────── locale, era */

describe("locale — prop ?? provider ?? enUS", () => {
  it("renders English weekday names and caption with no provider", () => {
    render(<DateCalendar defaultMonth={AUG} />);
    expect(weekdayHeaders()[0]).toBe("Mo");
    expect(screen.getByRole("grid", { name: /August 2026/ })).toBeTruthy();
  });

  it("the provider's locale supplies the caption and the weekday names", () => {
    withApp({ locale: th }, <DateCalendar defaultMonth={AUG} />);
    // จ. = Monday. The locale changed the LANGUAGE and the week start stayed the house default —
    // two questions, and this asserts they stayed separate even though CLDR puts `th` on Sunday.
    expect(weekdayHeaders()[0]).toBe("จ.");
    expect(screen.getByRole("grid", { name: /สิงหาคม 2026/ })).toBeTruthy();
  });

  it("an UNSET prop falls through to the provider", () => {
    withApp({ locale: th }, <DateCalendar defaultMonth={AUG} locale={undefined} />);
    // `undefined` is an UNSET prop, so it must fall through to the provider rather than reset to
    // enUS — the exact distinction a default parameter destroys.
    expect(weekdayHeaders()[0]).toBe("จ.");
  });

  /* Renamed from "an explicit locale outranks the provider", which is what it CLAIMED and the
   * opposite of what it asserted: it passed `locale={undefined}` and then checked that the PROVIDER
   * won. So the top tier of `prop ?? provider ?? default` was named three ways in this file's header
   * and tested at none of them. This is that missing case. */
  it("an explicit locale outranks the provider", () => {
    withApp({ locale: th }, <DateCalendar defaultMonth={AUG} locale={enUS} />);
    expect(weekdayHeaders()[0]).toBe("Mo");
  });
});

describe("era — prop ?? provider ?? ce", () => {
  it("prints the Gregorian year with no provider", () => {
    render(<DateCalendar defaultMonth={AUG} />);
    expect(screen.getByRole("grid", { name: /2026/ })).toBeTruthy();
  });

  it("the provider's era shifts only the PRINTED year", () => {
    withApp({ era: "be", locale: th }, <DateCalendar defaultMonth={AUG} value={DAY} />);
    // 2026 + 543. The held value is still a CE Date — era is a display decision, and this keeps it
    // one.
    expect(screen.getByRole("grid", { name: /2569/ })).toBeTruthy();
  });

  it("reaches a DatePicker's closed trigger, which formats without ever being opened", () => {
    withApp({ era: "be", locale: th }, <DatePicker label="วันเกิด" value={DAY} format="d MMMM yyyy" />);
    expect(screen.getByText(/2569/)).toBeTruthy();
  });
});

/* ────────────────────────────────────────────────────────────────────────────────────── timeZone */

/**
 * The fourth field, and the one this file's header promised and did not deliver: it claimed "each is
 * asserted three ways" while `timeZone` had no test at all.
 *
 * It is asserted through `useCalendar` alone, deliberately. `timeZone` has exactly ONE consumer —
 * `use-calendar.ts` — and that is correct rather than an oversight: the pickers and `DateInput` hold
 * CALENDAR DATES (a plain y-m-d), which have no instant and therefore no zone to convert into. Only
 * a calendar holds `Event.start`, which IS an instant. (`Provider.tsx` claimed six components default
 * this field; that sentence was the thing that was wrong, and it is now corrected.)
 */
describe("timeZone — prop ?? provider ?? the runtime zone", () => {
  /** 20:00 UTC on Aug 5 is 03:00 on Aug **6** in Bangkok (UTC+7) — one instant, two calendar days. */
  const EVENING_UTC = new Date("2026-08-05T20:00:00Z");
  const EVENT = { id: "e1", title: "Standup", start: EVENING_UTC, end: new Date("2026-08-05T21:00:00Z") };

  /**
   * Zones picked to DIFFER from the runner's, and this is load-bearing rather than fussy.
   *
   * The first cut of these tests hard-coded `"Asia/Bangkok"` as the provider's zone — and this
   * machine IS in Asia/Bangkok, so when the cascade was mutated to ignore the provider entirely
   * (`resolveTimeZone(timeZoneProp)`, the exact shape of the `weekStartsOn` bug this file exists for)
   * the fallback returned the local zone, which equalled the expected value, and the test PASSED. It
   * was a test that could not fail, in the file whose whole subject is a cascade that silently did
   * not happen. Deriving the zones from the runtime is what makes "the provider won" distinguishable
   * from "the provider was ignored and the local zone happened to agree".
   */
  const LOCAL = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  const FOREIGN = LOCAL === "America/New_York" ? "Asia/Tokyo" : "America/New_York";
  const OTHER = LOCAL === "Europe/Lisbon" ? "Pacific/Auckland" : "Europe/Lisbon";

  function zoneOf(app: AppConfig, timeZone?: string) {
    const { result } = renderHook(() => useCalendar({ events: [EVENT], timeZone }), {
      wrapper: ({ children }) => <JenosizeUIProvider {...app}>{children}</JenosizeUIProvider>,
    });
    return result.current.config.timeZone;
  }

  /** Which day keys the day-view layout filed the event under, under a given app config. */
  function daysWithEvents(app: AppConfig) {
    const { result } = renderHook(() => useCalendar({ events: [EVENT], view: "day", defaultFocusedDate: EVENING_UTC }), {
      wrapper: ({ children }) => <JenosizeUIProvider {...app}>{children}</JenosizeUIProvider>,
    });
    /* A plain loop, not `[...map.entries()].filter(…)` and not `map.entries().filter(…)`: the first
     * trips `unicorn/prefer-iterator-to-array` and the second does not typecheck, because Node 22 has
     * the iterator helpers but this project's TS lib target does not declare them. */
    const days: string[] = [];
    for (const [key, list] of result.current.layout.timed) if (list.length > 0) days.push(key);
    return days;
  }

  it("falls back to the runtime zone with no provider", () => {
    /* The contract is "the runtime's zone", not a hard-coded one — so this compares against the
     * runtime rather than a literal. It would not catch a default hard-coded to the value the runner
     * happens to use, which is why the two tiers below are the ones carrying the weight. */
    expect(zoneOf({})).toBe(new Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it("follows the provider", () => {
    expect(FOREIGN).not.toBe(LOCAL); // the guard that keeps the assertion below meaningful
    expect(zoneOf({ timeZone: FOREIGN })).toBe(FOREIGN);
  });

  it("lets an explicit prop outrank the provider", () => {
    expect(OTHER).not.toBe(LOCAL);
    expect(zoneOf({ timeZone: FOREIGN }, OTHER)).toBe(OTHER);
  });

  it("groups an event into the day it falls on IN THE PROVIDER'S ZONE", () => {
    /* The assertion that makes the three above more than a getter readout. The grid has to be
     * computed in the CONFIGURED zone, not the runtime's: this instant is Aug 5 in UTC and Aug 6 in
     * Bangkok, so a provider zone that reached `config` but not the layout would file the event one
     * day out — visibly, and only for users in a zone that disagrees with the server's.
     *
     * These two zones stay hard-coded, unlike the cascade tests above, and for a reason that does not
     * apply there: the assertion is that the two DISAGREE WITH EACH OTHER, so whichever one the runner
     * happens to sit in, the other still has to be converted. There is no vacuous pass available. */
    expect(daysWithEvents({ timeZone: "UTC" })).toEqual(["2026-08-05"]);
    expect(daysWithEvents({ timeZone: "Asia/Bangkok" })).toEqual(["2026-08-06"]);
  });
});

/* ─────────────────────────────────────────────────────────────────────────────────────── nesting */

describe("nesting", () => {
  it("an inner provider overrides one field and inherits the rest", () => {
    render(
      <JenosizeUIProvider locale={th} era="be">
        <JenosizeUIProvider era="ce">
          <DateCalendar defaultMonth={AUG} value={DAY} />
        </JenosizeUIProvider>
      </JenosizeUIProvider>
    );
    // `era` came from the inner provider, `locale` from the outer: the locale block merges per
    // FIELD, so a subtree that changes one date setting does not blank the other three.
    expect(screen.getByRole("grid", { name: /สิงหาคม 2026/ })).toBeTruthy();
    expect(screen.queryByRole("grid", { name: /2569/ })).toBeNull();
  });
});
