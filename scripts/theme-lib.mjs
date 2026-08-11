// jenosize-ui — ONE parser for the token layer.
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
  /*
   * Two things this has to get right, both learned the hard way.
   *
   * `[a-z\s]*` absorbs an at-rule's OPTIONS — `@theme static { … }`. The keyword is load-bearing
   * (see the header of `theme.css`), and a parser that only accepted a bare `@theme {` read an
   * EMPTY theme and took every token gate quiet with it — no error, just zero roles.
   *
   * And the search runs over a COMMENT-STRIPPED copy. `theme.css` is a heavily annotated file whose
   * comments discuss the very syntax being matched, so a prose mention of `@theme {` sat earlier in
   * the file than the real block and won. Positions are preserved (each comment is replaced by
   * spaces of the same length), so every index still points into the original text — which is what
   * the returned slice is taken from, comments and all. The BRACE WALK reads the stripped copy for
   * the same reason the search does: a `{` inside prose would throw the depth off and end the block
   * in the wrong place.
   */
  const scan = css.replace(/\/\*[\s\S]*?\*\//g, (c) => " ".repeat(c.length));
  const re = new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[a-z\\s]*\\{");
  const m = re.exec(scan);
  if (!m) return "";
  const open = m.index + m[0].length - 1;
  let depth = 0;
  for (let i = open; i < scan.length; i++) {
    if (scan[i] === "{") depth++;
    else if (scan[i] === "}") {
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

let _stock = null;
function stockPalette() {
  if (_stock) return _stock;
  // Tailwind's block header is `@theme default {`, so `block("@theme")` will not match it — sweep
  // the whole file instead.
  try {
    _stock = parseVars(readFileSync(TAILWIND_THEME_PATH, "utf8"), "--color-");
  } catch {
    _stock = new Map(); // Tailwind not installed — local declarations still resolve.
  }
  return _stock;
}

/**
 * Parse a `theme.css` TEXT into `{ light, dark, stock, order }`.
 *
 * Taking text rather than a path is what lets a caller resolve TWO versions of the file at once —
 * which is the only way to prove a rename moved no pixels: resolve every role against `HEAD`'s
 * theme.css and against the working tree's, then compare per role. `readTheme()` below is the
 * on-disk instance every gate uses.
 */
export function parseThemeText(css) {
  const light = parseVars(block(css, "@theme"));
  const dark = parseVars(block(css, ".dark"));
  // `stock` is Tailwind's own palette, consulted ONLY as a resolution fallback — it must never be
  // iterated by a theme-parity sweep, or all ~242 stock stops get reported as "declared in light,
  // missing a .dark pairing".
  return { css, light, dark, stock: stockPalette(), order: [...light.keys()] };
}

let _theme = null;

/** `{ light, dark, stock, order }` for `src/styles/theme.css`. */
export function readTheme() {
  if (!_theme) _theme = parseThemeText(readFileSync(THEME_PATH, "utf8"));
  return _theme;
}

const key = (name) => (name.startsWith("--") ? name : `--color-${name}`);

/** A `{ valueOf, resolveValue, resolve }` triple bound to a parsed theme — see `parseThemeText`. */
export function makeResolver(theme) {
  const valueOfIn = (name, mode) => {
    const k = key(name);
    const local = mode === "dark" ? (theme.dark.get(k) ?? theme.light.get(k)) : theme.light.get(k);
    return local ?? theme.stock.get(k);
  };
  const resolveValueIn = (value, mode, seen = new Set()) => resolveWith(valueOfIn, value, mode, seen);
  return {
    valueOf: valueOfIn,
    resolveValue: resolveValueIn,
    resolve: (name, mode) => resolveValueIn(valueOfIn(name, mode), mode),
  };
}

/** The raw declared value of a custom property in a theme; dark falls back to light, then to Tailwind's stock palette. */
export function valueOf(name, theme) {
  return makeResolver(readTheme()).valueOf(name, theme);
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
function resolveWith(lookup, value, theme, seen = new Set()) {
  if (value == null) return null;
  const v = value.trim();
  if (v.startsWith("#")) return hexToRgb(v);

  let mm = v.match(/^var\(\s*(--[a-z0-9_-]+)\s*(?:,\s*([^)]+))?\)$/i);
  if (mm) {
    const ref = mm[1];
    if (seen.has(ref)) return null;
    seen.add(ref);
    const rv = lookup(ref, theme) ?? mm[2];
    return rv ? resolveWith(lookup, rv, theme, seen) : null;
  }

  // color-mix(in oklab|srgb, <color> P%, transparent) → base colour at alpha P%.
  mm = v.match(/^color-mix\(\s*in\s+\w+\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*transparent\s*\)$/i);
  if (mm) {
    const base = resolveWith(lookup, mm[1], theme, seen);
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

export const resolveValue = (value, theme, seen = new Set()) => resolveWith(valueOf, value, theme, seen);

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

/**
 * The property-scoped mirror namespaces, and the utility prefixes each one emits.
 *
 * `--background-color-primary` emits ONLY `bg-primary` — one namespace, one prefix. The edge
 * namespaces are three because UUI declares the same role into all of `--border-color-*`,
 * `--ring-color-*` and `--outline-color-*`, so one role is legally spelled three ways.
 */
const MIRROR_NAMESPACES = [
  ["--background-color-", ["bg"]],
  ["--text-color-", ["text"]],
  ["--border-color-", ["border"]],
  ["--ring-color-", ["ring"]],
  ["--outline-color-", ["outline"]],
];

/**
 * Every SHORT class name the mirror layer makes legal (`bg-primary`, `text-secondary_hover`,
 * `ring-brand-solid`), derived from what `theme.css` declares.
 *
 * Missing this is how `check-styles.mjs` went blind a SECOND time: after the rename most call sites
 * use the short spelling, which is not a `--color-*` role at all, so a pattern built only from
 * `roleNames()` matched 88 of 204 utilities and reported completeness over the 88.
 */
export function mirrorClasses() {
  const { light } = readTheme();
  const out = new Set();
  for (const [ns, prefixes] of MIRROR_NAMESPACES) {
    for (const name of light.keys()) {
      if (!name.startsWith(ns)) continue;
      for (const p of prefixes) out.add(`${p}-${name.slice(ns.length)}`);
    }
  }
  return [...out];
}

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
  // Longest-first so `bg-secondary-solid` is offered before `bg-secondary`.
  const short = mirrorClasses()
    .sort((a, b) => b.length - a.length || a.localeCompare(b))
    .map(esc)
    .join("|");
  const variant = "(?:[a-z0-9-]+(?:\\/[a-z0-9-]+)?(?:\\[[^\\]\\s]*\\])?:)*";
  const opacity = "(?:\\/(?:\\d{1,3}|\\[[^\\]\\s]*\\]))?";
  // Two branches: the LONG spelling (any property prefix × any `--color-*` role) and the SHORT
  // spelling the mirror layer emits. Both are live and both must be counted.
  return new RegExp(`(?<![\\w:/\\-[])(${variant}(?:(?:${prefixes})-(?:${roles})|(?:${short}))${opacity})(?![\\w-])`, "g");
}

/**
 * Every class name the token layer can legally produce — the regex's own vocabulary.
 *
 * Exists so a gate can SELF-TEST: run the pattern over this list and require every entry to match
 * itself. `used.size === 0` catches total blindness; this catches PARTIAL blindness, which is the
 * more dangerous kind because the gate still prints a plausible number.
 */
export function allSemanticClasses() {
  const out = new Set(mirrorClasses());
  for (const p of PROPERTY_PREFIXES) for (const r of roleNames()) out.add(`${p}-${r}`);
  return [...out];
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
