#!/usr/bin/env node
// jenosize-ui playground "no hand-rolled card surface" gate.
//
//   pnpm surface:check   — fail if a demo page spells the card surface by hand
//   pnpm surface:audit   — survey mode: print the report, exit 0
//
// WHY: `src/lib/surface.ts` is the ONE recipe for an in-flow bordered/rounded panel, and `<Card>`
// is its public face. Before Card there were ~88 distinct strings across the playground
// approximating that box, and they disagreed on the two things a reader notices: the edge
// technique (`border` grows the box 2px, `ring-1 ring-inset` does not — the defect that got
// Badge's `modern` variant deleted) and the corner (`rounded-lg` vs the recipe's `rounded-xl`).
// A demo page that hand-rolls the surface teaches the wrong thing twice: it renders a box that
// does not match the library, and it shows source a reader will copy.
//
// WHAT COUNTS (all three, in one className): a corner (`rounded-*`) ＋ an edge (`border
// border-secondary*` or `ring-1 ring-secondary*`) ＋ a surface fill (`bg-primary`, `bg-secondary`,
// `bg-sunken`, `bg-primary_alt`). Fewer than three is not a card — it is a divider, a wash, or a
// bare rounded box, and this gate stays out of it.
//
// WHAT IS DELIBERATELY NOT A CARD (and so is not flagged):
//   · an INTERACTIVE element (`button`/`a`/`Link`/`label`/`summary`/`input`) — a control draws its
//     own box by definition; `<Button>`/`<Tag>` etc. are the library's answer there, not `<Card>`.
//   · `border-dashed` — a dashed edge is a bounds/drop-zone affordance, a different concept.
//   · a SEMANTIC-COLOUR edge (`border-error_subtle`, `-brand`, `-success`, `-warning`) — that is a
//     `<Callout>`/validity surface, which owns its own recipe.
//   · anything inside a code-gen STRING is checked too (a shown snippet is source a reader copies),
//     which is why this gate reads className string literals rather than only live JSX.
//
// ESCAPE HATCH: annotate the line (or the one above it) `/* surface-ok: <reason> */`, matching the
// repo's existing `/* raw-ramp-ok: … */` convention. A genuine case exists — DrawerPage's drawer
// host must BE the measured element, so the surface cannot move out to a wrapper.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import ts from "typescript";

import { ROOT, assertDeclared } from "./theme-lib.mjs";

const PLAY_DIR = join(ROOT, "playground");

const check = process.argv.includes("--check");

/* ── The three roles this gate NAMES, and why they are named rather than derived ────────────────
 *
 * "The neutral edge" and "the surface fills" are SEMANTIC facts about which roles `src/lib/surface.ts`
 * composes into a card — no parser can read them out of `theme.css`. So they stay spelled here, but
 * they are ASSERTED: `assertDeclared` fails loudly if `theme.css` stops declaring one.
 *
 * That assertion is the whole point. These used to be three bare regex literals, and a rename that
 * retired `border-secondary` / `ring-secondary` / `bg-primary` would not have made this gate fail — it would
 * have made `RE_EDGE.test()` return false for EVERY className in the repo, so `surface:check` would
 * pass while hand-rolled surfaces shipped. A gate that matched nothing is broken, not green. */
const EDGE_ROLE = "border-secondary";
const FILL_ROLES = ["bg-primary", "bg-secondary", "bg-sunken", "bg-primary_alt"];
assertDeclared([EDGE_ROLE, ...FILL_ROLES], "check-playground-surfaces.mjs");

/** The CLASS a role compiles to. Surfaces and edges are mirrored, so the class is the role with its
 *  layer prefix stripped and the property prefix put back: `--color-border-secondary` reaches CSS as
 *  `border-secondary` AND `ring-secondary`, never as `border-border-secondary`. */
const cls = (prefix, role) => `${prefix}-${role.replace(/^(bg|text|border)-/, "")}`;

const alt = (names) =>
  [...names]
    .sort((a, b) => b.length - a.length || a.localeCompare(b))
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");

