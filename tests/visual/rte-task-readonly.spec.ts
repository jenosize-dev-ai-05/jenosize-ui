import { test, expect, type Locator, type Page } from "@playwright/test";

/**
 * A task checkbox must be **inert outside an editable document**, measured in a real browser.
 *
 * The defect this exists for: at the pinned `@tiptap/extension-list` 3.30.1, `TaskItem` never sets
 * `checkbox.disabled` — its node view only REVERTS the box on `change` when the editor is not
 * editable. `<RichTextEditor readOnly>` therefore flickers, and `<RichTextContent>` — which is
 * `dangerouslySetInnerHTML` with no JavaScript, and is the path a published page takes — has nothing
 * to revert with at all: the box sticks ticked while `data-checked` stays put, so the strikethrough
 * never follows and the checklist lies. The fix is a `pointer-events` switch in `@utility jz-prose`,
 * defaulting to inert and keyed back on by the editable document's `contenteditable="true"`.
 *
 * **jsdom cannot answer this**: no layout, no hit-testing, and no Tailwind — every assertion below
 * would pass against a broken page there. Hence Playwright.
 *
 * **The switch is on the `<label>`, not the `<input>`, and the third test is what proves that
 * matters**: a label activates the control it wraps, so a click that lands on the label ticks the box
 * even when the input itself takes no pointer events. Stopping at the input would leave the whole
 * defect intact and this spec green.
 *
 * Like `dropzone-drop.spec.ts` and `rte-popovers.spec.ts` it takes NO screenshots, so it adds no
 * baselines and is immune to platform font differences — it is in `tests/visual/` only because that
 * is where the Playwright project is rooted.
 */

const URL = "/components/rich-text-editor";

/* The story sections, by the id `ExampleBlock` derives from its title (`playground/ui/anchor.tsx`
 * `slugify`). Scoping every locator to one section is what makes "the task checkbox" unambiguous on a
 * page carrying twenty-odd editors. */
const STORY = {
  editable: "#tasklist-checkboxes-that-live-in-the-document",
  readOnly: "#readonly-the-same-document-not-editable",
  /* That story is a CMS editor beside its published page, so the section id alone is ambiguous — and
   * the ambiguity reads as a PASSING renderer, because `.first()` lands on the live editor, whose box
   * ticks correctly. The published half is the prose root with no ProseMirror inside it. */
  renderer: "#author-here-display-there .jz-prose:not(:has(.ProseMirror))",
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
 * The first UNCHECKED task item inside a story, and the checkbox it owns.
 *
 * Resolved to a POSITION and not to `li[data-checked="false"]`, which is the version that breaks the
 * moment a test succeeds: a locator re-queries on every use, so the instant the editable box ticks,
 * "the first unchecked item" becomes the NEXT one — and the assertion that it is now checked reads a
 * different element and fails. The index is taken once, before anything is clicked.
 *
 * Matched through the LIST's `data-type`, never the item's: the live node view builds the `<li>` by
 * hand and sets only `dataset.checked` on it, so `li[data-type="taskItem"]` — which the static
 * `renderHTML` does emit — would find nothing inside a running editor.
 */
async function firstUnchecked(page: Page, story: string): Promise<{ item: Locator; box: Locator }> {
  const items = page.locator(`${story} ul[data-type="taskList"] li`);
  await expect(items.first()).toBeVisible();

  const index = await items.evaluateAll((els) => els.findIndex((el) => (el as HTMLElement).dataset.checked === "false"));
  expect(index, "the story renders no unchecked task item").toBeGreaterThanOrEqual(0);

  const item = items.nth(index);
  // Direct child: `nested: true` means an item can own a whole task list, and a descendant match would
  // pick up the sub-items' boxes too.
  return { item, box: item.locator('> label > input[type="checkbox"]') };
}

/**
 * What the browser says is under the centre of the checkbox — its OWN hit test, which is the thing
 * that decides whether any click can reach the control.
 *
 * This is the primary assertion rather than a synthesised click, and that is a finding rather than a
 * preference: neither `page.mouse.click()` at the element's coordinates nor `locator.click({ force:
 * true })` activates this checkbox even in the EDITABLE story where it demonstrably works by hand —
 * measured, both leave it unchecked. Either would therefore have "proved" the two inert cases while
 * proving nothing at all. `elementFromPoint` cannot fail that way, because it is not simulating
 * anything.
 *
 * `block: "center"` keeps the row clear of the page's two stacked sticky bars; without it a hit test
 * near the top of the viewport answers about the nav.
 */
async function hitTargetAt(page: Page, target: Locator): Promise<string> {
  await target.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const box = await target.boundingBox();
  expect(box, "the checkbox has no layout box — the story did not render a task list").not.toBeNull();

  return page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName.toLowerCase() ?? "", [box!.x + box!.width / 2, box!.y + box!.height / 2]);
}

/** Playwright's actionability check refuses an element that does not receive pointer events, so a real
 *  `click()` REJECTING is the second half of the proof — the hit test says the control is unreachable,
 *  and the thing that drives a real click agrees. A short timeout because the pass is the rejection. */
async function clickIsRefused(box: Locator): Promise<boolean> {
  return box
    .click({ timeout: 2000 })
    .then(() => false)
    .catch(() => true);
}

test("readOnly — a task checkbox cannot be reached", async ({ page }) => {
  const { item, box } = await firstUnchecked(page, STORY.readOnly);
  await expect(box).toHaveCount(1);

  // The `<li>`, not the `<label>` or the `<input>`: both are out of the hit test, which is the
  // mechanism itself and not a side effect of it.
  expect(await hitTargetAt(page, box)).toBe("li");
  expect(await clickIsRefused(box), "the click went through").toBe(true);

  // Both halves matter: the INPUT is what a reader sees move, and `data-checked` is what the
  // strikethrough and the stored document are driven from. A pass on one and a fail on the other is
  // exactly the desync this rule exists to prevent.
  await expect(box).not.toBeChecked();
  await expect(item).toHaveAttribute("data-checked", "false");
});

test("the renderer — a published checklist cannot be ticked", async ({ page }) => {
  const { item, box } = await firstUnchecked(page, STORY.renderer);
  await expect(box).toHaveCount(1);

  // This is the case that used to STICK: no editor, so nothing here could revert a tick.
  expect(await hitTargetAt(page, box)).toBe("li");
  expect(await clickIsRefused(box), "the click went through").toBe(true);

  await expect(box).not.toBeChecked();
  await expect(item).toHaveAttribute("data-checked", "false");
});

test("the editable document still ticks — the override is not a blanket ban", async ({ page }) => {
  const { item, box } = await firstUnchecked(page, STORY.editable);
  await expect(box).toHaveCount(1);

  // Here the box IS the hit target — the same probe, the opposite answer.
  expect(await hitTargetAt(page, box)).toBe("input");
  await box.click();

  // The regression guard on `[contenteditable="true"]`. Without it the fix would silently disable the
  // editor's OWN checkbox and the two tests above would still pass.
  await expect(box).toBeChecked();
  await expect(item).toHaveAttribute("data-checked", "true");
});
