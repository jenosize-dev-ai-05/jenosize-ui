import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "../badge/Badge";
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
    expect(container.querySelector('[class*="outline-error_subtle"]')).not.toBeNull();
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
    expect(screen.getByText("*").className).toContain("text-brand-tertiary");
    rerender(<Input label="Email" required error="Enter a valid email" />);
    expect(screen.getByText("*").className).toContain("text-error-primary");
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
    expect(affix.className).toContain("text-tertiary");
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
    expect(slot.className).toContain("text-tertiary"); // muted affix tone owned by the slot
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
    // No `!`: BAR_SIZE no longer ships a blanket `[&_svg]` rule for this to fight.
    expect(toggle.className).toContain("[&_svg]:size-4");
    expect(toggle.className).not.toContain("size-4!");
    expect(toggle.className).toContain("[&_svg]:[stroke-width:2.25px]");
    expect(toggle.className).toContain("text-fg-quaternary");
    expect(toggle.className).toContain("hover:text-fg-quaternary_hover");
  });

  it("a ⌘K chip is just a <Badge> in the trailing slot (the `shortcut` prop is gone)", () => {
    // The bespoke prop existed only because there was nowhere to put the chip. Now that every bar
    // control has `trailing`, a second channel onto the same edge would be two ways to write one
    // thing (AGENTS §11) — so the chip is an ordinary node the caller composes.
    const { rerender } = render(
      <Input
        label="Search"
        trailing={
          <Badge variant="outline" size="sm" className="pointer-events-none">
            ⌘K
          </Badge>
        }
      />
    );
    expect(screen.getByText("⌘K")).toBeInTheDocument();
    rerender(
      <Input
        label="Search"
        trailing={
          <Badge variant="outline" size="sm" className="pointer-events-none">
            Ctrl K
          </Badge>
        }
      />
    );
    expect(screen.queryByText("⌘K")).not.toBeInTheDocument();
    expect(screen.getByText("Ctrl K")).toBeInTheDocument();
    rerender(<Input label="Search" />);
    expect(screen.queryByText("Ctrl K")).not.toBeInTheDocument();
  });

  it("wrapper geometry follows size (h-9 / h-10 / h-11) with the resting outline + shadow", () => {
    const { container, rerender } = render(<Input label="Email" />);
    const wrapper = () => container.querySelector('[class*="outline-primary"]') as HTMLElement;
    expect(wrapper().className).toContain("h-10");
    expect(wrapper().className).toContain("shadow-xs");
    expect(wrapper().className).toContain("rounded-lg");
    expect(wrapper().className).toContain("focus-within:outline-2");
    rerender(<Input label="Email" size="sm" />);
    expect(wrapper().className).toContain("h-9");
    rerender(<Input label="Email" size="lg" />);
    expect(wrapper().className).toContain("h-11");
  });

  it("the control carries the autofill radius/text fixups", () => {
    const { container } = render(<Input label="Email" />);
    const input = container.querySelector("input")!;
    expect(input.className).toContain("autofill:rounded-lg");
    expect(input.className).toContain("autofill:text-primary");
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

  // REGRESSION GUARD (library-wide, see SLOT_ICON): a field shell must not carry a blanket
  // `[&_svg]` rule. It is a DESCENDANT selector, so on the outer box it reaches the caller's
  // composed nodes (an <Avatar>'s fallback glyph) and any nested pill, and — being
  // equal-specificity — beats a nested owner's own smaller rule purely on Tailwind's class
  // order. Icon size belongs on the adornment that owns the icon.
  it.each(["sm", "md", "lg"] as const)("size %s: the shell carries no blanket [&_svg] rule; the affix owns its icon size", (size) => {
    const { container } = render(<Input label="Search" size={size} leading={<svg data-testid="glyph" />} />);
    const shell = container.querySelector('[class*="shadow-xs"]')!;
    expect(shell.className).not.toContain("[&_svg]");

    const slot = container.querySelector('[data-testid="glyph"]')!.parentElement!;
    expect(slot.className).toContain(size === "sm" ? "[&>svg]:size-4" : "[&>svg]:size-5");
    expect(slot.className).not.toContain("[&_svg]");
  });
  // REGRESSION GUARD: `style` used to arrive inside `{...rest}` and be spread AFTER our own
  // `style={fadeStyle}`, so a caller declaration silently replaced the scroll-fade mask wholesale.
  // The two are merged now (ours winning per key), which means a caller's unrelated properties have
  // to survive — if a future reorder drops them, this fails instead of the fade quietly vanishing.
  it("keeps a caller's `style` when merging it under the internal scroll-fade declaration", () => {
    render(<Input label="Name" style={{ letterSpacing: "2px" }} />);
    expect(screen.getByLabelText("Name")).toHaveStyle({ letterSpacing: "2px" });
  });
});

describe("Input — a disabled password field cannot be revealed", () => {
  it("disables the reveal toggle with the field", async () => {
    // `FieldShell` already fades the whole box and sets `cursor-not-allowed`, so the eye LOOKED
    // inert. It was not: clicking it flipped the input to `type="text"` and exposed the value of
    // a control the user cannot edit — and it was a live tab stop in a disabled field.
    const user = userEvent.setup();
    const { container } = render(<Input label="Password" type="password" defaultValue="hunter2" disabled />);
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toBeDisabled();

    await user.click(toggle);
    expect(container.querySelector("input")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Show password" })).toBeInTheDocument();
  });

  it("leaves the toggle live when the field is enabled", async () => {
    const user = userEvent.setup();
    const { container } = render(<Input label="Password" type="password" defaultValue="hunter2" />);
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(container.querySelector("input")).toHaveAttribute("type", "text");
  });
});