/** Elements that legitimately draw their own box — a control is not a card. */
const INTERACTIVE = new Set(["button", "a", "Link", "label", "summary", "input", "select", "textarea", "option"]);

/** Inline / typographic elements. A card is a block-level PANEL; a boxed inline run is a chip, a
 *  key cap, an icon tile — Badge/Indicator/Tag territory, never Card. */
const INLINE = new Set(["span", "kbd", "code", "samp", "var", "abbr", "em", "strong", "small", "time"]);

const RE_ROUNDED = /(?:^|\s)rounded-(?:xs|sm|md|lg|xl|2xl|3xl|full|\[)/;
// An edge on ALL FOUR sides, in the NEUTRAL colour. The width token and the colour token need not
// be adjacent — a composed className routinely separates them ("… border px-6 …" + "border-secondary
// bg-primary") and Tailwind does not care, so neither may this. `border-b`/`-t`/`-x` are dividers, not
// boxes, so the width token must be bare. A semantic-colour edge (`border-error_subtle`, `-brand`)
// belongs to Callout/validity and is deliberately not matched.
const RE_BORDER_WIDTH = /(?:^|\s)border(?![-\w])/;
const RE_BORDER_COLOR = new RegExp(`(?:^|\\s)(?:${alt([cls("border", EDGE_ROLE)])})(?![-\\w])`);
const RE_RING = /(?:^|\s)ring-1(?![-\w])/;
const RE_RING_COLOR = new RegExp(`(?:^|\\s)(?:${alt([cls("ring", EDGE_ROLE)])})(?![-\\w])`);
const RE_EDGE = {
  test: (cls) => (RE_BORDER_WIDTH.test(cls) && RE_BORDER_COLOR.test(cls)) || (RE_RING.test(cls) && RE_RING_COLOR.test(cls)),
};
const RE_DASHED = /(?:^|\s)border-dashed(?!\w)/;
// A surface fill. `bg-tertiary`/`-brand-soft`/`-error-soft` are washes/states, not card fills.
const RE_FILL = new RegExp(`(?:^|\\s)(?:${alt(FILL_ROLES.map((r) => cls("bg", r)))})(?![\\w-])`);

/** Offsets INSIDE a literal where a hand-rolled surface starts — a template chunk spans many lines
 *  and may carry several, so reporting the literal's own start line points at the wrong code. */
function surfaceHits(text) {
  const hits = [];
  // Split on quote boundaries so each candidate is one className's worth of classes, not a whole
  // multi-line snippet whose `rounded-*` and `bg-primary` live in different elements.
  const re = /"([^"\n]*)"|'([^'\n]*)'|`([^`\n]*)`/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const cls = m[1] ?? m[2] ?? m[3] ?? "";
    if (RE_DASHED.test(cls)) continue;
    if (RE_ROUNDED.test(cls) && RE_EDGE.test(cls) && RE_FILL.test(cls)) hits.push({ offset: m.index, cls });
  }
  // A bare className string literal (`className="…"`) reaches us already unquoted, so the scan
  // above finds nothing — judge the whole text in that case.
  if (!hits.length && !RE_DASHED.test(text) && RE_ROUNDED.test(text) && RE_EDGE.test(text) && RE_FILL.test(text) && !text.includes("\n")) {
    hits.push({ offset: 0, cls: text });
  }
  return hits;
}

/** The tag that owns a className written as TEXT (inside a code-gen snippet): scan back to the
 *  nearest unclosed `<tag`. */
function ownerTagInText(text, offset) {
  const before = text.slice(0, offset);
  const m = /<\s*([A-Za-z][\w.]*)(?:\s[^<>]*)?$/.exec(before);
  return m ? m[1] : null;
}

/** Every .tsx under playground/, recursively. */
function pageFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...pageFiles(p));
    else if (e.name.endsWith(".tsx")) out.push(p);
  }
  return out.sort();
}

