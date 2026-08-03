#!/usr/bin/env node
// jenosizeui prop type-safety gate.
//
//   pnpm props:check   — fail on an unexplained open prop, or a list control whose `value`
//                        ignores its own `options`/`items` (CI / pre-commit)
//   pnpm props:audit   — survey mode: print offenders, exit 0
//
// WHY: a prop must not be looser than the thing it describes. `TagInput.separators` was `string[]`
// when its value set was five names, and the loose type hid a dead code path for months — paste
// splitting was derived from `s.length === 1`, so `["Enter"]` silently disabled it. `string` is for
// text a human wrote, never for a vocabulary we own. (House rules — AGENTS.md §4 `Typing`; full
// policy in docs/type-safety-policy.md.)
//
// SUBSTRATE: this reads the committed `api-snapshot.md` rather than the sources. That file already
// lists every public export's members with their DECLARED types and is kept fresh by `api:check`, so
// the gate sees exactly the public surface — no false positives from internal style maps like
// `Record<K, { root: string; icon?: string }>`, which a source regex reports as eleven "open string
// props" that aren't props at all. A gate with false positives is a gate people learn to bypass.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SNAPSHOT = join(ROOT, "api-snapshot.md");

/* ------------------------------------------------------------------ allowlist */

// Props allowed to stay `string` / `string[]` / `number`, each with the REASON it is open. Keyed by
// prop name because the shared frame props (`label`, `error`, `tooltip`, …) repeat across 14 controls
// and the reason is identical every time. Categories are documented in docs/type-safety-policy.md:
//
//   free-text        — any string a human writes is valid; nothing to enumerate
//   caller-data      — the caller's own values/keys, not a vocabulary we own
//   url              — a URL or path
//   class-hook       — the deliberate styling escape hatch (AGENTS §4)
//   identifier       — a DOM id / storage key / nonce
//   platform-grammar — an open web-platform grammar (owes a dev-mode warning)
//   dsl              — our own token grammar (owes a dev-mode warning)
//   scalar           — an unbounded count/size (owes a positive-integer warning)
//   a11y             — an accessible name or description
//
// Adding a name here is a DECISION someone has to write down. That is the whole mechanism: a new open
// prop fails this gate until it is either typed properly or justified on one line.
const OPEN_BY_DESIGN = {
  // free-text
  label: "free-text",
  hint: "free-text",
  error: "free-text",
  brandError: "free-text",
  luhnError: "free-text",
  placeholder: "free-text",
  tooltip: "free-text",
  tooltipDescription: "free-text",
  title: "free-text",
  subtitle: "free-text",
  description: "free-text",
  message: "free-text",
  emptyMessage: "free-text",
  loadingMessage: "free-text",
  buttonLabel: "free-text",
  dismissLabel: "free-text",
  removeLabel: "free-text",
  selectAllLabel: "free-text",
  createLabel: "free-text",
  shortcut: "free-text: a display hint (⌘K), not a key binding we interpret",
  addonText: "free-text",
  meta: "free-text",
  // a11y
  ariaLabel: "a11y: an accessible name",
  "aria-label": "a11y: an accessible name",
  "aria-labelledby": "identifier: an element id",
  "aria-describedby": "identifier: an element id",
  // caller-data — the values themselves. Their SHAPE is checked by the value↔options generic
  // (rule 2 below); the strings inside are the caller's own domain.
  value: "caller-data",
  defaultValue: "caller-data",
  values: "caller-data",
  allValues: "caller-data",
  optionValues: "caller-data",
  query: "caller-data",
  inputValue: "caller-data",
  defaultInputValue: "caller-data",
  name: "caller-data: a form field name",
  // identifier
  id: "identifier: a DOM id, or a list row's own identity — a `DropdownMenu` item's `id` is its React key, and there is nothing to derive one from (`label` is a ReactNode)",
  labelId: "identifier: an element id",
  hintId: "identifier: an element id",
  errorPath: "identifier: a path into the caller's own values object",
  storageKey: "identifier: a localStorage key",
  nonce: "identifier: a CSP nonce",
  // url
  src: "url",
  imageSrc: "url",
  href: "url",
  // Sidebar's current route. Deliberately NOT narrowed to the hrefs in `items`
  // the way every list control's `value` is narrowed to its `options` — the whole
  // feature is that a live route need not appear in the menu (`/employee/create`
  // must light up a `/employee` row), so a union of item hrefs would reject the
  // primary case. Longest-prefix matching, not equality, is the guarantee here.
  activeHref: "url: a live route, matched by prefix against `items` — see docs/components/sidebar.md",
  alt: "free-text: alternative text",
  imageAlt: "free-text: alternative text",
  // class-hook (AGENTS §4 — layout/spacing only, by convention not by type)
  className: "class-hook",
  listClassName: "class-hook",
  panelClassName: "class-hook",
  triggerClassName: "class-hook",
  viewportClassName: "class-hook",
  // platform-grammar / dsl — open by necessity, and each owes a dev-mode tripwire
  accept: "platform-grammar: the HTML accept attribute (warns on an entry that matches nothing)",
  format: "dsl: date-fns tokens; everything else is a literal separator (warns on an unparseable format)",
  // scalar — TypeScript has no positive-integer type; `src/lib/dev-warn.ts` warns instead
  rows: "scalar (warnPositiveInt)",
  maxRows: "scalar (warnPositiveInt)",
  // NB: this allowlist is keyed by prop NAME, so one entry has to cover every interface that uses
  // it — here both `Breadcrumb.maxItems` (a collapse threshold) and `rules.ts`'s array bound.
  maxItems: "scalar (warnPositiveInt; Breadcrumb also warns below the 3-crumb minimum a collapse needs) / a validation bound",
  maxDigits: "scalar (warnPositiveInt)",
  limit: "scalar (warnPositiveInt)",
  max: "scalar: a numeric bound",
  min: "scalar: a numeric bound",
  step: "scalar (warnPositiveNumber; a step SIZE, so 0.1/0.25 are valid — only 0 or negative breaks it)",
  smallStep: "scalar (warnPositiveNumber; a step SIZE — its own default is 0.1)",
  largeStep: "scalar (warnPositiveNumber; a step SIZE)",
  maxLength: "scalar: a character count",
  count: "scalar: a display count",
  total: "scalar: a display count",
  index: "scalar: a position",
  duration: "scalar: milliseconds",
  delay: "scalar: milliseconds",
  closeDelay: "scalar: milliseconds",
  timeout: "scalar: milliseconds",

  // scalar — Table / Pagination. A page index, a row total and a pixel bound are all genuinely
  // open: any positive integer is meaningful and the set is not ours to name. Each owes a
  // dev-mode warning (`warnPositiveInt`) because a clamp would otherwise hide the caller's
  // mistake — the exact failure `Math.max(0, maxDigits)` had.
  page: "scalar (warnPositiveInt; 1-based — a 0 or negative page is a caller bug, not a clamp)",
  pageCount: "scalar (warnPositiveInt)",
  pageSize: "scalar (warnPositiveInt)",
  pageSizeOptions: "caller-data: the page-size steps this table offers",
  rowCount: "scalar (warnPositiveInt; server-side total when `manual`)",
  totalItems: "scalar: a display count",
  siblingCount: "scalar (warnNonNegativeInt; pages shown either side of the current one — 0 is the legitimate compact window)",
  loadingRows: "scalar (warnPositiveInt; skeleton row count)",
  defaultPageSize: "scalar (warnPositiveInt; uncontrolled seed for the page size)",
  defaultPage: "scalar (warnPositiveInt; uncontrolled seed for the 1-based page)",
  defaultQuery: "free-text: the uncontrolled seed for the toolbar search box",
  defaultSelectedRows: "free-text: row ids, whose shape is the caller's `getRowId` and not ours to constrain",
  defaultExpanded: "free-text: row ids, same as `defaultSelectedRows`",
  displayName: "free-text: React's own component-name channel, typed by React as `string`",
  maxHeight: "scalar: a CSS pixel bound for the scroller",
  width: "scalar: a column width in CSS pixels",
  caption: "free-text: the table's accessible caption",
  confirmLabel: "free-text: the confirm button's label in an action's confirmation dialog",
  display: "free-text: the human-readable summary a filter chip reads out",
  totalRows: "scalar: a display count (rows after filtering, before pagination)",
  fadeSize: "scalar: pixels",
  strokeWidth: "scalar: pixels",
  caret: "scalar: a caret offset in the input's text",
  digits: "caller-data: the emitted digits of the card number",
  // Form validation bounds (`src/form/rules.ts`). Open scalars, but a bad one is NOT silent — it
  // makes the rule reject everything, which the caller sees immediately as a stuck form. No tripwire.
  minLength: "scalar: a validation bound",
  minItems: "scalar: a validation bound",
  minFiles: "scalar: a validation bound",
  maxFiles: "scalar: a validation bound",
  maxSize: "scalar: a validation bound, in bytes",
  multipleOf: "scalar: a validation divisor",
  size: "scalar: pixels (only where `size` is a raw px number, not the control-size union)",
};

