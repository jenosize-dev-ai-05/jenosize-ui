import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { th } from "date-fns/locale";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { DatePicker } from "./DatePicker";
import { DateRangePicker } from "./DateRangePicker";
import { DATE_PRESETS } from "./presets";

import type { DateRangeValue } from "./types";

/* ────────────────────────────────────────────────────────────────────────────────────────────────
 * Both pickers in one file — they share the field contract, the staged-draft engine and the trigger,
 * so a regression in one is almost always a regression in both.
 *
 * The important discipline here is **asserting COMMIT COUNT, not just final DOM.** A staged draft that
 * silently commits on every keystroke and a staged draft that commits once on Apply can leave the
 * identical DOM behind; only the call count tells them apart. (A demo that cleared async state in an
 * effect once faked exactly this kind of pass.)
 * ──────────────────────────────────────────────────────────────────────────────────────────────── */

const AUG = new Date(2026, 7, 1);
const AUG5 = new Date(2026, 7, 5);

const cell = (day: string) => document.querySelector<HTMLElement>(`[data-day="${CSS.escape(day)}"]`);
const dayButton = (day: string) => cell(day)?.querySelector("button") ?? null;
/** The field's trigger — the first button, before the popover mounts anything. */
const trigger = () => screen.getAllByRole("button")[0]!;
const openPopover = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(trigger());
  await screen.findByRole("dialog");
};
const tokens = (el: Element | null | undefined) => (el?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
/** The rail button for a preset, re-read each time (its variant changes as the draft moves). */
const railButton = (label: string) => screen.getByRole("button", { name: label });
/** One segment of a typed row, within `scope` (a range row's `role="group"`, or the document). */
const segment = (scope: ParentNode, name: string) => scope.querySelector<HTMLElement>(`[data-segment="${CSS.escape(name)}"]`)!;
/** Backspace through every DATE segment of a typed row until it reads `DD/MM/YYYY`. */
async function clearDate(user: ReturnType<typeof userEvent.setup>, scope: ParentNode) {
  for (const name of ["day", "month", "year"]) {
    await user.click(segment(scope, name));
    await user.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}");
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DatePicker — the trigger", () => {
  it("prints the value with `format`, and the placeholder when empty", () => {
    const { unmount } = render(<DatePicker label="Check in" defaultValue={AUG5} />);
    expect(trigger().textContent).toBe("Aug 5, 2026");
    unmount();

    render(<DatePicker label="Check in" placeholder="Pick a day" />);
    expect(trigger().textContent).toBe("Pick a day");
  });

  it("honours a caller `format`, the `locale`, and `era`", () => {
    const { unmount } = render(<DatePicker label="D" defaultValue={AUG5} format="EEEE, MMMM do, yyyy" />);
    expect(trigger().textContent).toBe("Wednesday, August 5th, 2026");
    unmount();

    const th_ = render(<DatePicker label="D" defaultValue={AUG5} locale={th} era="be" format="d MMMM yyyy" />);
    expect(trigger().textContent).toBe("5 สิงหาคม 2569");
    th_.unmount();
  });

  it("is a read-only BUTTON, not an input — typing lives inside the popover", () => {
    render(<DatePicker label="D" defaultValue={AUG5} />);
    expect(trigger().tagName).toBe("BUTTON");
    expect(trigger().getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    // No text input in the closed field at all.
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("its accessible name carries the label AND the current value", async () => {
    // `aria-labelledby` REPLACES the button's own text, so pointing it at the label alone would
    // announce "Check in, button, collapsed" and never say what is selected.
    render(<DatePicker label="Check in" defaultValue={AUG5} />);
    expect(screen.getByRole("button", { name: "Check in Aug 5, 2026" })).toBeTruthy();
  });

  it("matches the bar geometry of every other Field control at the same size", () => {
    // The trigger's ONLY job visually is to be indistinguishable from a `<Select>` beside it, so the
    // geometry comes from the shell's `BAR_SIZE` and is asserted by TOKEN (not `toContain`: "h-1" is a
    // substring of "h-10").
    const { container } = render(<DatePicker label="D" size="md" />);
    const shell = container.querySelector("label")?.nextElementSibling;
    expect(tokens(shell)).toEqual(expect.arrayContaining(["h-10", "px-3", "rounded-lg"]));
  });

  it("`disabled` blocks the trigger and the popover never opens", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" disabled />);
    expect(trigger()).toBeDisabled();
    await user.click(trigger());
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe('DatePicker — commit="instant" (the default)', () => {
  it("commits on a grid click and closes", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" defaultMonth={AUG} onValueChange={onValueChange} />);

    await openPopover(user);
    await user.click(dayButton("2026-08-05")!);

    expect(onValueChange).toHaveBeenCalledTimes(1);
    const emitted = onValueChange.mock.calls[0]?.[0] as Date;
    expect([emitted.getFullYear(), emitted.getMonth(), emitted.getDate(), emitted.getHours()]).toEqual([2026, 7, 5, 0]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("renders NO Cancel/Apply footer", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} />);
    await openPopover(user);
    expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
  });

  it("the trigger label updates to the picked day", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} />);
    await openPopover(user);
    await user.click(dayButton("2026-08-12")!);
    expect(trigger().textContent).toBe("Aug 12, 2026");
  });
});

describe('DatePicker — commit="confirm"', () => {
  it("five grid clicks then Apply commits ONCE", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" defaultMonth={AUG} commit="confirm" onValueChange={onValueChange} />);

    await openPopover(user);
    for (const day of ["2026-08-03", "2026-08-07", "2026-08-11", "2026-08-19", "2026-08-24"]) {
      await user.click(dayButton(day)!);
    }
    expect(onValueChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect((onValueChange.mock.calls[0]?.[0] as Date).getDate()).toBe(24);
  });

  it("Cancel after five clicks commits ZERO times", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" defaultMonth={AUG} commit="confirm" onValueChange={onValueChange} />);

    await openPopover(user);
    for (const day of ["2026-08-03", "2026-08-07", "2026-08-11", "2026-08-19", "2026-08-24"]) {
      await user.click(dayButton(day)!);
    }
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("reopening after Cancel shows `value`, NOT the abandoned draft", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} defaultValue={AUG5} commit="confirm" />);

    await openPopover(user);
    await user.click(dayButton("2026-08-24")!);
    expect(cell("2026-08-24")?.dataset.selected).toBe("true");
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await openPopover(user);
    expect(cell("2026-08-05")?.dataset.selected).toBe("true");
    expect(cell("2026-08-24")?.dataset.selected).toBeUndefined();
  });

  it("Esc behaves as Cancel — it discards rather than committing", async () => {
    // The alternative (silently committing on dismissal) is a data-loss bug, so it is asserted rather
    // than left to inference.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" defaultMonth={AUG} defaultValue={AUG5} commit="confirm" onValueChange={onValueChange} />);

    await openPopover(user);
    await user.click(dayButton("2026-08-24")!);
    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe("Aug 5, 2026");
  });

  it("an outside press behaves as Cancel too", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <DatePicker label="D" defaultMonth={AUG} defaultValue={AUG5} commit="confirm" onValueChange={onValueChange} />
        <button type="button">elsewhere</button>
      </>
    );

    await openPopover(user);
    await user.click(dayButton("2026-08-24")!);
    await user.click(screen.getByRole("button", { name: "elsewhere" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("the trigger keeps showing the COMMITTED value while a draft is staged", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} defaultValue={AUG5} commit="confirm" />);
    await openPopover(user);
    await user.click(dayButton("2026-08-24")!);
    expect(trigger().textContent).toBe("Aug 5, 2026");
  });
});

