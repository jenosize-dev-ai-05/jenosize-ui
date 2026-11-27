import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { fromISO, parseFormat, toISO } from "./date-utils";
import { DateInput } from "./DateInput";

/** A minimal controlled host: mirrors `onValueChange` back into `value`, exactly
 *  like the playground's controlled + killer demos. */
function Controlled({ initial }: { initial?: string }) {
  const [value, setValue] = React.useState<string | null | undefined>(initial);
  return <DateInput label="Date" value={value} onValueChange={setValue} />;
}

type SegLabel = "Month" | "Day" | "Year" | "Hour" | "Minute" | "Second" | "AM/PM";
function seg(name: SegLabel) {
  return screen.getByRole("spinbutton", { name });
}
function typeInto(name: SegLabel, keys: string[]) {
  for (const k of keys) fireEvent.keyDown(seg(name), { key: k });
}

/** A controlled host whose `format` can change at runtime — the shape-change case. */
function SwitchableFormat() {
  const [format, setFormat] = React.useState("MM/dd/yyyy HH:mm");
  const [value, setValue] = React.useState<string | null>("2024-03-15T13:30");
  return (
    <>
      <DateInput label="When" format={format} value={value} onValueChange={setValue} />
      <button type="button" onClick={() => setFormat("HH:mm")}>
        time only
      </button>
      <span data-testid="v">{String(value)}</span>
    </>
  );
}

