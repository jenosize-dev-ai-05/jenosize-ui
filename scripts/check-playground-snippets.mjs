#!/usr/bin/env node
// jenosize-ui playground "self-contained code" gate.
//
//   pnpm snippet:check   — fail if a shown code snippet references a symbol the reader can't see
//   pnpm snippet:audit    — survey mode: print the report, exit 0
//
// WHY: every `ready` playground shows the source that reproduces its preview (AGENTS.md §9,
// enforced by play:check). But "shows code" is not enough — the code must be COPY-PASTEABLE:
// a snippet that reads `items={MANY_TABS}` or `content: <Preview />` points at a page-local
// const / a phantom component the reader never sees. It looks like real source but can't be run.
// This gate parses every `<CodeBlock code={…}>` / `<ExampleBlock code={…}>` snippet, reconstructs
// its text, and flags any JSX component tag or SCREAMING_SNAKE data const that is neither
//   (a) imported by the page from the library / lucide-react / React (a real importable symbol), nor
//   (b) defined inline within the snippet itself.
// It canNOT prove a snippet mirrors its live preview (that is a render-vs-string diff — out of scope
// for a static gate); it proves the weaker, decidable property that the snippet stands on its own.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGES_DIR = join(ROOT, "playground/pages");
const SRC_DIR = join(ROOT, "src");

