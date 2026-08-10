import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { SURFACE_VARIANTS } from "../../lib/surface";

import { Card, type CardVariant } from "./Card";

function Glyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
    </svg>
  );
}

describe("Card", () => {
  it("renders the body with no chrome", () => {
    render(<Card>Just a box</Card>);
    expect(screen.getByText("Just a box")).toBeInTheDocument();
  });

  it("imposes no display or gap when there is no chrome, so the caller's layout governs", () => {
    // A bare Card is PURELY a surface — StoryPlayground passes `grid …` and must get a grid.
    const { container } = render(<Card className="grid gap-6">content</Card>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).not.toMatch(/\bflex\b/);
    expect(root.className).toMatch(/\bgrid\b/);
    expect(root.className).toMatch(/\bgap-6\b/);
  });

  it("stacks header/body/footer once any chrome is present", () => {
    const { container } = render(
      <Card title="Team plan" footer={<button type="button">Upgrade</button>}>
        body
      </Card>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toMatch(/flex flex-col/);
    expect(screen.getByText("Team plan")).toBeInTheDocument();
    expect(screen.getByText("body")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upgrade" })).toBeInTheDocument();
  });

  it("renders the header for a lone trailing node — no title required", () => {
    render(<Card trailing={<span>3 new</span>}>body</Card>);
    expect(screen.getByText("3 new")).toBeInTheDocument();
  });

  it("does NOT aria-hide a caller's leading/trailing node", () => {
    // Slot policy: hiding is a one-way door, and it silently dropped count chips from the
    // accessible name. A decorative node hides itself; this wrapper must not decide for it.
    render(
      <Card title="Members" leading={<span>avatar</span>} trailing={<span>8</span>}>
        body
      </Card>
    );
    expect(screen.getByText("avatar").closest("[aria-hidden='true']")).toBeNull();
    expect(screen.getByText("8").closest("[aria-hidden='true']")).toBeNull();
  });

  it("keeps a heading passed as `title` valid — the wrapper is never a <p>", () => {
    const { container } = render(<Card title={<h3>Billing</h3>}>body</Card>);
    expect(container.querySelector(":scope p h3")).toBeNull();
    expect(screen.getByRole("heading", { name: "Billing", level: 3 })).toBeInTheDocument();
  });

  it("bleeds dividers to the radius so the rule is not inset by the gutter", () => {
    const { container } = render(
      <Card dividers="line" padding="lg" title="Header" footer="Footer">
        body
      </Card>
    );
    expect(container.innerHTML).toMatch(/-mx-6 px-6/);
    // The rule is a `::after` inside a TRANSPARENT border box: the border keeps the 1px of layout
    // the panel rhythm is measured against, while the paint moves somewhere a texture can live.
    // Asserted as separate tokens — `cn()` decides the order, and that is not the contract.
    expect(container.innerHTML).toContain("border-transparent");
    expect(container.innerHTML).toContain("border-b");
    expect(container.innerHTML).toContain("border-t");
    expect(container.innerHTML).toContain("after:rule-y");
  });

  it("draws no dividers by default", () => {
    const { container } = render(
      <Card title="Header" footer="Footer">
        body
      </Card>
    );
    expect(container.innerHTML).not.toMatch(/after:rule-y/);
  });

  it("rings the edge rather than bordering it, at every variant", () => {
    // A border adds to the box, so a bordered card renders 2px wider than a ringed sibling in the
    // same row — the defect that got Badge's `modern` variant deleted. See src/lib/surface.ts.
    for (const variant of ["elevated", "outlined", "subtle"] as const) {
      const { container } = render(<Card variant={variant}>x</Card>);
      const root = container.firstElementChild as HTMLElement;
      expect(root.className).toMatch(/ring-1 ring-secondary ring-inset/);
      expect(root.className).not.toMatch(/\bborder border-secondary\b/);
    }
  });

  /* The previous version of this test asserted only that `elevated`'s class string CONTAINED
   * `shadow-xs`. That passed for as long as the two variants were literally the same box — same
   * `bg-primary` fill, same ring — separated by a 5%-black shadow that composites to a 1/255 step on
   * dark and is out-contrasted by the card's own hairline on light. A class-string assertion cannot
   * see that, so this asserts the thing that actually distinguishes them on screen: the FILL. */
  it("gives every variant its own fill, so no two render as the same box", () => {
    const fill = (v: CardVariant) => {
      const { container } = render(<Card variant={v}>x</Card>);
      const cls = (container.firstElementChild as HTMLElement).className;
      // The surface fills, by name. This used to be `/\bbg-bg[\w-]*/` — one stem that happened to
      // cover all three because every surface role was spelled `bg-bg-*`. Under the mirror layer the
      // short spelling has no shared stem, so the roles are named.
      const match = cls.match(/\bbg-(?:primary_alt|primary|secondary|sunken)\b/);
      expect(match, `variant "${v}" declares no fill`).not.toBeNull();
      return match![0];
    };
    const fills = SURFACE_VARIANTS.map(fill);
    expect(new Set(fills).size).toBe(SURFACE_VARIANTS.length);
  });

  it("lifts only on `elevated`", () => {
    const { container: a } = render(<Card variant="elevated">x</Card>);
    expect((a.firstElementChild as HTMLElement).className).toMatch(/shadow-sm/);
    const { container: b } = render(<Card variant="outlined">x</Card>);
    expect((b.firstElementChild as HTMLElement).className).not.toMatch(/shadow-/);
  });

  it("emits no gutter at padding='none', so full-bleed content reaches the radius", () => {
    const { container } = render(<Card padding="none">x</Card>);
    expect((container.firstElementChild as HTMLElement).className).not.toMatch(/\bp-\d/);
  });

  it("redraws its edge above the content at padding='none', where a full-bleed child would cover it", () => {
    // An inset ring is a box-shadow on the Card's own background layer, so a child painting a fill
    // out to the border box hides it. Measured on a full-bleed <Link> with `hover:bg-secondary`:
    // the left edge went #EAECF0 → #F9FAFB on hover until this overlay was added.
    const { container } = render(<Card padding="none">x</Card>);
    expect((container.firstElementChild as HTMLElement).className).toMatch(/after:ring-1/);
  });

  it("does not pay for the edge overlay when a gutter already keeps children off the edge", () => {
    for (const padding of ["sm", "md", "lg"] as const) {
      const { container } = render(<Card padding={padding}>x</Card>);
      expect((container.firstElementChild as HTMLElement).className).not.toMatch(/after:ring-1/);
    }
  });

  it("forwards rest props and merges className last", () => {
    const { container } = render(
      <Card data-testid="surface" className="max-w-md">
        x
      </Card>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute("data-testid", "surface");
    expect(root.className).toMatch(/max-w-md/);
  });

  it("uses semantic tokens only", () => {
    const { container } = render(
      <Card variant="subtle" title="Tokens" description="No raw ramps" leading={<Glyph />} footer="ok">
        body
      </Card>
    );
    expect(container.innerHTML).not.toMatch(/(?<!utility)-(gray|brand|success|warning|error)-\d{2,3}\b/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <Card
        dividers="line"
        title={<h3>Team plan</h3>}
        description="Billed annually"
        leading={<Glyph />}
        trailing={<span>Active</span>}
        footer={<button type="button">Upgrade</button>}
      >
        Your workspace has 8 members.
      </Card>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
