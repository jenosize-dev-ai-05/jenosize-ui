#!/usr/bin/env node
// jenosize-ui public API snapshot gate.
//
//   pnpm api          — regenerate api-snapshot.md from the source entry points
//   pnpm api:check     — fail if the committed snapshot is stale (CI)
//
// WHY: the library is distributed as a git dependency pinned by tag and consumed by
// our own apps. A removed/renamed prop or a dropped export is the worst failure —
// it breaks a consumer silently at their next tag bump, and NOTHING else in the
// repo catches it. This snapshots the *public surface of every subpath* (from
// package.json#exports, the same source of truth as the catalog) so any change to
// it shows up as a reviewable diff that must be regenerated on purpose.
//
// The signature for each export is derived from DECLARATION SYNTAX (interface own
// members, type-alias RHS, function type) — not resolved types — so it is stable
// across React/@base-ui version bumps and reads like the code the author wrote.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SNAPSHOT = join(ROOT, "api-snapshot.md");
const PKG = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

// subpath (from package.json#exports) → source entry file, mirroring tsup.config.ts:
// "." → the barrel, form/theme → their index, everything else → src/entries/<name>.
function entryFor(subpath) {
  const name = subpath.replace(/^\.\/?/, "");
  if (name === "") return "src/index.ts";
  if (name === "form" || name === "theme") return `src/${name}/index.ts`;
  return `src/entries/${name}.ts`;
}

const subpaths = Object.entries(PKG.exports)
  .filter(([, v]) => v && v.import) // skip ./theme.css / ./styles.css (no JS)
  .map(([k]) => k);

const entryFiles = subpaths.map((s) => join(ROOT, entryFor(s)));

const cfgPath = ts.findConfigFile(ROOT, ts.sys.fileExists, "tsconfig.json");
const parsed = ts.parseJsonConfigFileContent(ts.readConfigFile(cfgPath, ts.sys.readFile).config, ts.sys, ROOT);
const program = ts.createProgram(entryFiles, { ...parsed.options, noEmit: true });
const checker = program.getTypeChecker();

