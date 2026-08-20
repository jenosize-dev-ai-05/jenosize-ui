#!/usr/bin/env node
// jenosize-ui opinionated-compound-API gate.
//
//   pnpm compound:check      — fail on an un-opinionated compound export or a leaked part name (CI)
//   node scripts/check-compound-api.mjs   — survey mode: print the report, exit 0
//
// WHY: the house rule is "opinionated, not flexible" (AGENTS.md §1) — expose the SIMPLEST form
// that is still fully expressive. Two tiers, one shared vocabulary (a "namespace" = an exported
// PascalCase value carrying ≥1 PascalCase component property):
//   • Tier B ships a bare parts-namespace ONLY when the compound genuinely unlocks capability a
//     flat prop-driven call cannot. It is EMPTY today: Dialog/AlertDialog are FLAT
//     (trigger/title/description/footer props + a `close()` render-fn), DropdownMenu is FLAT
//     (trigger + a recursive `items` union) and Tabs is FLAT (`items: TabItem[]`, content included).
//   • Tier A (the data-first list controls — Select, Combobox, RadioGroup, CheckboxGroup, TagGroup,
//     DropdownMenu, Tabs) like Tooltip: `<Select options=… />` with ZERO public compound parts. Every
//     capability lands on a bounded prop (option metadata / a fixed enum / a named slot like `actions`),
//     never a render prop or children. A redundant compound = two inconsistent ways to write one thing.
//
// Three checks, all blocking:
//   1. FLAT-DEFAULT POLICY  — every detected namespace is callable OR in the Tier-B allowlist.
//   2. TIER-A FLAT-ONLY     — no Tier-A name may appear as a namespace (i.e. ship parts) at all.
//   3. PART displayName     — every detected part carries `displayName = "<Namespace>.<Part>"` (and
//      the root "<Namespace>" for a callable) so serialized code / devtools show the PUBLIC name
//      (this is what produced the `TooltipTrigger2` leak in auto-generated code).
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BARREL = join(ROOT, "src/index.ts");

// Tier-B: genuinely compound-first (heterogeneous parts a flat call can't express), so a bare
// namespace is correct. Keep this list SHORT and justified. EMPTY today — Tabs was the last member
// and is now flat (`items: TabItem[]`), so it lives in TIER_A below instead.
const TIER_B = new Map();

