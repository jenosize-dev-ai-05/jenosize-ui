import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { stubCarouselSize } from "../../test/carousel-size";

import { Carousel } from "./Carousel";

import type { CarouselItem } from "./types";

/* The engine attaches listeners to the window and to its own nodes, and `aspect: "auto"` holds a
 * ResizeObserver. `teardown:check`'s doctrine applies: an inline cleanup is skipped when an
 * assertion throws, and a leaked instance's error gets blamed on the NEXT file — so both the unmount
 * and the size stub are undone in an `afterEach` hook. */
let restoreSize: (() => void) | null = null;

beforeEach(() => {
  restoreSize = stubCarouselSize();
});

afterEach(() => {
  cleanup();
  restoreSize?.();
  restoreSize = null;
});

const SLIDES: CarouselItem<"a" | "b" | "c">[] = [
  { value: "a", content: <p>Alpha</p> },
  { value: "b", content: <p>Bravo</p> },
  { value: "c", content: <p>Charlie</p> },
];

const setMotion = (reduced: boolean) => {
  Object.defineProperty(globalThis, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: reduced && query.includes("reduce"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

describe("Carousel — a11y", () => {
  it("has no axe violations in its default shape", async () => {
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with overlaid arrows, an overlaid indicator and autoplay", async () => {
    const { container } = render(
      <Carousel aria-label="Stories" items={SLIDES} arrows="overlay" indicator="dot" indicatorPlacement="overlay" autoplay={{ delay: 60_000 }} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("is a region with a carousel role description, not a tablist", () => {
    render(<Carousel aria-label="Stories" items={SLIDES} />);
    const region = screen.getByRole("region", { name: "Stories" });
    expect(region).toHaveAttribute("aria-roledescription", "carousel");
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
  });

  it("names every slide and marks the current indicator with aria-current", () => {
    render(<Carousel aria-label="Stories" items={SLIDES} />);
    expect(screen.getByRole("group", { name: "1 of 3" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go to slide 1 of 3" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Go to slide 2 of 3" })).not.toHaveAttribute("aria-current");
  });

  it("lets an item override its own accessible name", () => {
    render(<Carousel aria-label="Stories" items={[{ value: "a", content: <p>Alpha</p>, ariaLabel: "The launch story" }, SLIDES[1]!]} />);
    expect(screen.getByRole("group", { name: "The launch story" })).toBeInTheDocument();
  });

  it("marks out-of-view slides inert, and never aria-hidden", async () => {
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} />);
    await waitFor(() => {
      const slides = [...container.querySelectorAll('[data-carousel="slide"]')];
      expect(slides).toHaveLength(3);
      expect(slides[0]).not.toHaveAttribute("inert");
      expect(slides[2]).toHaveAttribute("inert");
    });
    for (const slide of container.querySelectorAll('[data-carousel="slide"]')) {
      expect(slide).not.toHaveAttribute("aria-hidden");
    }
  });

  it("warns when it has no accessible name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Carousel items={SLIDES} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Carousel"));
    warn.mockRestore();
  });
});

describe("Carousel — controls", () => {
  it("moves and reports the reason for an arrow press", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Carousel aria-label="Stories" items={SLIDES} onValueChange={onValueChange} />);

    await user.click(screen.getByRole("button", { name: "Next slide" }));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("b", "arrow"));
  });

  it("reports `indicator` when a dot is pressed", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Carousel aria-label="Stories" items={SLIDES} onValueChange={onValueChange} />);

    await user.click(screen.getByRole("button", { name: "Go to slide 3 of 3" }));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("c", "indicator"));
  });

  it("disables the arrows at each bounded end, and hides neither", async () => {
    render(<Carousel aria-label="Stories" items={SLIDES} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Previous slide" })).toBeDisabled());
    expect(screen.getByRole("button", { name: "Next slide" })).toBeEnabled();
  });

  it("never disables an arrow when looping", async () => {
    render(<Carousel aria-label="Stories" items={SLIDES} loop />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Previous slide" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "Next slide" })).toBeEnabled();
  });

  it("suppresses arrows and the indicator for a single slide, and renders nothing for none", () => {
    const { rerender, container } = render(<Carousel aria-label="Stories" items={[SLIDES[0]!]} />);
    expect(screen.queryByRole("button", { name: "Next slide" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Slides" })).toBeNull();

    rerender(<Carousel aria-label="Stories" items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("takes the caller's copy over the defaults", () => {
    render(<Carousel aria-label="Stories" items={SLIDES} labels={{ next: "Nächste Folie" }} />);
    expect(screen.getByRole("button", { name: "Nächste Folie" })).toBeInTheDocument();
  });
});

describe("Carousel — keyboard", () => {
  it("moves on the arrow keys when the viewport has focus", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} onValueChange={onValueChange} />);

    const viewport = container.querySelector<HTMLElement>('[data-carousel="viewport"]')!;
    viewport.focus();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("b", "keyboard"));
  });

  it("does NOT steal the arrow keys from a field inside a slide", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Carousel
        aria-label="Stories"
        items={[{ value: "a", content: <input aria-label="Note" defaultValue="hello" /> }, SLIDES[1]!]}
        onValueChange={onValueChange}
      />
    );

    const field = screen.getByLabelText("Note");
    field.focus();
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("jumps to the last slide on End", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} onValueChange={onValueChange} />);

    container.querySelector<HTMLElement>('[data-carousel="viewport"]')!.focus();
    await user.keyboard("{End}");
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("c", "keyboard"));
  });
});

