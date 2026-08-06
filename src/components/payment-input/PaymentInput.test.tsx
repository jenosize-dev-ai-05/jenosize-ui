import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { applyCardNumberEdit, detectCardType, formatCardNumber, hasChecksumError, isLengthSettled, luhnValid } from "./detect-card-type";
import { PaymentInput } from "./PaymentInput";

describe("detectCardType", () => {
  it("detects brands with the UUI whole-number patterns", () => {
    expect(detectCardType("4242424242424242")).toBe("visa");
    expect(detectCardType("5555555555554444")).toBe("mastercard");
    expect(detectCardType("378282246310005")).toBe("amex");
    expect(detectCardType("6212345678901232")).toBe("unionpay");
    expect(detectCardType("9111222233334444")).toBe("unknown");
  });

  it("does not detect Discover — the brand is deliberately not in the set", () => {
    // Dropped for market reasons (US-only, ~2% of global volume). The knock-on effect is that
    // these numbers are `unknown`, which also exempts them from the Luhn verdict below.
    expect(detectCardType("6011111111111117")).toBe("unknown");
    expect(detectCardType("6511111111111119")).toBe("unknown");
    expect(hasChecksumError("6011111111111118")).toBe(false);
  });

  it("detects JCB across its 3528–3589 range without stealing Amex's 34/37", () => {
    expect(detectCardType("3528000000000000")).toBe("jcb");
    expect(detectCardType("3566002020360505")).toBe("jcb");
    expect(detectCardType("3589000000000000")).toBe("jcb");
    expect(detectCardType("3527000000000000")).toBe("unknown"); // just below the range
    expect(detectCardType("3782822463100050")).toBe("amex");
    expect(detectCardType("3400000000000000")).toBe("amex");
  });
});

