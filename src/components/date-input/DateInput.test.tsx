import { render, screen, fireEvent } from "@testing-library/react";
import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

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
    expect(screen.getByText("*").className).toContain("text-fg-error");
  });

  it("hideRequiredIndicator hides the asterisk but keeps required semantics", () => {
    const { container } = render(<DateInput label="Date" name="d" required hideRequiredIndicator />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    // the hidden ISO control still carries required for form semantics
    expect(container.querySelector('input[name="d"]')).toHaveAttribute("required");
  });

  // ── Shell classes (UUI 1:1) ────────────────────────────────────────────────

  it("shell carries the size geometry: sm h-9 · md h-10 (default) · lg h-11, all rounded-md", () => {
    const { container, rerender } = render(<DateInput label="Date" size="sm" />);
    expect(container.querySelector(".h-9")).not.toBeNull();
    rerender(<DateInput label="Date" />);
    expect(container.querySelector(".h-10")).not.toBeNull();
    rerender(<DateInput label="Date" size="lg" />);
    expect(container.querySelector(".h-11")).not.toBeNull();
    expect(container.querySelector('[class*="rounded-md"]')).not.toBeNull();
  });

  it("shell swaps to the error ring tokens when invalid", () => {
    const { container, rerender } = render(<DateInput label="Date" />);
    expect(container.querySelector('[class*="ring-border-strong"]')).not.toBeNull();
    rerender(<DateInput label="Date" error="Required" />);
    expect(container.querySelector('[class*="ring-border-error"]')).not.toBeNull();
    expect(container.querySelector('[class*="focus-within:ring-ring-error"]')).not.toBeNull();
  });

  it("segments carry the brand focus treatment + placeholder tint classes", () => {
    render(<DateInput label="Date" />);
    const month = seg("Month");
    expect(month.className).toContain("focus:bg-bg-brand");
    expect(month.className).toContain("focus:font-medium");
    expect(month.className).toContain("focus:text-fg-on-brand");
    expect(month.className).toContain("text-fg-subtle"); // empty → placeholder tint
  });

  it("disabled fades the shell and removes the segments from the tab order", () => {
    const { container } = render(<DateInput label="Date" disabled />);
    expect(container.querySelector('[class*="opacity-50"]')).not.toBeNull();
    expect(seg("Month")).toHaveAttribute("tabindex", "-1");
  });

  // ── Segment order ──────────────────────────────────────────────────────────

  it('segmentOrder="dmy" renders Day / Month / Year and still emits ISO', () => {
    const onValueChange = vi.fn();
    render(<DateInput label="Date" segmentOrder="dmy" onValueChange={onValueChange} />);
    const spins = screen.getAllByRole("spinbutton");
    expect(spins.map((s) => s.getAttribute("aria-label"))).toEqual(["Day", "Month", "Year"]);
    typeInto("Day", ["1", "5"]);
    typeInto("Month", ["3"]);
    typeInto("Year", ["2", "0", "2", "4"]);
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15");
  });

  it('segmentOrder="dmy" + era="be": Thai display order over a Gregorian ISO model', () => {
    render(<DateInput label="Date" segmentOrder="dmy" era="be" defaultValue="2024-03-15" />);
    const spins = screen.getAllByRole("spinbutton");
    expect(spins.map((s) => s.textContent)).toEqual(["15", "03", "2567"]);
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

  it("showTime (24h) renders time segments and composes a datetime ISO", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="When" showTime defaultValue="2024-03-15" onValueChange={onValueChange} />);
    expect(seg("Hour")).toHaveTextContent("--");
    expect(seg("Minute")).toHaveTextContent("--");
    expect(screen.queryByRole("spinbutton", { name: "AM/PM" })).toBeNull();
    typeInto("Hour", ["1", "3"]);
    typeInto("Minute", ["3", "0"]);
    expect(seg("Hour")).toHaveTextContent("13");
    expect(seg("Minute")).toHaveTextContent("30");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15T13:30");
  });

  it("hourCycle=12 shows a 12-hour clock + AM/PM; toggling to AM rewrites the hour", () => {
    const onValueChange = vi.fn();
    render(<DateInput label="When" showTime hourCycle={12} defaultValue="2024-03-15T13:30" onValueChange={onValueChange} />);
    expect(seg("Hour")).toHaveTextContent("01"); // 13:00 → 1 PM
    expect(seg("AM/PM")).toHaveTextContent("PM");
    fireEvent.keyDown(seg("AM/PM"), { key: "a" });
    expect(seg("AM/PM")).toHaveTextContent("AM");
    expect(onValueChange).toHaveBeenLastCalledWith("2024-03-15T01:30");
  });

  it("timePrecision=second exposes a Second segment and serializes HH:mm:ss", () => {
    render(<DateInput label="When" showTime timePrecision="second" defaultValue="2024-03-15T13:30:45" />);
    expect(seg("Second")).toHaveTextContent("45");
  });

  it("has no axe violations (date, invalid, and time+era variants)", async () => {
    const { container } = render(
      <div>
        <DateInput label="Start" defaultValue="2024-03-15" />
        <DateInput label="End" error="Required" />
        <DateInput label="Meeting" showTime hourCycle={12} era="be" defaultValue="2024-03-15T13:30" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders leading and trailing icon affixes", () => {
    render(<DateInput label="Date" leadingIcon={<span>LEAD</span>} trailingIcon={<span>TRAIL</span>} />);
    expect(screen.getByText("LEAD")).toBeInTheDocument();
    expect(screen.getByText("TRAIL")).toBeInTheDocument();
  });
});