/* --------------------------------------------------- allowlist self-integrity */

// An object literal silently keeps the LAST of a duplicated key, which is how `maxItems` carried
// two reasons for months with the more accurate one dead. The literal cannot see that after it is
// built, so read this file's own source and count the keys.
{
  const selfSrc = readFileSync(new URL(import.meta.url), "utf8");
  const block = selfSrc.slice(selfSrc.indexOf("const OPEN_BY_DESIGN = {"), selfSrc.indexOf("\n};", selfSrc.indexOf("const OPEN_BY_DESIGN = {")));
  const seen = new Map();
  for (const m of block.matchAll(/^\s{2}"?([\w-]+)"?:\s/gm)) seen.set(m[1], (seen.get(m[1]) ?? 0) + 1);
  const dupes = [...seen].filter(([, n]) => n > 1).map(([k]) => k);
  if (dupes.length > 0) {
    console.error(`✖ OPEN_BY_DESIGN has duplicate key(s): ${dupes.join(", ")}`);
    console.error("  JS keeps only the last one, so the other reason is dead text. Merge them into a single entry.\n");
    process.exit(1);
  }
}

/* ---------------------------------------------------- snapshot → prop entries */

/** A bare `string` / `string[]` / `number` member type — the shapes this gate is about. */
const OPEN_TYPE = /^(string|string\[\]|number|readonly string\[\])$/;

