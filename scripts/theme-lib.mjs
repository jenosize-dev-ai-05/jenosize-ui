// jenosizeui — ONE parser for the token layer.
//
// `src/styles/theme.css` is the source of truth for every colour in the system (AGENTS §7). Several
// gates and generators need to know two things about it: WHAT IS DECLARED (the vocabulary) and WHAT
// IT RESOLVES TO (the pixels). Before this file, each of them answered the first question by
// hard-coding a token STEM as a regex literal — `bg-bg|text-fg|ring-ring|border-border` in
// `check-styles.mjs`, `border-border`/`ring-border`/`bg-bg` in `check-playground-surfaces.mjs`.
//
// That is the single most dangerous shape a gate can have, because a stale stem does not make the
// gate FAIL — it makes the gate MATCH NOTHING and then print its success line. `check-styles.mjs` is
// the only gate that proves every semantic utility survives into the shipped `dist/styles.css`, i.e.
// the only thing that can catch a corrupted class name like `text-primary-muted` — a valid-LOOKING
// utility that resolves to nothing, with no build error, no type error and no lint error. A rename
// that retires those four stems would have blinded exactly that gate in exactly the commit that
// needed it.
//
// So: derive the vocabulary from `theme.css`, never spell it a second time. Where a gate must still
// NAME a role (because the knowledge is semantic — "the neutral border role", "the surface fills" —
// and no parser can derive it), it names it through `assertDeclared()`, which fails loudly if
// `theme.css` no longer declares it. A gate that matched nothing is broken, not green.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const THEME_PATH = join(ROOT, "src/styles/theme.css");
/** Tailwind's own `@theme default` block. Under a stock-palette base the ramps live HERE, not in
 *  ours, so a resolver that reads only `theme.css` returns null for every role and reports the whole
 *  sweep as "failed to resolve". Parsed as a FALLBACK only — see `readTheme().stock`. */
export const TAILWIND_THEME_PATH = join(ROOT, "node_modules/tailwindcss/theme.css");

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");

/**
 * The body of a top-level rule, brace-matched.
 *
 * Matches the selector followed IMMEDIATELY by `{` — so `.dark` finds the real `.dark { … }` rule
 * and not the `.dark` substring inside `@custom-variant dark (&:where(.dark, .dark *))` at the top
 * of the file.
 */
function block(css, selector) {
  const re = new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{");
  const m = re.exec(css);
  if (!m) return "";
  const open = m.index + m[0].length - 1;
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") {
      depth--;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  return "";
}

/**
 * Every custom-property declaration in a block, in source order.
 *
 * The character class includes `_` deliberately. Untitled UI's role grammar is built on it —
 * `_hover`, `_alt`, `_on-brand`, `_subtle` — and a class of `[a-z0-9-]` drops EVERY underscore-
 * suffixed role silently: it never enters the map, so its contrast pairs cannot resolve AND the
 * theme-parity sweep passes vacuously for it (a light-only `_hover` with no dark pairing is never
 * flagged, because it was never in `LIGHT.keys()`).
 */
function parseVars(body, prefix = "--") {
  const map = new Map();
  const re = new RegExp(`(${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[a-z0-9_-]+)\\s*:\\s*([^;]+);`, "gi");
  let m;
  while ((m = re.exec(stripComments(body)))) map.set(m[1], m[2].trim());
  return map;
}

let _theme = null;

/**
 * `{ light, dark, stock, order }` for `src/styles/theme.css`.
 *
 * `light` is the `@theme` block, `dark` the `.dark` block, `order` the light block's declaration
 * order (what a generated doc should print). `stock` is Tailwind's own palette, parsed separately
 * and consulted ONLY as a resolution fallback — it must never be iterated by a theme-parity sweep,
 * or all ~242 stock stops get reported as "declared in light, missing a .dark pairing".
 */
export function readTheme() {
  if (_theme) return _theme;
  const css = readFileSync(THEME_PATH, "utf8");
  const light = parseVars(block(css, "@theme"));
  const dark = parseVars(block(css, ".dark"));

  // Tailwind's block header is `@theme default {`, so `block("@theme")` will not match it — sweep
  // the whole file instead.
  let stock = new Map();
  try {
    stock = parseVars(readFileSync(TAILWIND_THEME_PATH, "utf8"), "--color-");
  } catch {
    /* Tailwind not installed (CI without node_modules) — local declarations still resolve. */
  }

  _theme = { css, light, dark, stock, order: [...light.keys()] };
  return _theme;
}

const key = (name) => (name.startsWith("--") ? name : `--color-${name}`);

/** The raw declared value of a custom property in a theme; dark falls back to light, then to Tailwind's stock palette. */
export function valueOf(name, theme) {
  const { light, dark, stock } = readTheme();
  const k = key(name);
  const local = theme === "dark" ? (dark.get(k) ?? light.get(k)) : light.get(k);
  return local ?? stock.get(k);
}

// ─────────────────────────── colour resolution ───────────────────────────────
export function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const int = parseInt(h.slice(0, 6), 16);
  const a = h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255, a };
}

