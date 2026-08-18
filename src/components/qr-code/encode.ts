/**
 * **The only file in `src/` allowed to name `uqr`.**
 *
 * Same posture `src/components/chart/primitives.ts` holds with recharts, `date-picker/day-picker.tsx`
 * with react-day-picker and `table/use-table.ts` with @tanstack/react-table: a real dependency does the
 * hard part, and none of its vocabulary reaches a public type, a prop, a doc example or a playground
 * snippet. The gate:
 *
 * ```bash
 * grep -rn "uqr" src/ --include='*.ts' --include='*.tsx' \
 *   | grep -v "src/components/qr-code/encode.ts"
 * # must return nothing but comments
 * ```
 *
 * What `uqr` gives us that nothing else does: `types[][]`, which labels every module Data / Position /
 * Timing / Alignment / Function / Border. That is what makes the logo hole PROVABLE rather than
 * eyeballed — see {@link coversLocatorPattern}, and the measurement written down above it — and it is
 * also what lets the finder eyes be lifted out of the module loop and drawn as their own shape.
 *
 * What we do NOT take from it: `renderSVG`. The visuals are 100% ours (AGENTS §1).
 */

import { encode, QrCodeDataType } from "uqr";

import { BLACK, parseColor, relativeLuminance as luminance } from "../../lib/color-value";
import { devWarn } from "../../lib/dev-warn";

/** Error correction. L ~7% · M ~15% · Q ~25% · H ~30% of the code recoverable. */
export type QrEcc = "L" | "M" | "Q" | "H";

/** The shape every DARK module is drawn as. See {@link MODULE_RADIUS} for why each is safe. */
export type QrModuleShape = "square" | "rounded" | "dot";

/** The shape the three finder eyes are drawn as. See {@link EYE_RADIUS}. */
export type QrEyeShape = "square" | "rounded" | "circle";

/** ISO/IEC 18004 says four. `uqr`'s own default is ONE, which does not reliably scan — the single
 *  most consequential default in the package, and the reason this constant is not a prop. */
const QUIET_ZONE = 4;

/** A finder pattern is 7×7 modules, at all three corners, at every version. */
const EYE_SIZE = 7;

/**
 * The mark's footprint, as a fraction of the **code's** width — not of the image's.
 *
 * Keying it to the image was measured and is wrong: the quiet zone is a fixed 8 modules while the code
 * grows from 21 to 177, so one fraction of the whole image covers 18% of a version-1 code and 5.9% of a
 * version-40 one. Against the code it is constant: 0.24 (plus the bleed, plus the odd-parity nudge)
 * covers 6.5%–13% of the MODULES at every version 1–40.
 *
 * **Module percentage is the flattering unit, and this comment used to stop there.** A QR codeword is a
 * 2-wide × 4-tall block and Reed–Solomon recovers whole codewords, so erasing one bit destroys eight.
 * Walking the zigzag placement, version 3's hole is 9.6% of the modules and **70% of level H's codeword
 * budget** — the number that actually decides whether a code survives. That is why {@link LOGO_ASPECT_MAX}
 * is 2 rather than the 3.57 at which the hole first reaches a timing pattern: RS runs out first.
 *
 * **A closed union rather than a number, and the reason is the paragraph above.** This constant used to
 * be a scalar, justified by "no number a caller picks can be validated against a payload that has not
 * been encoded yet" — which stopped being true the moment {@link codewordBudget} was written. The value
 * IS encoded by the time a hole is cut, so the cost of any footprint is now measurable. What survives of
 * the old argument is that a caller cannot pick it WELL: the binding number is a share of a codeword
 * budget that moves with version, level and aspect all at once, so three measured steps beat a slider
 * nobody can aim. Over budget warns and never shrinks — a clamp hides the mistake.
 *
 * **The steps are 0.18 / 0.24 / 0.28, and the top one was set by DECODING, not by this arithmetic.**
 * That distinction is the most important thing in this comment, because the obvious method is wrong:
 *
 * `lg` was first set to 0.30 on a budget argument — three distinct footprints at every version, worst
 * case 100% at version 3. Swept through zxing-wasm (294 combinations of version × size × aspect, real
 * rasterized pixels) it produced codes that **do not decode at all**, most reproducibly at version 13,
 * where it measures **45% of budget**. Meanwhile the highest ratio that decoded cleanly was **110%**. So
 * across the range this file can produce, the budget ratio does not order the outcomes: it is necessary,
 * not sufficient, and a step chosen to satisfy it is not thereby safe.
 *
 * Why the ratio under-reads: it counts codewords the hole destroys against a level's NOMINAL share, and
 * Reed–Solomon does not work on a symbol-wide pool. A symbol is split into interleaved blocks with a
 * per-block correction capacity, so a large contiguous hole can exhaust one block while the total still
 * looks affordable — and above that, a mark is also erasing ALIGNMENT patterns, which
 * {@link coversLocatorPattern} deliberately tolerates because decoders predict their positions, but
 * which stop being free once enough of the grid around them is gone.
 *
 * At 0.28 the sweep has exactly one failure in 294: version 3 at aspect 2, which measures 110% and is
 * reported by {@link QrGeometry.budgetExceeded}. Every other combination decodes. That is the shape the
 * two mechanisms are meant to have — the STEP keeps a caller inside the safe region, and the WARNING
 * covers the corner where a short value and a wide mark still collide.
 *
 * Budget spent at level H with a square mark, for reference (and note what it does not predict):
 *
 * | version | `sm` | `md` | `lg` |
 * | ------- | ---- | ---- | ---- |
 * | 3       | 57%  | 71%  | 100% |
 * | 4       | 57%  | 80%  | 80%  |
 * | 5       | 38%  | 53%  | 78%  |
 * | 6       | 33%  | 55%  | 55%  |
 * | 10      | 24%  | 42%  | 49%  |
 *
 * **The cost paid for 0.28, deliberately: `lg` collapses onto `md` at some versions** — 4 and 6 in that
 * table, because a hole is snapped to an odd module count and neighbouring fractions land on the same
 * integer. So `size="lg"` sometimes renders exactly what `md` does. That was the argument FOR 0.30 and
 * it lost, because "the step is occasionally a no-op" is a disappointment and "the code does not scan"
 * is a defect. Read the collapse as the quantization refusing to sell room the version does not have.
 */
export type QrLogoSize = "sm" | "md" | "lg";

const LOGO_FRACTION: Record<QrLogoSize, number> = { sm: 0.18, md: 0.24, lg: 0.28 };

/** The step a mark takes when it does not name one — today's historical footprint, unchanged, which is
 *  what keeps the default output byte-identical. */