describe("Carousel — autoplay and 2.2.2", () => {
  it("renders a visible pause control whose LABEL is the state, with no aria-pressed", async () => {
    setMotion(false);
    const user = userEvent.setup();
    render(<Carousel aria-label="Stories" items={SLIDES} autoplay={{ delay: 60_000 }} />);

    const pause = await screen.findByRole("button", { name: "Pause" });
    expect(pause).not.toHaveAttribute("aria-pressed");
    expect(pause).not.toHaveClass("sr-only");

    await user.click(pause);
    expect(await screen.findByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("does not start under prefers-reduced-motion", async () => {
    setMotion(true);
    render(<Carousel aria-label="Stories" items={SLIDES} autoplay={{ delay: 60_000 }} />);
    expect(await screen.findByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("silences the live region while playing and restores it when paused", async () => {
    setMotion(false);
    const user = userEvent.setup();
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} autoplay={{ delay: 60_000 }} />);

    const live = container.querySelector("[aria-live]")!;
    await waitFor(() => expect(live).toHaveAttribute("aria-live", "off"));

    await user.click(await screen.findByRole("button", { name: "Pause" }));
    await waitFor(() => expect(live).toHaveAttribute("aria-live", "polite"));
  });

  it("suspends while the pointer is over it, and resumes when it leaves", async () => {
    setMotion(false);
    const user = userEvent.setup();
    render(<Carousel aria-label="Stories" items={SLIDES} autoplay={{ delay: 60_000 }} />);

    const region = screen.getByRole("region", { name: "Stories" });
    await user.hover(region);
    expect(await screen.findByRole("button", { name: "Play" })).toBeInTheDocument();

    await user.unhover(region);
    expect(await screen.findByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("warns when the pause control is switched off", () => {
    setMotion(false);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Carousel aria-label="Stories" items={SLIDES} autoplay={{ control: "none" }} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("2.2.2"));
    warn.mockRestore();
  });
});

describe("Carousel — content", () => {
  it("evaluates a lazy content thunk once, and only for a slide that has been near the viewport", async () => {
    const near = vi.fn(() => <p>Near</p>);
    const far = vi.fn(() => <p>Far</p>);
    render(
      <Carousel
        aria-label="Stories"
        items={[
          { value: "a", content: <p>Alpha</p> },
          { value: "b", content: near },
          { value: "c", content: <p>Charlie</p> },
          { value: "d", content: <p>Delta</p> },
          { value: "e", content: far },
        ]}
      />
    );

    await waitFor(() => expect(near).toHaveBeenCalled());
    expect(far).not.toHaveBeenCalled();
  });

  it("mounts every slide under keepMounted", async () => {
    const far = vi.fn(() => <p>Far</p>);
    render(
      <Carousel
        aria-label="Stories"
        keepMounted
        items={[
          { value: "a", content: <p>Alpha</p> },
          { value: "b", content: <p>Bravo</p> },
          { value: "c", content: <p>Charlie</p> },
          { value: "d", content: <p>Delta</p> },
          { value: "e", content: far },
        ]}
      />
    );
    await waitFor(() => expect(far).toHaveBeenCalled());
  });

  it("fires onReachEnd once the last slide comes into view, and not again for the same list", async () => {
    const onReachEnd = vi.fn();
    const user = userEvent.setup();
    render(<Carousel aria-label="Stories" items={SLIDES} onReachEnd={onReachEnd} />);

    expect(onReachEnd).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Go to slide 3 of 3" }));
    await waitFor(() => expect(onReachEnd).toHaveBeenCalledTimes(1));

    await user.click(screen.getByRole("button", { name: "Go to slide 1 of 3" }));
    await user.click(screen.getByRole("button", { name: "Go to slide 3 of 3" }));
    await waitFor(() => expect(onReachEnd).toHaveBeenCalledTimes(1));
  });
});

describe("Carousel — geometry", () => {
  it("sets touch-action per axis, so the page still scrolls the other way", () => {
    const { container, rerender } = render(<Carousel aria-label="Stories" items={SLIDES} />);
    expect(container.querySelector('[data-carousel="viewport"]')).toHaveClass("touch-pan-y");

    rerender(<Carousel aria-label="Stories" items={SLIDES} orientation="vertical" />);
    expect(container.querySelector('[data-carousel="viewport"]')).toHaveClass("touch-pan-x");
  });

  it("derives the slide basis from perView and narrows it when peeking", () => {
    const { container, rerender } = render(<Carousel aria-label="Stories" items={SLIDES} slides={{ perView: 3 }} />);
    const read = () => container.querySelector<HTMLElement>('[data-carousel="container"]')!.style.getPropertyValue("--carousel-basis");
    expect(Number(read().replace("%", ""))).toBeCloseTo(100 / 3, 5);

    rerender(<Carousel aria-label="Stories" items={SLIDES} slides={{ perView: 3, peek: true }} />);
    expect(Number(read().replace("%", ""))).toBeLessThan(33.34);
  });

  it("paints every colour from a semantic role, never a raw ramp stop", () => {
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} indicatorPlacement="overlay" />);
    const classes = [...container.querySelectorAll("*")].flatMap((el) => [...el.classList]);
    expect(classes.filter((c) => /^(bg|text|border|ring)-(gray|neutral|brand|success|warning|error)-\d/.test(c))).toEqual([]);
    expect(classes).toContain("bg-quaternary");
    expect(classes).toContain("bg-fg-brand-primary_alt");
    expect(classes).toContain("bg-on-color");
    /* The overlay arrow and the overlay pill draw the SAME surface role. This is the assertion the
       first pass did not have, and its absence is why a near-black arrow shipped beside a white
       pill on one photograph: `bg-primary` is a page role and painted over media it simply looked
       like whatever the page was. */
    expect(classes).not.toContain("bg-primary");
    expect(classes).toContain("text-fg-secondary");
  });
});

describe("Carousel — thumbnails", () => {
  it("renders a strip from each item's thumb and syncs the current one", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Carousel
        aria-label="Photos"
        thumbnails={{ perView: 3 }}
        onValueChange={onValueChange}
        items={SLIDES.map((s, i) => ({ ...s, thumb: <span>Thumb {i + 1}</span> }))}
      />
    );

    const strip = screen.getByRole("group", { name: "Slide thumbnails" });
    expect(strip).toBeInTheDocument();

    const thumbs = screen.getAllByRole("button", { name: /^Go to slide/ });
    await user.click(thumbs.at(-1)!);
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("c", "indicator"));
  });

  it("warns when thumbnails are on but no item carries one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Carousel aria-label="Photos" items={SLIDES} thumbnails={{ perView: 3 }} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("thumb"));
    warn.mockRestore();
  });
});

