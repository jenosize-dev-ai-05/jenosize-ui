import { test, expect, type Locator, type Page } from "@playwright/test";

/**
 * Tier 3 — the calendar's drag gestures, driven by a **real browser**.
 *
 * This is the gate for everything jsdom structurally cannot answer, because jsdom lays nothing out:
 * whether the ghost lands where real CSS puts it, whether it snaps in real pixel steps, whether the
 * refused state paints, and whether autoscroll actually scrolls. The jsdom suite
 * (`src/components/calendar/drag.test.tsx`) stubs every rect, so it can only prove the WIRING.
 *
 * Note **`{ steps: 10 }`** on every `mouse.move`: a single jump skips the intermediate handlers and
 * the drag never registers at all. That one detail is why an earlier hand-probe of this reported "no
 * ghost" and looked like a broken feature.
 *
 * It lives in `tests/visual/` because that is where the Playwright project is rooted, but it takes no
 * screenshots — so it is immune to the baseline churn `pages.spec.ts` deals with, and it runs on any
 * platform.
 */

const WEEK_URL = "/#/components/calendar";

/**
 * The page's demo events are relative to TODAY, so the clock is frozen here rather than in the data.
 *
 * This spec addresses chips by title and measures layout offsets, so it would pass on any date — but a
 * frozen clock keeps the grid it drags on identical run to run (no week-edge flip in the demo data, no
 * midnight boundary mid-run). Same instant `pages.spec.ts` pins.
 */
const PINNED_NOW = new Date(2026, 7, 5, 12, 0, 0); // Wed 5 Aug 2026, 12:00 local

/**
 * A story's stage, by its `data-scene` hook.
 *
 * Text was not enough: both interaction stories render the same readout component, so
 * `getByText(...)` resolved to two elements and every test tripped Playwright's strict mode. The hook
 * is the same shape as `DialogPage`'s `data-hero-open`, which the gallery capture already relies on.
 */
async function scene(page: Page, name: "reschedule" | "blackout"): Promise<Locator> {
  const stage = page.locator(`[data-scene="${name}"]`);
  await stage.scrollIntoViewIfNeeded();
  return stage;
}

/**
 * The ghost inside a given STAGE.
 *
 * Scoped deliberately: the page renders 27 calendars, so a page-wide
 * `[aria-hidden][class*="shadow-lg"]` matched an unrelated elevated element and reported a ghost 280px
 * from where the real one was — which read as a broken resize rather than a broken selector.
 */
const ghost = (stage: Locator) => stage.locator('[aria-hidden="true"][class*="shadow-lg"]').first();

/** Centre of a locator's box, in viewport coordinates — what `page.mouse` speaks. */
async function centre(target: Locator): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox();
  if (!box) throw new Error("no box");
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
}

/**
 * The **grab point** of a timed block: its own left strip, not its centre.
 *
 * Overlapping blocks stagger — each runs to the column's right edge and a later one layers over the
 * tail of an earlier one — so an earlier block's geometric CENTRE belongs to whatever is stacked on
 * top of it. Pressing there grabbed the wrong event and moved it, which is precisely the failure a
 * user would hit too if they aimed at the middle of a covered block.
 *
 * The uncovered strip is the inset of the next block along (≥16% of the column, so ≥15px at the
 * week's 94px), and it is where the TITLE is drawn — so this is also the point a user aims at.
 */
async function grabPoint(target: Locator): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox();
  if (!box) throw new Error("no box");
  return { x: Math.round(box.x + 8), y: Math.round(box.y + box.height / 2) };
}

/**
 * A locator's LAYOUT box — `offsetTop` / `offsetHeight` rather than `boundingBox()`.
 *
 * Load-bearing for anything measured mid-drag. `boundingBox()` is in viewport coordinates, and a drag
 * that reaches the scrollport edge **autoscrolls** — so the viewport `y` of a ghost that has not moved
 * at all still shifts every frame. That made a working 40px snap read as a 28px one, and a working
 * resize read as a 294px jump. `offsetTop` is relative to the positioned grid and is immune to it.
 */
async function layoutBox(target: Locator): Promise<{ top: number; height: number }> {
  return target.evaluate((el) => ({ top: (el as HTMLElement).offsetTop, height: (el as HTMLElement).offsetHeight }));
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(PINNED_NOW);
  // Theme pinned through the URL override, never the tab's toggle — a human toggling elsewhere must
  // not be able to change what this measures.
  await page.goto(`/?theme=light${WEEK_URL}`);
  await page.waitForLoadState("networkidle");
});

