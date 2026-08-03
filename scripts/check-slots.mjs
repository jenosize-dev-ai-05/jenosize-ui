#!/usr/bin/env node
// jenosizeui slot-naming gate.
//
//   pnpm slots:check       — fail on a non-canonical slot NAME, a slot host that hand-rolls its
//                            own wrapper instead of the shared `Slot`, or a wrapper that
//                            blanket-`aria-hidden`s the caller's node (CI / pre-commit)
//   node scripts/check-slots.mjs   — survey mode: print offenders, exit 0
//
// WHY: a component's leading/trailing content slot (the ReactNode you drop an <Avatar>,
// <Badge>, icon, or dot into) is ALWAYS named `leading` / `trailing` — never `leadingIcon`,
// `trailingIcon`, `startIcon`, or `endIcon`. One name across the whole library so a reader
// (and the code-gen) never has to remember which component spells it which way. The slot is
// node-typed on purpose: the caller composes the node and owns its size AND its a11y semantics;
// the control just places it, through the ONE shared wrapper in `src/lib/slot.tsx`.
// (House rules — AGENTS.md §4; full policy in docs/slot-policy.md.)
//
// Scope: this flags ONLY the `*Icon` / start/end antipattern. Text affixes (`prefix`/`suffix`),
// single-icon controls (`ButtonUtility.icon`), and interactive add-ons (`leadingAddon`/
// `trailingAddon`) are DIFFERENT concepts and intentionally out of scope.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COMPONENTS = join(ROOT, "src/components");

// A forbidden slot-prop DECLARATION: `leadingIcon?: …`, `startIcon: …`, `prefix: …`, etc.
// (line-anchored so comments / string literals / usages that merely mention the word don't trip it).
const FORBIDDEN = /^\s*(leadingIcon|trailingIcon|startIcon|endIcon|iconLeading|iconTrailing|prefix|suffix)\??:/;
const SUGGEST = {
  leadingIcon: "leading",
  trailingIcon: "trailing",
  startIcon: "leading",
  endIcon: "trailing",
  iconLeading: "leading",
  iconTrailing: "trailing",
  // A text affix is a `leading` / `trailing` STRING (a string renders as muted affix text).
  prefix: "leading (a string)",
  suffix: "trailing (a string)",
};

// Rule 2 — a slot host must place the node through the shared wrapper (`src/lib/slot.tsx`), which
// owns the one a11y decision. Hand-rolling a `<span>` is how the library ended up with three
// different `aria-hidden` policies (a count chip announced in a Tag, silent in Tabs).
const IMPORTS_SLOT = /from\s+"(?:\.\.\/)+lib\/slot"/;
// …OR delegates the whole box to the shared `FieldShell` (`src/components/field/shell.tsx`), which
// places every caller slot through that same wrapper. This is not an escape hatch: it is the ONE
// shared indirection the bar controls now go through, so `<Input leading>` and `<DateInput leading>`
// resolve to a single `<Slot>` call site instead of one hand-rolled `<span>` per component — the
// exact outcome this rule exists to force. A component that hand-rolls its own `<span>` still fails.
const DELEGATES_TO_SHELL = /from\s+"(?:\.\.\/)+field\/shell"/;
// Files that DECLARE a slot in a type but render nothing (so they need no wrapper).
const TYPE_ONLY = new Set([
  "src/components/field/options.ts",
  "src/components/tag-input/tag-input-shared.tsx",
  // Sidebar's item union. Same shape as field/options.ts: types + two type guards,
  // zero JSX. The rows render in sidebar/Sidebar.tsx, which does place both slots
  // through <Slot> — that is the file this rule needs to hold, and it does.
  "src/components/sidebar/items.ts",
]);

