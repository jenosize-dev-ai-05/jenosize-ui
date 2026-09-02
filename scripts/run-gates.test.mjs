// The gate list's own proof.
//
// `run-gates.mjs` calls `assertGateListIsComplete()` inside its `import.meta.url === argv[1]` main
// guard, so the check only ever ran as a side effect of running a suite — and by then the suite was
// already running, which is the wrong time to learn the list is wrong. FAST/FULL/CI were exported
// and nothing imported them.
//
// The property under test is the one AGENTS §10 states as an absolute: **a proof that is not in
// `scripts/run-gates.mjs` does not happen.** That claim is only true if the set is closed against
// `package.json`, and it has been false before — CI once hand-copied a nine-step subset while eight
// contract gates ran nowhere.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { CI, FAST, FULL, GENERATOR_VERIFIED_BY } from "./run-gates.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

describe("the gate list", () => {
  it("names every `*:check` script package.json declares", () => {
    // `contrast` is the one gate without the suffix — it predates the convention and is named for
    // what it measures rather than for being a check.
    const declared = Object.keys(pkg.scripts).filter((s) => s.endsWith(":check") || s === "contrast");
    const missing = declared.filter((s) => !FULL.includes(s));
    expect(missing, "add them to FAST/FULL, or to NOT_A_GATE with a written reason").toEqual([]);
  });

  it("accounts for every GENERATOR too — the half the `:check` filter cannot see", () => {
    /* The test above mirrors the suffix filter, and shares its blind spot: a `gen:*` script does not
     * end in `:check`, so four of the map's five generators sat outside every suite and neither the
     * assertion nor this test could have said so. `gen:map-style` escaped only because someone gave it
     * a second script name.
     *
     * The rule is accounting, not coverage: a generator is either verified by a gate that is in FULL,
     * or recorded with `null` and a written reason (two of them reach the network, and a gate that
     * needs the network fails on a plane). */
    const generators = Object.keys(pkg.scripts).filter((s) => s.startsWith("gen:"));
    expect(generators.length, "there should be generators to account for — an empty set passes vacuously").toBeGreaterThan(0);
    const unaccounted = generators.filter((s) => !(s in GENERATOR_VERIFIED_BY));
    expect(unaccounted, "name the verifying gate in GENERATOR_VERIFIED_BY, or `null` with a reason").toEqual([]);
    const dangling = Object.entries(GENERATOR_VERIFIED_BY).filter(([, by]) => by !== null && !FULL.includes(by));
    expect(
      dangling.map(([g]) => g),
      "a named verifier must itself be in FULL, or it runs nowhere"
    ).toEqual([]);
  });

  it("names only scripts that exist, so a rename cannot leave a gate calling nothing", () => {
    const unknown = FULL.filter((g) => !Object.hasOwn(pkg.scripts, g));
    expect(unknown).toEqual([]);
  });

  it("derives CI from FULL by subtraction rather than by hand", () => {
    // The subtraction is the point: a gate added to FAST tomorrow reaches CI automatically. Only the
    // pixel gate is excluded, and only because there is no `*-linux.png` baseline set to compare.
    expect(CI).toEqual(FULL.filter((g) => g !== "test:visual"));
    expect(CI).not.toContain("test:visual");
  });

  it("keeps FULL a superset of FAST, in order", () => {
    expect(FULL.slice(0, FAST.length)).toEqual(FAST);
  });

  it("lists each gate exactly once — a name in two lists is a contradiction, not a belt-and-braces", () => {
    expect([...new Set(FULL)]).toEqual(FULL);
  });

  it("keeps the FULL-only gates FULL-only: each reads dist/ or boots a browser", () => {
    // Named rather than counted, so moving one into FAST is a decision someone has to make here.
    const fullOnly = FULL.filter((g) => !FAST.includes(g));
    expect(fullOnly).toEqual(["test:run", "test:visual", "build", "styles:check", "boundary:check", "treeshake:check", "dist-types:check", "pack:check"]);
  });
});
