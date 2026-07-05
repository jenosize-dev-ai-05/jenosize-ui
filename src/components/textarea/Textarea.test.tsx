import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { axe } from "vitest-axe";

import { Textarea } from "./Textarea";

function getTextarea(container: HTMLElement): HTMLTextAreaElement {
  const el = container.querySelector("textarea");
  if (!el) throw new Error("no <textarea> rendered");
  return el;
}

describe("Textarea", () => {
  it("associates the label with the control", () => {
    render(<Textarea label="Description" />);
    expect(screen.getByLabelText("Description")).toHaveProperty("tagName", "TEXTAREA");
  });

  it("shows the hint when there is no error", () => {
    render(<Textarea label="Bio" hint="Markdown is supported." />);
    expect(screen.getByText("Markdown is supported.")).toBeInTheDocument();
  });

  it("error: renders the message, hides the hint, and marks the control invalid", () => {
    render(<Textarea label="Bio" hint="Markdown is supported." error="Too short" />);
    expect(screen.getByText("Too short")).toBeInTheDocument();
    expect(screen.queryByText("Markdown is supported.")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Bio")).toHaveAttribute("aria-invalid", "true");
  });

  it('an empty error ("") is not an error: no message and not aria-invalid', () => {
    render(<Textarea label="Bio" error="" />);
    expect(screen.getByLabelText("Bio")).not.toHaveAttribute("aria-invalid", "true");
  });

  it("invalid alone applies the error ring without a message", () => {
    const { container } = render(<Textarea label="Bio" invalid />);
    const textarea = getTextarea(container);
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea.className).toContain("ring-border-error");
    expect(textarea.className).toContain("focus-visible:ring-ring-error");
  });

  it("required renders a decorative asterisk (brand-tertiary → error when invalid)", () => {
    const { rerender } = render(<Textarea label="Bio" />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    rerender(<Textarea label="Bio" required />);
    const star = screen.getByText("*");
    expect(star).toHaveAttribute("aria-hidden", "true");
    expect(star.className).toContain("text-fg-brand-tertiary");
    expect(screen.getByLabelText(/Bio/)).toBeRequired();
    rerender(<Textarea label="Bio" required error="Too short" />);
    expect(screen.getByText("*").className).toContain("text-fg-error");
  });

  it("tooltip renders a help-circle trigger after the label", () => {
    render(<Textarea label="Bio" tooltip="Shown on your public profile" />);
    expect(screen.getByRole("button", { name: "Shown on your public profile" })).toBeInTheDocument();
  });

  it("resting chrome: inset ring + shadow + radius + focus-visible widening", () => {
    const { container } = render(<Textarea label="Bio" />);
    const textarea = getTextarea(container);
    expect(textarea.className).toContain("ring-border-strong");
    expect(textarea.className).toContain("ring-inset");
    expect(textarea.className).toContain("shadow-xs");
    expect(textarea.className).toContain("rounded-md");
    expect(textarea.className).toContain("focus-visible:ring-2");
    expect(textarea.className).toContain("focus-visible:ring-ring");
    expect(textarea.className).toContain("autofill:rounded-md");
    expect(textarea.className).toContain("autofill:text-fg");
  });

  it("sizes step the padding, text scale, and fixed row count (sm=3 / md=4 / lg=5)", () => {
    const { container, rerender } = render(<Textarea label="Bio" />);
    let textarea = getTextarea(container);
    expect(textarea).toHaveAttribute("rows", "4");
    expect(textarea.className).toContain("px-3.5");
    rerender(<Textarea label="Bio" size="sm" />);
    textarea = getTextarea(container);
    expect(textarea).toHaveAttribute("rows", "3");
    expect(textarea.className).toContain("px-3");
    expect(textarea.className).toContain("text-sm");
    rerender(<Textarea label="Bio" size="lg" />);
    textarea = getTextarea(container);
    expect(textarea).toHaveAttribute("rows", "5");
    expect(textarea.className).toContain("px-4");
  });

  it("rows overrides the size map's fixed row count", () => {
    const { container } = render(<Textarea label="Bio" rows={8} />);
    expect(getTextarea(container)).toHaveAttribute("rows", "8");
  });

  it("disabled fades the control but keeps the resize grip (no resize-none) — UUI parity", () => {
    const { container } = render(<Textarea label="Bio" disabled />);
    const textarea = getTextarea(container);
    expect(textarea.className).toContain("cursor-not-allowed");
    expect(textarea.className).toContain("opacity-50");
    expect(textarea.className).toContain("resize-y");
    expect(textarea.className).not.toContain("resize-none");
  });

  it('resize="none" and autoResize both lock the manual handle', () => {
    const { container, rerender } = render(<Textarea label="Bio" resize="none" />);
    expect(getTextarea(container).className).toContain("resize-none");
    rerender(<Textarea label="Bio" autoResize />);
    expect(getTextarea(container).className).toContain("resize-none");
  });

  it("scrollFade moves the ring chrome onto a wrapper and leaves the control bare", () => {
    const { container } = render(<Textarea label="Bio" scrollFade />);
    const wrapper = container.querySelector('[class*="ring-border-strong"]');
    expect(wrapper).not.toBeNull();
    expect(wrapper).toHaveProperty("tagName", "DIV");
    expect(wrapper!.className).toContain("focus-within:ring-2");
    const textarea = getTextarea(container);
    expect(textarea.className).toContain("bg-transparent");
    expect(textarea.className).not.toContain("ring-border-strong");
  });

  it("has no axe violations (valid + invalid + tooltip)", async () => {
    const { container } = render(
      <div>
        <Textarea label="Notes" hint="Optional" />
        <Textarea label="Bio" required tooltip="Public bio" error="Too short" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
