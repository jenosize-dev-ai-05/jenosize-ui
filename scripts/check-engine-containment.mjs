#!/usr/bin/env node
/* Gate: a vendored ENGINE is named in ONE file.
 *
 *   pnpm engine:check
 *
 * `src/components/rich-text-editor/engine.ts` opens by declaring itself "the only file in `src/`
 * allowed to name `@tiptap/*` or `prosemirror-*`", and prints the grep that proves it. A grep in a
 * TSDoc block is not a gate — nothing runs it, so the rule held only for as long as whoever was
 * editing happened to remember it. This is that grep, in the one list that makes a proof happen
 * (`scripts/run-gates.mjs`).
 *
 * Why the rule is worth a gate at all: the containment is what keeps a real dependency's vocabulary
 * out of every public type, prop, doc example and playground snippet, so a v4 major surfaces in one
 * file instead of twenty. It is also load-bearing for the BUILD — `tsup.config.ts` externalises
 * `/^@tiptap\//`, and an import that leaks into a module some other entry pulls is how a ~300 kB
 * ProseMirror ends up inlined in a `Badge`-only bundle. `treeshake:check` measures that outcome on
 * the built artefact; this measures the cause in source, and fails before `build` has to run.
 *
 * SOURCE-ONLY, so it is a FAST gate.
 *
 * **Only real specifiers count.** Every current violation-shaped hit in `src/` is PROSE — sixteen
 * comments naming `prosemirror-tables`' guard placement or why `@tiptap/extension-mention` is
 * deliberately not a dependency. Those comments are the documentation this rule exists to preserve,
 * so a text grep would have to be silenced with a per-line waiver and would then be silenced for
 * real leaks too. The scan therefore reads `from "…"`, `import "…"`, `import("…")` and
 * `require("…")` specifiers only — the shapes that actually create a module edge.
 *
 * The BARE side-effect form (`import "prosemirror-view/style/prosemirror.css";`) was the one this
 * missed: it has neither a `from` nor a paren, so the first four shapes could not see it, while the
 * bundler most certainly can. That is the exact leak the gate exists to stop — a stylesheet import
 * is the likeliest way ProseMirror gets named outside `engine.ts`, because it does not look like
 * reaching for the engine.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");

/* One row per contained engine. A future one is a row, not a second script.
 *
 * The four peers `engine.ts` names — react-day-picker, @tanstack/react-table, recharts,
 * react-hook-form — hold the same posture but not the same SHAPE: `src/form/` is a whole layer over
 * react-hook-form rather than one barrel, so a single-file rule would be false for it. They are left
 * out deliberately rather than forgotten; add one here the day its imports genuinely collapse to one
 * file. */
const ENGINES = [
  {
    label: "Tiptap / ProseMirror",
    match: (spec) => /^@tiptap(\/|$)/.test(spec) || /^prosemirror-/.test(spec),
    owner: "src/components/rich-text-editor/engine.ts",
  },
  /* A SECOND row rather than a widened matcher above, so a leak names the engine that leaked. The
   * code block's highlighter is nine highlight.js grammars (76 kB minified of tables) reached through
   * lowlight; it is contained for the same build reason as ProseMirror — a helper that drifts out of
   * `rich-text-editor/` into a shared tsup chunk drags every one of those grammars into a
   * `Badge`-only bundle. `check-icon-treeshake.mjs` measures that outcome on the built artefact. */
  {
    label: "lowlight / highlight.js",
    match: (spec) => spec === "lowlight" || /^highlight\.js(\/|$)/.test(spec),
    /* NOT `engine.ts`, and the difference is load-bearing. `highlighter.ts` names no `@tiptap/*`, no
     * React and no DOM, which is what lets the SERVER-safe `jenosize-ui/rich-text-highlight` entry
     * reach the same instance the editor paints with. Owned by the barrel instead, a publish-time
     * bake would drag the whole editor into a route handler. */
    owner: "src/components/rich-text-editor/highlighter.ts",
  },
  /* A THIRD row, and ONE matcher for the whole `embla-carousel*` family rather than
   * `embla-carousel-react` by name. That breadth is the point: locked decision 8 of the carousel plan
   * is that autoplay, auto-height and class-names are OURS and their upstream plugins are refused —
   * a per-package matcher would let `embla-carousel-autoplay` be added in `Carousel.tsx` tomorrow and
   * still tick green. Here it cannot be added anywhere but `engine.ts`, where the header says why we
   * declined it. `embla-carousel-fade` IS taken, and lives there beside the react binding. */
  {
    label: "Embla",
    match: (spec) => /^embla-carousel(-|\/|$)/.test(spec),
    owner: "src/components/carousel/engine.ts",
  },
];

