#!/usr/bin/env node
// jenosize-ui playground "always show the code" gate.
//
//   pnpm play:check          — fail if an interactive playground renders no source (CI / pre-commit)
//   node scripts/check-playground-code.mjs   — survey mode: print the report, exit 0
//
// WHY: every `ready` playground page is a live doc — a control panel that a reader can drive AND
// the source that reproduces what they built (AGENTS.md §9; exemplar AvatarPage). A story that
// shows an interactive preview but no code is half a doc: the reader can't copy what they see.
// This is invisible to the other gates (it compiles, it renders), so it silently regressed across
// the tier-0 rollout. The check: any page-local component that renders CONTROLS must also render
// the CODE — a `<CodeBlock>` (code-gen from the control state) or an `<ExampleBlock>` (its built-in
// Preview/Code toggle). Scaffolds that merely relay a `controls` prop are exempt.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGES_DIR = join(ROOT, "playground/pages");

// A concrete control widget in the JSX ⇒ this component is an interactive playground.
const CONTROLS_RE = /<(ControlPanel|ControlToggle|ControlSelect|ControlTextInput|SegmentedControl)\b/;
// The two source-display primitives. Either one satisfies "shows the code".
const CODE_RE = /<(CodeBlock|ExampleBlock)\b/;

/** All named component functions in a page — `function Foo()` and `const Foo = (…) => …`. */
function componentsOf(sf) {
  const out = [];
  const visit = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      out.push({ name: node.name.text, params: node.parameters, text: node.getText(sf) });
    } else if (ts.isVariableStatement(node)) {
      for (const d of node.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) {
          out.push({ name: d.name.text, params: d.initializer.parameters, text: d.getText(sf) });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

// A scaffold takes the controls (and usually the code footer) as props and relays them — it is
// not itself a concrete playground, so it is exempt from carrying its own code.
const relaysControlsProp = (params) => params.some((p) => /\bcontrols\b/.test(p.getText()));

/**
 * A HOOK is not a playground, even when it builds a control.
 *
 * `useStoryGround()` returns `{ source, control }` — a `<SegmentedControl>` its CALLER renders
 * beside a map. Asking it to carry a `<CodeBlock>` is asking a function that returns state to render
 * a code panel, which it structurally cannot do: the preview it belongs to is the caller's, and so
 * is the code. React's own naming convention is what makes this decidable rather than a guess.
 */
const isHook = (name) => /^use[A-Z]/.test(name);

const jsxTag = (node) => {
  const tag = ts.isJsxElement(node) ? node.openingElement.tagName : node.tagName;
  return tag.getText();
};

/** Every `<Tag …>` usage in the file (opening + self-closing), for call-site analysis. */
function jsxUsages(sf) {
  const out = [];
  const visit = (node) => {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxElement(node)) out.push(node);
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** True if any ancestor of `node` is an `<ExampleBlock>` — i.e. the code shows via the wrapper. */
function underExampleBlock(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isJsxElement(p) && jsxTag(p) === "ExampleBlock") return true;
  }
  return false;
}

const check = process.argv.includes("--check");
const offenders = [];
let scanned = 0;

for (const file of readdirSync(PAGES_DIR).filter((f) => f.endsWith("Page.tsx"))) {
  const sf = ts.createSourceFile(file, readFileSync(join(PAGES_DIR, file), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const usages = jsxUsages(sf);
  for (const c of componentsOf(sf)) {
    if (!CONTROLS_RE.test(c.text)) continue; // not an interactive playground
    if (isHook(c.name)) continue; // a hook builds controls for a caller to render — see `isHook`
    scanned++;
    if (relaysControlsProp(c.params)) continue; // scaffold — code lives in its callers
    if (CODE_RE.test(c.text)) continue; // shows its own CodeBlock / ExampleBlock — good
    // Otherwise it's covered only if EVERY call site is wrapped in an <ExampleBlock> (which shows
    // the code for its children). A single bare render ⇒ that preview ships without its source.
    const sites = usages.filter((u) => jsxTag(u) === c.name);
    if (sites.length > 0 && sites.every(underExampleBlock)) continue;
    offenders.push({ file, name: c.name });
  }
}

if (!offenders.length) {
  console.log(
    `✓ every interactive playground shows its code — ${scanned} playgrounds across ${readdirSync(PAGES_DIR).filter((f) => f.endsWith("Page.tsx")).length} pages`
  );
  process.exit(0);
}

console.error("✖ interactive playground(s) render controls but no code (add a <CodeBlock> or <ExampleBlock>):\n");
const byFile = new Map();
for (const o of offenders) (byFile.get(o.file) ?? byFile.set(o.file, []).get(o.file)).push(o.name);
for (const [file, names] of byFile) {
  console.error(`  playground/pages/${file}`);
  for (const n of names) console.error(`    ✗ ${n}() has controls but no <CodeBlock>/<ExampleBlock>`);
}
console.error("\n  A playground must ALWAYS show the code that reproduces its preview (AGENTS.md §9).");
console.error("  End it with a `<CodeBlock code={build…Code(cfg)} />`, or wrap the story in an `<ExampleBlock>`.");

if (check) process.exit(1);
console.log(`\n(survey — ${offenders.length} playground(s) missing code; run with --check to gate)`);
