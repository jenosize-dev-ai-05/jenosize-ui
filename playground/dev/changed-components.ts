import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Plugin } from "vite";

/**
 * Dev-only **change tags** for the sidebar — which components differ from `HEAD`.
 *
 * The whole point is that nothing is ever WRITTEN: the map is derived from `git status` on every
 * request, so it goes quiet the moment you commit. There is no flag in the registry to forget to
 * delete, which is what makes "the tags never reach a commit" structural rather than a habit.
 * `pnpm changed:check` gates that (see `scripts/check-changed-tags.mjs`).
 *
 * `apply: "serve"` is load-bearing: the plugin cannot exist outside `pnpm dev`.
 */

/** `new` = the component is not in `HEAD` at all; `updated` = its files differ from `HEAD`. */
export type ChangeFlag = "new" | "updated";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const REGISTRY = path.join(ROOT, "playground/components-registry.ts");

/** The endpoint the client hook polls. Kept in one place so the gate can match on it. */
export const CHANGED_ENDPOINT = "/__changed-components";

// ── registry parse ───────────────────────────────────────────────────────────
// A page file only maps back to a slug through the registry, and the two facts live in different
// parts of that file: `const TreePage = page(() => import("./pages/TreePage"), …)` up top, and
// `{ slug: "tree", …, page: TreePage }` below. So: const→file, then slug→const, then invert.
// Same regex-over-the-registry technique `scripts/catalog-lib.mjs` already uses on this file.
const CONST_TO_FILE = /const\s+(\w+)\s*=\s*page\(\(\)\s*=>\s*import\("\.\/pages\/([\w-]+)"\)/g;
const SLUG_TO_CONST = /slug:\s*"([^"]+)"[\s\S]*?page:\s*(\w+)/g;

interface RegistryMap {
  /** `"TreePage"` → `"tree"` */
  pageFileToSlug: Map<string, string>;
  /** every slug the sidebar actually renders — `src/components/field`, `overlay`, `chart` are not here */
  slugs: Set<string>;
}

let registryCache: { mtimeMs: number; map: RegistryMap } | null = null;

function readRegistry(): RegistryMap {
  const mtimeMs = statSync(REGISTRY).mtimeMs;
  if (registryCache && registryCache.mtimeMs === mtimeMs) return registryCache.map;

  const src = readFileSync(REGISTRY, "utf8");

  const constToFile = new Map<string, string>();
  for (const m of src.matchAll(CONST_TO_FILE)) constToFile.set(m[1]!, m[2]!);

  const pageFileToSlug = new Map<string, string>();
  const slugs = new Set<string>();
  for (const m of src.matchAll(SLUG_TO_CONST)) {
    const slug = m[1]!;
    slugs.add(slug);
    const file = constToFile.get(m[2]!);
    if (file) pageFileToSlug.set(file, slug);
  }

  const map: RegistryMap = { pageFileToSlug, slugs };
  registryCache = { mtimeMs, map };
  return map;
}

// ── git probe ────────────────────────────────────────────────────────────────

const COMPONENT_PATH = /^src\/components\/([\w-]+)\//;
const PAGE_PATH = /^playground\/pages\/([\w-]+)\.tsx$/;

/**
 * Parse `git status --porcelain=v1 -z -uall` into `[status, path]` pairs.
 *
 * `-z` is the only quote-free format (a plain `--porcelain` quotes any non-ASCII path), and `-uall`
 * makes a brand-new component report its FILES rather than one bare directory entry. The one shape
 * that needs care: a rename/copy record is followed by a second record holding the OLD path, which
 * must be consumed rather than read as a change of its own.
 */
function parseStatus(out: string): Array<{ code: string; path: string }> {
  const records = out.split("\0").filter((r) => r.length > 0);
  const entries: Array<{ code: string; path: string }> = [];
  for (let i = 0; i < records.length; i += 1) {
    const record = records[i]!;
    const code = record.slice(0, 2);
    const path = record.slice(3);
    entries.push({ code, path });
    // `R`/`C` in either column ⇒ the next record is the source path, not a change.
    if (code[0] === "R" || code[0] === "C" || code[1] === "R" || code[1] === "C") i += 1;
  }
  return entries;
}

/**
 * Every slug that `HEAD` already knows about — the same two path→slug rules, run over the committed
 * tree instead of the dirty one.
 *
 * This is what makes `new` a statement about the COMPONENT rather than about a FILE. Reading an
 * untracked path as "new" is only correct when the component has nothing in `HEAD` at all;
 * otherwise a single added file in a long-shipped folder relabels the whole component — which is
 * exactly what the i18n pass did, marking 20 shipped components `new` because each gained one
 * untracked `labels.ts`.
 */
function headSlugs(pageFileToSlug: Map<string, string>): Set<string> {
  const out = execFileSync("git", ["ls-tree", "-r", "--name-only", "-z", "HEAD", "--", "src/components", "playground/pages"], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });

  const known = new Set<string>();
  for (const file of out.split("\0")) {
    if (!file) continue;
    const component = COMPONENT_PATH.exec(file);
    const page = PAGE_PATH.exec(file);
    const slug = component ? component[1]! : page ? pageFileToSlug.get(page[1]!) : undefined;
    if (slug) known.add(slug);
  }
  return known;
}

function computeChanged(): Record<string, ChangeFlag> {
  const { pageFileToSlug, slugs } = readRegistry();
  const out = execFileSync("git", ["status", "--porcelain=v1", "-z", "-uall"], { cwd: ROOT, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
  const known = headSlugs(pageFileToSlug);

  const changed: Record<string, ChangeFlag> = {};
  for (const { path } of parseStatus(out)) {
    const component = COMPONENT_PATH.exec(path);
    const page = PAGE_PATH.exec(path);
    const slug = component ? component[1]! : page ? pageFileToSlug.get(page[1]!) : undefined;
    if (!slug || !slugs.has(slug)) continue;
    // A component absent from `HEAD` is `new` — and every one of its files is untracked, so the
    // status code adds nothing. Everything else differs from what was committed: `updated`.
    changed[slug] = known.has(slug) ? "updated" : "new";
  }
  return changed;
}

// ── plugin ───────────────────────────────────────────────────────────────────

/** Re-probing on every keystroke-triggered request is pointless; `git status` is ~20ms here. */
const CACHE_MS = 1000;

export function changedComponents(): Plugin {
  let cache: { at: number; value: Record<string, ChangeFlag> } | null = null;
  let warned = false;

  const read = (): Record<string, ChangeFlag> => {
    const now = Date.now();
    if (cache && now - cache.at < CACHE_MS) return cache.value;
    let value: Record<string, ChangeFlag> = {};
    try {
      value = computeChanged();
    } catch (error) {
      // No git, no repo, a shallow checkout — the sidebar loses a convenience, the dev server does
      // not lose its life. Warn once so the silence is explained.
      if (!warned) {
        warned = true;
        console.warn(`[changed-components] git probe failed — sidebar change tags are off. ${String(error)}`);
      }
    }
    cache = { at: now, value };
    return value;
  };

  return {
    name: "jz-changed-components",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(CHANGED_ENDPOINT, (_req, res) => {
        res.setHeader("content-type", "application/json");
        res.setHeader("cache-control", "no-store");
        res.end(JSON.stringify(read()));
      });
    },
  };
}
