import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { detectCardType, formatCardNumber } from "./detect-card-type";
import { PaymentInput } from "./PaymentInput";

describe("detectCardType", () => {
  it("detects brands with the UUI whole-number patterns", () => {
    expect(detectCardType("4242424242424242")).toBe("visa");
    expect(detectCardType("5555555555554444")).toBe("mastercard");
    expect(detectCardType("378282246310005")).toBe("amex");
    expect(detectCardType("6011111111111117")).toBe("discover");
    expect(detectCardType("6212345678901232")).toBe("unionpay");
    expect(detectCardType("9111222233334444")).toBe("unknown");
  });
});

describe("formatCardNumber", () => {
  it("groups every brand as 4-4-4-4 (Amex's 15 digits leave a short last block)", () => {
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("378282246310005")).toBe("3782 8224 6310 005");
  });
  it("strips non-digits and caps to 19 digits by default (UUI maxLength parity — 19-digit UnionPay fits)", () => {
    expect(formatCardNumber("4242-4242-4242-4242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("6212345678901234567")).toBe("6212 3456 7890 1234 567");
    expect(formatCardNumber("62123456789012345678999")).toBe("6212 3456 7890 1234 567");
  });
  it("caps to a caller-supplied maxDigits", () => {
    expect(formatCardNumber("4242424242424242424", 16)).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("4242424242424242", 8)).toBe("4242 4242");
  });
});

describe("PaymentInput", () => {
  it("associates the label with the control", () => {
    render(<PaymentInput label="Card number" />);
    expect(screen.getByLabelText("Card number")).toHaveProperty("tagName", "INPUT");
  });

  it("falls back to the placeholder as the accessible name when unlabeled (UUI parity)", () => {
    render(<PaymentInput placeholder="Card number" />);
    expect(screen.getByLabelText("Card number")).toHaveAttribute("placeholder", "Card number");
  });

  it("formats the number and reports the detected brand", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<PaymentInput label="Card number" onValueChange={onValueChange} />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "4242424242424242");
    expect(input.value).toBe("4242 4242 4242 4242");
    expect(onValueChange).toHaveBeenLastCalledWith("4242 4242 4242 4242", expect.objectContaining({ cardType: "visa" }));
  });

  it("accepts 17–19-digit UnionPay PANs by default and honors an explicit maxDigits", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<PaymentInput label="Card number" />);
    const long = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(long, "6212345678901234567");
    expect(long.value).toBe("6212 3456 7890 1234 567");
    unmount();

    render(<PaymentInput label="Card number" maxDigits={16} />);
    const capped = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(capped, "6212345678901234567");
    expect(capped.value).toBe("6212 3456 7890 1234"); // capped at 16 digits
  });

  it("positions the brand logo per size (UUI sm left-1.5 / md left-2 / lg left-2.5)", () => {
    for (const [size, cls] of [
      ["sm", "left-1.5"],
      ["md", "left-2"],
      ["lg", "left-2.5"],
    ] as const) {
      const { container, unmount } = render(<PaymentInput label="Card number" size={size} />);
      const logo = container.querySelector('span[aria-hidden="true"]');
      expect(logo?.className).toContain(cls);
      expect(logo?.className).toContain("h-6");
      expect(logo?.className).toContain("w-8.5");
      unmount();
    }
  });

  it("sizes the shell h-9/h-10/h-11 and pads the input pl-12/pl-12.5/pl-13", () => {
    for (const [size, h, pl] of [
      ["sm", "h-9", "pl-12"],
      ["md", "h-10", "pl-12.5"],
      ["lg", "h-11", "pl-13"],
    ] as const) {
      const { container, unmount } = render(<PaymentInput label="Card number" size={size} />);
      expect(container.querySelector(".relative")?.className).toContain(h);
      expect((screen.getByLabelText("Card number") as HTMLInputElement).className).toContain(pl);
      unmount();
    }
  });

  it("carries the UUI autofill treatment and no tabular-nums on the input", () => {
    render(<PaymentInput label="Card number" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    expect(input.className).toContain("autofill:rounded-md");
    expect(input.className).toContain("autofill:text-fg");
    expect(input.className).not.toContain("tabular-nums");
  });

  it("invalid (no message) reddens the shell ring without rendering an error", () => {
    const { container } = render(<PaymentInput label="Card number" invalid />);
    const shell = container.querySelector(".relative");
    expect(shell?.className).toContain("ring-border-error");
    expect(shell?.className).toContain("focus-within:ring-ring-error");
    expect(screen.getByLabelText("Card number")).toHaveAttribute("aria-invalid", "true");
  });

  it("error marks the control invalid and reddens the asterisk", () => {
    render(<PaymentInput label="Card number" required error="Enter a valid card number" />);
    expect(screen.getByLabelText(/Card number/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("*").className).toContain("text-fg-error");
  });

  it("hideRequiredIndicator hides the asterisk but keeps required semantics", () => {
    render(<PaymentInput label="Card number" required hideRequiredIndicator />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Card number")).toBeRequired();
  });

  it("shows the defaultBrand logo while nothing is detected", () => {
    const { container } = render(<PaymentInput label="Card number" defaultBrand="visa" />);
    // The real UUI Visa mark is a wordmark path filled #172B85; the empty field must show it.
    expect(container.querySelector(':scope svg path[fill="#172B85"]')).not.toBeNull();
  });

  it("renders the UUI card frame hairline via the theme-aware stroke-border token", () => {
    const { container } = render(<PaymentInput label="Card number" defaultBrand="visa" />);
    expect(container.querySelector(":scope svg path.stroke-border")).not.toBeNull();
  });

  it("acceptedBrands marks a non-accepted brand invalid with a default message", async () => {
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" acceptedBrands={["visa"]} />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "5555555555554444");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("This card type isn't accepted.")).toBeInTheDocument();
  });

  it("acceptedBrands supports multi-brand sets", async () => {
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" acceptedBrands={["visa", "mastercard", "amex"]} />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "6011111111111117"); // Discover — outside the set
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("This card type isn't accepted.")).toBeInTheDocument();
  });

  it("acceptedBrands stays valid for an accepted brand", async () => {
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" acceptedBrands={["visa"]} brandError="Visa only" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "4242424242424242");
    expect(input.getAttribute("aria-invalid")).not.toBe("true");
    expect(screen.queryByText("Visa only")).not.toBeInTheDocument();
  });

  it("parent error wins over the brand error", async () => {
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" acceptedBrands={["visa"]} error="Server rejected this card" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "5555555555554444");
    expect(screen.getByText("Server rejected this card")).toBeInTheDocument();
    expect(screen.queryByText("This card type isn't accepted.")).not.toBeInTheDocument();
  });

  it("has no axe violations (valid + invalid + unlabeled)", async () => {
    const { container } = render(
      <div>
        <PaymentInput label="Card number" defaultValue="4242424242424242" />
        <PaymentInput label="Card" error="Required" />
        <PaymentInput placeholder="Card number" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