// Tier-A: data-first list controls that MUST be flat-only — a homogeneous `options` (or enumerable
// `items`) list plus bounded props expresses everything, so shipping ANY public compound part is
// forbidden (the inverse of Tier-B, which REQUIRES parts). If a capability seems to need a part, fold
// it into a bounded option field / fixed enum / named slot (e.g. `actions`) — never a render prop.
const TIER_A = new Map([
  ["Select", "flat-only: options + actions/meta + fixed ListboxOption metadata — no public parts"],
  ["Combobox", "flat-only: options + filter/loading/emptyMessage + actions/meta — no public parts"],
  ["RadioGroup", "flat-only: options (label/hint/disabled/className, nested groups) — no public parts"],
  ["CheckboxGroup", "flat-only: options (label/hint/disabled) + selectAllLabel/allValues — no public parts"],
  ["TagGroup", "flat-only: options (label/leading/trailing/wrap/truncate/className) — no public parts"],
  ["DropdownMenu", "flat-only: trigger + recursive items[] union (action/separator/group/submenu/checkbox/radio) — no public parts"],
  ["Tabs", "flat-only: items[] (label/leading/trailing/content) — no public parts"],
  ["Breadcrumb", "flat-only: items[] (label/leading/trailing/href/render) + maxItems collapse — no public parts"],
  ["Table", "flat-only: rows + columns[] (header/cell/sortable/align/pin/filter) + bounded toolbar/rowActions/expansion — no public parts"],
  [
    "Tree",
    "flat-only: a REQUIRED useTree() instance + presentational size/guide/emptyMessage — nodes, selection, filter, async and reorder all reach it through the hook (a fifth data channel, like Table's columns+rows), and there are no public parts",
  ],
  [
    "KanbanBoard",
    "flat-only: a REQUIRED useKanban() instance + presentational size/height/loading — columns, items, lanes, paging and column reorder all reach it through the hook, and there are no public parts",
  ],
  [
    "ProgressSteps",
    "flat-only: a REQUIRED useSteps() instance + presentational marker/align/connector/orientation/size — items, current, completed, errors and validation all reach it through the hook, and there are no public parts (StepPanel is a SIBLING top-level export, never ProgressSteps.Panel)",
  ],
  [
    "Dropzone",
    "flat-only: accept/multiple/maxSize/maxFiles/acceptDirectory + the §6 frame contract + onFilesChange/onReject — the reference's FileUpload.{Root,List,DropZone,ListItemProgressBar,ListItemProgressFill} flattens away entirely, because Root/List are context-less `flex flex-col gap-*` wrappers and the two list items are a `treatment` enum; no public parts",
  ],
  [
    "FileList",
    "flat-only: files[] (the ONE data channel) + treatment enum + onRemove/onCancel/onRetry + the `fileIcon` data→node function — no row, glyph or meta part is public, and there is no children",
  ],
  [
    "Slider",
    "flat-only: a discriminated union of a NUMERIC scale (min/max/step/marks/editable) and an ORDINAL options[] one, plus the §6 frame contract — Base UI's Root/Control/Track/Indicator/Thumb/Value all stay internal, and there is no children",
  ],
  ["Pagination", "flat-only: page/pageCount/pageSize + variant enum — not a compound, no public parts"],
  ["Callout", "flat-only: title/description/icon/tone/actions[] — bounded action rows, no public parts"],
  ["InlineBanner", "flat-only: title/description/icon/tone/announce/actions[] — bounded action rows, no public parts"],
  ["AreaChart", "flat-only: data rows + series[] (key/label/color) + bounded fill/stacked/curve/legend/grid — one hidden recharts engine, no public parts"],
  ["BarChart", "flat-only: data rows + series[] + bounded stacked/layout/legend/grid — no public parts"],
  ["LineChart", "flat-only: data rows + series[] + bounded curve/dashed/dots/legend/grid — no public parts"],
  ["PieChart", "flat-only: ChartDatum[] + bounded donut/size/palette/legend — no public parts"],
  ["RadarChart", "flat-only: data rows + series[] over an `angle` column + bounded max/height/legend — no public parts"],
  ["RadialChart", "flat-only: ChartDatum[] + bounded size/max/track/label/description — no public parts"],
  ["Card", "flat-only: variant/padding/dividers + title/description/leading/trailing/footer node slots — Dialog's shape minus the portal, no public parts"],
  ["Popover", "flat-only: trigger + title/description/leading/trailing/footer node slots + side/align — Dialog's shape plus positioning, no public parts"],
  [
    "Calendar",
    "flat-only: a REQUIRED useCalendar() instance + presentational size/showNowLine/className — events, view and config all reach it through the hook (a fourth data channel, like Table's columns+rows), and there are no public parts",
  ],
  ["DateCalendar", "flat-only: value/onValueChange + bounded min/max/disabledDates/locale/era/size — grid only, no public parts"],
  ["DateRangeCalendar", "flat-only: value/onValueChange + months/minNights/maxNights — grid only, no public parts"],
  ["DatePicker", "flat-only: FieldFrame props + format/dateInputFormat/commit — the popover body is built in, no public parts"],
  ["DateRangePicker", "flat-only: FieldFrame props + range value + presets[]/commit — bounded preset rows, no public parts"],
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

// TIER-A FLAT-ONLY: a Tier-A name appearing in `namespaces` means it re-grew a PascalCase component
// part (zero-part exports fall out at the `parts.length === 0` guard, so presence here IS the
// regression signal). Keep the allowlists honest: every Tier-A/Tier-B name must resolve to a real
// barrel export, else a typo would silently disable the rule.
const exportNames = new Set(exports.map((e) => e.getName()));
const tierAFails = namespaces.filter((ns) => TIER_A.has(ns.name));
const missingAllowlisted = [...TIER_A.keys(), ...TIER_B.keys()].filter((n) => !exportNames.has(n));

const check = process.argv.includes("--check");
if (!policyFails.length && !nameFails.length && !tierAFails.length && !missingAllowlisted.length) {
  console.log(`✓ compound APIs OK — ${namespaces.length} namespace(s) (callable-or-Tier-B, parts named); ${TIER_A.size} Tier-A flat-only`);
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
if (tierAFails.length) {
  console.error("✖ Tier-A must be FLAT-ONLY — a data-first list control is exporting compound parts:\n");
  for (const ns of tierAFails) {
    console.error(`  ${ns.name}  (parts: ${ns.parts.join(", ")})`);
    console.error(`    → ${TIER_A.get(ns.name)}`);
    console.error(`      Fold the capability into a bounded option field / fixed enum / named slot (never a render prop or children),`);
    console.error(`      and export the callable flat fn only (no Object.assign parts). Remove the name from TIER_A only if it truly becomes Tier-B.`);
  }
  console.error("");
}
if (nameFails.length) {
  console.error("✖ compound part(s) missing a public dotted `displayName` (serialized code will leak internal names):\n");
  for (const f of nameFails) console.error(`  ${f.name}: add ${f.missing.map((n) => `\`${n}\``).join(", ")} via \`Fn.displayName = "…"\``);
  console.error("");
}
if (missingAllowlisted.length) {
  console.error(`✖ allowlist drift — these Tier-A/Tier-B names are not barrel exports (typo? renamed?): ${missingAllowlisted.join(", ")}\n`);
}

if (check) process.exit(1);
console.log(
  `(survey — ${policyFails.length} policy, ${nameFails.length} name, ${tierAFails.length} tier-A, ${missingAllowlisted.length} allowlist; run with --check to gate)`
);
