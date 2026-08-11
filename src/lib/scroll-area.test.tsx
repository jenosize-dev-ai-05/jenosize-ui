import { cleanup, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";

import { ScrollView } from "./scroll-area";

afterEach(cleanup);

/** Base UI marks its two boxes with `role="presentation"`; the viewport is the one that scrolls, so
 *  it is the one carrying `data-scroll-viewport`. Identify it by that, not by DOM position — and not
 *  by a class, which is what this used to do (`overscroll-contain`) until containment became
 *  variant-gated and the token stopped existing. */
function viewportOf(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>("[data-scroll-viewport]");
  if (el == null) throw new Error("no viewport");
  return el;
}

const tokens = (el: Element | null): string[] => (el?.className ?? "").split(/\s+/).filter(Boolean);

describe("ScrollView", () => {
  it("renders its children inside the viewport", () => {
    const { container } = render(
      <ScrollView>
        <p>content</p>
      </ScrollView>
    );
    expect(viewportOf(container)).toContainElement(screen.getByText("content"));
  });

  it("puts `className` on the Root and `viewportClassName` on the viewport — two boxes, two hooks", () => {
    const { container } = render(<ScrollView className="max-h-40 flex-1" viewportClassName="px-4 py-2" children="x" />);

    const viewport = viewportOf(container);
    const root = viewport.parentElement;

    // TOKEN matching: "px-4" is a substring of nothing here, but the habit is what keeps
    // `border-r` from matching `border-r-0` elsewhere.
    expect(tokens(root)).toEqual(expect.arrayContaining(["max-h-40", "flex-1"]));
    expect(tokens(viewport)).toEqual(expect.arrayContaining(["px-4", "py-2"]));
    expect(tokens(root)).not.toContain("px-4");
  });

  it("mounts no track at all while the region does not overflow", () => {
    // Base UI's hidden state starts `{x: true, y: true}` and only clears once the viewport MEASURES
    // overflow. jsdom has no layout, so this is the state every test sees — which makes it the one
    // axis claim jsdom can honestly hold: a region that fits renders no chrome. That a horizontal
    // bar appears for `axis="both"` is a browser claim, verified on the Table page, not here.
    for (const axis of ["vertical", "horizontal", "both"] as const) {
      const { container } = render(<ScrollView axis={axis} children="x" />);
      expect(container.querySelectorAll('[class*="w-1.5"], [class*="h-1.5"]')).toHaveLength(0);
      cleanup();
    }
  });

  it("forwards the scrolling element through `viewportRef` — merged, not replaced", () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = render(<ScrollView viewportRef={ref} children="x" />);
    expect(ref.current).toBe(viewportOf(container));
  });

  it("merges `viewportStyle` rather than replacing it with the fade mask", () => {
    const { container } = render(<ScrollView viewportStyle={{ maxHeight: "12rem" }} children="x" />);
    expect(viewportOf(container).style.maxHeight).toBe("12rem");
  });

  it("emits no mask when the fade is off", () => {
    const { container } = render(<ScrollView fade={false} children="x" />);
    expect(viewportOf(container).style.maskImage).toBe("");
  });
});