/** OKLCH → sRGB (0..255). Reproduces Tailwind's stock stops exactly (`oklch(57.7% 0.245 27.325)` → `#e7000b`). */
export function oklchToRgb(L, C, H, a = 1) {
  const hr = (H * Math.PI) / 180;
  const l_ = L + 0.3963377774 * (C * Math.cos(hr)) + 0.2158037573 * (C * Math.sin(hr));
  const m_ = L - 0.1055613458 * (C * Math.cos(hr)) - 0.0638541728 * (C * Math.sin(hr));
  const s_ = L - 0.0894841775 * (C * Math.cos(hr)) - 1.291485548 * (C * Math.sin(hr));
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const lin = [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const g = (u) => {
    const c = u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055;
    return Math.max(0, Math.min(255, Math.round(c * 255)));
  };
  return { r: g(lin[0]), g: g(lin[1]), b: g(lin[2]), a };
}

/** Resolve a CSS colour VALUE string → `{ r, g, b, a }` in sRGB (`a` unmultiplied), or null. */
export function resolveValue(value, theme, seen = new Set()) {
  if (value == null) return null;
  const v = value.trim();
  if (v.startsWith("#")) return hexToRgb(v);

  let mm = v.match(/^var\(\s*(--[a-z0-9_-]+)\s*(?:,\s*([^)]+))?\)$/i);
  if (mm) {
    const ref = mm[1];
    if (seen.has(ref)) return null;
    seen.add(ref);
    const rv = valueOf(ref, theme) ?? mm[2];
    return rv ? resolveValue(rv, theme, seen) : null;
  }

  // color-mix(in oklab|srgb, <color> P%, transparent) → base colour at alpha P%.
  mm = v.match(/^color-mix\(\s*in\s+\w+\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*transparent\s*\)$/i);
  if (mm) {
    const base = resolveValue(mm[1], theme, seen);
    if (!base) return null;
    return { ...base, a: base.a * (parseFloat(mm[2]) / 100) };
  }

  mm = v.match(/^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)$/i);
  if (mm) {
    const L = mm[1].endsWith("%") ? parseFloat(mm[1]) / 100 : parseFloat(mm[1]);
    return oklchToRgb(L, parseFloat(mm[2]), parseFloat(mm[3]), mm[4] ? parseFloat(mm[4]) : 1);
  }

  mm = v.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[/,]\s*([\d.]+))?\)$/i);
  if (mm) return { r: +mm[1], g: +mm[2], b: +mm[3], a: mm[4] ? parseFloat(mm[4]) : 1 };

  return null; // url(), keywords, unparseable
}

/** Resolve a token NAME (short `fg` or full `--color-fg`) in a theme. No compositing — see `over()`. */
export const resolve = (name, theme) => resolveValue(valueOf(name, theme), theme);

/** Composite a possibly-translucent colour over an opaque backdrop. */
export const over = (fg, bg) => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});