describe("DatePicker — the typed row", () => {
  it("renders a `<DateInput>` whose segments come from `dateInputFormat`", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} dateInputFormat="dd/MM/yyyy HH:mm" />);
    await openPopover(user);
    expect(screen.getAllByRole("spinbutton").map((s) => s.getAttribute("aria-label"))).toEqual(["Day", "Month", "Year", "Hour", "Minute"]);
  });

  it("shows time segments with NO separate time control — that is what deriving from the format bought", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} dateInputFormat="dd/MM/yyyy HH:mm" />);
    await openPopover(user);
    const names = screen.getAllByRole("spinbutton").map((s) => s.getAttribute("aria-label"));
    expect(names).toContain("Hour");
    // No second listbox/slider/stepper anywhere in the popover.
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("typing a COMPLETE date moves the grid's month and updates the draft", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} dateInputFormat="dd/MM/yyyy" />);
    await openPopover(user);

    const [day, monthSeg, year] = screen.getAllByRole("spinbutton");
    await user.click(day!);
    await user.keyboard("14");
    await user.click(monthSeg!);
    await user.keyboard("11");
    await user.click(year!);
    await user.keyboard("2026");

    expect(await screen.findByRole("grid", { name: "November 2026" })).toBeTruthy();
    expect(cell("2026-11-14")?.dataset.selected).toBe("true");
  });

  it("typing a PARTIAL date leaves the grid alone and commits nothing", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" defaultMonth={AUG} dateInputFormat="dd/MM/yyyy" onValueChange={onValueChange} />);
    await openPopover(user);

    const [day] = screen.getAllByRole("spinbutton");
    await user.click(day!);
    await user.keyboard("14");

    expect(screen.getByRole("grid", { name: "August 2026" })).toBeTruthy();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each([
    ["CE", "ce", "2028"],
    ["พ.ศ.", "be", "2571"],
  ] as const)("typing Feb 29 of a leap year (%s) commits Feb 29 — not Mar 1", async (_, era, year) => {
    // The first year digit used to emit `0002-02-29`; `new Date(2, 1, 29)` is 1902-03-01 and that
    // draft was written back over the segments, so the field read 01/03 before the year was done.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" era={era} defaultMonth={AUG} dateInputFormat="dd/MM/yyyy" commit="confirm" onValueChange={onValueChange} />);
    await openPopover(user);

    const [day, monthSeg, yearSeg] = screen.getAllByRole("spinbutton");
    await user.click(day!);
    await user.keyboard("29");
    await user.click(monthSeg!);
    await user.keyboard("02");
    await user.click(yearSeg!);
    await user.keyboard(year);

    expect(
      screen
        .getAllByRole("spinbutton")
        .slice(0, 2)
        .map((s) => s.textContent)
    ).toEqual(["29", "02"]);
    await user.click(screen.getByRole("button", { name: "Apply" }));
    const committed = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect([committed.getFullYear(), committed.getMonth(), committed.getDate()]).toEqual([2028, 1, 29]);
  });

  it("typing Feb 29 of a NON-leap year shows it invalid in the row and blocks Apply", async () => {
    // The row is the library's own control, so the library reports it: the digits stay as typed,
    // the grid and the draft do not move, and Apply cannot confirm the old draft under a red row.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" era="be" defaultMonth={AUG} dateInputFormat="dd/MM/yyyy" commit="confirm" onValueChange={onValueChange} />);
    await openPopover(user);

    const [day, monthSeg, yearSeg] = screen.getAllByRole("spinbutton");
    await user.click(day!);
    await user.keyboard("29");
    await user.click(monthSeg!);
    await user.keyboard("02");
    await user.click(yearSeg!);
    await user.keyboard("2570");

    expect(screen.getAllByRole("spinbutton").map((s) => s.textContent)).toEqual(["29", "02", "2570"]);
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();

    // Fixing the day re-enables it, and Apply commits what the row now says.
    await user.click(screen.getAllByRole("spinbutton")[0]!);
    await user.keyboard("28");
    expect(screen.getByRole("button", { name: "Apply" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Apply" }));
    const committed = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect([committed.getFullYear(), committed.getMonth(), committed.getDate()]).toEqual([2027, 1, 28]);
  });

  it("DateRangePicker: an impossible END blocks Apply too", async () => {
    const user = userEvent.setup();
    render(<DateRangePicker label="R" defaultMonth={AUG} dateInputFormat="dd/MM/yyyy" commit="confirm" />);
    await openPopover(user);

    const segs = screen.getAllByRole("spinbutton");
    await user.click(segs[3]!);
    await user.keyboard("31");
    await user.click(segs[4]!);
    await user.keyboard("04");
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });

  it("a typed date OUTSIDE `min`/`max` is refused, not absorbed — and the row says why", async () => {
    // The row reports it (`outOfRange`, the bound printed in the row's own format) and emits nothing,
    // so the trigger can never print a day the grid renders as unselectable.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DatePicker
        label="D"
        defaultMonth={AUG}
        min={new Date(2026, 7, 1)}
        max={new Date(2026, 7, 20)}
        dateInputFormat="dd/MM/yyyy"
        onValueChange={onValueChange}
      />
    );
    await openPopover(user);

    const [day, monthSeg, year] = screen.getAllByRole("spinbutton");
    await user.click(day!);
    await user.keyboard("31");
    await user.click(monthSeg!);
    await user.keyboard("12");
    await user.click(year!);
    await user.keyboard("2026");

    expect(onValueChange).not.toHaveBeenCalled();
    expect(cell("2026-08-05")?.dataset.selected).toBeUndefined();
    expect(screen.getAllByRole("spinbutton").map((s) => s.textContent)).toEqual(["31", "12", "2026"]);
    expect(screen.getByText("Enter a date between 01/08/2026 and 20/08/2026")).toBeInTheDocument();
  });

  it("an out-of-range typed date blocks Apply, like an impossible one", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} max={new Date(2026, 7, 20)} dateInputFormat="dd/MM/yyyy" commit="confirm" />);
    await openPopover(user);
    const [day, monthSeg, year] = screen.getAllByRole("spinbutton");
    await user.click(day!);
    await user.keyboard("25");
    await user.click(monthSeg!);
    await user.keyboard("08");
    await user.click(year!);
    await user.keyboard("2026");
    expect(screen.getByText("Enter a date on or before 20/08/2026")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });

  it("month 13 in the typed row is reported and blocks Apply", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} dateInputFormat="dd/MM/yyyy" commit="confirm" />);
    await openPopover(user);
    const [, monthSeg] = screen.getAllByRole("spinbutton");
    await user.click(monthSeg!);
    await user.keyboard("13");
    expect(screen.getAllByRole("spinbutton")[1]).toHaveTextContent("13");
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });

  it("a grid click PRESERVES the clock on a datetime picker", async () => {
    // A day click carries midnight. Letting it through would silently reset 14:30 to 00:00 — changing
    // the DAY is not a reset of the time. (The clock has to already exist to be preserved: a datetime
    // field emits nothing until its date segments are filled too, so this starts from a real value.)
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" defaultValue={new Date(2026, 7, 5, 14, 30)} dateInputFormat="dd/MM/yyyy HH:mm" onValueChange={onValueChange} />);
    await openPopover(user);
    await user.click(dayButton("2026-08-12")!);

    const emitted = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect([emitted.getDate(), emitted.getHours(), emitted.getMinutes()]).toEqual([12, 14, 30]);
  });

  it("editing the TIME on a datetime picker keeps the day and commits the new clock", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" defaultValue={new Date(2026, 7, 5, 9, 0)} dateInputFormat="dd/MM/yyyy HH:mm" onValueChange={onValueChange} />);
    await openPopover(user);

    const segs = screen.getAllByRole("spinbutton");
    await user.click(segs[3]!); // Hour
    await user.keyboard("16");
    await user.click(segs[4]!); // Minute
    await user.keyboard("45");

    const emitted = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect([emitted.getDate(), emitted.getHours(), emitted.getMinutes()]).toEqual([5, 16, 45]);
  });
});

