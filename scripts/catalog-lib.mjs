/**
 * Pure builder for the consumption catalog. No side effects, no process exit — the
 * CLI (`build-catalog.mjs`) and the MCP server both import `buildCatalog(root)`.
 *
 * Everything is parsed from existing, already-gated artifacts (registry, package.json
 * exports, docs/components/<slug>.md). See build-catalog.mjs for the why.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const read = (root, rel) => readFileSync(join(root, rel), "utf8");

/** [{ slug, title, status }] from the registry (regex — it's plain data). */
function parseRegistry(root) {
  const src = read(root, "playground/components-registry.ts");
  const out = [];
  // Each item: { slug: "x", title: "Y", page: ..., status: "ready" }
  const re = /slug:\s*"([^"]+)",\s*title:\s*"([^"]+)"[\s\S]*?status:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(src))) out.push({ slug: m[1], title: m[2], status: m[3] });
  return out;
}

/** slug → import subpath, from package.json "exports" ("." for the main barrel).
 *  The specifier is read from `pkg.name`, never spelled here — the package has been renamed once
 *  already, and a hardcoded copy in this file was one of the two sites that had to be found by
 *  grep. Reading it means the next rename is one field. */
function parseExports(root) {
  const pkg = JSON.parse(read(root, "package.json"));
  const map = {};
  for (const key of Object.keys(pkg.exports ?? {})) {
    if (key === "." || key.startsWith("./")) {
      const sub = key === "." ? "" : key.slice(2);
      if (!sub.includes(".")) map[sub] = key === "." ? pkg.name : `${pkg.name}/${sub}`;
    }
  }
  return map;
}

/** Split markdown into { [sectionTitle]: bodyText } keyed by `## Heading`. */
function splitSections(md) {
  const sections = {};
  const lines = md.split("\n");
  let current = "__preamble__";
  let buf = [];
  const flush = () => {
    sections[current] = buf.join("\n").trim();
    buf = [];
  };
  for (const line of lines) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) {
      flush();
      current = h[1];
    } else {
      buf.push(line);
    }
  }
  flush();
  return sections;
}

/** First ```lang fenced block in a chunk of markdown, or null. */
function firstCodeFence(text) {
  const m = text?.match(/```(\w+)?\n([\s\S]*?)```/);
  return m ? { lang: m[1] ?? "", code: m[2].replace(/\s+$/, "") } : null;
}