const DEFAULT_LOGO_SIZE: QrLogoSize = "md";

/** Square, for the same reason: a round hole is strictly less damage, but it is also a claim about the
 *  caller's artwork that only the caller can make. See {@link LOGO_SHAPE_RADIUS}. */
const DEFAULT_LOGO_SHAPE: QrLogoShape = "square";

/** Modules of white between the mark and the nearest live module, so the two do not read as one shape. */
const LOGO_BLEED = 1;

/** The grid the mark is drawn on — the icon catalogue's own box, which is lucide's, which is 24. A mark
 *  declaring `aspect: a` is drawn on `24a × 24`. */
export const LOGO_GRID = 24;

/**
 * The aspect band a centre mark may declare, as width ÷ height.
 *
 * Bounded by Reed–Solomon, not by geometry. Holding the hole's AREA constant while widening it still
 * costs more than it looks, because a codeword is taller than it is wide, so a wide-and-short hole
 * shreds more codewords than a square one covering the same module count. Measured against the real
 * placement walk at level H: `a = 2.0` holds version 3 — the binding version — at 85% of its budget,
 * `a = 2.5` blows it at 103%. The purely geometric wall, where the hole first touches timing column 6,
 * is much further out at `a ≈ 3.57`.
 *
 * Tall marks (`a < 1`) are marginally CHEAPER than square, since they align with the codeword's own
 * 1:2 shape — the low bound is symmetry, not a measured limit.
 */
export const LOGO_ASPECT_MIN = 0.5;
export const LOGO_ASPECT_MAX = 2;

/** The shape the punched hole is cut as. See {@link LOGO_SHAPE_RADIUS}. */
export type QrLogoShape = "square" | "circle";

/**
 * The hole's corner radius, as a fraction of its SHORT side.
 *
 * **`circle` is the half that makes {@link roundedRectPath} emit a disc** — and, wherever the aspect is
 * not 1, a PILL, because that helper clamps `r` to `min(w/2, h/2)`. That is the right hole for a
 * wordmark rather than a compromise: `aspect` and `shape` compose instead of fighting, and one radius
 * covers both.
 *
 * **Why a round hole is worth having at all, and it is not decoration.** The hole is the only thing in
 * this file that destroys codewords outright ({@link codewordBudget}), and a disc erases π/4 ≈ 78.5% of
 * the modules a square of the same width erases. So the same mark, at the same rendered size, costs
 * ~21% less of the level's recovery budget. {@link LOGO_FRACTION} deliberately does NOT grow to spend
 * that back: the mark stays exactly the size it is today and the saving is banked as scan margin, which
 * is what makes this change monotonically safer than the square it replaces rather than a new trade.
 *
 * **What it costs, and the reason `tests/visual/qr-decode.spec.ts` has to check rather than assume it.**
 * A curve cannot align to the module grid, so a module whose CENTRE falls outside it stays dark and gets
 * a bite taken out of a corner by the plate. That is safe on the same measurement `MODULE_SHAPE` rests
 * on — ZXing samples one pixel at the estimated module centre, and the centre is precisely what a bite
 * at the corner leaves alone — but "safe by argument" is what `lg = 0.30` also was before it was swept.
 *
 * **There were three members, and the middle one — `rounded` at 0.15 — is DELETED, because it could not
 * be seen.** It was already known to buy nothing measurable (at level H, `size="lg"` it destroyed exactly
 * what the square did at two of five measured lengths, since a codeword is a 2×4 block and the few modules
 * a shallow radius gives back belong to codewords the hole already destroyed elsewhere), and was kept as a
 * LOOK. It is not one. **The hole is white ink on a white plate, so its `rx` is never painted** — the only
 * visible trace of a radius is which dark modules stop being erased, and that verdict is a per-module
 * CENTRE test, so the boundary is a whole-module staircase no matter what curve produced it. A corner
 * module's centre sits 0.5 modules in from the corner, so it stays inside the arc until `r > √2/(2(√2−1))
 * ≈ 1.71` modules — i.e. until `0.15·W > 1.71`, a hole **13 modules wide**. Measured on this file:
 * `square` and `rounded` emit a **byte-identical** `path` for the component's own demo value at `sm` and
 * `md`, and differ by exactly the 4 corner modules at `lg`. A member whose entire contract is an
 * appearance, which renders the same pixels as the default across most of its range, is a third spelling
 * of `square`. `circle` is the member that pays — 11–20% fewer codewords over the same range, and a
 * radius large enough that the staircase visibly rounds.
 */
const LOGO_SHAPE_RADIUS: Record<QrLogoShape, number> = { square: 0, circle: 0.5 };

/**
 * How each module shape is drawn inside its 1×1 cell: `size` is the fraction of the cell it fills,
 * `radius` its corner radius as a fraction of that drawn box. One table, two numbers, because the two
 * answer different questions — how much of the cell, and how round.
 *
 * **`rounded` is INSET, and that is the whole point of it.** Drawn at full cell size it butts against
 * its neighbours and adjacent modules fuse into continuous rounded-ended runs with a pinch notch at each
 * diagonal junction — a "liquid" look, and emphatically not the separated rounded squares every branded
 * code in the field uses. The 0.15-module gap is what makes it read as a grid of modules.
 *
 * **`dot` is the full inscribed circle, with NO inset, and that is equally deliberate.** An earlier draft
 * inset it too; it buys nothing, because circles inscribed in adjacent cells already touch at a single
 * point and read as separated. What it would cost is real — see the floor below.
 *
 * **The floor both of these sit above is resolution, not tolerance.** ZXing samples ONE pixel at the
 * estimated module centre and `HybridBinarizer` thresholds in 8×8 pixel blocks, and mid-grid centre
 * error of ±0.2–0.3 module is routine because the perspective transform is fitted from three finder
 * centres and at most one alignment pattern. So what matters is the ink's half-width from the centre:
 * `dot` gives 0.5 module, `rounded` 0.425 — both comfortably outside that error. Ink area is 78.5% and
 * 68.4% of the cell respectively.
 *
 * (An earlier revision of this comment argued `rounded` was safe at ANY radius because a rounded square
 * contains the inscribed disc, so it could never be weaker than `dot`. That argument dies with the
 * inset and is deleted rather than reworded: at 0.85 it holds LESS ink than `dot`, and what backs it now
 * is `tests/visual/qr-decode.spec.ts` decoding every member rather than a containment proof.)
 *
 * The timing pattern is the one row where dark modules are never adjacent, so it was never run-length
 * merged and shaping changes nothing structural — transition COUNT is identical, which is all the one
 * decoder that reads it (OpenCV) measures. ZXing, zxing-cpp, quirc and BoofCV do not read it for
 * standard QR at all.
 */
