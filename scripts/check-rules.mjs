#!/usr/bin/env node
// jenosize-ui rule-vocabulary gate.
//
//   pnpm rule:check                — fail on a hand-rolled hairline, a banned CSS border texture,
//                                    or a missing reader utility
//   node scripts/check-rules.mjs   — survey mode: print offenders, exit 0
//
// WHY: every divider, separator and connector in the library draws from ONE paint
// (`src/lib/rule.ts`) in ONE vocabulary (`line` · `dot` · `dashed`). A hand-spelled
// `h-px bg-border-secondary` is a rule the library can no longer restyle in one place, and a CSS
// `border-dotted` at hairline weight is 1px squares with 1px gaps — the fuzz the gradient exists to
// avoid. (House rule — AGENTS.md §4; full policy + the register of what is deliberately out of the
// system in docs/rule-policy.md.)
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
/* BOTH trees, and the playground half is not optional: a demo page's JSX is ALSO its shown source
 * (`pnpm play:check` / `snippet:check`), so a hand-rolled rule there is copy-pasteable material
 * teaching a reader to rebuild the component the library ships. `ButtonPage` had literally grown a
 * local `const Divider = () => <span className="h-5 w-px bg-border-secondary" />` — this gate scanned
 * `src/` only, so it could not see it. */
const SCAN_ROOTS = [join(ROOT, "src/components"), join(ROOT, "playground")];
const THEME = join(ROOT, "src/styles/theme.css");
const RULE_LIB = join(ROOT, "src/lib/rule.ts");

const CHECK = process.argv.includes("--check");
const rel = (p) => p.slice(ROOT.length + 1);

/* ── Rule 1 — a hand-rolled hairline ──────────────────────────────────────────────────────────────
 *
 * The unmistakable shape is a thin axis (`h-px`/`w-px`/`h-0.5`/`w-0.5`) on the same line as a
 * `bg-border-*` fill. That is the whole recipe `rule.ts` owns, spelled by hand.
 *
 * Deliberately NOT matched: a `border-*` edge (that is a box's boundary, or a band rule whose
 * mechanism its host requires — see the register), and anything already reading `--rule`. */
const THIN_AXIS = /\b[hw]-(?:px|0\.5)\b/;
const BORDER_FILL = /\bbg-border-(?:primary|secondary|tertiary)\b/;
const USES_RULE = /--rule\b|\brule-[yx]\b/;

/* Genuinely irreducible hairlines, each with the reason it cannot take the shared paint.
 * A new entry is a DECISION — write why, or use the annotation instead. */
const EXCEPTIONS = new Map([
  [
    "src/components/tree/Tree.tsx",
    "Nesting guides: GUIDE_ELBOW is a rounded-bl-md L, which a gradient cannot draw — so the trunk " +
      "and stub stay a plain fill rather than half a level wearing a texture the elbow cannot match. " +
      "See docs/rule-policy.md § register.",
  ],
  [
    "src/components/table/shared.ts",
    "ROW_DIVIDER / HEAD_DIVIDER / HEAD_DIVIDER_CELL are already pseudo-elements, deliberately (a " +
      "pseudo takes no layout height). Re-plumbing 1 class into 3 buys identical pixels and zero " +
      "capability, and <Table> must not get a texture prop — `treatment` already owns that question.",
  ],
  [
    "src/components/calendar/shared.ts",
    "NOW_LINE is a value INDICATOR (the drop-cursor category), not a divider — brand-coloured and " + "solid by construction.",
  ],
]);

/* ── Rule 2 — CSS border textures ────────────────────────────────────────────────────────────────
 *
 * `border-dotted` is banned outright: at our weight it is 1px squares with 1px gaps and renders as
 * fuzz at fractional DPR. `border-dashed` is legal ONLY as a bounds affordance on a BOX (a dashed
 * placeholder, an "add" circle) — never as a single-edge rule, where it is a texture spelled wrong.
 * A box is recognised by a `rounded-*` on the same line; anything else must be annotated. */
const DOTTED = /\bborder-dotted\b/;
const DASHED = /\bborder-dashed\b/;
// A dashed RULE is a single-SIDE edge (`border-t`/`-b`/`-l`/`-r`); a dashed BOX is all sides at once.
// That is the actual distinction, and it does not depend on a `rounded-*` happening to sit on the
// same line — KanbanBoard's placeholders take their radius from a shared surface const.
const SINGLE_SIDE = /\bborder-[tblrxy](?:-|\b)/;
const ANNOTATED = /rule-ok:/;

// Comments describe the rules; they do not draw them. Scanning them made this gate flag the very
// TSDoc that tells you not to use `border-dotted` — a gate failing on its own documentation.
const IS_COMMENT = (line) => /^\s*(?:\/\/|\/\*|\*)/.test(line);

/* …and neither does PROSE. A playground `description="… never a CSS border-dotted …"` names the
 * banned class in order to explain it, and a word in a sentence is not a class that renders.
 * So the token only counts where a class is actually APPLIED: a `className`, a class const
 * (`const BASE = "…"`), or a class-map entry (`line: "…"`). That is every real offender's shape
 * and no prose attribute's, because JSX prose arrives as `description=` — an `=`, never a `:`. */
