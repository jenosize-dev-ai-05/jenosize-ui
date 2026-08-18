import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { test, expect } from "@playwright/test";
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";

import { buildQrGeometry, centredHole, markBox, shapeRenderingFor } from "../../src/components/qr-code/encode";
import { qrToSvgString } from "../../src/components/qr-code/to-file";

import type { QrEcc, QrEyeShape, QrLogoShape, QrLogoSize, QrModuleShape } from "../../src/components/qr-code/encode";

/**
 * Tier 4 — the codes are DECODED, from real rasterized pixels, by a decoder that is not ours.
 *
 * Every other proof in this repo is about geometry: that the right modules are dark, that the hole is
 * where the arithmetic says. None of them can answer the only question a QR actually has to answer —
 * and `color` / `modules` / `eyes` are precisely a trade of scan margin for decoration, so a code here
 * can be geometrically perfect and still fail to be found or binarised.
 *
 * **This is not circular**, and the distinction matters because this file's sibling used to say a
 * decoder could only ever be. `uqr` produces the module matrix; **zxing-wasm** is the reference
 * implementation of the other half — the one phones approximate — and it re-reads PIXELS a browser
 * painted. What it therefore tests is the half that is entirely ours: the paint.
 *
 * It earned its place immediately. `eyes="square"` combined with a shaped `modules` failed **all
 * twelve** of its combinations here, at every level and every colour, because a finder left in the
 * module loop gets built out of dots and stops producing the 1:1:3:1:1 run a detector scans for. That
 * is the measurement behind `drawEyes` in `encode.ts`, and it was invisible to every other gate.
 *
 * **zxing-wasm rather than jsQR**, after trying both: jsQR whites out any 8×8 block whose luminance
 * range is under 24 and then patches the estimate from its neighbours, so its verdicts swing with the
 * raster scale — the same code passing at 256px and failing at 512px. A flaky gate is worse than none.
 *
 * What is still NOT proven, by this or anything else here, is OPTICS: focus, glare, angle, print
 * quality, a low-end sensor. That remains a phone, and it stays in the definition of done.
 */

const VALUE = "https://liff.line.me/ajt-loyalty/survey/SV-01";

/** LINE's own brand green (58.5% symbol contrast) and WhatsApp's, the tightest real one measured. */
const BRAND = "#06C755";
const TIGHT = "#25D366";
/** Grades D on symbol contrast (39.6%) — the colour `resolveQrColor` warns about. */
const TOO_LIGHT = "#CCCCCC";

const MODULES: QrModuleShape[] = ["square", "rounded", "dot"];
const EYES: QrEyeShape[] = ["square", "rounded", "circle"];

const require_ = createRequire(import.meta.url);

test.beforeAll(async () => {
  // Node has no `fetch` for a bare wasm path, so hand the module its own bytes.
  const wasm = readFileSync(require_.resolve("zxing-wasm/reader/zxing_reader.wasm"));
  await prepareZXingModule({
    overrides: { wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) },
    fireImmediately: true,
  });
});

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

/**
 * Rasterize `markup` in the browser and decode the pixels in Node.
 *
 * Drawn at the document's OWN intrinsic edge, never rescaled. `qrToSvgString` already snaps that edge
 * to a whole number of pixels per module, and resampling it to some other size reintroduces exactly the
 * fractional module the snap exists to remove — which is measurement noise dressed up as a result.
 *
 * `tryHarder` is OFF. It is the mode a decoder uses when a first pass failed, so leaving it on would
 * hide the difference between "scans" and "scans on the second attempt".
 */