const norm = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, "") // strip block comments, JSDoc included
    // Line comments, and this MUST run before the whitespace collapse below: once the newlines are
    // gone a `//` swallows the rest of the declaration, so a union annotated section-by-section
    // (`RichTextTool`'s `// phase 3 · Tier 2`) published the comment as part of its public type.
    .replace(/\/\/[^\n]*/g, "")
    .replace(/import\("[^"]*"\)\./g, "") // strip absolute import() path noise
    .replace(/\s+/g, " ")
    .replace(/\s+\|/g, " |") // a stripped comment can leave a gap before the next union member
    .replace(/\|\s*\|/g, "|") // …or between two of them
    .replace(/^\|\s*/, "") // leading union pipe from multiline sources
    .trim();

function resolveAlias(sym) {
  let s = sym;
  while (s.flags & ts.SymbolFlags.Alias) s = checker.getAliasedSymbol(s);
  return s;
}

/**
 * The declared type parameters, e.g. `<Row, K extends string = string>`.
 *
 * These used to be dropped, which left the record showing unbound variables (`TableColumns` as
 * `readonly (TableColumn<Row, K> | …)[]` with no Row or K in sight) and — worse — made the
 * generic CONTRACT invisible: widening `<V extends string = string>` to `<V = string>` produced
 * no diff, though it is exactly the regression the value↔options `NoInfer` policy exists to catch.
 */
const typeParams = (decl) => (decl.typeParameters?.length ? `<${decl.typeParameters.map((p) => norm(p.getText())).join(", ")}>` : "");

/** Render an interface declaration's own members — shared by the interface and alias paths. */
const interfaceBody = (decl) => {
  const heritage = norm(decl.heritageClauses?.map((h) => h.getText()).join(" ") ?? "");
  const members = decl.members.map((m) => norm(m.getText())).filter(Boolean);
  return `${heritage ? heritage + " " : ""}{ ${members.join(" ")} }`.trim();
};

/**
 * A `type X = Y` whose Y is an interface declared in this repo but reachable from no barrel.
 *
 * `TagInputProps = TagInputBaseProps` recorded exactly that one line, and since `TagInputBaseProps`
 * is exported from a module no entry re-exports, the record defined it nowhere: all ~30 TagInput
 * props could be added, removed or retyped with an empty `api:check` diff. Inline the body so the
 * contract is actually written down. Deliberately LOCAL-only — following `extends` into
 * `@base-ui/react` would drag its whole root surface in and churn on every upstream bump.
 */
function localAliasBody(decl) {
  if (!ts.isTypeReferenceNode(decl.type)) return null;
  const target = checker.getSymbolAtLocation(decl.type.typeName);
  const resolved = target && resolveAlias(target);
  const targetDecl = resolved?.declarations?.[0];
  if (!targetDecl || !ts.isInterfaceDeclaration(targetDecl)) return null;
  if (targetDecl.getSourceFile().fileName.includes("node_modules")) return null;
  return `${typeParams(targetDecl)} ${interfaceBody(targetDecl)}`.trim();
}

function describe(sym) {
  const e = resolveAlias(sym);
  const decl = e.declarations?.[0];
  if (!decl) return { kind: "value", sig: "" };
  if (ts.isTypeAliasDeclaration(decl)) {
    const inlined = localAliasBody(decl);
    if (inlined) return { kind: "type", sig: `${typeParams(decl)} ${inlined}`.trim() };
    return { kind: "type", sig: `${typeParams(decl)} ${norm(decl.type.getText())}`.trim() };
  }
  if (ts.isInterfaceDeclaration(decl)) return { kind: "interface", sig: `${typeParams(decl)} ${interfaceBody(decl)}`.trim() };
  if (ts.isClassDeclaration(decl)) return { kind: "class", sig: e.getName() };
  if (ts.isEnumDeclaration(decl)) return { kind: "enum", sig: decl.members.map((m) => m.name.getText()).join(" | ") };

  const fn = ts.isFunctionDeclaration(decl);
  const type = checker.getTypeOfSymbolAtLocation(e, decl);

  // Prefer the CALL SIGNATURE over `typeToString`. Attaching a property to a function — which every
  // component does via `X.displayName = "X"` — makes TypeScript print the type as `typeof X`, so 21
  // components recorded no signature at all and four recorded an internal name (`typeof SelectFlat`).
  // Whether a component was covered came down to whether it happened to set a displayName.
  const calls = type.getCallSignatures();
  if (calls.length > 0) {
    const sig = calls.map((c) => norm(checker.signatureToString(c, decl, ts.TypeFormatFlags.NoTruncation))).join(" & ");
    return { kind: fn ? "function" : "const", sig };
  }

  const sig = norm(checker.typeToString(type, decl, ts.TypeFormatFlags.NoTruncation));
  return { kind: fn ? "function" : "const", sig };
}

// Build the snapshot as ordered sections (one per subpath) so the check-mode diff
// can compare section-by-section — export names are unique *within* a subpath, so a
// signature that also appears under another entry point never masks a real change.
function buildSections() {
  // A snapshot generated from a tree that does not parse is not a record of anything. Fail before
  // writing rather than let a half-broken tree be laundered into the committed contract.
  const syntactic = program.getSyntacticDiagnostics();
  if (syntactic.length > 0) {
    const first = syntactic.slice(0, 5).map((d) => {
      const { line } = d.file ? d.file.getLineAndCharacterOfPosition(d.start ?? 0) : { line: 0 };
      return `  ${d.file?.fileName ?? "?"}:${line + 1} — ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`;
    });
    console.error(`✖ ${syntactic.length} syntax error(s) — refusing to snapshot a tree that does not parse:\n${first.join("\n")}`);
    process.exit(1);
  }

  const dead = [];
  const sections = subpaths.map((subpath) => {
    const sf = program.getSourceFile(join(ROOT, entryFor(subpath)));
    const modSym = sf && checker.getSymbolAtLocation(sf);
    const exps = modSym ? checker.getExportsOfModule(modSym) : [];
    const importPath = subpath === "." ? PKG.name : `${PKG.name}/${subpath.replace(/^\.\//, "")}`;
    // Zero exports means the entry file is missing or unreadable. It used to render as a perfectly
    // legitimate `— 0 exports` section, so deleting an entry file and regenerating produced a green
    // gate over a subpath that resolves to nothing for every tag-pinned consumer.
    if (exps.length === 0) dead.push(`${importPath}  (entry: ${entryFor(subpath)}${sf ? "" : " — FILE NOT FOUND"})`);
    const records = exps.map((s) => ({ name: s.getName(), ...describe(s) })).sort((a, b) => a.name.localeCompare(b.name, "en"));

    const lines = ICON_SUBPATH.test(subpath) ? rosterLines(records) : records.map((r) => `- \`${r.kind}\` **${r.name}** — ${r.sig}`);
    return { importPath, count: exps.length, lines };
  });

  if (dead.length > 0) {
    console.error(`✖ subpath(s) exporting nothing — a consumer importing these gets an empty module:\n  ${dead.join("\n  ")}`);
    process.exit(1);
  }
  return sections;
}

/** The icon catalogue subpaths — `./icons` and `./icons/<family>`. */
const ICON_SUBPATH = /^\.\/icons(\/|$)/;

/**
 * An icon family as a ROSTER rather than one line per export.
 *
 * Rendered the normal way, the six icon subpaths added ~1,750 lines to this file — 1,179 of them
 * identical but for a name, since every core icon has the exact same signature (`IconComponent`).
 * That is not a review aid, it is a wall that hides the twenty lines that matter.
 *
 * The guarantee is unchanged: exports are grouped BY SIGNATURE and every name is still listed, so a
 * removed or renamed icon still shows up as a diff, and a changed signature still moves a whole
 * group. Only the redundancy is gone. Names wrap at a fixed width so removing one icon touches one
 * line instead of rewriting the block.
 */
function rosterLines(records) {
  const groups = new Map();
  for (const r of records) {
    const key = `\`${r.kind}\` — ${r.sig}`;
    groups.set(key, [...(groups.get(key) ?? []), r.name]);
  }

  const out = [];
  for (const [key, names] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
    out.push(`- ${names.length} × ${key}`);
    let line = "  ";
    for (const name of names) {
      const next = line === "  " ? `  ${name}` : `${line}, ${name}`;
      if (next.length > 118) {
        out.push(`${line},`);
        line = `  ${name}`;
      } else {
        line = next;
      }
    }
    if (line.trim()) out.push(line);
  }
  return out;
}

function render(sections) {
  const out = [
    "# jenosize-ui public API snapshot",
    "",
    "<!-- GENERATED by scripts/api-snapshot.mjs — do NOT edit by hand.",
    "     Run `pnpm api` to regenerate; `pnpm api:check` gates it in the pre-commit hook.",
    "     Every line below is a public contract: a removed/renamed export or a changed",
    "     signature is a BREAKING change for tag-pinned consumers. Review diffs carefully. -->",
    "",
  ];
  for (const s of sections) {
    out.push(`## \`${s.importPath}\`  —  ${s.count} export${s.count === 1 ? "" : "s"}`, "");
    for (const l of s.lines) out.push(l);
    out.push("");
  }
  return out.join("\n").replace(/\n+$/, "\n");
}

// Parse a committed snapshot back into { importPath -> lines[] } by its `## ` headers.
function parseSections(text) {
  const map = new Map();
  let key = null;
  for (const line of text.split("\n")) {
    const h = line.match(/^## `([^`]+)`/);
    if (h) {
      key = h[1];
      map.set(key, []);
    } else if (key && (line.startsWith("- ") || line.startsWith("  "))) {
      // `  `-indented lines are an icon family's wrapped roster (see rosterLines). Without them the
      // equality check would still be right, but the reported diff would omit every icon name.
      map.get(key).push(line);
    }
  }
  return map;
}

const sections = buildSections();
const current = render(sections);
const check = process.argv.includes("--check");

if (check) {
  let committed = "";
  try {
    committed = readFileSync(SNAPSHOT, "utf8");
  } catch {
    console.error("✖ api-snapshot.md is missing. Run `pnpm api` and commit it.");
    process.exit(1);
  }
  if (committed === current) {
    console.log("✓ public API snapshot is in sync");
    process.exit(0);
  }
  const before = parseSections(committed);
  const after = new Map(sections.map((s) => [s.importPath, s.lines]));
  const allPaths = [...new Set([...before.keys(), ...after.keys()])];
  console.error("✖ public API surface changed but api-snapshot.md is stale.\n");
  for (const path of allPaths) {
    const oldLines = before.get(path) ?? [];
    const newLines = after.get(path) ?? [];
    const oldSet = new Set(oldLines);
    const newSet = new Set(newLines);
    const removed = oldLines.filter((l) => !newSet.has(l));
    const added = newLines.filter((l) => !oldSet.has(l));
    if (!removed.length && !added.length) continue;
    console.error(`  ${path}`);
    for (const l of removed) console.error(`    - ${l.replace(/^- /, "")}`);
    for (const l of added) console.error(`    + ${l.replace(/^- /, "")}`);
  }
  console.error("\n  Removed/renamed exports or changed signatures are BREAKING for tag-pinned consumers.");
  console.error("  If this change is intentional, run `pnpm api` and commit the updated api-snapshot.md.");
  process.exit(1);
}

writeFileSync(SNAPSHOT, current);
const total = sections.reduce((n, s) => n + s.count, 0);
console.log(`✓ wrote api-snapshot.md — ${sections.length} subpaths, ${total} exports`);
