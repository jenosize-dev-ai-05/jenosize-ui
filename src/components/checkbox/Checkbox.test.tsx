import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("renders with an accessible name from the label", () => {
    render(<Checkbox label="Accept terms" />);
    expect(screen.getByRole("checkbox", { name: "Accept terms" })).toBeInTheDocument();
  });

  it("toggling fires onCheckedChange with the next value", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Subscribe" onCheckedChange={onCheckedChange} />);
    await user.click(screen.getByRole("checkbox", { name: "Subscribe" }));
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
  });

  it("indeterminate sets aria-checked=mixed", () => {
    render(<Checkbox label="All" indeterminate />);
    expect(screen.getByRole("checkbox", { name: "All" })).toHaveAttribute("aria-checked", "mixed");
  });

  it("disabled does not toggle and shows the not-allowed cursor", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Locked" disabled onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole("checkbox", { name: "Locked" });
    expect(box.className).toContain("cursor-not-allowed");
    await user.click(box);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("invalid marks the control aria-invalid and renders the error message", () => {
    render(<Checkbox label="Agree" error="You must agree" />);
    expect(screen.getByText("You must agree")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute("aria-invalid", "true");
  });

  it("has no axe violations", async () => {
    const { container } = render(<Checkbox label="Accept terms" description="Required to continue" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