async function decode(page: import("@playwright/test").Page, markup: string): Promise<string | null> {
  const edge = Number(markup.match(/width="(\d+)"/)?.[1]);
  expect(edge, "the markup declares an intrinsic size").toBeGreaterThan(0);

  const base64 = await page.evaluate(
    async ([svg, size]: [string, number]) => {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await img.decode();

      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx === null) throw new Error("no 2d context");
      ctx.drawImage(img, 0, 0, size, size);

      const { data } = ctx.getImageData(0, 0, size, size);
      let binary = "";
      for (const byte of data) binary += String.fromCharCode(byte);
      return btoa(binary);
    },
    [markup, edge] as [string, number]
  );

  const pixels = new Uint8ClampedArray(Buffer.from(base64, "base64"));
  const found = await readBarcodes({ data: pixels, width: edge, height: edge }, { formats: ["QRCode"], tryHarder: false });
  return found[0]?.text ?? null;
}

/**
 * The component's own markup, minus React.
 *
 * `qrToSvgString` deliberately has no `logo` — a `ReactNode` means nothing outside React — so the one
 * risk it cannot express is the punched hole, which is the whole reason the aspect band is bounded.
 * This assembles the same three elements `QrCode` renders, from the same `buildQrGeometry`, so what
 * gets decoded is the real geometry rather than an idealisation of it.
 *
 * **`ink` fills `logoBox` solid, and that is a mark no caller can actually pass.** For its whole first
 * life this helper punched the hole and stopped there, which quietly made "the mark's INK is
 * decode-neutral" an assumption rather than a result — and it is the assumption a reader reaches for
 * first when a marked code fails to scan. A `ReactNode` cannot be rendered here, but the WORST case can:
 * a rect covering 100% of the box, where the layout effect fits a real glyph to at most that and every
 * catalogue glyph draws well inside it. If the bound holds, every glyph does.
 */
interface HoleOptions {
  aspect?: number;
  logoSize?: QrLogoSize;
  logoShape?: QrLogoShape;
  ecc?: QrEcc;
  pixelSize?: number;
  /** Fill `logoBox` solid, standing in for the mark's INK. See {@link markupWithHole}. */
  ink?: boolean;
  /**
   * Punch the hole even where `<QrCode>` now REFUSES to — `ecc="L"` / `"M"`, where `buildQrGeometry`
   * drops the mark and returns the bare code.
   *
   * The refusal is the fix; this flag is how the evidence for it survives the fix. Without it the
   * "L with a mark does not decode" cell below started decoding — not because the physics changed, but
   * because there was no longer a mark in the cell. Reconstructed from `centredHole`/`markBox`, the two
   * functions the geometry itself would have used, so this is still the component's hole rather than a
   * rectangle this file invented.
   */
  forceHole?: boolean;
}

function markupWithHole(value: string, options: HoleOptions = {}): string {
  const { aspect = 1, logoSize = "md", logoShape = "square", ecc = "H", pixelSize = 512, ink = false, forceHole = false } = options;
  const geometry = buildQrGeometry(value, { ecc, logoAspect: aspect, logoSize, logoShape });
  const { extent, path, eyePath, pupilPath } = geometry;
  const forced = forceHole && geometry.hole === null ? centredHole(extent, aspect, logoSize, logoShape) : null;
  const hole = geometry.hole ?? forced;
  const logoBox = geometry.logoBox ?? (forced === null ? null : markBox(forced, aspect));
  const edge = Math.max(1, Math.floor(pixelSize / extent)) * extent;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${edge}" height="${edge}" viewBox="0 0 ${extent} ${extent}" shape-rendering="${shapeRenderingFor()}">` +
    `<rect width="${extent}" height="${extent}" fill="#ffffff"/>` +
    `<path d="${path}" fill="#000000"/>` +
    (eyePath === "" ? "" : `<path d="${eyePath}" fill="#000000" fill-rule="evenodd"/>`) +
    (pupilPath === "" ? "" : `<path d="${pupilPath}" fill="#000000"/>`) +
    /* The `rx` and the PER-ELEMENT `shape-rendering` are the component's, not a convenience: the svg
       carries `crispEdges`, which disables antialiasing per spec, so a curve rasterized without the
       override is a hard-edged polygon and this file would be decoding something `<QrCode>` never draws. */
    (hole === null
      ? ""
      : `<rect x="${hole.x}" y="${hole.y}" width="${hole.w}" height="${hole.h}"${hole.r === 0 ? "" : ` rx="${hole.r}" shape-rendering="geometricPrecision"`} fill="#ffffff"/>`) +
    (ink && logoBox !== null ? `<rect x="${logoBox.x}" y="${logoBox.y}" width="${logoBox.w}" height="${logoBox.h}" fill="#000000"/>` : "") +
    `</svg>`
  );
}

