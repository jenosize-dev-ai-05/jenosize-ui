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
  strip: "#the-table-strip-six-groups-no-toolbar",
  styled: "#a-table-that-is-not-bland-fill-stripes-alignment-width",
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
  // SUBSTRING by default, so a loose name would match a neighbouring surface — a caret that landed in
  // the wrong place would silently hand back something else.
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

test("the table op MENU fits, at both levels", async ({ page }) => {
  // Inside a table the tool opens a two-level `DropdownMenu` rather than the popover, and the Table
  // button IS its trigger — which is what names the popup, and what makes a submenu possible at all
  // (`TableMenu`'s header: an anchored menu registers no floating node id, so its first submenu reads
  // as a sibling and closes the whole menu).
  await editor(page, STORY.table).getByText("action", { exact: true }).click();
  await page.locator(STORY.table).getByRole("button", { name: "Table", exact: true }).click();

  /* Located by what it CONTAINS, not by a name — and that is a finding rather than a shortcut: the
     popup is `aria-labelledby` the Table button, whose own name is an `aria-label` on an icon-only
     control, and Chrome does not carry that through the reference (the menu is exposed with no name at
     all). True of every icon-only-triggered `<DropdownMenu>` in the library, not of this menu. */
  const menu = page.getByRole("menu").filter({ has: page.getByRole("menuitem", { name: "Delete table", exact: true }) });
  await expectNoSideScroll(menu);

  // Level 2 is a popup of its own, so it is measured on its own: a group whose ops are wider than the
  // parent gets its own box, and nothing above proves anything about it.
  //
  // **Opened from the KEYBOARD, and that is not a style choice.** A pointer press on a submenu row is
  // raced by Base UI's own hover-intent timing — under the suite's parallel workers the click landed
  // and no submenu appeared, while the same step passed every time the file ran alone. ArrowRight on a
  // focused branch is the one deterministic way in.
  //
  // **Focused explicitly, rather than arrowed to.** `ArrowDown` assumes the popup already holds focus
  // AND that the first row is the one it lands on — two things "visible" does not promise. Both were
  // true often enough to look deterministic and failed the moment this file shared workers with
  // another spec driving the same dev server: the keypress went to the document, nothing opened, and
  // the failure pointed at the assertion three lines below. Focusing the row states which branch is
  // being opened instead of counting rows to it, so adding a group above it cannot silently retarget
  // this test either — and two groups were added after it was written.
  const branch = menu.getByRole("menuitem", { name: "Insert row or column", exact: true });
  await expect(branch).toBeVisible();
  await branch.focus();
  await page.keyboard.press("ArrowRight");
  const submenu = page.getByRole("menu").filter({ has: page.getByRole("menuitem", { name: "Add row above", exact: true }) });
  await expectNoSideScroll(submenu);
});

test("the table STYLE submenu fits, and its clusters tick what the document says", async ({ page }) => {
  // The one level-1 branch not derived from `TABLE_OPS` — three radio clusters and a row that hands
  // over to another surface, so it is the widest level-2 popup the menu can open.
  await editor(page, STORY.styled).getByText("One workspace", { exact: false }).click();

  const strip = page.getByRole("dialog", { name: "Table controls", exact: true });
  await strip.getByRole("button", { name: "Table style", exact: true }).click();

  const menu = page.getByRole("menu").filter({ has: page.getByRole("menuitem", { name: "Cell fill", exact: true }) });
  await expectNoSideScroll(menu);

  // The ticks are read from the DOCUMENT, so this is also the proof that a stored `data-treatment`
  // reaches the surface — the story's table is seeded striped.
  await expect(menu.getByRole("menuitemradio", { name: "Striped", exact: true })).toHaveAttribute("aria-checked", "true");
  await expect(menu.getByRole("menuitemradio", { name: "Grid", exact: true })).toHaveAttribute("aria-checked", "false");

  // And that the fill row hands over rather than nesting a popover inside the menu — one surface at a
  // time is the whole reason it is routed through the host.
  await menu.getByRole("menuitem", { name: "Cell fill", exact: true }).click();
  const fill = page.getByRole("dialog", { name: "Cell fill", exact: true });
  await expectNoSideScroll(fill);
});

test("a style axis writes the document, and the paint follows", async ({ page }) => {
  // The end-to-end claim, in a real browser: press a member, the attribute lands, the stylesheet
  // repaints. jsdom can prove the first half and has no layout for the second.
  const box = editor(page, STORY.styled);
  await box.getByText("SSO, audit export", { exact: false }).click();

  const strip = page.getByRole("dialog", { name: "Table controls", exact: true });
  await strip.getByRole("button", { name: "Table style", exact: true }).click();
  const menu = page.getByRole("menu").filter({ has: page.getByRole("menuitem", { name: "Cell fill", exact: true }) });
  await menu.getByRole("menuitemradio", { name: "Plain", exact: true }).click();

  const table = box.locator("table").first();
  await expect(table).toHaveAttribute("data-treatment", "plain");
  // `plain` drops every cell rule — the axis's whole visible claim, and the half a DOM assertion
  // alone would miss.
  const width = await table
    .locator("td")
    .first()
    .evaluate((cell) => globalThis.getComputedStyle(cell).borderTopWidth);
  expect(width).toBe("0px");
});

test("the table strip fits its popup", async ({ page }) => {
  // Four group triggers plus a delete, and no toolbar. It was the widest surface the editor put on
  // screen when it was eleven flat buttons, which is why it is the one that wraps.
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