describe("DateInput", () => {
  it("renders three placeholder segments (date-only default)", () => {
    render(<DateInput label="Date" />);
    expect(seg("Month")).toHaveTextContent("MM");
    expect(seg("Day")).toHaveTextContent("DD");
    expect(seg("Year")).toHaveTextContent("YYYY");
    expect(screen.queryByRole("spinbutton", { name: "Hour" })).toBeNull();
  });

  it("typing digits fills the segments and composes an ISO value", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" onValueChange={onValueChange} />);
    typeInto("Month", ["3"]);
    typeInto("Day", ["1", "5"]);
    typeInto("Year", ["2", "0", "2", "4"]);
    expect(seg("Month")).toHaveTextContent("03");
    expect(seg("Day")).toHaveTextContent("15");
    expect(seg("Year")).toHaveTextContent("2024");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15");
  });

  // Regression: in controlled mode a partial edit emits ISO=null, so the parent
  // keeps value=null and the sync effect no-ops — previously the local display
  // buffer never advanced and typed digits were silently discarded.
  it("controlled: typing from empty fills the segments and emits ISO (regression)", () => {
    render(<Controlled />);
    typeInto("Month", ["3"]);
    typeInto("Day", ["1", "5"]);
    typeInto("Year", ["2", "0", "2", "4"]);
    expect(seg("Month")).toHaveTextContent("03");
    expect(seg("Day")).toHaveTextContent("15");
    expect(seg("Year")).toHaveTextContent("2024");
  });

  // Regression: Backspacing one segment of a complete controlled value must clear
  // ONLY that segment — not resync the whole buffer to empty via the value effect.
  it("controlled: Backspace clears only the focused segment (regression)", () => {
    render(<Controlled initial="2024-03-15" />);
    expect(seg("Day")).toHaveTextContent("15");
    fireEvent.keyDown(seg("Day"), { key: "Backspace" });
    expect(seg("Day")).toHaveTextContent("DD");
    expect(seg("Month")).toHaveTextContent("03");
    expect(seg("Year")).toHaveTextContent("2024");
  });

  it("ArrowUp steps an empty month to 1; ArrowDown wraps below 1 to 12", () => {
    render(<DateInput label="Date" />);
    fireEvent.keyDown(seg("Month"), { key: "ArrowUp" });
    expect(seg("Month")).toHaveTextContent("01");
    fireEvent.keyDown(seg("Month"), { key: "ArrowDown" });
    expect(seg("Month")).toHaveTextContent("12");
  });

  it("hydrates from a defaultValue", () => {
    render(<DateInput label="Date" defaultValue="2024-03-15" />);
    expect(seg("Month")).toHaveTextContent("03");
    expect(seg("Day")).toHaveTextContent("15");
    expect(seg("Year")).toHaveTextContent("2024");
  });

  it("error marks the group invalid and reddens the asterisk", () => {
    render(<DateInput label="Date" required error="Enter a valid date" />);
    expect(screen.getByText("*").className).toContain("text-error-primary");
  });

  it("hideRequiredIndicator hides the asterisk but keeps required semantics", () => {
    const { container } = render(<DateInput label="Date" name="d" required hideRequiredIndicator />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    // the hidden ISO control still carries required for form semantics
    expect(container.querySelector('input[name="d"]')).toHaveAttribute("required");
  });

  // ── Shell classes (UUI 1:1) ────────────────────────────────────────────────

  it("shell carries the size geometry: sm h-9 · md h-10 (default) · lg h-11, all rounded-lg", () => {
    const { container, rerender } = render(<DateInput label="Date" size="sm" />);
    expect(container.querySelector(".h-9")).not.toBeNull();
    rerender(<DateInput label="Date" />);
    expect(container.querySelector(".h-10")).not.toBeNull();
    rerender(<DateInput label="Date" size="lg" />);
    expect(container.querySelector(".h-11")).not.toBeNull();
    expect(container.querySelector('[class*="rounded-lg"]')).not.toBeNull();
  });

  it("shell swaps to the error edge tokens when invalid", () => {
    // The edge is an inset OUTLINE, not a ring (shared `FieldShell` recipe) — it paints on top of
    // children so a full-height add-on divider can't cover it.
    const { container, rerender } = render(<DateInput label="Date" />);
    expect(container.querySelector('[class*="outline-primary"]')).not.toBeNull();
    rerender(<DateInput label="Date" error="Required" />);
    expect(container.querySelector('[class*="outline-error_subtle"]')).not.toBeNull();
    expect(container.querySelector('[class*="focus-within:outline-focus-ring-error"]')).not.toBeNull();
  });

  it("segments carry the brand focus treatment + placeholder tint classes", () => {
    render(<DateInput label="Date" />);
    const month = seg("Month");
    expect(month.className).toContain("focus:bg-brand-solid");
    expect(month.className).toContain("focus:font-medium");
    expect(month.className).toContain("focus:text-fg-white");
    expect(month.className).toContain("text-quaternary"); // empty → placeholder tint
  });

  it("disabled fades the shell and removes the segments from the tab order", () => {
    const { container } = render(<DateInput label="Date" disabled />);
    expect(container.querySelector('[class*="opacity-50"]')).not.toBeNull();
    expect(seg("Month")).toHaveAttribute("tabindex", "-1");
  });

  // ── Segment order ──────────────────────────────────────────────────────────

  it('format="dd/MM/yyyy" renders Day / Month / Year and still emits ISO', () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" format="dd/MM/yyyy" onValueChange={onValueChange} />);
    const spins = screen.getAllByRole("spinbutton");
    expect(spins.map((s) => s.getAttribute("aria-label"))).toEqual(["Day", "Month", "Year"]);
    typeInto("Day", ["1", "5"]);
    typeInto("Month", ["3"]);
    typeInto("Year", ["2", "0", "2", "4"]);
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15");
  });

  it('format="dd/MM/yyyy" + era="be": Thai display order over a Gregorian ISO model', () => {
    render(<DateInput label="Date" format="dd/MM/yyyy" era="be" defaultValue="2024-03-15" />);
    const spins = screen.getAllByRole("spinbutton");
    expect(spins.map((s) => s.textContent)).toEqual(["15", "03", "2567"]);
  });

  // ── format string ──────────────────────────────────────────────────────────

  it("the format's literals are rendered verbatim between the segments", () => {
    const { container } = render(<DateInput label="When" format="yyyy-MM-dd HH:mm" defaultValue="2024-03-15T13:30" />);
    const spins = screen.getAllByRole("spinbutton");
    expect(spins.map((s) => s.getAttribute("aria-label"))).toEqual(["Year", "Month", "Day", "Hour", "Minute"]);
    // the row text is the format itself, filled in
    expect(container.querySelector('[class*="tabular-nums"]')?.parentElement?.textContent).toBe("2024-03-15 13:30");
  });

  it('format="HH:mm" is a TIME-ONLY field whose value is a bare clock time', () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Start" format="HH:mm" onValueChange={onValueChange} />);
    const spins = screen.getAllByRole("spinbutton");
    expect(spins.map((s) => s.getAttribute("aria-label"))).toEqual(["Hour", "Minute"]);
    typeInto("Hour", ["9"]);
    typeInto("Minute", ["3", "0"]);
    expect(onValueChange).toHaveBeenLastCalledWith("09:30");
  });

  it("a time-only field round-trips its own value", () => {
    render(<DateInput label="Start" format="hh:mm a" defaultValue="13:30" />);
    expect(seg("Hour")).toHaveTextContent("01");
    expect(seg("Minute")).toHaveTextContent("30");
    expect(seg("AM/PM")).toHaveTextContent("PM");
  });

  it("an unparseable format warns in dev and falls back to the default instead of half-rendering", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // `MMM` is a name, not an editable numeric segment; `dd` alone is not a date.
    render(<DateInput label="Date" format="MMM dd, yyyy" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("is not a valid segment format"));
    expect(screen.getAllByRole("spinbutton").map((s) => s.getAttribute("aria-label"))).toEqual(["Month", "Day", "Year"]);
    warn.mockRestore();
  });

  it("a LETTER between segments must be quoted, date-fns style", () => {
    // `yyyy-MM-ddTHH:mm` is the shape our own value takes, so someone will type it —
    // unquoted it is an error (as in date-fns), quoted it is a literal.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { unmount } = render(<DateInput label="A" format="yyyy-MM-ddTHH:mm" />);
    expect(warn, "an unquoted letter is a typo, not a separator").toHaveBeenCalled();
    unmount();
    warn.mockClear();

    render(<DateInput label="B" format="yyyy-MM-dd'T'HH:mm" defaultValue="2024-03-15T13:30" />);
    expect(warn).not.toHaveBeenCalled();
    expect(screen.getAllByRole("spinbutton", { name: "Hour" })).toHaveLength(1);
    warn.mockRestore();
  });

  it("changing `format` at runtime re-emits the value in the new shape", async () => {
    render(<SwitchableFormat />);
    fireEvent.click(screen.getByRole("button", { name: "time only" }));
    // the date half is dropped rather than kept in a payload the field cannot edit
    await waitFor(() => expect(screen.getByTestId("v")).toHaveTextContent("13:30"));
  });

  it("every documented format round-trips its own value", () => {
    const cases: Array<[string, string]> = [
      ["MM/dd/yyyy", "2024-03-15"],
      ["dd/MM/yyyy", "2024-03-15"],
      ["yyyy-MM-dd", "2024-03-15"],
      ["dd/MM/yyyy HH:mm", "2024-03-15T13:30"],
      ["MM/dd/yyyy, hh:mm a", "2024-03-15T13:30"],
      ["yyyy-MM-dd HH:mm:ss", "2024-03-15T13:30:45"],
      ["HH:mm", "13:30"],
      ["hh:mm a", "13:30"],
      ["HH:mm:ss", "13:30:45"],
    ];
    expect(cases.filter(([format, iso]) => toISO(fromISO(iso), parseFormat(format)) !== iso)).toEqual([]);
  });

  it("rejects a partial date and an hour with no minute", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { unmount } = render(<DateInput label="A" format="MM/yyyy" />);
    expect(warn).toHaveBeenCalled();
    unmount();
    warn.mockClear();
    render(<DateInput label="B" format="HH" />);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  // ── Form integration ───────────────────────────────────────────────────────

  it("the hidden Field.Control carries name + the composed ISO for FormData", () => {
    const { container } = render(<DateInput label="Date" name="startDate" defaultValue="2024-03-15" />);
    const hidden = container.querySelector<HTMLInputElement>('input[name="startDate"]');
    expect(hidden).not.toBeNull();
    expect(hidden!.value).toBe("2024-03-15");
  });

  // ── Buddhist era ──────────────────────────────────────────────────────────

  it("era=be displays the year as พ.ศ. but keeps the emitted value in ค.ศ.", () => {
    render(<DateInput label="Date" era="be" defaultValue="2024-03-15" />);
    expect(seg("Year")).toHaveTextContent("2567"); // 2024 + 543
    expect(seg("Month")).toHaveTextContent("03");
  });

  it("era=be: typing a Buddhist year stores the Gregorian ISO", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" era="be" onValueChange={onValueChange} />);
    typeInto("Month", ["3"]);
    typeInto("Day", ["1", "5"]);
    typeInto("Year", ["2", "5", "6", "7"]); // 2567 พ.ศ.
    expect(seg("Year")).toHaveTextContent("2567");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15");
  });

  // ── Time (24h / 12h / seconds) ──────────────────────────────────────────────

  it("a format with HH:mm renders time segments and composes a datetime ISO", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="When" format="MM/dd/yyyy, HH:mm" defaultValue="2024-03-15" onValueChange={onValueChange} />);
    expect(seg("Hour")).toHaveTextContent("--");
    expect(seg("Minute")).toHaveTextContent("--");
    expect(screen.queryByRole("spinbutton", { name: "AM/PM" })).toBeNull();
    typeInto("Hour", ["1", "3"]);
    typeInto("Minute", ["3", "0"]);
    expect(seg("Hour")).toHaveTextContent("13");
    expect(seg("Minute")).toHaveTextContent("30");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15T13:30");
  });

  it("`hh:mm a` shows a 12-hour clock + AM/PM; toggling to AM rewrites the hour", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="When" format="MM/dd/yyyy, hh:mm a" defaultValue="2024-03-15T13:30" onValueChange={onValueChange} />);
    expect(seg("Hour")).toHaveTextContent("01"); // 13:00 → 1 PM
    expect(seg("AM/PM")).toHaveTextContent("PM");
    fireEvent.keyDown(seg("AM/PM"), { key: "a" });
    expect(seg("AM/PM")).toHaveTextContent("AM");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15T01:30");
  });

  it("`ss` exposes a Second segment and serializes HH:mm:ss", () => {
    render(<DateInput label="When" format="MM/dd/yyyy, HH:mm:ss" defaultValue="2024-03-15T13:30:45" />);
    expect(seg("Second")).toHaveTextContent("45");
  });

  it("has no axe violations (date, invalid, and time+era variants)", async () => {
    const { container } = render(
      <div>
        <DateInput label="Start" defaultValue="2024-03-15" />
        <DateInput label="End" error="Required" />
        <DateInput label="Meeting" format="MM/dd/yyyy, hh:mm a" era="be" defaultValue="2024-03-15T13:30" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders leading and trailing icon affixes", () => {
    render(<DateInput label="Date" leading={<span>LEAD</span>} trailing={<span>TRAIL</span>} />);
    expect(screen.getByText("LEAD")).toBeInTheDocument();
    expect(screen.getByText("TRAIL")).toBeInTheDocument();
  });

  // A modifier chord belongs to the browser: ⌘1 previously matched the digit branch,
  // typing a "1" AND swallowing the real shortcut.
  it("ignores modifier chords instead of typing them as digits (regression)", () => {
    render(<DateInput label="Date" defaultValue="2024-03-15" />);
    fireEvent.keyDown(seg("Month"), { key: "1", metaKey: true });
    fireEvent.keyDown(seg("Month"), { key: "1", ctrlKey: true });
    expect(seg("Month")).toHaveTextContent("03");
  });
});