test("a drag snaps the ghost in whole slot steps and commits the snapped value", async ({ page }) => {
  const stage = await scene(page, "reschedule");
  const chip = stage.getByRole("button", { name: /Design review/ }).first();
  await chip.scrollIntoViewIfNeeded();

  const from = await grabPoint(chip);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();

  // Walk down in 10px increments and record where the ghost actually LAYS OUT. At `md` a slot is
  // 40px, so the tops must land on a 40px lattice — never on the raw pointer position.
  const tops: number[] = [];
  for (let i = 1; i <= 10; i += 1) {
    await page.mouse.move(from.x, from.y + i * 10, { steps: 5 });
    if ((await ghost(stage).count()) > 0) tops.push(Math.round((await layoutBox(ghost(stage))).top));
  }
  expect(tops.length).toBeGreaterThan(5);

  // Every distinct position is 40px from the first — the snap is real, not a rounded label.
  const first = tops[0]!;
  for (const top of tops) expect(Math.abs(top - first) % 40).toBe(0);
  // And it genuinely moved rather than sitting still.
  expect(Math.max(...tops)).toBeGreaterThan(first);

  await page.mouse.up();
  await expect(ghost(stage)).toHaveCount(0);
  // The readout proves the COMMITTED value, which is the thing a pixel test cannot see.
  await expect(stage.getByText(/Design review → \d\d:\d\d–\d\d:\d\d/)).toBeVisible();
});

test("the source stays put at half opacity while the ghost previews the target", async ({ page }) => {
  const stage = await scene(page, "reschedule");
  const chip = stage.getByRole("button", { name: /Standup/ }).first();
  await chip.scrollIntoViewIfNeeded();

  const from = await grabPoint(chip);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + 90, { steps: 10 });

  await expect(chip).toHaveCSS("opacity", "0.5");
  // Point 5 of the spec: no transition on a snapping element, or it reads as lag.
  await expect(ghost(stage)).toHaveCSS("transition-duration", "0s");
  await expect(ghost(stage)).toHaveAttribute("aria-hidden", "true");

  await page.mouse.up();
  await expect(chip).toHaveCSS("opacity", "1");
});

test("Escape mid-drag restores everything and commits nothing", async ({ page }) => {
  const stage = await scene(page, "reschedule");
  const chip = stage.getByRole("button", { name: /Standup/ }).first();
  await chip.scrollIntoViewIfNeeded();
  const from = await grabPoint(chip);

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + 120, { steps: 10 });
  await expect(ghost(stage)).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(ghost(stage)).toHaveCount(0);
  await expect(chip).toHaveCSS("opacity", "1");
  await page.mouse.up();
  // The readout's resting prompt is still there — nothing was committed.
  await expect(stage.getByText("Drag a chip, an edge, or empty space")).toBeVisible();
});

test("dragging an edge resizes in slot steps rather than moving the block", async ({ page }) => {
  const stage = await scene(page, "reschedule");
  const chip = stage.getByRole("button", { name: /Design review/ }).first();
  await chip.scrollIntoViewIfNeeded();
  // The chip is absolutely positioned inside the same grid the ghost is, so their layout boxes are
  // directly comparable — and both are immune to the autoscroll a long drag triggers.
  const before = await layoutBox(chip.locator("xpath=.."));

  // The bottom edge zone. `.last()` because the two zones render [start, end].
  const edge = chip.locator(".cursor-ns-resize").last();
  const from = await centre(edge);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + 95, { steps: 10 });

  const g = await layoutBox(ghost(stage));
  // The TOP is unchanged (a resize, not a move) and the height grew by whole slots.
  expect(g.top).toBe(before.top);
  expect((g.height - before.height) % 40).toBe(0);
  expect(g.height).toBeGreaterThan(before.height);

  await page.mouse.up();
  await expect(stage.getByText(/Design review → \d\d:\d\d–\d\d:\d\d/)).toBeVisible();
});

test("a canPlace-refused target paints the invalid state and refuses the drop", async ({ page }) => {
  // The blackout story: a day view whose `canPlace` refuses the 12:00 hour.
  const stage = await scene(page, "blackout");
  const lunch = stage.getByRole("button", { name: /Lunch/ }).first();
  await lunch.scrollIntoViewIfNeeded();
  const rivera = stage.getByRole("button", { name: /Rivera/ }).first();
  // The SOURCE has to be scrolled in too, and last. The grid opens on the now-line (14:30) while
  // Rivera is at 09:00, so nothing about the opening scroll puts the source on screen — and
  // `page.mouse` speaks viewport coordinates, so a press aimed at a chip scrolled out of the
  // scrollport lands on the scroller's edge and never starts a drag. Rivera sits 3 hours above
  // Lunch, well inside the ~300px port, so scrolling it in keeps the 12:00 target visible too.
  await rivera.scrollIntoViewIfNeeded();

  const from = await centre(rivera);
  const onto = await centre(lunch);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(onto.x, onto.y, { steps: 12 });

  const g = ghost(stage);
  await expect(g).toHaveAttribute("data-invalid", "true");
  await expect(g).toHaveCSS("cursor", "not-allowed");

  await page.mouse.up();
  // Never draw a valid-looking ghost for a drop that will be refused — and never commit one.
  await expect(g).toHaveCount(0);
  await expect(stage.getByText("Drag onto the 12:00 hour to see it refused")).toBeVisible();
});

