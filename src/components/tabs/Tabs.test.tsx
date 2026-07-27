import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "../badge/Badge";

import { Tabs, type TabItem } from "./Tabs";

/** Fixed three-tab harness — Overview (default), Members (trailing count Badge), Billing (disabled). */
function Harness({ variant, onValueChange }: { variant?: "underline" | "pill"; onValueChange?: (value: string) => void }) {
  const items: TabItem[] = [
    { value: "overview", label: "Overview", content: "Overview content" },
    { value: "members", label: "Members", trailing: <Badge>8</Badge>, content: "Members content" },
    { value: "billing", label: "Billing", disabled: true, content: "Billing content" },
  ];
  return <Tabs aria-label="Sections" defaultValue="overview" variant={variant} onValueChange={onValueChange} items={items} />;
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

  it("steps the icon 16px → 20px → 20px and text sm → sm → md across the three sizes", () => {
    const items: TabItem[] = [{ value: "a", label: "A", content: "A content" }];
    const { rerender } = render(<Tabs aria-label="Sizes" defaultValue="a" size="sm" items={items} />);
    let cls = screen.getByRole("tab", { name: "A" }).className;
    expect(cls).toContain("[&_svg]:size-4"); // sm → 16px icon
    expect(cls).toContain("text-sm");

    rerender(<Tabs aria-label="Sizes" defaultValue="a" size="md" items={items} />);
    cls = screen.getByRole("tab", { name: "A" }).className;
    expect(cls).toContain("[&_svg]:size-5"); // md → 20px icon
    expect(cls).toContain("text-sm");

    rerender(<Tabs aria-label="Sizes" defaultValue="a" size="lg" items={items} />);
    cls = screen.getByRole("tab", { name: "A" }).className;
    expect(cls).toContain("[&_svg]:size-5"); // lg → 20px icon
    expect(cls).toContain("text-md"); // lg → 16px text
  });

  it("a <Badge> in the trailing slot self-configures to the tab-badge recipe: decorative (aria-hidden via its slot), excluded from the tab name, and brand-soft when active", () => {
    render(<Harness />);
    expect(screen.getByRole("tab", { name: "Members" })).toHaveAccessibleName("Members");

    const badge = screen.getByText("8");
    // the badge is decorative — its enclosing trailing slot carries aria-hidden
    expect(badge.parentElement).toHaveAttribute("aria-hidden", "true");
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

  it("renders the leading and trailing slots as decorative, without polluting the tab name", () => {
    const items: TabItem[] = [
      { value: "home", label: "Home", leading: <svg data-testid="lead" />, trailing: <svg data-testid="trail" />, content: "Home content" },
    ];
    render(<Tabs aria-label="Nav" defaultValue="home" items={items} />);
    expect(screen.getByRole("tab", { name: "Home" })).toHaveAccessibleName("Home");
    expect(screen.getByTestId("lead").parentElement).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("trail").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("an icon-only tab (no label) takes its accessible name from `ariaLabel`", () => {
    const items: TabItem[] = [{ value: "home", ariaLabel: "Home", leading: <svg data-testid="lead" />, content: "Home content" }];
    render(<Tabs aria-label="Icon nav" defaultValue="home" items={items} />);
    expect(screen.getByRole("tab", { name: "Home" })).toBeInTheDocument();
  });

  it("keepMounted keeps a hidden panel in the DOM (per-item override)", () => {
    const items: TabItem[] = [
      { value: "a", label: "A", content: "Panel A" },
      { value: "b", label: "B", keepMounted: true, content: "Panel B" },
    ];
    render(<Tabs aria-label="Kept" defaultValue="a" items={items} />);
    // B is inactive but keepMounted → its content stays rendered (just hidden)
    expect(screen.getByText("Panel B")).toBeInTheDocument();
  });

  it("a lazy `content` function is not evaluated until the panel activates", async () => {
    const user = userEvent.setup();
    const renderB = vi.fn(() => "Panel B");
    const items: TabItem[] = [
      { value: "a", label: "A", content: "Panel A" },
      { value: "b", label: "B", content: renderB },
    ];
    render(<Tabs aria-label="Lazy" defaultValue="a" items={items} />);
    expect(renderB).not.toHaveBeenCalled();

    await user.click(screen.getByRole("tab", { name: "B" }));
    expect(renderB).toHaveBeenCalled();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel B");
  });

  it("renders a strip-only nav (no panels) when every item omits `content`", () => {
    const items: TabItem[] = [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ];
    render(<Tabs aria-label="Nav only" defaultValue="a" items={items} />);
    expect(screen.getByRole("tablist", { name: "Nav only" })).toBeInTheDocument();
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  });

  it("warns in dev when the tablist has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Tabs defaultValue="a" items={[{ value: "a", label: "A", content: "A content" }]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("aria-label"));
    warn.mockRestore();
  });

  it("has no axe violations", async () => {
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
