import { cleanup, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { ScrollArea } from "./ScrollArea";
import { maskAxis } from "./shared";

afterEach(cleanup);

/** The viewport is the box that scrolls, so it is the one carrying `data-scroll-viewport`. Identify
 *  it by that rather than by DOM position — `src/lib/scroll-area.tsx` has already changed its box
 *  count once, and three tests elsewhere broke because they walked a fixed depth. It was a class
 *  match (`overscroll-contain`) until containment became variant-gated per axis; a marker cannot
 *  evaporate under a styling change the way a utility token can. */
function viewportOf(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>("[data-scroll-viewport]");
  if (el == null) throw new Error("no viewport");
  return el;
}

const tokens = (el: Element | null): string[] => (el?.className ?? "").split(/\s+/).filter(Boolean);

/** Scrollbars render lazily against a real layout, so assert on the ORIENTATION attribute Base UI
 *  stamps rather than on visibility, which jsdom cannot report. */
const bars = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>("[data-orientation]")].map((el) => el.dataset["orientation"]);

describe("ScrollArea", () => {
  it("has no axe violations", async () => {
    const { container } = render(
      <ScrollArea className="max-h-40">
        <div className="p-4">
          <h2>Terms</h2>
          <p>A scrolling body of text.</p>
        </div>
      </ScrollArea>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations wrapping a composite widget", async () => {
    // The failure this guards is the one the lib recipe hit twice: `aria-required-children` on a
    // `role="menu"` whose rows sit inside a wrapper — first for the wrapper's role, then for its
    // tabindex. Fixing only the first looked like progress and was not.
    const { container } = render(
      <ScrollArea composite className="max-h-40">
        <div role="menu">
          <div role="menuitem">One</div>
          <div role="menuitem">Two</div>
        </div>
      </ScrollArea>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders its children inside the scrolling viewport, not the root", () => {
    const { container } = render(
      <ScrollArea>
        <p>content</p>
      </ScrollArea>
    );
    expect(viewportOf(container)).toContainElement(screen.getByText("content"));
  });

  it("puts `className` and `style` on the root — the box the bars position against", () => {
    const { container } = render(
      <ScrollArea className="max-h-40 w-64" style={{ maxHeight: "12rem" }}>
        x
      </ScrollArea>
    );
    const root = viewportOf(container).parentElement;

    // TOKEN matching, not substring: "max-h-4" is a prefix of "max-h-40".
    expect(tokens(root)).toEqual(expect.arrayContaining(["max-h-40", "w-64"]));
    expect(root).toHaveStyle({ maxHeight: "12rem" });
  });

  it("mounts no track at all while the region fits", () => {
    // Base UI's hidden state starts `{x: true, y: true}` and clears only once the viewport MEASURES
    // overflow, which jsdom never does. So this is the one axis claim jsdom can honestly hold; that
    // `axis="horizontal"` actually paints a horizontal bar is a BROWSER claim, verified on the
    // playground page in both themes — never asserted from here.
    for (const axis of ["vertical", "horizontal", "both"] as const) {
      const { container } = render(<ScrollArea axis={axis}>x</ScrollArea>);
      expect(bars(container)).toHaveLength(0);
      cleanup();
    }
  });

  it("hands back the node that actually scrolls, not the root", () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = render(
      <ScrollArea viewportRef={ref} className="max-h-40">
        x
      </ScrollArea>
    );
    // The whole point of the prop: `className` lands on a box that does NOT scroll, so a caller
    // wiring an IntersectionObserver to the wrong one would observe a never-scrolling element.
    expect(ref.current).toBe(viewportOf(container));
    expect(ref.current).not.toBe(container.firstElementChild);
  });
});

describe("maskAxis", () => {
  // Asserted on the pure function, NOT on the rendered viewport: `useScrollFade` emits a mask only
  // once the viewport measures overflow, and jsdom has no layout, so every render here reports the
  // same empty `maskImage` whatever `fade` says. A DOM assertion would pass for all four rows and
  // prove nothing.
  it("follows `axis` for a single axis", () => {
    expect(maskAxis("vertical", undefined)).toBe("vertical");
    expect(maskAxis("horizontal", undefined)).toBe("horizontal");
  });

  it("derives OFF for `both`, because two gradients would need `mask-composite: intersect`", () => {
    expect(maskAxis("both", undefined)).toBe(false);
  });

  it("lets an explicit `fade` override that, and picks the vertical axis", () => {
    expect(maskAxis("both", true)).toBe("vertical");
  });

  it("is off wherever `fade` is explicitly false", () => {
    for (const axis of ["vertical", "horizontal", "both"] as const) expect(maskAxis(axis, false)).toBe(false);
  });
});