/** One `- \`interface\` **Name** — { a?: string; … }` line from the snapshot. */
const DECL = /^- `(interface|type)` \*\*(\w+)\*\* — (.*)$/;

/**
 * Split an interface body's top-level members on `;`, ignoring nested braces/brackets/parens.
 *
 * `<` / `>` are deliberately NOT counted. They used to be, and the `>` in an arrow type
 * (`onChange: (v: string) => void`) has no matching `<` — so the first arrow-typed member drove
 * `depth` to 0 and every later `;` stopped splitting. That silently truncated 51 of 110 interfaces
 * (`TableProps` was read as 2 of its 32 props) while the gate still printed `✓`. Generics are safe
 * to ignore because a type argument list never contains a top-level `;` — nested object types
 * inside one are still bounded by `{ … }`.
 *
 * Throws on an unbalanced body: a parse this gate cannot complete must fail loudly, never pass
 * quietly. See `assertParsed` below for the same principle applied to the member regex.
 */
function members(body) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === "{" || c === "[" || c === "(") depth++;
    else if (c === "}" || c === "]" || c === ")") depth--;
    else if (c === ";" && depth === 1) {
      out.push(body.slice(start, i));
      start = i + 1;
    }
  }
  if (depth !== 0) throw new Error(`unbalanced interface body (depth ${depth}): ${body.slice(0, 120)}…`);
  return out.map((m) => m.trim()).filter(Boolean);
}

const MEMBER = /^"?([\w-]+)"?(\?)?:\s*(.+)$/;

/**
 * Members that legitimately are not `name: Type` — an index signature, a call/construct signature.
 * Anything ELSE the regex cannot read is a parse failure, not a member to skip: see `unreadable`.
 */
