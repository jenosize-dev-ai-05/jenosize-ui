import { test, expect, type Page } from "@playwright/test";

/**
 * Tier 3 — the drop gestures, driven by a **real browser**.
 *
 * This is the gate for what jsdom structurally cannot answer, because jsdom implements neither
 * `DataTransfer` nor `DataTransferItem.webkitGetAsEntry()`:
 *
 *   1. a REAL drop of real files actually reaches `onFilesChange`, and the rules re-run on arrival;
 *   2. which of `readDropContents`'s two paths a synthetic drop actually takes — measured, and the
 *      answer is the `dataTransfer.files` FALLBACK, not the entries API (see that test);
 *   3. the drag-over ring survives the pointer crossing a child, and a drop resets the counter;
 *   4. a click anywhere on the box opens the picker, because the whole surface is the target.
 *
 * **What is NOT proven here, and cannot be:** a real FOLDER drop. A directory entry only exists for
 * an OS-level drag out of a file manager — `DataTransfer.items.add()` takes a `File` and nothing
 * else, and Chromium answers `webkitGetAsEntry()` with `null` for anything a script built. So no
 * harness of any kind can synthesise one. The traversal is covered by the fake tree injected through
 * the internal `_readEntry` seam in `src/components/dropzone/Dropzone.test.tsx`; the rest is manual.
 *
 * The jsdom suite synthesises a `dataTransfer` object, so it can only prove the WIRING. This proves
 * the platform path.
 *
 * It lives in `tests/visual/` because that is where the Playwright project is rooted, but it takes
 * no screenshots — so it is immune to baseline churn and runs on any platform.
 */

const URL = "/#/components/dropzone";

/** The kitchen-sink playground's zone — the first one on the page, and the only one wired to a list. */
async function zone(page: Page) {
  const surface = page.getByRole("button", { name: /click to upload/i }).first();
  await surface.scrollIntoViewIfNeeded();
  await expect(surface).toBeVisible();
  return surface;
}

/**
 * Build a `DataTransfer` inside the page and drop it on the zone.
 *
 * `dispatchEvent` with a hand-built `DragEvent` is the only way to synthesise a drop that carries
 * files: Playwright's `dragTo` moves the mouse, and the OS file payload is not something a mouse
 * gesture can invent. `dataTransfer.items.add(new File(…))` is what makes the entries API light up —
 * Chromium derives `webkitGetAsEntry()` from the items list, which is exactly the path we want.
 */
async function dropFiles(page: Page, files: { name: string; type: string; body: string }[]) {
  const handle = await page.evaluateHandle((list) => {
    const dt = new DataTransfer();
    for (const f of list) dt.items.add(new File([f.body], f.name, { type: f.type }));
    return dt;
  }, files);

  const surface = await zone(page);
  await surface.dispatchEvent("dragenter", { dataTransfer: handle });
  await surface.dispatchEvent("dragover", { dataTransfer: handle });
  await surface.dispatchEvent("drop", { dataTransfer: handle });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("jz-theme", "light");
    } catch {
      /* ignore */
    }
  });
  await page.goto(URL);
  await page.waitForLoadState("networkidle");
});

test("a real drop of one file adds its row", async ({ page }) => {
  await dropFiles(page, [{ name: "zz-probe.pdf", type: "application/pdf", body: "hello" }]);

  const row = page.getByRole("listitem").filter({ hasText: "zz-probe.pdf" });
  await expect(row).toHaveCount(1);
  // The glyph read the MIME and coloured its chip from the ONE tone table.
  await expect(row.getByText("pdf", { exact: true })).toBeVisible();
});

test("a real drop re-checks `accept`, because a drop bypasses the picker dialog", async ({ page }) => {
  // The playground's zone ships `accept=".pdf,image/*"`, so an .exe must be refused — and refused
  // through the field's own error, which is what the page wires `onReject` to.
  await dropFiles(page, [{ name: "zz-probe.exe", type: "application/x-msdownload", body: "nope" }]);

  await expect(page.getByText(/zz-probe\.exe was refused — type\./)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "zz-probe.exe" })).toHaveCount(0);
});

test("a SYNTHETIC transfer has the entries API but no entries — which is why the walk is untestable", async ({ page }) => {
  // Measured, not assumed. `readDropContents` has two paths: the entries API, and a
  // `dataTransfer.files` fallback for engines without it. It turns out a synthesised `DataTransfer`
  // takes the FALLBACK in a real Chromium too — the method is present, but it answers `null`,
  // because Chromium only populates a filesystem entry for a genuine OS-level drag.
  //
  // Two consequences, and both are the reason this test exists rather than a folder-drop one:
  //   · every drop test above (and every unit test) exercises the FALLBACK, so that path is the
  //     well-covered one — which is the opposite of what "it's just a fallback" suggests;
  //   · no harness can synthesise a directory entry at all, so the walk is covered by the fake tree
  //     injected through `_readEntry` in the unit suite, and by hand. Nothing else can reach it.
  const probe = await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(["x"], "x.pdf", { type: "application/pdf" }));
    const item = dt.items[0] as DataTransferItem & { webkitGetAsEntry?: () => { isFile: boolean } | null };
    return { hasApi: typeof item.webkitGetAsEntry === "function", entry: item.webkitGetAsEntry?.() ?? null };
  });

  expect(probe.hasApi).toBe(true);
  expect(probe.entry).toBeNull();
});

