import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { axe } from "vitest-axe";

import { Indicator } from "./Indicator";

describe("Indicator", () => {
  it("renders a decorative dot by default (no content set), aria-hidden", () => {
    const { container } = render(<Indicator />);
    const visual = container.querySelector("[aria-hidden='true']");
    expect(visual).toBeInTheDocument();
    expect(container.innerHTML).toContain("rounded-full");
    // default tone = neutral
    expect(container.innerHTML).toContain("bg-border-primary");
  });

  it("maps tone to the right semantic fill (success = the online status token)", () => {
    const { container } = render(<Indicator color="success" />);
    expect(container.innerHTML).toContain("bg-fg-success-secondary");
    expect(container.innerHTML).not.toMatch(/bg-(gray|success|brand|error)-\d{2,3}\b/); // no raw ramp
  });

  it("the info tone maps to the verified-blue solid fill", () => {
    const { container } = render(<Indicator color="info" />);
    expect(container.innerHTML).toContain("bg-utility-blue-500");
  });

  it("exposes an accessible name via `label` (a visually-hidden sibling), keeping the visual decorative", () => {
    render(<Indicator color="success" label="Online" />);
    const sr = screen.getByText("Online");
    expect(sr).toHaveClass("sr-only");
  });

  it("raised adds the skeuomorphic gloss; a plain dot does not", () => {
    const { container: raised } = render(<Indicator raised />);
    expect(raised.querySelector("svg")).toBeInTheDocument(); // the reflection ellipse
    expect(raised.innerHTML).toContain("radial-gradient");

    const { container: flat } = render(<Indicator />);
    expect(flat.querySelector("svg")).not.toBeInTheDocument();
  });

  it("pulse renders a ping ring behind the dot", () => {
    const { container } = render(<Indicator pulse color="brand" />);
    expect(container.innerHTML).toContain("animate-ping");
  });

  it("bordered draws the contrast cutout ring; unbordered does not", () => {
    const { container: b } = render(<Indicator bordered />);
    expect(b.innerHTML).toContain("ring-bg-primary");
    const { container: n } = render(<Indicator />);
    expect(n.innerHTML).not.toContain("ring-bg-primary");
  });

  it("a scalloped icon marker is the composed 'verified seal' (masked flower + tone + glyph)", () => {
    const { container } = render(<Indicator shape="scalloped" color="info" icon={<svg data-testid="check" />} label="Verified" />);
    expect(screen.getByTestId("check")).toBeInTheDocument();
    // masked, not rounded; tone fill applied; contrast ring suppressed for the seal
    expect(container.innerHTML).not.toContain("rounded-full");
    expect(container.innerHTML).toContain("bg-utility-blue-500");
    expect(screen.getByText("Verified")).toHaveClass("sr-only");
  });

  it("an icon marker fills the box with the tone (default brand) and normalizes glyph size", () => {
    render(<Indicator icon={<svg data-testid="mark" />} />);
    const box = screen.getByTestId("mark").parentElement!;
    expect(box).toHaveClass("rounded-full");
    expect(box.className).toContain("overflow-hidden");
    expect(box.className).toContain("bg-brand-solid"); // default icon tone
  });

  it("count renders the number; a single digit is a square, multiple digits grow into a pill", () => {
    const { container: one } = render(<Indicator count={9} />);
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(one.innerHTML).toContain("size-"); // square box
    expect(one.innerHTML).not.toContain("min-w"); // no pill floor for one digit

    const { container: many } = render(<Indicator count={42} />);
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(many.innerHTML).toContain("min-w"); // grew into a pill
  });

  it("count clamps to `max` as `${max}+`", () => {
    render(<Indicator count={128} max={99} />);
    expect(screen.getByText("99+")).toBeInTheDocument();
  });

  it("precedence: count > icon > dot", () => {
    render(<Indicator icon={<svg data-testid="mark" />} count={3} />);
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByTestId("mark")).not.toBeInTheDocument();
  });

  it("has no axe violations (decorative dot, labeled dot, count)", async () => {
    const { container } = render(
      <>
        <Indicator />
        <Indicator color="success" label="Online" />
        <Indicator count={5} />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("Indicator — a fill that carries content must be able to hold it", () => {
  // Measured with the contrast gate's own resolver, white (`fg-on-brand`) on each fill:
  //   border-strong 1.47 · status-online 2.76 · bg-utility-blue-500 3.24
  //   bg-neutral-solid 7.69 · bg-success-solid 5.69 · bg-utility-blue-600 4.57
  // A `count` prints TEXT (AA 4.5:1); a glyph is non-text (1.4.11, 3:1); a dot carries nothing.
  // `pnpm contrast` cannot see any of this — it tests declared role PAIRS, and this pair was
  // composed across two maps inside a component.

  it("a COUNT never sits on a fill below the text bar", () => {
    for (const color of ["neutral", "success", "info"] as const) {
      const { container, unmount } = render(<Indicator count={5} color={color} />);
      expect(container.innerHTML).not.toContain("bg-border-primary"); // 1.47
      expect(container.innerHTML).not.toContain("bg-fg-success-secondary"); // 2.76
      expect(container.innerHTML).not.toContain("bg-utility-blue-500"); // 3.24
      unmount();
    }
  });

  it("a GLYPH swaps only the hues under the non-text bar", () => {
    const neutral = render(<Indicator icon={<svg />} color="neutral" />);
    expect(neutral.container.innerHTML).not.toContain("bg-border-primary");
    neutral.unmount();

    const success = render(<Indicator icon={<svg />} color="success" />);
    expect(success.container.innerHTML).not.toContain("bg-fg-success-secondary");
    success.unmount();
  });

  it("keeps the verified seal on its own token — 3.24 clears the non-text bar", () => {
    // `--color-utility-blue-500` is a deliberate brand mark. Recolouring it to blue-600 to satisfy a bar
    // that does not apply to a glyph would change what the seal IS.
    const { container } = render(<Indicator icon={<svg />} color="info" shape="scalloped" />);
    expect(container.innerHTML).toContain("bg-utility-blue-500");
  });

  it("leaves a BARE DOT on its status hue — nothing is printed on it", () => {
    // The online green is how a presence dot is recognised; swapping it for the darker label-safe
    // stop would change its meaning, and there is no text-contrast requirement to satisfy.
    const { container } = render(<Indicator color="success" />);
    expect(container.innerHTML).toContain("bg-fg-success-secondary");
  });
});

/* `seamless` is Mechanism A applied to a dot: the fill comes from the host's inherited text color at
   full strength (`bg-current`, not the chip recipe's 10% wash) and the box is a flat 6px. It is what
   `<Badge dot>` became — a caller composes `leading={<Indicator seamless/>}` and the badge's own -500
   accent reaches the dot through the slot's text color, so no color is named twice. */
const tokens = (el: Element | null) => (el?.getAttribute("class") ?? "").split(/\s+/);

describe("Indicator — seamless (host-inherited dot)", () => {
  it("takes bg-current and the flat 6px box in place of the token pair", () => {
    const { container } = render(<Indicator seamless />);
    const outer = container.querySelector("[aria-hidden='true']");
    // token match, not substring: "size-1.5" contains "size-1"
    expect(tokens(outer)).toContain("size-1.5");
    expect(tokens(outer?.firstElementChild ?? null)).toContain("bg-current");
    expect(container.innerHTML).not.toContain("bg-border-primary"); // the neutral default is gone
  });

  it("ignores `color` — the point is that the host, not the caller, owns the tone", () => {
    const { container } = render(<Indicator seamless color="success" />);
    expect(container.innerHTML).not.toContain("bg-fg-success-secondary");
    expect(tokens(container.querySelector("[aria-hidden='true']")?.firstElementChild ?? null)).toContain("bg-current");
  });

  it("is FLAT across the size ramp — a badge dot is one size at every badge size", () => {
    for (const size of ["sm", "md", "lg"] as const) {
      const { container, unmount } = render(<Indicator seamless size={size} />);
      expect(tokens(container.querySelector("[aria-hidden='true']"))).toContain("size-1.5");
      unmount();
    }
  });

  it("is ignored by a count or an icon — white content needs a fill with a contrast promise", () => {
    const count = render(<Indicator seamless count={3} />);
    expect(count.container.innerHTML).not.toContain("bg-current");
    expect(count.container.innerHTML).toContain("bg-error-solid"); // still the notification red
    count.unmount();

    const icon = render(<Indicator seamless icon={<svg />} />);
    expect(icon.container.innerHTML).not.toContain("bg-current");
    icon.unmount();
  });

  it("still honors `label` and stays decorative without one", async () => {
    const { container } = render(<Indicator seamless label="Active" />);
    expect(screen.getByText("Active")).toHaveClass("sr-only");
    expect(await axe(container)).toHaveNoViolations();
  });
});
