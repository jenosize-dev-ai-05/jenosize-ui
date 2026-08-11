#!/usr/bin/env node
// jenosize-ui i18n gate — no hard-coded user-facing copy in a component.
//
//   pnpm i18n:check              — fail on a literal string a user can read or hear (CI / pre-commit)
//   node scripts/check-i18n.mjs  — survey mode: print offenders, exit 0
//
// WHY: the library authors ~110 strings the caller never passes in — `aria-label="Select row"`, a
// `sr-only` "Actions", the live region's "Move cancelled. Card returned to Backlog." Before the
// labels layer, an app could restyle every pixel of this library and still ship an English screen
// reader. That layer is only worth having if the NEXT component cannot quietly reintroduce the
// problem, which is what this gate is for. (House rule — AGENTS.md §4 `Copy`; full policy in
// docs/i18n-policy.md.)
//
// Copy belongs in a `labels.ts` beside the component, reached through `useLabels`. The escape hatch
// is an annotated decision, the same shape as `/* raw-ramp-ok: … */` and `/* surface-ok: … */`:
//
//   <span className="sr-only">Beta</span> /* i18n-ok: a product name, identical in every locale */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/* ------------------------------------------------------------------ what is scanned */

/**
 * The whole shipped library, not just `src/components`.
 *
 * The first cut scanned `src/components` alone, which let the FORM layer — as public as any
 * component, on the `jenosize-ui/form` subpath — hold four unreachable strings: `FormArray`'s
 * "Remove row" and "Add", and `fields.tsx`'s "Upload" / "Choose a file". A scan root is a claim
 * about what the gate covers, and "the components folder" was never the claim anyone wanted; the
 * claim is that an app can translate everything this package renders. `src/lib` is in scope for the
 * same reason — `ScrollArea` and `Slot` render DOM from there.
 */
const ROOTS = ["src/components", "src/form", "src/lib", "src/provider", "src/theme"];

// `icons/**` is exempt WHOLE, and not as a convenience: the `aria-label`s inside a flag SVG are
// LETTERFORMS on `<path>` elements ("JUMUIYA YA AFRIKA MASHARIKI", and the single letters that spell
// LIBERTAS on San Marino's arms). They are drawings of text, not UI copy, and translating them would
// redraw the flag. Every other folder is in scope.
const SKIP_DIRS = new Set(["icons"]);

/**
 * `labels.ts` is where copy is SUPPOSED to live, so scanning it would flag every correct default.
 * `src/form/messages.tsx` is the same thing under an older name — it is the form layer's label
 * table, and it shipped this cascade before `src/lib/labels.ts` generalised it (AGENTS.md §4).
 */
const SKIP_FILE = /\.(test|test-d|stories)\.tsx?$|(^|\/)labels\.ts$|(^|\/)form\/messages\.tsx$/;

/* ------------------------------------------------------------------ what counts as copy */

// A string is COPY when a user could read or hear it. Four shapes carry it, and each needs its own
// pattern because a component says things in four different ways.
//
// Prose = at least two letters, starting with a capital, and NOT a lone token that happens to be
// capitalised (a `type`, a CSS keyword, a data key). The capital is what separates "Select row" from
// `"grid"`, and the second word (or the sentence punctuation) is what separates it from `"Enter"`,
// which is a KeyboardEvent key, not a word anyone reads.
const PROSE = String.raw`[A-Z][a-z]+(?:[ ,][^"'\`{}<>]*)?[.…!?]?`;

// The same shape, but not requiring the leading capital — for the three ATTRIBUTE rules only, where
// the surrounding syntax already proves the string is an accessible name and the capital was doing no
// work. `aria-label="close"` is exactly as much copy as `aria-label="Close"`, and the first spelling
// used to pass. Still two letters minimum, so a `role`-ish token cannot slip in as a name.
const PROSE_ANY_CASE = String.raw`[A-Za-z][a-z]+(?:[ ,][^"'\`{}<>]*)?[.…!?]?`;

/** Every `typeof` result. Lowercase words that are never an accessible name — see the `aria-label` guard. */
const TYPEOF_OPERANDS = new Set(["string", "number", "boolean", "object", "undefined", "function", "symbol", "bigint"]);

