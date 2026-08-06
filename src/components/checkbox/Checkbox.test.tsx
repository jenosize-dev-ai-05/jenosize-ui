import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Checkbox, CheckboxGroup } from "./Checkbox";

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

  it("box carries the UUI 1:1 geometry per size (md size-4/rounded-xs, lg size-5/rounded-sm)", () => {
    render(
      <div>
        <Checkbox aria-label="Medium" />
        <Checkbox size="lg" aria-label="Large" />
      </div>
    );
    const md = screen.getByRole("checkbox", { name: "Medium" });
    const lg = screen.getByRole("checkbox", { name: "Large" });
    for (const cls of ["size-4", "rounded-xs", "ring-1", "ring-inset", "ring-border-strong"]) {
      expect(md.className).toContain(cls);
    }
    for (const cls of ["size-5", "rounded-sm", "data-[checked]:bg-bg-brand", "data-[checked]:ring-border-brand-solid"]) {
      expect(lg.className).toContain(cls);
    }
  });

  it("keeps BOTH glyphs mounted and crossfades them off the box's data state (UUI opacity fade, no pop)", () => {
    const { container } = render(<Checkbox aria-label="Fade" defaultChecked />);
    const box = screen.getByRole("checkbox", { name: "Fade" });
    expect(box.className).toContain("group/box");
    const glyphs = container.querySelectorAll("svg");
    expect(glyphs).toHaveLength(2); // dash + check, both always in the DOM
    const [dash, check] = [...glyphs];
    for (const glyph of [dash, check]) {
      expect(glyph?.getAttribute("class")).toContain("absolute");
      expect(glyph?.getAttribute("class")).toContain("opacity-0");
      expect(glyph?.getAttribute("class")).toContain("transition-opacity");
    }
    expect(dash?.getAttribute("class")).toContain("group-data-[indeterminate]/box:opacity-100");
    expect(check?.getAttribute("class")).toContain("group-data-[checked]/box:opacity-100");
  });

  it("disabled does not toggle and shows the not-allowed cursor + faded box", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Locked" disabled onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole("checkbox", { name: "Locked" });
    for (const cls of ["cursor-not-allowed", "opacity-50", "data-[unchecked]:bg-bg-muted"]) {
      expect(box.className).toContain(cls);
    }
    await user.click(box);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("invalid marks the control aria-invalid, paints the error ring, and renders the error message", () => {
    render(<Checkbox label="Agree" error="You must agree" />);
    expect(screen.getByText("You must agree")).toBeInTheDocument();
    const box = screen.getByRole("checkbox", { name: "Agree" });
    expect(box).toHaveAttribute("aria-invalid", "true");
    for (const cls of ["ring-border-error", "outline-ring-error"]) {
      expect(box.className).toContain(cls);
    }
  });

  it("bordered wraps the box + text in a card that highlights its border on check", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Marketing" hint="Card style." bordered />);
    const box = screen.getByRole("checkbox", { name: "Marketing" });
    const card = box.closest("label") as HTMLElement;
    expect(card.className).toContain("rounded-xl");
    // Inset ring, never a border — so checking the option cannot resize its card (src/lib/surface.ts).
    expect(card.className).toContain("ring-1 ring-border ring-inset");
    expect(card.className).toContain("has-[[data-checked]]:ring-2");
    expect(card.className).toContain("has-[[data-checked]]:ring-border-brand");
    expect(box).not.toHaveAttribute("data-checked");
    await user.click(box);
    expect(box).toHaveAttribute("data-checked");
  });

  it("the whole row is clickable — clicking the hint text toggles the box (locked OptionRow decision)", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Notify" hint="Click me too" bordered onCheckedChange={onCheckedChange} />);
    await user.click(screen.getByText("Click me too"));
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
  });

  it("has no axe violations (plain and bordered)", async () => {
    const { container } = render(
      <div>
        <Checkbox label="Accept terms" hint="Required to continue" />
        <Checkbox label="Marketing emails" hint="Product news" bordered defaultChecked />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

/** Controlled group with an explicit-allValues parent (the bulk-selection table pattern). */
function ControlledMembers() {
  const [value, setValue] = React.useState<string[]>(["olivia"]);
  return (
    <CheckboxGroup aria-label="Members" value={value} onValueChange={setValue} allValues={["olivia", "phoenix"]}>
      <Checkbox parent aria-label="Select all members" />
      <Checkbox value="olivia" aria-label="Select Olivia" />
      <Checkbox value="phoenix" aria-label="Select Phoenix" />
    </CheckboxGroup>
  );
}

describe("CheckboxGroup", () => {
  const TOPICS = [
    { value: "marketing", label: "Marketing emails" },
    { value: "product", label: "Product updates" },
    { value: "security", label: "Security alerts" },
  ];

  it("renders a named group with one checkbox per option and honors defaultValue", () => {
    render(<CheckboxGroup aria-label="Topics" options={TOPICS} defaultValue={["product"]} />);
    expect(screen.getByRole("group", { name: "Topics" })).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getByRole("checkbox", { name: "Product updates" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("checkbox", { name: "Marketing emails" })).toHaveAttribute("aria-checked", "false");
  });

  it("names the group from a visible `label` (aria-labelledby) and swaps hint→error", () => {
    const { rerender } = render(<CheckboxGroup label="Notifications" hint="Pick what you want to hear about." options={TOPICS} />);
    // The visible group label supplies the group's accessible name.
    expect(screen.getByRole("group", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.getByText("Pick what you want to hear about.")).toBeInTheDocument();

    rerender(<CheckboxGroup label="Notifications" hint="Pick what you want to hear about." error="Choose at least one." options={TOPICS} />);
    expect(screen.getByText("Choose at least one.")).toBeInTheDocument();
    expect(screen.queryByText("Pick what you want to hear about.")).not.toBeInTheDocument();
  });

  it("toggling a child reports the next value array via onValueChange", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<CheckboxGroup aria-label="Topics" options={TOPICS} defaultValue={["marketing"]} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("checkbox", { name: "Security alerts" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(["marketing", "security"]);
  });

  it("selectAllLabel renders a tri-state parent: mixed on partial, ticks everything on click", async () => {
    const user = userEvent.setup();
    render(<CheckboxGroup aria-label="Topics" options={TOPICS} defaultValue={["marketing"]} selectAllLabel="Select all" />);
    const parent = screen.getByRole("checkbox", { name: "Select all" });
    expect(parent).toHaveAttribute("aria-checked", "mixed"); // 1 of 3 → indeterminate dash
    await user.click(parent);
    expect(parent).toHaveAttribute("aria-checked", "true");
    for (const topic of TOPICS) {
      expect(screen.getByRole("checkbox", { name: topic.label })).toHaveAttribute("aria-checked", "true");
    }
  });

  it("cascades size / disabled / invalid to every child (a child's own prop wins)", () => {
    render(
      <div>
        <CheckboxGroup aria-label="Prefs" size="lg" disabled options={[{ value: "a", label: "Alpha" }]}>
          <Checkbox value="b" label="Beta" size="md" />
        </CheckboxGroup>
        <CheckboxGroup aria-label="Legal" invalid options={[{ value: "c", label: "Gamma" }]} />
      </div>
    );
    const alpha = screen.getByRole("checkbox", { name: "Alpha" });
    expect(alpha.className).toContain("size-5"); // inherited lg
    expect(alpha.className).toContain("opacity-50"); // inherited disabled
    expect(alpha).toHaveAttribute("data-disabled");
    expect(screen.getByRole("checkbox", { name: "Beta" }).className).toContain("size-4"); // own size (md) wins
    expect(screen.getByRole("checkbox", { name: "Gamma" }).className).toContain("ring-border-error"); // inherited invalid
  });

  it("error renders the message below the group and implies invalid", () => {
    render(<CheckboxGroup aria-label="Topics" options={TOPICS} error="Pick at least one topic" />);
    expect(screen.getByText("Pick at least one topic")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Marketing emails" }).className).toContain("ring-border-error");
  });

  it("children escape hatch: composes with an explicit allValues parent (bulk-selection table pattern)", async () => {
    const user = userEvent.setup();
    render(<ControlledMembers />);
    const parent = screen.getByRole("checkbox", { name: "Select all members" });
    expect(parent).toHaveAttribute("aria-checked", "mixed");
    await user.click(screen.getByRole("checkbox", { name: "Select Phoenix" }));
    expect(parent).toHaveAttribute("aria-checked", "true");
  });

  it("has no axe violations (options + select-all parent)", async () => {
    const { container } = render(<CheckboxGroup aria-label="Topics" options={TOPICS} selectAllLabel="Select all" defaultValue={["product"]} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
