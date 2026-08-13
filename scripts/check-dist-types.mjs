#!/usr/bin/env node
/* Gate: the BUILT declarations of two public subpaths still interoperate.
 *
 * `pnpm typecheck` cannot prove this. It resolves every import to `src/`, where a shared type is
 * always the same type — while tsup emits one `.d.ts` per entry and INLINES any non-exported type
 * into each of them, so a consumer holds two copies that only fit together if they are structurally
 * identical.
 *
 * The defect that bought this gate: `SidebarState` was branded with `declare const BRAND: unique
 * symbol`, and TypeScript treats two `unique symbol` declarations as distinct types. So
 * `readSidebarState()` from `jenosize-ui/sidebar-state` would not go into the `state` prop declared by
 * `jenosize-ui/sidebar-navigation` — the exact call the docs prescribe — and every gate in the repo
 * was green, because in-repo there is only one declaration.
 *
 * The fixture is `tests/dist-types/interop.tsx`; this script only runs tsc over it, with no tsconfig,
 * so nothing in the repo's own path mapping can quietly redirect a dist import back to `src/`. Its
 * `@ts-expect-error` lines are load-bearing in both directions: a type that goes SLACK fails here too.
 *
 * FULL-only: it reads `dist/`, so it needs `build` to have run.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const FIXTURE = "tests/dist-types/interop.tsx";

/** Every dist declaration the fixture reaches into. Named here so a missing build reports as a build
 *  problem rather than as 40 lines of "cannot find module". */
const REQUIRED = ["dist/sidebar-navigation.d.ts", "dist/sidebar-state.d.ts"];

const missing = REQUIRED.filter((file) => !existsSync(file));
if (missing.length > 0) {
  console.error(`✖ dist declaration(s) missing — run \`pnpm build\` first (this gate checks the SHIPPED types, not the sources):`);
  for (const file of missing) console.error(`  ${file}`);
  process.exit(1);
}

/* No `--project`: a tsconfig is exactly what could resolve `../../dist/sidebar-state` back to a
 * source file through `paths`, and then this gate would check the thing it exists to bypass.
 * `--skipLibCheck` silences unrelated errors INSIDE third-party `.d.ts` files; the assignments under
 * test live in the fixture itself, so they are still checked. */
const ARGS = [
  "tsc",
  "--noEmit",
  "--strict",
  "--skipLibCheck",
  "--jsx",
  "react-jsx",
  "--module",
  "esnext",
  "--moduleResolution",
  "bundler",
  "--target",
  "es2022",
  "--lib",
  "es2022,dom",
  FIXTURE,
];

try {
  execFileSync("pnpm", ["exec", ...ARGS], { stdio: "pipe", encoding: "utf8" });
} catch (error) {
  console.error("✖ built declarations do not interoperate:");
  console.error(String(error.stdout || error.message).trimEnd());
  console.error(`\n  ${FIXTURE} type-checks against dist/*.d.ts, which is what a consumer actually holds.`);
  console.error("  A type shared by two public subpaths must be STRUCTURAL — `unique symbol` brands do not");
  console.error("  survive tsup's per-entry inlining. An unused @ts-expect-error means a guarantee went slack.");
  process.exit(1);
}

console.log(`✓ dist types interoperate — ${REQUIRED.length} built declaration(s) cross-checked through ${FIXTURE}`);