/** The nearest enclosing JSX tag name for a node, or null. Used to spare interactive elements. */
function enclosingTag(node, sf) {
  for (let n = node; n; n = n.parent) {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) return n.tagName.getText(sf);
  }
  return null;
}

/** Lines on which a `/* surface-ok: … *\/` comment ENDS. Found by locating real comment ranges
 *  rather than by sniffing line shapes: the reason is normally a paragraph, and the middle lines of
 *  a wrapped comment look like neither a comment opener nor a closer. */
function waiverEndLines(text) {
  const ends = new Set();
  const re = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (!m[0].includes("surface-ok:")) continue;
    // 1-based line on which this comment's last character sits.
    ends.add(text.slice(0, m.index + m[0].length).split("\n").length);
  }
  return ends;
}

/** A waiver covers the surface it annotates: the same line, or within the 2 lines below the
 *  comment's end (JSX often puts a `}` or a prop on the line between). */
function hasWaiver(ends, line) {
  return ends.has(line) || ends.has(line - 1) || ends.has(line - 2);
}

/** A class string is often hoisted to a const (`const RESET_BUTTON_CLASS = "…"`) and applied
 *  elsewhere. The declaration has no enclosing JSX, so judging it in place would flag a control's
 *  own box. Resolve it: find every reference to the name and report the tags it lands on. Returns
 *  null when the node is not such a declaration. */
function constUsageTags(node, sf) {
  const decl = node.parent;
  if (!decl || !ts.isVariableDeclaration(decl) || !ts.isIdentifier(decl.name)) return null;
  const name = decl.name.text;
  const tags = [];
  const walk = (n) => {
    if (ts.isIdentifier(n) && n.text === name && n !== decl.name) {
      for (let p = n; p; p = p.parent) {
        if (ts.isJsxOpeningElement(p) || ts.isJsxSelfClosingElement(p)) {
          tags.push(p.tagName.getText(sf));
          break;
        }
      }
    }
    ts.forEachChild(n, walk);
  };
  walk(sf);
  return tags;
}

/** Flatten a className expression into the concrete strings it can produce, so a surface split
 *  across `"… rounded-xl border " + (over ? "border-brand …" : "border-secondary bg-primary")` is
 *  judged as the class list the browser actually gets. Returns [] for shapes it cannot model —
 *  those fall back to per-literal checking. */
function classCandidates(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
  if (ts.isParenthesizedExpression(node)) return classCandidates(node.expression);
  if (ts.isConditionalExpression(node)) return [...classCandidates(node.whenTrue), ...classCandidates(node.whenFalse)];
  // `a && "cls"` contributes the string or nothing.
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return ["", ...classCandidates(node.right)];
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = classCandidates(node.left);
    const right = classCandidates(node.right);
    if (!left.length || !right.length) return [];
    const out = [];
    for (const l of left) for (const r of right) out.push(l + r);
    return out;
  }
  if (ts.isTemplateExpression(node)) {
    let acc = [node.head.text];
    for (const span of node.templateSpans) {
      const mid = classCandidates(span.expression);
      const parts = mid.length ? mid : [" "]; // an unmodellable hole cannot fuse two class names
      acc = acc.flatMap((a) => parts.map((p) => a + p + span.literal.text));
    }
    return acc;
  }
  // `cn(a, b, …)` — the library's own merge helper.
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "cn") {
    let acc = [""];
    for (const arg of node.arguments) {
      const parts = classCandidates(arg);
      if (!parts.length) continue;
      acc = acc.flatMap((a) => parts.map((p) => `${a} ${p}`));
      if (acc.length > 64) return acc.slice(0, 64); // combinatorial guard
    }
    return acc;
  }
  return [];
}

const offenders = [];
const waived = [];
let scanned = 0;

