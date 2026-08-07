#!/usr/bin/env node
// jenosize-ui Field-family PARITY gate.
//
//   pnpm field:check   — fail if a Field-based control drops a shared frame prop (CI / pre-commit)
//   pnpm field:audit   — survey mode: print the matrix, exit 0
//
// WHY: the label/hint/error chrome is centralized in `FieldFrame` / `FieldGroupFrame`
// (AGENTS.md §6), so every control wrapped in one CAN offer the whole chrome contract. Nothing
// forced it to, and the family silently drifted: `hideRequiredIndicator` shipped on Input,
// NumberInput, Select, NativeSelect, DateInput, PaymentInput, Radio and CheckboxGroup but was
// missing on Textarea, Combobox and both TagInputs — same component family, same
// frame, different API. A caller cannot know which control forgot; they just hit a type error on
// a prop that works one field up the form.
//
// The rule this gate encodes: if you render a `<FieldFrame>` / `<FieldGroupFrame>`, you expose
// and forward EVERY shared frame prop. Not "most". Adding a new one to the frame is then a
// deliberate, gated fan-out across the family instead of a prop that lands on one component.
//
// Two kinds of check per control:
//   1. DECLARED — the prop is part of its public props type (directly, or via a shared base type
//      / a Base UI root type it extends — resolved by following local `extends` + type aliases).
//   2. FORWARDED — the prop appears as an attribute on its `<FieldFrame>`/`<FieldGroupFrame>` call.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COMPONENTS = join(ROOT, "src/components");

// The shared chrome contract. Every FieldFrame/FieldGroupFrame consumer must declare AND forward
// each of these. Add a prop here only when it is genuinely universal — the gate then tells you
// every control you still owe an implementation.
const SHARED = [
  "label",
  "tooltip",
  "tooltipDescription",
  "hint",
  "required",
  "hideRequiredIndicator",
  "invalid",
  "error",
  "disabled",
  "fullWidth",
  "className",
];

// `invalid` is the ONE shared prop that is deliberately not forwarded verbatim: the frame takes
// the derived `isInvalid`/`showError` pair from `useFieldValidity(invalid, error)` instead. So it
// is declaration-checked only.
const DECLARE_ONLY = new Set(["invalid"]);

// `required` / `disabled` are standard native + Base UI attributes, so a control legitimately
// inherits them from the type it extends (`ComponentPropsWithoutRef<"input">`, a Base UI root)
// instead of re-declaring them. That inheritance is invisible here (we resolve local types only),
// so for these two the observable contract — do they reach the frame? — is what gets checked.
const FORWARD_ONLY = new Set(["required", "disabled", "className"]);

// The shared BOX contract (`FieldShell`, `src/components/field/shell.tsx`) — the exact same rule
// one level in. A control that renders the shared shell can offer all four caller slots, so it
// MUST: a caller moving between fields in one form must not discover that `trailingAddon` works on
// `<Input>` but not `<Select>`. `glyph*`/`segment*` are the HOST's own chrome, not caller slots, so
// they are deliberately not part of the contract.
const SHELL_SLOTS = ["leading", "trailing", "leadingAddon", "trailingAddon"];

// Documented, deliberate exceptions — a control that genuinely cannot honour a shared prop.
// Keep this list SHORT and always with a reason; it is the gate's honesty, not its escape hatch.
// EMPTY today: every Field control honours the whole contract.
const EXCEPTIONS = {};

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (entry.endsWith(".tsx") && !entry.includes(".test.")) out.push(p);
  }
  return out;
}