test("decodes every module × eye combination", async ({ page }) => {
  // The 3 × 3 cross. Nine renders of one payload that must all come back as the same string, which is
  // the entire claim the shape axes make. This is the test `drawEyes` exists to keep green.
  for (const modules of MODULES) {
    for (const eyes of EYES) {
      const markup = qrToSvgString(VALUE, { modules, eyes });
      expect(await decode(page, markup), `modules=${modules} eyes=${eyes}`).toBe(VALUE);
    }
  }
});

test("decodes brand colours at every level, on the worst shape we allow", async ({ page }) => {
  /* `dot` is the least ink per module and `circle` retains only 86% of the finder's scanline band, so
   * this is colour measured on the least forgiving configuration the component can be put in — crossed
   * with `ecc`, since the level is the other half of the same budget. */
  for (const color of [BRAND, TIGHT] as `#${string}`[]) {
    for (const ecc of ["L", "M", "Q", "H"] as const) {
      const markup = qrToSvgString(VALUE, { ecc, color, modules: "dot", eyes: "circle" });
      expect(await decode(page, markup), `color=${color} ecc=${ecc}`).toBe(VALUE);
    }
  }
});

test("still decodes below the contrast floor — the warning is about PRINT, not pixels", async ({ page }) => {
  /* Worth an assertion precisely because it is the opposite of what the warning implies at first read.
   *
   * A clean digital raster is the easiest input a decoder ever gets: two exact colours, no glare, no
   * blur, perfect focus. `#CCCCCC` decodes here without trouble — so 45% symbol contrast is NOT the
   * point at which decoding stops, and this file must not be read as proving that it is.
   *
   * What the floor is for is the ISO/IEC 15415 grade: margin for a camera at an angle, under warm
   * light, on a matte label, with a sensor that is not a headless Chrome canvas. Pinned here so the
   * claim stays honest, and so nobody deletes the warning on the strength of this suite passing. */
  const markup = qrToSvgString(VALUE, { color: TOO_LIGHT });
  expect(await decode(page, markup)).toBe(VALUE);
});

test("decodes with a centre mark punched out, across the whole aspect band", async ({ page }) => {
  /* The hole is the one thing that destroys real codewords rather than merely re-shaping them, and the
   * band's bounds are a Reed–Solomon argument (`LOGO_ASPECT_MIN`/`MAX`). This is that argument checked
   * against a decoder instead of against arithmetic. */
  for (const aspect of [0.5, 1, 1.5, 2]) {
    expect(await decode(page, markupWithHole(VALUE, { aspect })), `aspect=${aspect}`).toBe(VALUE);
  }
});

test("decodes at every logo size step, across the aspect band", async ({ page }) => {
  /* The axis `logo.size` opened, checked on a value a call site really passes.
   *
   * **This test is why `lg` is 0.28 and not 0.30.** The step was first chosen on the budget arithmetic
   * alone; swept here it produced codes that did not decode, and the sweep is what caught it. See
   * `LOGO_FRACTION` for the numbers — the short version is that the budget ratio does not order the
   * outcomes (110% decoded, 45% failed), so a footprint is safe when a decoder says so and not before. */
  for (const size of ["sm", "md", "lg"] as QrLogoSize[]) {
    for (const aspect of [0.5, 1, 2]) {
      expect(await decode(page, markupWithHole(VALUE, { aspect, logoSize: size })), `size=${size} aspect=${aspect}`).toBe(VALUE);
    }
  }
});

