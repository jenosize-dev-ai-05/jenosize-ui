import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { RULE_TEXTURE, RULE_TONE, RULE_WEIGHT } from "../../lib/rule";

import { Separator, type SeparatorOrientation, type SeparatorProps } from "./Separator";

const rule = (container: HTMLElement) => container.querySelector("[role='separator'], hr");

describe("Separator", () => {
  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <p>Above</p>
        <Separator />
        <p>Below</p>
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations when decorative", async () => {
    const { container } = render(
      // `render={<span />}` because the default is a `<div>`, which is not legal inside a `<p>` —
      // the same escape the docs and the playground's meta story use.
      <p className="flex items-center">
        2.4 MB <Separator orientation="vertical" decorative render={<span />} /> Complete
      </p>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("announces itself as a separator with its orientation", () => {
    render(<Separator />);
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "horizontal");
  });

  it("reports a vertical orientation to assistive tech", () => {
    render(<Separator orientation="vertical" />);
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
  });

  it("leaves the a11y tree entirely when decorative", () => {
    const { container } = render(<Separator decorative />);
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("does not emit aria-hidden at all by default", () => {
    const { container } = render(<Separator />);
    expect(container.firstElementChild).not.toHaveAttribute("aria-hidden");
  });

  describe("paint", () => {
    it("draws a solid hairline in the library tone by default", () => {
      const { container } = render(<Separator />);
      const el = rule(container);
      expect(el?.className).toContain("rule-y");
      expect(el?.className).toContain(RULE_TEXTURE.line.y);
      expect(el?.className).toContain(RULE_TONE.default);
      expect(el?.className).toContain("h-px");
    });

    // The axis a rule SEPARATES, not the dimension it sets — reading it the other way inverts the
    // dot pitch and a vertical rule dots ACROSS its own thin axis instead of down its length.
    //
    // Asserted against the TABLE, not against the literal values it currently holds: what this test
    // owns is that the component reached for the `x` cell, and `x` ≠ `y` is what proves that. Pasting
    // the pitch in went stale the first time the dot geometry moved.
    it("reads a vertical rule off the x axis", () => {
      const { container } = render(<Separator orientation="vertical" texture="dot" />);
      const el = rule(container);
      expect(el?.className).toContain("rule-x");
      expect(el?.className).toContain(RULE_TEXTURE.dot.x);
      expect(el?.className).toContain(RULE_WEIGHT.dot.x);
      expect(el?.className).not.toContain(RULE_TEXTURE.dot.y);
    });

    it("takes dot's thicker thin axis and line's hairline from the weight table", () => {
      const { container, rerender } = render(<Separator texture="dot" />);
      expect(rule(container)?.className).toContain(RULE_WEIGHT.dot.y);
      rerender(<Separator texture="line" />);
      expect(rule(container)?.className).toContain(RULE_WEIGHT.line.y);
    });

    it("runs a dash along the rule's own axis", () => {
      const { container, rerender } = render(<Separator texture="dashed" />);
      expect(rule(container)?.className).toContain("to_right");
      rerender(<Separator orientation="vertical" texture="dashed" />);
      expect(rule(container)?.className).toContain("to_bottom");
    });

    // Texture changes the ink, never the colour — that is what lets a nav mix two weights of one
    // rule without introducing a second token.
    it("keeps the same tone across every texture", () => {
      for (const texture of ["line", "dot", "dashed"] as const) {
        const { container, unmount } = render(<Separator texture={texture} />);
        expect(rule(container)?.className).toContain(RULE_TONE.default);
        unmount();
      }
    });

    it("takes the strong tone on request", () => {
      const { container } = render(<Separator tone="strong" />);
      expect(rule(container)?.className).toContain(RULE_TONE.strong);
    });
  });

  describe("geometry", () => {
    // The type now makes `length` unreachable on a LITERAL horizontal rule, so this reaches it the
    // way a real caller still can: a RUNTIME orientation, where `O` infers the whole union and the
    // conditional distributes. That is the case the runtime rule has to keep covering — the compiler
    // cannot know which member applies, so the component must still ignore the height it was handed.
    it("fills its line when horizontal, whatever the length", () => {
      // A config OBJECT, not a `const orientation: SeparatorOrientation` — control-flow analysis
      // narrows an annotated const straight back to its initializer, so the literal form trips the
      // very guard this test needs to get past. A property type is not narrowed, which is exactly the
      // shape a real dynamic caller (the playground's own `Cfg`) hands over.
      const dynamic: SeparatorProps<SeparatorOrientation> = { orientation: "horizontal", length: "sm" };
      const { container } = render(<Separator {...dynamic} />);
      expect(rule(container)?.className).toContain("w-full");
      expect(rule(container)?.className).not.toContain("h-3");
    });

    it("stands at the text line box by default when vertical", () => {
      const { container } = render(<Separator orientation="vertical" />);
      expect(rule(container)?.className).toContain("h-5");
    });

    it.each([
      ["sm", "h-3"],
      ["md", "h-5"],
      ["full", "self-stretch"],
    ] as const)("sizes a vertical rule at length=%s", (length, expected) => {
      const { container } = render(<Separator orientation="vertical" length={length} />);
      expect(rule(container)?.className).toContain(expected);
    });

    it("lays down twice the ink at weight=thick", () => {
      const { container, rerender } = render(<Separator />);
      expect(rule(container)?.className).toContain("h-px");
      rerender(<Separator weight="thick" />);
      const cls = rule(container)?.className ?? "";
      expect(cls).toContain("h-0.5");
      // TOKEN match, not substring: "h-px" is not a prefix of "h-0.5", but asserting the absence of a
      // class by `toContain` is how a near-miss passes elsewhere in this repo.
      expect(cls.split(" ")).not.toContain("h-px");
    });

    it("scales the dash 2x with the box, so a thick dash keeps its aspect ratio", () => {
      const { container, rerender } = render(<Separator texture="dashed" />);
      expect(rule(container)?.className).toContain("_0_3px,transparent_3px_6px)");
      rerender(<Separator texture="dashed" weight="thick" />);
      expect(rule(container)?.className).toContain("_0_6px,transparent_6px_12px)");
    });

    // `line` has NO thick gradient on purpose — it paints through the reader's solid-fill fallback,
    // which scales to any box height. Only the box changes, and `--rule-image` stays `initial`.
    it("thickens a line with the box alone, not with a second gradient", () => {
      const { container } = render(<Separator weight="thick" />);
      const cls = rule(container)?.className ?? "";
      expect(cls).toContain("[--rule-image:initial]");
      expect(cls).toContain("h-0.5");
    });

    // For a dot the ink IS the dot, so `thick` doubles the DOT and its pitch with it — a 4px dot on a
    // 10px stride, in a 5px box. The box is 5 and not 6 because a 4px dot in a 4px box measured CLIPPED
    // FLAT at DPR 1 (`[2, 4, 4, 2]` of per-row ink); one spare px is the same rule the hairline needed.
    it("doubles the dot AND its pitch at weight=thick", () => {
      const { container, rerender } = render(<Separator texture="dot" />);
      const hairline = rule(container)?.className ?? "";
      expect(hairline).toContain("[--rule-size:5px_3px]");
      expect(hairline).toContain("h-[3px]");
      rerender(<Separator texture="dot" weight="thick" />);
      const thick = rule(container)?.className ?? "";
      expect(thick).toContain("[--rule-size:10px_5px]");
      expect(thick).toContain("h-[5px]");
      // The dot's own radius doubles too — a 4px dot in a 5px stride would be nearly a solid line.
      expect(thick).toContain("circle,var(--rule,var(--color-border-secondary))_2px,transparent_2px)");
    });

    // Furniture, not content: a rule that squeezed to a subpixel would vanish at exactly the
    // density it exists to survive.
    it("never shrinks in a flex row", () => {
      const { container } = render(<Separator orientation="vertical" />);
      expect(rule(container)?.className).toContain("shrink-0");
    });
  });

  describe("polymorphism", () => {
    it("renders as an <hr> on request, and kills preflight's border so the paint shows", () => {
      const { container } = render(<Separator render={<hr />} />);
      const el = container.querySelector("hr");
      expect(el).toBeInTheDocument();
      expect(el?.className).toContain("border-none");
      expect(el?.className).toContain("rule-y");
    });

    it("renders as an <li> so a rule can live inside a list", () => {
      const { container } = render(
        <ul>
          <Separator render={<li />} />
        </ul>
      );
      expect(container.querySelector("li")).toHaveAttribute("role", "separator");
    });

    // The default is a `<div>`, which is NOT a legal descendant of `<p>` — React logs a nesting
    // error rather than failing, so this is easy to ship. A flex parent blockifies the span, so
    // `render={<span />}` is the inline escape and the box is identical.
    it("renders as a <span> so a rule can punctuate a paragraph", () => {
      const { container } = render(
        <p className="flex items-center">
          2.4 MB <Separator orientation="vertical" length="sm" decorative render={<span />} /> Complete
        </p>
      );
      const el = container.querySelector("span");
      expect(el).toBeInTheDocument();
      expect(el?.className).toContain("rule-x");
      expect(el?.className).toContain("h-3");
      expect(container.querySelector(":scope p > div")).toBeNull();
    });
  });

  it("takes layout-only className last, so a caller's margin wins", () => {
    const { container } = render(<Separator className="my-4" />);
    expect(rule(container)?.className).toContain("my-4");
  });
});
