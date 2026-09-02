import { test, expect, type Page } from "@playwright/test";

/**
 * Tier 3 — the Carousel behaviours that need a **real browser**, driven by real input.
 *
 * These are the two claims `src/components/carousel/Carousel.test.tsx` cannot make, because jsdom has
 * no layout, no compositor and no touch-action:
 *
 *   1. **A horizontal drag advances a slide, and the PAGE still scrolls vertically while it does.**
 *      That is the `touch-action: pan-y` contract, and `src/lib/drag.ts`'s header is the record of why
 *      it matters: a carousel whose surface swallows vertical panning is invisible on a desktop mouse
 *      and fatal on a phone. A jsdom assertion can only read the class back; this presses.
 *   2. **Tab never lands inside an out-of-view slide.** Off-screen slides carry the native `inert`
 *      attribute rather than `aria-hidden`, and `inert` is enforced by the platform — jsdom
 *      implements the attribute as a string and nothing else, so a unit test proves the markup and
 *      this proves the behaviour.
 *
 * It lives in `tests/visual/` because that is where the Playwright project is rooted, but it takes no
 * screenshots — so it is immune to baseline churn.
 */

const URL = "/components/carousel?theme=light&changed=off";

/** The keyboard story's carousel — the one whose slides deliberately contain a focusable control. */
async function keyboardDemo(page: Page) {
  const region = page.getByRole("region", { name: "Keyboard demo" });
  await region.scrollIntoViewIfNeeded();
  await expect(region).toBeVisible();
  return region;
}