const MODULE_SHAPE: Record<QrModuleShape, { readonly size: number; readonly radius: number }> = {
  square: { size: 1, radius: 0 },
  rounded: { size: 0.85, radius: 0.25 },
  dot: { size: 1, radius: 0.5 },
};

/**
 * Corner radius of the eye's OUTER 7×7 ring. The 5×5 light hole takes `R − 1` so the ring keeps a
 * constant one-module thickness, and the 3×3 pupil takes `3R/7` so all three corners stay proportional
 * — one number per member, two derived, which is what keeps this a table rather than six code paths.
 *
 * **`rounded` at 2.0 is free, and that is a geometry argument rather than a tolerance one.** A decoder
 * finds a QR by scanning for the 1:1:3:1:1 dark/light run ratio through a finder, and on a 7×7 eye that
 * ratio only exists on rows 2–5 — a band exactly 3 modules tall. A radius of 2 confines the corner arcs
 * to `y ∈ [0,2] ∪ [5,7]`. The two sets are DISJOINT, so every scanline in the band reads a bit-exact
 * square finder. (The proportional pupil is the only thing that spends anything: 2.86 of those 3.0
 * modules, against ZXing's `foundPatternCross` at 4 and 8 px/module.)
 *
 * **`circle` is shippable but is the one preset that measurably narrows detection.** A concentric
 * annulus gives exactly 1:1:3:1:1 through the centre in EVERY direction, including ZXing's 45°
 * `crossCheckDiagonal`, and it is the geometry `qr-code-styling` ships at scale — but off-centre
 * scanlines read a chord, leaving 86% of the band. Riskier still for corner-fitting decoders: quirc
 * treats the ring's flood-fill extrema as the corners of a 7×7 square, and a full circle puts them
 * 1.45 modules short of where a square's would be.
 */
const EYE_RADIUS: Record<QrEyeShape, number> = { square: 0, rounded: 2, circle: 3.5 };

/** The default dark. Not a token: see {@link resolveQrColor}. */
export const DEFAULT_QR_COLOR = "#000000";

/**
 * The floor {@link resolveQrColor} warns below, as ISO/IEC 15415 Symbol Contrast (`R_max − R_min`,
 * which against our fixed white plate is just `1 − Y`).
 *
 * **Not a WCAG ratio, because WCAG is the wrong ruler here.** Its `+0.05` flare term is calibrated for
 * a human reading text on an emissive display, not for a camera binarising reflectance, and it is
 * harshest exactly where brand colours live. LINE's shipped green `#06C755` scores an alarming 2.26:1
 * on that scale and a perfectly healthy 58.5% symbol contrast on this one.
 *
 * 0.45 sits in a genuinely empty corridor. The tightest real brand colour measured is WhatsApp green
 * `#25D366` at 52.1%; the lightest colours that grade D — `#CCCCCC`, gold, lime, cyan, yellow — all
 * sit at 39.6% or below. Nothing observed lands between.
 *
 * **It is a PRINT margin, and the warning says so, because the decode suite proved it is not a digital
 * cliff.** `#CCCCCC` at 39.6% decodes from a clean raster without trouble (`tests/visual/qr-decode.spec.ts`)
 * — two exact colours, no blur, no glare, perfect focus is the easiest input a decoder ever gets. What
 * the floor buys is the headroom that disappears on a matte label under warm light at an angle.
 */
const MIN_SYMBOL_CONTRAST = 0.45;

/**
 * The modules a decoder must read BEFORE error correction exists: the finder eyes and their separators
 * (`Position`), the sampling ruler (`Timing`), and the format + version bits and the dark module
 * (`Function`). Covering any of them is unrecoverable at every `ecc`.
 *
 * **`Alignment` is deliberately absent, and that is the measured half of this table.** From version 7
 * up, the alignment grid always places a pattern at the exact centre of the code, so EVERY logo-bearing
 * code above ~30 characters covers one — 25 to 100 modules of it. Decoders predict alignment positions
 * from the finder patterns and tolerate a missing centre square (ZXing's `createTransform` uses exactly
 * ONE alignment pattern, the bottom-right, which a centred hole never reaches), which is why every
 * QR-with-logo in the field works. Treating alignment as fatal would fire the warning on 36 of the 40
 * versions, and a warning that is almost always on is noise rather than signal.
 *
 * What remains is a genuine signal: with `LOGO_FRACTION` at 0.24 this set is hit at versions 1 and 2
 * only — a value of ~14 characters or fewer at level H — where the mark is 11–13% of a 21-module grid
 * and no centre mark can fit at all.
 */
const LOCATOR_TYPES: ReadonlySet<QrCodeDataType> = new Set([QrCodeDataType.Position, QrCodeDataType.Timing, QrCodeDataType.Function]);

/** A rectangle in module units. */
export interface QrBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/**
 * The punched white hole, in module units.
 *
 * **Split from {@link QrBox} when the hole gained a radius**, because the two stopped being the same
 * thing at that moment: a hole is a SHAPE the geometry tests membership against, while `logoBox` is a
 * plain rect the mark is fitted into and has no curve of its own. One type carrying an `r: 0` that
 * nothing may read is a field waiting to be believed.
 */
export interface QrHole extends QrBox {
  /** Corner radius, in module units. `0` is a plain box; `min(w, h) / 2` a disc or a pill. ONE number
   *  rather than a shape discriminant, because by the time a hole reaches the geometry the radius IS
   *  the shape — {@link roundedRectPath} and {@link insideRoundedRect} both take it as it stands. */
  readonly r: number;
}

