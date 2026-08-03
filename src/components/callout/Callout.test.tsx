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
    const { container } = render(<Callout tone="error" title="Something went wrong" icon={<Glyph />} />);
    const wrapper = container.querySelector("[aria-hidden='true']");
    expect(wrapper?.className).toMatch(/error/);
    expect(screen.getByText("Something went wrong").className).toMatch(/text-fg\b/);
  });

  it("uses semantic tokens only", () => {
    const { container } = render(<Callout tone="success" title="Done" icon={<Glyph />} />);
    expect(container.innerHTML).not.toMatch(/-(gray|brand|success|warning|error)-\d{2,3}\b/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <Callout
        tone="error"
        icon={<Glyph />}
        title="Something went wrong"
        description="We couldn't load this."
        actions={[{ label: "Try again", onClick: () => {}, variant: "primary" }]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
