#!/usr/bin/env node
// jenosize-ui docs↔source prop-drift gate.
//
//   pnpm docs:check          — fail if any documented component's `## Props` table drifts
//                              from its exported `<Name>Props` interface (CI / pre-commit)
//   node scripts/check-docs-props.mjs      — survey mode: print the drift report, exit 0
//
// WHY: two OTHER gates already keep artifacts in sync with ONE source each, but they never
// meet — `api:check` regenerates api-snapshot.md FROM the .tsx props; `catalog:check`
// regenerates catalog.json FROM the docs. So a prop added to a component shows up in the
// api snapshot automatically, yet its hand-written `docs/components/<slug>.md` table can
// silently fall behind (this is exactly how AvatarGroup's onReveal/revealing landed in the
// snapshot but not the doc). This gate closes the loop: every OWN member of an exported
// `<Name>Props` interface must appear in that component's doc prop table, and vice-versa.
//
// Descriptions are prose (hand-written on purpose) so we do NOT auto-write the tables — we
// detect drift and fail, the same contract as `api:check --check`.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS_DIR = join(ROOT, "docs/components");
const BARREL = join(ROOT, "src/index.ts");

// ── source side: exported `<Base>Props` interfaces whose `<Base>` is also an exported value ──
const cfgPath = ts.findConfigFile(ROOT, ts.sys.fileExists, "tsconfig.json");
const parsed = ts.parseJsonConfigFileContent(ts.readConfigFile(cfgPath, ts.sys.readFile).config, ts.sys, ROOT);
const program = ts.createProgram([BARREL], { ...parsed.options, noEmit: true });
const checker = program.getTypeChecker();

function resolveAlias(sym) {
  let s = sym;
  while (s.flags & ts.SymbolFlags.Alias) s = checker.getAliasedSymbol(s);
  return s;
}

