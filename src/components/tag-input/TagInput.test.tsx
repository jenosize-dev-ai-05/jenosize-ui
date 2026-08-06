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

// Geometry lives on TWO nested elements: the pill/caret ROW (padding + gap + wrap/scroll model)
// inside the static CHROME box (height + h-padding + outline + radius), so the scroll region's fade
// mask can never touch the edge. The row is the input's parent; the chrome is its grandparent.
const rowOf = (label: string) => screen.getByLabelText(label).parentElement as HTMLElement;
const shellOf = (label: string) => rowOf(label).parentElement as HTMLElement;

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

  it("respects max, rejects duplicates, and rejects via accept", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<TagInput label="Skills" defaultValue={["a", "b"]} max={2} />);
    await user.type(screen.getByLabelText("Skills"), "c{Enter}");
    expect(screen.queryByText("c")).not.toBeInTheDocument();

    rerender(<TagInput label="Skills" defaultValue={["a"]} />);
    await user.type(screen.getByLabelText("Skills"), "a{Enter}");
    expect(screen.getAllByText("a")).toHaveLength(1);

    rerender(<TagInput label="Emails" accept={(t) => t.includes("@")} />);
    const input = screen.getByLabelText("Emails");
    await user.type(input, "nope{Enter}");
    expect(screen.queryByText("nope")).not.toBeInTheDocument();
    expect(input).toHaveValue("nope"); // rejected input stays in the draft
  });

  it("splits a pasted list on the character each separator owns", async () => {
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

  it("`enter` owns the newline, so it alone splits a pasted multi-line list", async () => {
    // Regression: the old `string[]` prop derived the paste splitters from `s.length === 1`, so
    // `["Enter"]` produced an empty splitter set and the paste handler bailed out entirely.
    const user = userEvent.setup();
    render(<TagInput label="Skills" separators={["enter"]} />);
    await user.click(screen.getByLabelText("Skills"));
    await user.paste("alpha\nbravo");
    expect(screen.getByText("alpha")).toBeInTheDocument();
    expect(screen.getByText("bravo")).toBeInTheDocument();
  });

  it("a separator only splits its own character — an unconfigured one lands whole in the draft", async () => {
    const user = userEvent.setup();
    render(<TagInput label="Skills" separators={["enter", "semicolon"]} />);
    const input = screen.getByLabelText("Skills");
    await user.click(input);
    await user.paste("alpha, bravo");
    // No split, so the paste is not intercepted at all: the text sits in the draft (it becomes one
    // tag only once a separator key commits it) — nothing is guessed from a character we don't own.
    expect(input).toHaveValue("alpha, bravo");
    expect(screen.queryByText("alpha, bravo")).not.toBeInTheDocument();
  });

  it("`tab` commits the draft but never traps focus", async () => {
    const user = userEvent.setup();
    render(
      <>
        <TagInput label="Skills" separators={["enter", "comma", "tab"]} max={1} />
        <button type="button">after</button>
      </>
    );
    const input = screen.getByLabelText("Skills");
    await user.click(input);

    // A committed tag swallows the focus move, so you can keep typing tags.
    await user.keyboard("alpha{Tab}");
    expect(screen.getByText("alpha")).toBeInTheDocument();
    expect(document.activeElement).toBe(input);

    // An empty draft tabs out normally…
    await user.keyboard("{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "after" }));

    // …and so does a draft the control REJECTS (max is already reached) — otherwise the text
    // would be stuck in the box with no way to leave the field by keyboard.
    await user.click(input);
    await user.keyboard("bravo{Tab}");
    expect(screen.queryByText("bravo")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "after" }));
  });

  it("md shell is UUI 1:1: text-md + px-3, left-tightened to pl-2 with pills; row is py-2 gap-1.5", () => {
    render(<TagInput label="Skills" defaultValue={["a"]} />);
    // The edge is an inset OUTLINE, not a ring — it paints on top of children so a full-height
    // add-on divider can't cover it. Same recipe as Input/NumberInput/Select.
    for (const c of ["min-h-10", "text-md", "px-3", "pl-2", "rounded-lg", "shadow-xs", "outline-1", "-outline-offset-1", "outline-primary"]) {
      expect(shellOf("Skills").className).toContain(c);
    }
    expect(shellOf("Skills").className).not.toContain("px-3.5");
    expect(shellOf("Skills").className).not.toContain("ring-1");
    for (const c of ["py-2", "gap-1.5"]) {
      expect(rowOf("Skills").className).toContain(c);
    }
  });

  it("sm shell with pills drops to py-1.5; empty md shell keeps symmetric px-3", () => {
    const first = render(<TagInput label="Skills" size="sm" defaultValue={["a"]} />);
    expect(rowOf("Skills").className).toContain("py-1.5");
    expect(shellOf("Skills").className).toContain("text-sm");
    first.unmount();

    render(<TagInput label="Skills" />); // fresh render — uncontrolled tags state is internal
    expect(shellOf("Skills").className).toContain("px-3");
    expect(shellOf("Skills").className).not.toContain("pl-2");
    expect(rowOf("Skills").className).toContain("py-2");
  });

  it("maxRows is a CAP: unset wraps + auto-resizes, ={1} is one sideways-scrolling line, ={n>1} wraps then scrolls vertically", () => {
    // unset — uncapped: wraps and grows to fit. No vertical scroll; sideways only as the
    // escape hatch for a lone over-long tag.
    const uncapped = render(<TagInput label="Skills" defaultValue={["a", "b"]} />);
    expect(rowOf("Skills").className).toContain("flex-wrap");
    expect(rowOf("Skills").className).toContain("overflow-x-auto");
    expect(rowOf("Skills").className).not.toContain("overflow-y-auto");
    expect(rowOf("Skills").style.maxHeight).toBe("");
    uncapped.unmount();

    // ={1} — one row, sideways scroll, no scrollbar (the edge fade is the affordance).
    const one = render(<TagInput label="Skills" maxRows={1} defaultValue={["a", "b"]} />);
    for (const c of ["flex-nowrap", "overflow-x-auto", "scrollbar-none"]) {
      expect(rowOf("Skills").className).toContain(c);
    }
    expect(rowOf("Skills").className).not.toContain("flex-wrap");
    one.unmount();

    // ={n>1} — wrap, capped, vertical scroll.
    render(<TagInput label="Skills" maxRows={2} defaultValue={["a", "b"]} />);
    for (const c of ["flex-wrap", "overflow-y-auto", "scrollbar-thin"]) {
      expect(rowOf("Skills").className).toContain(c);
    }
    expect(rowOf("Skills").className).not.toContain("scrollbar-none");
  });

  it("pills never shrink or wrap their label — the row scrolls instead", () => {
    render(<TagInput label="Skills" defaultValue={["pneumonoultramicroscopicsilicovolcanoconiosis-an-absurdly-long-single-word-tag"]} />);
    const pill = pillOf("pneumonoultramicroscopicsilicovolcanoconiosis-an-absurdly-long-single-word-tag");
    expect(pill.className).toContain("shrink-0");
    expect(pill.className).toContain("whitespace-nowrap");
    expect(pill.className).not.toContain("break-words");
    expect(pill.className).not.toContain("truncate");
  });

  it("pills carry the roving focus ring recipe", () => {
    render(<TagInput label="Skills" defaultValue={["a"]} />);
    const pill = pillOf("a");
    expect(pill.tabIndex).toBe(-1);
    expect(pill.className).toContain("focus-visible:ring-2");
    expect(pill.className).toContain("focus-visible:ring-focus-ring");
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
    expect(third.container.querySelector("[class*='outline-error_subtle']")).not.toBeNull();
  });

  it("error marks invalid and reddens the asterisk", () => {
    render(<TagInput label="Skills" required error="Add a tag" />);
    expect(screen.getByLabelText(/Skills/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("*").className).toContain("text-error-primary");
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
  // `maxRows` is a row COUNT. `0` type-checks and then produces a cap no content can fit inside —
  // the old code just clamped it and rendered something broken. Warned at the ONE shared row helper
  // (`field/tag-row.tsx`), so Select and Combobox inherit the same tripwire.
  it("warns when `maxRows` is not a positive integer", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<TagInput label="Skills" maxRows={0} defaultValue={["a"]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`maxRows` must be a positive integer"));

    warn.mockClear();
    render(<TagInput label="Skills" maxRows={2} defaultValue={["a"]} />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