export interface QrGeometry {
  /** Modules per side INCLUDING the quiet zone. This is the SVG viewBox, in both directions. */
  readonly extent: number;
  /** One `d` covering every dark module. `""` when nothing encoded. Fill rule: nonzero. */
  readonly path: string;
  /** The three finder RINGS, when the eyes are drawn as their own shape. `""` when the eyes are left to
   *  the module loop. **Fill rule: evenodd** — each ring is an outer box and an inner one, and the plate
   *  shows through the gap between them, so a ring is a donut rather than a box with a white lid. */
  readonly eyePath: string;
  /** The three finder PUPILS, paired with {@link QrGeometry.eyePath} and `""` under the same condition.
   *
   *  **A separate element only because it can carry a separate `fill`.** The ring and the pupil were one
   *  evenodd path until `pupilColor` existed; one element carries one fill, so colouring them apart is
   *  what splits them. Fill rule: nonzero — three plain rects that never overlap. */
  readonly pupilPath: string;
  /** The punched white box. `null` when there is no mark. */
  readonly hole: QrHole | null;
  /** The box the mark is drawn INTO — the hole inset by {@link LOGO_BLEED} — in module units. What the
   *  component fits the mark's rendered ink to, which is why it is numbers here and not only a matrix. */
  readonly logoBox: QrBox | null;
  /** The transform that maps a {@link LOGO_GRID}-unit-tall mark into {@link QrGeometry.logoBox}. This is
   *  the BASE, honoured as-is on a server and before paint; the component refines its scale once it can
   *  measure what the mark actually drew. `null` when there is no mark. */
  readonly logoTransform: string | null;
  /** Dev signal: the hole covers a module error correction cannot recover. Never acted on. */
  readonly holeCoversLocator: boolean;
  /** Dev signal: the hole destroys more codewords than the level can recover, so the mark has spent the
   *  whole damage budget before the first scuff. Measured by {@link codewordBudget}, never acted on —
   *  shrinking the mark to fit would hide the caller's mistake the way a clamp does. */
  readonly budgetExceeded: boolean;
  /** The value did not encode — empty, or past capacity. The plate still renders. */
  readonly unencodable: boolean;
}

export interface BuildQrOptions {
  /** @default "H" */
  readonly ecc?: QrEcc;
  /** @default "square" */
  readonly modules?: QrModuleShape;
  /** @default "square" */
  readonly eyes?: QrEyeShape;
  /** The mark's width ÷ height on the {@link LOGO_GRID} grid, or `null` for no mark. Clamped to
   *  `[LOGO_ASPECT_MIN, LOGO_ASPECT_MAX]`. @default null */
  readonly logoAspect?: number | null;
  /** The mark's footprint step. @default "md" */
  readonly logoSize?: QrLogoSize;
  /** The shape the hole is cut as. @default "square" */
  readonly logoShape?: QrLogoShape;
  /**
   * The eyes carry their own paint, so they must leave the module loop even at the all-square default.
   *
   * Geometry does not otherwise know about colour, and it should not: this is the one bit of paint that
   * changes what is DRAWN rather than how it is filled. A finder tinted differently from the data cannot
   * be a run in {@link modulesToPath}'s output, because one `<path>` carries one `fill`.
   *
   * @default false
   */
  readonly tintedEyes?: boolean;
}

/** An empty plate. Returned rather than thrown, because a `RangeError` in render white-screens a page. */
const EMPTY: QrGeometry = {
  extent: 21 + QUIET_ZONE * 2,
  path: "",
  eyePath: "",
  pupilPath: "",
  hole: null,
  logoBox: null,
  logoTransform: null,
  holeCoversLocator: false,
  budgetExceeded: false,
  unencodable: true,
};

/**
 * The ONE geometry function, because there are two consumers: the component renders JSX and
 * `qrToSvgString` builds a string. Two producers of one geometry is exactly the drift the house forbids.
 *
 * Never throws. `qrToSvgString` / `qrToPngBlob` turn {@link QrGeometry.unencodable} back into a
 * `RangeError` at their own boundary, where there is no render to white-screen.
 */
export function buildQrGeometry(value: string, options: BuildQrOptions = {}): QrGeometry {
  // `uqr` encodes "" quite happily — into a valid version-1 code that scans as the empty string, which
  // is useless to everyone. A caller rendering while its data loads wants the plate, not that.
  if (value === "") {
    devWarn("<QrCode> `value` is empty — there is nothing to encode. Render the code once you have a value.");
    return EMPTY;
  }

  const ecc = options.ecc ?? "H";
  const moduleShape = options.modules ?? "square";
  const eyeShape = options.eyes ?? "square";
  const rawAspect = options.logoAspect ?? null;

  let result;
  try {
    result = encode(value, { ecc, border: QUIET_ZONE });
  } catch {
    // `RangeError: Data too long` past capacity — 1,273 bytes at H, measured. A caller bug, reported.
    devWarn(`<QrCode> \`value\` is too long to encode at error correction level "${ecc}" (${value.length} chars). Shorten it, or lower \`ecc\`.`);
    return EMPTY;
  }

  /* **A mark at L or M is DROPPED, not warned about.** It is a type error first (`QrLogoLimit`), and this
   * is the runtime half — for the JS caller, the `as any`, the props built from a fetched config.
   *
   * The claim `docs/components/qr-code.md` has made since it shipped, now enforced rather than reported: a
   * mark spends the SAME error-correction budget the level buys, so at L (~7%) a centred hole is already
   * past what can be recovered before a single scuff or a bad angle — measured, `L`·`sm` needs a ~120
   * character value before a marked code survives at all and `L`·`lg` never decodes (324 of 324).
   *
   * Every other diagnosis here is REPORTED and never acted on, because the caller's intent is recoverable:
   * an oversized mark still decodes off a clean screen, and shrinking it hides the mistake the way a clamp
   * does. This one is different in kind — the pair has no working rendering at all — so the choice is which
   * artefact to ship, and a code that does not scan is not one of the options. Dropping the mark, rather
   * than silently raising `ecc`, is what keeps the caller's explicit prop the thing that was honoured: a
   * level change re-encodes the value at a different density, which is a second surprise on top of the
   * first. */
  let aspect = rawAspect === null ? null : clampAspect(rawAspect);
  if (aspect !== null && (ecc === "L" || ecc === "M")) {
    devWarn(
      `<QrCode> \`ecc="${ecc}"\` cannot carry a \`logo\`, so the mark was DROPPED and the bare code rendered. The mark erases part of the code, and that erasure comes out of the same budget the level buys — level ${ecc} recovers ~${ecc === "L" ? 7 : 15}%, which a centre mark alone exhausts, and the failure is silent: the code renders perfectly and simply does not decode. Use "Q" or "H" (the default) whenever there is a mark.`
    );
    aspect = null;
  }

  const { size, data, types } = result;
  const logoSize = options.logoSize ?? DEFAULT_LOGO_SIZE;
  const logoShape = options.logoShape ?? DEFAULT_LOGO_SHAPE;
  const hole = aspect === null ? null : centredHole(size, aspect, logoSize, logoShape);

  /**
   * **A shaped MODULE forces a drawn EYE, and that is a scan requirement rather than a stylistic one.**
   *
   * Left in the module loop, a finder is painted by whatever shape the modules wear — so `modules="dot"`
   * builds its rings out of separated dots, and the 1:1:3:1:1 run a decoder scans for reads
   * dark-light-dark-light instead of one continuous bar. Measured with jsQR over the full cross:
   * `eyes="square"` fails with `rounded` modules at 256/512/1024 px and with `dot` modules at 512/1024,
   * while every combination that draws its eyes passes at every size (`tests/visual/qr-decode.spec.ts`).
   *
   * So `eyes` names the eye's CORNER, not whether it is drawn: only the all-square default leaves the
   * finders to the module loop, which is also what keeps that default byte-identical.
   *
   * **A TINT is the second reason, and it is the same reason wearing different clothes.** One `<path>`
   * carries one `fill`, so a finder painted differently from the data cannot be part of the module path
   * either — not for a scan reason this time, but for an SVG one. Both roads lead to the same place: the
   * finders leave the loop and get drawn properly.
   */
  const drawEyes = moduleShape !== "square" || eyeShape !== "square" || options.tintedEyes === true;
  const box = hole === null || aspect === null ? null : markBox(hole, aspect);
  const spend = hole === null ? null : codewordBudget(value, options);

  return {
    extent: size,
    path: modulesToPath(data, types, hole, moduleShape, drawEyes),
    eyePath: drawEyes ? eyeRingPath(size, eyeShape) : "",
    pupilPath: drawEyes ? eyePupilPath(size, eyeShape) : "",
    hole,
    logoBox: box,
    logoTransform: box === null ? null : `translate(${n(box.x)} ${n(box.y)}) scale(${box.h / LOGO_GRID})`,
    holeCoversLocator: hole !== null && coversLocatorPattern(types, hole),
    budgetExceeded: spend !== null && spend.destroyed > spend.budget,
    unencodable: false,
  };
}