describe("formatCardNumber", () => {
  it("groups by the brand's PRINTED spacing — Amex 4-6-5, everything else 4-4-4-4", () => {
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(formatCardNumber("3566002020360505")).toBe("3566 0020 2036 0505");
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

describe("luhnValid / hasChecksumError", () => {
  it("accepts the real test PANs and rejects a single mistyped digit", () => {
    expect(luhnValid("4242424242424242")).toBe(true);
    expect(luhnValid("378282246310005")).toBe(true);
    expect(luhnValid("3566002020360505")).toBe(true);
    expect(luhnValid("4242424242424243")).toBe(false);
  });

  it("only flags a COMPLETE number, so it never fires mid-typing", () => {
    expect(hasChecksumError("4242424242424243")).toBe(true); // 16 digits, bad checksum
    expect(hasChecksumError("424242424242424")).toBe(false); // 15 digits — not a Visa length
    expect(hasChecksumError("4242")).toBe(false);
    expect(hasChecksumError("4242424242424242")).toBe(false);
  });

  it("never flags UnionPay (its PANs are not guaranteed to satisfy Luhn) nor an unknown brand", () => {
    expect(luhnValid("6212345678901234567")).toBe(false);
    expect(hasChecksumError("6212345678901234567")).toBe(false);
    expect(hasChecksumError("9111222233334444")).toBe(false);
  });
});

describe("applyCardNumberEdit", () => {
  const FULL = "4242 4242 4242 4242";

  it("keeps the caret with the digit it was next to instead of jumping to the end", () => {
    // Browser deleted the char at index 1, leaving the caret at 1.
    const edit = applyCardNumberEdit(FULL.slice(0, 1) + FULL.slice(2), 1, FULL, 19, "deleteContentBackward");
    expect(edit.value).toBe("4424 2424 2424 242");
    expect(edit.caret).toBe(1);
  });

  it("a Backspace that lands on a separator deletes the preceding DIGIT (not just the space)", () => {
    // Browser removed the space at index 4, leaving the caret at 4 and the digits untouched.
    const edit = applyCardNumberEdit(FULL.slice(0, 4) + FULL.slice(5), 4, FULL, 19, "deleteContentBackward");
    expect(edit.value).toBe("4244 2424 2424 242"); // the 4th digit is gone
    expect(edit.caret).toBe(3);
  });

  it("a forward Delete on a separator eats the following digit", () => {
    const edit = applyCardNumberEdit(FULL.slice(0, 4) + FULL.slice(5), 4, FULL, 19, "deleteContentForward");
    expect(edit.value).toBe("4242 2424 2424 242"); // the 5th digit ("4") is gone, the tail shifts left
    expect(edit.caret).toBe(4);
  });

  it("puts the caret after the inserted digit when typing mid-number", () => {
    const edit = applyCardNumberEdit("9" + FULL, 1, FULL, 19, "insertText");
    expect(edit.caret).toBe(1);
    expect(edit.value.startsWith("9424")).toBe(true);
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

  // The brand plate is now a FLOW child of the shared `FieldShell` (so a caller's `leading` can sit
  // to its LEFT and push it right — the ordering rule), so its offset is the shell's own left
  // padding instead of an `absolute left-*`. Geometry is UUI-identical either way: 6/8/10px + a
  // 34px plate + an 8px gap ⇒ text at 48/50/52px, exactly the old pl-12 / pl-12.5 / pl-13.
  it("offsets the brand plate per size via the shell's left padding (UUI 6/8/10px)", () => {
    for (const [size, cls] of [
      ["sm", "pl-1.5"],
      ["md", "pl-2"],
      ["lg", "pl-2.5"],
    ] as const) {
      const { container, unmount } = render(<PaymentInput label="Card number" size={size} />);
      const shell = container.querySelector('[class*="outline-primary"]');
      expect(shell?.className).toContain(cls);
      const logo = container.querySelector('span[aria-hidden="true"]');
      expect(logo?.className).toContain("h-6");
      expect(logo?.className).toContain("w-8.5");
      expect(logo?.className).not.toContain("absolute");
      unmount();
    }
  });

  it("sizes the shell h-9/h-10/h-11; the 8px plate↔text gap comes from the shell", () => {
    for (const [size, h, gap] of [
      // sm overrides the shared 6px bar gap so all three sizes land on UUI's 8px.
      ["sm", "h-9", "gap-2"],
      ["md", "h-10", "gap-2"],
      ["lg", "h-11", "gap-2"],
    ] as const) {
      const { container, unmount } = render(<PaymentInput label="Card number" size={size} />);
      const shell = container.querySelector('[class*="outline-primary"]');
      expect(shell?.className).toContain(h);
      expect(shell?.className).toContain(gap);
      unmount();
    }
  });

  it("carries the UUI autofill treatment and no tabular-nums on the input", () => {
    render(<PaymentInput label="Card number" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    expect(input.className).toContain("autofill:rounded-md");
    expect(input.className).toContain("autofill:text-primary");
    expect(input.className).not.toContain("tabular-nums");
  });

  it("invalid (no message) reddens the shell edge without rendering an error", () => {
    const { container } = render(<PaymentInput label="Card number" invalid />);
    const shell = container.querySelector('[class*="outline-error_subtle"]');
    expect(shell?.className).toContain("outline-error_subtle");
    expect(shell?.className).toContain("focus-within:outline-focus-ring-error");
    expect(screen.getByLabelText("Card number")).toHaveAttribute("aria-invalid", "true");
  });

  it("error marks the control invalid and reddens the asterisk", () => {
    render(<PaymentInput label="Card number" required error="Enter a valid card number" />);
    expect(screen.getByLabelText(/Card number/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("*").className).toContain("text-error-primary");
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

  it("shows a brandless mark — never a real brand's logo — while nothing is detected", () => {
    // Regression: `unknown` used to alias the Mastercard mark (UUI parity), so an EMPTY field
    // displayed the Mastercard trademark. The generic mark is token-filled, not brand-hex.
    const { container } = render(<PaymentInput label="Card number" />);
    expect(container.querySelector(':scope svg [fill="#ED0006"]')).toBeNull();
    expect(container.querySelector(":scope svg g.fill-fg-quaternary rect")).not.toBeNull();
  });

  it("renders the UUI card frame hairline via the theme-aware stroke-border-secondary token", () => {
    const { container } = render(<PaymentInput label="Card number" defaultBrand="visa" />);
    expect(container.querySelector(":scope svg path.stroke-border-secondary")).not.toBeNull();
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
    await user.type(input, "3566002020360505"); // JCB — a concrete brand outside the set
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

  it("flags a complete number whose checksum is wrong, and clears once it's right", async () => {
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "4242424242424243"); // one digit off
    // Visa is 13/16/19, so 16 digits can still grow — the verdict waits for blur rather than
    // firing at digit 13 of a number that was merely unfinished. See `isLengthSettled`.
    await user.tab();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Check the card number — a digit looks wrong.")).toBeInTheDocument();

    await user.type(input, "{Backspace}2");
    expect(input.getAttribute("aria-invalid")).not.toBe("true");
  });

  it("never checksums UnionPay, and stays silent mid-typing", async () => {
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "42424242"); // half a Visa — incomplete, so no verdict yet
    expect(input.getAttribute("aria-invalid")).not.toBe("true");

    await user.clear(input);
    await user.type(input, "6212345678901234567"); // Luhn-invalid UnionPay — exempt
    expect(input.getAttribute("aria-invalid")).not.toBe("true");
  });

  it("luhnError overrides the default checksum message; a brand rejection outranks it", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<PaymentInput label="Card number" luhnError="Double-check those digits." />);
    await user.type(screen.getByLabelText("Card number"), "4242424242424243");
    await user.tab();
    expect(screen.getByText("Double-check those digits.")).toBeInTheDocument();
    unmount();

    // A Mastercard number with a bad checksum, outside the accepted set: the brand message wins.
    render(<PaymentInput label="Card number" acceptedBrands={["visa"]} />);
    await user.type(screen.getByLabelText("Card number"), "5555555555554443");
    expect(screen.getByText("This card type isn't accepted.")).toBeInTheDocument();
    expect(screen.queryByText("Check the card number — a digit looks wrong.")).not.toBeInTheDocument();
  });

  it("keeps the caret in place when editing mid-number (masking must not eject it)", async () => {
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" defaultValue="4242424242424242" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    input.focus();
    input.setSelectionRange(2, 2);
    await user.keyboard("{Backspace}");
    expect(input.value).toBe("4424 2424 2424 242");
    expect(input.selectionStart).toBe(1);
  });

  it("shows the JCB mark for a JCB number", async () => {
    const user = userEvent.setup();
    const { container } = render(<PaymentInput label="Card number" />);
    await user.type(screen.getByLabelText("Card number"), "3566002020360505");
    // The JCB mark's three bars use the brand blue/green/red.
    expect(container.querySelector(':scope svg path[fill="#0F6EB6"]')).not.toBeNull();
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

describe("PaymentInput — a valid card is never flagged mid-typing", () => {
  it("stays silent at digit 13 of a 16-digit Visa", async () => {
    // 13 IS a valid Visa length, so the number read as "complete" and got checksummed — and the
    // first 13 digits of a real 16-digit Visa fail Luhn (4 of the 5 standard test numbers do).
    // The field flashed "Check the card number" on a perfectly good card, then cleared at 16.
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;

    await user.type(input, "4242424242424"); // 13 digits — a valid Visa length, Luhn-failing
    expect(input.getAttribute("aria-invalid")).not.toBe("true");
    expect(screen.queryByText("Check the card number — a digit looks wrong.")).not.toBeInTheDocument();

    await user.type(input, "242"); // …now the real 16
    await user.tab();
    expect(input.getAttribute("aria-invalid")).not.toBe("true");
  });

  it("keeps the INSTANT verdict for a single-length brand", async () => {
    // Mastercard is 16 and only 16, so a complete number cannot be mid-typing: nothing is deferred
    // here, and this is what stops the fix from becoming "never warn until blur".
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "5555555555554445"); // one digit off a test Mastercard
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("settles a Visa at 16 when `maxDigits` rules out 19", async () => {
    const user = userEvent.setup();
    render(<PaymentInput label="Card number" maxDigits={16} />);
    const input = screen.getByLabelText("Card number") as HTMLInputElement;
    await user.type(input, "4242424242424243");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });
});

describe("isLengthSettled", () => {
  it("is false while a longer valid length is still reachable", () => {
    expect(isLengthSettled("4242424242424")).toBe(false); // Visa at 13, 16 and 19 ahead
    expect(isLengthSettled("4242424242424242")).toBe(false); // Visa at 16, 19 ahead
    expect(isLengthSettled("4242424242424242", 16)).toBe(true); // …unless 19 is unreachable
  });

  it("is true for a brand with one length, and false at no valid length at all", () => {
    expect(isLengthSettled("5555555555554444")).toBe(true); // Mastercard 16
    expect(isLengthSettled("378282246310005")).toBe(true); // Amex 15
    expect(isLengthSettled("42424242")).toBe(false); // no valid length
    expect(isLengthSettled("")).toBe(false);
  });
});