test("a shaped knockout decodes wherever the square one does", async ({ page }) => {
  /* `logo.shape` cuts the hole as a disc, which buys back ~17% of the codewords the square
   * corners were destroying — but it also introduces the one thing no other shape in this component has:
   * an edge that CANNOT align to the module grid. A module whose centre falls outside the curve stays
   * dark and gets a bite taken out of a corner by the plate.
   *
   * The argument that this is safe is the same one `MODULE_SHAPE` rests on — ZXing samples one pixel at
   * the estimated module centre, and a bite at the corner is precisely what leaves the centre alone — and
   * an argument is exactly what `lg = 0.30` also had. So it was swept: **1,080 decodes** across
   * 3 shapes × 3 sizes × 3 aspects × 10 payload lengths (versions 2–25) × {Q, H} × {bare, inked}.
   * **Zero regressions**, and 11 cells where a round hole decodes and its square sibling does not — all
   * of them `circle`, all at version 2 or 3, which is where the budget is tightest and 20% of it is worth
   * the most. One of those is pinned below. (The sweep covered three shapes because `rounded` was one at
   * the time; it has since been deleted for rendering the square's own pixels — see `LOGO_SHAPE_RADIUS`.
   * Nothing is re-measured by dropping it, since every `rounded` cell passed as a tie with `square`.)
   *
   * Asserted as a PAIR rather than absolutely, for the reason the ink test gives: the result that matters
   * is not "the round one decodes" but "the curve never costs a verdict". */
  const SHAPES: QrLogoShape[] = ["square", "circle"];

  for (const logoSize of ["sm", "md", "lg"] as QrLogoSize[]) {
    for (const aspect of [0.5, 1, 2]) {
      const square = await decode(page, markupWithHole(VALUE, { aspect, logoSize }));
      for (const logoShape of SHAPES) {
        // Inked, because a solid mark under a curved plate is the nibble's worst case: the bitten module
        // sits between the plate's arc and the mark's own edge.
        const text = await decode(page, markupWithHole(VALUE, { aspect, logoSize, logoShape, ink: true }));
        expect(text, `shape=${logoShape} size=${logoSize} aspect=${aspect}`).toBe(square);
        expect(text, `shape=${logoShape} size=${logoSize} aspect=${aspect}`).toBe(VALUE);
      }
    }
  }
});

test("a round knockout decodes a code its square sibling kills", async ({ page }) => {
  /* One cell from the sweep above, pinned because it is the whole point of the feature rather than a
   * side effect of it: same value, same level, same step, same rendered mark size — and the square hole
   * is dead while the disc is not. The corners were the difference.
   *
   * Version 3 at Q, the tightest budget the shipped steps can reach. Keep this alongside "does NOT decode
   * the one combination the budget warning reports": the two are the same mechanism read from both ends. */
  const value = `https://jenosize.io/q/${"x".repeat(3)}`; // 25 bytes — version 3 at Q

  expect(await decode(page, markupWithHole(value, { ecc: "Q", logoSize: "lg" })), "square — dead").toBeNull();
  expect(await decode(page, markupWithHole(value, { ecc: "Q", logoSize: "lg", logoShape: "circle" })), "circle — alive").toBe(value);
});

