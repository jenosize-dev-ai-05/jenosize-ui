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

  /* The gutter is the SLIDE's padding against a negative margin on the container — never a flex
   * `gap`. jsdom has no layout, so this locks the mechanism rather than the measurement: the pitch
   * proof (`perView` cards fill the window; a looped card lands one pitch on) is
   * `tests/visual/carousel-gestures.spec.ts`, which measures in a real browser. Both matter, because
   * a flex `gap` is invisible to Embla's `measureEndGap` — it reads the last slide's `margin-right`
   * — so the wrap was one whole gutter short and two cards butted with their corners touching. */
  it("spells the slide gutter as padding on the slide, never as a flex gap", () => {
    for (const [gap, negative, pad] of [
      ["sm", "-mx-1", "px-1"],
      ["md", "-mx-2", "px-2"],
      ["lg", "-mx-3", "px-3"],
    ] as const) {
      const { container, unmount } = render(<Carousel aria-label="Stories" items={SLIDES} slides={{ perView: 3, gap }} />);
      const track = container.querySelector<HTMLElement>('[data-carousel="container"]')!;
      expect(track).toHaveClass(negative);
      expect([...track.classList].filter((c) => c.startsWith("gap-"))).toEqual([]);
      for (const slide of container.querySelectorAll<HTMLElement>('[data-carousel="slide"]')) {
        expect(slide).toHaveClass(pad);
        /* The corner belongs to the card INSIDE the pitch box; on the pitch box it would round the
           gutter, which is why the box exists at all. */
        expect(slide.classList).not.toContain("rounded-xl");
        expect(slide.querySelector('[data-carousel="slide-box"]')).toHaveClass("rounded-xl", "overflow-hidden");
      }
      unmount();
    }
  });

  /* Vertical cannot inherit the horizontal trick: `width: auto` grows by a negative margin, `h-full`
   * does not — so the container states the sum instead. Without this the cross-axis track is one
   * gutter SHORT of a pitch per slide and the last card is clipped at every snap. */
  it("states the vertical track's own height, since h-full cannot grow by a negative margin", () => {
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} orientation="vertical" slides={{ perView: 3, gap: "md" }} />);
    const track = container.querySelector<HTMLElement>('[data-carousel="container"]')!;
    expect(track).toHaveClass("-my-2", "h-[calc(100%+1rem)]");
    expect(track.classList).not.toContain("h-full");
    for (const slide of container.querySelectorAll<HTMLElement>('[data-carousel="slide"]')) expect(slide).toHaveClass("py-2");
  });

  /* Horizontal is unmoved by the rail: the pill stays across the bottom, which is where it has
   * always sat and where nothing collides with it. The two VERTICAL halves of this contract cannot
   * be asserted here — Embla measures the container's height, which is 0 in jsdom, so a vertical
   * carousel reports ONE snap and renders no strip and no arrows at all. They are proved in a real
   * browser instead, in `tests/visual/carousel-gestures.spec.ts` § the rail. */
  it("leaves the horizontal overlay strip across the bottom", () => {
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} indicator="dot" indicatorPlacement="overlay" />);
    const rail = container.querySelector<HTMLElement>('[role="group"][aria-label="Slides"]')!.parentElement!;
    expect(rail).toHaveClass("inset-x-0", "bottom-4");
    expect(rail.classList).not.toContain("flex-col");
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

/** Every slide's published `--carousel-scale`, in DOM order. The property is written on the PITCH
 *  box and the visual box below it reads it by inheritance, so this queries the engine's own slide
 *  nodes. `effect="scale"` publishes the final number rather than a signed offset (`abs()` in a
 *  `calc()` is too new), so the assertion is the value itself — and it is a LITERAL because the ramp
 *  saturates short of a whole page, precisely so a resting slide never sits on the clamp boundary
 *  with a float's worth of noise on it. */
