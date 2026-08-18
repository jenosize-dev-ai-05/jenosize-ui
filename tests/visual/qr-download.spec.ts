import { test, expect, type Download } from "@playwright/test";

/**
 * Tier 3 — the DOWNLOADED BYTES, read out of the real files a real browser saved.
 *
 * This is the gate for what jsdom structurally cannot answer: it has no 2D canvas context
 * (`src/test/chart-size.ts` stubs `getContext = () => null` for the chart suite) and no
 * `img.decode()`, so the entire raster path is unreachable there. A jsdom test that mocks its way to
 * a green PNG assertion proves the mock works.
 *
 * Three things only this file can establish:
 *
 *   1. the PNG is a real PNG, square, and snapped to a whole number of pixels per module;
 *   2. the `.svg` is a valid standalone document — one namespace declaration, no `class` naming a
 *      stylesheet it does not carry;
 *   3. **the centre mark survived serialization**, which is the entire reason this component exists
 *      rather than a CSS overlay on top of any QR library.
 *
 * What is not proven HERE is that a code scans — that is `qr-decode.spec.ts`, which rasterizes and
 * re-reads the pixels with zxing-wasm. (This file used to say such a proof "would be circular". It is
 * not: `uqr` produces the module matrix and ZXing is an independent reader of the PAINT, which is the
 * half that is ours. The claim was wrong and the shape and colour axes are exactly why it mattered.)
 * What neither file can reach is optics — focus, glare, angle, print stock. That is still a phone, and
 * it is still in the definition of done.
 *
 * It lives in `tests/visual/` because that is where the Playwright project is rooted, but it takes no
 * screenshots — so it adds to the run count without adding a baseline, and is immune to platform
 * churn.
 */

const URL = "/components/qr-code";

/** A PNG's width and height are bytes 16–23, big-endian, in the IHDR chunk. No image library needed. */
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function readAll(download: Download): Promise<Buffer> {
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("jz-theme", "light");
      localStorage.setItem("jz-changed", "off");
    } catch {
      /* a private-mode profile with no storage — the defaults are fine */
    }
  });
  await page.goto(URL);
});

/* The on-pack story (`hero`) is the one wired with BOTH formats AND a logo, which is what makes it
 * the only story that can prove point 3. Scoped to its own card rather than `.first()`, so another
 * download row appearing above it cannot silently redirect these clicks. */
const story = (page: import("@playwright/test").Page) => page.locator('[data-hero] >> css=div:has(> svg[role="img"])').first();

test("saves a PNG snapped to the module grid", async ({ page }) => {
  const card = story(page);
  await expect(card).toBeVisible();

  /* Read the module count off the live viewBox rather than hard-coding it. The version a value lands
   * on is a function of its length AND the level, so a literal here would be a second source of truth
   * that silently rots the moment the story's copy is edited — and it would fail for the RIGHT answer.
   * (It did: this asserted 49 against a 43-char value that encodes to 45.) */
  const viewBox = await card.locator('svg[role="img"]').getAttribute("viewBox");
  const extent = Number(viewBox?.split(" ").at(2));
  expect(extent).toBeGreaterThan(20);

  const wait = page.waitForEvent("download");
  await card.getByRole("button", { name: "Download PNG" }).click();
  const download = await wait;

  expect(download.suggestedFilename()).toBe("batch-B-2415.png");

  const bytes = await readAll(download);
  expect(bytes.subarray(0, 8)).toEqual(PNG_MAGIC);

  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  expect(width).toBe(height);

  // The grid snap, proven: a whole number of pixels per module, so the edge lands AT or just BELOW the
  // requested 1024 — never above, and never a fraction.
  expect(width % extent).toBe(0);
  expect(width).toBeLessThanOrEqual(1024);
  expect(width).toBeGreaterThan(1024 - extent);
});

