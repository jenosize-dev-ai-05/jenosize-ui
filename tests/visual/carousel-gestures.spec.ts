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

    const live = region.locator("[aria-live]");
    await expect(live).toHaveText("1 of 4");

    const y = box!.y + box!.height / 2;
    await page.mouse.move(box!.x + box!.width * 0.8, y);
    await page.mouse.down();
    /* Several small steps rather than one jump: the engine arbitrates a drag against a threshold and
     * integrates velocity, so a single teleport reads as a click and settles back. */
    for (const fraction of [0.7, 0.6, 0.45, 0.3, 0.2]) {
      await page.mouse.move(box!.x + box!.width * fraction, y, { steps: 4 });
    }
    await page.mouse.up();

    await expect(live).toHaveText("2 of 4");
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
    const live = region.locator("[aria-live]");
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
    await expect(region.locator("[aria-live]")).toHaveAttribute("aria-live", "off");

    await region.hover();
    await expect(region.getByRole("button", { name: "Play" })).toBeVisible();
    await expect(region.locator("[aria-live]")).toHaveAttribute("aria-live", "polite");

    /* Away from the carousel entirely, so `pointerleave` fires. */
    await page.mouse.move(0, 0);
    await expect(region.getByRole("button", { name: "Pause" })).toBeVisible();
  });
});