/* Clipboard support. Paste/copy events fire on the FOCUSED segment and bubble to the
 * row handler, so firing them on any segment exercises the real path. */
function pasteInto(name: SegLabel, text: string) {
  fireEvent.paste(seg(name), { clipboardData: { getData: () => text } });
}
function copyFrom(name: SegLabel) {
  const setData = vi.fn();
  fireEvent.copy(seg(name), { clipboardData: { setData } });
  return setData;
}

describe("DateInput — clipboard", () => {
  it("reads the strict ISO form as Gregorian CE even in a พ.ศ. field (round-trip)", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" era="be" onValueChange={onValueChange} />);
    pasteInto("Month", "2024-03-15");
    expect(seg("Year")).toHaveTextContent("2567"); // displayed in พ.ศ.
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15"); // emitted in ค.ศ.
  });

  it("reads a display-format date in the field's own era + segment order", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" format="dd/MM/yyyy" era="be" onValueChange={onValueChange} />);
    pasteInto("Day", "15/03/2567");
    expect(seg("Day")).toHaveTextContent("15");
    expect(seg("Month")).toHaveTextContent("03");
    expect(seg("Year")).toHaveTextContent("2567");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15");
  });

  it("the format order settles an ambiguous triple", () => {
    const mdy = vi.fn();
    const { unmount } = render(<DateInput label="Date" onValueChange={mdy} />);
    pasteInto("Month", "03/04/2024");
    expect(mdy).toHaveBeenLastCalledWith("2024-03-04");
    unmount();

    const dmy = vi.fn();
    render(<DateInput label="Date" format="dd/MM/yyyy" onValueChange={dmy} />);
    pasteInto("Day", "03/04/2024");
    expect(dmy).toHaveBeenLastCalledWith("2024-04-03");
  });

  // A component above 12 can only be a day, so the swap is the single valid reading —
  // but a reading that IS valid in the field's order is never second-guessed.
  it("swaps day/month only when the ordered reading is impossible", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" onValueChange={onValueChange} />);
    pasteInto("Month", "15/03/2024");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15");
  });

  it("rejects a 2-digit year rather than guessing a century", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" onValueChange={onValueChange} />);
    pasteInto("Month", "03/15/24");
    expect(seg("Month")).toHaveTextContent("MM");
    expect(seg("Year")).toHaveTextContent("YYYY");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("absorbs a time when the format has time segments, and drops it when it does not", () => {
    const withTime = vi.fn();
    const { unmount } = render(<DateInput label="Date" format="MM/dd/yyyy, HH:mm" onValueChange={withTime} />);
    pasteInto("Month", "2024-03-15T13:30");
    expect(withTime).toHaveBeenLastCalledWith("2024-03-15T13:30");
    unmount();

    const dateOnly = vi.fn();
    render(<DateInput label="Date" onValueChange={dateOnly} />);
    pasteInto("Month", "2024-03-15T13:30");
    expect(dateOnly).toHaveBeenLastCalledWith("2024-03-15");
  });

  it("maps an AM/PM suffix onto the canonical 0–23 hour", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" format="MM/dd/yyyy, hh:mm a" onValueChange={onValueChange} />);
    pasteInto("Month", "2024-03-15 01:30 PM");
    expect(seg("Hour")).toHaveTextContent("01");
    expect(seg("AM/PM")).toHaveTextContent("PM");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15T13:30");
  });

  it("leaves segments the clipboard did not resolve untouched", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" format="MM/dd/yyyy, HH:mm" defaultValue="2024-03-15T13:30" onValueChange={onValueChange} />);
    pasteInto("Month", "2025-06-01"); // a bare date — the time it never mentioned survives
    expect(onValueChange).toHaveBeenLastCalledWith("2025-06-01T13:30");
  });

  it("writes a lone integer into the focused segment only", () => {
    render(<DateInput label="Date" era="be" defaultValue="2024-03-15" />);
    pasteInto("Year", "2570");
    expect(seg("Year")).toHaveTextContent("2570"); // display space, like typing it
    expect(seg("Month")).toHaveTextContent("03");
    expect(seg("Day")).toHaveTextContent("15");
  });

  it("leaves the field alone when the clipboard is not a date", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" defaultValue="2024-03-15" onValueChange={onValueChange} />);
    pasteInto("Month", "next tuesday");
    expect(seg("Month")).toHaveTextContent("03");
    expect(seg("Day")).toHaveTextContent("15");
    expect(seg("Year")).toHaveTextContent("2024");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("reports an out-of-range paste exactly as typing reports it — the date is kept", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" min="2024-01-01" onValueChange={onValueChange} />);
    pasteInto("Month", "2019-05-01");
    expect(seg("Year")).toHaveTextContent("2019");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText("Enter a date on or after 01/01/2024")).toBeInTheDocument();
  });

  it("⌘C copies the canonical ISO value, not the localised display text", () => {
    render(<DateInput label="Date" format="dd/MM/yyyy" era="be" defaultValue="2024-03-15" />);
    expect(seg("Year")).toHaveTextContent("2567");
    expect(copyFrom("Day")).toHaveBeenCalledWith("text/plain", "2024-03-15");
  });

  it("copies nothing while the field is incomplete", () => {
    render(<DateInput label="Date" />);
    expect(copyFrom("Month")).not.toHaveBeenCalled();
  });

  it("does not paste into a disabled field", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" disabled onValueChange={onValueChange} />);
    pasteInto("Month", "2024-03-15");
    expect(seg("Month")).toHaveTextContent("MM");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

/** Drive one segment by key, the way the field is really used. */
function typeSeg(name: string, keys: string[]) {
  const seg = screen.getByRole("spinbutton", { name: new RegExp(name, "i") });
  for (const k of keys) fireEvent.keyDown(seg, { key: k });
}

describe("DateInput — what `min`/`max` actually bound", () => {
  it("an earlier YEAR is kept as typed and reported, never pulled up to `min`", () => {
    const onValueChange = vi.fn();
    render(<DateInput aria-label="Check out" min="2026-08-10" onValueChange={onValueChange} />);
    typeSeg("month", ["0", "8"]);
    typeSeg("day", ["1", "5"]);
    typeSeg("year", ["2", "0", "2", "0"]);
    expect(seg("Year")).toHaveTextContent("2020");
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBeNull();
    expect(screen.getByText("Enter a date on or after 08/10/2026")).toBeInTheDocument();
  });

  it("bounds the FULL date — a same-year earlier day is reported too", () => {
    // This used to pass straight through (only the year was bounded), which is what made `min` =
    // the start value a broken range composition for the common check-in/check-out case.
    const onValueChange = vi.fn();
    render(<DateInput aria-label="Check out" min="2026-08-10" onValueChange={onValueChange} />);
    typeSeg("month", ["0", "8"]);
    typeSeg("day", ["0", "5"]);
    typeSeg("year", ["2", "0", "2", "6"]);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBeNull();
    expect(screen.getByText("Enter a date on or after 08/10/2026")).toBeInTheDocument();
  });

  it("the bound itself is in range, on both sides", () => {
    const onValueChange = vi.fn();
    render(<DateInput aria-label="Stay" min="2026-08-10" max="2026-08-20" onValueChange={onValueChange} />);
    typeSeg("month", ["0", "8"]);
    typeSeg("day", ["2", "0"]);
    typeSeg("year", ["2", "0", "2", "6"]);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBe("2026-08-20");
    typeSeg("day", ["2", "1"]);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBeNull();
    expect(screen.getByText("Enter a date between 08/10/2026 and 08/20/2026")).toBeInTheDocument();
  });

  it("names the bound in the field's own format and era", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" era="be" max="2026-12-31" defaultValue="2027-01-05" />);
    expect(seg("Year")).toHaveTextContent("2570");
    expect(screen.getByText("Enter a date on or before 31/12/2569")).toBeInTheDocument();
  });

  it("a date-only bound admits any time on its own day", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="At" format="dd/MM/yyyy HH:mm" max="2026-08-20" defaultValue="2026-08-20T09:00" onValueChange={onValueChange} />);
    typeInto("Hour", ["2", "3"]);
    expect(onValueChange).toHaveBeenLastCalledWith("2026-08-20T23:00");
    expect(screen.queryByText(/Enter a date/)).not.toBeInTheDocument();
  });

  it("`outOfRange` is translatable, and called with the formatted bounds", () => {
    render(
      <DateInput label="Due" format="dd/MM/yyyy" min="2026-01-01" defaultValue="2025-06-01" labels={{ outOfRange: ({ min }) => `ต้องไม่ก่อน ${min ?? ""}` }} />
    );
    expect(screen.getByText("ต้องไม่ก่อน 01/01/2026")).toBeInTheDocument();
  });
});