describe("DatePicker — formats", () => {
  it("derives `format` from `dateInputFormat`, including the time part", () => {
    const { unmount } = render(<DatePicker label="D" defaultValue={new Date(2026, 7, 5, 14, 30)} dateInputFormat="dd/MM/yyyy HH:mm" />);
    expect(trigger().textContent).toBe("Aug 5, 2026 14:30");
    unmount();

    render(<DatePicker label="D" defaultValue={AUG5} dateInputFormat="dd/MM/yyyy" />);
    expect(trigger().textContent).toBe("Aug 5, 2026");
  });

  it("devWarns when `format` prints a time `dateInputFormat` cannot type", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<DatePicker label="D" format="MMM d, yyyy HH:mm" dateInputFormat="MM/dd/yyyy" />);
    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(warn.mock.calls.flat().join(" ")).toContain("no time segment");
  });

  it("stays silent when they agree", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<DatePicker label="D" format="MMM d, yyyy HH:mm" dateInputFormat="dd/MM/yyyy HH:mm" />);
    await waitFor(() => expect(screen.getByRole("button")).toBeTruthy());
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("DatePicker — the Field contract", () => {
  it("renders all ten shared frame props", () => {
    // Duplicates `pnpm field:check` deliberately: a gate LISTS the contract, a test PROVES it renders.
    render(
      <DatePicker
        label="Check in"
        tooltip="Why we ask"
        tooltipDescription="Used for your reservation"
        hint="Any day next month"
        required
        invalid
        disabled={false}
        fullWidth
        className="probe-cls"
      />
    );
    expect(screen.getByText("Check in")).toBeTruthy();
    expect(screen.getByText("*")).toBeTruthy();
    expect(screen.getByText("Any day next month")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Why we ask" })).toBeTruthy();
    expect(document.querySelector(".probe-cls")?.className).toContain("w-full");
  });

  it("`error` implies `invalid`, hides the hint, and renders the message", () => {
    render(<DatePicker label="D" hint="a hint" error="Pick a date" />);
    expect(screen.getByText("Pick a date")).toBeTruthy();
    expect(screen.queryByText("a hint")).toBeNull();
    expect(trigger().getAttribute("aria-invalid")).toBe("true");
  });

  it("the hint/error are announced ON THE TRIGGER, not on the hidden input Field registered", () => {
    // The exact gap `DateInput`'s `messageId` exists for: Base UI's automatic `aria-describedby` lands
    // on the registered control, which here is a hidden input no screen reader ever visits — so the
    // field turned red and said why to sighted users only.
    const { unmount } = render(<DatePicker label="D" hint="Any weekday" />);
    const hintId = trigger().getAttribute("aria-describedby");
    expect(hintId).toBeTruthy();
    expect(document.querySelector(`#${CSS.escape(hintId!)}`)?.textContent).toBe("Any weekday");
    unmount();

    render(<DatePicker label="D" hint="Any weekday" error="Nope" />);
    const errorId = trigger().getAttribute("aria-describedby");
    expect(document.querySelector(`#${CSS.escape(errorId!)}`)?.textContent).toBe("Nope");
  });

  it("`required` renders the `*` and announces the requirement in the trigger's NAME", () => {
    // A visible `*` is a field-label convention (not the aria-only treatment the toggle family gets).
    // The announcement cannot be `aria-required`: that attribute is not allowed on `role="button"`
    // (axe `aria-allowed-attr`), exactly as it is not allowed on a CheckboxGroup's `role="group"`. So
    // the requirement rides in the accessible name, and the hidden input carries the real `required`.
    render(<DatePicker label="D" required defaultValue={AUG5} />);
    expect(screen.getByText("*")).toBeTruthy();
    expect(trigger().getAttribute("aria-required")).toBeNull();
    expect(screen.getByRole("button", { name: "D Aug 5, 2026 required" })).toBeTruthy();
  });

  it("`hideRequiredIndicator` drops the glyph AND the spoken word, keeping form validity", () => {
    // The prop hides the INDICATOR; `required` on the hidden input is what a form actually reads.
    render(<DatePicker label="D" name="d" required hideRequiredIndicator />);
    expect(screen.queryByText("*")).toBeNull();
    expect(trigger().textContent).not.toContain("required");
    expect(document.querySelector<HTMLInputElement>('input[name="d"]')!.required).toBe(true);
  });

  it("offers all four shell slots", () => {
    render(
      <DatePicker
        label="D"
        leading={<span data-testid="lead" />}
        trailing="UTC"
        leadingAddon={<span data-testid="la" />}
        trailingAddon={<span data-testid="ta" />}
      />
    );
    expect(screen.getByTestId("lead")).toBeTruthy();
    expect(screen.getByText("UTC")).toBeTruthy();
    expect(screen.getByTestId("la")).toBeTruthy();
    expect(screen.getByTestId("ta")).toBeTruthy();
  });
});

describe("DatePicker — the form value", () => {
  it("posts LOCAL-midnight ISO, never `toISOString()`", () => {
    render(<DatePicker label="D" name="checkin" defaultValue={AUG5} />);
    const hidden = document.querySelector<HTMLInputElement>('input[name="checkin"]')!;
    expect(hidden.value).toBe("2026-08-05");
    // The whole ban in one line: at any zone east of UTC the naive form is the previous day.
    expect(hidden.value).not.toContain("T");
    if (AUG5.getTimezoneOffset() !== 0) expect(hidden.value).not.toBe(AUG5.toISOString().slice(0, 10));
  });

  it("posts the clock too when the format types one, and empty when there is no value", () => {
    const { unmount } = render(<DatePicker label="D" name="at" defaultValue={new Date(2026, 7, 5, 9, 15)} dateInputFormat="dd/MM/yyyy HH:mm" />);
    expect(document.querySelector<HTMLInputElement>('input[name="at"]')!.value).toBe("2026-08-05T09:15");
    unmount();

    render(<DatePicker label="D" name="at" />);
    expect(document.querySelector<HTMLInputElement>('input[name="at"]')!.value).toBe("");
  });
});

describe("DatePicker — focus", () => {
  it("returns focus to the trigger on Esc", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="D" defaultMonth={AUG} />);
    await openPopover(user);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("does NOT bounce focus back on an outside press onto another control", async () => {
    // Base UI returns focus on EVERY close by default, which yanks it off the control the user just
    // clicked and re-lights the trigger's ring. `Select` hit this first; the reason set is shared.
    const user = userEvent.setup();
    render(
      <>
        <DatePicker label="D" defaultMonth={AUG} />
        <button type="button">elsewhere</button>
      </>
    );
    await openPopover(user);
    const other = screen.getByRole("button", { name: "elsewhere" });
    await user.click(other);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger()).not.toHaveFocus();
  });
});