/** Every property name declared by an interface/type-literal in `sf`, keyed by type name. */
function declaredMembers(sf) {
  const byName = new Map();
  const collect = (name, members, heritage) => {
    const set = byName.get(name) ?? { props: new Set(), extends: [] };
    for (const m of members) {
      if ((ts.isPropertySignature(m) || ts.isMethodSignature(m)) && m.name && ts.isIdentifier(m.name)) set.props.add(m.name.text);
    }
    set.extends.push(...heritage);
    byName.set(name, set);
  };
  /** Type-reference names inside a type node (`Omit<A, …> & B` → ["A", "B"]). */
  const refs = (node) => {
    const out = [];
    const visit = (n) => {
      if (ts.isTypeReferenceNode(n) && ts.isIdentifier(n.typeName)) {
        // `Omit<X, "a">` / `Pick<X, …>` — recurse into the wrapped type, skip the key literals.
        if (/^(Omit|Pick|Partial|Required|Readonly)$/.test(n.typeName.text)) {
          if (n.typeArguments?.[0]) visit(n.typeArguments[0]);
          return;
        }
        out.push(n.typeName.text);
      }
      ts.forEachChild(n, visit);
    };
    visit(node);
    return out;
  };
  const visit = (node) => {
    if (ts.isInterfaceDeclaration(node)) {
      const heritage = (node.heritageClauses ?? []).flatMap((h) => h.types.flatMap((t) => refs(t)));
      collect(node.name.text, node.members, heritage);
    } else if (ts.isTypeAliasDeclaration(node)) {
      if (ts.isTypeLiteralNode(node.type)) collect(node.name.text, node.type.members, refs(node.type));
      else collect(node.name.text, [], refs(node.type));
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return byName;
}

/** Resolve a type's props through its `extends` chain, across the files we were given. */
function resolveProps(typeName, tables, seen = new Set()) {
  if (seen.has(typeName)) return new Set();
  seen.add(typeName);
  const props = new Set();
  for (const table of tables) {
    const entry = table.get(typeName);
    if (!entry) continue;
    for (const p of entry.props) props.add(p);
    for (const parent of entry.extends) for (const p of resolveProps(parent, tables, seen)) props.add(p);
  }
  return props;
}

/** The attributes on every `<FieldFrame …>` / `<FieldGroupFrame …>` element in `sf`, as
 *  `name → initializer text`. The TEXT matters: an attribute that is present but hardcoded
 *  (`className="items-start font-sans"`) forwards nothing — the caller's value is dropped — so
 *  presence alone would be a false pass. */
function frameAttrs(sf, tag = /^Field(Group)?Frame$/) {
  const calls = [];
  const visit = (node) => {
    const opening = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
    if (opening && tag.test(opening.tagName.getText())) {
      const attrs = new Map();
      for (const attr of opening.attributes.properties) {
        if (ts.isJsxAttribute(attr) && ts.isIdentifier(attr.name)) attrs.set(attr.name.text, attr.initializer?.getText(sf) ?? "");
      }
      calls.push(attrs);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return calls;
}

/** Does this frame attribute carry a caller-driven value, or is it hardcoded? Anything that reads
 *  a variable passes — the prop itself (`className={className}`), a member (`required={props.required}`),
 *  or a derived expression (`hint={tags.length === 0 ? hint : undefined}`,
 *  `error={effectiveError}`). Only a pure LITERAL fails: `className="items-start font-sans"` or
 *  `hideRequiredIndicator={false}` pins the value and silently swallows whatever the caller passed.
 *  (Deliberately not a taint analysis — the literal case is the one that actually bites.) */
function carriesCallerValue(initializerText) {
  const text = initializerText.trim();
  if (text === "") return true; // shorthand `required` — a boolean prop written bare
  if (/^["'`]/.test(text)) return false; // "a string literal"
  const inner = text.replace(/^\{/, "").replace(/\}$/, "").trim();
  return !/^(true|false|null|undefined|-?\d+(\.\d+)?|["'`].*["'`])$/s.test(inner);
}

const files = walk(COMPONENTS).filter((f) => !f.includes(`${join("components", "field")}`));
const parse = (f) => ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

// Sibling files in the same component folder often hold the shared props type
// (`tag-input-shared.tsx`), so resolve declarations against the whole folder.
const parsed = new Map(files.map((f) => [f, parse(f)]));
const tableFor = new Map([...parsed].map(([f, sf]) => [f, declaredMembers(sf)]));

const rows = [];
const shellRows = [];
for (const [file, sf] of parsed) {
  const calls = frameAttrs(sf);
  const shellCalls = frameAttrs(sf, /^FieldShell$/);
  if (!calls.length && !shellCalls.length) continue;
  const folder = dirname(file);
  const tables = [...tableFor].filter(([f]) => dirname(f) === folder).map(([, t]) => t);
  // Every prop name this file's public `*Props` types expose (any type ending in `Props`).
  const declared = new Set();
  for (const table of tables) {
    for (const name of table.keys()) {
      if (!name.endsWith("Props")) continue;
      for (const p of resolveProps(name, tables)) declared.add(p);
    }
  }
  // A control satisfies "forwarded" if ANY of its frame calls passes the prop THROUGH (Select
  // renders one frame; TagInput's two variants live in separate files).
  const forwarded = new Set(calls.flatMap((c) => [...c].filter(([, value]) => carriesCallerValue(value)).map(([name]) => name)));
  const rel = file.slice(COMPONENTS.length + 1);
  const exceptions = EXCEPTIONS[rel] ?? {};

  if (shellCalls.length) {
    const shellForwarded = new Set(shellCalls.flatMap((c) => [...c].filter(([, value]) => carriesCallerValue(value)).map(([name]) => name)));
    shellRows.push({
      rel,
      missing: SHELL_SLOTS.filter((p) => !declared.has(p)),
      notForwarded: SHELL_SLOTS.filter((p) => declared.has(p) && !shellForwarded.has(p)),
    });
  }
  if (!calls.length) continue;

  rows.push({
    rel,
    missing: SHARED.filter((p) => !exceptions[p] && !FORWARD_ONLY.has(p) && !declared.has(p)),
    notForwarded: SHARED.filter((p) => !exceptions[p] && !DECLARE_ONLY.has(p) && (FORWARD_ONLY.has(p) || declared.has(p)) && !forwarded.has(p)),
    waived: Object.keys(exceptions),
  });
}

rows.sort((a, b) => a.rel.localeCompare(b.rel));
shellRows.sort((a, b) => a.rel.localeCompare(b.rel));

const check = process.argv.includes("--check");
const offenders = rows.filter((r) => r.missing.length || r.notForwarded.length);
const shellOffenders = shellRows.filter((r) => r.missing.length || r.notForwarded.length);

if (!offenders.length && !shellOffenders.length) {
  const waived = rows.filter((r) => r.waived.length);
  console.log(`✓ Field family in parity — ${rows.length} control(s) declare + forward all ${SHARED.length} shared frame props`);
  console.log(`✓ Shell family in parity — ${shellRows.length} control(s) declare + forward all ${SHELL_SLOTS.length} caller slots`);
  for (const r of waived) console.log(`  ℹ ${r.rel}: waived ${r.waived.join(", ")} (see EXCEPTIONS in scripts/check-field-parity.mjs)`);
  process.exit(0);
}

if (offenders.length) {
  console.error("✖ Field-family parity broken — a control wrapped in FieldFrame/FieldGroupFrame drops a shared prop:\n");
}
for (const r of offenders) {
  console.error(`  src/components/${r.rel}`);
  if (r.missing.length) console.error(`    ✗ not in its public props type: ${r.missing.join(", ")}`);
  if (r.notForwarded.length) console.error(`    ✗ declared but never passed to the frame: ${r.notForwarded.join(", ")}`);
}
console.error("\n  The frame chrome is centralized (AGENTS.md §6) — every Field control exposes ALL of it.");
console.error("  Add the prop + forward it, or add a reasoned entry to EXCEPTIONS in scripts/check-field-parity.mjs.");

if (shellOffenders.length) {
  console.error("\n✖ Shell-family parity broken — a control rendering FieldShell drops a caller slot:\n");
  for (const r of shellOffenders) {
    console.error(`  src/components/${r.rel}`);
    if (r.missing.length) console.error(`    ✗ not in its public props type: ${r.missing.join(", ")}`);
    if (r.notForwarded.length) console.error(`    ✗ declared but never passed to the shell: ${r.notForwarded.join(", ")}`);
  }
  console.error("\n  The box chrome is ONE contract (src/components/field/shell.tsx) — a control that renders the");
  console.error("  shared shell exposes ALL four caller slots. `glyph*`/`segment*` are the host's own chrome, not slots.");
}

if (check) process.exit(1);
console.log(`\n(survey — ${offenders.length + shellOffenders.length} control(s) out of parity; run with --check to gate)`);
