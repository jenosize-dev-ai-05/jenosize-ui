import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "../button/Button";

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

  it("error outline token is applied to the field wrapper", () => {
    const { container } = render(<Input label="Email" error="Required" />);
    expect(container.querySelector('[class*="outline-border-error"]')).not.toBeNull();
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

  it("a STRING affix is decorative: muted tone + aria-hidden", () => {
    render(<Input label="URL" leading="https://" />);
    const affix = screen.getByText("https://");
    expect(affix).toHaveAttribute("aria-hidden", "true");
    expect(affix.className).toContain("text-fg-muted");
  });

  it("a NODE slot is NOT aria-hidden, so an interactive trailing control stays reachable", () => {
    render(<Input label="Search" trailing={<button type="button" aria-label="Clear" />} />);
    // getByRole skips aria-hidden subtrees, so this passing IS the assertion that the
    // wrapper stays exposed — the contract the search-clear affordance relies on.
    const clear = screen.getByRole("button", { name: "Clear" });
    const affix = clear.parentElement as HTMLElement;
    expect(affix).not.toHaveAttribute("aria-hidden");
    expect(affix.className).toContain("text-fg-quaternary");
  });

  it('type="password" owns the trailing slot: the reveal toggle replaces `trailing`', () => {
    render(<Input label="Password" type="password" trailing={<svg data-testid="marker" />} />);
    expect(screen.queryByTestId("marker")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show password" })).toBeInTheDocument();
  });

  it("renders leading/trailing add-ons and clips the wrapper", () => {
    const { container } = render(
      <Input label="Website" leadingAddon={<InputAddon>https://</InputAddon>} trailingAddon={<span data-testid="copy">Copy</span>} />
    );
    expect(screen.getByText("https://")).toBeInTheDocument();
    expect(screen.getByTestId("copy")).toBeInTheDocument();
    // The control row gains overflow-hidden so full-height add-ons clip to the corners.
    expect(container.querySelector('[class*="overflow-hidden"]')).not.toBeNull();
  });

  it("wraps a seamless add-on in a STATIC host slot that owns the divider + bleed (child just drops its box)", () => {
    render(<Input label="Invite link" defaultValue="…" trailingAddon={<Button variant="secondary" iconOnly seamless leading={<svg />} aria-label="Copy" />} />);
    const copy = screen.getByRole("button", { name: "Copy" });
    // The child drops its own box + fills the height...
    expect(copy.className).toContain("ring-0");
    expect(copy.className).toContain("shadow-none");
    expect(copy.className).toContain("self-stretch");
    // ...but the divider + bleed live on the STATIC host slot wrapper (the button's parent <span>),
    // NOT the position:relative button — so the divider is capped by the field's inset outline.
    const slot = copy.parentElement as HTMLElement;
    expect(slot.tagName).toBe("SPAN");
    expect(slot.className).toContain("border-l"); // trailing → left divider
    expect(slot.className).toContain("-mr-3"); // md host → bleed cancels px-3
    expect(slot.className).toContain("text-fg-muted"); // muted affix tone owned by the slot
    expect(copy.className).not.toContain("border-l");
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

  it("wrapper geometry follows size (h-9 / h-10 / h-11) with the resting outline + shadow", () => {
    const { container, rerender } = render(<Input label="Email" />);
    const wrapper = () => container.querySelector('[class*="outline-border-strong"]') as HTMLElement;
    expect(wrapper().className).toContain("h-10");
    expect(wrapper().className).toContain("shadow-xs");
    expect(wrapper().className).toContain("rounded-md");
    expect(wrapper().className).toContain("focus-within:outline-2");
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
