#!/usr/bin/env node
/**
 * The house-colour-as-a-VALUE gate — two rules over every `var(--color-…)` we write.
 *
 * `src/lib/token.ts` exists because of one fact, stated in its own header: **`var(--color-nope)` is
 * perfectly valid CSS.** It does not throw, it does not warn, no gate fails, and the declaration is
 * simply invalid at computed-value time — so the element keeps its inherited colour and the mistake
 * ships. `token()` closes that hole by making the NAME a generated union checked at compile time.
 * Nothing, until now, made anyone use it.
 *
 * **Rule 1 — a `--color-*` reference must NAME A DECLARED TOKEN.** Universal, and the one that
 * catches the silent failure outright. It applies even where `token()` cannot reach, which is most of
 * the real occurrences: a Tailwind arbitrary value (`[--rule-image:…var(--color-border-secondary)…]`)
 * has to be LITERAL text, because Tailwind v4 finds class candidates by scanning source and a
 * template-interpolated class is invisible to it — so `token()` is impossible there and a typo would
 * otherwise be caught by nothing at all.
 *
 * **Rule 2 — a reference used as a VALUE must go through `token()`.** Where the string is not a class
 * (an SVG `stroke`, an inline `style`, a palette entry, a swatch), the interpolation objection does
 * not apply and there is no reason to hand-write the string the helper returns. Same string either
 * way; only one of them is checked.
 *
 * **Rule 2 fires only when a string literal's ENTIRE value is one `var(--color-…)`** — `"var(--color-x)"`,
 * not a var buried in a longer string. That is a deliberate under-reach, and the alternative was worse:
 * the playground is full of TEACHING prose and code samples that name the raw form on purpose
 * (`HelperPage` shows `token("utility-blue-600"); // ✓ "var(--color-utility-blue-600)"`, `TabsPage`
 * describes its default backdrop in a `description=`), and every heuristic for "is this prose" was
 * guesswork. The exact-literal test needs no guessing: a whole-string var IS a colour being used as a
 * value, and nothing else is.
 *
 * What that misses, stated rather than hidden: a var inside a longer string — a test asserting a class
 * fragment (`toContain("0_0_0_4px_var(--color-fg-brand-secondary)")`) — is NOT flagged, even though
 * `token()` would improve it. Rule 1 still checks the name there, which is the half that can fail
 * silently.
 *
 * **Scope is `src/` and `playground/` TypeScript, deliberately not `docs/` and not the stylesheets.**
 * The docs are where the hazard is EXPLAINED, so they legitimately contain `var(--color-nope)` and a
 * misspelled `var(--color-brnad-600)` as counter-examples; a gate over prose would be a
 * false-positive machine, and `pnpm docs:check` owns the docs' own concern. The `.css` files are the
 * DECLARATION layer — `theme.css` and the generated scope sheets are what make the names exist, and
 * `pnpm tokens:check` already proves they are in sync — so they are READ for what they declare rather
 * than checked for what they reference. `scripts/` is out too, and for the third distinct reason:
 * the gate scripts are where the RULE is written down, so several of them quote `--color-*` names in
 * prose and in matcher source (`check-styles.mjs`, `build-tokens.mjs`, `token-rename-map.json`) —
 * and none of them ships a colour to a browser, which is the failure rule 1 exists to catch. An
 * exclusion costs a written reason; this is it.
 *
 * **Both rules read `ColorToken`, the generated union**, and that includes Tailwind's stock palette
 * being ABSENT from it. `--color-neutral-50` and friends resolve at build time but are only emitted
 * when some class pulls them in, so they are names that work right up until nothing uses them — the
 * union omits them deliberately, and a `.tsx` naming one should indeed fail here: §7 forbids a raw ramp
 * stop in a component anyway. (An earlier draft harvested the declared set from the stylesheets, on the
 * theory that a sheet may reference a name the union omits. With `.css` out of the scan set it added
 * exactly zero names and its branch never fired, so it was deleted rather than kept as decoration.)
 *
 * Escape hatch, the same shape as `/* raw-ramp-ok: … *\/` and `/* surface-ok: … *\/`:
 * annotate the line `/* token-ok: <reason> *\/`. A deliberate counter-example in a demo is the
 * expected use — it makes "this token does not exist, that IS the point" a written statement rather
 * than a thing a reader has to infer.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const CHECK = process.argv.includes("--check");

/* The scan roots ARE the coverage claim (see docs/… and the sibling gates): name them, and say why
 * anything omitted is omitted, rather than leaving a silent gap. */
