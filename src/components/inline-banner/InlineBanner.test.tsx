import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { SEMANTIC_COLORS, type SemanticColor } from "../../lib/color";

import { InlineBanner } from "./InlineBanner";

/** The strip itself — the one element that carries the tone wash and the live-region role. */
const root = (c: HTMLElement) => c.firstElementChild as HTMLElement;
/** The glyph wrapper — the one `aria-hidden` node the component renders. */
const glyph = (c: HTMLElement) => c.querySelector("[aria-hidden='true']") as HTMLElement;
/* Class assertions match TOKENS, never substrings: `className.includes("py-2")` passes on `py-2.5`,
 * and a `[class*="…"]` probe can never fail. Split on whitespace, then `toContain`. */
const classes = (el: HTMLElement) => el.className.split(/\s+/);

describe("InlineBanner", () => {
  it("renders the title and description", () => {
    render(<InlineBanner title="Possible duplicate found" description="A customer with this phone number already exists." />);
    expect(screen.getByText("Possible duplicate found")).toBeInTheDocument();
    expect(screen.getByText(/already exists/i)).toBeInTheDocument();
  });

  it("hides the glyph from assistive tech — the title carries the message", () => {
    const { container } = render(<InlineBanner title="Saved" tone="success" />);
    expect(glyph(container)).toBeInTheDocument();
    expect(glyph(container).querySelector("svg")).toBeInTheDocument();
  });

  it("gives every tone a default glyph", () => {
    for (const tone of SEMANTIC_COLORS) {
      const { container } = render(<InlineBanner tone={tone} title="x" />);
      expect(glyph(container).querySelector("svg"), tone).not.toBeNull();
    }
  });

  it("caps a caller's icon at the same size as its own — an unsized <Icon /> still lands right", () => {
    const { container } = render(<InlineBanner title="x" icon={<svg data-testid="mine" />} />);
    // The cap is on the WRAPPER as a direct-child rule, so the call site passes no class at all.
    expect(classes(glyph(container))).toContain("[&>svg]:size-5");
    // The caller's glyph REPLACES the tone's; it does not render beside it.
    expect(glyph(container).querySelectorAll("svg")).toHaveLength(1);
    expect(screen.getByTestId("mine")).toBeInTheDocument();
  });

  it("tints the strip, never the copy", () => {
    const { container } = render(<InlineBanner tone="warning" title="Heads up" description="Detail" />);
    expect(classes(root(container))).toContain("bg-warning-primary");
    expect(classes(screen.getByText("Heads up"))).toContain("text-primary");
    expect(classes(screen.getByText("Detail"))).toContain("text-tertiary");
  });

  it("draws NO hairline by default, in any tone — including neutral", () => {
    for (const tone of SEMANTIC_COLORS) {
      const { container } = render(<InlineBanner tone={tone} title="x" />);
      // `ring-1` is the width every WASH_RING cell shares, so one probe covers all six.
      expect(classes(root(container)).includes("ring-1"), tone).toBe(false);
    }
  });

  it("gives every tone its own hairline under `bordered` — the edge follows the fill", () => {
    // The five hues take SUBTLE's `-200` stop; neutral's fill is a surface role, so its edge is too.
    const expected: Record<SemanticColor, string> = {
      neutral: "ring-secondary",
      brand: "ring-utility-brand-200",
      success: "ring-utility-green-200",
      warning: "ring-utility-amber-200",
      error: "ring-utility-red-200",
      info: "ring-utility-blue-200",
    };
    for (const tone of SEMANTIC_COLORS) {
      const { container } = render(<InlineBanner tone={tone} title="x" bordered />);
      const c = classes(root(container));
      expect(c, tone).toContain(expected[tone]);
      // An inset RING, never a border: a border grows the box 2px and moves the copy off the grid
      // its ringless siblings sit on.
      expect(c, tone).toContain("ring-1");
      expect(c, tone).toContain("ring-inset");
      expect(
        c.some((k) => k.startsWith("border")),
        tone
      ).toBe(false);
    }
  });

  it("keeps `bordered` independent of tone — neutral can drop it, a hue can take it", () => {
    const bare = render(<InlineBanner tone="neutral" title="x" />);
    expect(classes(root(bare.container))).not.toContain("ring-secondary");
    const ringed = render(<InlineBanner tone="error" title="x" bordered />);
    expect(classes(root(ringed.container))).toContain("ring-utility-red-200");
  });

  it("derives the live region from tone — error interrupts, nothing else does", () => {
    for (const tone of SEMANTIC_COLORS) {
      const { container } = render(<InlineBanner tone={tone} title="x" />);
      expect(root(container).getAttribute("role"), tone).toBe(tone === "error" ? "alert" : "status");
    }
  });

  it("lets `announce` override the derived politeness, in both directions", () => {
    const quiet = render(<InlineBanner tone="error" announce="polite" title="x" />);
    expect(root(quiet.container).getAttribute("role")).toBe("status");
    const loud = render(<InlineBanner tone="info" announce="assertive" title="x" />);
    expect(root(loud.container).getAttribute("role")).toBe("alert");
  });

  it('renders NO role at all under announce="off" — not an empty live region', () => {
    // Asserting the ABSENCE of the attribute, not `role !== "alert"`, which would pass on "status".
    const { container } = render(<InlineBanner tone="error" announce="off" title="x" />);
    expect(root(container).hasAttribute("role")).toBe(false);
  });

  it("renders bounded actions and fires them", async () => {
    const onClick = vi.fn();
    render(<InlineBanner title="Sign-in failed" actions={[{ label: "Try again", onClick }]} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders no action row at all when `actions` is absent or empty", () => {
    const none = render(<InlineBanner title="x" />);
    expect(none.container.querySelector("button")).toBeNull();
    const empty = render(<InlineBanner title="x" actions={[]} />);
    expect(empty.container.querySelector("button")).toBeNull();
  });

  it("renders an action with an href as a link", () => {
    render(<InlineBanner title="x" actions={[{ label: "Merge", href: "/merge/1" }]} />);
    expect(screen.getByRole("link", { name: "Merge" })).toHaveAttribute("href", "/merge/1");
  });

  it("keeps an action without a destination a button — an <a> has no role without href", () => {
    render(<InlineBanner title="x" actions={[{ label: "Retry", onClick: () => {} }]} />);
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("places an action's leading node — the caller owns it, so it is not hidden", () => {
    render(<InlineBanner title="x" actions={[{ label: "Merge", onClick: () => {}, leading: <span data-testid="plus">+</span> }]} />);
    const node = screen.getByTestId("plus");
    expect(node).toBeInTheDocument();
    expect(node.closest("[aria-hidden='true']")).toBeNull();
  });

  it("uses semantic tokens only", () => {
    const { container } = render(<InlineBanner tone="error" title="x" description="y" actions={[{ label: "Retry" }]} />);
    // Callout's regex, verbatim — the (?<!utility) lookbehind is what lets the utility-* ramps through.
    expect(container.innerHTML).not.toMatch(/(?<!utility)-(gray|brand|success|warning|error)-\d{2,3}\b/);
  });

  it("has no axe violations", async () => {
    const { container } = render(<InlineBanner title="Saved" description="Your changes are live." />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with actions in an assertive region", async () => {
    const { container } = render(
      <InlineBanner
        tone="error"
        title="Sign-in failed"
        description="Check the code and try again."
        actions={[{ label: "Try again" }, { label: "Use SSO", href: "/sso", variant: "tertiary" }]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