/* ----------------------------------------------------------------------------------- the RS budget */

/** Nominal share of a symbol's codewords each level can recover. */
const ECC_BUDGET: Record<QrEcc, number> = { L: 0.07, M: 0.15, Q: 0.25, H: 0.3 };

export interface QrCodewordBudget {
  /** Codewords the hole destroys outright. */
  readonly destroyed: number;
  /** Codewords the level can recover. */
  readonly budget: number;
}

/**
 * How much of the symbol's error-correction budget a centre mark actually spends.
 *
 * **Exported to be ASSERTED, not acted on** — the same category `coversLocatorPattern` occupies, and it
 * exists because module percentage is a flattering unit that this file used to quote. Reed–Solomon
 * recovers whole CODEWORDS, and a codeword is a 2-wide × 4-tall block, so erasing one module destroys
 * eight bits and a wide-and-short hole shreds more codewords than a square one covering the same module
 * count. Version 3 is the worst case in the band: a square hole is 9.6% of its modules and 70% of its
 * level-H budget.
 *
 * The walk is the standard placement from ISO/IEC 18004 §8.7.3 — two columns at a time from the
 * bottom-right, boustrophedon, skipping the vertical timing column — restricted to modules `uqr` labels
 * `Data`, which is what makes it agree with the real symbol rather than with an idealised grid.
 */
export function codewordBudget(value: string, options: BuildQrOptions = {}): QrCodewordBudget | null {
  if (value === "") return null;

  const ecc = options.ecc ?? "H";
  let result;
  try {
    result = encode(value, { ecc, border: QUIET_ZONE });
  } catch {
    return null;
  }

  const { size, types } = result;
  const aspect = options.logoAspect ?? null;
  // The clamp is inlined rather than `clampAspect`'d: this runs beside `buildQrGeometry` on the same
  // input, and `clampAspect` warns — routing through it would print every out-of-band aspect twice.
  const hole =
    aspect === null
      ? null
      : centredHole(
          size,
          Math.min(LOGO_ASPECT_MAX, Math.max(LOGO_ASPECT_MIN, aspect)),
          options.logoSize ?? DEFAULT_LOGO_SIZE,
          options.logoShape ?? DEFAULT_LOGO_SHAPE
        );
  const code: number = size - QUIET_ZONE * 2;

  const destroyed = new Set<number>();
  let bit = 0;
  let upward = true;

  for (let col = code - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1; // the vertical timing column carries no data and is stepped over
    for (let i = 0; i < code; i++) {
      const row: number = upward ? code - 1 - i : i;
      for (const c of [col, col - 1]) {
        const ir = row + QUIET_ZONE;
        const ic = c + QUIET_ZONE;
        if (types[ir]?.[ic] === QrCodeDataType.Data) {
          if (inHole(hole, ir, ic)) destroyed.add(bit >> 3);
          bit += 1;
        }
      }
    }
    upward = !upward;
  }

  const total = bit >> 3;
  return { destroyed: destroyed.size, budget: Math.floor(total * ECC_BUDGET[ecc]) };
}

/* ------------------------------------------------------------------------------------------ colour */

/** 3- or 6-digit hex, and nothing else. */
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * WCAG 2.1 relative luminance of a hex colour, 0 (black) to 1 (white).
 *
 * Delegates to `src/lib/color-value.ts`, which owns the library's ONE sRGB linearisation — the
 * ColorPicker family needs the same curve to choose a readable readout over an arbitrary swatch, and
 * two copies of a transfer function are two things to keep in step. The short-hex expansion moves
 * with it (`#0c5` → `#00cc55`: each digit doubled, which is the CSS rule and not an approximation).
 */
export function relativeLuminance(hex: string): number {
  return luminance(parseColor(hex) ?? BLACK);
}

/**
 * ISO/IEC 15415 Symbol Contrast against the plate: `R_max − R_min`, which with a fixed white plate is
 * `1 − Y`. 1.0 is black on white; 0 is invisible. See {@link MIN_SYMBOL_CONTRAST} for why this rather
 * than a WCAG ratio.
 */
export function symbolContrast(hex: string): number {
  return 1 - relativeLuminance(hex);
}

/**
 * Normalise the caller's dark colour, reporting the two ways it can be wrong.
 *
 * **The colour is a literal, not a token, and that is forced rather than chosen.** A downloaded `.svg`
 * is opened with no stylesheet attached and `qrToSvgString` runs on a server with no DOM, so there is
 * nothing for a `var(--color-brand-600)` to resolve against in either place. The plate stays `#ffffff`
 * in both themes for the same reason the colours were literals to begin with: a QR is decoded by a
 * camera, and inverting it in `.dark` stops it scanning.
 */
