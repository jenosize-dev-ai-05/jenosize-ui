#!/usr/bin/env node
// jenosize-ui internal dependency graph + boundary/cycle gate.
//
//   pnpm graph          — regenerate graph.json (edges + transitive closure + mermaid)
//   pnpm graph:check     — fail if graph.json is stale, a cycle appears, or a
//                          foundation component reaches "up" into a control (CI)
//
// WHY: the components form a real DAG (tooltip→button, select→avatar+tag, …). Nothing
// enforces it — a stray import could create a cycle or make a base primitive depend on
// a heavy control, and the first sign would be a bundler warning in a CONSUMER's app.
// This derives the graph from the actual imports, freezes it as a reviewable artifact,
// and gates two invariants: (1) no cycles; (2) the FOUNDATION layer imports only
// foundation. The transitive closure also tells a consuming agent what `jenosize-ui/select`
// really pulls in.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COMPONENTS = join(ROOT, "src/components");
const GRAPH = join(ROOT, "graph.json");

// The FOUNDATION layer: behavior/display primitives + the internal Field scaffold and
// overlay motion helpers. Rule: a foundation module may import only OTHER foundation
// modules (never a control). Controls may depend on anything, as long as it stays acyclic.
// `skeleton` belongs here for the same reason `indicator` does — it is a styled <div> with no
// behaviour, no focus and no accessible content, and it is the LEAF of this layer: it imports only
// `lib/`, so it can never reach back up. It is in the set because five components render it
// (avatar ×3, table, tree, sidebar-navigation) and a placeholder every loading state shares has to
// be reachable from the foundation, or each one hand-rolls its own — which is the exact drift the
// component was extracted to end.
const FOUNDATION = new Set(["button", "tooltip", "tag", "avatar", "badge", "indicator", "skeleton", "field", "overlay", "icons"]);

const dirs = readdirSync(COMPONENTS).filter((d) => statSync(join(COMPONENTS, d)).isDirectory());