const scales = (container: HTMLElement): string[] =>
  [...container.querySelectorAll<HTMLElement>('[data-carousel="slide"]')].map((node) => node.style.getPropertyValue("--carousel-scale"));

/** Every slide's inline transform — what `effect="fade"`'s plugin writes, and the only place its
 *  page geometry is visible: jsdom has no layout, so the destination is read from the style it sets. */
const transforms = (container: HTMLElement): string[] =>
  [...container.querySelectorAll<HTMLElement>('[data-carousel="slide"]')].map((node) => node.style.transform);

/** Every slide's inline opacity — the fade's own state. Settles asymptotically, so read it as a band. */
const opacities = (container: HTMLElement): number[] =>
  [...container.querySelectorAll<HTMLElement>('[data-carousel="slide"]')].map((node) => Number(node.style.opacity));

/** Every indicator pip, under either label — the count IS the assertion in most of what follows. */
const pips = () => screen.getAllByRole("button", { name: /^Go to (page|slide)/ });

/* The ONE suite that measures a rail. Every test above it runs on `stubCarouselSize()` — one slide
 * wide — which is why the defect these cover survived: at `perView: 1` a page IS a slide, so the
 * component's index arithmetic was right for the only geometry the suite ever built. Four items
 * three-at-a-time is TWO pages, and the strip used to draw four dots, the last two of which no
 * `scrollTo` could reach. */
describe("Carousel — effect: scale", () => {
  it("measures a looping track the SHORT way round, so both neighbours shrink alike", async () => {
    const { container } = render(<Carousel aria-label="Stories" items={SLIDES} effect="scale" loop />);

    await waitFor(() => expect(scales(container)[0]).toBe("1"));
    const [, before, after] = scales(container);
    /* Looping, progress WRAPS, so the slide BEHIND slide 1 is one page away like the one ahead of it —
       measured as a straight subtraction it is nearly a whole track away and clamps to the floor,
       which renders a rail that is visibly lopsided about its own centre. The exact number is the
       ramp's business; that the two agree is the claim. */
    expect(before).toBe(after);
    expect(Number(before)).toBeGreaterThan(0.92);
    expect(Number(before)).toBeLessThan(1);
  });
});

/* `fade` is the one effect that cannot coexist with a rail: the plugin parks the track and cross-fades
 * the selected snap's lead slide in place. The spec has said "implies one slide per view" since the
 * component shipped and the dev warning said `slides.perView` was ignored — but nothing performed the
 * clamp, so four items at `perView: 3` rendered page 2 as ONE card in the right third of the window
 * with two thirds of bare page beside it (and an `arrows="overlay"` chip, a surface built for media,
 * stranded on that background). These run on the default one-slide stub, where the discriminator is
 * the pip count: `step: 3` unclamped groups four slides into 2 pages, `step: 1` gives 4. */
