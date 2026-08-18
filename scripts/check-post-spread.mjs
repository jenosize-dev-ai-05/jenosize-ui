#!/usr/bin/env node
// jenosize-ui post-spread overwrite gate.
//
//   pnpm spread:check   — fail if an attribute written AFTER {...rest} discards the caller's value
//   pnpm spread:audit   — survey mode: print the report, exit 0
//
// WHY THIS EXISTS. `<Switch aria-labelledby="my-label">` — the exact call `warnNeedsName` tells you
// to make for a standalone switch — rendered with NO accessible name. The cause:
//
//     {...rest}
//     aria-labelledby={hasLabel ? labelId : undefined}     // ← the else branch is a DELETE
//
// JSX later-wins, so a bare `: undefined` does not "leave the prop alone" — it overwrites whatever
// the spread put there with nothing. The component accepted the prop, warned you to pass it, and
// then destroyed it. Nothing could see this: it type-checks (the attribute is optional), it lints
// clean, and every jsdom test passed because none of them passed the prop. It is BROWSER-ONLY and
// SILENT — the failure mode is a screen reader announcing "switch" and nothing else.
//
// AGENTS §4 already stated this rule for `style` ("must merge, never let either side silently
// replace the other"). Stating it for one attribute is what let it ship for another, so the rule is
// now general and this gate is its enforcement.
//
// WHAT IS FLAGGED, precisely — three rules, and the third was added after this gate shipped:
//
//   1. A watched attribute, positioned AFTER a rest-spread in the SAME JSX opening tag, whose value
//      discards on the else branch — `{c ? x : undefined}` or `{c && x}` (which yields `false`,
//      equally wrong).
//   2. The same, when the write sits on the SAME LINE as the spread. This used to be skipped: the
//      loop `continue`d on any line matching the spread, so `{...rest} aria-x={c ? y : undefined}`
//      written as one line was never read. The matchers now run on the remainder of that line.
//   3. An UNCONDITIONAL write of an ACCESSIBLE-NAME attribute — `aria-label`, `aria-labelledby`,
//      `aria-describedby` — whose value never reads the spread.
//
// Rule 3 is deliberately narrower than "any unconditional write", and the narrowing is the whole
// argument. For most attributes a component that always owns the value is making a real claim, and
// `caller-wins` vs `ours-wins` is a design decision this gate has no business having an opinion
// about. The NAME family is different: those three exist ONLY so a caller can say what an element
// is called, so a component overwriting one is not claiming ownership — it is deleting the single
// thing the attribute is for. Two live defects were found by adding it, both invisible to rule 1
// because neither was conditional at all:
//
//   · `Tooltip` wrote `aria-describedby={describedById}` (a `useId()`, so always truthy) after the
//     spread — a wrapper that had already described its trigger lost that description.
//   · `AvatarAddButton` wrote `aria-label={title}` after the spread, and `title` has a default, so
//     a caller's `aria-label` never survived. The visible tooltip stayed theirs; the announced name
//     silently reverted to "Add user".
//
// A value that READS the spread (`rest["aria-label"] ?? title`) satisfies rule 3 — that is the
// merge the rule is asking for, not a shape it objects to.
//
// THE FIX is one of two shapes, and which one is a real decision:
//   · ours-wins-with-fallback — the else branch reads the spread:  : rest["aria-labelledby"]
//   · caller-wins             — move the write ABOVE the spread
//
// NOTE ON THIS GATE'S OWN IMPLEMENTATION: it strips comments before matching. `check-type-steps.mjs`
// does not, and consequently failed a TSDoc that merely NAMED a banned class while explaining why it
// had been removed — the same defect as the `pack:check` "label ending in from" bug. A gate that
// cannot tell code from prose punishes documentation, so this one is built not to.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import process from "node:process";

import { ROOT } from "./theme-lib.mjs";

const check = process.argv.includes("--check");
const SCAN = ["src"];

/** Attributes a component both ACCEPTS from a caller and EMITS itself — the overlap is the hazard. */
const WATCHED = String.raw`aria-[a-z]+(?:-[a-z]+)*|role|id|tabIndex|name|title`;

/** A spread of the rest object. `{...someLiteral}` is not one — it cannot carry a caller's value. */
const SPREAD_RE = /\{\s*\.\.\.\s*(rest|props|restProps|other|otherProps)\s*\}/;

/* The two discarding shapes. `: undefined` is the delete; `&&` yields `false`, which React renders
 * as the string "false" on a DOM attribute rather than omitting it — worse, not better. */
