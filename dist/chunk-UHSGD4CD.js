import { devWarn } from './chunk-SF3HCW4G.js';

// src/lib/color-value.ts
var COLOR_FORMATS = ["hex", "rgb", "css", "hsl", "hsb"];
var BLACK = { r: 0, g: 0, b: 0, a: 1 };
var clamp = (n, lo, hi) => n < lo ? lo : Math.min(n, hi);
var ALPHA_STEPS = 100;
var clampAlpha = (a) => Number.isFinite(a) ? Math.round(clamp(a, 0, 1) * ALPHA_STEPS) / ALPHA_STEPS : 1;
var byte = (n) => clamp(Math.round(n), 0, 255);
var wrapHue = (h) => Number.isFinite(h) ? (h % 360 + 360) % 360 : 0;
var HEX_RE = /^#([0-9a-f]+)$/i;
var FN_RE = /^([a-z]+)\(([^()]*)\)$/i;
var POLAR_FNS = /* @__PURE__ */ new Set(["hsl", "hsla", "hsb", "hsba", "hsv", "hsva"]);
var expand = (digits) => digits.length <= 4 ? [...digits].map((d) => d + d).join("") : digits;
function parseHex(digits) {
  if (digits.length !== 3 && digits.length !== 4 && digits.length !== 6 && digits.length !== 8) return null;
  const full = expand(digits);
  const at = (i) => Number.parseInt(full.slice(i, i + 2), 16);
  return {
    r: at(0),
    g: at(2),
    b: at(4),
    a: full.length === 8 ? clampAlpha(at(6) / 255) : 1
  };
}
function splitArgs(body) {
  const slash = body.split("/");
  if (slash.length > 2) return null;
  const head = (slash[0] ?? "").trim();
  const parts = head === "" ? [] : head.split(/[\s,]+/);
  if (slash.length === 2) {
    const tail = (slash[1] ?? "").trim();
    if (tail === "") return null;
    parts.push(tail);
  }
  return parts;
}
function arg(token, scale) {
  if (token === void 0) return null;
  const t = token.trim();
  if (t === "none") return 0;
  const pct = t.endsWith("%");
  const body = pct ? t.slice(0, -1) : t.replace(/deg$/i, "");
  const raw = body.trim() === "" ? NaN : Number(body);
  if (!Number.isFinite(raw)) return null;
  return pct ? raw / 100 * scale : raw;
}
function parseColor(css, opts) {
  const warn = (message) => {
    if (opts?.quiet !== true) devWarn(message);
  };
  const s = css.trim().toLowerCase();
  if (s === "") return null;
  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const hex = HEX_RE.exec(s);
  if (hex) {
    const parsed = parseHex(hex[1] ?? "");
    if (parsed === null) warn(`parseColor: "${css}" is not a 3-, 4-, 6- or 8-digit hex colour.`);
    return parsed;
  }
  const fn = FN_RE.exec(s);
  if (fn) {
    const name = fn[1] ?? "";
    const parts = splitArgs(fn[2] ?? "");
    if (parts !== null && (parts.length === 3 || parts.length === 4)) {
      const alpha = parts.length === 4 ? arg(parts[3], 1) : 1;
      if (alpha !== null) {
        const a = clampAlpha(alpha);
        if (name === "rgb" || name === "rgba") {
          const r = arg(parts[0], 255);
          const g = arg(parts[1], 255);
          const b = arg(parts[2], 255);
          if (r !== null && g !== null && b !== null) return { r: byte(r), g: byte(g), b: byte(b), a };
        } else if (POLAR_FNS.has(name)) {
          const h = arg(parts[0], 360);
          const x = arg(parts[1], 1);
          const y = arg(parts[2], 1);
          if (h !== null && x !== null && y !== null) {
            const hue = wrapHue(h);
            const sat = clamp(x, 0, 1);
            const third = clamp(y, 0, 1);
            return name.startsWith("hsl") ? hslaToRgba(hue, sat, third, a) : hsvaToRgba({ h: hue, s: sat, v: third, a });
          }
        }
      }
    }
  }
  warn(
    `parseColor: cannot parse "${css}". Supported: #hex, rgb()/rgba(), hsl()/hsla(), hsb()/hsv(), transparent. Named colours are not supported \u2014 pass a hex value.`
  );
  return null;
}
function rawRgbaToHsva({ r, g, b, a }) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * ((g - b) / d % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return { h: wrapHue(h), s: max === 0 ? 0 : d / max, v: max / 255, a };
}
function rgbaToHsva(rgba, prev) {
  const hsva = rawRgbaToHsva(rgba);
  if (prev === void 0) return hsva;
  if (hsva.s === 0) hsva.h = prev.h;
  if (hsva.v === 0) {
    hsva.h = prev.h;
    hsva.s = prev.s;
  }
  return hsva;
}
function hsvaToRgba({ h, s, v, a }) {
  const hue = wrapHue(h) / 60;
  const c = clamp(v, 0, 1) * clamp(s, 0, 1);
  const x = c * (1 - Math.abs(hue % 2 - 1));
  const m = clamp(v, 0, 1) - c;
  const i = Math.floor(hue) % 6;
  const rgb = i === 0 ? [c, x, 0] : i === 1 ? [x, c, 0] : i === 2 ? [0, c, x] : i === 3 ? [0, x, c] : i === 4 ? [x, 0, c] : [c, 0, x];
  return { r: byte((rgb[0] + m) * 255), g: byte((rgb[1] + m) * 255), b: byte((rgb[2] + m) * 255), a: clampAlpha(a) };
}
function hslaToRgba(h, s, l, a) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hue = wrapHue(h) / 60;
  const x = c * (1 - Math.abs(hue % 2 - 1));
  const m = l - c / 2;
  const i = Math.floor(hue) % 6;
  const rgb = i === 0 ? [c, x, 0] : i === 1 ? [x, c, 0] : i === 2 ? [0, c, x] : i === 3 ? [0, x, c] : i === 4 ? [x, 0, c] : [c, 0, x];
  return { r: byte((rgb[0] + m) * 255), g: byte((rgb[1] + m) * 255), b: byte((rgb[2] + m) * 255), a: clampAlpha(a) };
}
function rgbaToHsl({ r, g, b }) {
  const { h, v, s: sv } = rawRgbaToHsva({ r, g, b, a: 1 });
  const l = v * (1 - sv / 2);
  const s = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return { h, s, l };
}
var hex2 = (n) => byte(n).toString(16).padStart(2, "0");
function toHex({ r, g, b, a }) {
  const rgb = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  return a < 1 ? `${rgb}${hex2(clampAlpha(a) * 255)}` : rgb;
}
var trim = (n) => String(Number(n.toFixed(2)));
function formatColor(rgba, format) {
  const { r, g, b, a } = rgba;
  const alpha = clampAlpha(a);
  switch (format) {
    case "hex": {
      return toHex(rgba);
    }
    case "rgb": {
      return alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${trim(alpha)})` : `rgb(${r}, ${g}, ${b})`;
    }
    case "css": {
      return alpha < 1 ? `rgb(${r} ${g} ${b} / ${trim(alpha)})` : `rgb(${r} ${g} ${b})`;
    }
    case "hsl": {
      const { h, s, l } = rgbaToHsl(rgba);
      const head = `${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`;
      return alpha < 1 ? `hsla(${head}, ${trim(alpha)})` : `hsl(${head})`;
    }
    case "hsb": {
      const { h, s, v } = rawRgbaToHsva(rgba);
      const head = `${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(v * 100)}%`;
      return alpha < 1 ? `hsb(${head}, ${trim(alpha)})` : `hsb(${head})`;
    }
  }
}
function sameColor(a, b) {
  const x = parseColor(a);
  const y = parseColor(b);
  if (x === null || y === null) return false;
  return x.r === y.r && x.g === y.g && x.b === y.b && x.a === y.a;
}
function hueColor(h) {
  return toHex(hsvaToRgba({ h, s: 1, v: 1, a: 1 }));
}
function toLinear(v) {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}
function relativeLuminance({ r, g, b }) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}
function readableOn(rgba) {
  return relativeLuminance(rgba) > 0.1791 ? "dark" : "light";
}
function sortStops(stops) {
  return [...stops].sort((a, b) => a.offset - b.offset);
}
function sampleStops(stops, offset) {
  const sorted = sortStops(stops);
  const first = sorted[0];
  const last = sorted.at(-1);
  if (first === void 0 || last === void 0) return "#000000";
  const at = clamp(offset, 0, 1);
  if (at <= first.offset) return first.color;
  if (at >= last.offset) return last.color;
  let lo = first;
  let hi = last;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (at >= a.offset && at <= b.offset) {
      lo = a;
      hi = b;
      break;
    }
  }
  const span = hi.offset - lo.offset;
  const t = span === 0 ? 0 : (at - lo.offset) / span;
  const A = parseColor(lo.color, { quiet: true }) ?? BLACK;
  const B = parseColor(hi.color, { quiet: true }) ?? BLACK;
  return toHex({
    r: byte(A.r + (B.r - A.r) * t),
    g: byte(A.g + (B.g - A.g) * t),
    b: byte(A.b + (B.b - A.b) * t),
    a: clampAlpha(A.a + (B.a - A.a) * t)
  });
}
function reverseStops(stops) {
  return sortStops(stops.map((s) => ({ color: s.color, offset: clamp(1 - s.offset, 0, 1) })));
}
var GRADIENT_FN = {
  linear: "linear-gradient",
  radial: "radial-gradient",
  angular: "conic-gradient",
  // `diamond` has NO CSS primitive. A `closest-side` radial is the standard approximation and the
  // shape a design tool exports it as; record it rather than pretend the mapping is exact.
  diamond: "radial-gradient"
};
var SEED_HUE_TURN = 60;
var SEED_VALUE_STEP = 0.42;
function seedSecondStop(color) {
  const hsva = rgbaToHsva(parseColor(color, { quiet: true }) ?? BLACK);
  const flat = hsva.s < 0.08 || hsva.v < 0.2;
  const v = flat ? hsva.v <= 0.5 ? hsva.v + SEED_VALUE_STEP : hsva.v - SEED_VALUE_STEP : hsva.v;
  return toHex(hsvaToRgba({ ...hsva, h: hsva.h + SEED_HUE_TURN, v }));
}
function convertKind(value, to) {
  if (value.kind === to) return value;
  if (to === "solid") {
    return { kind: "solid", color: value.kind === "gradient" ? value.stops[0]?.color ?? "#000000" : "#000000" };
  }
  const color = value.kind === "solid" ? value.color : "#000000";
  return {
    kind: "gradient",
    type: "linear",
    angle: 90,
    stops: [
      { color, offset: 0 },
      // The far stop is the SAME colour one hue step round, so the first paint reads as a gradient
      // OF the colour the user had — two ends, both opaque, neither one they have to go and fix.
      { color: seedSecondStop(color), offset: 1 }
    ]
  };
}
function toCss(value) {
  if (value.kind === "solid") return value.color;
  const stops = value.stops.map((s) => `${s.color} ${Math.round(clamp(s.offset, 0, 1) * 100)}%`).join(", ");
  const deg = Math.round(wrapHue(value.angle));
  if (value.type === "linear") return `linear-gradient(${deg}deg, ${stops})`;
  if (value.type === "angular") return `conic-gradient(from ${deg}deg, ${stops})`;
  return `${GRADIENT_FN[value.type]}(${value.type === "diamond" ? "closest-side, " : ""}${stops})`;
}
function splitTopLevel(body) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      out.push(body.slice(start, i));
      start = i + 1;
    }
  }
  out.push(body.slice(start));
  return out.map((x) => x.trim()).filter((x) => x !== "");
}
function parseStop(token, fallback) {
  const m = /^(.*?)\s+(-?[\d.]+)%$/.exec(token);
  const colorText = (m ? m[1] : token) ?? "";
  const rgba = parseColor(colorText, { quiet: true });
  if (rgba === null) return null;
  const pct = m ? Number(m[2]) : fallback * 100;
  if (!Number.isFinite(pct)) return null;
  return { color: toHex(rgba), offset: clamp(pct / 100, 0, 1) };
}
function unsupportedGradient(fn, head) {
  if (/^(to|at)\b/i.test(head)) return "a keyword direction (`to bottom right`) \u2014 pass an angle in degrees";
  if (/\bin\s+(oklab|oklch|lab|lch|srgb|hsl)\b/i.test(head)) return "an interpolation hint (`in oklab`) \u2014 the colour space is not part of the value";
  if (fn === "radial-gradient" && /\b(circle|ellipse|farthest|closest-corner)\b|\bat\b/i.test(head)) {
    return "a radial shape or position (`circle at 30% 40%`) \u2014 only the bare form and `closest-side` are held";
  }
  return null;
}
function parseCss(css) {
  const s = css.trim();
  const grad = /^([a-z-]*gradient)\s*\((.*)\)$/is.exec(s);
  if (grad) {
    const fn = (grad[1] ?? "").toLowerCase();
    const parts = splitTopLevel(grad[2] ?? "");
    const warn = (why) => {
      devWarn(`parseCss: cannot parse "${s.slice(0, 48)}\u2026" \u2014 it carries ${why}.`);
      return null;
    };
    const head = parts[0] ?? "";
    const refused = unsupportedGradient(fn, head);
    if (refused !== null) return warn(refused);
    let type = null;
    let angle = 0;
    let rest = parts;
    switch (fn) {
      case "linear-gradient": {
        type = "linear";
        const deg = /^(-?[\d.]+)deg$/i.exec(head);
        if (deg) {
          angle = Number(deg[1]);
          rest = parts.slice(1);
        }
        break;
      }
      case "conic-gradient": {
        type = "angular";
        const from = /^from\s+(-?[\d.]+)deg$/i.exec(head);
        if (from) {
          angle = Number(from[1]);
          rest = parts.slice(1);
        }
        break;
      }
      case "radial-gradient": {
        if (/^closest-side$/i.test(head)) {
          type = "diamond";
          rest = parts.slice(1);
        } else {
          type = "radial";
        }
        break;
      }
      default: {
        return warn(`an unsupported gradient function (\`${fn}\`)`);
      }
    }
    const stops = [];
    for (const [i, token] of rest.entries()) {
      if (/^-?[\d.]+%$/.test(token)) return warn("a bare-percentage interpolation hint between two stops");
      const stop = parseStop(token, rest.length === 1 ? 0 : i / (rest.length - 1));
      if (stop === null) return warn(`a stop this parser cannot read (\`${token.slice(0, 24)}\`)`);
      stops.push(stop);
    }
    if (stops.length < 2) return warn("fewer than two stops");
    return { kind: "gradient", type: type ?? "linear", angle: wrapHue(angle), stops };
  }
  const rgba = parseColor(s);
  return rgba === null ? null : { kind: "solid", color: toHex(rgba) };
}

export { BLACK, COLOR_FORMATS, clampAlpha, convertKind, formatColor, hsvaToRgba, hueColor, parseColor, parseCss, readableOn, relativeLuminance, reverseStops, rgbaToHsva, sameColor, sampleStops, sortStops, toCss, toHex };
//# sourceMappingURL=chunk-UHSGD4CD.js.map
//# sourceMappingURL=chunk-UHSGD4CD.js.map