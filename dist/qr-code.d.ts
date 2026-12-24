import * as React from 'react';
import { Q as QrCodeLabels } from './labels-B2I8j-S4.js';
import { A as AtLeastOne } from './at-least-one-BZ2dsck-.js';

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
/** Error correction. L ~7% · M ~15% · Q ~25% · H ~30% of the code recoverable. */
type QrEcc = "L" | "M" | "Q" | "H";
/** The shape every DARK module is drawn as. See {@link MODULE_RADIUS} for why each is safe. */
type QrModuleShape = "square" | "rounded" | "dot";
/** The shape the three finder eyes are drawn as. See {@link EYE_RADIUS}. */
type QrEyeShape = "square" | "rounded" | "circle";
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
type QrLogoSize = "sm" | "md" | "lg";
/** The shape the punched hole is cut as. See {@link LOGO_SHAPE_RADIUS}. */
type QrLogoShape = "square" | "circle";

type QrFormat = "png" | "svg";
interface QrDownloadOptions {
    /** One button per entry, in the order given. @default ["png"] */
    formats?: readonly QrFormat[];
    /** Basename, no extension — the format supplies it. @default "qr-code" */
    fileName?: string;
    /** The PNG raster's edge in px, snapped DOWN to a whole number of pixels per module. On an `svg` it
     *  sets the file's intrinsic display size only, because a vector has no resolution. @default 1024 */
    pixelSize?: number;
}
/**
 * A centre mark.
 *
 * A bare node is drawn on the 24×24 grid the icon catalogue uses and gets a SQUARE hole at the `md`
 * footprint. The object form takes two independent settings:
 *
 * - **`aspect`** widens the hole to that ratio — a wordmark at `aspect: 2` is drawn on 48×24 — while
 *   holding its AREA, so a wider mark is also a shorter one and never covers more of the code.
 * - **`size`** changes the area itself. Three measured steps; see `QrLogoSize`.
 * - **`shape`** cuts the hole as a box or a disc — a PILL wherever the aspect is not 1. A round mark in a
 *   round hole renders at exactly the size a square hole gives it and destroys ~21% fewer codewords,
 *   because the corners it never used stop being erased. There is deliberately no soft-box step between
 *   the two: a shallow radius on a WHITE-on-white hole flips no module at all below 13 modules wide, so
 *   it was a third spelling of `square`; see `LOGO_SHAPE_RADIUS`.
 *
 * They compound, and the budget warning is what reports the combination going too far.
 *
 * **`aspect` and `shape` are both DECLARED rather than measured, and `shape` is the one nothing can
 * check.** `warnAspectOverflow` reports a mark drawn wider than the box its declaration cleared — but it
 * measures a bounding BOX, and a box cannot tell round ink from square. So a square mark declared
 * `shape: "circle"` puts its corners where the code still lives and no warning exists to catch it. The
 * alternative, insetting the mark to the disc's inscribed square, shrinks every honest round mark by 29%
 * to police a caller error — the clamp-hides-the-mistake posture this component rejects everywhere else.
 */
type QrLogo = React.ReactNode | {
    node: React.ReactNode;
    aspect?: number;
    size?: QrLogoSize;
    shape?: QrLogoShape;
};
/**
 * **The pair `ecc` × `logo` is CLOSED at the type: a mark rides on `Q` or `H` only.**
 *
 * Not a preference, and not a "worse setting" — `L`/`M` with a mark is a code no scanner reads. Measured
 * over 15,552 configurations: `L` · `sm` needs a ~120-character value before a marked code survives at
 * all, so every normal 30–80 character URL is in the dead zone, and `L` · `lg` never decodes — 324 of 324,
 * at every length up to 1,200. `M` buys ~15% against the same hole and lands in the same place.
 *
 * It was a dev warning, which is the wrong instrument twice over: a warning is dev-only (a production
 * build ships the dead code in silence), and it addresses whoever is READING the console rather than
 * whoever is writing the call. The two props are answering one question — "how much damage can this code
 * absorb, and how much am I spending on a mark?" — so the answer belongs in one type. The runtime half is
 * in {@link buildQrGeometry}: a mark that arrives at `L`/`M` anyway (a JS caller, an `as any`, props built
 * from a fetched config) is DROPPED and the bare, scannable code renders.
 *
 * Written as a union rather than as `ecc`-narrowing-`logo` because TypeScript has no dependent optional
 * property; the `logo?: never` arm is what makes the illegal pair an error at the call site instead of at
 * a lint step nobody runs.
 */
