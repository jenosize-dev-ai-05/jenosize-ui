import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { axe } from "vitest-axe";

import { Input, InputAddon } from "./Input";

describe("Input", () => {
  it("associates the label with the control", () => {
    render(<Input label="Email" />);
    expect(screen.getByLabelText("Email")).toHaveProperty("tagName", "INPUT");
  });

  it("shows the hint when there is no error", () => {
    render(<Input label="Email" hint="We never share it" />);
    expect(screen.getByText("We never share it")).toBeInTheDocument();
  });

  it("error: renders the message, hides the hint, and marks the control invalid", () => {
    render(<Input label="Email" hint="We never share it" error="Required" />);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("We never share it")).not.toBeInTheDocument();
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it('an empty error ("") is not an error: no message and not aria-invalid', () => {
    render(<Input label="Email" error="" />);
    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid", "true");
  });

  it("error ring token is applied to the field wrapper", () => {
    const { container } = render(<Input label="Email" error="Required" />);
    expect(container.querySelector('[class*="ring-border-error"]')).not.toBeNull();
  });

  it("required renders a decorative asterisk in the label, omitted otherwise", () => {
    const { rerender } = render(<Input label="Email" />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    rerender(<Input label="Email" required />);
    const star = screen.getByText("*");
    expect(star).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("textbox")).toBeRequired();
  });

  it("required asterisk is brand-tertiary normally and turns red when invalid", () => {
    const { rerender } = render(<Input label="Email" required />);
    expect(screen.getByText("*").className).toContain("text-fg-brand-tertiary");
    rerender(<Input label="Email" required error="Enter a valid email" />);
    expect(screen.getByText("*").className).toContain("text-fg-error");
  });

  it("hideRequiredIndicator hides the asterisk but keeps required semantics", () => {
    render(<Input label="Email" required hideRequiredIndicator />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeRequired();
  });

  it("renders leading/trailing add-ons and clips the wrapper", () => {
    const { container } = render(
      <Input label="Website" leadingAddon={<InputAddon side="leading">https://</InputAddon>} trailingAddon={<span data-testid="copy">Copy</span>} />
    );
    expect(screen.getByText("https://")).toBeInTheDocument();
    expect(screen.getByTestId("copy")).toBeInTheDocument();
    // The control row gains overflow-hidden so full-height add-ons clip to the corners.
    expect(container.querySelector('[class*="overflow-hidden"]')).not.toBeNull();
  });

  it("password type renders a reveal toggle that flips the input type", async () => {
    const user = userEvent.setup();
    const { container } = render(<Input label="Password" type="password" />);
    const input = container.querySelector("input")!;
    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
  });

  it("the reveal toggle stays in the tab order (UUI: keyboard users can reveal)", async () => {
    const user = userEvent.setup();
    render(<Input label="Password" type="password" />);
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).not.toHaveAttribute("tabindex", "-1");
    await user.tab(); // → input
    await user.tab(); // → reveal toggle
    expect(toggle).toHaveFocus();
  });

  it("the reveal eye is pinned to 16px / 2.25 stroke at every size", () => {
    render(<Input label="Password" type="password" size="lg" />);
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle.className).toContain("[&_svg]:size-4!");
    expect(toggle.className).toContain("[&_svg]:[stroke-width:2.25px]");
    expect(toggle.className).toContain("text-fg-quaternary");
    expect(toggle.className).toContain("hover:text-fg-quaternary-hover");
  });

  it("shortcut renders the default ⌘K chip, a custom node, and nothing when falsy", () => {
    const { rerender } = render(<Input label="Search" shortcut />);
    expect(screen.getByText("⌘K")).toBeInTheDocument();
    rerender(<Input label="Search" shortcut="Ctrl K" />);
    expect(screen.queryByText("⌘K")).not.toBeInTheDocument();
    expect(screen.getByText("Ctrl K")).toBeInTheDocument();
    rerender(<Input label="Search" shortcut="" />);
    expect(screen.queryByText("⌘K")).not.toBeInTheDocument();
  });

  it("wrapper geometry follows size (h-9 / h-10 / h-11) with the resting ring + shadow", () => {
    const { container, rerender } = render(<Input label="Email" />);
    const wrapper = () => container.querySelector('[class*="ring-border-strong"]') as HTMLElement;
    expect(wrapper().className).toContain("h-10");
    expect(wrapper().className).toContain("shadow-xs");
    expect(wrapper().className).toContain("rounded-md");
    expect(wrapper().className).toContain("focus-within:ring-2");
    rerender(<Input label="Email" size="sm" />);
    expect(wrapper().className).toContain("h-9");
    rerender(<Input label="Email" size="lg" />);
    expect(wrapper().className).toContain("h-11");
  });

  it("the control carries the autofill radius/text fixups", () => {
    const { container } = render(<Input label="Email" />);
    const input = container.querySelector("input")!;
    expect(input.className).toContain("autofill:rounded-md");
    expect(input.className).toContain("autofill:text-fg");
  });

  it("has no axe violations (valid + invalid)", async () => {
    const { container } = render(
      <div>
        <Input label="Name" />
        <Input label="Email" error="Required" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
