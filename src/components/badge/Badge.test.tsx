import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Badge } from "./Badge";

describe("Badge", () => {
  it("resolves color + variant to semantic token classes (no raw ramp)", () => {
    render(
      <Badge color="success" variant="solid">
        Done
      </Badge>
    );
    const el = screen.getByText("Done");
    expect(el.className).toContain("bg-bg-success-solid");
    expect(el.className).toContain("text-fg-on-brand");
    expect(el.className).not.toMatch(/-(success|gray)-\d{2,3}\b/);
  });

  it("subtle gray is the default, with the Untitled UI soft hairline ring", () => {
    render(<Badge>Tag</Badge>);
    const el = screen.getByText("Tag");
    expect(el.className).toContain("bg-bg-subtle");
    expect(el.className).toContain("text-fg-secondary");
    expect(el.className).toContain("ring-1");
    expect(el.className).toContain("ring-inset");
    expect(el.className).toContain("ring-border");
    // default shape is the rounded chip, not the pill
    expect(el.className).toContain("rounded-sm");
  });

  it("shape='pill' renders fully rounded", () => {
    render(<Badge shape="pill">Tag</Badge>);
    expect(screen.getByText("Tag").className).toContain("rounded-full");
  });

  it("size sm uses the xs text scale", () => {
    render(<Badge size="sm">Tag</Badge>);
    expect(screen.getByText("Tag").className).toContain("text-xs");
  });

  it("warns when both dot and leadingIcon are supplied", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Badge dot leadingIcon={<svg />}>
        Tag
      </Badge>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("leadingIcon"));
    warn.mockRestore();
  });

  it("onDismiss renders a labelled dismiss button that fires on click", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(
      <Badge onDismiss={onDismiss} dismissLabel="Remove">
        Tag
      </Badge>
    );
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("has no axe violations", async () => {
    const { container } = render(<Badge color="brand">Beta</Badge>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