describe("DateInput — the segments are described by the hint and the error", () => {
  it("announces the error on the element the user actually focuses", () => {
    // The hidden `Field.Control` is what Base UI registers, so its automatic `aria-describedby`
    // pointed at the error from an element no screen reader ever visits. A user tabbing in heard
    // "Month, spinbutton" and nothing else: the field went red and explained itself to sighted
    // users only.
    render(<DateInput label="Check-in" error="Pick a later date" />);
    const segments = screen.getAllByRole("spinbutton");
    expect(segments.length).toBeGreaterThan(1);
    for (const seg of segments) expect(seg).toHaveAccessibleDescription("Pick a later date");
  });

  it("describes them by the hint when there is no error", () => {
    render(<DateInput label="Check-in" hint="Any date this year" />);
    for (const seg of screen.getAllByRole("spinbutton")) expect(seg).toHaveAccessibleDescription("Any date this year");
  });

  it("lets the error REPLACE the hint, matching what renders", () => {
    // §6: the hint hides while an error shows, so describing a segment by both would announce a
    // message that is not on screen.
    render(<DateInput label="Check-in" hint="Any date this year" error="Pick a later date" />);
    const seg = screen.getAllByRole("spinbutton")[0]!;
    expect(seg).toHaveAccessibleDescription("Pick a later date");
    expect(screen.queryByText("Any date this year")).not.toBeInTheDocument();
  });

  it("describes nothing when there is neither", () => {
    render(<DateInput label="Check-in" />);
    expect(screen.getAllByRole("spinbutton")[0]!).not.toHaveAttribute("aria-describedby");
  });
});

