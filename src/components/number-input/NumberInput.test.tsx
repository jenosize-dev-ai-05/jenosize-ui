import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { NumberInput } from "./NumberInput";

describe("NumberInput", () => {
  it("associates the label with the control", () => {
    render(<NumberInput label="Quantity" />);
    expect(screen.getByLabelText("Quantity")).toHaveProperty("tagName", "INPUT");
  });

  it("increment and decrement buttons change the value", async () => {
    const user = userEvent.setup();
    render(<NumberInput label="Quantity" defaultValue={1} />);
    const input = screen.getByLabelText("Quantity") as HTMLInputElement;
    expect(input.value).toBe("1");

    await user.click(screen.getByRole("button", { name: "Increase" }));
    expect(input.value).toBe("2");

    await user.click(screen.getByRole("button", { name: "Decrease" }));
    expect(input.value).toBe("1");
  });

  it("clamps stepping to max", async () => {
    const user = userEvent.setup();
    render(<NumberInput label="Quantity" defaultValue={10} max={10} />);
    const input = screen.getByLabelText("Quantity") as HTMLInputElement;
    await user.click(screen.getByRole("button", { name: "Increase" }));
    expect(input.value).toBe("10");
  });

  it("clamps stepping to min", async () => {
    const user = userEvent.setup();
    render(<NumberInput label="Quantity" defaultValue={0} min={0} />);
    const input = screen.getByLabelText("Quantity") as HTMLInputElement;
    await user.click(screen.getByRole("button", { name: "Decrease" }));
    expect(input.value).toBe("0");
  });

  it("error: renders the message, hides the hint, and marks the control invalid", () => {
    render(<NumberInput label="Amount" hint="How many" error="Required" />);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("How many")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Amount")).toHaveAttribute("aria-invalid", "true");
  });

  it("required asterisk is brand-colored normally and turns red when invalid", () => {
    const { rerender } = render(<NumberInput label="Amount" required />);
    expect(screen.getByText("*").className).toContain("text-brand-tertiary");
    rerender(<NumberInput label="Amount" required error="Required" />);
    expect(screen.getByText("*").className).toContain("text-error-primary");
  });

  it("hideRequiredIndicator suppresses the asterisk but keeps the input required", () => {
    render(<NumberInput label="Amount" required hideRequiredIndicator />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Amount")).toBeRequired();
  });

  it("defaults to the vertical variant (chevron column, UUI parity)", () => {
    render(<NumberInput label="Seats" defaultValue={1} />);
    // Vertical chevrons are the flex-1 column buttons; horizontal Minus/Plus are self-stretch.
    expect(screen.getByRole("button", { name: "Increase" }).className).toContain("flex-1");
    expect(screen.getByRole("button", { name: "Decrease" }).className).toContain("flex-1");
  });

  it("vertical chevrons: quaternary text, hover to quaternary-hover, pinned 100ms linear motion", () => {
    render(<NumberInput label="Seats" defaultValue={1} />);
    const up = screen.getByRole("button", { name: "Increase" });
    expect(up.className).toContain("text-fg-quaternary");
    expect(up.className).toContain("hover:text-fg-quaternary_hover");
    expect(up.className).toContain("duration-100");
    expect(up.className).toContain("ease-linear");
    expect(up.className).toContain("disabled:cursor-not-allowed");
  });

  // Regression: `disabled:opacity-50` on a stepper BOX makes it a composited layer that paints
  // above the Group's inset outline, washing the field's border (and the chevron divider) over
  // the stepper's width at min/max. The fade belongs on the glyph; the hover fill must be
  // `enabled:`-guarded because `:hover` still matches a disabled button.
  it("a clamped stepper fades its glyph, not its box (the border must survive at min/max)", () => {
    for (const variant of ["vertical", "horizontal"] as const) {
      const { unmount } = render(<NumberInput label="Qty" variant={variant} defaultValue={0} min={0} />);
      const down = screen.getByRole("button", { name: "Decrease" });
      const classes = down.className.split(" ");
      expect(down).toBeDisabled();
      expect(classes).toContain("disabled:[&_svg]:opacity-50");
      expect(classes).not.toContain("disabled:opacity-50");
      expect(classes).toContain("enabled:hover:bg-secondary");
      expect(classes).not.toContain("hover:bg-secondary");
      unmount();
    }
  });

  it("chevron icon scales: size-3/stroke-3 at sm+md, size-3.5/thinner stroke at lg", () => {
    const { rerender } = render(<NumberInput label="Seats" size="md" defaultValue={1} />);
    let up = screen.getByRole("button", { name: "Increase" });
    expect(up.className).toContain("[&_svg]:size-3 ");
    expect(up.className).toContain("[stroke-width:3px]");
    rerender(<NumberInput label="Seats" size="lg" defaultValue={1} />);
    up = screen.getByRole("button", { name: "Increase" });
    expect(up.className).toContain("[&_svg]:size-3.5");
    expect(up.className).toContain("[stroke-width:2.57px]");
  });

  it("horizontal steppers: size-keyed icon-only padding (px-2 / px-2.5 / px-3) and size-5 icons", () => {
    const sizes = [
      ["sm", "px-2"],
      ["md", "px-2.5"],
      ["lg", "px-3"],
    ] as const;
    for (const [size, px] of sizes) {
      const { unmount } = render(<NumberInput label="Qty" variant="horizontal" size={size} defaultValue={1} />);
      const minus = screen.getByRole("button", { name: "Decrease" });
      expect(minus.className.split(" ")).toContain(px);
      expect(minus.className).toContain("[&_svg]:size-5");
      unmount();
    }
  });

  it("input is left-aligned (no text-center) with autofill treatment and no tabular-nums", () => {
    render(<NumberInput label="Qty" variant="horizontal" defaultValue={1} />);
    const input = screen.getByLabelText("Qty");
    expect(input.className).not.toContain("text-center");
    expect(input.className).not.toContain("tabular-nums");
    expect(input.className).toContain("autofill:rounded-md");
    expect(input.className).toContain("autofill:text-primary");
  });

  it("group shell: inset outline, error recolor, focus-within widening", () => {
    const { container, rerender } = render(<NumberInput label="Qty" defaultValue={1} />);
    const group = container.querySelector('[class*="outline-primary"]');
    expect(group).not.toBeNull();
    expect(group!.className).toContain("focus-within:outline-focus-ring");
    expect(group!.className).toContain("shadow-xs");
    rerender(<NumberInput label="Qty" defaultValue={1} invalid />);
    expect(container.querySelector('[class*="outline-error_subtle"]')).not.toBeNull();
  });

  it("size map drives the shell height (h-9 / h-10 / h-11)", () => {
    const sizes = [
      ["sm", "h-9"],
      ["md", "h-10"],
      ["lg", "h-11"],
    ] as const;
    for (const [size, h] of sizes) {
      const { container, unmount } = render(<NumberInput label="Qty" size={size} defaultValue={1} />);
      expect(container.querySelector(`[class*="${CSS.escape(h)} "]`)).not.toBeNull();
      unmount();
    }
  });

  it("renders the horizontal variant steppers", () => {
    render(<NumberInput label="Seats" variant="horizontal" defaultValue={1} />);
    expect(screen.getByRole("button", { name: "Increase" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Decrease" })).toBeInTheDocument();
  });

  it("has no axe violations (valid + invalid, both variants)", async () => {
    const { container } = render(
      <div>
        <NumberInput label="Quantity" variant="horizontal" defaultValue={1} />
        <NumberInput label="Seats" defaultValue={2} />
        <NumberInput label="Amount" error="Required" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("NumberInput — the step guards match what a step IS", () => {
  it("does not warn on its own documented defaults, spelled explicitly", () => {
    // `smallStep` is `@default 0.1`. The old guard was `warnPositiveInt`, so writing the default
    // out warned — as did every legitimate fractional step: 0.25 for hours, 0.001 for currency.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<NumberInput aria-label="Hours" step={0.5} smallStep={0.1} largeStep={10} />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("warns on a step that makes the control inert", () => {
    // 0 is the case that actually breaks: the arrows and both steppers do nothing, silently.
    // `step` carried NO guard at all before, which is why `step={0}` type-checked and shipped.
    for (const props of [{ step: 0 }, { smallStep: 0 }, { largeStep: -1 }] as const) {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const { unmount } = render(<NumberInput aria-label="Qty" {...props} />);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("must be a positive number"));
      warn.mockRestore();
      unmount();
    }
  });

  it('leaves `step="any"` alone — it disables step validation by design', () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<NumberInput aria-label="Amount" step="any" />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
