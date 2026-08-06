import { render, screen } from "@testing-library/react";
import { afterEach, describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Textarea } from "./Textarea";

function getTextarea(container: HTMLElement): HTMLTextAreaElement {
  const el = container.querySelector("textarea");
  if (!el) throw new Error("no <textarea> rendered");
  return el;
}

/** jsdom has no layout, so `scrollHeight` is always 0 and the auto-resize math is unobservable.
 *  Stand in a `scrollHeight` that a real browser would produce: `resizeToFit` measures against
 *  `height: auto`, which resolves from the `rows` attribute, so rows × a fake 24px line is the
 *  honest model of "what the browser would report". Lets a test prove WHICH rows value was
 *  measured — not just that some measurement happened. */
const FAKE_LINE_PX = 24;
function mockScrollHeightFromRows() {
  // Reads the rendered textarea rather than the getter's `this` (one control per test).
  return vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get").mockImplementation(() => {
    const el = document.querySelector("textarea");
    return Number(el?.getAttribute("rows") ?? 0) * FAKE_LINE_PX;
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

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
    expect(textarea.className).toContain("ring-error_subtle");
    expect(textarea.className).toContain("focus-visible:ring-focus-ring-error");
  });

  it("required renders a decorative asterisk (brand-tertiary → error when invalid)", () => {
    const { rerender } = render(<Textarea label="Bio" />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    rerender(<Textarea label="Bio" required />);
    const star = screen.getByText("*");
    expect(star).toHaveAttribute("aria-hidden", "true");
    expect(star.className).toContain("text-brand-tertiary");
    expect(screen.getByLabelText(/Bio/)).toBeRequired();
    rerender(<Textarea label="Bio" required error="Too short" />);
    expect(screen.getByText("*").className).toContain("text-error-primary");
  });

  it("tooltip renders a help-circle trigger after the label", () => {
    render(<Textarea label="Bio" tooltip="Shown on your public profile" />);
    expect(screen.getByRole("button", { name: "Shown on your public profile" })).toBeInTheDocument();
  });

  it("resting chrome: inset ring + shadow + radius + focus-visible widening", () => {
    const { container } = render(<Textarea label="Bio" />);
    const textarea = getTextarea(container);
    expect(textarea.className).toContain("ring-primary");
    expect(textarea.className).toContain("ring-inset");
    expect(textarea.className).toContain("shadow-xs");
    expect(textarea.className).toContain("rounded-md");
    expect(textarea.className).toContain("focus-visible:ring-2");
    expect(textarea.className).toContain("focus-visible:ring-focus-ring");
    expect(textarea.className).toContain("autofill:rounded-md");
    expect(textarea.className).toContain("autofill:text-primary");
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

  it('rows and resize are independent — `rows` + `resize="none"` is a locked box of that height', () => {
    // The documented "fixed height, no grip" recipe: autoResize is NOT the only way to drop the
    // handle, so neither prop may quietly disable the other.
    const { container } = render(<Textarea label="Bio" rows={8} resize="none" />);
    const textarea = getTextarea(container);
    expect(textarea).toHaveAttribute("rows", "8");
    expect(textarea.className).toContain("resize-none");
    expect(textarea.className).not.toContain("resize-y");
    // No inline height: the row count alone governs (nothing measured it, nothing dragged it).
    expect(textarea.style.height).toBe("");
  });

  it("re-measures when rows changes WHILE autoResize stays on", () => {
    // Regression: the measure effect used to be keyed only on [autoResize, value], so changing the
    // declared geometry under autoResize updated the `rows` attribute but left the previously
    // measured inline height in place — and an inline height outranks `rows`, so the box froze at
    // its first height until the next keystroke.
    mockScrollHeightFromRows();
    const { container, rerender } = render(<Textarea label="Bio" autoResize rows={4} />);
    expect(getTextarea(container).style.height).toBe(`${4 * FAKE_LINE_PX}px`);

    rerender(<Textarea label="Bio" autoResize rows={10} />);
    const textarea = getTextarea(container);
    expect(textarea).toHaveAttribute("rows", "10");
    expect(textarea.style.height).toBe(`${10 * FAKE_LINE_PX}px`);

    // Dropping `rows` is a geometry change too: under autoResize the floor returns to ONE row
    // (`minRows`), so the box must shrink back — not stay at the last measured 10.
    rerender(<Textarea label="Bio" autoResize />);
    expect(getTextarea(container).style.height).toBe(`${1 * FAKE_LINE_PX}px`);
    // `size` is in the same dep list for the same reason (it feeds the measurement through the
    // padding + line-height), but this mock derives scrollHeight from `rows` alone, so a size-only
    // change is not observable here — it is verified in the browser instead.
  });

  it("drops the auto-resized inline height when autoResize turns off (rows governs again)", () => {
    const { container, rerender } = render(<Textarea label="Bio" autoResize defaultValue={"a\nb\nc\nd\ne\nf\ng\nh\ni\nj"} />);
    const textarea = getTextarea(container);
    // jsdom has no layout, so scrollHeight is 0 — assert the mechanism, not the pixels: the
    // auto-resize path always writes an inline height, and switching back must clear it.
    expect(textarea.style.height).not.toBe("");

    rerender(<Textarea label="Bio" rows={4} defaultValue={"a\nb\nc\nd\ne\nf\ng\nh\ni\nj"} />);
    expect(getTextarea(container).style.height).toBe("");
    expect(getTextarea(container)).toHaveAttribute("rows", "4");
  });

  it("drops a manually dragged inline height when the declared geometry changes", () => {
    const { container, rerender } = render(<Textarea label="Bio" rows={4} />);
    // Simulate the user dragging the resize grip — the browser writes an inline height.
    getTextarea(container).style.height = "320px";

    rerender(<Textarea label="Bio" rows={8} />);
    expect(getTextarea(container).style.height).toBe("");
  });

  it("keeps a manually dragged height while the value changes", () => {
    const { container, rerender } = render(<Textarea label="Bio" rows={4} value="one" onChange={() => {}} />);
    getTextarea(container).style.height = "320px";

    rerender(<Textarea label="Bio" rows={4} value="one two" onChange={() => {}} />);
    expect(getTextarea(container).style.height).toBe("320px");
  });

  it("scrollFade moves the ring chrome onto a wrapper and leaves the control bare", () => {
    const { container } = render(<Textarea label="Bio" scrollFade />);
    const wrapper = container.querySelector('[class*="ring-primary"]');
    expect(wrapper).not.toBeNull();
    expect(wrapper).toHaveProperty("tagName", "DIV");
    expect(wrapper!.className).toContain("focus-within:ring-2");
    const textarea = getTextarea(container);
    expect(textarea.className).toContain("bg-transparent");
    expect(textarea.className).not.toContain("ring-primary");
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
  // `style` is accepted here like on every other control, but `autoResize` writes `el.style.height`
  // imperatively on each input, so a caller height loses on the next keystroke. A type can't say
  // "these two conflict", so a dev-mode warning is the tripwire.
  it("warns when a caller `style.height` fights `autoResize` (and still applies the rest)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Textarea label="Notes" autoResize style={{ height: 200, letterSpacing: "2px" }} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("owns the height"));

    warn.mockClear();
    render(<Textarea label="Bio" autoResize style={{ letterSpacing: "2px" }} />);
    expect(warn).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Bio")).toHaveStyle({ letterSpacing: "2px" });
    warn.mockRestore();
  });
});

const box = (c: HTMLElement) => c.querySelector("textarea")!.className;

describe("Textarea — disabled keeps its border colour", () => {
  it("still names a ring colour when disabled", () => {
    // The disabled branch used to REPLACE the ring-colour classes, and `ring-1` stays in the base —
    // so `--tw-ring-color` fell back to `currentcolor` (= `text-primary`). Light: gray-900 at 50%, i.e.
    // DARKER than an enabled field. Dark: `--color-text-primary` is gray-50, so a near-white ring on a dark
    // surface. Every sibling composes these as independent clauses via FieldShell; Textarea is the
    // one control that re-derives the box, and it is the one that got this wrong.
    const { container } = render(<Textarea aria-label="Notes" disabled />);
    expect(box(container)).toMatch(/ring-(primary|error_subtle)\b/);
    expect(box(container)).toContain("opacity-50");
  });

  it("keeps the ERROR ring while disabled", () => {
    // `invalid + disabled` was unreachable: the invalid branch sat after `disabled` in one ternary,
    // so a disabled invalid field rendered no red edge at all.
    const { container } = render(<Textarea aria-label="Notes" invalid disabled />);
    expect(box(container)).toContain("ring-error_subtle");
  });

  it("is unchanged when enabled", () => {
    const { container } = render(<Textarea aria-label="Notes" />);
    expect(box(container)).toContain("ring-primary");
    expect(box(container)).not.toContain("opacity-50");
  });
});