for (const file of pageFiles(PLAY_DIR)) {
  const text = readFileSync(file, "utf8");
  const rel = relative(ROOT, file);
  const waivers = waiverEndLines(text);
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const visit = (node) => {
    // A COMPOSED className (`"a " + (x ? "b" : "c")`, a template, a `cn(…)`) is judged as the
    // class lists it can actually produce — a surface whose corner, edge and fill land in three
    // different fragments is still a surface, and per-literal checking would never see it.
    if (
      ts.isJsxAttribute(node) &&
      node.name.getText(sf) === "className" &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression
    ) {
      const tag = enclosingTag(node, sf);
      if (!tag || (!INTERACTIVE.has(tag) && !INLINE.has(tag))) {
        for (const cand of classCandidates(node.initializer.expression)) {
          if (RE_DASHED.test(cand) || !(RE_ROUNDED.test(cand) && RE_EDGE.test(cand) && RE_FILL.test(cand))) continue;
          scanned++;
          const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
          const rec = { file: rel, line: line + 1, tag: tag ?? "(composed)", cls: cand.replace(/\s+/g, " ").trim().slice(0, 96) };
          if (hasWaiver(waivers, line + 1)) waived.push(rec);
          else offenders.push(rec);
          break; // one report per attribute, not one per branch
        }
      }
    }

    // Every string literal in the file — a className attribute, a `cn()` argument, a code-gen
    // template chunk. Checking the STRING rather than only the live JSX attribute is what lets one
    // rule cover both what the page renders and the source it shows.
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      const value = node.text;
      for (const hit of surfaceHits(value)) {
        scanned++;
        // The element this className lands on, by three routes: the live JSX ancestor; the tag a
        // code-gen snippet writes as text; or — for a hoisted `const CLASS = "…"` — the tags its
        // references land on.
        const live = enclosingTag(node, sf);
        const written = ownerTagInText(value, hit.offset);
        const viaConst = live ? null : constUsageTags(node, sf);

        const owners = live ? [live] : written ? [written] : (viaConst ?? []);
        // Spared when EVERY owner is a control or an inline run — and only when we actually
        // resolved one. An unresolved string is still judged (silence is not a pass).
        if (owners.length && owners.every((t) => INTERACTIVE.has(t) || INLINE.has(t))) continue;

        // `getStart()` is the literal's opening quote/backtick; the hit may be many lines into it.
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf) + hit.offset);
        const rec = {
          file: rel,
          line: line + 1,
          tag: live ?? written ?? (viaConst?.length ? `→ <${[...new Set(viaConst)].join(">, <")}>` : "(unresolved string)"),
          cls: hit.cls.trim().slice(0, 96),
        };
        if (hasWaiver(waivers, line + 1)) waived.push(rec);
        else offenders.push(rec);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

if (!offenders.length) {
  console.log(`✓ no hand-rolled card surfaces in playground/ — every in-flow panel goes through <Card>`);
  if (waived.length) {
    console.log(`\n  ${waived.length} waived via /* surface-ok: … */:`);
    for (const w of waived) console.log(`    · ${w.file}:${w.line}  <${w.tag}>`);
  }
  process.exit(0);
}

console.error("✖ hand-rolled card surface(s) in playground/ — use <Card> (AGENTS.md §9):\n");
const byFile = new Map();
for (const o of offenders) {
  if (!byFile.has(o.file)) byFile.set(o.file, []);
  byFile.get(o.file).push(o);
}
for (const [file, items] of byFile) {
  console.error(`  ${file}`);
  for (const o of items) console.error(`    ✗ L${o.line}  <${o.tag}>  "${o.cls}"`);
}
console.error(`\n  ${offenders.length} surface(s). The recipe lives in src/lib/surface.ts and ships as <Card>:`);
console.error(`    <Card variant="outlined|subtle" shadow="none|xs|sm|md|lg|xl|2xl" padding="none|sm|md|lg">`);
console.error(`  For a non-<div> element (<pre>, <dl>, <li>, a router <Link>), wrap it: the Card owns the`);
console.error(`  edge + fill, the child keeps its semantics and its own gutter under padding="none".`);
console.error(`  Genuinely irreducible? Annotate it /* surface-ok: <reason> */.\n`);

if (check) process.exit(1);
console.log(`(survey — ${offenders.length} hand-rolled surface(s); run with --check to gate)`);