test.describe("Carousel — real gestures", () => {
  test("a horizontal drag advances a slide", async ({ page }) => {
    await page.goto(URL);

    const region = page.getByRole("region", { name: "Featured stories" }).first();
    await region.scrollIntoViewIfNeeded();
    const viewport = region.locator('[data-carousel="viewport"]');
    const box = await viewport.boundingBox();
    expect(box).not.toBeNull();

    /* `[data-carousel-live='slide']`, not `[aria-live]`. The carousel has TWO live regions — slide
     * position, and autoplay state — because the slide one is `aria-live="off"` while playing (APG's
     * rule against announcing every auto-rotation) and that is exactly wrong for the event saying
     * autoplay has resumed. A bare `[aria-live]` matched both and every assertion here failed on
     * strict mode, which is the locator being under-specified rather than the component being wrong. */
    const live = region.locator("[data-carousel-live='slide']");
    await expect(live).toHaveText("1 of 7");

    const y = box!.y + box!.height / 2;
    await page.mouse.move(box!.x + box!.width * 0.8, y);
    await page.mouse.down();
    /* Several small steps rather than one jump: the engine arbitrates a drag against a threshold and
     * integrates velocity, so a single teleport reads as a click and settles back. */
    for (const fraction of [0.7, 0.6, 0.45, 0.3, 0.2]) {
      await page.mouse.move(box!.x + box!.width * fraction, y, { steps: 4 });
    }
    await page.mouse.up();

    await expect(live).toHaveText("2 of 7");
  });

  test("the PAGE still scrolls vertically over a horizontal carousel", async ({ page }) => {
    await page.goto(URL);

    const region = page.getByRole("region", { name: "Featured stories" }).first();
    await region.scrollIntoViewIfNeeded();
    const viewport = region.locator('[data-carousel="viewport"]');

    /* The declared contract, read back first — if this is wrong the wheel result below is
     * coincidence rather than proof. */
    await expect(viewport).toHaveCSS("touch-action", "pan-y");

    const box = await viewport.boundingBox();
    const before = await page.evaluate(() => window.scrollY);
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.wheel(0, 400);
    await page.waitForFunction((y) => window.scrollY > y, before);

    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
  });

  test("Tab never lands on a control inside an out-of-view slide", async ({ page }) => {
    await page.goto(URL);
    const region = await keyboardDemo(page);

    /* Every slide in this story carries a button. Not all four are in the DOM: content mounts on
     * approach, so the count here is the visible slide plus its buffer — which is itself the proof
     * that the lazy path is live. What must hold regardless is that exactly ONE of whatever is
     * mounted can be reached. */
    const buttons = region.getByRole("button", { name: "A focusable control inside the slide" });
    expect(await buttons.count()).toBeGreaterThan(1);

    const reachable = await region.evaluate((root) => {
      const inSlides = [...root.querySelectorAll<HTMLElement>('[data-carousel="slide"] button')];
      /* `inert` is inherited by the whole subtree, so asking the platform — rather than reading the
       * attribute — is the point of running this in a browser at all. */
      return inSlides.filter((el) => !el.closest("[inert]")).length;
    });

    expect(reachable).toBe(1);
  });

  test("the arrow keys reach the carousel but not a field inside a slide", async ({ page }) => {
    await page.goto(URL);
    const region = await keyboardDemo(page);
    const live = region.locator("[data-carousel-live='slide']");
    await expect(live).toHaveText("1 of 4");

    await region.locator('[data-carousel="viewport"]').focus();
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("2 of 4");

    await page.keyboard.press("End");
    await expect(live).toHaveText("4 of 4");

    await page.keyboard.press("Home");
    await expect(live).toHaveText("1 of 4");

    /* The visible slide's own button: an ArrowRight from there must NOT move the carousel, because
     * the key did not originate on the viewport or on one of the carousel's controls.
     *
     * The claim is "unchanged", read from the live region AFTER focus has settled — not "still 1 of
     * 4". Focusing a control inside a slide may legitimately move the carousel on its own: the engine
     * watches focus and scrolls a focused slide into view, which is correct (a focus ring the reader
     * cannot see is worse than a scroll they did not ask for). Asserting a fixed value here conflated
     * the two and failed only under parallel workers, where the previous `Home` was still animating
     * when focus landed. */
    const inner = region.getByRole("button", { name: "A focusable control inside the slide" }).first();
    /* The focus CALL is what has to be retried, not the read of it. `focus()` on an element inside an
     * `inert` slide is silently refused — no error, no throw, no focus — and the `Home` above can still
     * be animating here, which is exactly the window in which slide 0 is inert. A bare
     * `await inner.focus(); await expect(inner).toBeFocused();` therefore spends its whole timeout
     * polling for a state the one refused call was never going to produce: green when this spec runs
     * alone, red 3 times in 6 when it shares its workers with the two fullPage carousel screenshots
     * (17,000px each). Retrying the call is what fixes it — 4 consecutive green runs under the same
     * load that produced those three failures. */
    await expect(async () => {
      await inner.focus();
      /* A SHORT inner timeout is the whole point: `toBeFocused()` at its default 5s would spend the
       * outer budget polling one refused call, which is the same failure worn as a retry. */
      await expect(inner).toBeFocused({ timeout: 250 });
    }).toPass({ timeout: 10_000 });
    const settled = await live.textContent();

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    await expect(live).toHaveText(settled!);
    await expect(inner).toBeFocused();
  });

  test("autoplay pauses on hover and its label follows the true state", async ({ page }) => {
    await page.goto(URL);

    const region = page.getByRole("region", { name: "Autoplay demo" });
    await region.scrollIntoViewIfNeeded();
    /* The story ships PAUSED — that is what keeps the page's pixel baseline still — so the demo's own
     * switch is what starts it. */
    await page.getByRole("button", { name: "Turn autoplay on" }).click();

    await expect(region.getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(region.locator("[data-carousel-live='slide']")).toHaveAttribute("aria-live", "off");

    await region.hover();
    await expect(region.getByRole("button", { name: "Play" })).toBeVisible();
    await expect(region.locator("[data-carousel-live='slide']")).toHaveAttribute("aria-live", "polite");

    /* Away from the carousel entirely, so `pointerleave` fires. */
    await page.mouse.move(0, 0);
    await expect(region.getByRole("button", { name: "Pause" })).toBeVisible();
  });
});

/**
 * Tier 3 — the GEOMETRY claim, and the reason it cannot live in jsdom: it is arithmetic over
 * `getBoundingClientRect()`, and jsdom returns zeros.
 *
 * The defect it guards shipped for exactly as long as the gutter was a flex `gap` on the track. Two
 * consequences, both one gap wide:
 *
 *   1. `--carousel-basis` is `100% / perView`, so `perView` slides plus their gaps overflowed the
 *      window by `(perView - 1) × gap` — a 672px viewport holding a 688px track, the third card
 *      clipped 16px at every snap.
 *   2. Embla shifts a looped slide by `contentSize`, whose last term reads the trailing gap from the
 *      last slide's `margin-right` (`SlideSizes.measureEndGap`). A container `gap` sets no margin, so
 *      the wrap came up 8px short and the wrapped card butted flush against its neighbour with the
 *      two rounded corners touching.
 *
 * Both are invisible to every other gate: the pixel baselines were TAKEN with the bug, so they
 * enshrined it, and no class assertion can see a sum.
 */
test.describe("Carousel — the slide pitch", () => {
  /** Every card box in the track, left to right, in viewport-relative pixels. */
  async function boxes(page: Page) {
    return page.evaluate(() => {
      const root = document.querySelector('section[aria-label="Featured stories"]')!;
      const view = root.querySelector('[data-carousel="viewport"]')!.getBoundingClientRect();
      return {
        view: view.width,
        boxes: [...root.querySelectorAll('[data-carousel="slide-box"]')]
          .map((node) => {
            const rect = node.getBoundingClientRect();
            return { x: rect.x - view.x, right: rect.right - view.x };
          })
          .sort((a, b) => a.x - b.x),
      };
    });
  }

  test("a card on screen for the whole page turn never scales at all", async ({ page }) => {
    await page.goto(URL);
    const region = page.getByRole("region", { name: "Featured stories" }).first();
    await region.scrollIntoViewIfNeeded();

    /* `perView` and `step` are addressed by the group's accessible NAME. They used to be reached
     * through "the one button text only it has", which stopped being true the moment `step` shipped:
     * both groups offer a button reading "3", and `.first()` silently depended on DOM order. */
    await page.getByRole("group", { name: "slides.perView" }).getByRole("button", { name: "3", exact: true }).click();
    await page.getByRole("group", { name: "slides.step" }).getByRole("button", { name: "1", exact: true }).click();
    /* `effect` still goes by button text — "scale" is unique across the panel. */
    await page
      .locator('[role="group"]')
      .filter({ has: page.getByRole("button", { name: "scale", exact: true }) })
      .first()
      .getByRole("button", { name: "scale", exact: true })
      .click();

    /* `step: 1` is what puts two cards on screen for the WHOLE turn, and it is now stated rather than
     * inherited. This test used to get that overlap for free: the sink held four slides, so three
     * per view was two pages and `trimSnaps` made the second overlap the first. At seven slides a
     * page-at-a-time turn moves from cards 1-2-3 to 4-5-6 and NOTHING is on screen for both, so the
     * assertion below would have been measuring an empty intersection. One card at a time restores
     * the real subject: 1-2-3 becomes 2-3-4, so cards 2 and 3 never leave.
     *
     * A per-frame sample is the only way to see what a resting assertion cannot: the scale is a
     * `scroll`-driven custom property, so the whole defect lives BETWEEN the two rest positions. */
    await region.evaluate((root) => {
      const nodes = [...root.querySelectorAll<HTMLElement>('[data-carousel="slide"]')];
      const state = { floor: Array.from({ length: nodes.length }, () => 1), frames: 0 };
      Object.assign(globalThis, { __scale: state });
      const tick = () => {
        for (const [index, node] of nodes.entries()) {
          const value = Number(node.style.getPropertyValue("--carousel-scale") || 1);
          state.floor[index] = Math.min(state.floor[index] ?? 1, value);
        }
        if (++state.frames < 240) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    await region.getByRole("button", { name: "Next slide" }).click();
    /* The live region is NOT the finish line: it is written from `select`, which the engine fires when
     * the scroll STARTS. Waiting on it read two frames of samples and the whole turn went unmeasured —
     * a green that proved nothing. The frame counter is what says the window has actually elapsed. */
    await page.waitForFunction(() => ((globalThis as { __scale?: { frames: number } }).__scale?.frames ?? 0) >= 60);
    await expect(region.locator("[data-carousel-live='slide']")).toHaveText("2 of 7");

    const floor = await page.evaluate(() => (globalThis as { __scale?: { floor: number[] } }).__scale?.floor ?? []);

    /* The two that never leave the window hold 1 for every frame of the turn — cards 2 and 3, i.e.
     * indices 1 and 2, the same slice as before because `step: 1` reproduces the same overlap. Measuring each slide
     * against the NEAREST page that shows it instead of against the whole arc between them made both
     * dip to 0.95 at the midpoint and recover — "blue and green scale back and forth one time", on
     * cards that visibly never moved off screen. */
    expect(floor.slice(1, 3)).toEqual([1, 1]);
    /* The control: the card that DOES leave still travels the full ramp, so a pass cannot mean the
     * effect simply stopped running. */
    expect(floor[0]).toBeCloseTo(0.92, 5);
  });

  /**
   * Fade's ONLY browser proof, and the reason it exists is that every defect it guards was invisible to
   * every jsdom assertion in `Carousel.test.tsx`: those read the styles a turn WRITES, and what was
   * wrong was the turn's SHAPE. Two shapes failed here, both on the sink's ragged page. The first slid
   * the shared cards while the others faded — "2 move and only 1 fade". The second gave them both halves
   * of the turn (`|1 - 2r|`), which reads as a blink: at frame 12 the leaving card sat at 0.51 and the
   * arriving one at 0.49 while the two carried cards had already finished at 0.01, so the window's INK
   * fell from 3.00 to 1.02 and refilled. Both resting states were correct either way, which is why only
   * a per-frame sample can see it — and why the claim this test makes is now about every frame BETWEEN
   * the two rests: one ramp, and constant ink.
   */
  test("a fade turn is two layers on one ramp — the window's ink never changes", async ({ page }) => {
    await page.goto(URL);
    const region = page.getByRole("region", { name: "Featured stories" }).first();
    await region.scrollIntoViewIfNeeded();

    /* By the group's accessible name — see the note in the scale test above. */
    await page.getByRole("group", { name: "slides.perView" }).getByRole("button", { name: "3", exact: true }).click();
    /* `effect` goes by button text; "fade" is unique across the panel. `slides.step` is deliberately
     * left alone: fade PINS it to `perView`, and asking for anything else fires a dev warning. */
    await page
      .locator('[role="group"]')
      .filter({ has: page.getByRole("button", { name: "fade", exact: true }) })
      .first()
      .getByRole("button", { name: "fade", exact: true })
      .click();

    /* Page 2 first, because page 1 → 2 is the turn that was always right. Seven cards three-at-a-time
     * is where `trimSnaps` makes the pages OVERLAP — 1-2-3, then 4-5-6, then 5-6-7 — so it is the
     * 2 → 3 turn that has cards on both sides of it, and cards 5 and 6 are those cards. */
    await region.getByRole("button", { name: "Next slide" }).click();
    await expect(region.locator("[data-carousel-live='slide']")).toHaveText("4 of 7");
    /* The announcement is NOT the finish line — it is written from `select`, which the engine fires when
     * the scroll STARTS. Sampling from there measures the tail of the turn BEFORE the one under test:
     * the window is `[3,4,5]` arriving at `r`, so the first frames read 0.2 of ink and the constant-ink
     * assertion fails on a turn that is fine. Rest is the three cards of page 2 at 1 and no stand-in. */
    await page.waitForFunction(() => {
      const slides = [...document.querySelectorAll<HTMLElement>('[data-carousel="slide"]')];
      return [3, 4, 5].every((index) => slides[index]?.style.opacity === "1") && document.querySelectorAll('[data-carousel="slide-ghost"]').length === 0;
    });

    /* The fixture, spelled out ONCE and handed to both sides: the turn under test leaves the window
     * `[3,4,5]` for `[4,5,6]`, so 3 is the card that leaves, 6 the card that arrives, 4 and 5 the two
     * both pages show, and 0-2 the ones no page shows. Every aggregate below is grouped by that split —
     * a run against different geometry is measuring something else and should fail loudly rather than
     * average over it. */
    const WINDOWS = { LEAVING: [3, 4, 5], CARRIED: [4, 5], ARRIVING: [6], OFF_PAGE: [0, 1, 2] };

    await region.evaluate((root, { LEAVING, ARRIVING, OFF_PAGE }) => {
      const nodes = [...root.querySelectorAll<HTMLElement>('[data-carousel="slide"]')];
      const viewport = root.querySelector<HTMLElement>('[data-carousel="viewport"]')!;
      const state = {
        frames: 0,
        /** Total painted opacity across the window — real slides AND stand-ins. The claim is that this
         *  is `perView` on every frame; `|1 - 2r|` made it dip to a third of that. */
        ink: [] as number[],
        /** Widest disagreement inside the leaving layer, per frame: one layer means one number. */
        spread: [] as number[],
        /** How far the two layers are from summing to 1, per frame. */
        imbalance: [] as number[],
        /** Stand-ins per frame, and whether every one of them was additive. */
        ghosts: [] as number[],
        ghostColumns: new Set<string>(),
        ghostsAdditive: true,
        /** Where each stand-in actually PAINTS, in document coordinates, keyed by the card it stands
         *  in for. A column is a `transform` string above, which only proves the two stand-ins do not
         *  share one — it says nothing about the space that transform is applied IN, and that is
         *  exactly what was wrong: the geometry is measured in the flex CONTAINER's space and the
         *  overlay hangs off the VIEWPORT, two boxes a half-gutter apart. */
        ghostRects: {} as Record<string, { left: number; top: number }>,
        /** A stand-in is built for one turn and never repositioned, so a second reading that differs
         *  means the fixture drifted under the sampler and the comparison below is meaningless. */
        ghostMoved: false,
        realAdditive: [] as number[],
        isolated: [] as boolean[],
        /** Off-page cards must stay off: a pass cannot come from the parked slides lighting up. */
        parked: 0,
        floor: nodes.map(() => 1),
        peak: nodes.map(() => 0),
        columns: nodes.map(() => new Set<string>()),
      };
      Object.assign(globalThis, { __fade: state });
      /* An empty `opacity` reads as 1 — `"0"` is a non-empty string, so a real zero survives. */
      const read = (node: HTMLElement) => Number(node.style.opacity || 1);
      const tick = () => {
        for (const [index, node] of nodes.entries()) {
          const opacity = read(node);
          state.floor[index] = Math.min(state.floor[index] ?? 1, opacity);
          state.peak[index] = Math.max(state.peak[index] ?? 0, opacity);
          state.columns[index]?.add(node.style.transform);
        }
        const stand = [...root.querySelectorAll<HTMLElement>('[data-carousel="slide-ghost"]')];
        for (const ghost of stand) {
          state.ghostColumns.add(ghost.style.transform);
          if (ghost.style.mixBlendMode !== "plus-lighter") state.ghostsAdditive = false;
          const rect = ghost.getBoundingClientRect();
          const box = { left: rect.left + globalThis.scrollX, top: rect.top + globalThis.scrollY };
          const key = ghost.dataset.carouselGhostFor ?? "?";
          const seen = state.ghostRects[key];
          if (!seen) state.ghostRects[key] = box;
          else if (Math.abs(seen.left - box.left) > 0.5 || Math.abs(seen.top - box.top) > 0.5) state.ghostMoved = true;
        }
        const leaving = LEAVING.map((index) => read(nodes[index]!));
        const arriving = [...ARRIVING.map((index) => read(nodes[index]!)), ...stand.map(read)];
        state.ink.push([...leaving, ...arriving].reduce((sum, value) => sum + value, 0));
        /* One-layer grouping only HOLDS while the turn runs: at rest afterwards the three indexes are
         * not one page any more (3 is off-page at 0 while 4 and 5 are the new page at 1), so a spread of
         * 1 there is the fixture ending, not a defect. The card that LEAVES is the clock — strictly
         * between 0 and 1 is exactly "mid-turn", and it says so without reading the mechanism. */
        const running = leaving[0]! > 0 && leaving[0]! < 1;
        if (running) {
          state.spread.push(Math.max(...leaving) - Math.min(...leaving));
          state.imbalance.push(Math.abs(Math.max(...leaving) + Math.max(...arriving) - 1));
        }
        state.ghosts.push(stand.length);
        state.realAdditive.push(LEAVING.filter((index) => nodes[index]!.style.mixBlendMode === "plus-lighter").length);
        state.isolated.push(viewport.style.isolation === "isolate");
        state.parked = Math.max(state.parked, ...OFF_PAGE.map((index) => read(nodes[index]!)));
        if (++state.frames < 240) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, WINDOWS);

    await region.getByRole("button", { name: "Next slide" }).click();
    /* The frame counter, not the live region: `select` fires when the scroll STARTS, so waiting on the
     * announcement measures two frames of a turn that runs for thirty. Same trap as the scale ramp. */
    await page.waitForFunction(() => ((globalThis as { __fade?: { frames: number } }).__fade?.frames ?? 0) >= 120);
    await expect(region.locator("[data-carousel-live='slide']")).toHaveText("7 of 7");

    const seen = await page.evaluate(() => {
      const state = (globalThis as { __fade?: Record<string, unknown> }).__fade as {
        ink: number[];
        spread: number[];
        imbalance: number[];
        ghosts: number[];
        ghostColumns: Set<string>;
        ghostsAdditive: boolean;
        realAdditive: number[];
        isolated: boolean[];
        parked: number;
        floor: number[];
        peak: number[];
        columns: Set<string>[];
        ghostRects: Record<string, { left: number; top: number }>;
        ghostMoved: boolean;
      };
      /* The Sets are counted HERE — a Set does not survive serialization, and the count is the claim. */
      return { ...state, ghostColumns: state.ghostColumns.size, columns: state.columns.map((set) => set.size) };
    });

    /* The other half of the geometry claim, read at REST: where each carried card actually came to
     * rest on the page it arrived at. Waited for rather than assumed — the announcement above fires
     * from `select`, i.e. when the scroll STARTS. */
    await page.waitForFunction(() => {
      const slides = [...document.querySelectorAll<HTMLElement>('[data-carousel="slide"]')];
      return [4, 5, 6].every((index) => slides[index]?.style.opacity === "1") && document.querySelectorAll('[data-carousel="slide-ghost"]').length === 0;
    });
    const rested = await region.evaluate((root, { CARRIED }) => {
      const nodes = [...root.querySelectorAll<HTMLElement>('[data-carousel="slide"]')];
      return Object.fromEntries(
        CARRIED.map((index) => {
          const rect = nodes[index]!.getBoundingClientRect();
          return [String(index), { left: rect.left + globalThis.scrollX, top: rect.top + globalThis.scrollY }];
        })
      );
    }, WINDOWS);

    /* THE claim. Three columns of cards, so three units of ink, and the turn is only a cross-fade if
     * that total is the same at rest and at the midpoint: `1 - r` leaving plus `r` arriving is 1 per
     * column, and the two layers add rather than stack (`plus-lighter` inside an isolated viewport),
     * so it holds in the composite and not merely in the numbers. Measured 3.00 on every frame; the
     * shape this replaced measured 1.02 at frame 12. The window is 0.02 wide because the styles are
     * written rounded to two decimals. */
    expect(Math.min(...seen.ink)).toBeGreaterThan(2.98);
    expect(Math.max(...seen.ink)).toBeLessThan(3.02);
    /* ONE ramp: the three cards of the leaving page carry the same number as each other, and the
     * arriving page carries its complement. This is the assertion the reported defect fails — the
     * carried pair was at 0.01 where its own page was at 0.51. */
    /* The floor first: both aggregates only collect while the turn is running, so without it a run that
     * sampled nothing would pass on `Math.max()` of an empty list. Thirty-odd frames is the house
     * duration; twenty is the margin. */
    expect(seen.spread.length).toBeGreaterThan(20);
    expect(Math.max(...seen.spread)).toBeLessThan(0.02);
    expect(Math.max(...seen.imbalance)).toBeLessThan(0.02);
    /* The stand-ins: exactly one per carried card while the turn runs, all additive, each fixed to the
     * column it arrives at — and NONE at either rest, which is what keeps the resting DOM (and so all
     * 126 pixel baselines, and a consumer's snapshot) the markup that shipped before they existed. */
    expect(Math.max(...seen.ghosts)).toBe(2);
    expect(seen.ghosts[0]).toBe(0);
    expect(seen.ghosts.at(-1)).toBe(0);
    expect(seen.ghostColumns).toBe(2);
    expect(seen.ghostsAdditive).toBe(true);
    /* And each stand-in stands where its card WILL — the claim `ghostColumns` cannot make. A column
     * here is a `transform` string, so two distinct strings prove only that the two stand-ins do not
     * share one; the space that transform is applied in went unchecked, and it was wrong. `natural`
     * and `offsets` are cumulative flex widths, i.e. the CONTAINER's coordinates, while the overlay
     * is positioned against the VIEWPORT — and `GAP_X`/`GAP_Y` inset the container by the half-gutter
     * each slide's own padding pays back. So every stand-in painted 4px right of its column at the
     * default gap (8 at `md`, 12 at `lg`), which is not a wrong SIZE and reads as one: the middle
     * column carried its leaving card and the arriving stand-in 4px apart under `plus-lighter`, so
     * the column's edges walked through the dissolve and snapped back the frame the stand-in went.
     * Measured 404.00 against a card that came to rest at 400.01; 0.00 after. Half a pixel is the
     * window because both numbers are real fractional rects (a slide's box is 226.66px wide). */
    expect(seen.ghostMoved).toBe(false);
    for (const index of WINDOWS.CARRIED) {
      const ghost = seen.ghostRects[String(index)];
      const real = rested[String(index)]!;
      expect(ghost, `no stand-in was sampled for slide ${index}`).toBeDefined();
      expect(Math.abs(ghost!.left - real.left)).toBeLessThan(0.5);
      expect(Math.abs(ghost!.top - real.top)).toBeLessThan(0.5);
    }
    /* The additive group is declared only while there are two layers to add, and every participant is
     * in it — a real slide left on `normal` would stack instead, and stacking is the 25% dip. */
    expect(Math.max(...seen.realAdditive)).toBe(3);
    expect(seen.isolated.some((on) => on)).toBe(true);
    expect(seen.isolated[0]).toBe(false);
    expect(seen.isolated.at(-1)).toBe(false);
    /* No motion, and it is the CARRIED cards that prove it: two resting columns means exactly two
     * distinct transforms, and the switch happens in the frame the stand-in it replaces is identical to
     * it. The `|1 - 2r|` shape switched at 9% opacity instead — a faint card sliding 227px sideways.
     *
     * **0.05, not 0.2, and the tighter number is the whole assertion.** The glide that shipped first did
     * not hold those cards at 1 in a browser either: the PLUGIN writes `1 - r` onto every slide the
     * leaving page's `slideRegistry` claims, which is these two, so they flickered between our 1 and its
     * ramp and sampled a floor of 0.13 while visibly never fading. A 0.2 window passes on that. */
    for (const index of WINDOWS.CARRIED) {
      expect(seen.floor[index]).toBeLessThan(0.05);
      expect(seen.peak[index]).toBeGreaterThan(0.95);
      expect(seen.columns[index]).toBe(2);
    }
    /* The controls, so a pass cannot mean the effect simply stopped running: card 4 leaves (fades out
     * where it stands, one column), card 7 arrives, and the three cards no page shows stay dark. */
    expect(seen.floor[3]).toBeLessThan(0.05);
    expect(seen.columns[3]).toBe(1);
    expect(seen.peak[6]).toBeGreaterThan(0.95);
    expect(seen.parked).toBe(0);
  });

  /**
   * The other half of a fade turn: one that is INTERRUPTED. The paint is derived per frame from
   * `api.scrollProgress()`, so a second press mid-flight changes the pair of pages under the cursor and
   * the stand-ins are rebuilt against it — which makes "what is left behind" a real question, and
   * residue here is invisible until the next screenshot or the next turn: a card stranded at
   * `opacity: 0.99`, a stand-in nobody removed, an `isolation` that never cleared. Rest is the only
   * state a pixel baseline ever sees, so rest is what this reads.
   *
   * A DRAG would be the better provocation and cannot be used: `effect="fade"` does not respond to one
   * at all today — measured at `perView: 1`, i.e. on the plugin's own paint with nothing of ours
   * running, a drag that advances an `effect="none"` carousel leaves a fading one on "1 of 7".
   */
  test("an INTERRUPTED fade turn leaves nothing behind", async ({ page }) => {
    await page.goto(URL);
    const region = page.getByRole("region", { name: "Featured stories" }).first();
    await region.scrollIntoViewIfNeeded();

    await page.getByRole("group", { name: "slides.perView" }).getByRole("button", { name: "3", exact: true }).click();
    await page
      .locator('[role="group"]')
      .filter({ has: page.getByRole("button", { name: "fade", exact: true }) })
      .first()
      .getByRole("button", { name: "fade", exact: true })
      .click();
    await expect(region.locator("[data-carousel-live='slide']")).toHaveText("1 of 7");

    const next = region.getByRole("button", { name: "Next slide" });
    const previous = region.getByRole("button", { name: "Previous slide" });
    /* Out to the ragged page, so the interrupted turn is one with stand-ins IN it: page 2 → 3 shows
     * `[3,4,5]` → `[4,5,6]`, and 4 and 5 are the cards both pages show. */
    await next.click();
    await next.click();
    await expect(region.locator("[data-carousel-live='slide']")).toHaveText("7 of 7");
    await expect.poll(() => region.locator('[data-carousel="slide-ghost"]').count()).toBe(0);

    /* Reverse mid-ramp. The press back is deliberately NOT awaited to rest first — the whole point is a
     * turn abandoned with stand-ins on screen. */
    await previous.click();
    await expect.poll(() => region.locator('[data-carousel="slide-ghost"]').count(), { timeout: 2000 }).toBe(2);
    await next.click();

    await expect(region.locator("[data-carousel-live='slide']")).toHaveText("7 of 7");
    await expect
      .poll(async () =>
        region.evaluate((root) => {
          const slides = [...root.querySelectorAll<HTMLElement>('[data-carousel="slide"]')];
          return {
            /* The page it came to rest on, `[4,5,6]`, lit — and the four it does not show, dark. */
            shown: slides.map((node) => node.style.opacity),
            standIns: root.querySelectorAll('[data-carousel="slide-ghost"]').length,
            additive: slides.filter((node) => node.style.mixBlendMode !== "").length,
            isolated: root.querySelector<HTMLElement>('[data-carousel="viewport"]')!.style.isolation,
          };
        })
      )
      .toEqual({ shown: ["0", "0", "0", "0", "1", "1", "1"], standIns: 0, additive: 0, isolated: "" });
  });

  test("perView cards fill the window, and a looped card lands exactly one pitch on", async ({ page }) => {
    await page.goto(URL);
    const region = page.getByRole("region", { name: "Featured stories" }).first();
    await region.scrollIntoViewIfNeeded();

    /* By the group's accessible name — see the note in the scale test above. */
    await page.getByRole("group", { name: "slides.perView" }).getByRole("button", { name: "3", exact: true }).click();
    await page.getByRole("switch", { name: "loop" }).click();

    /* One tolerance for the whole test. A fractional basis (100/3 of a fractional width) plus the
     * engine's own sub-pixel translate lands every edge within a pixel of its ideal; the defect this
     * guards was EIGHT, so a 1.5px window separates them without inviting a flake. */
    const EPSILON = 1.5;

    const first = await boxes(page);
    const visible = first.boxes.filter((box) => box.right > EPSILON && box.x < first.view - EPSILON);
    expect(visible).toHaveLength(3);
    /* Edge to edge: the first card starts at the window's left edge and the third ends at its right.
     * With a flex `gap` the third ended 16px PAST it. */
    expect(visible[0]!.x).toBeLessThan(EPSILON);
    expect(Math.abs(visible[2]!.right - first.view)).toBeLessThan(EPSILON);

    /* Every seam is the same gutter — including the one the loop makes, which is the whole point. */
    const gutter = visible[1]!.x - visible[0]!.right;
    expect(gutter).toBeGreaterThan(4);

    /* TWO turns, and the count is the point. `step` follows `perView` here, so seven slides three at
     * a time rest on cards 1, 4 and 7 — and a wrapped card is only on screen at the LAST of those,
     * where the window is 7-1-2. One turn lands on 4-5-6, every card real and no wrap in sight: the
     * seam check below would pass without ever measuring the thing it exists for. (Four slides used
     * to reach the wrap in a single turn, which is why this was one click.) */
    for (let turn = 0; turn < 2; turn++) {
      await region.getByRole("button", { name: "Next slide" }).click();
    }
    await expect(region.locator("[data-carousel-live='slide']")).toHaveText("7 of 7");

    const wrapped = await boxes(page);
    const seams = wrapped.boxes.slice(1).map((box, index) => box.x - wrapped.boxes[index]!.right);
    for (const seam of seams) expect(Math.abs(seam - gutter)).toBeLessThan(EPSILON);
  });
});

/**
 * § the rail — where a VERTICAL carousel's floating controls actually land.
 *
 * jsdom cannot host these: Embla measures the container's HEIGHT, which is 0 there, so a vertical
 * carousel reports one snap and draws neither an indicator nor an arrow. Every claim below is a
 * geometry one anyway — "this box is inside that box" — so a class assertion could not stand in for
 * it even if the strip rendered.
 *
 * What they guard is one mistake with two faces, reported 2026-08-20: every floating control used to
 * be positioned against the `<section>`, which also holds the footer row. So `items-center` centred
 * the overlay arrows on media-PLUS-footer, and on the vertical axis `justify-between` pushed the
 * `next` arrow out of the media entirely and onto the dot strip.
 */
test.describe("Carousel — the vertical rail", () => {
  test("a vertical carousel's overlay arrows stay INSIDE the media", async ({ page }) => {
    await page.goto(URL);
    const region = page.getByRole("region", { name: "Story feed" });
    await region.scrollIntoViewIfNeeded();
    const media = (await region.locator('[data-carousel="viewport"]').boundingBox())!;
    for (const name of ["Previous slide", "Next slide"]) {
      const arrow = (await region.getByRole("button", { name }).boundingBox())!;
      expect(arrow.y).toBeGreaterThanOrEqual(media.y - 0.5);
      expect(arrow.y + arrow.height).toBeLessThanOrEqual(media.y + media.height + 0.5);
      /* Centred on the media's own axis, which is the horizontal half of the same fix. */
      expect(Math.abs(arrow.x + arrow.width / 2 - (media.x + media.width / 2))).toBeLessThan(1.5);
    }
  });

  test("the `outside` strip becomes a COLUMN beside the media, not a row under it", async ({ page }) => {
    await page.goto(URL);
    const region = page.getByRole("region", { name: "vertical", exact: true });
    await region.scrollIntoViewIfNeeded();
    const media = (await region.locator('[data-carousel="viewport"]').boundingBox())!;
    const strip = (await region.getByRole("group", { name: "Slides" }).boundingBox())!;

    /* Beside, not below — the whole claim. `>=` on the media's right edge, because the column is a
       SIBLING of the media rather than an overlay: it starts where the media ends. */
    expect(strip.x).toBeGreaterThanOrEqual(media.x + media.width);
    expect(strip.height).toBeGreaterThan(strip.width);
    /* Centred on the media, which is what `items-stretch` on the row buys — a column centred on its
       own content would drift as the pip count changes. */
    expect(Math.abs(strip.y + strip.height / 2 - (media.y + media.height / 2))).toBeLessThan(1.5);
  });

  test("the overlay indicator rails down the right edge, clear of the next arrow", async ({ page }) => {
    await page.goto(URL);
    const region = page.getByRole("region", { name: "vertical · railed indicator" });
    await region.scrollIntoViewIfNeeded();
    const media = (await region.locator('[data-carousel="viewport"]').boundingBox())!;
    const strip = (await region.getByRole("group", { name: "Slides" }).boundingBox())!;

    /* On the right, vertically centred — a column, not a row. */
    expect(strip.x).toBeGreaterThan(media.x + media.width / 2);
    expect(strip.height).toBeGreaterThan(strip.width);
    expect(Math.abs(strip.y + strip.height / 2 - (media.y + media.height / 2))).toBeLessThan(1.5);

    /* And the collision itself: the pill and the down arrow no longer share a pixel. */
    const arrow = (await region.getByRole("button", { name: "Next slide" }).boundingBox())!;
    const overlaps = arrow.x < strip.x + strip.width && arrow.x + arrow.width > strip.x && arrow.y < strip.y + strip.height && arrow.y + arrow.height > strip.y;
    expect(overlaps).toBe(false);
  });
});