const TERNARY_RE = new RegExp(String.raw`(${WATCHED})=\{[^{}]*\?[^{}]*:\s*undefined\s*\}`);
const AND_RE = new RegExp(String.raw`(${WATCHED})=\{[^{}?]*&&[^{}]*\}`);

/* Rule 3. The three attributes whose ONLY job is to let a caller name an element — see the header
 * for why they are separated from `WATCHED` rather than folded into it. Both value forms count: a
 * string literal deletes just as thoroughly as an expression. */
const NAME_ATTRS = String.raw`aria-label|aria-labelledby|aria-describedby`;
const NAME_WRITE_RE = new RegExp(String.raw`\b(${NAME_ATTRS})=(?:\{([^{}]*)\}|"([^"]*)")`);
/* …unless the value reads the spread, which IS the merge the rule asks for. Same identifier list as
 * SPREAD_RE, so "what counts as the rest object" is stated once. */
const READS_SPREAD = /\b(?:rest|props|restProps|other|otherProps)\b/;

/** The escape hatch, as a real block comment — see the loop for why a bare substring was wrong. */
const WAIVER_RE = /\/\*\s*post-spread-ok:\s*\S/;

/** Strip block and line comments, preserving line COUNT so reported line numbers stay true. */
function stripComments(src) {
  let out = "";
  let i = 0;
  let state = "code"; // code | line | block | sq | dq | tpl
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (state === "code") {
      if (c === "/" && n === "/") {
        state = "line";
        out += "  ";
        i += 2;
        continue;
      }
      if (c === "/" && n === "*") {
        state = "block";
        out += "  ";
        i += 2;
        continue;
      }
      if (c === "'") state = "sq";
      else if (c === '"') state = "dq";
      else if (c === "`") state = "tpl";
      out += c;
      i++;
      continue;
    }
    if (state === "line") {
      if (c === "\n") {
        state = "code";
        out += "\n";
      } else out += " ";
      i++;
      continue;
    }
    if (state === "block") {
      if (c === "*" && n === "/") {
        state = "code";
        out += "  ";
        i += 2;
        continue;
      }
      out += c === "\n" ? "\n" : " ";
      i++;
      continue;
    }
    // inside a string: copy through, honouring escapes so a quote in `"\""` does not end it early
    if (c === "\\") {
      out += src.slice(i, i + 2);
      i += 2;
      continue;
    }
    if ((state === "sq" && c === "'") || (state === "dq" && c === '"') || (state === "tpl" && c === "`")) state = "code";
    out += c;
    i++;
  }
  return out;
}

/* Self-test, run every time. A gate whose matcher has silently stopped matching reports "clean" and
 * is indistinguishable from a healthy one — the failure mode is invisible, so it is checked rather
 * than trusted (same reason `check-type-steps.mjs` refuses an empty ban list). */
const CANARY_BAD = `aria-labelledby={hasLabel ? labelId : undefined}`;
const CANARY_OK = `aria-labelledby={hasLabel ? labelId : rest["aria-labelledby"]}`;
if (!TERNARY_RE.test(CANARY_BAD) || TERNARY_RE.test(CANARY_OK)) {
  console.error("✖ this gate's own matcher is broken — it no longer distinguishes the delete from the fallback.");
  console.error("  Fix the pattern; a gate that cannot fail its canary cannot pass a codebase.");
  process.exit(1);
}
/* One canary per RULE. `AND_RE` and rule 3 had none, which is the same hole the first canary was
 * written to close: an unexercised matcher that stopped matching would report a clean tree and a
 * broken gate with the identical tick. */
if (!AND_RE.test(`role={isNav && "navigation"}`) || AND_RE.test(`role={isNav ? "navigation" : rest.role}`)) {
  console.error('✖ this gate\'s `&&` matcher is broken — `{c && x}` yields `false`, which React writes as the STRING "false".');
  process.exit(1);
}
{
  const nameBad = `aria-label={title}`;
  const nameOk = `aria-label={rest["aria-label"] ?? title}`;
  const nameBadStr = `aria-label="Add user"`;
  const flags = (line) => {
    const m = NAME_WRITE_RE.exec(line);
    return m !== null && !READS_SPREAD.test(m[2] ?? m[3] ?? "");
  };
  if (!flags(nameBad) || !flags(nameBadStr) || flags(nameOk)) {
    console.error("✖ this gate's accessible-name matcher is broken — an unconditional name write after a spread is a DELETE.");
    process.exit(1);
  }
}
if (stripComments("/* aria-hidden={a ? b : undefined} */\nconst x = 1;").includes("aria-hidden")) {
  console.error("✖ this gate's comment stripper is broken — it would flag prose, punishing documentation.");
  process.exit(1);
}

