#!/usr/bin/env node
// jenosize-ui component scaffold generator (zero deps).
//
//   pnpm gen:component <name> --primitive "<x>" [--archetype pure|render] [--group "<label>"]
//
// Non-destructive: writes a file only if it does NOT already exist, and inserts
// into the registry / barrel only if absent (the repo is mid-backfill — 16
// components already have source/spec/export, registered as `todo`). For those,
// the job is just: emit the playground page + flip the registry todo->ready.
//
// After running: follow the `new-component` skill, then `pnpm check:component <name>`,
// `pnpm format`, `pnpm lint`, `pnpm typecheck`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATES = join(ROOT, "scripts", "templates");

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--primitive") out.primitive = argv[++i];
    else if (a === "--archetype") out.archetype = argv[++i];
    else if (a === "--group") out.group = argv[++i];
    else out._.push(a);
  }
  return out;
}

const pascal = (slug) =>
  slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");

const titleCase = (slug) => {
  const spaced = slug.replace(/[-_]/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

function fill(tpl, vars) {
  return tpl
    .replaceAll("__NAME__", vars.NAME)
    .replaceAll("__TITLE__", vars.TITLE)
    .replaceAll("__SLUG__", vars.SLUG)
    .replaceAll("__PRIMITIVE__", vars.PRIMITIVE);
}

function writeIfAbsent(path, content, log) {
  if (existsSync(path)) {
    log.push(`skip   ${rel(path)} (exists)`);
    return false;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  log.push(`create ${rel(path)}`);
  return true;
}

const rel = (p) => p.replace(ROOT + "/", "");

function main() {
  const args = parseArgs(process.argv.slice(2));
  const SLUG = args._[0];
  if (!SLUG) {
    console.error('usage: pnpm gen:component <name> --primitive "<x>" [--archetype pure|render] [--group "<label>"]');
    process.exit(1);
  }
  const NAME = pascal(SLUG);
  const PRIMITIVE = args.primitive ?? "none";
  // Default archetype: render if a Base UI `useRender`/primitive is named, else pure.
  const archetype = args.archetype ?? (/userender|base ?ui|button/i.test(PRIMITIVE) ? "render" : "pure");
  if (!["pure", "render"].includes(archetype)) {
    console.error(`unknown --archetype "${archetype}" (use pure|render)`);
    process.exit(1);
  }

  const registryPath = join(ROOT, "playground/components-registry.ts");
  let registry = readFileSync(registryPath, "utf8");

  // Reuse the existing todo() title for backfill targets; else derive.
  const todoRe = new RegExp(`todo\\(\\s*"${SLUG}"\\s*,\\s*"([^"]*)"\\s*\\)`);
  const todoMatch = registry.match(todoRe);
  const TITLE = todoMatch ? todoMatch[1] : titleCase(SLUG);

  const vars = { NAME, TITLE, SLUG, PRIMITIVE };
  const log = [];

  // 1) component source
  const compTpl = readFileSync(join(TEMPLATES, `component.${archetype}.tsx.tmpl`), "utf8");
  writeIfAbsent(join(ROOT, `src/components/${SLUG}/${NAME}.tsx`), fill(compTpl, vars), log);

  // 2) spec from the live _TEMPLATE.md (so it can never drift)
  const specTpl = readFileSync(join(ROOT, "docs/components/_TEMPLATE.md"), "utf8");
  const spec = specTpl.replaceAll("<ComponentName>", TITLE).replaceAll("<Name>", NAME);
  writeIfAbsent(join(ROOT, `docs/components/${SLUG}.md`), spec, log);

  // 3) playground page
  const pageTpl = readFileSync(join(TEMPLATES, "page.tsx.tmpl"), "utf8");
  writeIfAbsent(join(ROOT, `playground/pages/${NAME}Page.tsx`), fill(pageTpl, vars), log);

  // 4) registry: flip todo->ready (backfill) or append to --group (new)
  const importLine = `import { ${NAME}Page } from "./pages/${NAME}Page";`;
  const readyEntry = `{ slug: "${SLUG}", title: "${TITLE}", page: ${NAME}Page, status: "ready" }`;

  if (!registry.includes(importLine)) {
    registry = importLine + "\n" + registry; // lint:fix will sort imports
    log.push(`registry: + import ${NAME}Page`);
  }
  if (todoMatch) {
    registry = registry.replace(todoRe, readyEntry);
    log.push(`registry: flip todo("${SLUG}") -> ready`);
  } else if (args.group) {
    const groupRe = new RegExp(`(label:\\s*"${args.group}"\\s*,\\s*items:\\s*\\[)`);
    if (groupRe.test(registry)) {
      registry = registry.replace(groupRe, `$1\n      ${readyEntry},`);
      log.push(`registry: append "${SLUG}" to group "${args.group}"`);
    } else {
      log.push(`registry: WARN group "${args.group}" not found — add the entry manually`);
    }
  } else {
    log.push(`registry: WARN no todo("${SLUG}") and no --group — add the entry manually`);
  }
  writeFileSync(registryPath, registry);

  // 5) barrel export (skip if already present — the 16 existing comps are exported)
  const indexPath = join(ROOT, "src/index.ts");
  let index = readFileSync(indexPath, "utf8");
  const exportLine = `export * from "./components/${SLUG}/${NAME}";`;
  if (!index.includes(`./components/${SLUG}/${NAME}`)) {
    index = index.trimEnd() + "\n" + exportLine + "\n";
    writeFileSync(indexPath, index);
    log.push(`src/index.ts: + ${exportLine}`);
  } else {
    log.push(`src/index.ts: export exists (skip)`);
  }

  console.warn(`\njenosize-ui — scaffolded "${SLUG}" (${NAME}, archetype=${archetype})\n`);
  for (const line of log) console.warn("  " + line);
  console.warn(
    [
      "",
      "Next:",
      `  1. Style it from the closest shipped sibling (see .claude/skills/new-component/SKILL.md).`,
      `  2. pnpm format && pnpm lint && pnpm typecheck`,
      `  3. pnpm check:component ${SLUG}`,
      `  4. pnpm dev  ->  #/components/${SLUG}`,
      "",
    ].join("\n")
  );
}

main();