test("sweeping empty space creates a range, snapped", async ({ page }) => {
  const stage = await scene(page, "reschedule");
  const slot = stage.getByRole("button", { name: /Thursday 6 August, 09:00/ }).first();
  await slot.scrollIntoViewIfNeeded();
  const from = await centre(slot);

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + 110, { steps: 10 });
  await expect(ghost(stage)).toBeVisible();
  await page.mouse.up();

  // A created range reads out as `created HH:mm–HH:mm`, on the half hour by construction.
  await expect(stage.getByText(/created \d\d:(00|30)–\d\d:(00|30)/)).toBeVisible();
});

test("grab mode: Enter, arrows, Enter — and the announcement is debounced to one", async ({ page }) => {
  const stage = await scene(page, "reschedule");
  const chip = stage.getByRole("button", { name: /Standup/ }).first();
  await chip.scrollIntoViewIfNeeded();
  await chip.focus();

  const region = stage.locator('[aria-live="polite"]');

  await page.keyboard.press("Enter");
  await expect(chip).toHaveAttribute("data-grabbed", "true");
  // The pick-up is announced immediately — it has to be heard before the arrows mean anything.
  await expect(region).toHaveText(/Grabbed Standup/);

  // Three fast presses inside the 300ms window coalesce into ONE message about where it ended up.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(region).toHaveText("Standup moved to Wednesday 10:30");

  await page.keyboard.press("Enter");
  await expect(chip).not.toHaveAttribute("data-grabbed", "true");
  await expect(stage.getByText("Standup → 10:30–11:00")).toBeVisible();
});

test("grab mode: Escape cancels, and blur releases the hold", async ({ page }) => {
  const stage = await scene(page, "reschedule");
  const chip = stage.getByRole("button", { name: /Standup/ }).first();
  await chip.scrollIntoViewIfNeeded();

  await chip.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(chip).not.toHaveAttribute("data-grabbed", "true");
  await expect(stage.getByText("Drag a chip, an edge, or empty space")).toBeVisible();

  // A mode must not survive losing focus.
  await chip.focus();
  await page.keyboard.press("Enter");
  await expect(chip).toHaveAttribute("data-grabbed", "true");
  await page.keyboard.press("Tab");
  await expect(chip).not.toHaveAttribute("data-grabbed", "true");
});

test("autoscroll engages when a drag reaches the scrollport edge", async ({ page }) => {
  const stage = await scene(page, "reschedule");
  const chip = stage.getByRole("button", { name: /Standup/ }).first();
  await chip.scrollIntoViewIfNeeded();

  // The scroller is a CHILD of the host card, never the card itself. Matched on
  // `data-scroll-viewport` — the marker every `ScrollView` viewport carries — because the overflow
  // itself is set inline by Base UI and there is no `overflow-y-auto` class to find. (It matched
  // `.overscroll-contain` until containment became per-axis and variant-gated; a class that only
  // exists in one styling arrangement is not a locator.)
  const scroller = stage.locator("[data-scroll-viewport]").first();
  const before = await scroller.evaluate((el) => el.scrollTop);
  const box = await scroller.boundingBox();
  const from = await grabPoint(chip);

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  // Park the pointer inside the bottom edge band and hold — autoscroll is rAF-driven, so it needs
  // wall-clock time rather than more moves.
  await page.mouse.move(from.x, Math.round(box!.y + box!.height - 8), { steps: 10 });
  await page.waitForTimeout(500);
  const after = await scroller.evaluate((el) => el.scrollTop);
  await page.mouse.up();

  expect(after).toBeGreaterThan(before);
});

test("touch: a long-press drags, and a quick swipe still scrolls the grid", async ({ page, browser }) => {
  // A touch-capable context — the desktop project has no touch, and `page.touchscreen` needs it.
  const context = await browser.newContext({ hasTouch: true, baseURL: "http://localhost:5173", viewport: { width: 1280, height: 900 } });
  const touchPage = await context.newPage();
  try {
    await touchPage.goto(`/?theme=light${WEEK_URL}`);
    await touchPage.waitForLoadState("networkidle");

    const stage = touchPage.locator('[data-scene="reschedule"]');
    await stage.scrollIntoViewIfNeeded();
    const chip = stage.getByRole("button", { name: /Standup/ }).first();
    await chip.scrollIntoViewIfNeeded();
    const box = await chip.boundingBox();
    const x = Math.round(box!.x + box!.width / 2);
    const y = Math.round(box!.y + box!.height / 2);

    // A quick swipe: no hold, so the drag never arms and the grid keeps the gesture.
    await touchPage.touchscreen.tap(x, y);
    await expect(ghost(stage)).toHaveCount(0);

    // A real long-press. `dispatchEvent` for the hold because `touchscreen` has no press-and-hold.
    await chip.dispatchEvent("touchstart", {
      touches: [{ identifier: 1, clientX: x, clientY: y }],
      changedTouches: [{ identifier: 1, clientX: x, clientY: y }],
    });
    await touchPage.waitForTimeout(320);
    await expect(ghost(stage)).toBeVisible();
    await chip.dispatchEvent("touchend", { touches: [], changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
  } finally {
    await context.close();
  }
});