test("the mark's INK is not the cost — the punched hole is", async ({ page }) => {
  /* The claim every other test in this file was quietly resting on.
   *
   * A reader whose marked code fails to scan reaches for the mark first — it is the visible thing, and
   * the layout effect that fits it to its box makes it BIGGER than a bare transform would. So the
   * question "does the drawn glyph cost anything beyond the punched hole?" has to have an answer, and
   * until this test it had only an argument: the modules under the hole are already erased, so painting
   * them dark instead of white destroys nothing further.
   *
   * Checked as a PAIR at every step and aspect, because the interesting result is not "the inked one
   * decodes" but "the two agree" — a `logo.size` that stops decoding must stop for both, or the ink is
   * doing something the hole model does not describe.
   *
   * Verified independently against the live component: for all eleven logo-bearing codes on the
   * playground page, deleting the mark's `<g>` changed no verdict, and the fitted ink measured at least
   * one full module inside the hole on every one. */
  for (const size of ["sm", "md", "lg"] as QrLogoSize[]) {
    for (const aspect of [0.5, 1, 2]) {
      const bare = await decode(page, markupWithHole(VALUE, { aspect, logoSize: size }));
      const inked = await decode(page, markupWithHole(VALUE, { aspect, logoSize: size, ink: true }));
      expect(inked, `size=${size} aspect=${aspect} — ink changed the verdict`).toBe(bare);
      expect(inked, `size=${size} aspect=${aspect}`).toBe(VALUE);
    }
  }

  /* On the far side of the cliff the two DIVERGE, and in the direction nobody predicts: a code the bare
   * hole kills decodes with the mark filled in. Pinned because it is counter-intuitive enough to be
   * "fixed" by someone reading the pair above.
   *
   * It is not the mark rescuing the code. Reed–Solomon sees ERRORS, not erasures — a decoder does not
   * know where the hole is — so a white hole makes every truly-dark module under it wrong, and a dark
   * mark makes every truly-light one wrong. Which of the two costs more is a property of the payload,
   * not a rule, and no warning here should try to model it.
   *
   * Swept exhaustively (15,552 configs × both states): **at Q and H the two give the identical verdict
   * in all 7,776 cases.** They diverge only at L and M — the levels that already warn with a mark — and
   * there it runs both ways, 109 rescues against 55 losses. So the pair-equality asserted above is a
   * real property at the levels a mark is allowed on, and the divergence below is confined to levels
   * this component tells you not to use. Which is why the rest of this file punches a bare hole and
   * stops: at H that is not an approximation of the inked code, it IS the inked code.
   *
   * The divergent case lives at Q rather than H, and it moved here when the hole stopped carrying the
   * aspect's surplus width — trimming that dead white took every H combination inside the shipped steps
   * back off the cliff, so the pair no longer disagrees anywhere at the default level. */
  const short = "x".repeat(30);
  const wide = { aspect: 0.5, logoSize: "lg", ecc: "Q" } as const;
  expect(await decode(page, markupWithHole(short, wide)), "bare hole — dead").toBeNull();
  expect(await decode(page, markupWithHole(short, { ...wide, ink: true })), "solid mark — alive").toBe(short);
});

test("ecc × logo: only Q and H can carry a mark, which is why the grid draws only those two", async ({ page }) => {
  /* `ReferenceEccMatrix` in `playground/pages/QrCodePage.tsx` draws all four levels bare and then a mark
   * on Q and H only. The two it leaves out are the subject of this test: they used to be drawn, they do
   * not decode, and an unlabelled dead cell in a reference grid is how a reader learns to write
   * `ecc="L"` with a `logo` — which is the report this test exists because of.
   *
   * **The pair is now impossible to WRITE** — `QrLogoLimit` makes it a type error and `buildQrGeometry`
   * drops the mark — so the L/M cells here are built with `forceHole`, reconstructing the exact hole the
   * geometry would have punched. The limit removed the failure; it did not remove the reason, and a
   * limit whose evidence is deleted along with the bug is a limit the next person deletes.
   *
   * Asserting the absent pair rather than just the present one is the whole point. A test that only
   * checked Q and H would go green if someone added L back to the grid.
   *
   * The verdicts belong to THIS value's length as much as to the level: `VALUE` is 45 characters, and at
   * L a mark needs roughly 120 before the code survives it. The full ladder is in
   * `docs/components/qr-code.md` § Error correction. */
  const EXPECTED: readonly { ecc: QrEcc; logo: boolean; scans: boolean }[] = [
    { ecc: "L", logo: false, scans: true },
    { ecc: "L", logo: true, scans: false },
    { ecc: "M", logo: false, scans: true },
    { ecc: "M", logo: true, scans: false },
    { ecc: "Q", logo: false, scans: true },
    { ecc: "Q", logo: true, scans: true },
    { ecc: "H", logo: false, scans: true },
    { ecc: "H", logo: true, scans: true },
  ];

  for (const cell of EXPECTED) {
    // The mark the page draws is a lucide glyph; `ink: true` is the strictly worse stand-in for it.
    const markup = cell.logo ? markupWithHole(VALUE, { ecc: cell.ecc, ink: true, forceHole: true }) : qrToSvgString(VALUE, { ecc: cell.ecc });
    const text = await decode(page, markup);
    expect(text === VALUE, `ecc=${cell.ecc} logo=${cell.logo}`).toBe(cell.scans);
  }
});

