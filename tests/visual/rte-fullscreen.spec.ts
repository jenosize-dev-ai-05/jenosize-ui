import { test, expect, type Page } from "@playwright/test";

/**
 * **Full screen, and the measure — the two claims about `RichTextEditor` that only a browser can
 * settle.**
 *
 * Both are geometric, and jsdom implements no layout: there, every box is `0×0`, so a unit test
 * asserting "the shell fills the viewport" passes against a shell that fills nothing. The unit suite
 * therefore covers the state channel (the tool, the controlled prop, Escape, the body lock) and this
 * spec covers what those states are supposed to LOOK like.
 *
 * The load-bearing one is the third test. The component refuses the platform's Fullscreen API because
 * `requestFullscreen()` paints only descendants of the element it was called on, and every surface
 * here is portalled to `document.body` — so the whole toolbar would open popups nobody could see.
 * The replacement is a `fixed inset-0 z-40` shell, one step under the `z-50` every portalled layer in
 * this library sits at. **That one-step gap is the entire fix, and nothing else can check it**: it
 * type-checks either way, it lints clean either way, and at `z-50` the stacking falls back to DOM
 * order — which puts the link popover BEHIND the document it is editing, in a browser, silently.
 *
 * Like `rte-popovers.spec.ts` it takes no screenshots, so it adds no baselines and is immune to
 * platform font differences; it lives in `tests/visual/` only because that is where the Playwright
 * project is rooted.
 */

const URL = "/components/rich-text-editor";

/* Sections by the id `ExampleBlock` derives from its title (`playground/ui/anchor.tsx` `slugify`).
 * Scoped locators are what make "the Full screen button" unambiguous on a page carrying twenty-odd
 * editors — and now two of them carry that very button. */
const STORY = {
  /** The kitchen sink: `toolbar="full"`, so it has the fullscreen tool AND a popover tool to open
   *  from inside the overlay. */
  sink: "#playground",
  view: "#full-screen-the-editor-takes-the-viewport",
  /** The controlled story: entered from a button OUTSIDE the editor, with `toolbar="none"` inside it. */
  controlled: "#full-screen-driven-from-outside",
  measure: "#maxwidth-the-documents-measure",
} as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("jz-theme", "light");
      // The dev-only change tags shell out to `git status` per request; nothing here reads them and a
      // dirty tree is the normal state, so turn them off rather than pay for them.
      localStorage.setItem("jz-changed", "off");
    } catch {
      /* ignore */
    }
  });
  await page.goto(URL);
  await page.waitForLoadState("networkidle");
});

/** The shell in full screen — the one element wearing the mode's data hook. There is at most one,
 *  because the attribute is only written while the mode is on. */
const overlay = (page: Page) => page.locator("[data-fullscreen]");

async function enterFullscreen(page: Page, section: string) {
  await page.locator(section).getByRole("button", { name: "Full screen", exact: true }).click();
  await expect(overlay(page)).toBeVisible();
}

test("the shell fills the viewport, and Escape gives the page back", async ({ page }) => {
  const story = page.locator(STORY.view);
  await story.scrollIntoViewIfNeeded();

  const before = await story.getByRole("textbox").first().boundingBox();
  expect(before, "the story's editor did not render").not.toBeNull();

  await enterFullscreen(page, STORY.view);

  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  const box = await overlay(page).boundingBox();
  expect(box, "the overlay has no box").not.toBeNull();
  // Flush with all four edges. Exact, not approximate: `fixed inset-0` either resolves against the
  // viewport or it does not, and a value that is merely close would mean it resolved against a
  // positioned ancestor instead — which is the failure mode a `transform` anywhere up the tree
  // introduces, and it would leave the editor pinned inside a story card.
  expect(box?.x).toBe(0);
  expect(box?.y).toBe(0);
  expect(box?.width).toBe(viewport?.width);
  expect(box?.height).toBe(viewport?.height);

  // The page behind cannot scroll away underneath it.
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");

  await page.locator(STORY.view).getByRole("textbox").first().click();
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  // Back in the flow, at the size it was — and the page scrolls again.
  const after = await story.getByRole("textbox").first().boundingBox();
  expect(after?.width).toBeCloseTo(before?.width ?? 0, 0);
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});

/**
 * **The exit, from the one entry point that used to have none.**
 *
 * The controlled story enters from the caller's OWN button, which sits outside the editor and is
 * covered the instant the overlay opens. Focus stayed on it, the Escape listener was scoped to the
 * shell, and that story's editor is `toolbar="none"` — so there was no tool, no visible trigger and
 * no key: a full-screen overlay a keyboard user could not leave at all. Two fixes, both asserted
 * here: focus moves INTO the box on entry, and the listener is on `document`.
 */