// Rule 3 — the regression this policy exists to prevent: `aria-hidden` on the wrapper that renders
// the CALLER's slot node. `aria-hidden` on an ancestor is a one-way door — the caller cannot
// un-hide from inside it — so a count chip / an <Avatar>'s name is silently dropped from the
// accessible name. A component's OWN fixed glyph (chevron, spinner, ✕) is fine: it is decorative by
// construction and is not a caller slot. `[^<]` keeps the match INSIDE one tag (so it can't run past
// `<AnotherTag>` and pin the blame on a neighbour), while still tolerating a `>` inside a className
// (`[&>svg]:size-4`) via the lazy quantifier.
const HIDDEN_SLOT = /aria-hidden[^<]{0,300}?>\s*\{\s*(?:[A-Za-z_$][\w$]*\??\.)?(leading|trailing)\b/g;

/** Every *.ts / *.tsx under src/components, excluding tests. */
function sourceFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...sourceFiles(p));
    else if (/\.tsx?$/.test(name) && !name.includes(".test.")) out.push(p);
  }
  return out;
}

// DECLARING a slot means an interface member: `leading?: React.ReactNode;`. The optional marker is
// what makes this precise — every slot in the library is optional, and requiring `?` is what keeps
// the rule off an object LITERAL that merely *passes* a slot on (`leading: action.icon,` when
// building a DropdownMenuItem). Those files are consumers, not hosts: they hand a node to a
// component that already wraps it in <Slot>, so demanding the import there would be noise.
const DECLARES_SLOT = /^\s*(?:leading|trailing)\?:/m;

const offenders = [];
const noWrapper = [];
const hidden = [];
for (const file of sourceFiles(COMPONENTS)) {
  const rel = file.slice(ROOT.length + 1);
  const src = readFileSync(file, "utf8");
  src.split("\n").forEach((line, i) => {
    const m = line.match(FORBIDDEN);
    if (m) offenders.push({ file: rel, line: i + 1, name: m[1], fix: SUGGEST[m[1]] });
  });

  if (DECLARES_SLOT.test(src) && !TYPE_ONLY.has(rel) && !IMPORTS_SLOT.test(src) && !DELEGATES_TO_SHELL.test(src)) noWrapper.push(rel);

  for (const m of src.matchAll(HIDDEN_SLOT)) {
    hidden.push({ file: rel, line: src.slice(0, m.index).split("\n").length, name: m[1] });
  }
}

const check = process.argv.includes("--check");

const total = offenders.length + noWrapper.length + hidden.length;

if (total === 0) {
  console.log("✓ slots OK — canonical `leading` / `trailing` naming, every host places the node via the shared `Slot`, none hide it");
  process.exit(0);
}

if (offenders.length) {
  console.error("✖ non-canonical slot prop(s) — a leading/trailing content slot must be named `leading` / `trailing` (AGENTS.md §4):\n");
  for (const o of offenders) console.error(`  ${o.file}:${o.line}  ✗ ${o.name}  →  rename to \`${o.fix}\``);
  console.error("\n  The slot is a node you pass (an <Avatar>/<Badge>/icon/dot). Text affixes (prefix/suffix), a single-icon");
  console.error("  control's `icon`, and interactive `leadingAddon`/`trailingAddon` are different concepts and NOT flagged.");
}
if (noWrapper.length) {
  console.error("\n✖ slot host neither imports the shared wrapper nor delegates to the shared shell:\n");
  for (const f of noWrapper) console.error(`  ${f}  ✗ no \`from "../../lib/slot"\` and no \`from "../field/shell"\``);
  console.error("\n  Place the node with <Slot className={…}>{leading}</Slot>, or hand the whole box to <FieldShell>");
  console.error("  (which does exactly that). One wrapper owns the a11y decision + the bare-`<svg>` cap; a");
  console.error("  hand-rolled `<span>` forks it (docs/slot-policy.md).");
}
if (hidden.length) {
  console.error("\n✖ a caller's slot node is blanket-`aria-hidden` — that is a ONE-WAY DOOR (the caller cannot un-hide it):\n");
  for (const h of hidden) console.error(`  ${h.file}:${h.line}  ✗ aria-hidden wrapper around \`${h.name}\`  →  drop it; the NODE owns its semantics`);
  console.error("\n  A count <Badge> must be announced; decorative nodes hide themselves (<Indicator>) or have no name (a bare <svg>).");
  console.error("  A component's OWN fixed glyph (chevron / spinner / ✕) stays `aria-hidden` — just don't route it through a slot.");
}

if (check) process.exit(1);
console.log(`\n(survey — ${total} issue(s); run with --check to gate)`);