test("does NOT decode an over-budget combination the warning reports", async ({ page }) => {
  /* The inverse assertion, and the one that makes the warning worth having.
   *
   * A short value with a tall mark at the largest step measures 129% of budget at Q, and it does not
   * decode — from a CLEAN raster, which is the easiest input a decoder ever gets.
   *
   * **It used to be an H case, and the level moved for a real reason rather than to keep a test green.**
   * The example was version 3 at `aspect: 2`, which measured 110% of H's budget and was dead. Then
   * `centredHole` stopped letting the aspect's surplus land as dead white on one axis: at `a = 2` the
   * hole went 21×9 → 17×9 around the identical mark, and the codewords that bought took that
   * combination to 21/21 — and it now scans. Swept before and after over 300 combinations (5 lengths ×
   * 3 sizes × 5 aspects × 4 levels): not one destroys MORE than it did, and two crossed back inside
   * budget. So the cliff did not move because the physics changed; it moved because the hole got
   * cheaper, and the honest evidence for the warning is wherever a code still genuinely dies.
   *
   * That is a different kind of warning from the contrast floor above, and the contrast test makes the
   * comparison worth writing down: `#CCCCCC` decodes fine here and its warning is about print margin.
   * This one is not a margin — it is the cliff. Pinned so that nobody reads the two as the same severity,
   * and so that a future change to the steps has to confront the case rather than assume it. */
  const short = "x".repeat(25); // version 3 at Q
  expect(await decode(page, markupWithHole(short, { aspect: 0.5, logoSize: "lg", ecc: "Q" }))).toBeNull();

  // …and the same value one step down is fine, so this is the mark's size and not the value's length.
  expect(await decode(page, markupWithHole(short, { aspect: 0.5, logoSize: "md", ecc: "Q" }))).toBe(short);
});

test("decodes with the finders tinted apart from the data", async ({ page }) => {
  /* A tinted finder is the one change that touches DETECTION rather than decoding: the 1:1:3:1:1 run is
   * found before any error correction exists, so a ring the binariser reads differently from the data is
   * a code that is never located at all. Crossed with `ecc` because a code that fails to be found fails
   * at every level, and crossed with the worst shape for the same reason the colour test is.
   *
   * The pupil is tinted back to the data colour in the second pass — three colours in one symbol, which
   * is the configuration the cascade makes reachable and the one nothing else exercises. */
  for (const ecc of ["L", "M", "Q", "H"] as const) {
    const oneTint = qrToSvgString(VALUE, { ecc, color: "#111827", eyeColor: BRAND, modules: "dot", eyes: "circle" });
    expect(await decode(page, oneTint), `ring tinted, ecc=${ecc}`).toBe(VALUE);

    const twoTints = qrToSvgString(VALUE, { ecc, color: "#111827", eyeColor: BRAND, pupilColor: "#111827" });
    expect(await decode(page, twoTints), `ring and pupil differ, ecc=${ecc}`).toBe(VALUE);
  }
});

test("decodes a dense payload with shaped modules", async ({ page }) => {
  /* Version scales the module count but not the render size, so a long value is where a dot's ink and
   * an eye's arc are smallest in absolute pixels — the case nearest the binariser's floor. */
  const long = `${VALUE}?utm_source=pack&utm_medium=print&utm_campaign=q3-loyalty-refresh&batch=B-2415`;
  const markup = qrToSvgString(long, { color: BRAND, modules: "dot", eyes: "rounded" });
  expect(await decode(page, markup)).toBe(long);
});
