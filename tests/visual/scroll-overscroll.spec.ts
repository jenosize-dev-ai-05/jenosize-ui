import { test, expect, type Locator, type Page } from "@playwright/test";

/**
 * Wheel CHAINING out of a `ScrollView` — a contract only a real browser can hold.
 *
 * `overscroll-behavior: contain` stops a scroll from chaining to the page behind. On an axis the
 * viewport can actually scroll that is exactly right, and it is why the recipe sets it: overscrolling
 * the sidebar menu must not drag the page, and a sideways flick must not become a browser
 * back-navigation. On an axis with NOTHING to scroll it does not chain the wheel onwards — it
 * **swallows** it. A `Table` renders `axis="horizontal"`, so `scrollHeight === clientHeight`, so the
 * page froze while the pointer sat over a table; on a list screen the table IS most of the page.
 * Measured in a consuming app at 1440×820: `main.scrollTop` 0 → 0 with 559px of headroom.
 *
 * jsdom cannot see any of this. It has no layout, so no element ever overflows, Base UI's
 * `data-has-overflow-*` flags are never set, and `getComputedStyle` resolves no Tailwind variant — a
 * unit test there can assert the class STRING and nothing about the behaviour. Hence a browser.
 *
 * Like `qr-download.spec.ts`, this lives in `tests/visual/` because that is where the Playwright
 * project is rooted, and it takes no screenshots — it adds to the run count without adding a baseline.
 */

/**
 * The `scroll-area` page: the recipe's own page, and at 4,468px one of the LIGHTEST in the suite.
 *
 * The reported defect was a table, and this ran there first — which was a mistake worth recording.
 * `table` is 50,531px / 6.4MB, its two `fullPage` baselines are the most timing-sensitive tests in the
 * suite, and adding three more concurrent loads of that page made `table — light` fail with a 778k-pixel
 * diff that PASSED the moment it was run alone. A spec that destabilises another one is a bad spec, and
 * the fix is not to test something weaker: this page renders the same recipe, with both cases present
 * (asserted below), and `Table.test.tsx` holds the other link — that a table's rows really do sit inside
 * `[data-scroll-viewport]`, so what is proven here reaches them.
 */
const URL = "/#/components/scroll-area";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("jz-theme", "light");
      localStorage.setItem("jz-changed", "off");
    } catch {
      /* ignore */
    }
  });
  await page.goto(URL);
  await page.waitForLoadState("networkidle");
  // Base UI sets the overflow flags from a ResizeObserver + two rAFs after mount, so a read taken at
  // `networkidle` can land before the first measure. Settle past it: every flag below must be final.
  await page.waitForTimeout(500);
});

const docTop = (page: Page) => page.evaluate(() => document.scrollingElement?.scrollTop ?? 0);

/** Park the pointer in the middle of `target`, having first brought it into view. */
async function pointAt(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (box == null) throw new Error("target has no box");
  await page.mouse.move(Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2));
}

test("containment tracks what each viewport can ACTUALLY scroll, per axis", async ({ page }) => {
  // The whole page at once, deliberately: picking one node would prove one node. This covers the
  // shell's sidebar and every scroller the page's own stories render, at whatever `axis` each was
  // given — and it asserts the INVARIANT rather than the symptom, so it also fails if the `axis`
  // prop ever starts driving containment again.
  const viewports = await page.$$eval("[data-scroll-viewport]", (nodes) =>
    nodes.map((el) => {
      const cs = getComputedStyle(el);
      return {
        id: el.getAttribute("data-id") ?? "(unnamed)",
        hasX: el.hasAttribute("data-has-overflow-x"),
        hasY: el.hasAttribute("data-has-overflow-y"),
        x: cs.overscrollBehaviorX,
        y: cs.overscrollBehaviorY,
      };
    })
  );

  // Sanity: the marker itself must still exist. Zero matches would make every loop below vacuous.
  expect(viewports.length).toBeGreaterThan(1);

  for (const v of viewports) {
    expect(v.y, `overscroll-behavior-y on ${v.id} (overflows y: ${v.hasY})`).toBe(v.hasY ? "contain" : "auto");
    expect(v.x, `overscroll-behavior-x on ${v.id} (overflows x: ${v.hasX})`).toBe(v.hasX ? "contain" : "auto");
  }

  // …and both cases must be REPRESENTED here, or the loop above passes by having nothing to check. A
  // viewport that cannot scroll vertically is where the defect lived; the sidebar rail is the control.
  expect(
    viewports.some((v) => !v.hasY),
    "a viewport that cannot scroll vertically"
  ).toBe(true);
  expect(
    viewports.some((v) => v.hasY),
    "a viewport that can"
  ).toBe(true);
});

test("a viewport with no vertical overflow hands the wheel to the page", async ({ page }) => {
  // The consuming app’s repro, at document level: the playground’s `<main>` sits in normal flow, so
  // the document is the scroller that used to freeze.
  const scroller = page.locator("[data-scroll-viewport]:not([data-has-overflow-y])").first();
  await pointAt(page, scroller);

  const before = await docTop(page);
  await page.mouse.wheel(0, 400);

  // Wheel scrolling is asynchronous and may be smooth-animated, so poll rather than read once.
  await expect.poll(() => docTop(page), { message: "document scrollTop after wheeling over a non-scrolling viewport" }).toBeGreaterThan(before);
});

test("a viewport that DOES scroll vertically still contains its own overscroll", async ({ page }) => {
  // The other half, and the reason `contain` is set at all: overscrolling the menu must not drag the
  // page underneath it. Take the rail to its very end first — a scroller with travel left would eat
  // the wheel on its own merits and prove nothing about chaining.
  const rail = page.getByRole("navigation", { name: "Components" }).locator("[data-scroll-viewport]");
  await expect(rail).toHaveAttribute("data-has-overflow-y", "");

  const atEnd = await rail.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
  });
  expect(atEnd, "the rail is scrolled to its end").toBe(true);

  const box = await rail.boundingBox();
  if (box == null) throw new Error("the rail has no box");
  await page.mouse.move(Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2));

  const before = await docTop(page);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(300);
  expect(await docTop(page), "the page must not move when the rail is overscrolled").toBe(before);
});