describe("DateInput — retyping the year keeps Feb 29", () => {
  it("does not clamp the day while the year is half-typed", async () => {
    // `setDisp("year")` re-clamps the day to `daysInMonth(year, month)` — right when the year is
    // known, wrong on every keystroke of one being typed. Typing "2","0","2","4" over the year of
    // 2024-02-29 committed year `2` first, which clamps to `yearMin`, a non-leap year: the day
    // became 28 and the remaining digits restored 2024 over a date the user never entered.
    const onValueChange = vi.fn();
    render(<DateInput label="Due" defaultValue="2024-02-29" onValueChange={onValueChange} />);

    typeInto("Year", ["2", "0", "2", "4"]);

    expect(seg("Day")).toHaveAttribute("aria-valuenow", "29");
    expect(seg("Year")).toHaveAttribute("aria-valuenow", "2024");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-02-29");
  });

  it("REPORTS Feb 29 of a finished non-leap year — never pulls it to 28", () => {
    // It used to clamp: finishing 2023 under 29/02 turned the 29 into 28, rewriting a segment the
    // user had already typed while they were looking at another one.
    const onValueChange = vi.fn();
    render(<DateInput label="Due" defaultValue="2024-02-29" onValueChange={onValueChange} />);

    typeInto("Year", ["2", "0", "2", "3"]);

    expect(seg("Year")).toHaveAttribute("aria-valuenow", "2023");
    expect(seg("Day")).toHaveAttribute("aria-valuenow", "29");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(seg("Day")).toHaveAccessibleDescription("Enter a valid date");
  });
});

