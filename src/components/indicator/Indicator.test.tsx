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
    expect(container.innerHTML).toContain("bg-border-strong");
  });

  it("maps tone to the right semantic fill (success = the online status token)", () => {
    const { container } = render(<Indicator color="success" />);
    expect(container.innerHTML).toContain("bg-status-online");
    expect(container.innerHTML).not.toMatch(/bg-(gray|success|brand|error)-\d{2,3}\b/); // no raw ramp
  });

  it("the info tone maps to the verified-blue solid fill", () => {
    const { container } = render(<Indicator color="info" />);
    expect(container.innerHTML).toContain("bg-bg-info-solid");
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
    expect(b.innerHTML).toContain("ring-bg");
    const { container: n } = render(<Indicator />);
    expect(n.innerHTML).not.toContain("ring-bg");
  });

  it("a scalloped icon marker is the composed 'verified seal' (masked flower + tone + glyph)", () => {
    const { container } = render(<Indicator shape="scalloped" color="info" icon={<svg data-testid="check" />} label="Verified" />);
    expect(screen.getByTestId("check")).toBeInTheDocument();
    // masked, not rounded; tone fill applied; contrast ring suppressed for the seal
    expect(container.innerHTML).not.toContain("rounded-full");
    expect(container.innerHTML).toContain("bg-bg-info-solid");
    expect(screen.getByText("Verified")).toHaveClass("sr-only");
  });

  it("an icon marker fills the box with the tone (default brand) and normalizes glyph size", () => {
    render(<Indicator icon={<svg data-testid="mark" />} />);
    const box = screen.getByTestId("mark").parentElement!;
    expect(box).toHaveClass("rounded-full");
    expect(box.className).toContain("overflow-hidden");
    expect(box.className).toContain("bg-bg-brand"); // default icon tone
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