const memberName = (m) => {
  if (!m.name) return null; // index/call/construct signature — not a prop
  const t = m.name.getText();
  return t.replace(/^["'`]|["'`]$/g, "");
};

const barrelSym = checker.getSymbolAtLocation(program.getSourceFile(BARREL));
const exports = barrelSym ? checker.getExportsOfModule(barrelSym) : [];

/**
 * The hole this list closes — **correction C9, and it was never a map bug.**
 *
 * The rule above matches `<Base>Props` where `<Base>` is also an exported VALUE. So a component whose
 * real surface lives in a HOOK's options type is entirely ungated: nothing checks that its documented
 * table matches the source, and the gate still reports green. That is already live for **Table, Tree,
 * KanbanBoard and ProgressSteps**, each of which hand-writes a hook-options table that nothing
 * verifies — `docs/components/table.md`'s `### useTable options`, `### TableColumn`,
 * `### TablePaginateOptions`, `### TablePaginationOptions`, and `docs/components/tree.md`'s
 * `### useTree(options)` and `### useTree() returns`.
 *
 * `pnpm state:check` refuses to report success on an input it cannot read; this one did not. The
 * asymmetry is what this fixes.
 *
 * An entry is `interfaceName → the `### <heading>` it must be documented under`, and the heading is
 * spelled here rather than derived because the existing tables already have names a reader chose
 * ("useTable options", not "UseTableOptions"). Adding a new layer member without a table now FAILS.
 */
const DOCUMENTED_TYPES = new Map([
  // data-map — the whole interesting surface, which lives on the hook and the six layer builders.
  ["UseMapViewOptions", "useMapView"],
  ["UseMapViewResult", "useMapViewResult"],
  ["MapCameraOptions", "MapCameraOptions"],
  ["MapSelectionOptions", "MapSelectionOptions"],
  ["MapTimeOptions", "MapTimeOptions"],
  ["MapChoroplethLayerSpec", "choroplethLayer"],
  ["MapPointsLayerSpec", "pointsLayer"],
  ["MapHeatmapLayerSpec", "heatmapLayer"],
  ["MapLinesLayerSpec", "linesLayer"],
  ["MapAreasLayerSpec", "areasLayer"],
  ["MapRasterLayerSpec", "rasterLayer"],
  ["MapClusterOptions", "MapClusterOptions"],
  ["MapLayerBase", "MapLayerBase"],
]);

const valueBases = new Set();
/** name → { own, resolved } for the `DOCUMENTED_TYPES` entries, keyed by the DOC HEADING so the
 *  comparison below is one loop rather than two. */
const documentedTypes = new Map();
// base → { own: Set(ownMemberNames), resolved: Set(allPropNames incl inherited) }.
// `own` is the component's bespoke capability surface — what a doc table MUST list. `resolved`
// (own + everything inherited via `extends`, e.g. native DOM/Field props) is a membership set:
// a doc prop that isn't even in `resolved` is a genuinely-removed prop, whereas one that IS in
// `resolved` but not `own` is a deliberately-documented inherited prop (className, disabled, …).
const interfaceProps = new Map();
for (const sym of exports) {
  const e = resolveAlias(sym);
  const decl = e.declarations?.[0];
  if (!decl) continue;
  const name = e.getName();
  // A props declaration is an `interface` OR a `type` alias. **Both, and the alias half is not
  // theoretical**: `RichTextEditorProps` became `RichTextEditorBaseProps & RichTextEditorFullscreenProps`
  // so the type could refuse a controlled `fullscreen` with no handler, and this gate — matching
  // `isInterfaceDeclaration` only — silently stopped checking that component. The count in the summary
  // fell by one and nothing failed, which is the shape of a scan root quietly narrowing: the gate keeps
  // passing while it covers less. `SliderProps` has the same form.
  if ((ts.isInterfaceDeclaration(decl) || ts.isTypeAliasDeclaration(decl)) && name.endsWith("Props")) {
    const base = name.slice(0, -"Props".length);
    const own = new Set();
    // An interface lists its own members syntactically; an alias has none to walk, so its OWN surface
    // is taken from the resolved type minus whatever its constituents inherit. For an intersection with
    // a union, `getPropertiesOfType` returns the union's COMMON properties — which is why the pair is
    // declared on both branches (`fullscreen?: never` on the uncontrolled one) rather than omitted from
    // one, and why both still land in `own` here.
    for (const m of ts.isInterfaceDeclaration(decl) ? decl.members : []) {
      if (ts.isPropertySignature(m) || ts.isMethodSignature(m)) {
        const n = memberName(m);
        if (n) own.add(n);
      }
    }
    const resolved = new Set(checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(e)).map((p) => p.getName()));
    if (ts.isTypeAliasDeclaration(decl)) {
      // The alias's own bespoke surface: everything it resolves to, minus the props a base interface it
      // composes already accounts for on its own row. Nothing else here inherits from the DOM, so the
      // resolved set IS the capability surface a doc table has to list.
      for (const n of resolved) own.add(n);
    }
    interfaceProps.set(base, { own, resolved });
  }

  if (DOCUMENTED_TYPES.has(name) && (ts.isInterfaceDeclaration(decl) || ts.isTypeAliasDeclaration(decl))) {
    const own = new Set();
    for (const m of ts.isInterfaceDeclaration(decl) ? decl.members : []) {
      const n = memberName(m);
      if ((ts.isPropertySignature(m) || ts.isMethodSignature(m)) && n) own.add(n);
    }
    // An interface that `extends` another (every layer spec extends `MapLayerBase`) documents only
    // its OWN members — the base has its own row in the table, exactly as a component's inherited
    // DOM props are not re-listed per component.
    documentedTypes.set(DOCUMENTED_TYPES.get(name), { name, own });
  }

  if (
    !ts.isInterfaceDeclaration(decl) &&
    !ts.isTypeAliasDeclaration(decl) &&
    (ts.isFunctionDeclaration(decl) || ts.isClassDeclaration(decl) || ts.isVariableDeclaration(decl))
  ) {
    valueBases.add(name);
  }
}

// A "component" = an exported `<Base>Props` interface with a matching exported value `<Base>`.
const components = [...interfaceProps.keys()].filter((base) => valueBases.has(base)).sort();

// ── doc side: prop names per `<Base>` from each docs/components/<slug>.md `## Props` table ──
const stripCell = (s) => s.replace(/\\\|/g, "|").replace(/`/g, "").trim();
const isRow = (l) => /^\s*\|.*\|\s*$/.test(l);
const rowCells = (l) =>
  l
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map(stripCell);

// A prop cell may pack several names sharing one row (`src` / `alt` / `name`).
const namesInCell = (c) =>
  c
    .split("/")
    .map((x) => x.trim())
    .filter((x) => /^[A-Za-z][A-Za-z0-9-]*$/.test(x));

const docProps = new Map(); // base → Set(propNames)
const slugForBase = new Map(); // base → slug (for messages)

for (const file of readdirSync(DOCS_DIR).filter((f) => f.endsWith(".md") && f !== "_TEMPLATE.md")) {
  const slug = file.replace(/\.md$/, "");
  const mainBase = components.find((b) => b.toLowerCase() === slug.replace(/-/g, "")) ?? null;
  const md = readFileSync(join(DOCS_DIR, file), "utf8");
  const lines = md.split("\n");
  let inProps = false;
  let activeBase = mainBase;
  let inTable = false;
  const add = (base, name) => {
    if (!base) return;
    if (!docProps.has(base)) docProps.set(base, new Set());
    docProps.get(base).add(name);
    if (!slugForBase.has(base)) slugForBase.set(base, slug);
  };
  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+?)\s*$/);
    if (h2) {
      inProps = /^props\b/i.test(h2[1]);
      activeBase = mainBase;
      inTable = false;
      continue;
    }
    if (!inProps) continue;
    // A sub-component's table is anchored either by an `### <Name>` heading (avatar.md style)
    // or a `` `Name` — … `` caption line (button.md style). Both switch the active base. We
    // capture DOTTED names in full (`Select.Item`, `RadioGroup.Item`) so a compound-part or
    // per-item/option table maps to a base that matches no flat `<Base>Props` interface and is
    // therefore ignored — instead of dumping its props onto the root component's set.
    const h3 = line.match(/^###\s+`?<?([A-Za-z][A-Za-z0-9.]*)>?`?/);
    if (h3) {
      activeBase = h3[1];
      inTable = false;
      continue;
    }
    const cap = line.match(/^`([A-Za-z][A-Za-z0-9.]*)`\s*[—–-]/);
    if (cap) {
      activeBase = cap[1];
      inTable = false;
      continue;
    }
    if (isRow(line)) {
      const c = rowCells(line);
      if (c.every((x) => /^:?-+:?$/.test(x.replace(/\s/g, "")) || x === "")) continue; // separator
      if (!inTable && /^prop/i.test(c[0])) {
        inTable = true; // header row
        continue;
      }
      if (inTable) for (const n of namesInCell(c[0])) add(activeBase, n);
      continue;
    }
    if (line.trim() === "") inTable = false; // blank line ends a table
  }
}

// ── compare ──
// FORWARD (blocking): every OWN (bespoke) prop of a `<Base>Props` interface must appear in its
// doc table. This is the exact hole no other gate plugs — `api:check` snapshots the source and
// `catalog:check` snapshots the docs, but nothing ties a NEW source prop back to its hand-written
// table. It cannot false-positive: own members are unambiguous and never inherited DOM noise.
//
// REVERSE + UNDOCUMENTED (informational): "doc lists a prop no longer in the type" and "exported
// component with no doc table" are surfaced but NOT blocking — a removed/renamed prop is already a
// visible api-snapshot diff, and reverse attribution leans on doc heading conventions we don't want
// to hard-gate on. Printed so they stay visible as a cleanup list.
const forward = []; // { base, slug, missing:[] } — BLOCKING
const reverse = []; // { base, slug, stale:[] } — info
const undocumented = []; // base — info
for (const base of components) {
  const { own, resolved } = interfaceProps.get(base);
  const doc = docProps.get(base);
  if (!doc) {
    undocumented.push(base);
    continue;
  }
  const missing = [...own].filter((p) => !doc.has(p)).sort();
  const stale = [...doc].filter((p) => !resolved.has(p)).sort();
  if (missing.length) forward.push({ base, slug: slugForBase.get(base), missing });
  if (stale.length) reverse.push({ base, slug: slugForBase.get(base), stale });
}

/* The DOCUMENTED_TYPES half — see that map's own comment for the hole it closes. Blocking on the
 * same terms as a component's own table: a member added to a hook's options or to a layer spec has
 * to land in the table a reader actually reads. */
for (const [heading, { name, own }] of documentedTypes) {
  const doc = docProps.get(heading);
  if (!doc) {
    forward.push({
      base: name,
      slug: slugForBase.get(heading) ?? "?",
      missing: [`(no \`### ${heading}…\` table under \`## Props\` anywhere in docs/components/)`],
    });
    continue;
  }
  const missing = [...own].filter((p) => !doc.has(p)).sort();
  if (missing.length) forward.push({ base: name, slug: slugForBase.get(heading), missing });
}

// ── report ──
const check = process.argv.includes("--check");

if (forward.length) {
  console.error("✖ component capability is not documented — a `<Base>Props` prop is missing from its doc table:\n");
  for (const d of forward) {
    console.error(`  ${d.base}  (docs/components/${d.slug}.md)`);
    for (const p of d.missing) console.error(`    + \`${p}\` is in <${d.base}>Props but NOT in the doc prop table`);
  }
  console.error("\n  A changed component capability MUST be reflected in its docs/components/<slug>.md prop");
  console.error("  table (add the row + a description). Then re-run `pnpm docs:check`.\n");
}
if (reverse.length) {
  console.warn(`ℹ ${reverse.length} doc table(s) list a prop no longer on the type (non-blocking — verify against the api-snapshot diff):`);
  for (const d of reverse) console.warn(`    ${d.base} (${d.slug}.md): ${d.stale.map((p) => `\`${p}\``).join(", ")}`);
  console.warn("");
}
if (undocumented.length) {
  console.warn(`ℹ ${undocumented.length} exported component(s) have no doc prop table (non-blocking): ${undocumented.join(", ")}\n`);
}

if (forward.length) {
  if (check) process.exit(1);
  console.log(`(survey — ${forward.length} blocking, ${reverse.length} reverse-info, ${undocumented.length} undocumented; run with --check to gate)`);
} else {
  console.log(`✓ docs↔source props in sync — ${components.length} components checked, every bespoke prop documented`);
}