test("a mixed drop lands the good files and refuses the rest, in one gesture", async ({ page }) => {
  await dropFiles(page, [
    { name: "zz-a.pdf", type: "application/pdf", body: "a" },
    { name: "zz-b.exe", type: "application/x-msdownload", body: "b" },
    { name: "zz-c.png", type: "image/png", body: "c" },
  ]);

  await expect(page.getByRole("listitem").filter({ hasText: "zz-a.pdf" })).toHaveCount(1);
  await expect(page.getByRole("listitem").filter({ hasText: "zz-c.png" })).toHaveCount(1);
  await expect(page.getByRole("listitem").filter({ hasText: "zz-b.exe" })).toHaveCount(0);
  await expect(page.getByText(/zz-b\.exe was refused — type\./)).toBeVisible();
});

test("the drag ring survives the pointer crossing onto a CHILD, and clears on leave", async ({ page }) => {
  const surface = await zone(page);
  const handle = await page.evaluateHandle(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(["x"], "x.pdf", { type: "application/pdf" }));
    return dt;
  });

  await surface.dispatchEvent("dragenter", { dataTransfer: handle });
  await expect(surface).toHaveAttribute("data-dragging", "");

  // The hero tile and the text block are the two children a real pointer crosses on its way in.
  // `dragleave` fires on the ROOT for each of them, and a naive boolean would clear the ring here —
  // which is the bug the reference ships and hides by having almost no children.
  const child = surface.locator("> span").first();
  await child.dispatchEvent("dragenter", { dataTransfer: handle });
  await surface.dispatchEvent("dragleave", { dataTransfer: handle });
  await expect(surface).toHaveAttribute("data-dragging", "");

  await child.dispatchEvent("dragleave", { dataTransfer: handle });
  await expect(surface).not.toHaveAttribute("data-dragging", "");
});

test("a drop resets the depth counter however unbalanced the enters were", async ({ page }) => {
  const surface = await zone(page);
  const handle = await page.evaluateHandle(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(["x"], "x.pdf", { type: "application/pdf" }));
    return dt;
  });

  await surface.dispatchEvent("dragenter", { dataTransfer: handle });
  await surface.dispatchEvent("dragenter", { dataTransfer: handle });
  await surface.dispatchEvent("dragenter", { dataTransfer: handle });
  await expect(surface).toHaveAttribute("data-dragging", "");

  await surface.dispatchEvent("drop", { dataTransfer: handle });
  await expect(surface).not.toHaveAttribute("data-dragging", "");
});

test("clicking the surface opens the OS picker — the whole box is the target", async ({ page }) => {
  // The reference's target is a ~100px text link inside a ~400px box. Ours is the box, so a click
  // anywhere on it must reach the hidden input. `filechooser` is how Playwright observes that.
  const surface = await zone(page);
  const chooser = page.waitForEvent("filechooser");
  await surface.click({ position: { x: 20, y: 20 } });
  expect(await chooser).toBeTruthy();
});

/* ── The tray's other two chip kinds ────────────────────────────────────────
 * A chip PRESS drops without a gesture (that is why each one is a real `<button>`), so these need
 * no synthetic drag. What they guard is the demo device itself: a bundle really does ride ONE
 * transfer, and the folder chip really does reach the directory branch.
 *
 * The folder is still not the PLATFORM path — nothing can be, per the measurement above. It goes
 * through the page's `_readEntry={mockEntryReader}`, so what these prove is `readDropContents`'s
 * walk (paging, nesting, the `directory` rejection) against a real browser rather than jsdom. */

const chip = (page: Page, label: RegExp) => page.getByRole("button", { name: label }).first();

test("the STACK chip drops three files in ONE gesture", async ({ page }) => {
  await chip(page, /^Drop 3 files/).click();

  // maxFiles is 5 against the two rows the sink starts with, so all three fit exactly — a fourth
  // would report as `count`, which is the sink's own demo of that rule.
  for (const name of ["receipt-jan.pdf", "receipt-feb.pdf", "receipt-mar.pdf"]) {
    await expect(page.getByRole("listitem").filter({ hasText: name })).toHaveCount(1);
  }
});

test("a dropped FOLDER is refused, not silently swallowed, while `acceptDirectory` is off", async ({ page }) => {
  await chip(page, /^Drop the folder invoices/).click();

  await expect(page.getByText(/invoices was refused — directory\./)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "invoices" })).toHaveCount(0);
});

test("`acceptDirectory` walks the folder, nested levels included", async ({ page }) => {
  await page.getByRole("switch", { name: "acceptDirectory" }).first().click();
  await chip(page, /^Drop the folder invoices/).click();

  // The third one lives in `invoices/archive/`, so its arrival is the whole proof that the walk
  // recurses rather than reading one level and stopping.
  for (const name of ["2025-11.pdf", "2025-12.pdf", "2024-summary.pdf"]) {
    await expect(page.getByRole("listitem").filter({ hasText: name })).toHaveCount(1);
  }
});