const files = [];
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) {
      if (!/node_modules|dist|\.git/.test(p)) walk(p);
    } else if (/\.tsx$/.test(e.name) && !/\.test\.|\.test-d\./.test(e.name)) files.push(p);
  }
};
for (const d of SCAN) walk(join(ROOT, d));

const offenders = [];
const waived = [];

for (const file of files) {
  const raw = readFileSync(file, "utf8");
  const lines = stripComments(raw).split("\n");
  const rawLines = raw.split("\n");

  let spreadOpen = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const t = line.trim();

    // The spread itself. What follows it ON THIS LINE is already "after the spread" — this used to
    // `continue`, so a whole one-line tag (`{...rest} aria-x={c ? y : undefined} />`) was skipped.
    const spread = SPREAD_RE.exec(line);
    let after = line;
    if (spread !== null) {
      spreadOpen = true;
      after = line.slice(spread.index + spread[0].length);
    } else if (spreadOpen && (t === "/>" || t === ">" || t.startsWith("</") || t.startsWith("<"))) {
      // The opening tag ends — anything after this belongs to a different element.
      spreadOpen = false;
    }

    if (spreadOpen) {
      const rule1 = TERNARY_RE.exec(after) ?? AND_RE.exec(after);
      const name = rule1 === null ? NAME_WRITE_RE.exec(after) : null;
      const m = rule1 ?? (name !== null && !READS_SPREAD.test(name[2] ?? name[3] ?? "") ? name : null);

      if (m !== null) {
        const rec = {
          file: relative(ROOT, file),
          line: i + 1,
          attr: m[1],
          src: (rawLines[i] ?? "").trim(),
          // Which rule caught it, so the report can say the right thing — "this is a delete" and
          // "this is an unconditional overwrite of a name" are different sentences.
          rule: rule1 !== null ? "discard" : "name",
        };
        // Escape hatch, same shape as /* raw-ramp-ok: … */ and /* surface-ok: … */ — and a real
        // comment, not a bare substring: `includes("post-spread-ok:")` also matched the token
        // inside a string literal, so any line that merely NAMED the waiver waived itself.
        if (WAIVER_RE.test(rawLines[i] ?? "") || WAIVER_RE.test(rawLines[i - 1] ?? "")) waived.push(rec);
        else offenders.push(rec);
      }
    }

    // A one-line tag closes on the same line it spread. Without this the state leaks into the
    // element's children, which is over-reach rather than a silent pass — but it is still wrong.
    if (spread !== null && /\/?>\s*$/.test(t)) spreadOpen = false;
  }
}

if (!offenders.length) {
  console.log(`✓ post-spread writes OK — ${files.length} component file(s), no attribute discards a caller's value after {...rest}`);
  if (waived.length) {
    console.log(`\n  ${waived.length} waived via /* post-spread-ok: … */:`);
    for (const w of waived) console.log(`    · ${w.file}:${w.line}  ${w.attr}`);
  }
  process.exit(0);
}

console.error("✖ attribute(s) written AFTER {...rest} that DISCARD the caller's value:\n");
for (const o of offenders) console.error(`  ${o.file}:${o.line}  ${o.attr}  [${o.rule}]\n      ${o.src}`);

if (offenders.some((o) => o.rule === "discard")) {
  console.error(`\n  [discard]  JSX later-wins, so a bare \`: undefined\` is not a default — it is a DELETE. The`);
  console.error(`  caller passed the prop, the component accepted it in \`rest\`, and this line overwrites it`);
  console.error(`  with nothing. It type-checks, it lints clean, and jsdom will not catch it (see Switch's`);
  console.error(`  aria-labelledby, which left a standalone switch with no accessible name at all).`);
}
if (offenders.some((o) => o.rule === "name")) {
  console.error(`\n  [name]  An accessible-name attribute written unconditionally after the spread. These three`);
  console.error(`  exist ONLY so a caller can say what an element is called, so overwriting one is not the`);
  console.error(`  component claiming ownership — it is deleting the single thing the attribute is for.`);
  console.error(`  \`aria-describedby\` is an id LIST, so its answer is usually a join rather than a choice.`);
}
console.error(`\n  Two fixes, and which one is a real decision:`);
console.error(`    · ours-wins-with-fallback — read the spread:  rest["aria-label"] ?? title`);
console.error(`    · caller-wins             — move the write ABOVE the spread\n`);
console.error(`  Genuinely irreducible? Annotate the line /* post-spread-ok: <reason> */ — a real block`);
console.error(`  comment on that line or the one above it, which is what a merge computed in a const needs.\n`);
process.exit(check ? 1 : 0);