/* ── pages ────────────────────────────────────────────────────────────────────────────────────── */

/** Every indicator pip, under either label — the count IS the assertion in most of what follows. */
const pips = () => screen.getAllByRole("button", { name: /^Go to (page|slide)/ });

/* The ONE suite that measures a rail. Every test above it runs on `stubCarouselSize()` — one slide
 * wide — which is why the defect these cover survived: at `perView: 1` a page IS a slide, so the
 * component's index arithmetic was right for the only geometry the suite ever built. Four items
 * three-at-a-time is TWO pages, and the strip used to draw four dots, the last two of which no
 * `scrollTo` could reach. */
describe("Carousel — pages at slides.perView > 1", () => {
  beforeEach(() => {
    /* Undo the perView-1 stub the outer hook installed, so there is only ever one level of it and the
     * outer `afterEach` still restores the real descriptors. */
    restoreSize?.();
    restoreSize = stubCarouselSize(3);
  });

  const QUAD: CarouselItem<"a" | "b" | "c" | "d">[] = [
    { value: "a", content: <p>Alpha</p> },
    { value: "b", content: <p>Bravo</p> },
    { value: "c", content: <p>Charlie</p> },
    { value: "d", content: <p>Delta</p> },
  ];

  it("draws one pip per PAGE, not one per item", async () => {
    render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} />);

    await waitFor(() => expect(pips()).toHaveLength(2));
    expect(pips().map((p) => p.getAttribute("aria-label"))).toEqual(["Go to page 1 of 2", "Go to page 2 of 2"]);
  });

  it("reaches the last page from the last pip — the dot that used to be dead", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} onValueChange={onValueChange} />);

    await waitFor(() => expect(pips()).toHaveLength(2));
    await user.click(pips().at(-1)!);

    /* "d", not "b": the page is the engine's, and the engine says page 2 owns the fourth item. */
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("d", "indicator"));
    await waitFor(() => expect(pips().at(-1)).toHaveAttribute("aria-current", "true"));
  });

  it("opens on the page that owns a controlled value", async () => {
    const onValueChange = vi.fn();
    render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} value="d" onValueChange={onValueChange} />);

    await waitFor(() => expect(pips()).toHaveLength(2));
    expect(pips().at(-1)).toHaveAttribute("aria-current", "true");
    expect(pips().at(0)).not.toHaveAttribute("aria-current");
    /* Nothing was asked for, so nothing is reported: a controlled carousel that has to correct its own
       `value` on mount is the bug `estimateSnapForIndex` exists to stop. */
    expect(onValueChange).not.toHaveBeenCalledWith("a", expect.anything());
  });

  it("keeps a controlled value that already names a slide on the page it moves to", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} value="d" onValueChange={onValueChange} />);
    await waitFor(() => expect(pips()).toHaveLength(2));

    rerender(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} value="b" onValueChange={onValueChange} />);
    await waitFor(() => expect(pips()[0]).toHaveAttribute("aria-current", "true"));

    /* The track moved a page, so the engine's `select` fired — but the caller already named a slide on
       the page it landed on, so there is nothing to report. Without the guard the same request settled
       two ways: from page 2 it overwrote "b" with "a", and from page 1 it left "b" alone. */
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("reports the page's leading slide when a GESTURE moves to another page", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} defaultValue="d" onValueChange={onValueChange} />);

    await waitFor(() => expect(pips()).toHaveLength(2));
    await user.click(pips()[0]!);

    /* The other half of the same rule: nobody named a slide on page 1, so the page names one. */
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("a", "indicator"));
  });

  it("opens on a MIDDLE page, where clamping used to hide the mistake", async () => {
    const seven: CarouselItem[] = Array.from({ length: 7 }, (_, i) => ({ value: `s${i}`, content: <p>Slide {i}</p> }));
    render(<Carousel aria-label="Stories" items={seven} slides={{ perView: 3, step: 3 }} value="s3" />);

    await waitFor(() => expect(pips()).toHaveLength(3));
    /* Page 2 of 3. Handing the item index (3) straight to `startIndex` asked for page 4, Embla clamped
       it to the last page, and the carousel then rewrote the caller's `value` to "s6". */
    expect(pips()[1]).toHaveAttribute("aria-current", "true");
  });

  it("suppresses the strip and the arrows when everything fits on one page", () => {
    render(<Carousel aria-label="Stories" items={SLIDES} slides={{ perView: 3 }} />);

    expect(screen.queryAllByRole("button", { name: /^Go to (page|slide)/ })).toEqual([]);
    expect(screen.queryByRole("button", { name: "Next slide" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Previous slide" })).not.toBeInTheDocument();
  });

  it("sends End to the last PAGE rather than the last item", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} onValueChange={onValueChange} />);

    container.querySelector<HTMLElement>('[data-carousel="viewport"]')!.focus();
    await user.keyboard("{End}");
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("d", "keyboard"));
  });

  it("keeps the thumbnail strip per SLIDE, and scrolls to the page that owns the thumb", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Carousel
        aria-label="Photos"
        items={QUAD.map((s, i) => ({ ...s, thumb: <span>Thumb {i + 1}</span> }))}
        slides={{ perView: 3 }}
        thumbnails={{ perView: 4 }}
        onValueChange={onValueChange}
      />
    );

    /* Four thumbs against two pips: the two strips count different things, which is the whole reason
       `goToPage` is a second label key rather than a renumbered `goToSlide`. */
    const thumbs = screen.getAllByRole("button", { name: /^Go to slide/ });
    expect(thumbs.map((t) => t.getAttribute("aria-label"))).toEqual(["Go to slide 1 of 4", "Go to slide 2 of 4", "Go to slide 3 of 4", "Go to slide 4 of 4"]);

    await user.click(thumbs.at(-1)!);
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith("d", "indicator"));
  });

  it("keeps the slide window on what is SHOWN, so the wrong slides are never inert", async () => {
    const seven: CarouselItem[] = Array.from({ length: 7 }, (_, i) => ({ value: `s${i}`, content: <p>Slide {i}</p> }));
    const { container } = render(<Carousel aria-label="Stories" items={seven} slides={{ perView: 3, step: 3 }} value="s6" />);

    const live = () =>
      [...container.querySelectorAll<HTMLElement>('[data-carousel="slide"]')].flatMap((node, index) => (node.hasAttribute("inert") ? [] : [index]));
    /* The last page shows 4, 5 and 6. The old derivation added `perView` to the PAGE index and made
       that [2, 3, 4] — three slides that are off screen, interactive, while the visible ones were not. */
    await waitFor(() => expect(live()).toEqual([4, 5, 6]));
  });
});
