import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "./Button";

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