/** Un-escape a markdown table cell: `\|` → `|`, collapse runs of spaces, trim. */
const cell = (s) => s.replace(/\\\|/g, "|").replace(/`/g, "").replace(/\s+/g, " ").trim();

/**
 * Parse every GFM table in a markdown chunk into groups of rows. A component doc's
 * `## Props` may hold several tables (Button + ButtonUtility + CloseButton), each
 * preceded by a `` `Name` — … `` caption line; we keep that caption as the group's
 * `for`. Header row must start with a `Prop` column.
 */
function parsePropTables(text) {
  if (!text) return [];
  const lines = text.split("\n");
  const groups = [];
  let caption = null;
  let header = null;
  let rows = [];
  const flush = () => {
    if (header && rows.length) groups.push({ for: caption, columns: header, rows });
    header = null;
    rows = [];
  };
  const isRow = (l) => /^\s*\|.*\|\s*$/.test(l);
  const cells = (l) =>
    l
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split(/(?<!\\)\|/)
      .map(cell);
  for (const line of lines) {
    if (isRow(line)) {
      const c = cells(line);
      if (c.every((x) => /^:?-+:?$/.test(x.replace(/\s/g, "")) || x === "")) continue; // separator
      if (!header && /prop/i.test(c[0])) {
        header = c;
        rows = [];
      } else if (header) {
        const row = {};
        header.forEach((h, i) => (row[h.toLowerCase()] = c[i] ?? ""));
        rows.push(row);
      }
      continue;
    }
    // Non-table line: a `` `Name` — desc `` caption starts a new group.
    const cap = line.match(/^`([A-Za-z0-9]+)`\s*[—-]/);
    if (cap) {
      flush();
      caption = cap[1];
    } else if (header && line.trim() === "") {
      flush(); // blank line ends a table
    }
  }
  flush();
  return groups;
}

/** The `- **Import:** \`...\`` bullet → the import statement string. */
function parseImport(preamble) {
  const m = preamble.match(/\*\*Import:\*\*\s*`([^`]+)`/);
  return m ? m[1] : null;
}

/** First blockquote line = the one-line summary. */
function parseSummary(preamble) {
  const m = preamble.match(/^>\s*(.+)$/m);
  return m ? m[1].trim() : null;
}

/** Parse one component spec md into structured fields. */
function parseSpec(md) {
  const sections = splitSections(md);
  const preamble = sections.__preamble__ ?? "";
  const usage = firstCodeFence(sections["Usage"]);
  return {
    summary: parseSummary(preamble),
    import: parseImport(preamble),
    props: parsePropTables(sections["Props"]),
    usage: usage?.code ?? null,
    // Keep the narrative sections verbatim — they're what an agent needs to use the
    // component correctly (which variant, what NOT to do). Cheap to carry.
    variants: sections["Variants"] ?? null,
    states: sections["States"] ?? null,
    accessibility: sections["Accessibility"] ?? null,
    fixedByDesign: sections["Fixed by design (what we deliberately do NOT expose)"] ?? null,
    doDont: sections["Do / Don't"] ?? null,
    sections: Object.keys(sections).filter((s) => s !== "__preamble__"),
  };
}

/**
 * Slugs that legitimately have no `docs/components/<slug>.md`, with the reason written down —
 * the same waiver `scripts/check-component.mjs` keeps, spelled here so the two cannot disagree.
 */
const WAIVED = new Map([
  ["form", "src/form/ subpath package (jenosize-ui/form) — documented in docs/form-api-v2.md instead"],
  // Foundations pages: they document `src/styles/theme.css`, so there is no component, no export
  // and no prop table. Kept identical to scripts/check-component.mjs's list on purpose.
  ["colors", "foundations page — documents the theme.css token layer; there is no src/components/colors"],
  ["typography", "foundations page — documents the type scale; there is no src/components/typography"],
]);

/**
 * Build the whole catalog object from the repo at `root`.
 *
 * Every missing input used to degrade to a plausible default — no spec file became `spec: null`,
 * a missing `exports` entry became `import: "jenosize-ui"` — so renaming `badge.md` to `Badge.md`
 * silently published a WRONG import line to the MCP server and every consuming agent, and the
 * gate stayed green because the artifact still matched itself. A `ready` component's inputs are
 * now required: a default that stands in for a missing input is a lie the catalog then serves.
 */
export function buildCatalog(root) {
  const registry = parseRegistry(root);
  const subpaths = parseExports(root);
  const missing = [];

  const components = registry.map(({ slug, title, status }) => {
    const specRel = `docs/components/${slug}.md`;
    const hasSpec = existsSync(join(root, specRel));
    const spec = hasSpec ? parseSpec(read(root, specRel)) : null;

    if (status === "ready" && !WAIVED.has(slug)) {
      if (!hasSpec) missing.push(`${slug}: no spec at ${specRel}`);
      if (!subpaths[slug]) missing.push(`${slug}: no "./${slug}" entry in package.json#exports`);
      if (hasSpec && !spec?.usage) missing.push(`${slug}: spec has no \`## Usage\` code fence`);
      if (hasSpec && !(spec?.props?.length > 0)) missing.push(`${slug}: spec has no readable \`| Prop |\` table`);
    }

    return {
      slug,
      title,
      status,
      import: subpaths[slug] ?? null,
      playground: `#/components/${slug}`,
      specPath: hasSpec ? specRel : null,
      spec,
    };
  });

  if (missing.length > 0) {
    throw new Error(
      `catalog: a \`ready\` component is missing an input the catalog would otherwise fake:\n  ${missing.join("\n  ")}\n` +
        "  Fix the input — do not let the catalog serve a default in its place."
    );
  }

  return {
    name: JSON.parse(read(root, "package.json")).name,
    generatedFrom: ["playground/components-registry.ts", "package.json#exports", "docs/components/*.md"],
    componentCount: components.length,
    components,
  };
}