const ROOTS = ["src", "playground"];
const EXTS = new Set([".ts", ".tsx"]);

/** Files that legitimately hold the raw form, each for a structural reason. */
const EXEMPT = [
  // The helper itself. `token()` BUILDS the string; it is the one place that must.
  "src/lib/token.ts",
];

/**
 * Anything GENERATED, by the house `.generated.` convention.
 *
 * Not a convenience: a generated file is not a place anyone can take advice. `token.generated.ts` IS
 * the union, and `playground/foundations/tokens.generated.ts` records each role's `authored:` value
 * verbatim — 175 of them, Tailwind's stock stops included — as DATA about the stylesheet rather than as
 * a reference to it. Telling the emitter to call `token()` would be telling it to stop recording what
 * `theme.css` actually says.
 */
/* Matched on the BASENAME, not the whole path. `rel.includes(".generated.")` was a substring probe
 * over the full relative path, so any file under a directory whose name happened to contain
 * `.generated.` would have been skipped WHOLESALE — both rules, no count, no report. A skip that
 * broad is exactly the "glob that matches nothing" failure this file's own header warns about, and
 * it would have been invisible: the tick reads the same either way. */
const isGenerated = (rel) => /(^|\/)[^/]*\.generated\.[^/]*$/.test(rel);

const ANNOTATION = /\/\*\s*token-ok:\s*\S/;

/**
 * A waiver covers its own line OR THE ONE ABOVE, matching the repo's existing `/* raw-ramp-ok: … *\/`
 * and `/* surface-ok: … *\/` convention — and it has to, because the reason usually does not fit
 * beside the code. The three real waivers are all on `HelperPage`, where an undeclared token is
 * RENDERED on purpose so a reader can watch it silently not paint.
 *
 * A multi-line waiver comment is matched by its LAST line, which is the one that sits against the code.
 */
const waived = (original, index) =>
  ANNOTATION.test(original[index] ?? "") || ANNOTATION.test(original[index - 1] ?? "") || ANNOTATION.test(original[index - 2] ?? "");

/* ------------------------------------------------------------------ the declared set */

/** Every name `token()` can take — the generated closed union. Governs BOTH rules. */
function tokenUnion() {
  const src = readFileSync(join(ROOT, "src/lib/token.generated.ts"), "utf8");
  const names = new Set();
  for (const m of src.matchAll(/^\s*\|\s*"([^"]+)"/gm)) names.add(m[1]);
  if (names.size === 0) {
    console.error("✖ could not read any token from src/lib/token.generated.ts — run `pnpm tokens`.");
    process.exit(1);
  }
  return names;
}

/* ------------------------------------------------------------------ reading a file */

/**
 * Blank out comments, keeping the line/column geometry so a reported line number is still right.
 *
 * Prose is where the hazard gets EXPLAINED — every doc comment in the colour family names
 * `var(--color-brand-600)` on purpose — so a gate that read comments would fail on its own
 * documentation. Replaced with spaces rather than deleted for exactly that reason.
 */
