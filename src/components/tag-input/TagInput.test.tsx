import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { TagInput } from "./TagInput";
import { TagInputOuter } from "./TagInputOuter";

function pillOf(text: string): HTMLElement {
  const pill = screen.getByText(text).closest<HTMLElement>("[data-tag-pill]");
  if (!pill) throw new Error(`no pill for ${text}`);
  return pill;
}

const shellOf = (label: string) => screen.getByLabelText(label).parentElement as HTMLElement;

describe("TagInput", () => {
  it("adds a tag on Enter and removes it via the pill button (firing onTagAdded/onTagRemoved)", async () => {
    const user = userEvent.setup();
    const onTagAdded = vi.fn();
    const onTagRemoved = vi.fn();
    render(<TagInput label="Skills" onTagAdded={onTagAdded} onTagRemoved={onTagRemoved} />);
    const input = screen.getByLabelText("Skills");
    await user.type(input, "react{Enter}");
    expect(screen.getByText("react")).toBeInTheDocument();
    expect(onTagAdded).toHaveBeenCalledWith("react");

    await user.click(screen.getByRole("button", { name: "Remove react" }));
    expect(screen.queryByText("react")).not.toBeInTheDocument();
    expect(onTagRemoved).toHaveBeenCalledWith("react");
  });

  it("Backspace on an empty draft focuses the last pill (UUI roving model); Backspace again removes it", async () => {
    const user = userEvent.setup();
    render(<TagInput label="Skills" defaultValue={["a", "b"]} />);
    const input = screen.getByLabelText("Skills");
    await user.click(input);

    await user.keyboard("{Backspace}"); // focuses — does NOT delete
    expect(screen.getByText("b")).toBeInTheDocument();
    expect(document.activeElement).toBe(pillOf("b"));

    await user.keyboard("{Backspace}"); // removes the focused pill; focus slides to the remaining pill
    expect(screen.queryByText("b")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(pillOf("a"));

    await user.keyboard("{Delete}"); // removing the last remaining pill returns focus to the input
    expect(screen.queryByText("a")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(input);
  });

  it("ArrowLeft focuses the last pill; arrows walk the pills; ArrowRight past the last returns to the input", async () => {
    const user = userEvent.setup();
    render(<TagInput label="Skills" defaultValue={["a", "b"]} />);
    const input = screen.getByLabelText("Skills");
    await user.click(input);

    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(pillOf("b"));
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(pillOf("a"));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(pillOf("b"));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(input);
  });

  it("respects max, rejects duplicates, and rejects via validate", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<TagInput label="Skills" defaultValue={["a", "b"]} max={2} />);
    await user.type(screen.getByLabelText("Skills"), "c{Enter}");
    expect(screen.queryByText("c")).not.toBeInTheDocument();

    rerender(<TagInput label="Skills" defaultValue={["a"]} />);
    await user.type(screen.getByLabelText("Skills"), "a{Enter}");
    expect(screen.getAllByText("a")).toHaveLength(1);

    rerender(<TagInput label="Emails" validate={(t) => t.includes("@")} />);
    const input = screen.getByLabelText("Emails");
    await user.type(input, "nope{Enter}");
    expect(screen.queryByText("nope")).not.toBeInTheDocument();
    expect(input).toHaveValue("nope"); // rejected input stays in the draft
  });

  it("splits pasted text on single-char separators", async () => {
    const user = userEvent.setup();
    const onTagAdded = vi.fn();
    render(<TagInput label="Skills" onTagAdded={onTagAdded} />);
    await user.click(screen.getByLabelText("Skills"));
    await user.paste("alpha, bravo, charlie");
    for (const t of ["alpha", "bravo", "charlie"]) {
      expect(screen.getByText(t)).toBeInTheDocument();
      expect(onTagAdded).toHaveBeenCalledWith(t);
    }
  });

  it("md shell is UUI 1:1: text-md + px-3, left-tightened to pl-2 with pills; row is py-2 gap-1.5", () => {
    render(<TagInput label="Skills" defaultValue={["a"]} />);
    const shell = screen.getByLabelText("Skills").parentElement as HTMLElement;
    for (const c of ["min-h-10", "text-md", "px-3", "pl-2", "py-2", "gap-1.5", "rounded-md", "shadow-xs", "ring-1", "ring-inset", "ring-border-strong"]) {
      expect(shell.className).toContain(c);
    }
    expect(shell.className).not.toContain("px-3.5");
  });

  it("sm shell with pills drops to py-1.5; empty md shell keeps symmetric px-3", () => {
    const first = render(<TagInput label="Skills" size="sm" defaultValue={["a"]} />);
    expect(shellOf("Skills").className).toContain("py-1.5");
    expect(shellOf("Skills").className).toContain("text-sm");
    first.unmount();

    render(<TagInput label="Skills" />); // fresh render — uncontrolled tags state is internal
    expect(shellOf("Skills").className).toContain("px-3");
    expect(shellOf("Skills").className).not.toContain("pl-2");
    expect(shellOf("Skills").className).toContain("py-2");
  });

  it("pills carry the roving focus ring recipe", () => {
    render(<TagInput label="Skills" defaultValue={["a"]} />);
    const pill = pillOf("a");
    expect(pill.tabIndex).toBe(-1);
    expect(pill.className).toContain("focus-visible:ring-2");
    expect(pill.className).toContain("focus-visible:ring-ring");
  });

  it("outer variant renders the pills in a gap-1.5 block (mt-0.5 at md) and hides the hint while pills exist", () => {
    const first = render(<TagInputOuter label="Recipients" hint="Add someone." defaultValue={["x@acme.com"]} />);
    expect(screen.getByText("x@acme.com")).toBeInTheDocument();
    expect(screen.queryByText("Add someone.")).not.toBeInTheDocument(); // UUI: pill block replaces the hint
    const block = pillOf("x@acme.com").parentElement as HTMLElement;
    expect(block.className).toContain("gap-1.5");
    expect(block.className).toContain("mt-0.5");
    first.unmount();

    const second = render(<TagInputOuter label="Recipients" hint="Add someone." />); // fresh — uncontrolled state is internal
    expect(screen.getByText("Add someone.")).toBeInTheDocument(); // hint shows while empty
    second.unmount();

    const third = render(<TagInputOuter label="Recipients" hint="Add someone." error="Required." defaultValue={["x@acme.com"]} />);
    expect(screen.getByText("Required.")).toBeInTheDocument(); // error always shows
    expect(third.container.querySelector("[class*='ring-border-error']")).not.toBeNull();
  });

  it("error marks invalid and reddens the asterisk", () => {
    render(<TagInput label="Skills" required error="Add a tag" />);
    expect(screen.getByLabelText(/Skills/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("*").className).toContain("text-fg-error");
  });

  // NOTE: maxRows caps the height by MEASURING the rendered row (see useTagRowCap). jsdom does
  // no layout (getBoundingClientRect → 0, ResizeObserver is a stub), so the computed max-height,
  // fade mask, and items-start toggle can't be asserted here — those are verified visually.
  // These tests only confirm the scroll wiring is applied when maxRows is set.
  it("maxRows enables scroll on the inner shell", () => {
    render(<TagInput label="Skills" defaultValue={["a", "b", "c"]} maxRows={3} />);
    const shell = screen.getByLabelText("Skills").parentElement as HTMLElement;
    expect(shell.className).toContain("overflow-y-auto");
  });

  it("maxRows enables scroll on the outer pill block", () => {
    const { container } = render(<TagInputOuter label="Emails" defaultValue={["a@b.com", "c@d.com"]} maxRows={2} />);
    const block = container.querySelector<HTMLElement>(".overflow-y-auto");
    expect(block).not.toBeNull();
  });

  it("has no axe violations (inner + outer)", async () => {
    const { container } = render(
      <div>
        <TagInput label="Skills" defaultValue={["react", "ts"]} />
        <TagInputOuter label="Emails" defaultValue={["a@b.com"]} />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
