"use client";

import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnAspectOverflow, warnPositiveInt } from "../../lib/dev-warn";
import { saveBlob, serializeSvg, svgToPngBlob } from "../../lib/download";
import { useLabels } from "../../lib/labels";
import { Button } from "../button/Button";
import { DownloadIcon } from "../icons/core";

import { buildQrGeometry, LOGO_GRID, resolveQrColor, shapeRenderingFor } from "./encode";
import { QR_CODE_LABELS } from "./labels";

import type { QrEcc, QrEyeShape, QrLogoShape, QrLogoSize, QrModuleShape } from "./encode";
import type { QrCodeLabels } from "./labels";
import type { AtLeastOne } from "../../lib/at-least-one";

export type { QrEcc, QrEyeShape, QrLogoShape, QrLogoSize, QrModuleShape } from "./encode";

export type QrFormat = "png" | "svg";

export interface QrDownloadOptions {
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
export type QrLogo = React.ReactNode | { node: React.ReactNode; aspect?: number; size?: QrLogoSize; shape?: QrLogoShape };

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
export type QrLogoLimit = { ecc?: Extract<QrEcc, "Q" | "H">; logo?: QrLogo } | { ecc: Extract<QrEcc, "L" | "M">; logo?: never };

export interface QrCodeProps {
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

/** ~87mm at 300dpi: a poster or a pack panel. */
const DEFAULT_PIXEL_SIZE = 1024;
const DEFAULT_FILE_NAME = "qr-code";
const DEFAULT_FORMATS: readonly QrFormat[] = ["png"];

/** ONE table, so a format's label is never re-derived from the string's shape (AGENTS §4). */
const DOWNLOAD_LABEL = { png: "downloadPng", svg: "downloadSvg" } as const satisfies Record<QrFormat, keyof typeof QR_CODE_LABELS>;

/**
 * Split the two spellings of `logo` into the one shape the geometry needs. A bare node is a square mark
 * at the default step.
 *
 * **The discriminator is `"node" in logo` alone.** It used to also require `"aspect" in logo`, which was
 * safe while `aspect` was the object form's only field and mandatory — the moment either stopped being
 * true, `{ node, size: "lg" }` would have fallen through to the bare-node branch and been treated as the
 * NODE itself. `React.isValidElement` is what actually separates the two cases.
 */
function readLogo(logo: QrLogo): { node: React.ReactNode; aspect: number; size: QrLogoSize; shape: QrLogoShape } | null {
  // Everything falsy is "no mark" — `undefined`, `null` and `false` are how a caller writes it, and the
  // rest (`""`, `0`) are nodes that would draw nothing anyway.
  if (!logo) return null;
  if (typeof logo === "object" && !React.isValidElement(logo) && "node" in logo) {
    return { node: logo.node, aspect: logo.aspect ?? 1, size: logo.size ?? "md", shape: logo.shape ?? "square" };
  }
  return { node: logo as React.ReactNode, aspect: 1, size: "md", shape: "square" };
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
export function QrCode({
  value,
  ecc = "H",
  logo,
  color,
  eyeColor,
  pupilColor,
  modules = "square",
  eyes = "square",
  download = false,
  "aria-label": ariaLabel,
  labels,
  className,
}: QrCodeProps & QrLogoLimit) {
  const t = useLabels("qrCode", QR_CODE_LABELS, labels);
  const nameId = React.useId();
  const svgRef = React.useRef<SVGSVGElement>(null);
  const logoRef = React.useRef<SVGGElement>(null);
  const [rasterizing, setRasterizing] = React.useState(false);

  const mark = readLogo(logo);
  const logoAspect = mark?.aspect ?? null;
  const logoSize = mark?.size ?? "md";
  const logoShape = mark?.shape ?? "square";

  /* All three memos exist to keep `devWarn` off the render path's hot loop rather than for speed: it does
   * not dedupe, so an unmemoized call would print on every commit.
   *
   * **The colours resolve BEFORE the geometry, because the geometry depends on them.** Not on their
   * values — on whether they AGREE: a finder painted differently from the data cannot be a run in the
   * module path, since one `<path>` carries one `fill`. That is the whole of `tintedEyes`.
   *
   * The cascade is `pupilColor ?? eyeColor ?? color`, so naming one colour still paints everything and
   * the default stays byte-identical. It compares RESOLVED values, not the props: two spellings of the
   * same colour, or a rejected value that fell back, must not count as a tint and split the path for
   * nothing. */
  const dark = React.useMemo(() => resolveQrColor(color), [color]);
  const ring = React.useMemo(() => (eyeColor === undefined ? dark : resolveQrColor(eyeColor, "eyeColor")), [eyeColor, dark]);
  const pupil = React.useMemo(() => (pupilColor === undefined ? ring : resolveQrColor(pupilColor, "pupilColor")), [pupilColor, ring]);
  const tintedEyes = ring !== dark || pupil !== ring;

  const geometry = React.useMemo(
    () => buildQrGeometry(value, { ecc, modules, eyes, logoAspect, logoSize, logoShape, tintedEyes }),
    [value, ecc, modules, eyes, logoAspect, logoSize, logoShape, tintedEyes]
  );

  const options = download === false ? null : download;
  const fileName = options?.fileName ?? DEFAULT_FILE_NAME;
  const formats = options?.formats ?? DEFAULT_FORMATS;
  const pixelSize = options?.pixelSize ?? DEFAULT_PIXEL_SIZE;

  warnPositiveInt("QrCode", "download.pixelSize", options?.pixelSize);

  /* In an effect, not in render: `devWarn` does not dedupe, so a render-time call fires on every commit
   * and twice under StrictMode. Keyed on the flag, it fires once per encode. */
  React.useEffect(() => {
    if (geometry.holeCoversLocator) {
      devWarn(
        "<QrCode> the `logo` covers a finder, timing or format pattern. Those are read BEFORE error correction exists, so no `ecc` recovers them and the code will not scan. This code is too small to carry a centre mark — drop the `logo`, or encode a longer `value`."
      );
    }
  }, [geometry.holeCoversLocator]);

  /* The check the `logo.size` axis owes, and the reason that axis could be opened at all: the footprint
   * a caller asks for is now measurable against the level's recovery budget, so the component can say
   * "this specific mark is too big for this specific value" instead of refusing every mark a priori.
   *
   * Suppressed when the hole covers a locator, because that is the strictly worse diagnosis of the same
   * situation — a code too small for a mark trips both, and two warnings about one mistake is noise.
   *
   * Reported, never acted on. Shrinking to fit is the `Math.max(0, maxDigits)` scar: a clamp hides the
   * caller's mistake, and here it would silently hand back a mark too small to be the brand it is for. */
  React.useEffect(() => {
    if (geometry.budgetExceeded && !geometry.holeCoversLocator) {
      devWarn(
        "<QrCode> the `logo` erases more of the code than `ecc` can recover, so the mark has spent the whole damage budget before the first scuff or bad angle. It may still decode from a clean screen and fail off a printed label. Three fixes, in order of how much they buy: a smaller `logo.size`, a longer `value` (a denser code has more codewords to spend), or a squarer `logo.aspect` — a wide mark shreds more codewords than a square one covering the same area."
      );
    }
  }, [geometry.budgetExceeded, geometry.holeCoversLocator]);

  /**
   * Fit the mark's rendered INK to its box.
   *
   * `logoTransform` maps the mark's 24-unit grid onto the box, which is faithful and also leaves a lot of
   * white: **no glyph in the catalogue draws past 20.1 of its 24 units** — lucide reserves a 2-unit margin
   * on every side — so a bare `translate/scale` leaves a catalogue icon filling 83% of the box on its
   * longest axis and, once the bleed is counted, 56% of the hole's width. Measured across 398 glyphs; the
   * median is 20.0 and not one reaches 22.
   *
   * Nothing pure can fix that: SVG has no "fit content to box" primitive, and the ink extent is a property
   * of the caller's artwork that only the DOM knows. So this measures it and refines the SCALE.
   *
   * **Why measuring is safe here when it was rejected for the hole.** The hole is an INPUT to
   * `modulesToPath` — measuring for it means a two-pass paint with the grid visibly shifting, and geometry
   * that a server cannot reproduce. The mark's scale is an output that changes nothing else: the module
   * path, the eye path and the hole are all already final. Three consequences follow:
   *
   *   · **`useLayoutEffect`, so it runs BEFORE paint** — one frame, no size pop.
   *   · **It fits the BOX, never the hole**, so the bleed survives by construction (see `markBox`) and no
   *     clamp is needed. Fitting is also self-limiting: even absurdly small ink cannot escape the box.
   *   · **The download stays correct** — `serializeSvg` clones the LIVE element, so it picks up the
   *     refined attribute. `qrToSvgString` has no `logo` at all, so the two cannot disagree.
   *
   * The base transform is re-applied before measuring, so a re-run measures from a known state instead of
   * compounding its own correction. A zero-sized rect is left alone: that is jsdom, or a not-yet-laid-out
   * element, and the base transform is the honest fallback.
   */
  React.useLayoutEffect(() => {
    const g = logoRef.current;
    const svg = svgRef.current;
    const box = geometry.logoBox;
    const base = geometry.logoTransform;
    if (g === null || svg === null || box === null || base === null) return;

    g.setAttribute("transform", base);

    const frame = svg.getBoundingClientRect();
    if (frame.width === 0) return;
    const per = frame.width / geometry.extent;
    const ink = g.getBoundingClientRect();
    if (ink.width === 0 || ink.height === 0) return;

    const inkW = ink.width / per;
    const inkH = ink.height / per;
    // `min`, so the mark is CONTAINED: a uniform scale never distorts the caller's artwork.
    const fit = Math.min(box.w / inkW, box.h / inkH);
    if (!Number.isFinite(fit) || fit <= 0) return;

    /* Scale about the ink's own centre and land that centre on the box's. Composed into ONE
     * `translate … scale` rather than a transform list, because `serializeSvg` writes the attribute
     * straight into the downloaded file and a single pair is what a reader can follow. */
    const inkCx = (ink.left - frame.left) / per + inkW / 2;
    const inkCy = (ink.top - frame.top) / per + inkH / 2;
    const scale = box.h / LOGO_GRID;

    const x = box.x + box.w / 2 + fit * (box.x - inkCx);
    const y = box.y + box.h / 2 + fit * (box.y - inkCy);
    g.setAttribute("transform", `translate(${x} ${y}) scale(${fit * scale})`);
  }, [geometry.logoBox, geometry.logoTransform, geometry.extent, mark?.node]);

  /* After paint, because it MEASURES. Reported, never acted on — the fit above already guarantees the
   * mark stays inside its box, so a mismatch wastes hole area rather than breaking the code. Its DOM work
   * is inside the dev guard, so production never pays the layout flush. */
  React.useEffect(() => {
    if (logoAspect !== null) warnAspectOverflow("QrCode", "logo.aspect", logoAspect, logoRef.current);
  }, [logoAspect, geometry.logoTransform]);

  async function handleDownload(format: QrFormat) {
    const svg = svgRef.current;
    if (svg === null) return;

    /* Snap DOWN to a whole number of pixels per module: 1024 against a 45-module grid is 22.75 px per
     * module, so it becomes 22 × 45 = 990. One fractional pixel per module is a visibly fuzzy printed
     * edge, and a scanner reads edges — the repo has already paid for an exact-fit geometry that lost
     * an edge to device-pixel snapping.
     *
     * BOTH formats get it, which is not obvious: a vector has no resolution of its own, but the size
     * written into the file is the size a viewer rasterizes it at by default, so an unsnapped `.svg`
     * reintroduces exactly the fuzz the PNG path avoids. One arithmetic, one place, both files. */
    const edge = Math.max(1, Math.floor(pixelSize / geometry.extent)) * geometry.extent;

    if (format === "svg") {
      saveBlob(new Blob([serializeSvg(svg, edge)], { type: "image/svg+xml" }), `${fileName}.svg`);
      return;
    }

    setRasterizing(true);
    try {
      saveBlob(await svgToPngBlob(svg, edge), `${fileName}.png`);
    } finally {
      setRasterizing(false);
    }
  }

  return (
    /* NO gap, deliberately — the plate brings its own. Its FOUR-MODULE quiet zone is real padding
       (18px at `max-w-56`, 9px at `w-32`, scaling with the render width), and any flex gap stacks on top
       of it: `gap-3` measured 30px from the last dark module to the button. The quiet zone IS the
       separation, so the layout adds none. */
    <div className={cn("flex w-full flex-col items-center", className)}>
      <svg
        ref={svgRef}
        role="img"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel === undefined ? nameId : undefined}
        viewBox={`0 0 ${geometry.extent} ${geometry.extent}`}
        /* Squares turn antialiasing off — module boundaries are what a scanner reads, and antialiasing
           softens every one of them. A curve needs the opposite; see `shapeRenderingFor`. */
        shapeRendering={shapeRenderingFor(modules, eyes)}
        className="aspect-square w-full max-w-full"
      >
        {/* The plate IS the quiet zone, and it is white in both themes. */}
        <rect width={geometry.extent} height={geometry.extent} fill="#ffffff" /> {/* raw-ramp-ok: camera-read, must not be themed */}
        {geometry.path !== "" && <path d={geometry.path} fill={dark} />}
        {/* The ring carries its own fill rule, which is why it is a second element rather than more
            subpaths: it is an outer box and an inner one, and `evenodd` is what makes it a donut. */}
        {geometry.eyePath !== "" && <path d={geometry.eyePath} fill={ring} fillRule="evenodd" />}
        {/* And the pupil is a third, because one element carries one `fill` — which is the entire reason
            `pupilColor` needs it. Nonzero: three plain rects that never overlap. */}
        {geometry.pupilPath !== "" && <path d={geometry.pupilPath} fill={pupil} />}
        {geometry.hole !== null && (
          <rect
            x={geometry.hole.x}
            y={geometry.hole.y}
            width={geometry.hole.w}
            height={geometry.hole.h}
            /* `rx` alone, so `ry` mirrors it per spec: at half the short side that is a disc on a square
               hole and a pill on any other, which is the whole of `logo.shape` in one attribute. A `<rect>`
               rather than a path because the downloaded `.svg` is read by people. */
            rx={geometry.hole.r === 0 ? undefined : geometry.hole.r}
            /* PER-ELEMENT, and deliberately not `shapeRenderingFor`. The svg keeps `crispEdges` — module
               boundaries are what a scanner reads and antialiasing softens every one of them — so widening
               that function would trade the whole symbol's crispness for one curve. `crispEdges` disables
               antialiasing per spec, which would render this arc as a hard-edged polygon; the override is
               scoped to the one element that needs it. */
            shapeRendering={geometry.hole.r === 0 ? undefined : "geometricPrecision"}
            fill="#ffffff" /* raw-ramp-ok: camera-read, must not be themed */
          />
        )}
        {geometry.logoTransform !== null && (
          /* A `<g transform>`, NOT a nested `<svg width height>`: a lucide glyph carries its own
           * `width="24" height="24"`, which inside a nested viewport would render at 24 MODULES and
           * clip. A transform scales whatever arrives. And `style` rather than a class, because
           * `currentColor` must resolve to the code's own dark once the file is opened standalone and a
           * stylesheet does not travel with it — `serializeSvg` strips classes for exactly that reason.
           * It takes `dark` rather than black so a green code gets a green mark.
           *
           * No `aria-hidden`: hiding the caller's node is a one-way door (AGENTS §Slots). A decorative
           * mark hides itself. */
          <g ref={logoRef} transform={geometry.logoTransform} style={{ color: dark }}>
            {mark?.node}
          </g>
        )}
      </svg>

      {/* Conditional TOGETHER with `aria-labelledby`: when the caller names the code itself, this span
          would be a second, separately-announced copy of the same information. */}
      {ariaLabel === undefined && (
        <span id={nameId} className="sr-only">
          {geometry.unencodable ? t.unavailable : t.name({ value })}
        </span>
      )}

      {options !== null && (
        <div className="flex flex-wrap justify-center gap-2">
          {formats.map((format) => (
            <Button
              key={format}
              variant="secondary"
              size="sm"
              leading={<DownloadIcon />}
              loading={format === "png" && rasterizing}
              disabled={geometry.unencodable}
              onClick={() => void handleDownload(format)}
            >
              {t[DOWNLOAD_LABEL[format]]}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