describe("DateInput — a half-typed year is not a value", () => {
  it("emits null until the 4th digit, then the date", () => {
    // Emitting `0002-02-29` on the first digit is what let DatePicker turn it into 1902-03-01 and
    // write Mar 1 back over the segments.
    const onValueChange = vi.fn();
    render(<DateInput label="Due" format="dd/MM/yyyy" onValueChange={onValueChange} />);
    typeInto("Day", ["2", "9"]);
    typeInto("Month", ["0", "2"]);
    onValueChange.mockClear();

    typeInto("Year", ["2", "0", "2"]);
    expect(onValueChange.mock.calls.map((c) => c[0])).toEqual([null, null, null]);
    typeInto("Year", ["8"]);
    expect(onValueChange).toHaveBeenLastCalledWith("2028-02-29");
  });

  it("a controlled parent echoing that null does not wipe the digits being typed", () => {
    render(<Controlled initial="2026-02-14" />);
    typeInto("Year", ["2", "0"]);
    expect(seg("Year")).toHaveTextContent("0020");
    expect(seg("Month")).toHaveTextContent("02");
    expect(seg("Day")).toHaveTextContent("14");
    typeInto("Year", ["2", "8"]);
    expect(seg("Year")).toHaveAttribute("aria-valuenow", "2028");
    expect(seg("Day")).toHaveAttribute("aria-valuenow", "14");
  });
});