describe("Carousel — effect: fade", () => {
  const QUAD_FADE: CarouselItem<"a" | "b" | "c" | "d">[] = [
    { value: "a", content: <p>Alpha</p> },
    { value: "b", content: <p>Bravo</p> },
    { value: "c", content: <p>Charlie</p> },
    { value: "d", content: <p>Delta</p> },
  ];

  const SIX_FADE: CarouselItem[] = Array.from({ length: 6 }, (_, index) => ({ value: `s${index}`, content: <p>{`slide ${index}`}</p> }));

  it("keeps the rail — perView is NOT pinned", () => {
    const { container } = render(<Carousel aria-label="Stories" items={SIX_FADE} effect="fade" slides={{ perView: 3 }} />);

    expect(
      Number(container.querySelector<HTMLElement>('[data-carousel="container"]')!.style.getPropertyValue("--carousel-basis").replace("%", ""))
    ).toBeCloseTo(100 / 3, 5);
  });

  it("pins step to perView, because a fade needs a WHOLE page to fade", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Carousel aria-label="Stories" items={QUAD_FADE} effect="fade" slides={{ perView: 3, step: 1 }} />);

    /* `step: 1` would group four slides as `[[0],[1],[2,3,4]]` — four pages, the first holding a
       single card. Pinned to `perView`, it is two whole pages. */
    await waitFor(() => expect(pips()).toHaveLength(2));
    warn.mockRestore();
  });

  it("ignores peek, whose sliver would advertise a card that never slides in", () => {
    const { container } = render(<Carousel aria-label="Stories" items={SIX_FADE} effect="fade" slides={{ perView: 3, peek: true }} />);

    expect(
      Number(container.querySelector<HTMLElement>('[data-carousel="container"]')!.style.getPropertyValue("--carousel-basis").replace("%", ""))
    ).toBeCloseTo(100 / 3, 5);
  });

  it("warns about the pins, reading what the CALLER asked for rather than the pinned value", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Carousel aria-label="Stories" items={SIX_FADE} effect="fade" slides={{ perView: 3, step: 1 }} />);

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`effect="fade"`'));
    warn.mockRestore();
  });

  it("says nothing about a plain fading rail — that one is supported", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Carousel aria-label="Stories" items={SIX_FADE} effect="fade" slides={{ perView: 3 }} />);

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  /* The claims a CSS assertion cannot reach, because the geometry is written to the slides
   * themselves: a whole page fades as a unit, a ragged one FILLS, and a card two pages SHARE fades
   * with both of them rather than gliding between their columns. A 1800px window over 600px slides, so
   * one page of travel is exactly -1800 and one slide of it is -600. */
  describe("measured on a three-wide window", () => {
    beforeEach(() => {
      restoreSize?.();
      restoreSize = stubCarouselSize(3);
    });

    it("cross-fades a WHOLE page of three, not just the page's lead slide", async () => {
      const user = userEvent.setup();
      const { container } = render(<Carousel aria-label="Stories" items={SIX_FADE} effect="fade" slides={{ perView: 3 }} />);

      await waitFor(() => expect(opacities(container).slice(0, 3)).toEqual([1, 1, 1]));
      await user.click(screen.getByRole("button", { name: "Next slide" }));

      /* Six over three is TWO DISJOINT pages, so nothing is carried and this is the pure cross-fade
         that shipped: `[0,1,2]` out, `[3,4,5]` in, one window's travel apart. */
      /* `toBe(1)` rather than a band: the ramp is asymptotic, so REST is the snapped value and an
         approximate gate resolves mid-travel — which is what read the carried cards at -548.54px. */
      await waitFor(() => expect(opacities(container).at(-1)).toBe(1), { timeout: 3000 });
      expect(transforms(container).slice(3)).toEqual(["translateX(-1800px)", "translateX(-1800px)", "translateX(-1800px)"]);
      expect(opacities(container).slice(0, 3)).toEqual([0, 0, 0]);
    });

    it("FILLS a ragged last page — every column of it, not just the card the page owns", async () => {
      const user = userEvent.setup();
      const { container } = render(<Carousel aria-label="Stories" items={QUAD_FADE} effect="fade" slides={{ perView: 3 }} />);

      await waitFor(() => expect(pips()).toHaveLength(2));
      await user.click(screen.getByRole("button", { name: "Next slide" }));

      /* Page 2 of four-over-three shows `[1,2,3]`, so all three land one slide's travel on — the same
         window the sliding rail shows. The registry says the page OWNS only `[3]`, and painting from
         that is what left one card and two thirds of bare window. */
      await waitFor(() => expect(opacities(container)[3]).toBe(1), { timeout: 3000 });
      expect(transforms(container).slice(1)).toEqual(["translateX(-600px)", "translateX(-600px)", "translateX(-600px)"]);
      expect(opacities(container).slice(1)).toEqual([1, 1, 1]);
      expect(opacities(container)[0]).toBe(0);
    });

    it("cross-fades a ragged turn as two LAYERS — one ramp, constant ink, and a stand-in for each shared card", async () => {
      const user = userEvent.setup();
      const { container } = render(<Carousel aria-label="Stories" items={QUAD_FADE} effect="fade" slides={{ perView: 3 }} />);

      await waitFor(() => expect(pips()).toHaveLength(2));

      /* Sample every frame across the turn rather than asserting its ends: both resting states are
         correct under every shape this has had, and what was wrong was the SHAPE. Same reasoning as
         the scale ramp's arc, whose bug report was "they scale back and forth one time".

         Page 1 of four-over-three shows `[0,1,2]` and page 2 shows `[1,2,3]`, so 0 leaves, 3 arrives,
         and 1 and 2 are the two cards both pages show. */
      const ink: number[] = [];
      const spread: number[] = [];
      const shared: number[] = [];
      const columns = new Set<string>();
      const standIns: number[] = [];
      let arrived = 0;
      const sample = () => {
        const op = opacities(container);
        const ghosts = [...container.querySelectorAll<HTMLElement>('[data-carousel="slide-ghost"]')];
        const leaving = [op[0] ?? 0, op[1] ?? 0, op[2] ?? 0];
        shared.push(op[1] ?? 0, op[2] ?? 0);
        columns.add(transforms(container)[1] ?? "");
        standIns.push(ghosts.length);
        arrived = Math.max(arrived, op[3] ?? 0);
        ink.push(leaving.reduce((sum, value) => sum + value, 0) + (op[3] ?? 0) + ghosts.reduce((sum, node) => sum + Number(node.style.opacity), 0));
        /* Only while the turn RUNS: at rest afterwards these three indexes are not one page any more
           (0 is off-page at 0 while 1 and 2 are the new page at 1), so a spread of 1 there is the
           fixture ending, not a defect. */
        if ((op[0] ?? 0) > 0 && (op[0] ?? 0) < 1) spread.push(Math.max(...leaving) - Math.min(...leaving));
      };

      /* Rest BEFORE the turn is one of the three states this claims, and it has to be read before the
         press: the sampler's own first tick is already a frame into the ramp. */
      sample();
      await user.click(screen.getByRole("button", { name: "Next slide" }));
      /* Sampled to SETTLE, and the sampler runs on its OWN timer rather than inside the wait: the
         carried card changes column in the frame the turn ENDS, so a window that stops short of rest
         can never see its second column — a fixed 40 frames of 16ms did exactly that and read the
         switch as missing, and a fixed 160 read a turn that had not finished as one with a stand-in
         left behind (green alone, red under the full suite, where every `await` is longer than it
         says). A condition is the only honest end. */
      const sampler = setInterval(sample, 16);
      try {
        await waitFor(
          () => {
            expect(opacities(container)[3]).toBe(1);
            expect(container.querySelectorAll('[data-carousel="slide-ghost"]')).toHaveLength(0);
          },
          { timeout: 4000 }
        );
      } finally {
        clearInterval(sampler);
      }
      sample();

      /* It FADED: every card of the leaving page dissolves, the shared ones included, so this passes
         through zero. Held at 1 — the rule that shipped first — it reads 1. */
      expect(Math.min(...shared)).toBeLessThan(0.05);
      /* ONE ramp: the three cards of the leaving page carry the same number as each other on every
         frame of the turn. The `|1 - 2r|` shape that followed the glide fails here — the shared pair
         finished a whole out-and-in while its own page was still at 0.51. */
      expect(spread.length).toBeGreaterThan(5);
      expect(Math.max(...spread)).toBeLessThan(0.02);
      /* Three columns of cards, so three units of ink, at rest AND mid-turn: `1 - r` leaving plus `r`
         arriving is 1 per column. `|1 - 2r|` measured a third of it at the midpoint. */
      expect(Math.min(...ink)).toBeGreaterThan(2.98);
      expect(Math.max(...ink)).toBeLessThan(3.02);
      /* It did NOT glide: two resting columns, 0 and -600, and the switch happens in the frame the turn
         ends — where the stand-in it replaces is identical to it. A third transform IS the glide. */
      expect(columns).toEqual(new Set(["translateX(0px)", "translateX(-600px)"]));
      /* The stand-ins: one per shared card while the turn runs, and NONE at either rest — which is what
         keeps the resting DOM the markup that shipped before they existed. */
      expect(Math.max(...standIns)).toBe(2);
      expect(standIns[0]).toBe(0);
      expect(standIns.at(-1)).toBe(0);
      /* Proof the sampler watched a real turn rather than a still. */
      expect(arrived).toBeGreaterThan(0.9);
    });
  });
});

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

  it('scales by PAGE under effect="scale" — the whole page is full size, only off-page shrinks', async () => {
    const { container } = render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} effect="scale" />);

    await waitFor(() => expect(pips()).toHaveLength(2));
    /* Page 1 shows a, b, c; only d is off-page. This read `scrollSnapList()[slideIndex]` — a SNAP
       table indexed by a SLIDE index — and published 1 · 0.92 · 1 · 1: it shrank the second card,
       which is ON SCREEN beside the first, and left the off-screen fourth at full size, because
       `snaps[2]` and `snaps[3]` are `undefined` over two pages and fell back to page 1's own 0. */
    await waitFor(() => expect(scales(container)).toEqual(["1", "1", "1", "0.92"]));
  });

  it("moves the full-size page when the page does", async () => {
    const user = userEvent.setup();
    /* Reduced motion, so the engine's `duration` is 0 and the page turn is a jump cut. Not a
       preference here but the only way to assert a RESTING value: jsdom drives no animation loop, so
       at the house duration the scroll is still in its first frames when the assertion runs and the
       published scale reads 0.9999… — settled-looking, and never actually settling. */
    setMotion(true);
    const { container } = render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} effect="scale" />);

    await waitFor(() => expect(pips()).toHaveLength(2));
    await user.click(pips().at(-1)!);

    /* Page 2 is the LAST page, which `trimSnaps` clamps to the final three items — so b, c, d are on
       screen and only a is behind. The page map says so; slide-index arithmetic could not. */
    await waitFor(() => expect(scales(container)).toEqual(["0.92", "1", "1", "1"]));
    setMotion(false);
  });

  it("scales the WRAPPED page while looping — the window runs off the end, it does not clamp", async () => {
    const user = userEvent.setup();
    setMotion(true);
    const { container } = render(<Carousel aria-label="Stories" items={QUAD} slides={{ perView: 3 }} effect="scale" loop />);

    await waitFor(() => expect(pips()).toHaveLength(2));
    await user.click(pips().at(-1)!);

    /* The same four items and the same two pages as the test above, and a DIFFERENT answer, because a
       looping rail never trims: page 2 leads with d and runs off the end into a and b, so the window is
       `[d, a, b]` and the only card behind is c. Clamped — the `trimSnaps` rule, which is what
       `visibleIndexes` applied to every rail — it claimed `[b, c, d]`, so a's arc was built from page 1
       alone and the MIDDLE card of the window published 0.92 while its two neighbours stayed at 1.
       That is the reported "why is the middle one smaller", and nothing else could see it: the in-view
       window reads the same helper but only as a one-frame fallback, overridden by the engine's own
       `slidesInView()`.

       c does not reach the 0.92 FLOOR the un-looped page above puts a behind it, and that is the ramp
       measuring honestly rather than a second bug: the ramp is `RAMP` of one PAGE, and a looping
       track's page is the whole four-slide travel where the trimmed one's is a single slide. c sits
       ONE slide past the right edge — a quarter of the loop, and nearer the front than the back — so
       it is a quarter of the way down the ramp. The floor is only for a card a page away. */
    await waitFor(() => expect(scales(container)).toEqual(["1", "1", "0.975", "1"]));
    setMotion(false);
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