export function luminance({ r, g, b }) {
  const f = (c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function ratio(fg, bg) {
  const L1 = luminance(fg);
  const L2 = luminance(bg);
  const [hi, lo] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (hi + 0.05) / (lo + 0.05);
}

/** `{r,g,b,a}` → `#rrggbb` (or `#rrggbbaa` when translucent). For reports and generated docs. */
export function toHex({ r, g, b, a = 1 }) {
  const h = (n) =>
    Math.round(Math.max(0, Math.min(255, n)))
      .toString(16)
      .padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}${a < 1 ? h(a * 255) : ""}`;
}

// ─────────────────────────── the vocabulary ──────────────────────────────────

/**
 * The primitive ramps `theme.css` DECLARES, derived rather than listed.
 *
 * A ramp is a single-segment family (`gray`, `brand`, `error` — never `utility-red` or
 * `illustration-gray`, which contain a hyphen) carrying three or more numeric stops of 2–3 digits.
 * The digit width is what keeps `illustration-gray-1..4` out; the single-segment rule is what keeps
 * `utility-<hue>-<stop>` out once the utility layer becomes a real ramp.
 */
export function rampNames() {
  const { light } = readTheme();
  const families = new Map();
  for (const name of light.keys()) {
    const m = /^--color-([a-z]+)-(\d{2,3})$/.exec(name);
    if (m) families.set(m[1], (families.get(m[1]) ?? 0) + 1);
  }
  return [...families].filter(([, n]) => n >= 3).map(([f]) => f);
}

/** True for a primitive ramp stop (`--color-gray-500`), false for a semantic role. */
export function isPrimitive(name) {
  const ramps = new Set(rampNames());
  const m = /^--color-([a-z]+)-(\d{2,3})$/.exec(name);
  return !!m && ramps.has(m[1]);
}

/**
 * Every non-primitive `--color-*` short name, **sorted longest-first**.
 *
 * Longest-first is not cosmetic: `bg` is a strict prefix of 27 other roles and `fg` of 20, so any
 * alternation that offers the short one first matches `bg` inside `bg-brand-soft` and stops there.
 */
export function roleNames() {
  const { light } = readTheme();
  return [...light.keys()]
    .filter((n) => n.startsWith("--color-") && !isPrimitive(n))
    .map((n) => n.slice("--color-".length))
    .sort((a, b) => b.length - a.length || a.localeCompare(b));
}

/**
 * Every Tailwind v4 utility prefix that consumes the `--color-*` namespace.
 *
 * Verified empirically against the installed Tailwind (4.3.1) by compiling `<prefix>-<token>` for a
 * probe token and checking which rules were emitted — all 26 below produced one. Sorted
 * longest-first for the same reason `roleNames()` is: `border` is a strict prefix of `border-b`.
 */
export const PROPERTY_PREFIXES = [
  "inset-shadow",
  "ring-offset",
  "decoration",
  "placeholder",
  "inset-ring",
  "border-x",
  "border-y",
  "border-s",
  "border-e",
  "border-t",
  "border-r",
  "border-b",
  "outline",
  "divide",
  "shadow",
  "accent",
  "border",
  "stroke",
  "caret",
  "text",
  "fill",
  "ring",
  "via",
  "bg",
  "from",
  "to",
].sort((a, b) => b.length - a.length || a.localeCompare(b));

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * A regex matching any utility that names one of OUR semantic roles, with any leading variants
 * (`hover:`, `data-[checked]:`, `group-hover/row:`) and any trailing opacity modifier (`/80`).
 *
 * Built from `PROPERTY_PREFIXES × roleNames()` rather than from a hard-coded stem list, so it can
 * never go stale — and so it covers the CROSS-LAYER spellings (`stroke-border`, `fill-fg-subtle`,
 * `divide-border`, `bg-border`, `ring-bg`) that a family-scoped pattern misses. Those are live and
 * numerous; a count built without them is low.
 *
 * Both boundaries are guarded. `:` is excluded from the left lookbehind so the bare tail of
 * `hover:bg-bg-brand-hover` is not ALSO reported as its own class. The right guard excludes `/`
 * (an opacity modifier is part of the class, and is captured) and `_` (a role may legally end
 * before one).
 */
export function semanticUtilityRe() {
  const prefixes = PROPERTY_PREFIXES.map(esc).join("|");
  const roles = roleNames().map(esc).join("|");
  const variant = "(?:[a-z0-9-]+(?:\\/[a-z0-9-]+)?(?:\\[[^\\]\\s]*\\])?:)*";
  const opacity = "(?:\\/(?:\\d{1,3}|\\[[^\\]\\s]*\\]))?";
  return new RegExp(`(?<![\\w:/\\-[])(${variant}(?:${prefixes})-(?:${roles})${opacity})(?![\\w-])`, "g");
}

/**
 * Fail if a gate names a role `theme.css` does not declare.
 *
 * The whole failure class this file exists to prevent is a gate whose vocabulary went stale and so
 * matched NOTHING while printing its success line. Where the knowledge is semantic and cannot be
 * derived ("the neutral border role"), a gate may still name it — but it must assert it, so a rename
 * that forgets the gate fails LOUD instead of going quiet.
 */
export function assertDeclared(names, label) {
  const { light } = readTheme();
  const missing = [...names].filter((n) => !light.has(key(n)));
  if (!missing.length) return;
  console.error(`✖ ${label} names ${missing.length} token(s) that src/styles/theme.css does not declare:\n`);
  for (const n of missing) console.error(`  --color-${n.replace(/^--color-/, "")}`);
  console.error(`\n  A gate that names a retired token matches NOTHING and then reports success.`);
  console.error(`  Update the gate's own vocabulary, or derive it from theme-lib's roleNames().\n`);
  process.exit(1);
}