export function resolveQrColor(color: string | undefined, prop: "color" | "eyeColor" | "pupilColor" = "color"): string {
  if (color === undefined) return DEFAULT_QR_COLOR;

  if (!HEX.test(color)) {
    devWarn(
      `<QrCode> \`${prop}\` must be a 3- or 6-digit hex like "#06C755" — got "${color}". Falling back to ${DEFAULT_QR_COLOR}. An alpha channel is rejected too: a translucent module composites against whatever sits behind the plate, and a scanner has no way to threshold that.`
    );
    return DEFAULT_QR_COLOR;
  }

  const contrast = symbolContrast(color);
  if (contrast < MIN_SYMBOL_CONTRAST) {
    devWarn(
      `<QrCode> \`${prop}="${color}"\` has ${(contrast * 100).toFixed(0)}% symbol contrast against the white plate, below the ${MIN_SYMBOL_CONTRAST * 100}% ISO/IEC 15415 wants for a printed symbol. It will still decode from a screen; what it loses is the margin a camera needs at an angle, under warm light, or on a matte label. Darken it. For reference, LINE's brand green (#06C755) measures 59%.`
    );
  }
  return color;
}

/* ---------------------------------------------------------------------------------------- geometry */

/**
 * Squares turn antialiasing OFF: module boundaries are what a scanner reads, and antialiasing softens
 * every one of them. A curve needs the exact opposite — `crispEdges` disables antialiasing per spec, so
 * at the component's on-screen density (~6.8 px per module at `max-w-56`) a dot renders as an
 * un-antialiased octagon whose effective ink area nobody can predict.
 */
export function shapeRenderingFor(modules: QrModuleShape = "square", eyes: QrEyeShape = "square"): string {
  return modules === "square" && eyes === "square" ? "crispEdges" : "geometricPrecision";
}

/**
 * Trim to four decimals. A module is the unit here, so 0.0001 of one is orders of magnitude below any
 * raster we emit — while a raw `0.8571428571428571` from the pupil radius would trebles the `d` string
 * the PNG rasterizer has to parse, on every one of ~550 modules.
 */
function n(value: number): string {
  return String(Math.round(value * 1e4) / 1e4);
}

/**
 * A rect with equal corner radii, in module units. `r = 0` emits a plain box; `r = w/2` a circle.
 *
 * **This one helper is what makes six shape members a table rather than six code paths** — three module
 * shapes and three eye shapes are six radii through here, and the eye's ring/hole/pupil are three calls.
 */
function roundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h / 2);
  // Byte-for-byte the shape the run-length encoder emits, so `modules="square"` stays on one spelling.
  if (rr <= 0) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;

  const side = w - rr * 2;
  const rise = h - rr * 2;
  const arc = `a${n(rr)} ${n(rr)} 0 0 1 `;
  return (
    `M${n(x + rr)} ${n(y)}` +
    `h${n(side)}` +
    `${arc}${n(rr)} ${n(rr)}` +
    `v${n(rise)}` +
    `${arc}${n(-rr)} ${n(rr)}` +
    `h${n(-side)}` +
    `${arc}${n(-rr)} ${n(-rr)}` +
    `v${n(-rise)}` +
    `${arc}${n(rr)} ${n(-rr)}` +
    `z`
  );
}

/**
 * Centred, and sized ODD so it lands on the grid rather than straddling it — an even box on an odd grid
 * is a half-module offset, which is what makes a mark look tilted at small sizes.
 *
 * `extent` is the full image; the fraction is taken against the CODE inside it (see
 * {@link LOGO_FRACTION}). Both are always odd — a code is `4v + 17` modules and the quiet zone adds 8 —
 * so an odd hole leaves an even remainder and therefore a whole-module offset.
 *
 * **An aspect re-shapes a footprint of CONSTANT AREA**: nominally `w = √(A·a)`, `h = √(A/a)`. A wider
 * mark is also a shorter one, so the MARK never asks the code for more room than the square hole did.
 * (The punched BOX can gain a module, because the bleed is a constant one-module ring and a longer
 * perimeter carries more of it. What bounds the cost that actually matters is {@link codewordBudget}.)
 *
 * Both sides must land ODD to keep the whole-module offset on both axes, and **that is why only the
 * first is rounded**: snapping the two independently lets both round UP at once, which compounds — a
 * version-8 code at `a = 1.5` came out 10% LARGER than its square hole, on the one axis the design
 * exists to hold flat. Deriving the second from the ROUNDED first (`h = odd ≤ A/w`) makes
 * `w · h ≤ A` an invariant rather than an approximation.
 *
 * **So the pair is ALLOCATED to the area and then TRIMMED to the mark, in two steps.** Rounding only
 * the first side buys the invariant at the cost of the ratio: `wi/hi` comes out systematically WIDER
 * than the aspect asked for, and {@link markBox} fits the exact declared aspect inside it, so the
 * whole surplus lands as centring slack — white plate the mark can never reach. That was shipped as
 * "a few percent, which costs nothing"; measured, it was 3.5 modules of side gap against the bleed's
 * 1 at `a = 2`, i.e. a hole 36% off its own ratio. The trim cuts each axis back to the smallest odd
 * that still holds the mark. **Shrink-only**, which is what makes it safe: `w · h ≤ A` and the
 * one-module bleed both survive by construction, `a = 1` is byte-identical, and the modules given
 * back are banked as codeword margin rather than spent on a bigger mark.
 *
 * **What is left is ≤ 0.875 module of asymmetry, and it is irreducible rather than untuned.** Equal gaps
 * would need `wi = a·hi` with BOTH sides odd — i.e. `a` a ratio of two odd integers. `a = 2` can never
 * satisfy it at any version, because an odd `hi` doubled is EVEN; `1.5`/`0.75`/`0.5` never land on an
 * integer at all. Only `a = 1` is exact, at every version. The gaps could be forced equal by shrinking
 * the mark below the largest rect that fits (a 12×6 mark in a 15×9 hole is 1.5/1.5), which trades ~14%
 * of the mark for a fraction of a module of white-on-white — so the asymmetry is what gets kept.
 */
/* Exported for `tests/visual/qr-decode.spec.ts` ONLY, and not part of the public API — `encode.ts` is
 * re-exported nowhere (`src/index.ts` ships `QrCode` and `to-file`). The spec's job is to prove WHY the
 * L/M limit exists, which means it has to be able to build the exact artefact this module now refuses to:
 * once the drop above landed, the "L with a mark does not decode" cell started decoding, because there
 * was no longer a mark in it. Reconstructing the hole from the same function is what keeps that evidence
 * a measurement rather than a memory. */