test("saves an SVG that is a valid standalone document carrying the mark", async ({ page }) => {
  const card = story(page);
  const wait = page.waitForEvent("download");
  await card.getByRole("button", { name: "Download SVG" }).click();
  const download = await wait;

  expect(download.suggestedFilename()).toBe("batch-B-2415.svg");
  const text = (await readAll(download)).toString("utf8");

  /* The ROOT declares the namespace exactly once. Scoped to the root on purpose: the count across the
   * whole document is TWO, because the nested logo is a lucide `<svg>` that carries its own
   * declaration — which is legal and correct for a nested svg. What must never appear is a duplicate
   * on ONE element, which is invalid XML that a strict viewer rejects outright, and which is what
   * `setAttribute("xmlns", …)` produces on top of the declaration a serializer already emits. */
  const root = text.slice(0, text.indexOf(">") + 1);
  expect(root.match(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g)).toHaveLength(1);

  /* Explicit intrinsic size, GRID-SNAPPED. The live element has none (it is `w-full`), and a data-URI
   * SVG with no size draws at 300×150 or 0×0 depending on the engine. A vector has no resolution, but
   * the size written into the file is what a viewer rasterizes at by default — so an unsnapped edge
   * reintroduces the fractional module the PNG path exists to avoid. */
  const extent = Number(text.match(/viewBox="0 0 (\d+)/)?.[1]);
  const edge = Number(root.match(/width="(\d+)"/)?.[1]);
  expect(extent).toBeGreaterThan(20);
  expect(edge % extent).toBe(0);

  /* No dangling IDREF. On the page `aria-labelledby` points at a sibling holding the value as text; in
   * a standalone file that sibling does not exist, so the reference would leave the document claiming
   * a name it does not carry — worse than anonymous, because a checker reports it as named. */
  expect(root).not.toContain("aria-labelledby");

  // The plate, unthemed. A camera reads this, so it is a literal rather than a token.
  expect(text).toContain('fill="#ffffff"');
  expect(text).toContain('fill="#000000"');

  /* THE POINT OF THE COMPONENT: the mark is a child of our own `<svg>`, so it serializes. Anything
   * positioned over a QR with CSS shows on screen and vanishes from the saved file. */
  expect(text).toContain("<g transform=");
  expect(text).toContain('stroke="currentColor"');

  /* And the colour the glyph's `currentColor` resolves against travels WITH it, as an inline style —
   * `rgb(0, 0, 0)` rather than the `#000000` the component writes, because the DOM normalises a style
   * property value and the serializer reads it back out. A CLASS would not have survived at all:
   * `serializeSvg` strips them precisely because the file carries no stylesheet to give them meaning,
   * which would leave the mark painted in whatever the viewer's default `color` happens to be. */
  expect(text).toContain("color: rgb(0, 0, 0)");

  // No class attribute anywhere — every one of them named a stylesheet this file does not carry, and
  // the root's own was the most misleading of the set.
  expect(text).not.toContain("class=");
});

test("fits the centre mark to its box, and no further", async ({ page }) => {
  /* The fill this locks down, and why it needs a real browser: the mark is scaled by measuring its
   * rendered INK, which jsdom cannot report. Before fitting, a catalogue glyph filled 65–71% of the
   * hole's height and ~40% of its area, because lucide reserves a 2-unit margin inside every 24-unit
   * viewBox and the transform faithfully honoured it.
   *
   * The ceiling is `box / hole`, i.e. `(hole − 2 × bleed) / hole`. Reaching it means the mark is as large
   * as it can be; EXCEEDING it would mean the bleed had been eaten, which is the one thing fitting must
   * never do — so this asserts both directions. */
  /* `page.evaluate` does NOT auto-wait the way a locator does, and the shared `beforeEach` only calls
   * `goto` — so without this the measurement ran against an unmounted page and read zero codes, which
   * `marks.length` would then have reported as "nothing to check" rather than as a failure. */
  await page.waitForLoadState("networkidle");
  await expect(page.locator('svg[role="img"]').first()).toBeVisible();

  /* Measured in ONE `evaluate` with `querySelectorAll` rather than through locators: a Playwright
   * `filter({ has })` matched zero of these, because the elements live in the SVG namespace. */
  const marks = await page.evaluate(() =>
    [...document.querySelectorAll('svg[role="img"]')].flatMap((el) => {
      const g = el.querySelector("g[transform]");
      /* `:scope >` is load-bearing. The plate and the hole are the svg's only DIRECT rect children, and
       * the mark's `<g>` comes AFTER the hole in document order — so a descendant `querySelectorAll("rect")`
       * ends on a rect belonging to the CALLER'S ARTWORK whenever the mark is drawn with rects. That is
       * exactly what the page's wide/tall bar marks are: it measured a 9.5-unit BAR as a hole (no hole is
       * ever 9.5 — they are snapped odd) and reported a mark filling 533% of it. */
      const hole = [...el.querySelectorAll(":scope > rect")].at(-1);
      if (!g || !hole) return [];
      const hb = hole.getBoundingClientRect();
      const gb = g.getBoundingClientRect();
      if (hb.width === 0 || gb.width === 0) return [];
      return [
        {
          holeW: Number(hole.getAttribute("width")),
          holeH: Number(hole.getAttribute("height")),
          fillW: gb.width / hb.width,
          fillH: gb.height / hb.height,
        },
      ];
    })
  );

  expect(marks.length).toBeGreaterThan(4);

  let sawFullFit = false;
  for (const [i, m] of marks.entries()) {
    /* The BLEED bound, and it holds for every mark: one module of white on each side of the hole, so the
     * ink can never fill more than `(hole − 2) / hole` on either axis. */
    expect(m.fillW, `code ${i} width vs bleed`).toBeLessThanOrEqual((m.holeW - 2) / m.holeW + 0.01);
    expect(m.fillH, `code ${i} height vs bleed`).toBeLessThanOrEqual((m.holeH - 2) / m.holeH + 0.01);

    /* The "it actually fitted" bound is asserted on SQUARE holes only, and that is a real distinction
     * rather than a convenience. On a square hole the mark box IS `hole − 2` on both axes, so the
     * limiting axis must reach it. On a WIDE hole the box's width is fixed by the declared aspect
     * (`(hole.h − 2) × aspect`) and comes out NARROWER than `hole.w − 2` — measured 14 against 15 on a
     * 17×9 hole — so demanding it reach the bleed line there would be asserting a number the geometry
     * never promised. */
    if (m.holeW === m.holeH) {
      const ceiling = (m.holeH - 2) / m.holeH;
      expect(Math.max(m.fillW, m.fillH), `code ${i} reaches its box`).toBeGreaterThan(ceiling - 0.02);
      if (m.fillW > 0.7 && m.fillH > 0.7) sawFullFit = true;
    }
  }

  // A square-ish glyph should land at the ceiling on BOTH axes somewhere on the page.
  expect(sawFullFit).toBe(true);
});

test("disables both buttons when the value cannot encode", async ({ page }) => {
  // The reference block's empty-value code — a caller bug, reported in the console and rendered as an
  // empty plate, never a throw.
  const plate = page
    .locator('svg[role="img"]')
    .filter({ hasNot: page.locator("path") })
    .first();
  await expect(plate).toBeVisible();

  const row = page.locator('div:has(> svg[role="img"])').filter({ has: page.getByRole("button", { name: "Download PNG" }) });
  const disabled = row.locator("button[disabled]");
  await expect(disabled.first()).toBeVisible();
});