function stripComments(text) {
  let out = "";
  let i = 0;
  let mode = "code"; // code | line | block | single | double | template
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];
    if (mode === "code") {
      if (ch === "/" && next === "/") {
        mode = "line";
        out += "  ";
        i += 2;
        continue;
      }
      if (ch === "/" && next === "*") {
        mode = "block";
        out += "  ";
        i += 2;
        continue;
      }
      if (ch === "'") mode = "single";
      else if (ch === '"') mode = "double";
      else if (ch === "`") mode = "template";
      out += ch;
      i++;
      continue;
    }
    if (mode === "line") {
      if (ch === "\n") {
        mode = "code";
        out += ch;
      } else out += " ";
      i++;
      continue;
    }
    if (mode === "block") {
      if (ch === "*" && next === "/") {
        mode = "code";
        out += "  ";
        i += 2;
        continue;
      }
      out += ch === "\n" ? ch : " ";
      i++;
      continue;
    }
    // inside a string: copy through, honouring escapes, so a quote in a colour never ends it early
    if (ch === "\\") {
      out += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    if ((mode === "single" && ch === "'") || (mode === "double" && ch === '"') || (mode === "template" && ch === "`")) mode = "code";
    out += ch;
    i++;
  }
  return out;
}

/**
 * Blank the INTERIOR of every template literal, keeping line geometry.
 *
 * For rule 2 only, and it removes an entire class of false positive: a template literal in this
 * codebase is a class string or a CODE SAMPLE, and a code sample about `token()` necessarily prints the
 * raw form it replaces — `HelperPage` shows `token("utility-blue-600"); // ✓ "var(--color-utility-blue-600)"`
 * as the whole point of the page. Nothing real is lost, because a template literal that genuinely
 * carries a colour VALUE is interpolated (`\`var(--color-${name})\``) and so can never be the exact
 * whole-string literal rule 2 looks for anyway.
 */
function blankTemplates(text) {
  let out = "";
  let inTemplate = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") {
      out += inTemplate ? "  " : text.slice(i, i + 2);
      i++;
      continue;
    }
    if (ch === "`") {
      inTemplate = !inTemplate;
      out += "`";
      continue;
    }
    out += inTemplate && ch !== "\n" ? " " : ch;
  }
  return out;
}

/**
 * Is this occurrence inside a Tailwind ARBITRARY VALUE — `bg-[…]`, `[--x:…]`?
 *
 * Scans backwards for an unclosed `[` with no whitespace or quote between, which is what a class
 * candidate looks like: `[--rule-image:radial-gradient(circle,var(--rule,var(--color-…))_1px,…)]`.
 * Whitespace is the terminator because a Tailwind class cannot contain a raw space — that is the same
 * reason those strings use `_` for their gaps, and it makes the test exact rather than approximate.
 */
function insideArbitraryValue(line, at) {
  let depth = 0;
  for (let i = at - 1; i >= 0; i--) {
    const ch = line[i];
    if (ch === " " || ch === "\t" || ch === '"' || ch === "'" || ch === "`") return false;
    if (ch === "]") depth++;
    else if (ch === "[") {
      if (depth === 0) return true;
      depth--;
    }
  }
  return false;
}

/* ------------------------------------------------------------------ the walk */

function* files(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full);
    else if (EXTS.has(full.slice(full.lastIndexOf(".")))) yield full;
  }
}

const declared = tokenUnion();
const undeclaredHits = [];
const rawValueHits = [];
let scanned = 0;
let annotated = 0;
let inClass = 0;
let interpolated = 0;

