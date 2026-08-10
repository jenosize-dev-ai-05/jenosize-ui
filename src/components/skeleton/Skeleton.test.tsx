import { render } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { axe } from "vitest-axe";

import { AvatarLabelGroup } from "../avatar/AvatarLabelGroup";
import { AvatarProfilePhoto } from "../avatar/AvatarProfilePhoto";

import { Skeleton, SkeletonText } from "./Skeleton";

/** Class-token matching, not substring: `"h-3.5"` contains `"h-3"`, and `"rounded-lg"` is a
 *  substring of nothing but itself only by luck. Split on whitespace and compare whole tokens. */
function classes(el: Element): string[] {
  return el.className.split(/\s+/).filter(Boolean);
}

function bars(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>("[aria-hidden='true']")].filter((el) => classes(el).includes("animate-pulse"));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Skeleton", () => {
  it("renders one aria-hidden bar carrying the house pulse + fill + corner", () => {
    const { container } = render(<Skeleton className="h-4 w-32" />);
    const bar = container.firstElementChild!;

    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(classes(bar)).toEqual(expect.arrayContaining(["animate-pulse", "bg-tertiary", "rounded-lg", "h-4", "w-32"]));
  });

  it("stops animating under prefers-reduced-motion but keeps the bar visible", () => {
    const { container } = render(<Skeleton className="h-4" />);
    // WCAG 2.2.2: `animate-pulse` runs forever, so it must yield. The bar itself stays —
    // it is still carrying the "content is coming" meaning.
    expect(classes(container.firstElementChild!)).toContain("motion-reduce:animate-none");
    expect(classes(container.firstElementChild!)).not.toContain("motion-reduce:hidden");
  });

  it("shape=circle swaps the corner, and nothing else", () => {
    const { container } = render(<Skeleton shape="circle" className="size-10" />);
    const bar = classes(container.firstElementChild!);

    expect(bar).toContain("rounded-full");
    expect(bar).not.toContain("rounded-lg");
    expect(bar).toEqual(expect.arrayContaining(["animate-pulse", "bg-tertiary"]));
  });

  it("a className corner wins over the shape default (tailwind-merge), so a host can pass its own radius", () => {
    // AvatarGroup relies on exactly this: a square group must not reveal circles.
    const { container } = render(<Skeleton className="rounded-md" />);
    const bar = classes(container.firstElementChild!);

    expect(bar).toContain("rounded-md");
    expect(bar).not.toContain("rounded-lg");
  });

  it("has no accessible content of its own — the REGION owes the aria-busy", async () => {
    const { container } = render(
      <div aria-busy="true">
        <Skeleton className="h-4 w-32" />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("SkeletonText", () => {
  it("draws three staggered lines by default — no two adjacent widths equal", () => {
    const { container } = render(<SkeletonText />);
    const lines = bars(container);

    expect(lines).toHaveLength(3);
    const widths = lines.map((line) => classes(line).find((c) => c.startsWith("w-")));
    expect(new Set(widths).size).toBe(3);
  });

  it("honours `lines`, and the size ladder sets the line height", () => {
    expect(bars(render(<SkeletonText lines={6} />).container)).toHaveLength(6);

    for (const [size, height] of [
      ["sm", "h-3"],
      ["md", "h-4"],
      ["lg", "h-5"],
    ] as const) {
      const { container } = render(<SkeletonText size={size} lines={1} />);
      expect(classes(bars(container)[0]!)).toContain(height);
    }
  });

  it("warns on a non-positive `lines` instead of silently rendering nothing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<SkeletonText lines={0} />);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]!.join(" ")).toMatch(/lines/);
    // The clamp still keeps the render honest — the warning reports the mistake, it does not fix it.
    expect(bars(container)).toHaveLength(0);
  });

  it("is decorative end to end", async () => {
    const { container } = render(
      <div aria-busy="true">
        <SkeletonText />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("built-in loading states render the same primitive", () => {
  it("AvatarLabelGroup draws the avatar box + BOTH lines, and announces busy once", async () => {
    const { container } = render(<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitledui.com" loading />);

    const region = container.firstElementChild!;
    expect(region).toHaveAttribute("aria-busy", "true");
    // avatar + title + subtitle — the subtitle line is unconditional so nothing jumps when it lands.
    expect(bars(container)).toHaveLength(3);
    expect(container.querySelectorAll("[aria-busy]")).toHaveLength(1);

    expect(await axe(container)).toHaveNoViolations();
  });

  it("AvatarLabelGroup keeps the group's own box size and corner", () => {
    const { container } = render(<AvatarLabelGroup title="Olivia" size="lg" shape="square" loading />);
    const avatar = classes(bars(container)[0]!);

    expect(avatar).toContain("size-12"); // AVATAR_SIZE.lg.box
    expect(avatar).toContain("rounded-md"); // AVATAR_SHAPE.square, not the bar default
  });

  it("AvatarProfilePhoto draws one disc at the profile scale, with no photo treatment around it", () => {
    const { container } = render(<AvatarProfilePhoto name="Olivia" size="lg" loading />);
    const disc = bars(container);

    expect(disc).toHaveLength(1);
    expect(classes(disc[0]!)).toEqual(expect.arrayContaining(["size-40", "rounded-full"]));
    // The hairline/gloss/shadow belong to the PHOTO — around a grey disc they read as a broken image.
    expect(container.innerHTML).not.toContain("ring-secondary_alt");
    expect(container.innerHTML).not.toContain("shadow-2xl");
  });

  it("a loading profile photo exposes no img role — there is no image yet to name", () => {
    const { container } = render(<AvatarProfilePhoto name="Olivia" loading />);
    expect(container.querySelector("[role='img']")).toBeNull();
  });
});