describe("DateInput — a day the month does not have is reported, never repaired", () => {
  it("29/02 of a non-leap year: digits stay, value is null, the field says why", () => {
    const onValueChange = vi.fn();
    const { container } = render(<DateInput label="Due" format="dd/MM/yyyy" era="be" name="due" onValueChange={onValueChange} />);
    typeInto("Day", ["2", "9"]);
    typeInto("Month", ["0", "2"]);
    typeInto("Year", ["2", "5", "7", "0"]); // 2027

    expect(screen.getAllByRole("spinbutton").map((s) => s.textContent)).toEqual(["29", "02", "2570"]);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    expect(container.querySelector<HTMLInputElement>('input[name="due"]')?.value).toBe("");
  });

  it("a shorter month under a typed 31 keeps the 31 (no year needed — no year has 31/04)", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Due" format="dd/MM/yyyy" onValueChange={onValueChange} />);
    typeInto("Day", ["3", "1"]);
    typeInto("Month", ["0", "4"]);
    expect(seg("Day")).toHaveAttribute("aria-valuenow", "31");
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    typeInto("Year", ["2", "0", "2", "6"]);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("types the day against 31, not the month — `29` under Feb 2027 is not split into `9`", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2027-02-10" />);
    typeInto("Day", ["2", "9"]);
    expect(seg("Day")).toHaveAttribute("aria-valuenow", "29");
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
  });

  it("does not judge 29/02 while the year is still being typed", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" />);
    typeInto("Day", ["2", "9"]);
    typeInto("Month", ["0", "2"]);
    typeInto("Year", ["2", "0", "2"]);
    expect(screen.queryByText("Enter a valid date")).not.toBeInTheDocument();
  });

  it("fixing the day clears it and emits the date", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2027-02-10" onValueChange={onValueChange} />);
    typeInto("Day", ["3", "0"]);
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    typeInto("Day", ["2", "8"]);
    expect(screen.queryByText("Enter a valid date")).not.toBeInTheDocument();
    expect(onValueChange).toHaveBeenLastCalledWith("2027-02-28");
  });

  it("the field's own message wins over a caller's `error`, which returns once the date is real", () => {
    // The caller only sees `null`, so its message is about a value nobody typed — a form's "Required"
    // under a typed 30/02 tells the user they left the field empty.
    const { unmount } = render(<DateInput label="Due" defaultValue="2027-02-10" error="Required" />);
    typeInto("Day", ["3", "0"]);
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    expect(screen.queryByText("Required")).not.toBeInTheDocument();
    typeInto("Day", ["2", "8"]);
    expect(screen.getByText("Required")).toBeInTheDocument();
    unmount();

    render(<DateInput label="Due" defaultValue="2027-02-10" labels={{ invalidDate: "ไม่มีวันที่นี้" }} />);
    typeInto("Day", ["3", "0"]);
    expect(screen.getByText("ไม่มีวันที่นี้")).toBeInTheDocument();
  });

  it("an impossible paste is reported the same way, not pulled into the month", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Due" onValueChange={onValueChange} />);
    pasteInto("Month", "2027-02-30");
    expect(seg("Day")).toHaveAttribute("aria-valuenow", "30");
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
  });

  it("an arrow from an impossible day steps back INTO the month", () => {
    render(<DateInput label="Due" defaultValue="2027-04-30" />);
    typeInto("Day", ["3", "1"]);
    fireEvent.keyDown(seg("Day"), { key: "ArrowDown" });
    expect(seg("Day")).toHaveAttribute("aria-valuenow", "30");
    expect(screen.queryByText("Enter a valid date")).not.toBeInTheDocument();
  });
});