/** Resolve a relative import base (no extension) to a real .ts/.tsx file, or null. */
function resolveModule(fromFile, spec) {
  const base = resolve(dirname(fromFile), spec);
  for (const cand of [`${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (existsSync(cand)) return cand;
  }
  return null;
}

/** Public library surface: every name re-exported (transitively, following `export *`) from src/index.ts.
 *  These are exactly the symbols a reader can `import { X } from "jenosize-ui"`, so a snippet may use them. */
function libraryExports(entry = join(SRC_DIR, "index.ts"), seen = new Set()) {
  const names = new Set();
  if (seen.has(entry) || !existsSync(entry)) return names;
  seen.add(entry);
  const sf = ts.createSourceFile(entry, readFileSync(entry, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  for (const stmt of sf.statements) {
    // `export { A, B } from "…"` / `export type { A } from "…"` / local `export { A }`
    if (ts.isExportDeclaration(stmt) && stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
      for (const el of stmt.exportClause.elements) names.add(el.name.text);
    } else if (ts.isExportDeclaration(stmt) && !stmt.exportClause && stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier)) {
      // `export * from "./path"` → pull that module's own exports
      const target = resolveModule(entry, stmt.moduleSpecifier.text);
      if (target) for (const n of libraryExports(target, seen)) names.add(n);
    } else if (
      (ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt) || ts.isEnumDeclaration(stmt)) &&
      stmt.name &&
      stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      names.add(stmt.name.text);
    } else if ((ts.isTypeAliasDeclaration(stmt) || ts.isInterfaceDeclaration(stmt)) && stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      names.add(stmt.name.text);
    } else if (ts.isVariableStatement(stmt) && stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      for (const d of stmt.declarationList.declarations) if (ts.isIdentifier(d.name)) names.add(d.name.text);
    }
  }
  return names;
}

// React + ambient globals / DOM & utility types a snippet may lean on without importing.
const ALWAYS_OK = new Set([
  "React",
  "Fragment",
  // DOM element + event types (turn up in handler signatures / generics)
  "HTMLElement",
  "HTMLInputElement",
  "HTMLFormElement",
  "HTMLButtonElement",
  "HTMLTextAreaElement",
  "HTMLSelectElement",
  "HTMLDivElement",
  "HTMLSpanElement",
  "HTMLAnchorElement",
  "HTMLParagraphElement",
  "SVGSVGElement",
  "Event",
  "KeyboardEvent",
  "MouseEvent",
  "PointerEvent",
  "FocusEvent",
  "ChangeEvent",
  "FormEvent",
  "FormData",
  // JS + TS utility globals
  "Date",
  "Math",
  "JSON",
  "Array",
  "Object",
  "Promise",
  "Boolean",
  "Number",
  "String",
  "RegExp",
  "Map",
  "Set",
  "Partial",
  "Record",
  "Pick",
  "Omit",
  "Readonly",
  "NonNullable",
]);

// A used symbol is a concern only when it unmistakably names a component or a data blob:
//   - a JSX component tag  (<House …>, <Preview …>)          → must resolve
//   - a SCREAMING_SNAKE id  (MANY_TABS, MEMBER_VIEWS)          → must resolve
// Lowercase locals (items, memberViews, step) are never opaque-looking, so they are ignored.
const isScreaming = (name) => /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/.test(name) || /^[A-Z]{4,}$/.test(name);

// Modules whose imports a reader could reproduce — so a snippet may reference their symbols freely.
// (Library entry, per-component subpaths, lucide icons, React.) Playground-internal helpers do NOT
// count: a `<CodeBlock>`/`ControlPanel` name in a snippet would still be opaque to the reader.
// The library specifier is `jenosize-ui` — a SCOPED name, so the `/` in it is part of the name and
// the subpath alternative has to allow a second one (`jenosize-ui/button`). Anchored at `^` on
// purpose: an unanchored `@jenosize\/ui` would also accept a relative path that merely ends in it.
const READER_MODULE = /(^|\/)src(\/|$)|^@jenosize\/ui(\/|$)|lucide-react|^react$|^react-dom/;

/** Names imported from reader-reproducible modules in one source file. */
function importedNames(sf) {
  const names = new Set();
  const visit = (node) => {
    if (ts.isImportDeclaration(node) && node.importClause && ts.isStringLiteral(node.moduleSpecifier) && READER_MODULE.test(node.moduleSpecifier.text)) {
      const { name, namedBindings } = node.importClause;
      if (name) names.add(name.text); // default import
      if (namedBindings) {
        if (ts.isNamespaceImport(namedBindings)) names.add(namedBindings.name.text);
        else for (const el of namedBindings.elements) names.add(el.name.text);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return names;
}

/** Top-level `const NAME = <initializer>` map — for resolving `code={SOME_CODE}` and interpolated ids. */
function topLevelConsts(sf) {
  const map = new Map();
  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    for (const d of stmt.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.initializer) map.set(d.name.text, d.initializer);
    }
  }
  return map;
}

/**
 * Every code-builder callable by name — for resolving `code={buildX(cfg)}`.
 *
 * Arrow/function-expression consts count too. Collecting only `function` declarations meant
 * `const buildDeepCode = (guide) => …` resolved to nothing, and "nothing" then read as a snippet
 * with zero references, i.e. a silent pass. Two SidebarNavigation builders were unchecked for exactly that
 * reason. Paired with the empty-reconstruction failure below, which is what makes it visible.
 */
function functionDecls(sf) {
  const map = new Map();
  const visit = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) map.set(node.name.text, node);
    if (ts.isVariableDeclaration(node) && node.name && ts.isIdentifier(node.name) && node.initializer) {
      const init = node.initializer;
      if ((ts.isArrowFunction(init) || ts.isFunctionExpression(init)) && init.body) map.set(node.name.text, init);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return map;
}

/** Local `const NAME = init` declared inside a function body — scoped resolution for code builders. */
function localConsts(fnBody) {
  const map = new Map();
  const visit = (node) => {
    if (ts.isVariableStatement(node)) {
      for (const d of node.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.initializer) map.set(d.name.text, d.initializer);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(fnBody);
  return map;
}

/**
 * Reconstruct the (approximate) text a code expression produces. We don't need the exact string —
 * only every token it can contain — so branches are CONCATENATED (both arms of a ternary, every
 * array element) rather than enumerated. Unresolvable holes (member exprs like `t.iconName`, calls
 * we don't model) contribute nothing, which is safe: they never manufacture a false opaque ref.
 */
function evalText(node, consts, fns, depth = 0) {
  if (!node || depth > 40) return "";
  if (ts.isParenthesizedExpression(node)) return evalText(node.expression, consts, fns, depth + 1);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  // `String.raw`…`` — the idiom a snippet uses whenever it contains a backslash it wants shown
  // literally (a regex, a Windows path). The tag is irrelevant to us; the template underneath is
  // the snippet. Six pages used this form and every one of them read as an empty, passing snippet.
  if (ts.isTaggedTemplateExpression(node)) return evalText(node.template, consts, fns, depth + 1);
  if (ts.isTemplateExpression(node)) {
    let out = node.head.text;
    for (const span of node.templateSpans) out += evalText(span.expression, consts, fns, depth + 1) + span.literal.text;
    return out;
  }
  if (ts.isConditionalExpression(node)) {
    return evalText(node.whenTrue, consts, fns, depth + 1) + "\n" + evalText(node.whenFalse, consts, fns, depth + 1);
  }
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    return evalText(node.left, consts, fns, depth + 1) + evalText(node.right, consts, fns, depth + 1);
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((el) => evalText(el, consts, fns, depth + 1)).join("\n");
  }
  if (ts.isSpreadElement(node)) return evalText(node.expression, consts, fns, depth + 1);
  if (ts.isIdentifier(node)) {
    const init = consts.get(node.text);
    return init ? evalText(init, consts, fns, depth + 1) : "";
  }
  // `code={FALLBACK_CODE[state]}` — a lookup table of snippets. Fold every branch: which one the
  // live control selects is not knowable statically, and all of them are shown to a reader.
  if (ts.isElementAccessExpression(node) && ts.isIdentifier(node.expression)) {
    const init = consts.get(node.expression.text);
    if (init && ts.isObjectLiteralExpression(init)) {
      return init.properties.map((p) => (ts.isPropertyAssignment(p) ? evalText(p.initializer, consts, fns, depth + 1) : "")).join("\n");
    }
    return init ? evalText(init, consts, fns, depth + 1) : "";
  }
  if (ts.isCallExpression(node)) {
    // buildXxx(...) → its returned expression
    if (ts.isIdentifier(node.expression) && fns.has(node.expression.text)) {
      const fn = fns.get(node.expression.text);
      // A concise arrow (`(c) => `<Tag …>``) has an EXPRESSION body, not a block — fold it directly.
      if (!ts.isBlock(fn.body)) return evalText(fn.body, consts, fns, depth + 1);
      const scoped = new Map([...consts, ...localConsts(fn.body)]);
      let out = "";
      const visit = (n) => {
        if (ts.isReturnStatement(n) && n.expression) out += evalText(n.expression, scoped, fns, depth + 1) + "\n";
        // A snippet often builds its lines imperatively — `fields.push(`…`)`, `parts.unshift(…)` —
        // rather than in the array initializer. Capture those args too, else an opaque ref pushed
        // in later (e.g. `options={ROLE_OPTIONS}`) is invisible to the gate.
        if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && /^(push|unshift|concat)$/.test(n.expression.name.text)) {
          for (const arg of n.arguments) out += evalText(arg, scoped, fns, depth + 1) + "\n";
        }
        ts.forEachChild(n, visit);
      };
      visit(fn.body);
      return out;
    }
    // <obj>.join(sep) / <obj>.map(cb) → fold to the underlying text
    if (ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      const obj = node.expression.expression;
      if (method === "join") return evalText(obj, consts, fns, depth + 1);
      if (method === "map") {
        const cb = node.arguments[0];
        if (cb && (ts.isArrowFunction(cb) || ts.isFunctionExpression(cb))) {
          const body = cb.body;
          if (ts.isBlock(body)) {
            let out = "";
            const visit = (n) => {
              if (ts.isReturnStatement(n) && n.expression) out += evalText(n.expression, consts, fns, depth + 1) + "\n";
              ts.forEachChild(n, visit);
            };
            visit(body);
            return out;
          }
          return evalText(body, consts, fns, depth + 1); // concise arrow: () => `…`
        }
      }
    }
    return "";
  }
  return "";
}

/** Names declared INSIDE a snippet's own text — a snippet may define + use its own helpers. */
function inlineDefinedNames(text) {
  const names = new Set();
  for (const m of text.matchAll(/\b(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  // Destructuring binds names too — `const [form, Form] = useForm(…)` (the form
  // layer's shape) and `const { a, b } = …` are self-contained declarations.
  for (const m of text.matchAll(/\b(?:const|let|var)\s+[[{]([^\]}]*)[\]}]\s*=/g)) {
    for (const raw of m[1].split(",")) {
      const name = raw.replace(/^[^:]*:/, "").trim(); // `{ key: local }` binds `local`
      if (/^[A-Za-z_$][\w$]*$/.test(name)) names.add(name);
    }
  }
  for (const m of text.matchAll(/\bimport\b[^;\n]*\{([^}]*)\}/g)) {
    for (const raw of m[1].split(",")) {
      const name = raw
        .replace(/\bas\b.*/, "")
        .replace(/\btype\b/, "")
        .trim();
      if (name) names.add(name);
    }
  }
  // A DEFAULT or NAMESPACE import declared in the snippet binds a name just as a braced one does,
  // and is just as reproducible by a reader: `import Link from "next/link"` is the router escape
  // hatch's own example, and the module it names is deliberately NOT a `READER_MODULE` (the
  // library must not bless one router). Reading only the braced form made the snippet that TEACHES
  // routing the one snippet the gate rejected.
  for (const m of text.matchAll(/\bimport\s+(?:type\s+)?(?:\*\s+as\s+)?([A-Za-z_$][\w$]*)\s*(?:,\s*[{*][^;\n]*)?\s+from\b/g)) {
    names.add(m[1]);
  }
  return names;
}

/** Drop comment + string-literal contents so prose ("the SAME state", label="Members") can't
 *  masquerade as a code reference — a real symbol never lives inside a comment or a string. */
function codeOnly(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, " ") // block comments
    .replace(/\/\/[^\n]*/g, " ") // line comments
    .replace(/"(?:[^"\\]|\\.)*"/g, '""') // double-quoted strings
    .replace(/'(?:[^'\\]|\\.)*'/g, "''"); // single-quoted strings
}

/** Opaque symbols referenced by a reconstructed snippet, given what the reader can resolve. */
function opaqueRefs(raw, allowed) {
  const local = inlineDefinedNames(raw);
  const text = codeOnly(raw);
  const ok = (name) => allowed.has(name) || ALWAYS_OK.has(name) || local.has(name);
  const found = new Set();
  // Rule A — JSX component tags must resolve. The negative look-behind skips generic type
  // arguments (`Form<Signup>`, `useState<HTMLInputElement>`) where `<` follows an identifier/`.`.
  for (const m of text.matchAll(/(?<![\w$.])<([A-Z][A-Za-z0-9_]*)[\s/>]/g)) if (!ok(m[1])) found.add(m[1]);
  // Rule B — SCREAMING_SNAKE data consts must resolve.
  for (const m of text.matchAll(/\b([A-Z][A-Z0-9_]*)\b/g)) if (isScreaming(m[1]) && !ok(m[1])) found.add(m[1]);
  return [...found];
}

const check = process.argv.includes("--check");
const offenders = [];
const unreadable = []; // `code={…}` forms this gate could not reconstruct — never a silent pass
let snippetCount = 0;

const files = readdirSync(PAGES_DIR).filter((f) => f.endsWith("Page.tsx"));
const parsed = files.map((file) => ({
  file,
  sf: ts.createSourceFile(file, readFileSync(join(PAGES_DIR, file), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX),
}));

// A symbol importable by the reader is fair game in a snippet: the full public library surface (from
// src/index.ts, even if no page imports it — e.g. `<ToastProvider>`) ∪ every reader-module name any
// page imports (covers lucide icons + subpath entries).
const allowed = new Set(libraryExports());
for (const { sf } of parsed) for (const n of importedNames(sf)) allowed.add(n);

for (const { file, sf } of parsed) {
  const consts = topLevelConsts(sf);
  const fns = functionDecls(sf);

  const visit = (node) => {
    if (
      ts.isJsxAttribute(node) &&
      node.name.getText(sf) === "code" &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression
    ) {
      snippetCount++;
      const text = evalText(node.initializer.expression, consts, fns);
      const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
      // An expression form `evalText` cannot model reconstructs to "", which then yields zero
      // opaque refs and reads as a pass — the gate reporting success precisely where it saw
      // nothing. Anything that renders no text is unreadable, not clean.
      if (text.trim() === "") {
        unreadable.push({ file, line: line + 1, expr: node.initializer.expression.getText(sf).slice(0, 80) });
      }
      const refs = opaqueRefs(text, allowed);
      if (refs.length) offenders.push({ file, line: line + 1, refs });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

if (unreadable.length) {
  console.error("✖ snippet(s) this gate could not reconstruct — it must not report success on what it never read:\n");
  for (const u of unreadable) console.error(`  ${u.file}:${u.line}  code={${u.expr}}`);
  console.error("\n  Teach `evalText` this expression form. Until it can read the snippet, it cannot check it.\n");
}

if (!offenders.length && !unreadable.length) {
  console.log(`✓ every shown snippet is self-contained — ${snippetCount} snippets across ${files.length} pages`);
  process.exit(0);
}

console.error("✖ shown snippet(s) reference symbols the reader can't see (inline the data / use a real import):\n");
const byFile = new Map();
for (const o of offenders) (byFile.get(o.file) ?? byFile.set(o.file, []).get(o.file)).push(o);
for (const [file, items] of byFile) {
  console.error(`  playground/pages/${file}`);
  for (const o of items) console.error(`    ✗ L${o.line}  code={…} references: ${o.refs.join(", ")}`);
}
console.error("\n  A shown snippet must be COPY-PASTEABLE (AGENTS.md §9): inline the data/content, or");
console.error("  reference only symbols the reader can import (library components, lucide icons).");

if (check) process.exit(1);
console.log(`\n(survey — ${offenders.length} snippet(s) with opaque refs; run with --check to gate)`);