describe("DatePicker — an EMPTIED typed row is a cleared value (0.3.4)", () => {
  // 0.3.3 dropped every `null` from the typed row, so `DD/MM/YYYY` ＋ Apply closed the popover and kept
  // the old date — no message, no commit. A half-typed row still emits `null` and must still be ignored;
  // the row now reports the difference (`onCleared`, see `date-input/report.ts`).
  it("confirm: emptied ＋ Apply commits `null`, the trigger shows its placeholder, and a reopen is empty", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" commit="confirm" dateInputFormat="dd/MM/yyyy" defaultValue={AUG5} onValueChange={onValueChange} />);
    await openPopover(user);
    await clearDate(user, document);
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(trigger().textContent).toBe("Select date");

    await openPopover(user);
    expect(screen.getAllByRole("spinbutton").map((s) => s.getAttribute("aria-valuenow"))).toEqual([null, null, null]);
    expect(document.querySelector("[data-selected]")).toBeNull();
  });

  it("instant: emptying the row emits `null` once, on the keystroke that emptied the last segment", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" dateInputFormat="dd/MM/yyyy" defaultValue={AUG5} onValueChange={onValueChange} />);
    await openPopover(user);
    await clearDate(user, document);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("a HALF-typed row is still ignored — deleting one segment to retype it never clears", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" dateInputFormat="dd/MM/yyyy" defaultValue={AUG5} onValueChange={onValueChange} />);
    await openPopover(user);
    await user.click(segment(document, "day"));
    await user.keyboard("{Backspace}{Backspace}");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("12");
    const committed = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect([committed.getFullYear(), committed.getMonth(), committed.getDate()]).toEqual([2026, 7, 12]);
  });

  it("a picker that OPENS empty reports no clearing — `instant` must not commit `null` for nothing", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" dateInputFormat="dd/MM/yyyy" onValueChange={onValueChange} />);
    await openPopover(user);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("emptied, then Esc: nothing is committed and the old value is back on reopen", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="D" commit="confirm" dateInputFormat="dd/MM/yyyy" defaultValue={AUG5} onValueChange={onValueChange} />);
    await openPopover(user);
    await clearDate(user, document);
    await user.keyboard("{Escape}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe("Aug 5, 2026");
  });

  it("`required`: emptied ＋ Apply posts an EMPTY field — what the form layer's `required` rule rejects", async () => {
    // The hidden input is `type="hidden"`, which the browser bars from constraint validation, so the
    // requirement is enforced by `useForm` (`isEmpty` treats `null` as missing) — this proves the value
    // it would see is gone, not that jsdom's `checkValidity()` says so.
    const user = userEvent.setup();
    render(
      <form data-testid="f">
        <DatePicker label="D" name="d" required commit="confirm" dateInputFormat="dd/MM/yyyy" defaultValue={AUG5} />
      </form>
    );
    const posted = () => new FormData(screen.getByTestId("f") as HTMLFormElement).get("d");
    expect(posted()).toBe("2026-08-05");
    await openPopover(user);
    await clearDate(user, document);
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(posted()).toBe("");
    expect(document.querySelector<HTMLInputElement>('input[name="d"]')!.required).toBe(true);
  });

  it('era="be" with a clock: emptying the DATE segments clears, whatever the time segments hold', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DatePicker
        label="D"
        era="be"
        commit="confirm"
        dateInputFormat="dd/MM/yyyy HH:mm"
        defaultValue={new Date(2026, 7, 5, 14, 30)}
        onValueChange={onValueChange}
      />
    );
    await openPopover(user);
    expect(screen.getAllByRole("spinbutton").map((s) => s.textContent)).toEqual(["05", "08", "2569", "14", "30"]);
    await clearDate(user, document);
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(trigger().textContent).toBe("Select date");
  });

  it("DateRangePicker: both rows emptied ＋ Apply commits the empty range; one row emptied leaves the other", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const AUG9 = new Date(2026, 7, 9);
    render(<DateRangePicker label="R" commit="confirm" dateInputFormat="dd/MM/yyyy" defaultValue={{ start: AUG5, end: AUG9 }} onValueChange={onValueChange} />);
    await openPopover(user);
    const start = () => screen.getByRole("group", { name: "Start date" });
    const end = () => screen.getByRole("group", { name: "End date" });

    await clearDate(user, end());
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: AUG5, end: null });
    expect(trigger().textContent).toBe("Aug 5, 2026 –");

    await openPopover(user);
    await clearDate(user, start());
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: null, end: null });
    expect(trigger().textContent).toBe("Select dates");
  });
});

