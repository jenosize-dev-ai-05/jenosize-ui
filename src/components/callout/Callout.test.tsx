import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Callout } from "./Callout";

function Glyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
    </svg>
  );
}

/** The first rendered button's classes — the size ladder shows up as the bar height. */
const cls = (c: HTMLElement) => c.querySelector("button")?.className ?? "";

/** The icon container's classes. It is the one `aria-hidden` node the component renders. */
function iconBox(props: React.ComponentProps<typeof Callout>) {
  const { container } = render(<Callout {...props} />);
  return container.querySelector("[aria-hidden='true']")?.className ?? "";
}

describe("Callout", () => {
  it("renders the title and description", () => {
    render(<Callout title="Nothing here yet" description="Rows will appear once there is data." />);
    expect(screen.getByText("Nothing here yet")).toBeInTheDocument();
    expect(screen.getByText(/rows will appear/i)).toBeInTheDocument();
  });

  it("hides the decorative icon from assistive tech — the title carries the message", () => {
    const { container } = render(<Callout title="Offline" icon={<Glyph />} />);
    const wrapper = container.querySelector("[aria-hidden='true']");
    expect(wrapper).toBeInTheDocument();
    expect(wrapper?.querySelector("svg")).toBeInTheDocument();
  });

  it("renders bounded actions and fires them", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Callout title="No results" actions={[{ label: "Clear filters", onClick }]} />);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders an action with an href as a link", () => {
    render(<Callout title="Get started" actions={[{ label: "Read the docs", href: "/docs", variant: "primary" }]} />);
    expect(screen.getByRole("link", { name: "Read the docs" })).toHaveAttribute("href", "/docs");
  });

  it("tints only the icon container — the copy stays neutral so the message carries the meaning", () => {
    const { container } = render(<Callout color="error" title="Something went wrong" icon={<Glyph />} />);
    const wrapper = container.querySelector("[aria-hidden='true']");
    expect(wrapper?.className).toMatch(/error/);
    expect(screen.getByText("Something went wrong").className).toMatch(/text-primary\b/);
  });

  it("gives every colour the SAME raised box — one silhouette, never a circle for some of them", () => {
    for (const color of ["neutral", "brand", "success", "warning", "error", "info"] as const) {
      const className = iconBox({ color, title: "Nothing here yet", icon: <Glyph /> });
      expect(className).toMatch(/\bbg-primary_alt\b/);
      expect(className).toMatch(/\bshadow-skeuomorphic\b/);
      // The box is a rounded SQUARE and takes none of the soft wash — that split is gone.
      expect(className).not.toMatch(/\brounded-full\b/);
      expect(className).not.toMatch(/utility-\w+-50\b/);
    }
  });

  it("puts the COLOUR in the GLYPH only — the container is one treatment", () => {
    expect(iconBox({ title: "Nothing here yet", icon: <Glyph /> })).toMatch(/\btext-secondary\b/);
    expect(iconBox({ color: "success", title: "All caught up", icon: <Glyph /> })).toMatch(/\btext-success-primary\b/);
  });

  it("steps the radius with the box size — 8 / 10 / 12px at 40 / 48 / 56px", () => {
    expect(iconBox({ size: "sm", title: "t", icon: <Glyph /> })).toMatch(/\brounded-lg\b/);
    expect(iconBox({ size: "md", title: "t", icon: <Glyph /> })).toMatch(/rounded-\[10px\]/);
    expect(iconBox({ size: "lg", title: "t", icon: <Glyph /> })).toMatch(/\brounded-xl\b/);
  });

  it("places an action's leading node — the caller owns it, so it is not hidden", () => {
    render(<Callout title="Add your first vendor" actions={[{ label: "Add vendor", onClick: () => {}, leading: <span data-testid="plus">+</span> }]} />);
    const node = screen.getByTestId("plus");
    expect(node).toBeInTheDocument();
    expect(node.closest("[aria-hidden='true']")).toBeNull();
  });

  it("scales the action buttons with the block — a lg Callout must not hand back sm buttons", () => {
    const { container: sm } = render(<Callout size="sm" title="a" actions={[{ label: "Go", onClick: () => {} }]} />);
    const { container: lg } = render(<Callout size="lg" title="a" actions={[{ label: "Go", onClick: () => {} }]} />);
    expect(cls(sm)).toMatch(/\bh-9\b/);
    expect(cls(lg)).toMatch(/\bh-11\b/);
    expect(cls(sm)).not.toBe(cls(lg));
  });

  it("uses semantic tokens only", () => {
    const { container } = render(<Callout color="success" title="Done" icon={<Glyph />} />);
    expect(container.innerHTML).not.toMatch(/(?<!utility)-(gray|brand|success|warning|error)-\d{2,3}\b/);
  });

  it("shows an illustration instead of the icon box — one slot, one occupant", () => {
    const { container } = render(<Callout illustration="cloud" title="No results" />);
    const visual = container.querySelector("[aria-hidden='true']");
    expect(visual?.querySelector("svg")).toBeInTheDocument();
    // The raised glyph container is not rendered at all — the drawing IS the visual.
    expect(visual?.className).not.toMatch(/\bbg-primary_alt\b/);
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(1);
  });

  it("hands the illustration the block's own size — and nothing else", () => {
    const lg = render(<Callout illustration="box" size="lg" title="t" />).container.querySelector("[aria-hidden='true']");
    const sm = render(<Callout illustration="box" size="sm" title="t" />).container.querySelector("[aria-hidden='true']");
    // `lg`/`sm` are separately drawn, so the viewBox differs — proof the size crossed over.
    expect(lg?.querySelector("svg")?.getAttribute("viewBox")).not.toBe(sm?.querySelector("svg")?.getAttribute("viewBox"));
    // The drawing has no tone axis, so nothing but the gray palette may reach it. `tone` is a type
    // error on this branch (see Callout.test-d.tsx); this guards the runtime side of that.
    expect(lg?.className).not.toMatch(/illustration-(brand|success|warning|error|info)-\d/);
  });

  it("has no axe violations with an illustration", async () => {
    const { container } = render(
      <Callout
        illustration="documents"
        title="No files yet"
        description="Upload one to get started."
        actions={[{ label: "Upload", onClick: () => {}, variant: "primary" }]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <Callout
        color="error"
        icon={<Glyph />}
        title="Something went wrong"
        description="We couldn't load this."
        actions={[{ label: "Try again", onClick: () => {}, variant: "primary" }]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
