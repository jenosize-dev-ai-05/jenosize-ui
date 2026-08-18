import { test, expect, type Locator, type Page } from "@playwright/test";

/**
 * Tier 3 — **no RichTextEditor surface may overflow its own popup**, measured in a real browser.
 *
 * The defect this exists for: the table tool's insert grid put two `NumberInput`s in one flex row
 * with no width on either. A Field control fills its column, and under the popup's `w-max` sizing
 * "fill" means each field contributes its INTRINSIC width — a bare number input carries no `size`
 * attribute, so the UA default (`size=20`) sizes it off the font rather than off the column. The pair
 * asked for 446px inside a body 289px across, and 158px of the second field was simply CUT OFF (that
 * is this spec's own measurement, taken by reverting the fix and watching it fail): a panel body is a
 * `ScrollView` with the default `axis="vertical"`, so the horizontal overflow scrolls with no bar to
 * say so. Nothing announced it, no gate caught it, and the fields looked fine until you counted them.
 *
 * **jsdom cannot answer this and never will** — it implements no layout, so `scrollWidth` and
 * `clientWidth` are both `0` there and every assertion below would pass against a broken popup. That
 * is the whole reason this is a Playwright spec rather than a unit test.
 *
 * Like `dropzone-drop.spec.ts` it takes NO screenshots, so it adds no baselines and is immune to
 * platform font differences — it lives in `tests/visual/` only because that is where the Playwright
 * project is rooted.
 *
 * What it does NOT prove: that a popup stays inside the VIEWPORT. That is Base UI's collision
 * handling (flip/shift), a different mechanism with a different failure, and it is not what broke.
 */

const URL = "/components/rich-text-editor";

/* The story sections, by the id `ExampleBlock` derives from its title (`playground/ui/anchor.tsx`
 * `slugify`). Scoping every locator to one section is what makes "the Table button" unambiguous on a
 * page carrying twenty-odd editors — and each of these stories scopes its toolbar to the tool under
 * discussion, so the button is the only one in its strip. */
const STORY = {
  colour: "#textcolor-highlight-a-name-first-a-value-on-purpose",
  link: "#link-the-url-popover",
  image: "#image-url-and-alt-text",
  table: "#table-one-tool-two-surfaces",
  strip: "#the-table-strip-eleven-ops-no-toolbar",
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

/**
 * The assertion itself: nothing inside this popup scrolls sideways.
 *
 * **Two boxes are measured, and one of them is not enough.** The popup owns the edge and the cap
 * (`w-max max-w-*`); the body inside it is a scroll viewport (`data-scroll-viewport`, the stable name
 * `src/lib/scroll-area.tsx` publishes for exactly this kind of reach). An overflowing child registers
 * on whichever of the two actually clips it — the viewport in a padded surface, the popup itself in a
 * `padding="none"` strip — so both are read and the worst one is reported.
 *
 * The 1px slack is for sub-pixel geometry: `scrollWidth`/`clientWidth` are integers, so a box whose
 * content lands on a fractional boundary can report one more than the other while clipping nothing.
 * A real overflow here was 158px, not 1.
 */
async function expectNoSideScroll(popup: Locator) {
  await expect(popup).toBeVisible();

  const boxes = await popup.evaluate((el) => {
    const nodes: Element[] = [el, ...el.querySelectorAll("[data-scroll-viewport]")];
    return nodes.map((node, index) => ({
      what: index === 0 ? "popup" : `scroll viewport ${index}`,
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth,
    }));
  });

  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    expect(box.scrollWidth, `${box.what} overflows by ${box.scrollWidth - box.clientWidth}px`).toBeLessThanOrEqual(box.clientWidth + 1);
  }
}

/** A story's editable region. `RichTextEditor`'s `label` names it, and each story passes its own. */
function editor(page: Page, section: string) {
  return page.locator(section).getByRole("textbox").first();
}

/** Open a tool's surface from the story's own toolbar, and hand back the popup. */
async function openTool(page: Page, section: string, tool: string, popupName: string) {
  await page.locator(section).getByRole("button", { name: tool, exact: true }).click();
  // `exact`, and it is load-bearing: Playwright matches an accessible name as a case-insensitive
  // SUBSTRING by default, so "Table" also matches the op list's "Edit table" — i.e. a caret that
  // landed in the wrong place would silently hand back the other state of the same surface.
  const popup = page.getByRole("dialog", { name: popupName, exact: true });
  await expect(popup).toBeVisible();
  return popup;
}

test("the table insert grid fits its popover", async ({ page }) => {
  // The caret has to be OUTSIDE the table for the insert state — the story seeds a table followed by
  // a paragraph for exactly this.
  await editor(page, STORY.table).getByText("Put the caret in a cell").click();

  const popup = await openTool(page, STORY.table, "Table", "Table");

  // Both fields are actually there — an overflow assertion alone would also pass on a popup that had
  // quietly lost one. (A Base UI number field is a plain `<input>`, so it is a textbox, not a
  // spinbutton.)
  await expect(popup.getByLabel("Rows")).toBeVisible();
  await expect(popup.getByLabel("Columns")).toBeVisible();
  await expectNoSideScroll(popup);
});

test("the table op list fits its popover", async ({ page }) => {
  await editor(page, STORY.table).getByText("action", { exact: true }).click();

  const popup = await openTool(page, STORY.table, "Table", "Edit table");
  await expectNoSideScroll(popup);
});

test("the table strip fits its popup", async ({ page }) => {
  // Eleven ops and no toolbar: the strip is the widest surface the editor puts on screen, which is
  // why it is the one that already wraps.
  await editor(page, STORY.strip).getByText("md", { exact: true }).click();

  const popup = page.getByRole("dialog", { name: "Table controls", exact: true });
  await expectNoSideScroll(popup);
});

test("the link popover fits", async ({ page }) => {
  await editor(page, STORY.link).click();
  const popup = await openTool(page, STORY.link, "Link", "Link");
  await expectNoSideScroll(popup);
});

test("the image popover fits", async ({ page }) => {
  await editor(page, STORY.image).click();
  const popup = await openTool(page, STORY.image, "Image", "Image");
  await expectNoSideScroll(popup);
});

test("the colour grid fits", async ({ page }) => {
  await editor(page, STORY.colour).click();
  const popup = await openTool(page, STORY.colour, "Text colour", "Text colour");
  await expectNoSideScroll(popup);
});