test("entering from a caller's own button still leaves on Escape", async ({ page }) => {
  const story = page.locator(STORY.controlled);
  await story.scrollIntoViewIfNeeded();

  await story.getByRole("button", { name: "Write in full screen" }).click();
  await expect(overlay(page)).toBeVisible();

  // Focus is in the box, not stranded on the button the overlay just covered.
  const inside = await page.evaluate(() => {
    const shell = document.querySelector("[data-fullscreen]");
    return shell ? shell.contains(document.activeElement) : false;
  });
  expect(inside, "focus was left outside the overlay").toBe(true);

  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  // …and the caller's own state followed, because Escape reports through `onFullscreenChange` — the
  // exit no button of theirs can tell them about.
  await expect(story.getByRole("button", { name: "Write in full screen" })).toBeFocused();
});

test("Tab cannot reach the page behind the overlay", async ({ page }) => {
  await page.locator(STORY.view).scrollIntoViewIfNeeded();
  await enterFullscreen(page, STORY.view);

  // Six presses is well past the box's own control count, so anything reachable outside it shows up.
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    const escaped = await page.evaluate(() => {
      const shell = document.querySelector("[data-fullscreen]");
      const active = document.activeElement;
      if (!shell || !active || active === document.body) return null;
      // A portalled surface of the editor's own is not "outside" in the sense that matters — it is
      // the editor's output, and it is why the page behind is inerted per BRANCH rather than at the
      // body level (a body-level sweep would inert the popovers too).
      if (active.closest('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]')) return null;
      return shell.contains(active) ? null : `${active.tagName}[${active.textContent?.slice(0, 24) ?? ""}]`;
    });
    expect(escaped, "Tab left the overlay and landed on covered content").toBeNull();
  }
});

test("a portalled surface still paints ABOVE the overlay — the z-40 gap", async ({ page }) => {
  await page.locator(STORY.sink).scrollIntoViewIfNeeded();
  await enterFullscreen(page, STORY.sink);

  // The link popover, opened from inside the overlay. It is portalled to `document.body`, i.e. it is
  // a SIBLING of the shell rather than a descendant — which is exactly why the native Fullscreen API
  // could not be used, and why the z-index gap has to do the work instead.
  // Scoped to the story: the shell going `fixed` does not MOVE it in the DOM, so the sink's own
  // toolbar is still where it was — and "Link" is a name a dozen editors on this page carry.
  await page.locator(STORY.sink).getByRole("button", { name: "Link", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Link", exact: true });
  await expect(popup).toBeVisible();

  const box = await popup.boundingBox();
  expect(box, "the link popover has no box").not.toBeNull();
  // **Hit-testing, not `z-index` arithmetic.** Reading the computed `z-index` of both elements would
  // prove nothing: they are in different stacking contexts, and the question is which one the user's
  // pointer reaches. `elementFromPoint` at the popup's own centre answers that directly — at `z-50`
  // on the shell this returns the editor's own box instead, and the popover is invisible.
  const topmostIsPopup = await page.evaluate(
    ({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return el ? el.closest('[role="dialog"]') !== null : false;
    },
    { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: (box?.y ?? 0) + (box?.height ?? 0) / 2 }
  );
  expect(topmostIsPopup, "the fullscreen shell is painting over its own popover").toBe(true);
});

test("maxWidth caps the DOCUMENT and not the box around it", async ({ page }) => {
  const story = page.locator(STORY.measure);
  await story.scrollIntoViewIfNeeded();

  // Two editors, same copy: the second carries `maxWidth={640}`.
  const uncapped = story.getByRole("textbox").nth(0);
  const capped = story.getByRole("textbox").nth(1);
  await expect(capped).toBeVisible();

  const [loose, tight] = await Promise.all([uncapped.boundingBox(), capped.boundingBox()]);
  expect(loose?.width).toBeGreaterThan(640);
  expect(tight?.width).toBeCloseTo(640, 0);

  // …and the SCROLLER around it is still full width, which is the half that says the cap landed on
  // the document rather than on the box: cap the box and the padding, the drag gutter and the
  // scrollbar would centre with the text.
  const scroller = await capped.evaluate((el) => {
    const box = el.parentElement;
    return box ? box.getBoundingClientRect().width : 0;
  });
  expect(scroller).toBeGreaterThan(640);
  // Centred, not left-aligned — equal gutters inside the padded box.
  const offsets = await capped.evaluate((el) => {
    const parent = el.parentElement?.getBoundingClientRect();
    const own = el.getBoundingClientRect();
    return parent ? { left: own.left - parent.left, right: parent.right - own.right } : null;
  });
  expect(offsets?.left).toBeCloseTo(offsets?.right ?? 0, 0);
});