export function centredHole(extent: number, aspect: number, size: QrLogoSize, shape: QrLogoShape): QrHole {
  let inner = Math.round((extent - QUIET_ZONE * 2) * LOGO_FRACTION[size]);
  if (inner % 2 === 0) inner += 1;

  const area = inner * inner;
  const wi0 = oddify(Math.sqrt(area * aspect));
  const hi0 = oddBelow(area / wi0);

  /* The pair above allocates the AREA; it does not honour the RATIO, because only the first side is
   * rounded. So the box `markBox` will fit is the largest `aspect` rect inside it, and whichever axis
   * runs longer than that rect carries white the mark can never reach. Trim it back — see the note above. */
  const fitH = Math.min(hi0, wi0 / aspect);
  const wi = Math.min(wi0, oddAtLeast(fitH * aspect));
  const hi = Math.min(hi0, oddAtLeast(fitH));

  const w = wi + LOGO_BLEED * 2;
  const h = hi + LOGO_BLEED * 2;
  /* The radius rides ALONG the box rather than re-shaping it: a round hole's bounding box is the box the
   * square one already computed, so every number above — the odd snapping, the constant-area aspect, the
   * bleed — is untouched by `shape` and the mark keeps the size it has today. What the curve changes is
   * only which modules inside that box survive. */
  return { x: (extent - w) / 2, y: (extent - h) / 2, w, h, r: Math.min(w, h) * LOGO_SHAPE_RADIUS[shape] };
}

/**
 * Round to the nearest ODD integer, floored at 1.
 *
 * **Nearest, not round-then-bump.** Rounding normally and adding 1 to an even result only ever moves
 * UP, which is a systematic bias rather than a rounding rule — and it compounds, because an aspect
 * snaps BOTH sides. Measured on a version-6 code: 15.56 → 17 and 7.78 → 9 turned a 121-module footprint
 * into 153, so the hole GREW 26% on the axis the design exists to hold constant.
 */
function oddify(value: number): number {
  return Math.max(1, 2 * Math.round((value - 1) / 2) + 1);
}

/** The largest odd integer at or below `value`, floored at 1 — the half of the pair that cannot inflate. */
function oddBelow(value: number): number {
  const floored = Math.floor(value);
  return Math.max(1, floored % 2 === 0 ? floored - 1 : floored);
}

/**
 * The smallest odd integer at or above `value`, floored at 1.
 *
 * Only ever reached through a `Math.min` against the side it is trimming, so it is a CEILING for the
 * cut and never a grower — rounding a fit UP is what keeps the mark inside the box it was measured for.
 */
function oddAtLeast(value: number): number {
  const ceiled = Math.ceil(value);
  return Math.max(1, ceiled % 2 === 0 ? ceiled + 1 : ceiled);
}

function clampAspect(aspect: number): number {
  if (!Number.isFinite(aspect) || aspect <= 0) {
    devWarn(`<QrCode> \`logo.aspect\` must be a positive number — got ${aspect}. Falling back to 1 (a square mark).`);
    return 1;
  }
  if (aspect < LOGO_ASPECT_MIN || aspect > LOGO_ASPECT_MAX) {
    const clamped = Math.min(LOGO_ASPECT_MAX, Math.max(LOGO_ASPECT_MIN, aspect));
    devWarn(
      `<QrCode> \`logo.aspect\` is ${aspect}, outside the ${LOGO_ASPECT_MIN}–${LOGO_ASPECT_MAX} a code can carry — clamped to ${clamped}. The hole holds its area as it widens, but a codeword is taller than it is wide, so a wider hole still destroys more of them: past 2 a version-3 code at level H is over its recovery budget.`
    );
    return clamped;
  }
  return aspect;
}

/**
 * The box a mark drawn on `LOGO_GRID·aspect × LOGO_GRID` is mapped into: the hole, inset by the bleed.
 *
 * Height-driven with a UNIFORM scale, then centred horizontally: `w` and `h` are snapped odd
 * independently, so honouring both as a non-uniform scale would stretch the mark by up to a module.
 *
 * **The bleed is subtracted HERE, once**, which is what makes fitting safe downstream: a mark fitted to
 * this box cannot reach the hole's edge, so the white ring between the mark and the nearest live module
 * survives by construction rather than by a clamp somebody has to remember.
 *
 * **Both axes, and that took a failing test to get right.** An earlier version took the height from the
 * bleed and let the width run to `h × aspect`, which is fine whenever the aspect is the wide one — a 2:1
 * mark in a 17×9 hole comes out 14 wide against 15 available. It is NOT fine the other way: a 0.5 mark in
 * a 9×19 hole wanted 17 tall and 8.5 wide inside a hole only 9 wide, leaving **a quarter of a module** of
 * side bleed instead of a whole one. So the box is the largest rectangle OF THAT ASPECT that fits the
 * hole inset on both axes — which leaves the square and wide cases byte-identical and only corrects the
 * tall one.
 */
/** Exported for the decode spec with {@link centredHole} — see the note there. */
export function markBox(hole: QrHole, aspect: number): QrBox {
  const availW = hole.w - LOGO_BLEED * 2;
  const availH = hole.h - LOGO_BLEED * 2;

  const h = Math.min(availH, availW / aspect);
  const w = h * aspect;
  return { x: hole.x + (hole.w - w) / 2, y: hole.y + (hole.h - h) / 2, w, h };
}

/**
 * Whether the point `(px, py)` — module units — falls inside a rounded rect. The standard
 * corner-distance test: clamp the point into the rect's inner (un-rounded) box and measure how far it
 * had to move; only a point past BOTH inner edges at once is in a corner quadrant at all.
 */
function insideRoundedRect(hole: QrHole, px: number, py: number): boolean {
  if (px < hole.x || px > hole.x + hole.w || py < hole.y || py > hole.y + hole.h) return false;

  const rr = Math.min(hole.r, hole.w / 2, hole.h / 2);
  if (rr <= 0) return true;

  const dx = Math.max(hole.x + rr - px, px - (hole.x + hole.w - rr), 0);
  const dy = Math.max(hole.y + rr - py, py - (hole.y + hole.h - rr), 0);
  return dx * dx + dy * dy <= rr * rr;
}

/**
 * Whether module `(r, c)` is erased by the hole — its CENTRE inside the punched shape.
 *
 * **The one erase rule, and everything reads it**: the module path, the codeword walk
 * ({@link codewordBudget}) and the locator check ({@link coversLocatorPattern}). Two of those used to
 * spell it themselves — the locator check walked the hole's bounding BOX — which is fine while a hole
 * is a rectangle and silently wrong the moment it is not, since a round hole's bbox contains corners it
 * never touches. Re-deriving a behaviour from the same input in a second place is the defect AGENTS §4
 * names; there is now nowhere to do it.
 *
 * **The centre, and at `r = 0` that is byte-identical to the bounds test it replaces.** A hole's
 * `x`/`y`/`w`/`h` are always integers — both sides are snapped odd and the extent is odd, so the offset
 * is whole — which makes `c >= x && c < x + w` and `c + 0.5 ∈ (x, x + w)` the same predicate over
 * integer `c`. That equivalence is what keeps `shape: "square"` output-identical to the pre-shape
 * implementation, and `encode.test.ts` holds it.
 *
 * A module the curve only clips (centre outside, corner inside) stays DARK and takes a bite from the
 * plate. Erasing it instead was measured and is worse than useless: counting every cell the curve
 * touches erases ~85 cells where the square erases 81, so a "conservative" disc costs MORE than the box
 * it was meant to improve on. See {@link LOGO_SHAPE_RADIUS} for why the bite is safe.
 */
