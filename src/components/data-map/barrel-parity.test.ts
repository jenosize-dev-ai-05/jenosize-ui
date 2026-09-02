/**
 * The two barrels must publish the SAME map surface — proved, not asserted in a comment.
 *
 * `src/entries/data-map.ts` carried the sentence *"Same list as `src/entries/data-map.ts`"* in
 * `src/index.ts`, and it was false: `FitBoundsMove` shipped from the root only. The consequence is
 * narrow and real — a consumer importing from `jenosize-ui/data-map` can call `handle.fitBounds` and
 * has no way to write down its argument's type — and it is exactly the class of drift a comment
 * cannot hold. Three more types (`MapEngineStatus`, `MapViewInternal`, `UseMapViewBaseOptions`) were
 * named by public signatures and exported from NEITHER.
 *
 * A source-text comparison rather than a runtime one, because these are TYPES: they are erased
 * before anything runs, so there is nothing to `import` and count. `pnpm api:check` covers the same
 * ground for the built package; this fails in the fast suite, on the file you just edited.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = path.join(import.meta.dirname, "../../..");

/** Every name a file re-exports from a `data-map` module, whatever the statement's shape. */
function mapExports(file: string): ReadonlySet<string> {
  const text = readFileSync(path.join(ROOT, file), "utf8");
  const names = new Set<string>();
  for (const match of text.matchAll(/export\s+(?:type\s+)?\{([\s\S]*?)\}\s*from\s*"([^"]+)"/g)) {
    if (!match[2]?.includes("data-map")) continue;
    /* Comments come out of the WHOLE block before the split, never afterwards: these barrels carry
     * inline `/* … *\/` notes that contain commas, so splitting first tears a comment in half and
     * the name behind it disappears. That is not hypothetical — it is what this test reported on its
     * own first run. */
    const body = (match[1] ?? "").replaceAll(/\/\*[\s\S]*?\*\//g, "");
    for (const raw of body.split(",")) {
      const name = raw
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/, 1)[0]
        ?.trim();
      if (name) names.add(name);
    }
  }
  return names;
}

describe("the data-map barrels", () => {
  it("publish an identical set of names from the root and from the subpath", () => {
    const root = mapExports("src/index.ts");
    const entry = mapExports("src/entries/data-map.ts");
    expect(root.size).toBeGreaterThan(60);
    // Unsorted on purpose: the assertion is that these are EMPTY, and an empty array has no order.
    expect([...root].filter((name) => !entry.has(name))).toEqual([]);
    expect([...entry].filter((name) => !root.has(name))).toEqual([]);
  });

  it("publish every type a PUBLIC signature names — a field whose type cannot be written down is not public", () => {
    // Each of these is reachable from `UseMapViewResult` or from `useMapView`'s own overloads, and
    // each was previously exported from neither barrel.
    for (const name of ["MapEngineStatus", "MapViewInternal", "UseMapViewBaseOptions", "FitBoundsMove"]) {
      expect(mapExports("src/entries/data-map.ts").has(name), `${name} missing from the subpath barrel`).toBe(true);
      expect(mapExports("src/index.ts").has(name), `${name} missing from the root barrel`).toBe(true);
    }
  });
});