const IS_CLASS_CONTEXT = (line) => /className|^\s*(?:export\s+)?const\s+\w+\s*[:=]|^\s*["'`]?[\w-]+["'`]?:\s*(?:cn\()?["'`]/.test(line);

/** Every *.ts / *.tsx under `dir`, excluding tests. */
function sourceFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...sourceFiles(p));
    else if (/\.tsx?$/.test(name) && !name.includes(".test.")) out.push(p);
  }
  return out;
}

const hairlineHits = [];
const dottedHits = [];
const dashedHits = [];

for (const file of SCAN_ROOTS.flatMap((root) => sourceFiles(root))) {
  const relPath = rel(file);
  if (relPath === "src/lib/rule.ts") continue;
  const exempt = EXCEPTIONS.has(relPath);

  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    const at = `${relPath}:${i + 1}`;
    // The annotation counts on this line OR the one above it. Same-line-only is a rule prettier
    // cannot honour in JSX: a `{/* … */}` inside an opening tag gets relocated to its own line, so
    // the escape hatch would silently stop working the first time anyone formatted the file.
    const annotated = ANNOTATED.test(line) || (i > 0 && ANNOTATED.test(lines[i - 1]));
    if (annotated || IS_COMMENT(line) || !IS_CLASS_CONTEXT(line)) return;

    if (THIN_AXIS.test(line) && BORDER_FILL.test(line) && !USES_RULE.test(line) && !exempt) {
      hairlineHits.push({ at, line: line.trim() });
    }
    if (DOTTED.test(line)) dottedHits.push({ at, line: line.trim() });
    if (DASHED.test(line) && SINGLE_SIDE.test(line)) dashedHits.push({ at, line: line.trim() });
  });
}

/* ── Rule 3 — the self-test ──────────────────────────────────────────────────────────────────────
 *
 * The readers are `@utility` blocks in theme.css. A class naming a utility that does not exist emits
 * NOTHING — silently, with no build error — so a rename would blank every rule in the library and
 * fail no other gate. This is the one check that catches it. */
const themeCss = readFileSync(THEME, "utf8");
const missingUtilities = ["rule-y", "rule-x"].filter((u) => !new RegExp(`@utility\\s+${u}\\s*\\{`).test(themeCss));

/* …and the table must actually reference them, or the readers are dead in the other direction. */
const ruleLib = readFileSync(RULE_LIB, "utf8");
const unreferenced = ["rule-y", "rule-x"].filter((u) => !ruleLib.includes(`"${u}"`));

const problems = hairlineHits.length + dottedHits.length + dashedHits.length + missingUtilities.length + unreferenced.length;

function report(title, hits, fix) {
  if (hits.length === 0) return;
  console.error(`\n✖ ${title}\n`);
  for (const h of hits) console.error(`  ${h.at}  ${h.line.slice(0, 110)}`);
  console.error(`\n  → ${fix}`);
}

report(
  "hand-rolled hairline — a divider spelled by hand instead of the shared paint:",
  hairlineHits,
  "compose `rulePaint()` + `RULE_WEIGHT` from `src/lib/rule.ts` (or render `<Separator>`). " +
    "Genuinely irreducible? Annotate the line `/* rule-ok: <reason> */` or add an EXCEPTIONS entry."
);
report(
  "`border-dotted` — banned outright:",
  dottedHits,
  "at hairline weight a dotted border is 1px SQUARES with 1px gaps and renders as fuzz at " +
    'fractional DPR. Use `texture="dot"` / `RULE_TEXTURE.dot`, which pins the geometry.'
);
report(
  "single-edge `border-dashed` — a texture spelled wrong:",
  dashedHits,
  "a dashed BOX (a bounds affordance, `rounded-*` on the same line) is fine and passes. A dashed " +
    'RULE is `texture="dashed"`. Annotate `/* rule-ok: <reason> */` if this is neither.'
);
if (missingUtilities.length) {
  console.error(`\n✖ theme.css no longer declares: ${missingUtilities.map((u) => `@utility ${u}`).join(", ")}\n`);
  console.error("  → a class naming a missing utility emits NOTHING, so every rule in the library would go blank silently.");
}
if (unreferenced.length) {
  console.error(`\n✖ src/lib/rule.ts no longer references: ${unreferenced.join(", ")}\n`);
  console.error("  → the reader utilities would be dead code; the table is what puts them in a class string.");
}

if (CHECK && problems > 0) {
  console.error(`\n${problems} problem(s). See docs/rule-policy.md.\n`);
  process.exit(1);
}

if (problems === 0) {
  console.log("\n✓ one rule vocabulary — no hand-rolled hairlines, no CSS border textures, both readers present\n");
} else {
  console.log(`\nℹ ${problems} problem(s) — survey mode, not failing. Run with --check to gate.\n`);
}