function inHole(hole: QrHole | null, r: number, c: number): boolean {
  if (hole === null) return false;
  return insideRoundedRect(hole, c + 0.5, r + 0.5);
}

/**
 * Every dark module as one `d`.
 *
 * **`square` stays horizontally run-length encoded**, because a 33-module grid is ~550 modules and one
 * subpath each triples the data-URI the PNG raster has to parse. The other two shapes forfeit that by
 * definition — a per-module shape is precisely a shape that cannot merge with its neighbour — which is
 * the cost of asking for one, and why `square` is the default rather than merely the plainest option.
 *
 * Modules under the hole are skipped: the white rect would cover them anyway, and a path that draws what
 * it then hides is a path nobody can debug. When the eyes are drawn as their own shape they are skipped
 * for the opposite reason — {@link eyesToPath} is about to draw them properly.
 */
function modulesToPath(
  data: readonly (readonly boolean[])[],
  types: readonly (readonly QrCodeDataType[])[],
  hole: QrHole | null,
  shape: QrModuleShape,
  styledEyes: boolean
): string {
  const { size, radius } = MODULE_SHAPE[shape];
  const inset = (1 - size) / 2;
  const parts: string[] = [];

  for (const [r, row] of data.entries()) {
    let run = 0;
    // `<=` so a run that reaches the last column is still flushed by the out-of-bounds read.
    for (let c = 0; c <= row.length; c++) {
      const dark = row[c] === true && !inHole(hole, r, c) && !(styledEyes && types[r]?.[c] === QrCodeDataType.Position);

      if (shape === "square") {
        if (dark) {
          run += 1;
        } else if (run > 0) {
          parts.push(`M${c - run} ${r}h${run}v1h-${run}z`);
          run = 0;
        }
      } else if (dark) {
        parts.push(roundedRectPath(c + inset, r + inset, size, size, size * radius));
      }
    }
  }
  return parts.join("");
}

/**
 * Where the three finder eyes sit. **Fixed coordinates, NOT read from `types`.**
 *
 * `uqr` tags the separator `Position` as well as the finder (`drawFinderPattern` walks
 * `dy, dx ∈ [−4, 4]`), which is a gift to {@link modulesToPath} — one filter removes both — but a trap
 * here: at each corner that 9×9 region is clipped by the code's edge to **8×8**, so its bounding box is
 * one module larger than the eye it contains. A finder is 7×7 at the code's three corners at every
 * version; that is the whole spec, and it needs no discovery.
 *
 * The separator itself is never drawn and never tinted. It is load-bearing for detection: it is what
 * terminates the outermost run of the 1:1:3:1:1 ratio test, so an eye drawn past 7×7 merges that run
 * with the adjacent data module and the pattern stops being findable.
 */
function eyeOrigins(extent: number): readonly (readonly [number, number])[] {
  const far = extent - QUIET_ZONE - EYE_SIZE;
  return [
    [QUIET_ZONE, QUIET_ZONE],
    [far, QUIET_ZONE],
    [QUIET_ZONE, far],
  ];
}

/**
 * The three finder RINGS as one `d`, to be filled **evenodd**: an outer box and an inner one per eye,
 * whose crossing counts alternate, which is what makes the ring a ring.
 *
 * **The gap shows the plate; it is not painted white.** That matters for the downloaded `.svg`, where
 * there is no stylesheet and no compositing assumption to lean on — a subtracted hole is the same shape
 * against any background, a white lid is only correct against white.
 *
 * `square` is a real member here rather than an absence: it emits the same subpaths at radius 0, which
 * is what a shaped-module code needs so its finders stay SOLID. See `drawEyes` in
 * {@link buildQrGeometry} for the measurement that made that necessary.
 */
function eyeRingPath(extent: number, shape: QrEyeShape): string {
  const outer = EYE_RADIUS[shape];

  return eyeOrigins(extent)
    .map(
      ([x, y]) =>
        // `outer − 1` keeps the ring exactly one module thick all the way round. It falls out to 0 when
        // the outer radius does.
        roundedRectPath(x, y, EYE_SIZE, EYE_SIZE, outer) + roundedRectPath(x + 1, y + 1, 5, 5, Math.max(0, outer - 1))
    )
    .join("");
}

/**
 * The three finder PUPILS as one `d`, filled nonzero — three 3×3 rects that never overlap.
 *
 * Split from {@link eyeRingPath} so the two can carry different `fill`s, which is the whole of why
 * `pupilColor` exists. Drawn in the same pass and from the same origins, so the pair cannot drift.
 */
function eyePupilPath(extent: number, shape: QrEyeShape): string {
  const outer = EYE_RADIUS[shape];

  // `3/7` keeps the pupil's corner proportional to the ring's, and falls out to 0 with it.
  return eyeOrigins(extent)
    .map(([x, y]) => roundedRectPath(x + 2, y + 2, 3, 3, (outer * 3) / EYE_SIZE))
    .join("");
}

/**
 * Whether the hole covers anything in {@link LOCATOR_TYPES} — the one thing `uqr` was chosen to be able
 * to answer, and the reason `qrcode-generator`'s bare `isDark(r, c)` was not enough.
 *
 * **Reported, never acted on.** Shrinking the hole to dodge a pattern would make the mark unusably small
 * on exactly the codes that need it most, and a silent shrink is the `Math.max(0, maxDigits)` defect: a
 * clamp hides the caller's mistake, a warning reports it.
 */
function coversLocatorPattern(types: readonly (readonly QrCodeDataType[])[], hole: QrHole): boolean {
  // The bounding box is the SEARCH space; `inHole` is the membership test. Those were one thing while a
  // hole was a rectangle — walking the box WAS walking the hole — and a round hole is exactly the case
  // where they part: its bbox contains four corners the curve never reaches, and reporting a finder in
  // one of them would be a warning about damage that does not exist.
  for (let r = hole.y; r < hole.y + hole.h; r++) {
    for (let c = hole.x; c < hole.x + hole.w; c++) {
      const type = types[r]?.[c];
      if (type !== undefined && LOCATOR_TYPES.has(type) && inHole(hole, r, c)) return true;
    }
  }
  return false;
}