for (const root of ROOTS) {
  const abs = join(ROOT, root);
  if (!statSync(abs, { throwIfNoEntry: false })?.isDirectory()) continue;
  for (const file of files(abs)) {
    const rel = relative(ROOT, file);
    if (EXEMPT.includes(rel) || isGenerated(rel)) continue;
    scanned++;
    const raw = readFileSync(file, "utf8");
    const stripped = stripComments(raw);
    const lines = stripped.split("\n");
    const valueLines = blankTemplates(stripped).split("\n");
    const original = raw.split("\n");

    /* RULE 2 — a whole-string var. One regex, and its precision is the anchor quotes: the literal has
     * to BE the colour, so prose that merely names one cannot match. */
    lines.forEach((line, index) => {
      if (waived(original, index)) return;
      for (const m of (valueLines[index] ?? "").matchAll(/(['"`])var\(\s*--color-([A-Za-z0-9_-]+)\s*\)\1/g)) {
        const name = m[2];
        if (!declared.has(name)) continue; // rule 1 reports it below; one finding per site
        rawValueHits.push({ file: rel, line: index + 1, name, code: line.trim().slice(0, 118) });
      }
    });

    /* RULE 1 — every reference, however it is spelled. A typo is a silent failure in a class just as
     * much as in a value, and `token()` cannot reach a class, so this is the only thing that sees it. */
    lines.forEach((line, index) => {
      for (const m of line.matchAll(/var\(\s*--color-([A-Za-z0-9_-]+)/g)) {
        const name = m[1];
        // A name built by interpolation — `var(--color-illustration-${type}-${step})`. The NAME is not
        // in the source, so neither rule can read it and guessing at the prefix would report a token
        // nobody wrote. Illustration's per-step art vars are the real instance.
        if (line.slice((m.index ?? 0) + m[0].length).startsWith("${")) {
          interpolated++;
          continue;
        }
        // The annotation is read from the ORIGINAL line — it lives in a comment, which `stripComments`
        // has already blanked out of the text we match against.
        if (waived(original, index)) {
          annotated++;
          continue;
        }
        if (!declared.has(name)) {
          undeclaredHits.push({ file: rel, line: index + 1, name, code: line.trim().slice(0, 118) });
          continue;
        }
        if (insideArbitraryValue(line, m.index ?? 0)) inClass++;
      }
    });
  }
}

/* ------------------------------------------------------------------ report */

if (undeclaredHits.length > 0) {
  console.error(`✖ ${undeclaredHits.length} reference(s) to a --color-* token this library does NOT declare:\n`);
  for (const h of undeclaredHits) console.error(`  ${h.file}:${h.line}  --color-${h.name}\n      ${h.code}`);
  console.error(`
  This is the silent failure token() exists for: \`var(--color-${undeclaredHits[0].name})\` is valid CSS, so it
  throws nothing, warns nothing, and the element just keeps its inherited colour. Either fix the name
  (\`pnpm tokens\` lists the ${declared.size} declared ones, and \`ColorToken\` is the union), add the role to
  src/styles/theme.css, or — for a deliberate counter-example in a demo — annotate the line
  /* token-ok: <reason> */.`);
}

if (rawValueHits.length > 0) {
  if (undeclaredHits.length > 0) console.error("");
  console.error(`✖ ${rawValueHits.length} house colour(s) hand-written as a VALUE instead of via token():\n`);
  for (const h of rawValueHits) console.error(`  ${h.file}:${h.line}  token("${h.name}")\n      ${h.code}`);
  console.error(`
  These are not inside a Tailwind class, so nothing forces the literal form: token("${rawValueHits[0].name}")
  returns the identical string from a GENERATED closed union, which makes a typo a compile error
  instead of a colour that silently never applies. Import it from "../../lib/token" (consumers:
  \`import { token } from "jenosize-ui"\`).

  A class is different and is NOT flagged: Tailwind v4 finds candidates by scanning source text, so an
  interpolated class name is invisible to it and the literal is the only thing that works there.
  Genuinely irreducible? Annotate the line /* token-ok: <reason> */.`);
}

if (undeclaredHits.length > 0 || rawValueHits.length > 0) process.exit(CHECK ? 1 : 0);

console.log(
  `✓ color tokens OK — ${scanned} file(s) scanned against the ${declared.size} tokens theme.css declares; ` +
    `skipped ${inClass} inside a Tailwind class (token() cannot reach those), ` +
    `${interpolated} interpolated, ${annotated} annotated`
);