const NOT_A_PROP = /^(\[|\(|new\s|readonly\s*\[)/;

const src = readFileSync(SNAPSHOT, "utf8");
const interfaces = new Map(); // Name → { props: [{name, type}], raw }
const unreadable = []; // members the regex could not parse — the gate must not absorb these

for (const line of src.split("\n")) {
  const m = line.match(DECL);
  if (!m || m[1] !== "interface") continue;
  const [, , name, rhs] = m;
  if (interfaces.has(name)) continue; // the same export appears under several subpaths
  const brace = rhs.indexOf("{");
  if (brace === -1) continue;
  const props = [];
  for (const member of members(rhs.slice(brace))) {
    const text = member
      .replace(/^\{\s*/, "")
      .replace(/\}\s*$/, "")
      .trim();
    if (!text) continue;
    const pm = text.match(MEMBER);
    if (!pm) {
      if (!NOT_A_PROP.test(text)) unreadable.push({ iface: name, text });
      continue;
    }
    props.push({ name: pm[1], type: pm[3].trim() });
  }
  interfaces.set(name, { props, raw: rhs });
}

/* ---------------------------------------------------------------- rule 1 + 2 */

const unexplained = [];
const looseValues = [];

for (const [iface, { props }] of interfaces) {
  for (const { name, type } of props) {
    // Rule 1 — an open scalar prop must be a recorded decision.
    if (OPEN_TYPE.test(type) && !(name in OPEN_BY_DESIGN)) {
      unexplained.push({ iface, name, type });
    }
  }

  // Rule 2 — a control that exposes a data prop must not type its value as a bare string. This is
  // the invariant the whole value↔options sweep established; without it, the next list control ships
  // with `value?: string` and nobody notices until a typo silently selects nothing.
  const hasData = props.some((p) => p.name === "options" || p.name === "items");
  if (!hasData) continue;
  for (const { name, type } of props) {
    if ((name === "value" || name === "defaultValue") && OPEN_TYPE.test(type)) {
      looseValues.push({ iface, name, type });
    }
  }
}

/* ---------------------------------------------------------------------- report */

const check = process.argv.includes("--check");
const total = unexplained.length + looseValues.length + unreadable.length;

// A gate that cannot read its input must FAIL, not report success. The member splitter used to
// swallow 45% of the surface silently; this is the tripwire that makes that impossible to repeat.
if (unreadable.length > 0) {
  console.error("✖ member(s) this gate could not parse — it must not report success on a partial read:\n");
  for (const u of unreadable) console.error(`  ${u.iface} — ${u.text.slice(0, 120)}`);
  console.error("\n  Fix the parser in this script (or extend NOT_A_PROP if the member genuinely is not a prop).");
  console.error("  Do NOT leave it skipped: an unread member is an unchecked prop.\n");
}

if (total === 0) {
  const open = new Set();
  for (const { props } of interfaces.values()) for (const p of props) if (OPEN_TYPE.test(p.type)) open.add(p.name);
  const propCount = [...interfaces.values()].reduce((n, i) => n + i.props.length, 0);
  console.log(
    `✓ prop types OK — ${interfaces.size} public interfaces, ${propCount} props read; ${open.size} open prop name(s), every one with a recorded reason`
  );
  // Info, never blocking: an entry nothing exercises is a decision recorded about a prop that no
  // longer exists. Left unswept it makes the allowlist read as bigger coverage than it has.
  const dead = Object.keys(OPEN_BY_DESIGN).filter((k) => !open.has(k));
  if (dead.length > 0) console.log(`ℹ ${dead.length} OPEN_BY_DESIGN entr(ies) no longer match any open prop — prune: ${dead.join(", ")}`);
  process.exit(0);
}

if (unexplained.length > 0) {
  console.error("✖ open prop(s) with no recorded reason — a prop must not be looser than the thing it describes (AGENTS.md §4 `Typing`):\n");
  for (const o of unexplained) console.error(`  ${o.iface}.${o.name}: ${o.type}`);
  console.error("\n  Pick one:");
  console.error('   · the value set is CLOSED      → a named union (`"enter" | "comma"`), the member owning every derived behaviour');
  console.error("   · it is defined by `options`   → thread the value generic (see SelectProps), with `NoInfer` on the value prop");
  console.error("   · it is GENUINELY open         → add it to OPEN_BY_DESIGN in this script with a one-line reason,");
  console.error("                                    and a dev-mode warning (src/lib/dev-warn.ts) if a bad value is absorbed silently");
  console.error("  Full policy: docs/type-safety-policy.md");
}

if (looseValues.length > 0) {
  console.error("\n✖ a control exposing `options`/`items` still types its value as a bare string:\n");
  for (const o of looseValues) console.error(`  ${o.iface}.${o.name}: ${o.type}  ✗ not tied to the data prop beside it`);
  console.error("\n  Thread the value generic so a typo is a compile error instead of a silently empty selection:");
  console.error("    interface XProps<V extends string = string> { options?: OptionList<XOption<V>>; value?: NoInfer<V> }");
  console.error("  `NoInfer` is load-bearing (without it the union widens to admit the typo) and a widened");
  console.error("  `options` annotation still degrades to `string`. See docs/type-safety-policy.md §2.");
}

if (check) process.exit(1);
console.log(`\n(survey — ${total} issue(s); run with --check to gate)`);
