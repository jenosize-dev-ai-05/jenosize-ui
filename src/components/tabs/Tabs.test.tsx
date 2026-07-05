import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Tabs } from "./Tabs";

/** Fixed three-tab harness — Overview (default), Members (count 8), Billing (disabled). */
function Harness({ variant, onValueChange }: { variant?: "underline" | "pill"; onValueChange?: (value: string) => void }) {
  return (
    <Tabs defaultValue="overview" variant={variant} onValueChange={onValueChange}>
      <Tabs.List aria-label="Sections">
        <Tabs.Tab value="overview">Overview</Tabs.Tab>
        <Tabs.Tab value="members" count={8}>
          Members
        </Tabs.Tab>
        <Tabs.Tab value="billing" disabled>
          Billing
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="overview">Overview content</Tabs.Panel>
      <Tabs.Panel value="members">Members content</Tabs.Panel>
      <Tabs.Panel value="billing">Billing content</Tabs.Panel>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("renders a named tablist; the default tab is selected and only its panel is shown", () => {
    render(<Harness />);
    expect(screen.getByRole("tablist", { name: "Sections" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Overview content");
    expect(screen.queryByText("Members content")).not.toBeInTheDocument();
  });

  it("clicking a tab activates it and swaps the visible panel", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);

    await user.click(screen.getByRole("tab", { name: "Members" }));

    expect(onValueChange).toHaveBeenCalledWith("members", expect.anything());
    expect(screen.getByRole("tab", { name: "Members" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Members content");
    expect(screen.queryByText("Overview content")).not.toBeInTheDocument();
  });

  it("arrow keys move the active tab (activateOnFocus) and never land on the disabled tab", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab(); // roving tabindex → focuses the selected (Overview) tab
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Members" })).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowRight}"); // next enabled tab is Billing (disabled) → skipped
    expect(screen.queryByText("Billing content")).not.toBeInTheDocument();
  });

  it("a disabled tab is marked, skipped, and non-interactive", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);

    const billing = screen.getByRole("tab", { name: "Billing" });
    expect(billing).toHaveAttribute("data-disabled");
    expect(billing.className).toContain("data-[disabled]:opacity-50");

    await user.click(billing);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByText("Billing content")).not.toBeInTheDocument();
  });

  it("resolves the fixed states to semantic token classes (no raw ramp)", () => {
    render(<Harness variant="underline" />);
    const tab = screen.getByRole("tab", { name: "Overview" });

    // semibold at every state (no weight-change reflow), outset outline focus, brand active color
    expect(tab.className).toContain("font-semibold");
    expect(tab.className).toContain("outline-ring");
    expect(tab.className).toContain("focus-visible:outline-2");
    expect(tab.className).toContain("data-[active]:text-fg-brand");
    // motion pinned to the house recipe (Button/Checkbox/Radio parity), not the Tailwind default
    expect(tab.className).toContain("transition-colors");
    expect(tab.className).toContain("duration-100");
    expect(tab.className).toContain("ease-linear");
    // hover moves ONE ramp step (fg-muted -> fg-secondary), never all the way to text-fg
    expect(tab.className).toContain("enabled:not-data-[active]:hover:text-fg-secondary");
    expect(tab.className).not.toContain("hover:text-fg ");
    // disabled fades via opacity (keeps the label color), not a gray swap
    expect(tab.className).toContain("data-[disabled]:cursor-not-allowed");
    expect(tab.className).toContain("data-[disabled]:opacity-50");
    expect(tab.className).not.toContain("text-fg-disabled");
    // no raw ramp stops leaked through the semantic layer
    expect(tab.className).not.toMatch(/(?:bg|text|border|ring|outline)-(?:gray|brand|success|warning|error)-\d{2,3}\b/);
  });

  it("pins a 20px icon at both sizes (Button parity — no thin 16px icon at sm)", () => {
    const { rerender } = render(
      <Tabs defaultValue="a" size="sm">
        <Tabs.List aria-label="Sizes">
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">A content</Tabs.Panel>
      </Tabs>
    );
    expect(screen.getByRole("tab", { name: "A" }).className).toContain("[&_svg]:size-5");

    rerender(
      <Tabs defaultValue="a" size="md">
        <Tabs.List aria-label="Sizes">
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">A content</Tabs.Panel>
      </Tabs>
    );
    expect(screen.getByRole("tab", { name: "A" }).className).toContain("[&_svg]:size-5");
  });

  it("the count badge is decorative (aria-hidden), excluded from the tab name, and brand-soft when active", () => {
    render(<Harness />);
    expect(screen.getByRole("tab", { name: "Members" })).toHaveAccessibleName("Members");

    const badge = screen.getByText("8");
    expect(badge).toHaveAttribute("aria-hidden", "true");
    // neutral chip = the house Badge gray-soft recipe (visible on the pill's gray-100 track)
    expect(badge.className).toContain("bg-bg-subtle");
    expect(badge.className).toContain("text-fg-secondary");
    expect(badge.className).toContain("ring-1");
    expect(badge.className).toContain("ring-inset");
    expect(badge.className).toContain("ring-border");
    // active chip = the Badge brand-soft recipe
    expect(badge.className).toContain("group-data-[active]:bg-bg-brand-soft");
    expect(badge.className).toContain("group-data-[active]:text-fg-brand");
    expect(badge.className).toContain("group-data-[active]:ring-utility-brand-border");
    // the chip animates in lockstep with the tab label (same pinned motion recipe)
    expect(badge.className).toContain("transition-colors");
    expect(badge.className).toContain("duration-100");
    expect(badge.className).toContain("ease-linear");
  });

  it("renders the leadingIcon and trailing slots as decorative, without polluting the tab name", () => {
    render(
      <Tabs defaultValue="home">
        <Tabs.List aria-label="Nav">
          <Tabs.Tab value="home" leadingIcon={<svg data-testid="lead" />} trailing={<svg data-testid="trail" />}>
            Home
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="home">Home content</Tabs.Panel>
      </Tabs>
    );
    expect(screen.getByRole("tab", { name: "Home" })).toHaveAccessibleName("Home");
    expect(screen.getByTestId("lead").parentElement).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("trail").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("keepMounted keeps a hidden panel in the DOM", () => {
    render(
      <Tabs defaultValue="a">
        <Tabs.List aria-label="Kept">
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Tab value="b">B</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Panel A</Tabs.Panel>
        <Tabs.Panel value="b" keepMounted>
          Panel B
        </Tabs.Panel>
      </Tabs>
    );
    // B is inactive but keepMounted → its content stays rendered (just hidden)
    expect(screen.getByText("Panel B")).toBeInTheDocument();
  });

  it("warns in dev when Tabs.List has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Tabs defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">A content</Tabs.Panel>
      </Tabs>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("aria-label"));
    warn.mockRestore();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
