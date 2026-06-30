import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { axe } from "vitest-axe";

import { Avatar } from "./Avatar";
import { getInitials } from "./shared";

describe("getInitials", () => {
  it("takes first + last initial, uppercased", () => {
    expect(getInitials("Jane Doe")).toBe("JD");
  });
  it("single word -> one letter", () => {
    expect(getInitials("madonna")).toBe("M");
  });
  it("empty / whitespace -> empty", () => {
    expect(getInitials(" ".repeat(3))).toBe("");
  });
});

describe("Avatar", () => {
  it("with a name exposes role=img and the name as the accessible label", () => {
    render(<Avatar name="Jane Doe" />);
    expect(screen.getByRole("img", { name: "Jane Doe" })).toBeInTheDocument();
  });

  it("without a name is decorative (no role=img)", () => {
    render(<Avatar />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("renders derived initials in the fallback", () => {
    render(<Avatar name="Jane Doe" />);
    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("xxs suppresses initials (icon fallback) but keeps the accessible name", () => {
    render(<Avatar name="Jane Doe" size="xxs" />);
    expect(screen.queryByText("JD")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Jane Doe" })).toBeInTheDocument();
  });

  it("applies the per-size box geometry (md = size-10)", () => {
    render(<Avatar name="Jane Doe" />);
    expect(screen.getByRole("img").className).toContain("size-10");
  });

  it("has no axe violations", async () => {
    const { container } = render(<Avatar name="Jane Doe" status="online" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