type QrLogoLimit = {
    ecc?: Extract<QrEcc, "Q" | "H">;
    logo?: QrLogo;
} | {
    ecc: Extract<QrEcc, "L" | "M">;
    logo?: never;
};
interface QrCodeProps {
    /** The encoded string. Empty, or past the level's capacity, renders an empty plate and dev warns. */
    value: string;
    /** `"L"` and `"M"` cannot carry a `logo` — see {@link QrLogoLimit}.
     *  @default "H" — see docs/components/qr-code.md § Error correction */
    ecc?: QrEcc;
    /** A centre mark, drawn INSIDE the svg so it survives the download. Self-contained nodes only.
     *  Requires `ecc` `"Q"` or `"H"` (the default) — see {@link QrLogoLimit}. */
    logo?: QrLogo;
    /** The dark colour, as a 3- or 6-digit hex. The plate is always `#ffffff` — see the note on the
     *  component. Dev warns below 45% symbol contrast. @default "#000000" */
    color?: `#${string}`;
    /** The three finder RINGS — the 7×7 squares at the corners. Held to the same contrast floor as
     *  `color`, because a finder is located BEFORE error correction exists. @default `color` */
    eyeColor?: `#${string}`;
    /** The finders' 3×3 centres. @default `eyeColor` */
    pupilColor?: `#${string}`;
    /** The shape every dark module is drawn as. @default "square" */
    modules?: QrModuleShape;
    /** The shape the three finder eyes are drawn as. @default "square" */
    eyes?: QrEyeShape;
    /** @default false */
    download?: false | AtLeastOne<QrDownloadOptions>;
    /** Overrides the generated accessible name, and removes the `sr-only` copy of the value. */
    "aria-label"?: string;
    labels?: QrCodeLabels;
    /** Layout/spacing only. Bound the WIDTH — `max-w-56`, `w-40`. */
    className?: string;
}
/**
 * A QR code drawn as an SVG at print-grade error correction, with an optional centre mark.
 *
 * Built on `uqr` for the module matrix and nothing else — the geometry, the paint and the download are
 * ours. There are no parts and no engine vocabulary in any prop.
 *
 * **The plate is `#ffffff` in both themes, and the dark colour is a literal rather than a token.** A QR
 * is decoded by a camera: a semantic role would invert in `.dark` and stop it scanning, and a downloaded
 * `.svg` is opened with no stylesheet for a `var()` to resolve against — which is also why `color` is a
 * hex rather than a role. Precedent: `payment-input/card-icons.tsx`, where a brand mark's colour is an
 * attribute rather than a style.
 */
declare function QrCode({ value, ecc, logo, color, eyeColor, pupilColor, modules, eyes, download, "aria-label": ariaLabel, labels, className, }: QrCodeProps & QrLogoLimit): React.JSX.Element;

interface QrToFileOptions {
    /** @default "H" */
    ecc?: QrEcc;
    /** The document's intrinsic edge in px, snapped DOWN to a whole number of pixels per module.
     *  @default 1024 */
    pixelSize?: number;
    /** The dark colour, as a 3- or 6-digit hex. The plate is always `#ffffff`. @default "#000000" */
    color?: `#${string}`;
    /** The three finder rings. @default `color` */
    eyeColor?: `#${string}`;
    /** The finders' 3×3 centres. @default `eyeColor` */
    pupilColor?: `#${string}`;
    /** @default "square" */
    modules?: QrModuleShape;
    /** @default "square" */
    eyes?: QrEyeShape;
}
/** A complete standalone `<svg>` document. Pure, synchronous, server-safe. */
declare function qrToSvgString(value: string, options?: QrToFileOptions): string;
/** The same geometry rasterized. Browser only — it draws to a canvas. */
declare function qrToPngBlob(value: string, options?: QrToFileOptions): Promise<Blob>;

export { QrCode, type QrCodeProps, type QrDownloadOptions, type QrEcc, type QrEyeShape, type QrFormat, type QrLogo, type QrLogoLimit, type QrLogoShape, type QrLogoSize, type QrModuleShape, type QrToFileOptions, qrToPngBlob, qrToSvgString };
