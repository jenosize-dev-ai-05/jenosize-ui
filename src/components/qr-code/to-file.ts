/**
 * The download path with no component and no DOM node: for a page of codes, a zip, a server route.
 *
 * **No `logo`.** A `ReactNode` has no meaning outside React, so a mark is the component's to draw. That
 * asymmetry is deliberate and documented — the component when there is a mark, these when there is a
 * loop. It is the same two-layer shape `useUploads` / `reduceUpload` already has: the opinionated path
 * is complete, and the primitive one layer down is for callers whose situation differs.
 *
 * **These THROW where the component renders an empty plate.** `buildQrGeometry` never throws, because a
 * `RangeError` in render white-screens a page — but there is no render here, and a caller looping over a
 * thousand batch codes needs to know which row failed.
 */
import { rasterizeSvgMarkup } from "../../lib/download";

import { buildQrGeometry, resolveQrColor, shapeRenderingFor } from "./encode";

import type { QrEcc, QrEyeShape, QrModuleShape } from "./encode";

export interface QrToFileOptions {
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

const DEFAULT_PIXEL_SIZE = 1024;

/** Snap DOWN to a whole number of pixels per module — one fractional pixel per module is a visibly
 *  fuzzy printed edge, and a scanner reads edges. */
function snap(pixelSize: number, extent: number): number {
  return Math.max(1, Math.floor(pixelSize / extent)) * extent;
}

/** A complete standalone `<svg>` document. Pure, synchronous, server-safe. */
export function qrToSvgString(value: string, options?: QrToFileOptions): string {
  const ecc = options?.ecc ?? "H";

  /* The same cascade and the same comparison the component makes — resolved values, not props, so two
   * spellings of one colour do not split the path for nothing. `buildQrGeometry` needs the answer before
   * it runs, because a tinted finder has to leave the module loop. */
  const color = resolveQrColor(options?.color);
  const ring = options?.eyeColor === undefined ? color : resolveQrColor(options.eyeColor, "eyeColor");
  const pupil = options?.pupilColor === undefined ? ring : resolveQrColor(options.pupilColor, "pupilColor");

  const { extent, path, eyePath, pupilPath, unencodable } = buildQrGeometry(value, {
    ecc,
    modules: options?.modules,
    eyes: options?.eyes,
    tintedEyes: ring !== color || pupil !== ring,
  });
  if (unencodable) throw new RangeError(`qrToSvgString: "${value.slice(0, 32)}" does not encode at level ${ecc}.`);

  const size = snap(options?.pixelSize ?? DEFAULT_PIXEL_SIZE, extent);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${extent} ${extent}" shape-rendering="${shapeRenderingFor(options?.modules, options?.eyes)}">` +
    // raw-ramp-ok: camera-read, must not be themed — a QR is decoded by a sensor, not read by a person
    `<rect width="${extent}" height="${extent}" fill="#ffffff"/>` +
    (path === "" ? "" : `<path d="${path}" fill="${color}"/>`) +
    (eyePath === "" ? "" : `<path d="${eyePath}" fill="${ring}" fill-rule="evenodd"/>`) +
    (pupilPath === "" ? "" : `<path d="${pupilPath}" fill="${pupil}"/>`) +
    `</svg>`
  );
}

/** The same geometry rasterized. Browser only — it draws to a canvas. */
export async function qrToPngBlob(value: string, options?: QrToFileOptions): Promise<Blob> {
  const { extent } = buildQrGeometry(value, { ecc: options?.ecc ?? "H", modules: options?.modules, eyes: options?.eyes });
  const size = snap(options?.pixelSize ?? DEFAULT_PIXEL_SIZE, extent);
  // `qrToSvgString` is what throws on an unencodable value; called with the size already snapped so the
  // two never disagree about the document's edge.
  return await rasterizeSvgMarkup(qrToSvgString(value, { ...options, pixelSize: size }), size);
}