const RULES = [
  {
    id: "aria-label",
    // `aria-label="Select row"` / `aria-label={"…"}` / `aria-label={cond ? "A" : "B"}`
    re: new RegExp(String.raw`\baria-label=(?:\{[^}]*?)?["'](${PROSE_ANY_CASE})["']`, "g"),
    // A `typeof x === "string"` narrowing INSIDE an `aria-label={…}` expression is not the name — and
    // it only became reachable by dropping the leading capital, since these are all lowercase. Three
    // of the first survey's hits were this, and all three sat on correctly label-driven code
    // (`aria-label={t.columnInfo({ header: typeof h === "string" ? h : … })}`).
    guard: (m, line, [text]) => !TYPEOF_OPERANDS.has(text),
    fix: "read it from the component's `labels.ts` via `useLabels`",
  },
  {
    id: "sr-only",
    // `<span className="sr-only">Actions</span>` — invisible to every screenshot and every pixel
    // baseline, so a gate is the only thing that can see it at all.
    //
    // WINDOWED, because prettier breaks the span the moment it carries a second attribute:
    //
    //   <span id={requiredId} className="sr-only">
    //     required
    //   </span>
    //
    // A line-scoped match sees three lines with no offence on any of them. That is not hypothetical
    // — it is how DatePicker's and DateRangePicker's required-suffix survived a pass that converted
    // every other one, and the same blind spot hid Kanban's grab hint.
    multiline: true,
    re: new RegExp(String.raw`className="[^"]*\bsr-only\b[^"]*">\s*(${PROSE_ANY_CASE})\s*<`, "g"),
    fix: "read it from the component's `labels.ts` via `useLabels`",
  },
  {
    id: "placeholder",
    // `placeholder="Min"` / `placeholder = "Select…"` — VISIBLE text in the control the user is
    // about to type into, and the rule the gate had no equivalent of at all.
    //
    // The tell that it was missing: `table/toolbar.tsx` routes both numeric-filter `aria-label`s
    // through `t.filterMin`/`t.filterMax` and leaves `placeholder="Min"`/`"Max"` beside them as
    // literals — the sighted half of the same two inputs. A prop DEFAULT (`placeholder = "Add tag…"`)
    // is the same offence one level up, so the `=` is allowed whitespace either side.
    re: new RegExp(String.raw`\bplaceholder\s*=\s*(?:\{[^}]*?)?["'](${PROSE_ANY_CASE})["']`, "g"),
    // Same `typeof x === "object"` narrowing the `aria-label` rule already guards, and it appears here
    // for the same reason: it sits INSIDE a `placeholder={…}` expression whose actual value is already
    // label-driven (`(typeof search === "object" && search.placeholder) || t.search`).
    guard: (m, line, [text]) => !TYPEOF_OPERANDS.has(text),
    fix: "give it a `placeholder` key in the component's `labels.ts` — a caller's own `placeholder` prop still wins",
  },
  {
    id: "aria-roledescription",
    // `aria-roledescription="draggable card"` — spoken IN PLACE OF the role, so it is the one
    // attribute that can replace "button" with an untranslated English phrase and leave a screen
    // reader with no fallback to announce.
    re: new RegExp(String.raw`\baria-roledescription\s*=\s*(?:\{[^}]*?)?["'](${PROSE_ANY_CASE})["']`, "g"),
    fix: "read it from the component's `labels.ts` via `useLabels`",
  },
  {
    id: "tooltip",
    // A `tooltip` doubles as an icon-only control's accessible name, so it is copy twice over.
    re: new RegExp(String.raw`\btooltip=["'](${PROSE_ANY_CASE})["']`, "g"),
    fix: "read it from the component's `labels.ts` via `useLabels`",
  },
  {
    id: "jsx-text",
    // `<span>of {total}</span>` — VISIBLE text, rendered straight into the DOM.
    //
    // The shape the first four rules all missed, and the one that let `Page 3 of 12` ship half
    // translatable: `page` was a label key while the trailing `of` sat here as a bare text node. It is
    // not an `aria-label`, not `sr-only` and not a `tooltip`, so nothing looked at it — and being
    // VISIBLE is exactly why nobody thought to: a reader assumes the eye would catch it, and the eye
    // does not, because English text on an English page looks correct.
    //
    // Deliberately accepts a SINGLE word. The capital-letter and two-word tests the attribute rules
    // use are wrong here: `of`, `to`, `results` are each one lowercase word and each is copy. A
    // component's own JSX has no business containing letters at all — everything a caller supplies
    // arrives through `{children}` or a prop — so the false-positive surface is punctuation and
    // separator glyphs, which carry no letters and never match.
    re: /(?<![=!<>-])>\s*([A-Za-z][A-Za-z'’,.\- ]*?)\s*(?=[<{])/g,
    guard: (m, line, [text]) => {
      if (!/[A-Za-z]{2,}/.test(text)) return false;
      // A closing generic bracket, not a JSX tag: `interface X<T extends Option> extends Omit<…>`.
      // Sixteen of the first survey's twenty hits were this one shape.
      if (/^(extends|implements)\b/.test(text)) return false;
      // `devWarn("A <Checkbox> inside a <CheckboxGroup> needs …")` — the `>` is INSIDE a string, and
      // dev-warning copy is deliberately out of scope: it addresses whoever is writing the code, in
      // the language the code is in (docs/i18n-policy.md).
      if (/\bdevWarn\(/.test(line)) return false;
      return true;
    },
    fix: "render it from the component's `labels.ts` via `useLabels`",
  },
  {
    id: "plural-ternary",
    // `{n === 1 ? "result" : "results"}` — a plural branch hard-coded in the JSX.
    //
    // The other half of the Pagination defect, and it is invisible to `jsx-text` because the words are
    // string LITERALS inside an expression rather than a text node. English's two-form rule is baked
    // into the component here, so a translator cannot fix it even with a key: the whole function has
    // to be overridable, which is what `Label<Ctx>` is for.
    //
    // Narrow to an actual PLURAL PAIR — the two branches must be the same word differing only by a
    // trailing `s`/`es`. Anything looser is unusable: matching "two quoted words in a ternary" flagged
    // 47 things in this repo and every one was a size token, an orientation or a CSS value (`"sm"`,
    // `"horizontal"`, `"checkbox"`), which is the 34-false-positive lesson below repeating itself. The
    // plural test costs nothing and is what makes the rule about grammar rather than about syntax.
    re: /\?\s*["']([A-Za-z]+)["']\s*:\s*["']([A-Za-z]+)["']/g,
    guard: (m, line, groups) => {
      const [a, b] = groups;
      if (/\b(className|class|cn\(|clsx)\b/.test(line)) return false;
      return b === `${a}s` || b === `${a}es` || a === `${b}s` || a === `${b}es`;
    },
    fix: "give it a `Label<Ctx>` key — the English default keeps its own plural branch, so a language with three forms overrides the whole function",
  },
  {
    id: "announcement",
    // `` announce(`${name} moved ${verb} ${target}`) `` — an interpolated sentence a user HEARS.
    //
    // Scoped to the sites that actually reach a person, not to every template literal in the file.
    // The unscoped version flagged 34 things and every one was a dev-warning, a className or an SVG
    // data URI — a gate with that ratio is one people learn to bypass. What is left is the real
    // surface: a live region, an accessible name, a value text. `devWarn` copy is deliberately NOT
    // in scope; it is addressed to whoever is writing the code, in the language the code is in.
    re: /(?:announce\w*\(|setAnnouncement\(|aria-label=\{|aria-valuetext=\{|title=\{)[^;]*?`[^`]*\$\{[^`]*`/g,
    // Only sentences: at least two consecutive letter-words once the holes are removed.
    guard: (m) => /[A-Za-z]{2,}\s+[a-z]{2,}/.test(m.replaceAll(/\$\{[^}]*\}/g, "")),
    fix: "give the sentence a `Label<Ctx>` key — the ctx carries already-FORMATTED strings",
  },
];

/* ------------------------------------------------------------------ scan */

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (!SKIP_DIRS.has(entry)) yield* walk(full);
      continue;
    }
    if (/\.tsx?$/.test(entry) && !SKIP_FILE.test(full)) yield full;
  }
}

/** A line is exempt when it — or the line above it — carries the annotation. */
const exempt = (lines, i) => /\/\*\s*i18n-ok:/.test(lines[i] ?? "") || /\/\*\s*i18n-ok:/.test(lines[i - 1] ?? "");

/** Comment lines are prose by nature and are not rendered. */
const isComment = (line) => /^\s*(\/\/|\*|\/\*)/.test(line);

/**
 * How many lines a `multiline` rule may span.
 *
 * A WINDOW rather than the whole file, and that is the whole design. Flattening the file would let
 * `[^"]*` inside a rule run from one attribute to a quote hundreds of lines away and match noise, so
 * the bound is what keeps the patterns honest. Four covers what prettier actually produces for the
 * shape that motivated it — open tag, text, close tag, plus one for a wrapped attribute list.
 */
const WINDOW = 4;

const hits = [];
for (const root of ROOTS) {
  for (const file of walk(join(ROOT, root))) {
    const lines = readFileSync(file, "utf8").split("\n");
    for (const [i, line] of lines.entries()) {
      if (isComment(line) || exempt(lines, i)) continue;
      /* Indentation and newlines collapse to one space, so a wrapped element reads as the single line
       * prettier would have emitted had it fitted. Only a match STARTING inside `line` is reported,
       * which is what stops one offence being counted once per window it appears in. */
      const window = lines
        .slice(i, i + WINDOW)
        .map((l) => l.trim())
        .join(" ");
      for (const rule of RULES) {
        const haystack = rule.multiline ? window : line;
        const limit = rule.multiline ? line.trim().length : Infinity;
        rule.re.lastIndex = 0;
        let m;
        while ((m = rule.re.exec(haystack)) !== null) {
          if (m.index >= limit) break;
          if (rule.guard && !rule.guard(m[0], line, m.slice(1))) continue;
          hits.push({ file: relative(ROOT, file), line: i + 1, rule: rule.id, text: (m[1] ?? m[0]).trim(), fix: rule.fix });
        }
      }
    }
  }
}

/* ------------------------------------------------------------------ report */

const check = process.argv.includes("--check");

if (hits.length === 0) {
  console.log("✓ i18n OK — no hard-coded user-facing copy in the shipped library");
  process.exit(0);
}

console.error(`✖ ${hits.length} hard-coded user-facing string(s) — copy belongs in the component's \`labels.ts\` (docs/i18n-policy.md):\n`);
for (const h of hits) console.error(`  ${h.file}:${h.line}  [${h.rule}]  ${JSON.stringify(h.text)}\n      → ${h.fix}`);
console.error("\n  Genuinely not copy? Annotate the line `/* i18n-ok: <reason> */` — an exception is a decision someone writes down.");

if (check) process.exit(1);
console.log(`\n(survey — ${hits.length} issue(s); run with --check to gate)`);