/** Every `.ts`/`.tsx` under `src/`, tests included — a test that imports the engine directly is the
 *  same leak, and is how a "just for this assertion" import becomes the precedent. */
function* sources(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      yield* sources(path);
    } else if (/\.tsx?$/.test(name)) {
      yield path;
    }
  }
}

/* `from "x"` covers both `import … from` and `export … from`; the rest are the dynamic form, the CJS
 * form, and the bare side-effect form. Nothing here tries to be a parser: a specifier is a string
 * literal in one of these positions, and any of them is a module edge. Alternation order matters —
 * `import(` is tried before the bare `import "…"`, so the dynamic form is not read as the bare one. */
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s*)["']([^"']+)["']/g;

/* A canary, for the same reason `check-post-spread.mjs` carries one: this gate's whole output is a
 * tick, so a matcher that stopped matching would report exactly what a clean tree reports. Prove
 * both engines are still recognised — and that a bare side-effect import is still a specifier —
 * before believing the scan below. */
const CANARY = [
  ['import "prosemirror-view/style/prosemirror.css";', "prosemirror-view/style/prosemirror.css"],
  ['import { Editor } from "@tiptap/core";', "@tiptap/core"],
  ['const x = await import("highlight.js/lib/core");', "highlight.js/lib/core"],
  ['import useEmblaCarousel from "embla-carousel-react";', "embla-carousel-react"],
  ['import Fade from "embla-carousel-fade";', "embla-carousel-fade"],
];
for (const [line, expected] of CANARY) {
  const specs = [...line.matchAll(SPECIFIER)].map(([, s]) => s);
  const owned = ENGINES.some((e) => e.match(expected));
  if (!specs.includes(expected) || !owned) {
    console.error(`✖ self-test failed: ${JSON.stringify(line)} → ${JSON.stringify(specs)} (matched an engine: ${owned})`);
    console.error("  The scanner or a matcher has stopped seeing a real module edge; every result below is worthless.");
    process.exit(1);
  }
}

const violations = [];
let scanned = 0;

for (const file of sources(SRC)) {
  scanned += 1;
  const rel = relative(ROOT, file);
  const text = readFileSync(file, "utf8");
  for (const [, spec] of text.matchAll(SPECIFIER)) {
    for (const engine of ENGINES) {
      if (engine.match(spec) && rel !== engine.owner) {
        violations.push({ rel, spec, engine });
      }
    }
  }
}

if (violations.length > 0) {
  console.error("✖ an engine is named outside the one file that owns it:\n");
  for (const v of violations) {
    console.error(`  ${v.rel}`);
    console.error(`    imports ${v.spec} — ${v.engine.label} may only be imported by ${v.engine.owner}`);
  }
  console.error("\n  Re-export what you need from that barrel instead. If the barrel genuinely cannot");
  console.error("  express it, say why in the barrel's TSDoc and add the export there — the point is");
  console.error("  ONE import site and ONE inventory, not a shorter file.");
  process.exit(1);
}

/* A floor. `sources()` yielding nothing prints the same tick as a clean tree — one renamed directory
 * and the gate proves the absence of files rather than the absence of leaks. */
if (scanned === 0) {
  console.error("✖ engine scan read 0 source files — the scan is broken, not the tree");
  process.exit(1);
}

const owners = ENGINES.map((e) => e.owner.replace(/^src\//, "")).join(", ");
console.log(`✓ engine containment OK — ${ENGINES.length} engine(s) named only in ${owners} (${scanned} source files scanned)`);
