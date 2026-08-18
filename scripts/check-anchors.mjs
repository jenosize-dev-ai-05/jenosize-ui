#!/usr/bin/env node
/**
 * The permalink gate: every anchored block on a demo page owns a UNIQUE `#` link.
 *
 * `playground/ui/anchor.tsx` DERIVES a block's anchor id from its `title` — that is what puts a
 * permalink on all ~1,100 blocks without anyone authoring an id, and it is why the ids can collide:
 * two blocks on one page titled "Disabled" slugify the same, and a link to either scrolls to
 * whichever one mounted last. Silently, and only for the reader who followed the link.
 *
 * So the check is per PAGE, not global — the same title on two different pages is two different
 * URLs and is fine (every page has a "Playground").
 *
 * Titles that are not string literals (`title={FOO}`) cannot be slugified here; they are COUNTED
 * and reported rather than passed over in silence, because a scan root is a coverage claim.
 *
 * That claim also covers the blocks a page does not author. `playground/ui/` holds SHARED blocks —
 * `LabelsBlock` renders an `<ExampleBlock title="Translating this component's copy">` on 28 pages —
 * and scanning only `playground/pages` made those invisible: a page authoring the same title would
 * collide with a block it never typed, and nothing would say so. So the shared roots are read too,
 * and each page is seeded with the titles of the shared components it actually RENDERS (keyed by
 * the file's basename, which is the component's name). Seeding every page unconditionally would be
 * wrong for the opposite reason — a page with no `<LabelsBlock>` may legitimately use that title.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const PAGES = "playground/pages";
/** Shared roots: files that render an anchored block INTO a page. Keyed by basename = component. */
const SHARED = ["playground/ui", "playground/layout"];
/** The three components that render an anchored heading. Keep in sync with `playground/ui/`. */
const ANCHORED = ["ExampleBlock", "StoryPlayground", "Category"];

/** Must match `slugify` in `playground/ui/anchor.tsx` exactly — two copies of one rule, so the gate
 *  proves the ids the app actually renders. */
function slugify(title) {
  return title
    .toLowerCase()
    .replaceAll(/[’']/gu, "")
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "");
}

/** The source of ONE opening tag, from `<Name` to its own `>`. Quote- and brace-aware, because an
 *  attribute value routinely contains both (`code={`…`}`, `description="a > b"`). */
function openingTag(src, from) {
  let i = from;
  let depth = 0;
  let quote = null;
  while (i < src.length) {
    const c = src[i];
    if (quote !== null) {
      if (c === "\\") i += 1;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === "`") {
      quote = c;
    } else if (c === "{") {
      depth += 1;
    } else if (c === "}") {
      depth -= 1;
    } else if (c === ">" && depth === 0) {
      return src.slice(from, i);
    }
    i += 1;
  }
  return src.slice(from);
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else if (path.endsWith(".tsx")) out.push(path);
  }
  return out;
}

const failures = [];
let anchored = 0;
let dynamic = 0;

const TAG_RE = new RegExp(`<(${ANCHORED.join("|")})[\\s>]`, "g");
/** BOTH quote styles. Double-only silently dropped `CardPage.tsx`'s
 *  `title='Full-bleed content — padding="none"'` out of every bucket: not checked, and not even
 *  counted as computed, so the coverage line over-reported. A title containing a `"` has to be
 *  single-quoted, so this is not a rare shape — it is the shape a title with a quote in it takes. */
const TITLE_RE = /\stitle=(?:"([^"]*)"|'([^']*)')/u;

/** Every anchored block in one file: `{ title, line }`, plus a `dynamic` tally. */
function blocksIn(file) {
  const src = readFileSync(file, "utf8");
  const out = [];
  for (const match of src.matchAll(TAG_RE)) {
    const tag = openingTag(src, match.index);
    const literal = tag.match(TITLE_RE);
    if (literal === null) {
      // `title={…}` — a computed heading. Real (PopoverPage builds a few), and unknowable here.
      if (/\stitle=\{/u.test(tag)) dynamic += 1;
      continue;
    }
    out.push({ title: literal[1] ?? literal[2], line: src.slice(0, match.index).split("\n").length, src });
  }
  return { src, blocks: out };
}

// The shared blocks first, so a page can be seeded with the ones it renders.
const shared = new Map(); // component name → [{ title, line, file }]
for (const root of SHARED) {
  for (const file of walk(root)) {
    const name = file.slice(file.lastIndexOf("/") + 1, -".tsx".length);
    // A file that DEFINES an anchored component renders its own tag nowhere; skip the three so
    // `ExampleBlock.tsx` is not read as a component that ships a block.
    if (ANCHORED.includes(name)) continue;
    const { blocks } = blocksIn(file);
    if (blocks.length > 0)
      shared.set(
        name,
        blocks.map((b) => ({ ...b, file }))
      );
  }
}

const pages = walk(PAGES);
for (const file of pages) {
  const { src, blocks } = blocksIn(file);
  const seen = new Map();

  // Seed with the shared blocks this page actually renders — they own their ids on this page's URL
  // just as much as the ones the page typed.
  for (const [name, sharedBlocks] of shared) {
    if (!new RegExp(`<${name}[\\s/>]`, "u").test(src)) continue;
    for (const b of sharedBlocks) {
      const id = slugify(b.title);
      if (id !== "" && !seen.has(id)) seen.set(id, { line: b.line, title: b.title, from: b.file });
    }
  }

  for (const { title, line } of blocks) {
    anchored += 1;
    const id = slugify(title);
    if (id === "") {
      failures.push(`${file}:${line}  title="${title}" slugifies to nothing — it cannot be linked`);
      continue;
    }
    const first = seen.get(id);
    if (first === undefined) seen.set(id, { line, title });
    else {
      const where = first.from === undefined ? `at :${first.line}` : `rendered by ${first.from}:${first.line}`;
      failures.push(`${file}:${line}  "${title}" collides with "${first.title}" ${where} — both are #${id}`);
    }
  }
}

if (failures.length > 0) {
  console.error(`✗ ${failures.length} anchor collision(s) — two blocks on one page cannot share a permalink:\n`);
  for (const f of failures) console.error(`    · ${f}`);
  console.error(
    "\n  Fix by making the TITLES distinct — the id follows the title, and a reader hunting for a\n  story reads the title too, so two identical ones are the real defect."
  );
  process.exit(1);
}

// A floor, because the whole gate is a scan and a scan that finds nothing prints the same tick as
// one that finds everything. Rename the pages directory, break `TAG_RE`, and this used to report
// `✓ … 0 anchored blocks` and exit 0 — a green gate proving nothing.
if (anchored === 0 || pages.length === 0) {
  console.error(`✗ anchor scan found ${anchored} block(s) across ${pages.length} page file(s) — the scan is broken, not the pages`);
  process.exit(1);
}

console.log(
  `✓ every block permalink is unique — ${anchored} anchored blocks across ${pages.length} page files` +
    `${shared.size > 0 ? `, plus ${shared.size} shared block source(s)` : ""}` +
    `${dynamic > 0 ? ` (${dynamic} computed title(s) not checkable)` : ""}`
);
