import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "./Button";
import { ButtonUtility } from "./ButtonUtility";
import { CloseButton } from "./CloseButton";

describe("Button", () => {
  it("renders its label as a <button>", () => {
    render(<Button>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn.tagName).toBe("BUTTON");
    expect(btn).toHaveAttribute("type", "button");
  });

  it("resolves variant + size to the expected token classes", () => {
    render(<Button variant="primary">Go</Button>);
    const btn = screen.getByRole("button", { name: "Go" });
    expect(btn.className).toContain("bg-bg-brand");
    expect(btn.className).toContain("text-fg-on-brand");
    expect(btn.className).toContain("h-10"); // md default
  });

  it("applies the lg size geometry", () => {
    render(<Button size="lg">Go</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("h-11");
    expect(btn.className).toContain("rounded-md"); // uniform 8px control radius (Untitled UI 1:1)
  });

  it("styles the destructive tier variants with error roles", () => {
    render(
      <div>
        <Button variant="secondary-destructive">Outlined</Button>
        <Button variant="tertiary-destructive">Ghost</Button>
        <Button variant="link-destructive">Link</Button>
      </div>
    );
    const outlined = screen.getByRole("button", { name: "Outlined" });
    expect(outlined.className).toContain("text-fg-error");
    expect(outlined.className).toContain("ring-border-error");
    expect(outlined.className).toContain("shadow-skeuomorphic");
    expect(outlined.className).toContain("outline-ring-error");
    const ghost = screen.getByRole("button", { name: "Ghost" });
    expect(ghost.className).toContain("hover:bg-bg-error-soft");
    const link = screen.getByRole("button", { name: "Link" });
    expect(link.className).toContain("text-fg-error");
    expect(link.className).not.toContain("h-10"); // links have no box
  });

  it("styles link-gray as a boxless gray link", () => {
    render(<Button variant="link-gray">Learn more</Button>);
    const btn = screen.getByRole("button", { name: "Learn more" });
    expect(btn.className).toContain("text-fg-muted");
    expect(btn.className).not.toContain("h-10");
    // the label span carries the fade-in underline with the gray-400 decoration hover
    const label = screen.getByText("Learn more");
    expect(label.className).toContain("decoration-transparent");
    expect(label.className).toContain("group-hover:decoration-fg-quaternary");
  });

  it("tints icons lighter than the label per variant (UUI data-icon layer)", () => {
    render(
      <div>
        <Button variant="secondary">Gray</Button>
        <Button variant="primary">Solid</Button>
        <Button variant="link">Brand</Button>
      </div>
    );
    expect(screen.getByRole("button", { name: "Gray" }).className).toContain("[&_svg]:text-fg-quaternary");
    expect(screen.getByRole("button", { name: "Solid" }).className).toContain("[&_svg]:text-fg-on-brand/60");
    expect(screen.getByRole("button", { name: "Brand" }).className).toContain("[&_svg]:text-fg-brand-secondary");
  });

  it("wraps the box-variant label in a px-0.5 span; noTextPadding drops it; links never get it", () => {
    render(
      <div>
        <Button>Padded</Button>
        <Button noTextPadding>Tight</Button>
        <Button variant="link">Linky</Button>
      </div>
    );
    expect(screen.getByText("Padded").className).toContain("px-0.5");
    expect(screen.getByText("Tight").className).not.toContain("px-0.5");
    expect(screen.getByText("Linky").className).not.toContain("px-0.5");
  });

  it("iconOnly renders a square button and keeps the label as sr-only text", () => {
    render(
      <Button iconOnly aria-label="Settings" leadingIcon={<svg data-testid="icon" />}>
        Settings
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Settings" });
    expect(btn.className).toContain("w-10");
    expect(screen.getByText("Settings")).toHaveClass("sr-only");
  });

  it("loading sets aria-busy and disables the button", () => {
    render(<Button loading>Save</Button>);
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
  });

  it("loading keeps full opacity, hides content invisibly, and centers the spinner (UUI default)", () => {
    const { container } = render(
      <Button loading leadingIcon={<svg data-testid="lead" />} trailingIcon={<svg data-testid="trail" />}>
        Save
      </Button>
    );
    const btn = screen.getByRole("button");
    expect(btn).toHaveAttribute("data-loading");
    expect(btn.className).toContain("pointer-events-none");
    expect(btn.className).not.toContain("disabled:opacity-50"); // no faded loading state
    // content stays in the DOM (width-stable) but invisible
    expect(screen.getByText("Save").className).toContain("invisible");
    expect(screen.getByTestId("lead").parentElement?.className).toContain("invisible");
    expect(screen.getByTestId("trail").parentElement?.className).toContain("invisible");
    // spinner: absolutely centered track+arc svg
    const spinner = container.querySelector("svg.absolute");
    expect(spinner).not.toBeNull();
    expect(spinner?.getAttribute("viewBox")).toBe("0 0 20 20");
    expect(spinner?.querySelectorAll("circle")).toHaveLength(2);
  });

  it("showTextWhileLoading keeps the label visible with an inline spinner and drops the icons", () => {
    const { container } = render(
      <Button loading showTextWhileLoading leadingIcon={<svg data-testid="lead" />}>
        Saving
      </Button>
    );
    expect(screen.getByText("Saving").className).not.toContain("invisible");
    expect(screen.queryByTestId("lead")).toBeNull();
    expect(container.querySelector("svg.absolute")).toBeNull(); // spinner is in-flow
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("fires onClick when enabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Tap</Button>);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not fire onClick while loading (disabled)", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Tap
      </Button>
    );
    await user.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("render-prop polymorphism renders the given element (anchor)", () => {
    render(<Button render={<a href="/docs" />}>Docs</Button>);
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/docs");
    expect(link.className).toContain("bg-bg-brand"); // styling still applied
  });

  it("warns in dev when iconOnly has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Button iconOnly leadingIcon={<svg />}>
        X
      </Button>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("iconOnly"));
    warn.mockRestore();
  });

  it("has no axe violations (default + disabled)", async () => {
    const { container } = render(
      <div>
        <Button>Enabled</Button>
        <Button disabled>Disabled</Button>
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("ButtonUtility", () => {
  it("renders a compact utility button named by its tooltip", () => {
    render(<ButtonUtility icon={<svg data-testid="icon" />} tooltip="Copy" />);
    const btn = screen.getByRole("button", { name: "Copy" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn.className).toContain("p-1.5");
    expect(btn.className).toContain("rounded-sm"); // UUI 6px utility corner
    expect(btn.className).toContain("shadow-skeuomorphic"); // secondary default
    expect(btn.className).toContain("[&_svg]:size-5"); // sm default
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("supports the tertiary ghost + xs size", () => {
    render(<ButtonUtility variant="tertiary" size="xs" icon={<svg />} tooltip="Edit" />);
    const btn = screen.getByRole("button", { name: "Edit" });
    expect(btn.className).not.toContain("shadow-skeuomorphic");
    expect(btn.className).toContain("text-fg-quaternary");
    expect(btn.className).toContain("[&_svg]:size-4");
  });

  it("an explicit aria-label overrides the tooltip-derived name", () => {
    render(<ButtonUtility icon={<svg />} tooltip="Copy" aria-label="Copy invite link" />);
    expect(screen.getByRole("button", { name: "Copy invite link" })).toBeInTheDocument();
  });

  it("warns in dev when neither tooltip nor aria-label is given", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<ButtonUtility icon={<svg />} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("ButtonUtility"));
    warn.mockRestore();
  });

  it("has no axe violations", async () => {
    const { container } = render(<ButtonUtility icon={<svg />} tooltip="Copy" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("CloseButton", () => {
  it("renders a square dismiss button with the built-in X glyph and default name", () => {
    const { container } = render(<CloseButton />);
    const btn = screen.getByRole("button", { name: "Close" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn.className).toContain("size-9"); // sm default
    expect(btn.className).toContain("rounded-md"); // UUI 8px corner
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("scales through the size map and accepts a custom label", () => {
    render(<CloseButton size="lg" label="Dismiss banner" />);
    const btn = screen.getByRole("button", { name: "Dismiss banner" });
    expect(btn.className).toContain("size-11");
    expect(btn.className).toContain("[&_svg]:size-6");
  });

  it("dark theme uses the constant-white treatment", () => {
    render(<CloseButton theme="dark" />);
    const btn = screen.getByRole("button", { name: "Close" });
    expect(btn.className).toContain("text-white/70");
    expect(btn.className).toContain("hover:bg-white/20");
  });

  it("fires onClick and supports disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<CloseButton onClick={onClick} />);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<CloseButton onClick={onClick} disabled />);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const { container } = render(<CloseButton />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
