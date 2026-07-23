#!/usr/bin/env node
// jenosizeui opinionated-compound-API gate.
//
//   pnpm compound:check      — fail on an un-opinionated compound export or a leaked part name (CI)
//   node scripts/check-compound-api.mjs   — survey mode: print the report, exit 0
//
// WHY: the house rule is "opinionated, not flexible" (AGENTS.md §1) — expose the SIMPLEST form
// that is still fully expressive. A component may only ship a raw compound namespace
// (`X.Root`/`X.Trigger`/…) when the compound genuinely unlocks capability a flat prop-driven
// call cannot (heterogeneous parts — Dialog, DropdownMenu). Otherwise it must be CALLABLE with a
// flat default (`Object.assign(Flat, { …parts })`, like Select/Combobox/Tooltip). Shipping a
// redundant compound gives two inconsistent ways to write the same thing.
//
// Two checks, both blocking:
//   1. FLAT-DEFAULT POLICY — every compound namespace is callable OR in the Tier-B allowlist.
//   2. PART displayName — every part carries `displayName = "<Namespace>.<Part>"` (and the root
//      "<Namespace>") so serialized playground code / React devtools show the PUBLIC name, never
//      an internal one (this is what produced the `TooltipTrigger2` leak in auto-generated code).
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BARREL = join(ROOT, "src/index.ts");

// Tier-B: genuinely compound-first (heterogeneous parts / arbitrary panels) — a flat call can't
// express them, so a bare namespace is correct. Keep this list SHORT and justified.
const TIER_B = new Map([
  ["Dialog", "heterogeneous parts (Trigger/Title/Description/Close/Footer) — not flat-expressible"],
  ["AlertDialog", "heterogeneous parts + forced action buttons — not flat-expressible"],
  ["DropdownMenu", "arbitrary items/separators/submenus/checkbox-radio items — not flat-expressible"],
]);

const cfgPath = ts.findConfigFile(ROOT, ts.sys.fileExists, "tsconfig.json");
const parsed = ts.parseJsonConfigFileContent(ts.readConfigFile(cfgPath, ts.sys.readFile).config, ts.sys, ROOT);
const program = ts.createProgram([BARREL], { ...parsed.options, noEmit: true });
const checker = program.getTypeChecker();

const resolveAlias = (sym) => {
  let s = sym;
  while (s.flags & ts.SymbolFlags.Alias) s = checker.getAliasedSymbol(s);
  return s;
};
const isPascal = (n) => /^[A-Z][A-Za-z0-9]*$/.test(n);
const isComponentType = (t) => checker.getSignaturesOfType(t, ts.SignatureKind.Call).length > 0 || !!(t.getProperty("$$typeof") ?? null);

const barrelSym = checker.getSymbolAtLocation(program.getSourceFile(BARREL));
const exports = barrelSym ? checker.getExportsOfModule(barrelSym) : [];

// A compound namespace = an exported value with ≥1 PascalCase property that is itself a component.
const namespaces = [];
for (const sym of exports) {
  const e = resolveAlias(sym);
  const decl = e.valueDeclaration ?? e.declarations?.[0];
  if (!decl) continue;
  const name = sym.getName(); // the EXPORTED name (e.g. `Tooltip`), not the local decl (`TooltipExport`)
  if (!isPascal(name)) continue;
  const type = checker.getTypeOfSymbolAtLocation(e, decl);
  const parts = type
    .getProperties()
    .map((p) => p.getName())
    .filter((n) => isPascal(n) && isComponentType(checker.getTypeOfSymbolAtLocation(type.getProperty(n), decl)));
  if (parts.length === 0) continue;
  const callable = checker.getSignaturesOfType(type, ts.SignatureKind.Call).length > 0;
  namespaces.push({ name, parts, callable, file: decl.getSourceFile().fileName });
}

// Read every .tsx in a namespace's own directory → the pool of `.displayName = "…"` strings.
function displayNamesIn(file) {
  const dir = dirname(file);
  const text = readdirSync(dir)
    .filter((f) => f.endsWith(".tsx") || f.endsWith(".ts"))
    .map((f) => readFileSync(join(dir, f), "utf8"))
    .join("\n");
  const found = new Set();
  for (const m of text.matchAll(/\.displayName\s*=\s*["'`]([^"'`]+)["'`]/g)) found.add(m[1]);
  return found;
}

const policyFails = [];
const nameFails = [];
for (const ns of namespaces.sort((a, b) => a.name.localeCompare(b.name))) {
  if (!ns.callable && !TIER_B.has(ns.name)) {
    policyFails.push(ns);
  }
  const declared = displayNamesIn(ns.file);
  // A CALLABLE namespace renders as `<X>` (the flat fn) → require the root name `"X"` on it. A BARE
  // Tier-B namespace is only ever rendered part-by-part (`<X.Root>`), never as `<X>`, so there is no
  // root element to name — require only the dotted part names.
  const expected = ns.parts.map((p) => `${ns.name}.${p}`);
  if (ns.callable) expected.unshift(ns.name);
  const missing = expected.filter((n) => !declared.has(n));
  if (missing.length) nameFails.push({ name: ns.name, missing });
}

const check = process.argv.includes("--check");
if (!policyFails.length && !nameFails.length) {
  console.log(`✓ compound APIs OK — ${namespaces.length} namespaces (callable-or-Tier-B, all parts named)`);
  process.exit(0);
}

if (policyFails.length) {
  console.error("✖ un-opinionated compound API — a raw parts-namespace with no flat default:\n");
  for (const ns of policyFails) {
    console.error(`  ${ns.name}  (parts: ${ns.parts.join(", ")})`);
    console.error(`    → make it callable with a flat default (Object.assign(Flat, { …parts })), OR`);
    console.error(`      add it to TIER_B in check-compound-api.mjs with a reason if it is genuinely compound.`);
  }
  console.error("");
}
if (nameFails.length) {
  console.error("✖ compound part(s) missing a public dotted `displayName` (serialized code will leak internal names):\n");
  for (const f of nameFails) console.error(`  ${f.name}: add ${f.missing.map((n) => `\`${n}\``).join(", ")} via \`Fn.displayName = "…"\``);
  console.error("");
}

if (check) process.exit(1);
console.log(`(survey — ${policyFails.length} policy, ${nameFails.length} name; run with --check to gate)`);