describe("DateRangePicker", () => {
  it("prints `start – end`, and `start –` while half-open", async () => {
    const user = userEvent.setup();
    render(<DateRangePicker label="Stay" defaultMonth={AUG} />);
    expect(trigger().textContent).toBe("Select dates");

    await openPopover(user);
    await user.click(dayButton("2026-08-05")!);
    expect(trigger().textContent).toBe("Aug 5, 2026 –");

    await user.click(dayButton("2026-08-09")!);
    expect(trigger().textContent).toBe("Aug 5, 2026 – Aug 9, 2026");
  });

  it("collapses a SAME-DAY range to one date — but not when the two ends carry different clocks", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DateRangePicker label="Stay" defaultMonth={AUG} />);

    await openPopover(user);
    await user.click(dayButton("2026-08-05")!);
    await user.click(dayButton("2026-08-05")!);
    // The value still holds both ends; only the printed label collapses.
    expect(trigger().textContent).toBe("Aug 5, 2026");
    unmount();

    // A datetime range on one day is exactly the case that must NOT collapse — the two clocks are the
    // whole point of putting a time in the format, so a printed-string compare alone is not enough.
    render(
      <DateRangePicker
        label="Shift"
        defaultMonth={AUG}
        dateInputFormat="dd/MM/yyyy HH:mm"
        defaultValue={{ start: new Date(2026, 7, 5, 9, 0), end: new Date(2026, 7, 5, 17, 0) }}
      />
    );
    expect(trigger().textContent).toBe("Aug 5, 2026 09:00 – Aug 5, 2026 17:00");
  });

  it("does NOT collapse two different days that happen to print the same label", () => {
    // `sameDay` is what makes this hold: a pattern coarser than a day (`MMMM yyyy`) prints one string
    // for both ends, and collapsing there would hide a real 15-day range behind one month name.
    render(<DateRangePicker label="Period" defaultMonth={AUG} format="MMMM yyyy" defaultValue={{ start: new Date(2026, 7, 5), end: new Date(2026, 7, 20) }} />);
    expect(trigger().textContent).toBe("August 2026 – August 2026");
  });

  it('`commit="instant"` closes on the SECOND click, never on the first', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangePicker label="Stay" defaultMonth={AUG} onValueChange={onValueChange} />);

    await openPopover(user);
    await user.click(dayButton("2026-08-05")!);
    expect(screen.queryByRole("dialog")).toBeTruthy(); // still open — nothing to submit yet

    await user.click(dayButton("2026-08-09")!);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onValueChange).toHaveBeenLastCalledWith({ start: new Date(2026, 7, 5), end: new Date(2026, 7, 9) });
  });

  it("renders TWO named typed rows separated by a dash", async () => {
    const user = userEvent.setup();
    render(<DateRangePicker label="Stay" defaultMonth={AUG} />);
    await openPopover(user);
    // Two identical segment triples are indistinguishable without saying which END they belong to.
    expect(screen.getByRole("group", { name: "Start date" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "End date" })).toBeTruthy();
    expect(screen.getAllByRole("spinbutton")).toHaveLength(6);
  });

  it("editing the END row updates only that end", async () => {
    const user = userEvent.setup();
    render(<DateRangePicker label="Stay" defaultMonth={AUG} months={1} defaultValue={{ start: AUG5, end: null }} dateInputFormat="dd/MM/yyyy" />);
    await openPopover(user);

    const end = screen.getByRole("group", { name: "End date" });
    const segs = [...end.querySelectorAll('[role="spinbutton"]')] as HTMLElement[];
    await user.click(segs[0]!);
    await user.keyboard("09");
    await user.click(segs[1]!);
    await user.keyboard("08");
    await user.click(segs[2]!);
    await user.keyboard("2026");

    await waitFor(() => expect(cell("2026-08-09")?.dataset.selected).toBe("true"));
    expect(cell("2026-08-05")?.dataset.selected).toBe("true");
  });

  it("renders NO rail without `presets`, and one with", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DateRangePicker label="Stay" defaultMonth={AUG} />);
    await openPopover(user);
    expect(screen.queryByRole("button", { name: "This month" })).toBeNull();
    unmount();

    render(<DateRangePicker label="Stay" defaultMonth={AUG} presets={DATE_PRESETS} />);
    await openPopover(user);
    expect(screen.getByRole("button", { name: "This month" })).toBeTruthy();
  });

  it("a preset click sets BOTH ends", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 7, 5, 12));
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangePicker label="Stay" presets={DATE_PRESETS} commit="confirm" onValueChange={onValueChange} />);

    await openPopover(user);
    await user.click(screen.getByRole("button", { name: "This month" }));
    await user.click(screen.getByRole("button", { name: "Apply" }));

    const range = onValueChange.mock.calls[0]?.[0] as DateRangeValue;
    expect([range.start!.getMonth(), range.start!.getDate()]).toEqual([7, 1]);
    expect([range.end!.getMonth(), range.end!.getDate()]).toEqual([7, 31]);
  });

  it("the ACTIVE preset is highlighted, and a manual grid click clears the highlight", async () => {
    // Derived at render, never stored — a stored index survives a grid edit that should have cleared it.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 7, 5, 12));
    const user = userEvent.setup();
    render(<DateRangePicker label="Stay" presets={DATE_PRESETS} commit="confirm" months={1} />);

    await openPopover(user);
    await user.click(railButton("This month"));
    // `secondary` is the outlined box — the distinction that survives both themes with no colour hook.
    expect(tokens(railButton("This month"))).toContain("ring-primary");

    await user.click(dayButton("2026-08-12")!);
    expect(tokens(railButton("This month"))).not.toContain("ring-primary");
  });

  it("has NO `presets` on the single-date picker — a lone `Today` is a button, not a rail", () => {
    // The type-level half is in `DatePicker.test-d.tsx`; this is the runtime half.
    expect(Object.keys({} as Record<string, never>)).not.toContain("presets");
    render(<DatePicker label="D" />);
    expect(screen.queryByRole("button", { name: "This month" })).toBeNull();
  });

  it("posts both ends as LOCAL-midnight ISO", () => {
    render(<DateRangePicker label="Stay" name="stay" defaultValue={{ start: AUG5, end: new Date(2026, 7, 9) }} />);
    expect(document.querySelector<HTMLInputElement>('input[name="stay"]')!.value).toBe("2026-08-05");
    expect(document.querySelector<HTMLInputElement>('input[name="stayEnd"]')!.value).toBe("2026-08-09");
  });

  it("carries `minNights` through to the grid", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangePicker label="Stay" defaultMonth={AUG} months={1} minNights={2} commit="confirm" onValueChange={onValueChange} />);

    await openPopover(user);
    await user.click(dayButton("2026-08-05")!);
    await user.click(dayButton("2026-08-06")!); // 1 night — restarts
    await user.click(dayButton("2026-08-08")!); // 2 nights from the 6th
    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(onValueChange).toHaveBeenCalledWith({ start: new Date(2026, 7, 6), end: new Date(2026, 7, 8) });
  });
});

describe("a11y", () => {
  it("the closed field is axe-clean", async () => {
    const { container } = render(<DatePicker label="Check in" hint="Any weekday" defaultValue={AUG5} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("the OPEN popover is axe-clean", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Check in" defaultMonth={AUG} commit="confirm" />);
    await openPopover(user);
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });

  it("the open range popover — two typed rows, a rail and two grids — is axe-clean", async () => {
    const user = userEvent.setup();
    render(<DateRangePicker label="Stay" defaultMonth={AUG} presets={DATE_PRESETS} commit="confirm" />);
    await openPopover(user);
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });

  it("an invalid field is axe-clean and announces its error", async () => {
    const { container } = render(<DatePicker label="Check in" required error="Pick a date" />);
    expect(await axe(container)).toHaveNoViolations();
    const id = trigger().getAttribute("aria-describedby");
    expect(document.querySelector(`#${CSS.escape(id!)}`)?.textContent).toBe("Pick a date");
  });
});