// Collect every `../<sibling>` import from each component's own files → the sibling dep.
//
// The trailing separator is `/` OR the closing quote: `from "../icons"` (the folder-index form) is
// just as real an edge as `from "../icons/index"`. Requiring `/` used to drop it, and since
// `../icons` is exactly how 18 files import the icon set, the graph recorded `icons` as depended on
// by nobody — which silently disarmed the foundation-layer rule below for every one of them.
const SIBLING_IMPORT = /from\s+["']\.\.\/([a-z0-9-]+)(?:\/|["'])/;

/** Any `../…` import at all — used to prove we classified every one of them. */
const ANY_PARENT_IMPORT = /from\s+["']\.\.\/[^"']+["']/g;

/** Parent imports that are deliberately NOT component edges: the shared layers above components. */
const NON_COMPONENT_PARENT = /^from\s+["']\.\.\/\.\.\//;

const unclassified = [];

function depsOf(comp) {
  const deps = new Set();
  const dir = join(COMPONENTS, comp);
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      // `.test-d.tsx` is excluded alongside `.test.tsx`: both are test artefacts that never ship, and
      // this graph is about the SHIPPED import graph. The distinction only started to matter once a
      // family put its type probes in a shared internals folder — `chart/family.test-d.tsx` imports
      // all six chart components, which made every one of them look like a cycle
      // (`area-chart → chart → area-chart`) purely through a file no bundle contains.
      else if (/\.(ts|tsx)$/.test(f) && !f.endsWith(".test.tsx") && !f.endsWith(".test-d.tsx")) {
        const src = readFileSync(p, "utf8");
        for (const spec of src.match(ANY_PARENT_IMPORT) ?? []) {
          // RESOLVE the specifier against the importing file rather than pattern-matching its `../`
          // depth. `Calendar` is the first component with a subfolder, and depth-matching broke twice
          // on it: from `calendar/views/`, `../EventChip` is its OWN sibling (not a component edge)
          // while `../../popover/Popover` IS one — and that second form is spelled identically to
          // `../../lib/cn`, which is not. Resolving answers both questions with one rule: whichever
          // component directory the target lands in, if any, is the edge.
          const target = resolve(dirname(p), spec.replace(/^from\s+["']/, "").replace(/["']$/, ""));
          if (!target.startsWith(COMPONENTS + "/")) continue; // ../../lib, ../../styles, ../../theme
          const owner = target.slice(COMPONENTS.length + 1).split("/")[0];
          if (!dirs.includes(owner)) {
            // Inside `src/components/` but not in a known component folder — an unread edge is an
            // unenforced layering rule, so report rather than drop it.
            unclassified.push({ file: p, spec });
          } else if (owner !== comp) deps.add(owner);
        }
      }
    }
  };
  walk(dir);
  return [...deps].sort();
}

const graph = new Map(dirs.sort().map((c) => [c, depsOf(c)]));

// transitive closure per component (DFS)
function closure(comp) {
  const seen = new Set();
  const stack = [...(graph.get(comp) ?? [])];
  while (stack.length) {
    const n = stack.pop();
    if (seen.has(n)) continue;
    seen.add(n);
    for (const d of graph.get(n) ?? []) stack.push(d);
  }
  return [...seen].sort();
}

// cycle detection (DFS with recursion stack) → list of cycle paths
function findCycles() {
  const cycles = [];
  const color = new Map(); // white=undef, gray=1, black=2
  const stack = [];
  const dfs = (n) => {
    color.set(n, 1);
    stack.push(n);
    for (const d of graph.get(n) ?? []) {
      if (color.get(d) === 1) {
        const i = stack.indexOf(d);
        cycles.push([...stack.slice(i), d]);
      } else if (!color.get(d)) dfs(d);
    }
    stack.pop();
    color.set(n, 2);
  };
  for (const n of graph.keys()) if (!color.get(n)) dfs(n);
  return cycles;
}

const cycles = findCycles();
const boundary = [];
for (const [comp, deps] of graph) {
  if (!FOUNDATION.has(comp)) continue;
  for (const d of deps) if (!FOUNDATION.has(d)) boundary.push({ from: comp, to: d });
}

// mermaid — foundation nodes styled distinctly
function mermaid() {
  const lines = ["graph TD"];
  for (const c of FOUNDATION) if (graph.has(c)) lines.push(`  ${c}[${c}]:::foundation`);
  for (const [comp, deps] of graph) for (const d of deps) lines.push(`  ${comp} --> ${d}`);
  lines.push("  classDef foundation fill:#f4ebff,stroke:#7f56d9;");
  return lines.join("\n");
}

const model = {
  name: "jenosize-ui internal dependency graph",
  generatedBy: "scripts/build-graph.mjs",
  foundation: [...FOUNDATION].filter((c) => graph.has(c)).sort(),
  components: [...graph.entries()].map(([comp, deps]) => ({
    name: comp,
    layer: FOUNDATION.has(comp) ? "foundation" : "control",
    dependsOn: deps,
    transitive: closure(comp),
  })),
  mermaid: mermaid(),
};
const rendered = JSON.stringify(model, null, 2) + "\n";

function reportViolations() {
  let bad = false;
  if (unclassified.length) {
    bad = true;
    console.error("✖ sibling import(s) this script could not classify — an unread edge is an unenforced layering rule:");
    for (const u of unclassified) console.error(`  ${u.file} — ${u.spec}`);
    console.error("  Teach SIBLING_IMPORT the form above, or add it to NON_COMPONENT_PARENT if it is not a component edge.");
  }
  if (cycles.length) {
    bad = true;
    console.error("✖ dependency cycle(s) detected:");
    for (const c of cycles) console.error(`  ${c.join(" → ")}`);
  }
  if (boundary.length) {
    bad = true;
    console.error("✖ foundation → control boundary violations (a base module must not import a control):");
    for (const b of boundary) console.error(`  ${b.from} → ${b.to}`);
  }
  return bad;
}

const check = process.argv.includes("--check");

if (check) {
  const bad = reportViolations();
  let committed = "";
  try {
    committed = readFileSync(GRAPH, "utf8");
  } catch {
    console.error("✖ graph.json is missing. Run `pnpm graph` and commit it.");
    process.exit(1);
  }
  if (committed !== rendered) {
    console.error("✖ graph.json is stale — the import graph changed. Run `pnpm graph` and commit it.");
    process.exit(1);
  }
  if (bad) process.exit(1);
  console.log(`✓ dependency graph OK — ${graph.size} components, no cycles, foundation layer clean`);
  process.exit(0);
}

if (reportViolations()) {
  console.error("\n  Fix the import(s) above before committing the regenerated graph.");
  process.exit(1);
}
writeFileSync(GRAPH, rendered);
const edges = [...graph.values()].reduce((n, d) => n + d.length, 0);
console.log(`✓ wrote graph.json — ${graph.size} components, ${edges} edges, ${model.foundation.length} in foundation`);
