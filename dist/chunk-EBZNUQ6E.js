import { relativeLuminance, BLACK, parseColor } from './chunk-UHSGD4CD.js';
import { Button } from './chunk-3ZZZPT5G.js';
import { DownloadIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnPositiveInt, devWarn, warnAspectOverflow } from './chunk-SF3HCW4G.js';
import * as React from 'react';
import { QrCodeDataType, encode } from 'uqr';
import { jsxs, jsx } from 'react/jsx-runtime';

// src/lib/download.ts
function serializeSvg(svg, pixelSize) {
  const clone = svg.cloneNode(true);
  if (pixelSize !== void 0) {
    clone.setAttribute("width", String(pixelSize));
    clone.setAttribute("height", String(pixelSize));
  }
  clone.removeAttribute("class");
  for (const el of clone.querySelectorAll("[class]")) el.removeAttribute("class");
  for (const el of [clone, ...clone.querySelectorAll("[aria-labelledby]")]) {
    const ids = el.getAttribute("aria-labelledby")?.split(/\s+/).filter(Boolean) ?? [];
    if (ids.length > 0 && ids.every((id) => clone.querySelector(`[id="${CSS.escape(id)}"]`) === null)) {
      el.removeAttribute("aria-labelledby");
    }
  }
  const markup = new XMLSerializer().serializeToString(clone);
  return markup.includes('xmlns="http://www.w3.org/2000/svg"') ? markup : markup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
}
async function rasterizeSvgMarkup(markup, pixelSize) {
  const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  const img = new Image();
  img.src = source;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = pixelSize;
  canvas.height = pixelSize;
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("rasterizeSvgMarkup: no 2D canvas context.");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, pixelSize, pixelSize);
  return await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob === null ? reject(new Error("rasterizeSvgMarkup: toBlob returned null.")) : resolve(blob), "image/png");
  });
}
async function svgToPngBlob(svg, pixelSize) {
  return await rasterizeSvgMarkup(serializeSvg(svg, pixelSize), pixelSize);
}
function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = "noopener";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
var QUIET_ZONE = 4;
var EYE_SIZE = 7;
var LOGO_FRACTION = { sm: 0.18, md: 0.24, lg: 0.28 };
var DEFAULT_LOGO_SIZE = "md";
var DEFAULT_LOGO_SHAPE = "square";
var LOGO_BLEED = 1;
var LOGO_GRID = 24;
var LOGO_ASPECT_MIN = 0.5;
var LOGO_ASPECT_MAX = 2;
var LOGO_SHAPE_RADIUS = { square: 0, circle: 0.5 };
var MODULE_SHAPE = {
  square: { size: 1, radius: 0 },
  rounded: { size: 0.85, radius: 0.25 },
  dot: { size: 1, radius: 0.5 }
};
var EYE_RADIUS = { square: 0, rounded: 2, circle: 3.5 };
var DEFAULT_QR_COLOR = "#000000";
var MIN_SYMBOL_CONTRAST = 0.45;
var LOCATOR_TYPES = /* @__PURE__ */ new Set([QrCodeDataType.Position, QrCodeDataType.Timing, QrCodeDataType.Function]);
var EMPTY = {
  extent: 21 + QUIET_ZONE * 2,
  path: "",
  eyePath: "",
  pupilPath: "",
  hole: null,
  logoBox: null,
  logoTransform: null,
  holeCoversLocator: false,
  budgetExceeded: false,
  unencodable: true
};
function buildQrGeometry(value, options = {}) {
  if (value === "") {
    devWarn("<QrCode> `value` is empty \u2014 there is nothing to encode. Render the code once you have a value.");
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
    devWarn(`<QrCode> \`value\` is too long to encode at error correction level "${ecc}" (${value.length} chars). Shorten it, or lower \`ecc\`.`);
    return EMPTY;
  }
  let aspect = rawAspect === null ? null : clampAspect(rawAspect);
  if (aspect !== null && (ecc === "L" || ecc === "M")) {
    devWarn(
      `<QrCode> \`ecc="${ecc}"\` cannot carry a \`logo\`, so the mark was DROPPED and the bare code rendered. The mark erases part of the code, and that erasure comes out of the same budget the level buys \u2014 level ${ecc} recovers ~${ecc === "L" ? 7 : 15}%, which a centre mark alone exhausts, and the failure is silent: the code renders perfectly and simply does not decode. Use "Q" or "H" (the default) whenever there is a mark.`
    );
    aspect = null;
  }
  const { size, data, types } = result;
  const logoSize = options.logoSize ?? DEFAULT_LOGO_SIZE;
  const logoShape = options.logoShape ?? DEFAULT_LOGO_SHAPE;
  const hole = aspect === null ? null : centredHole(size, aspect, logoSize, logoShape);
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
    unencodable: false
  };
}
var ECC_BUDGET = { L: 0.07, M: 0.15, Q: 0.25, H: 0.3 };
function codewordBudget(value, options = {}) {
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
  const hole = aspect === null ? null : centredHole(
    size,
    Math.min(LOGO_ASPECT_MAX, Math.max(LOGO_ASPECT_MIN, aspect)),
    options.logoSize ?? DEFAULT_LOGO_SIZE,
    options.logoShape ?? DEFAULT_LOGO_SHAPE
  );
  const code = size - QUIET_ZONE * 2;
  const destroyed = /* @__PURE__ */ new Set();
  let bit = 0;
  let upward = true;
  for (let col = code - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let i = 0; i < code; i++) {
      const row = upward ? code - 1 - i : i;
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
var HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
function relativeLuminance2(hex) {
  return relativeLuminance(parseColor(hex) ?? BLACK);
}
function symbolContrast(hex) {
  return 1 - relativeLuminance2(hex);
}
function resolveQrColor(color, prop = "color") {
  if (color === void 0) return DEFAULT_QR_COLOR;
  if (!HEX.test(color)) {
    devWarn(
      `<QrCode> \`${prop}\` must be a 3- or 6-digit hex like "#06C755" \u2014 got "${color}". Falling back to ${DEFAULT_QR_COLOR}. An alpha channel is rejected too: a translucent module composites against whatever sits behind the plate, and a scanner has no way to threshold that.`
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
function shapeRenderingFor(modules = "square", eyes = "square") {
  return modules === "square" && eyes === "square" ? "crispEdges" : "geometricPrecision";
}
function n(value) {
  return String(Math.round(value * 1e4) / 1e4);
}
function roundedRectPath(x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  if (rr <= 0) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
  const side = w - rr * 2;
  const rise = h - rr * 2;
  const arc = `a${n(rr)} ${n(rr)} 0 0 1 `;
  return `M${n(x + rr)} ${n(y)}h${n(side)}${arc}${n(rr)} ${n(rr)}v${n(rise)}${arc}${n(-rr)} ${n(rr)}h${n(-side)}${arc}${n(-rr)} ${n(-rr)}v${n(-rise)}${arc}${n(rr)} ${n(-rr)}z`;
}
function centredHole(extent, aspect, size, shape) {
  let inner = Math.round((extent - QUIET_ZONE * 2) * LOGO_FRACTION[size]);
  if (inner % 2 === 0) inner += 1;
  const area = inner * inner;
  const wi0 = oddify(Math.sqrt(area * aspect));
  const hi0 = oddBelow(area / wi0);
  const fitH = Math.min(hi0, wi0 / aspect);
  const wi = Math.min(wi0, oddAtLeast(fitH * aspect));
  const hi = Math.min(hi0, oddAtLeast(fitH));
  const w = wi + LOGO_BLEED * 2;
  const h = hi + LOGO_BLEED * 2;
  return { x: (extent - w) / 2, y: (extent - h) / 2, w, h, r: Math.min(w, h) * LOGO_SHAPE_RADIUS[shape] };
}
function oddify(value) {
  return Math.max(1, 2 * Math.round((value - 1) / 2) + 1);
}
function oddBelow(value) {
  const floored = Math.floor(value);
  return Math.max(1, floored % 2 === 0 ? floored - 1 : floored);
}
function oddAtLeast(value) {
  const ceiled = Math.ceil(value);
  return Math.max(1, ceiled % 2 === 0 ? ceiled + 1 : ceiled);
}
function clampAspect(aspect) {
  if (!Number.isFinite(aspect) || aspect <= 0) {
    devWarn(`<QrCode> \`logo.aspect\` must be a positive number \u2014 got ${aspect}. Falling back to 1 (a square mark).`);
    return 1;
  }
  if (aspect < LOGO_ASPECT_MIN || aspect > LOGO_ASPECT_MAX) {
    const clamped = Math.min(LOGO_ASPECT_MAX, Math.max(LOGO_ASPECT_MIN, aspect));
    devWarn(
      `<QrCode> \`logo.aspect\` is ${aspect}, outside the ${LOGO_ASPECT_MIN}\u2013${LOGO_ASPECT_MAX} a code can carry \u2014 clamped to ${clamped}. The hole holds its area as it widens, but a codeword is taller than it is wide, so a wider hole still destroys more of them: past 2 a version-3 code at level H is over its recovery budget.`
    );
    return clamped;
  }
  return aspect;
}
function markBox(hole, aspect) {
  const availW = hole.w - LOGO_BLEED * 2;
  const availH = hole.h - LOGO_BLEED * 2;
  const h = Math.min(availH, availW / aspect);
  const w = h * aspect;
  return { x: hole.x + (hole.w - w) / 2, y: hole.y + (hole.h - h) / 2, w, h };
}
function insideRoundedRect(hole, px, py) {
  if (px < hole.x || px > hole.x + hole.w || py < hole.y || py > hole.y + hole.h) return false;
  const rr = Math.min(hole.r, hole.w / 2, hole.h / 2);
  if (rr <= 0) return true;
  const dx = Math.max(hole.x + rr - px, px - (hole.x + hole.w - rr), 0);
  const dy = Math.max(hole.y + rr - py, py - (hole.y + hole.h - rr), 0);
  return dx * dx + dy * dy <= rr * rr;
}
function inHole(hole, r, c) {
  if (hole === null) return false;
  return insideRoundedRect(hole, c + 0.5, r + 0.5);
}
function modulesToPath(data, types, hole, shape, styledEyes) {
  const { size, radius } = MODULE_SHAPE[shape];
  const inset = (1 - size) / 2;
  const parts = [];
  for (const [r, row] of data.entries()) {
    let run = 0;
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
function eyeOrigins(extent) {
  const far = extent - QUIET_ZONE - EYE_SIZE;
  return [
    [QUIET_ZONE, QUIET_ZONE],
    [far, QUIET_ZONE],
    [QUIET_ZONE, far]
  ];
}
function eyeRingPath(extent, shape) {
  const outer = EYE_RADIUS[shape];
  return eyeOrigins(extent).map(
    ([x, y]) => (
      // `outer − 1` keeps the ring exactly one module thick all the way round. It falls out to 0 when
      // the outer radius does.
      roundedRectPath(x, y, EYE_SIZE, EYE_SIZE, outer) + roundedRectPath(x + 1, y + 1, 5, 5, Math.max(0, outer - 1))
    )
  ).join("");
}
function eyePupilPath(extent, shape) {
  const outer = EYE_RADIUS[shape];
  return eyeOrigins(extent).map(([x, y]) => roundedRectPath(x + 2, y + 2, 3, 3, outer * 3 / EYE_SIZE)).join("");
}
function coversLocatorPattern(types, hole) {
  for (let r = hole.y; r < hole.y + hole.h; r++) {
    for (let c = hole.x; c < hole.x + hole.w; c++) {
      const type = types[r]?.[c];
      if (type !== void 0 && LOCATOR_TYPES.has(type) && inHole(hole, r, c)) return true;
    }
  }
  return false;
}

// src/components/qr-code/labels.ts
var QR_CODE_LABELS = {
  /** The `sr-only` text the `role="img"` svg is named by. */
  name: (ctx) => `QR code for ${ctx.value}`,
  /** Shown in place of the name when `value` did not encode. */
  unavailable: "QR code unavailable",
  downloadPng: "Download PNG",
  downloadSvg: "Download SVG"
};
var DEFAULT_PIXEL_SIZE = 1024;
var DEFAULT_FILE_NAME = "qr-code";
var DEFAULT_FORMATS = ["png"];
var DOWNLOAD_LABEL = { png: "downloadPng", svg: "downloadSvg" };
function readLogo(logo) {
  if (!logo) return null;
  if (typeof logo === "object" && !React.isValidElement(logo) && "node" in logo) {
    return { node: logo.node, aspect: logo.aspect ?? 1, size: logo.size ?? "md", shape: logo.shape ?? "square" };
  }
  return { node: logo, aspect: 1, size: "md", shape: "square" };
}
function QrCode({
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
  className
}) {
  const t = useLabels("qrCode", QR_CODE_LABELS, labels);
  const nameId = React.useId();
  const svgRef = React.useRef(null);
  const logoRef = React.useRef(null);
  const [rasterizing, setRasterizing] = React.useState(false);
  const mark = readLogo(logo);
  const logoAspect = mark?.aspect ?? null;
  const logoSize = mark?.size ?? "md";
  const logoShape = mark?.shape ?? "square";
  const dark = React.useMemo(() => resolveQrColor(color), [color]);
  const ring = React.useMemo(() => eyeColor === void 0 ? dark : resolveQrColor(eyeColor, "eyeColor"), [eyeColor, dark]);
  const pupil = React.useMemo(() => pupilColor === void 0 ? ring : resolveQrColor(pupilColor, "pupilColor"), [pupilColor, ring]);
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
  React.useEffect(() => {
    if (geometry.holeCoversLocator) {
      devWarn(
        "<QrCode> the `logo` covers a finder, timing or format pattern. Those are read BEFORE error correction exists, so no `ecc` recovers them and the code will not scan. This code is too small to carry a centre mark \u2014 drop the `logo`, or encode a longer `value`."
      );
    }
  }, [geometry.holeCoversLocator]);
  React.useEffect(() => {
    if (geometry.budgetExceeded && !geometry.holeCoversLocator) {
      devWarn(
        "<QrCode> the `logo` erases more of the code than `ecc` can recover, so the mark has spent the whole damage budget before the first scuff or bad angle. It may still decode from a clean screen and fail off a printed label. Three fixes, in order of how much they buy: a smaller `logo.size`, a longer `value` (a denser code has more codewords to spend), or a squarer `logo.aspect` \u2014 a wide mark shreds more codewords than a square one covering the same area."
      );
    }
  }, [geometry.budgetExceeded, geometry.holeCoversLocator]);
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
    const fit = Math.min(box.w / inkW, box.h / inkH);
    if (!Number.isFinite(fit) || fit <= 0) return;
    const inkCx = (ink.left - frame.left) / per + inkW / 2;
    const inkCy = (ink.top - frame.top) / per + inkH / 2;
    const scale = box.h / LOGO_GRID;
    const x = box.x + box.w / 2 + fit * (box.x - inkCx);
    const y = box.y + box.h / 2 + fit * (box.y - inkCy);
    g.setAttribute("transform", `translate(${x} ${y}) scale(${fit * scale})`);
  }, [geometry.logoBox, geometry.logoTransform, geometry.extent, mark?.node]);
  React.useEffect(() => {
    if (logoAspect !== null) warnAspectOverflow("QrCode", "logo.aspect", logoAspect, logoRef.current);
  }, [logoAspect, geometry.logoTransform]);
  async function handleDownload(format) {
    const svg = svgRef.current;
    if (svg === null) return;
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
    /* @__PURE__ */ jsxs("div", { className: cn("flex w-full flex-col items-center", className), children: [
      /* @__PURE__ */ jsxs(
        "svg",
        {
          ref: svgRef,
          role: "img",
          "aria-label": ariaLabel,
          "aria-labelledby": ariaLabel === void 0 ? nameId : void 0,
          viewBox: `0 0 ${geometry.extent} ${geometry.extent}`,
          shapeRendering: shapeRenderingFor(modules, eyes),
          className: "aspect-square w-full max-w-full",
          children: [
            /* @__PURE__ */ jsx("rect", { width: geometry.extent, height: geometry.extent, fill: "#ffffff" }),
            " ",
            geometry.path !== "" && /* @__PURE__ */ jsx("path", { d: geometry.path, fill: dark }),
            geometry.eyePath !== "" && /* @__PURE__ */ jsx("path", { d: geometry.eyePath, fill: ring, fillRule: "evenodd" }),
            geometry.pupilPath !== "" && /* @__PURE__ */ jsx("path", { d: geometry.pupilPath, fill: pupil }),
            geometry.hole !== null && /* @__PURE__ */ jsx(
              "rect",
              {
                x: geometry.hole.x,
                y: geometry.hole.y,
                width: geometry.hole.w,
                height: geometry.hole.h,
                rx: geometry.hole.r === 0 ? void 0 : geometry.hole.r,
                shapeRendering: geometry.hole.r === 0 ? void 0 : "geometricPrecision",
                fill: "#ffffff"
              }
            ),
            geometry.logoTransform !== null && /* A `<g transform>`, NOT a nested `<svg width height>`: a lucide glyph carries its own
             * `width="24" height="24"`, which inside a nested viewport would render at 24 MODULES and
             * clip. A transform scales whatever arrives. And `style` rather than a class, because
             * `currentColor` must resolve to the code's own dark once the file is opened standalone and a
             * stylesheet does not travel with it — `serializeSvg` strips classes for exactly that reason.
             * It takes `dark` rather than black so a green code gets a green mark.
             *
             * No `aria-hidden`: hiding the caller's node is a one-way door (AGENTS §Slots). A decorative
             * mark hides itself. */
            /* @__PURE__ */ jsx("g", { ref: logoRef, transform: geometry.logoTransform, style: { color: dark }, children: mark?.node })
          ]
        }
      ),
      ariaLabel === void 0 && /* @__PURE__ */ jsx("span", { id: nameId, className: "sr-only", children: geometry.unencodable ? t.unavailable : t.name({ value }) }),
      options !== null && /* @__PURE__ */ jsx("div", { className: "flex flex-wrap justify-center gap-2", children: formats.map((format) => /* @__PURE__ */ jsx(
        Button,
        {
          variant: "secondary",
          size: "sm",
          leading: /* @__PURE__ */ jsx(DownloadIcon, {}),
          loading: format === "png" && rasterizing,
          disabled: geometry.unencodable,
          onClick: () => void handleDownload(format),
          children: t[DOWNLOAD_LABEL[format]]
        },
        format
      )) })
    ] })
  );
}

// src/components/qr-code/to-file.ts
var DEFAULT_PIXEL_SIZE2 = 1024;
function snap(pixelSize, extent) {
  return Math.max(1, Math.floor(pixelSize / extent)) * extent;
}
function qrToSvgString(value, options) {
  const ecc = options?.ecc ?? "H";
  const color = resolveQrColor(options?.color);
  const ring = options?.eyeColor === void 0 ? color : resolveQrColor(options.eyeColor, "eyeColor");
  const pupil = options?.pupilColor === void 0 ? ring : resolveQrColor(options.pupilColor, "pupilColor");
  const { extent, path, eyePath, pupilPath, unencodable } = buildQrGeometry(value, {
    ecc,
    modules: options?.modules,
    eyes: options?.eyes,
    tintedEyes: ring !== color || pupil !== ring
  });
  if (unencodable) throw new RangeError(`qrToSvgString: "${value.slice(0, 32)}" does not encode at level ${ecc}.`);
  const size = snap(options?.pixelSize ?? DEFAULT_PIXEL_SIZE2, extent);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${extent} ${extent}" shape-rendering="${shapeRenderingFor(options?.modules, options?.eyes)}"><rect width="${extent}" height="${extent}" fill="#ffffff"/>` + (path === "" ? "" : `<path d="${path}" fill="${color}"/>`) + (eyePath === "" ? "" : `<path d="${eyePath}" fill="${ring}" fill-rule="evenodd"/>`) + (pupilPath === "" ? "" : `<path d="${pupilPath}" fill="${pupil}"/>`) + `</svg>`;
}
async function qrToPngBlob(value, options) {
  const { extent } = buildQrGeometry(value, { ecc: options?.ecc ?? "H", modules: options?.modules, eyes: options?.eyes });
  const size = snap(options?.pixelSize ?? DEFAULT_PIXEL_SIZE2, extent);
  return await rasterizeSvgMarkup(qrToSvgString(value, { ...options, pixelSize: size }), size);
}

export { QrCode, qrToPngBlob, qrToSvgString };
//# sourceMappingURL=chunk-EBZNUQ6E.js.map
//# sourceMappingURL=chunk-EBZNUQ6E.js.map