#!/usr/bin/env node
// The LICENSING gate — proves the package may legally be published, and that everything it
// redistributes is attributed.
//
//   pnpm license:audit   — report
//   pnpm license:check   — same, non-zero exit on any finding (FAST gate; reads source only)
//
// It exists because the three defects below had all shipped, and none of them is visible to any
// other gate — `pack:check` reads the import graph, `icons:check` reads naming and freshness:
//
//  1. no `license` field and no LICENSE file at all. The package would publish as
//     all-rights-reserved: legally unusable, and npm warns on every install.
//  2. an MIT/ISC upstream vendored into `src/` with its notice in a source comment ONLY. `files`
//     publishes `dist/`, so the notice reached no consumer — 271 flags and 94 brand marks shipped
//     with the copyright line surviving nowhere but a sourcemap's `sourcesContent`.
//  3. a third-party trademark used as OUR branding. Factual attribution in comments and docs is
//     required by the MIT sources and stays; putting the same name in `name`/`keywords`/
//     `description` is brand positioning against someone else's mark, which no licence grants.
//
// The dist-side half of this — that the banner actually reached the built bundle, and that the
// notice files are packed — lives in `check-package.mjs`, because that gate already reads `dist/`.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

const LICENSE = "LICENSE";
const NOTICES = "THIRD-PARTY-NOTICES.md";

/** Every vendored family, and the upstream its notice must name. A family listed here has its
 *  geometry INLINED into dist — a re-export (core, file) carries nothing and needs no notice. */
const VENDORED = {
  "src/components/icons/flag": "flag-icons",
  "src/components/icons/payment": "Untitled UI React",
  "src/components/icons/app": "Untitled UI React",
  "src/components/icons/integration": "Untitled UI React",
  "src/components/illustration/art": "Untitled UI React",
};

/** Upstream marks that may appear in prose and comments, but never in package identity.
 *  Matched on a SQUASHED form (letters and digits only), because `untitled-ui`, `untitled ui`,
 *  `untitled_ui` and `UntitledUI` are the same mark and a literal list catches one of the four —
 *  the negative test wrote `untitled-ui` and a spaced/joined pair let it through. */
const NOT_OUR_BRAND = ["untitledui", "lucide", "feather", "flagicons", "shadcn", "figma"];
const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const findings = [];
const fail = (msg) => findings.push(msg);

// ─── 1. our own licence ──────────────────────────────────────────────────────
if (!pkg.license) fail("`license` is missing from package.json — npm would publish this as all-rights-reserved and warn on every install.");
if (pkg.private) fail("`private: true` blocks `npm publish`. Remove it, or drop this gate if the package is going back to git-dependency-only.");
if (!existsSync(join(ROOT, LICENSE))) fail(`\`${LICENSE}\` does not exist — the \`license: "${pkg.license}"\` field is a claim with no text behind it.`);
if (!existsSync(join(ROOT, NOTICES)))
  fail(`\`${NOTICES}\` does not exist — every vendored MIT/ISC upstream needs its copyright line reproduced somewhere the consumer receives.`);

// ─── 2. …and both files are actually PACKED ──────────────────────────────────
// npm auto-packs LICENSE, but NOT a notices file, and `files` is an allowlist. Requiring both to be
// listed makes the intent explicit rather than dependent on npm's built-in special case.
const files = pkg.files ?? [];
for (const f of [LICENSE, NOTICES]) {
  if (!files.includes(f)) fail(`\`files\` does not list "${f}" — \`files\` is an allowlist, so the file exists in the repo and reaches no consumer.`);
}

// ─── 3. every vendored family is named in the notices ────────────────────────
const notices = existsSync(join(ROOT, NOTICES)) ? readFileSync(join(ROOT, NOTICES), "utf8") : "";
for (const [dir, upstream] of Object.entries(VENDORED)) {
  if (!existsSync(join(ROOT, dir))) continue; // family deleted — nothing to attribute
  if (!notices.includes(upstream))
    fail(`\`${dir}\` vendors geometry from ${upstream}, but ${NOTICES} never names it. MIT/ISC require the copyright notice in all copies.`);
}
// A notice that names a licence but reproduces no grant is decoration. Require the operative
// sentence of each family, not just the upstream's name.
for (const phrase of ["Permission is hereby granted", "Permission to use, copy, modify"]) {
  if (notices && !notices.includes(phrase))
    fail(`${NOTICES} is missing the "${phrase}…" grant — a licence NAME is not the licence TEXT, and both MIT and ISC require the text.`);
}
// Trademark is the one thing no permissive licence grants, and this package ships ~370 brand marks.
if (notices && !/trademark/i.test(notices))
  fail(`${NOTICES} does not mention trademarks — the payment/app/integration marks and the flags are third-party marks that MIT does not license.`);

// ─── 4. no upstream mark in OUR package identity ─────────────────────────────
const identity = { name: pkg.name, description: pkg.description, keywords: (pkg.keywords ?? []).join(" ") };
for (const [field, value] of Object.entries(identity)) {
  for (const mark of NOT_OUR_BRAND) {
    if (typeof value === "string" && squash(value).includes(mark))
      fail(
        `package.json \`${field}\` contains "${mark}" — that is someone else's mark used as our branding. Attribution belongs in comments, docs and ${NOTICES}, never in package identity.`
      );
  }
}
// The README's first heading block is the other place branding lands.
const readme = existsSync(join(ROOT, "README.md")) ? readFileSync(join(ROOT, "README.md"), "utf8") : "";
const tagline = squash(readme.split("\n").slice(0, 8).join(" "));
for (const mark of NOT_OUR_BRAND) {
  if (tagline.includes(mark)) fail(`README.md positions the library against "${mark}" in its opening lines. Move the attribution into the body or ${NOTICES}.`);
}

// ─── 5. a source file claiming a licence the notices do not cover ────────────
// The generator writes "MIT, Copyright (c) …" headers. If someone vendors a NEW upstream by hand,
// this is what catches it before the notice is owed to a stranger.
// A Map, not a Set of joined strings: an upstream name CONTAINS spaces ("Untitled UI React"), so
// packing `${upstream} ${file}` and splitting on " " yields upstream="Untitled", file="UI" — which
// then passes, because the notices do contain "Untitled". Key by name, keep one example file.
const ported = new Map();
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx?|mjs)$/.test(e.name)) {
      // "Ported from <name>", up to the first "(" (a URL), em dash (the licence clause) or newline.
      for (const m of readFileSync(p, "utf8").matchAll(/Ported from ([^(\u2014\n]+)/g)) {
        const name = m[1].trim().replace(/[.,]$/, "");
        if (name && !ported.has(name)) ported.set(name, relative(ROOT, p));
      }
    }
  }
};
walk(join(ROOT, "src"));
for (const [upstream, file] of ported) {
  if (notices && !notices.includes(upstream))
    fail(`${file} says "Ported from ${upstream}", but ${NOTICES} never names it. Either add the notice or stop vendoring it.`);
}

// ─── report ──────────────────────────────────────────────────────────────────
if (findings.length === 0) {
  console.log(`✓ licensing: ${pkg.license} declared, ${LICENSE} + ${NOTICES} packed, ${Object.keys(VENDORED).length} vendored famil(ies) attributed`);
  process.exit(0);
}
console.error(`✖ licensing: ${findings.length} finding(s) — this package is not safe to publish\n`);
for (const f of findings) console.error(`  • ${f}`);
console.error(`\n  (read by ${relative(ROOT, fileURLToPath(import.meta.url))} — see docs/icon-policy.md § Licensing)`);
process.exit(check ? 1 : 0);