describe("DateInput — a segment out of its own range is reported, never rewritten", () => {
  it("month 13 stays 13", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2026-05-10" onValueChange={onValueChange} />);
    typeInto("Month", ["1", "3"]);
    expect(seg("Month")).toHaveTextContent("13");
    expect(seg("Month")).toHaveAttribute("aria-valuenow", "13");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
  });

  it("day 32 stays 32, and 00 is reported rather than left blank", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2026-05-10" />);
    typeInto("Day", ["3", "2"]);
    expect(seg("Day")).toHaveTextContent("32");
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
    typeInto("Day", ["0", "0"]);
    expect(seg("Day")).toHaveTextContent("00");
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
  });

  it("a lone 0 is still the start of 01–09, not an error", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2026-05-10" />);
    typeInto("Day", ["0"]);
    expect(screen.queryByText("Enter a valid date")).not.toBeInTheDocument();
  });

  it("an overflowing second digit no longer restarts the segment", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2026-05-10" />);
    typeInto("Month", ["1", "5"]);
    // Was: `5` (the overflow restarted on the latest digit) — a silent rewrite.
    expect(seg("Month")).toHaveTextContent("15");
  });

  it("a พ.ศ. year below 544 is no CE year at all — reported, digits kept", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Due" format="dd/MM/yyyy" era="be" defaultValue="2026-05-10" onValueChange={onValueChange} />);
    typeInto("Year", ["0", "1", "0", "0"]);
    expect(seg("Year")).toHaveTextContent("0100");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
  });

  it("hour 25 is a bad TIME, with its own message", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Start" format="HH:mm" defaultValue="09:30" onValueChange={onValueChange} />);
    typeInto("Hour", ["2", "5"]);
    expect(seg("Hour")).toHaveTextContent("25");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText("Enter a valid time")).toBeInTheDocument();
  });

  it("13 on a 12-hour clock is reported, not wrapped into 01", () => {
    render(<DateInput label="Start" format="hh:mm a" defaultValue="09:30" />);
    typeInto("Hour", ["1", "3"]);
    expect(seg("Hour")).toHaveTextContent("13");
    expect(screen.getByText("Enter a valid time")).toBeInTheDocument();
  });

  it("minute 75 (pasted — a typed `7` is already a whole minute) is reported", () => {
    render(<DateInput label="Start" format="HH:mm" defaultValue="09:30" />);
    pasteInto("Minute", "75");
    expect(seg("Minute")).toHaveTextContent("75");
    expect(screen.getByText("Enter a valid time")).toBeInTheDocument();
  });

  it("a bad date segment is named before a bad time segment", () => {
    render(<DateInput label="At" format="dd/MM/yyyy HH:mm" defaultValue="2026-05-10T09:30" />);
    typeInto("Hour", ["2", "5"]);
    typeInto("Month", ["1", "3"]);
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
  });

  it("an arrow from a reported value steps back INTO range", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2026-05-10" />);
    typeInto("Month", ["1", "3"]);
    fireEvent.keyDown(seg("Month"), { key: "ArrowDown" });
    expect(seg("Month")).toHaveTextContent("12");
    expect(screen.queryByText("Enter a valid date")).not.toBeInTheDocument();
  });

  it("Backspace clears a reported value", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2026-05-10" />);
    typeInto("Month", ["1", "3"]);
    fireEvent.keyDown(seg("Month"), { key: "Backspace" });
    expect(seg("Month")).toHaveTextContent("MM");
    expect(screen.queryByText("Enter a valid date")).not.toBeInTheDocument();
  });

  it("a lone out-of-range integer pasted into a segment is kept, not clamped", () => {
    render(<DateInput label="Due" format="dd/MM/yyyy" defaultValue="2026-05-10" />);
    pasteInto("Month", "14");
    expect(seg("Month")).toHaveTextContent("14");
    expect(screen.getByText("Enter a valid date")).toBeInTheDocument();
  });

  it("a controlled parent that echoes null keeps the reported digits on screen", () => {
    render(<Controlled initial="2026-05-10" />);
    typeInto("Month", ["1", "3"]);
    expect(seg("Month")).toHaveTextContent("13");
  });
});
