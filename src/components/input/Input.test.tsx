import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { axe } from "vitest-axe";

import { Input } from "./Input";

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

  it("password type renders a reveal toggle that flips the input type", async () => {
    const user = userEvent.setup();
    const { container } = render(<Input label="Password" type="password" />);
    const input = container.querySelector("input")!;
    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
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
