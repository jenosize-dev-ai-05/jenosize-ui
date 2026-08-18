/**
 * Saving a generated file, and rasterizing an SVG to do it.
 *
 * The library had NO download layer before this — no `createObjectURL`, no `toBlob`, no synthetic
 * anchor anywhere in `src/`. It lives here rather than in `qr-code/` because the second caller is
 * already obvious: no chart exposes a PNG export, and `ChartFrame` answers "an SVG is unreadable" with
 * an `sr-only` table, not a file.
 *
 * **Nothing here knows what a QR code is.** It takes an element (or markup) and gives back bytes.
 *
 * The raster splits in two on purpose: {@link svgToPngBlob} rasterizes a LIVE element, and
 * {@link rasterizeSvgMarkup} rasterizes a string. The headless `qrToPngBlob` has no element to
 * serialize, so it needs the second one directly.
 */

/**
 * Serialize a live SVG into a STANDALONE document.
 *
 * The element on screen is sized by CSS and painted by a stylesheet, and neither travels. Clone it and
 * repair the clone; the live node is never mutated.
 */
export function serializeSvg(svg: SVGSVGElement, pixelSize?: number): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;

  // 1. Explicit width/height. The live node has NONE — it is `w-full`, sized by its parent. A data-URI
  //    SVG with no intrinsic size draws at 300×150 (the CSS default) or 0×0 depending on the engine,
  //    which is the difference between a correct PNG and a blank one.
  if (pixelSize !== undefined) {
    clone.setAttribute("width", String(pixelSize));
    clone.setAttribute("height", String(pixelSize));
  }

  // 2. Class attributes are dead weight at best: they name a stylesheet the file does not carry. Strip
  //    them so nothing in the output implies a paint that is not there.
  //
  //    `querySelectorAll` searches DESCENDANTS only, so the root has to be swept by hand — miss that
  //    and the one class attribute that survives is the outermost one (`aspect-square w-full`), the
  //    most misleading of the set.
  clone.removeAttribute("class");
  for (const el of clone.querySelectorAll("[class]")) el.removeAttribute("class");

  // 3. Drop an `aria-labelledby` whose target did not come along. On the page it points at a sibling
  //    holding the real text; in a standalone file that sibling does not exist, so the reference
  //    dangles and the document ends up with NO accessible name while still claiming one — worse than
  //    being anonymous, because a checker reports it as named. Scoped to the dangling case, so a
  //    caller whose label element IS inside the svg keeps working.
  for (const el of [clone, ...clone.querySelectorAll("[aria-labelledby]")]) {
    const ids = el.getAttribute("aria-labelledby")?.split(/\s+/).filter(Boolean) ?? [];
    if (ids.length > 0 && ids.every((id) => clone.querySelector(`[id="${CSS.escape(id)}"]`) === null)) {
      el.removeAttribute("aria-labelledby");
    }
  }

  const markup = new XMLSerializer().serializeToString(clone);

  // 3. The namespace, exactly ONCE. A spec-compliant serializer emits the declaration itself for a
  //    node in the SVG namespace, so `setAttribute("xmlns", …)` does not insert a missing one — it adds
  //    a SECOND, and a duplicate attribute is invalid XML that a strict `.svg` viewer rejects outright.
  //    A file with no declaration at all opens as XML text, so neither end is acceptable: test, then
  //    add only what is absent.
  return markup.includes('xmlns="http://www.w3.org/2000/svg"') ? markup : markup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
}

/**
 * Rasterize standalone SVG markup to PNG at `pixelSize` square. Browser only.
 *
 * The fourth thing a serialized SVG is missing is **not** fixed here and belongs to the caller:
 * `currentColor`. A lucide glyph renders `stroke="currentColor"`, which resolves against the inherited
 * `color` property — and a stylesheet-driven `color` does not survive. The caller paints an inline
 * `style` on the group instead, because an inline style DOES serialize. Computing it here would mean
 * `getComputedStyle` on every descendant, which is slow and produces a file nobody can read.
 */
export async function rasterizeSvgMarkup(markup: string, pixelSize: number): Promise<Blob> {
  // `encodeURIComponent`, NOT base64. `btoa` throws InvalidCharacterError on any non-Latin1 codepoint,
  // and a Thai `value` or an emoji in a logo's <title> is exactly that. This path has no such limit.
  const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

  const img = new Image();
  img.src = source;
  // Bare rather than with an `onload` fallback: `decode` is in every browser this library supports
  // (React 19 + Tailwind 4 floor the target well above it), and a fallback path that is never
  // exercised is a path that is never right.
  await img.decode();

  const canvas = document.createElement("canvas");
  canvas.width = pixelSize;
  canvas.height = pixelSize;
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("rasterizeSvgMarkup: no 2D canvas context.");

  // Hard-edged geometry. Smoothing softens every boundary — and for a QR the boundaries are what a
  // scanner reads, so this is the one place in the library where a blur is a functional defect.
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, pixelSize, pixelSize);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob === null ? reject(new Error("rasterizeSvgMarkup: toBlob returned null.")) : resolve(blob)), "image/png");
  });
}

/**
 * Rasterize a live SVG element to PNG at `pixelSize` square. Browser only.
 *
 * **The caller snaps the size, not this function.** A whole number of pixels per module is the caller's
 * arithmetic because only the caller knows what a module is — see `QrCode`'s `handleDownload`.
 */
export async function svgToPngBlob(svg: SVGSVGElement, pixelSize: number): Promise<Blob> {
  return await rasterizeSvgMarkup(serializeSvg(svg, pixelSize), pixelSize);
}

/** Hand a blob to the browser's downloader under a file name. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  // For the same reason the link policy demands it on a `target="_blank"` row: a download anchor is
  // still an anchor.
  anchor.rel = "noopener";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();

  // Deferred by a tick. Revoking synchronously after `click()` cancels the download outright in some
  // browsers — the click starts a fetch of the object URL and the revoke wins the race.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
