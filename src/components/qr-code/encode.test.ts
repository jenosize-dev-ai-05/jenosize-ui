import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildQrGeometry,
  codewordBudget,
  LOGO_ASPECT_MAX,
  LOGO_ASPECT_MIN,
  relativeLuminance,
  resolveQrColor,
  shapeRenderingFor,
  symbolContrast,
} from "./encode";

import type { QrLogoShape } from "./encode";

/** A real LIFF survey link — 45 chars, which lands on version 6 at level H. */
const SHORT = "https://liff.line.me/ajt-loyalty/survey/SV-01";

/** Every square subpath is `M<col> <row>h<n>v1h-<n>z`. Pull the runs back out of the `d`. */
function runsOf(path: string): { c: number; r: number; n: number }[] {
  return Array.from(path.matchAll(/M(\d+) (\d+)h(\d+)v1h/g), (m) => ({ c: Number(m[1]), r: Number(m[2]), n: Number(m[3]) }));
}

/** Subpath count, shape-agnostic — every subpath starts with exactly one `M`. */
function subpaths(path: string): number {
  return (path.match(/M/g) ?? []).length;
}

/** Every dark module's `[col, row]`, read back off the run-length form. */
function darkModules(path: string): [number, number][] {
  return runsOf(path).flatMap(({ c, r, n }) => Array.from({ length: n }, (_, i): [number, number] => [c + i, r]));
}

/** The three 7×7 finder boxes, at the code's corners inside the four-module quiet zone. */
function eyeBoxes(extent: number): readonly (readonly [number, number])[] {
  const far = extent - 4 - 7;
  return [
    [4, 4],
    [far, 4],
    [4, far],
  ];
}

function inAnyEye(extent: number, c: number, r: number): boolean {
  return eyeBoxes(extent).some(([x, y]) => c >= x && c < x + 7 && r >= y && r < y + 7);
}

/** FNV-1a, so a whole `d` can be pinned in one line without reading as noise. */
function fingerprint(value: string): string {
  let h = 0x81_1c_9d_c5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.codePointAt(i) ?? 0;
    h = Math.imul(h, 0x01_00_01_93) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("buildQrGeometry — the default is frozen", () => {
  it("emits byte-identical geometry to the pre-shape implementation", () => {
    // The lock the pixel baselines depend on. `square` + `square` + `#000000` must render exactly what
    // shipped before module shapes, eye shapes and the logo aspect existed — every one of those axes is
    // an addition, not a change — so `qr-code-{light,dark}-darwin.png` can only move when the PAGE does.
    //
    // These hashes were taken against a verbatim re-implementation of the old run-length encoder across
    // 80 (length × level × logo) combinations, all of which matched. Regenerate one only when you mean
    // to change what a default code looks like, which is a spec decision rather than a refactor.
    const g = buildQrGeometry(SHORT);
    const marked = buildQrGeometry(SHORT, { logoAspect: 1 });
    const dense = buildQrGeometry("x".repeat(300), { ecc: "Q" });

    expect(fingerprint(g.path)).toBe("c6440332");
    expect(fingerprint(marked.path)).toBe("f19e9367");
    expect(fingerprint(dense.path)).toBe("bd528693");

    // The three axes really are off by default — a hash alone cannot say WHY it matched.
    expect(g.eyePath).toBe("");
    expect(g.path).toMatch(/^M\d+ \d+h\d+v1h-\d+z/);
    expect(shapeRenderingFor()).toBe("crispEdges");
  });
});

describe("buildQrGeometry — the quiet zone", () => {
  it("wraps the code in a four-module quiet zone on every side", () => {
    const { extent, path } = buildQrGeometry(SHORT);
    const runs = runsOf(path);

    expect(runs.length).toBeGreaterThan(0);
    expect(Math.min(...runs.map((s) => s.r))).toBe(4);
    expect(Math.min(...runs.map((s) => s.c))).toBe(4);
    // The pair that matters: `uqr`'s own `border` default is ONE, so a regression to its default would
    // leave the minimum at 1 and still pass every other test in this file.
    expect(Math.max(...runs.map((s) => s.r))).toBe(extent - 5);
    expect(Math.max(...runs.map((s) => s.c + s.n))).toBe(extent - 4);
  });
});

describe("buildQrGeometry — capacity", () => {
  it("returns an empty plate for an empty value, without throwing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const g = buildQrGeometry("");

    expect(g.unencodable).toBe(true);
    expect(g.path).toBe("");
    // Version 1 plus two quiet zones — a plate still has a size. Note `uqr` encodes "" quite happily
    // into a code that scans as the empty string; refusing it is ours.
    expect(g.extent).toBe(29);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("empty"));
  });

  it("returns an empty plate past capacity and says so, rather than throwing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // Measured: 1,273 bytes is the last value that encodes at H; 1,274 is the first RangeError.
    const g = buildQrGeometry("x".repeat(1274));

    expect(g.unencodable).toBe(true);
    expect(g.path).toBe("");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("too long"));
  });

  it("encodes right up to capacity", () => {
    expect(buildQrGeometry("x".repeat(1273)).unencodable).toBe(false);
  });

  it("costs density as the level rises", () => {
    const value = "x".repeat(300);
    const extents = (["L", "M", "Q", "H"] as const).map((ecc) => buildQrGeometry(value, { ecc }).extent);

    // The whole trade-off, in one line: 69 → 77 → 89 → 97 modules for the same payload. Asserted as
    // STRICTLY increasing rather than "sorted", so a level that costs nothing would fail too.
    expect(extents.every((extent, i) => i === 0 || extent > (extents[i - 1] ?? 0))).toBe(true);
  });
});

describe("buildQrGeometry — the logo hole", () => {
  it("has no hole at all without a logo", () => {
    const g = buildQrGeometry(SHORT);
    expect(g.hole).toBeNull();
    expect(g.logoTransform).toBeNull();
    expect(g.holeCoversLocator).toBe(false);
  });

  it("centres the hole on the grid, not between modules", () => {
    for (const aspect of [0.5, 1, 1.5, 2]) {
      const { extent, hole } = buildQrGeometry(SHORT, { logoAspect: aspect });

      expect(hole).not.toBeNull();
      // An even remainder ⇒ a whole-module offset. An even hole on an odd grid is a half-module offset,
      // which is what makes a mark look tilted at small sizes. Both axes, because both are snapped odd.
      expect((extent - (hole?.w ?? 0)) % 2).toBe(0);
      expect((extent - (hole?.h ?? 0)) % 2).toBe(0);
    }
  });

  it("keeps the mark inside level H's recovery budget at every version", () => {
    // 6.5%–13% of the modules, measured across all 40 versions. The fraction is taken against the CODE,
    // so it stays flat — keying it to the whole image gave 18% at version 1 and 5.9% at version 40.
    for (const length of [15, 45, 100, 300, 700, 1200]) {
      const { extent, hole } = buildQrGeometry("x".repeat(length), { logoAspect: 1 });
      const code = extent - 8;
      const covered = ((hole?.w ?? 0) * (hole?.h ?? 0)) / code ** 2;
      expect(covered).toBeGreaterThan(0.06);
      expect(covered).toBeLessThan(0.14);
    }
  });

  it("holds the MARK's footprint as the aspect widens it", () => {
    // The property the whole aspect band rests on: a wider mark is a shorter one, so no aspect asks the
    // code for more room than the square hole it was derived from. This is the test that caught `oddify`
    // rounding upward on both axes at once, which grew a version-6 footprint by 26%.
    //
    // Measured on the MARK (`w−2` × `h−2`), because that is what `centredHole` conserves. The punched
    // BOX can still gain, since the bleed is a constant one-module ring and a longer perimeter carries
    // more of it — the worst case in the whole band is version 26 at `lg`/`a = 0.5`, 1377 against the
    // square's 1369, i.e. 0.6%. That is real and it is bounded below; what bounds the cost that
    // actually matters is the budget suite.
    for (const length of [45, 100, 300, 1200]) {
      const value = "x".repeat(length);
      const square = buildQrGeometry(value, { logoAspect: 1 }).hole;
      const mark = ((square?.w ?? 0) - 2) * ((square?.h ?? 0) - 2);

      for (const aspect of [0.5, 0.75, 1.5, 2]) {
        const hole = buildQrGeometry(value, { logoAspect: aspect }).hole;
        expect(((hole?.w ?? 0) - 2) * ((hole?.h ?? 0) - 2)).toBeLessThanOrEqual(mark);
        // The box, bounded loosely — it may gain the extra bleed perimeter and nothing more.
        expect((hole?.w ?? 0) * (hole?.h ?? 0)).toBeLessThan((square?.w ?? 0) * (square?.h ?? 0) * 1.05);
        // …and it really did re-shape rather than no-op.
        expect(hole?.w).not.toBe(hole?.h);
      }
    }
  });

  it("draws no module underneath the hole, at any aspect", () => {
    for (const aspect of [0.5, 1, 2]) {
      const { path, hole } = buildQrGeometry(SHORT, { logoAspect: aspect });
      expect(hole).not.toBeNull();

      for (const { c, r, n } of runsOf(path)) {
        const inRows = r >= (hole?.y ?? 0) && r < (hole?.y ?? 0) + (hole?.h ?? 0);
        const overlapsCols = c < (hole?.x ?? 0) + (hole?.w ?? 0) && c + n > (hole?.x ?? 0);
        expect(inRows && overlapsCols).toBe(false);
      }
    }
  });

  it("keeps the bleed between ONE and two modules on every side, at every aspect", () => {
    /* The bug this locks down, and it took the browser fill check to surface: the box used to take its
     * height from the bleed and let the width run to `h × aspect`. That is fine for a wide mark — 2:1 in
     * a 17×9 hole comes out 14 wide against 15 available — and wrong for a tall one, where 0.5 in a 9×19
     * hole wanted 8.5 inside a 9-wide hole, leaving a QUARTER of a module of side bleed.
     *
     * The bleed is the whole reason the mark and the code do not read as one shape, so it is asserted on
     * both axes, at both ends of the band, across versions. */
    for (const length of [45, 100, 300, 1200]) {
      for (const aspect of [LOGO_ASPECT_MIN, 0.75, 1, 1.5, LOGO_ASPECT_MAX]) {
        const { hole, logoBox } = buildQrGeometry("x".repeat(length), { logoAspect: aspect });
        const tag = `len=${length} aspect=${aspect}`;
        expect(hole, tag).not.toBeNull();
        expect(logoBox, tag).not.toBeNull();
        if (hole === null || logoBox === null) throw new Error(`no hole for ${tag}`);

        const left = logoBox.x - hole.x;
        const top = logoBox.y - hole.y;
        const right = hole.x + hole.w - (logoBox.x + logoBox.w);
        const bottom = hole.y + hole.h - (logoBox.y + logoBox.h);

        expect(left, `${tag} left`).toBeGreaterThanOrEqual(1);
        expect(top, `${tag} top`).toBeGreaterThanOrEqual(1);
        expect(right, `${tag} right`).toBeGreaterThanOrEqual(1);
        expect(bottom, `${tag} bottom`).toBeGreaterThanOrEqual(1);

        /* The bound that was MISSING, and its absence is what shipped the reported defect: a lower bound
         * alone is satisfied by a hole 3.5 modules wider than its mark on one side and exactly 1 on the
         * other. That surplus is the aspect's — `centredHole` allocates the pair to the area and only
         * rounds the first side, so `wi/hi` lands wider than asked and `markBox` fits the declared shape
         * inside it — and it renders as white the mark can never reach, on one axis only.
         *
         * Two modules, not one: equal gaps need `wi = a·hi` with both sides odd, so only an `aspect`
         * that is a ratio of two odd integers can reach them — `1` always does, `2` never can (an odd
         * side doubled is even), and `1.5`/`0.75`/`0.5` never land on an integer. Measured across the
         * band the residue peaks at 0.875 module. Anything past two is the bug coming back. */
        expect(left, `${tag} left`).toBeLessThanOrEqual(2);
        expect(top, `${tag} top`).toBeLessThanOrEqual(2);
        expect(right, `${tag} right`).toBeLessThanOrEqual(2);
        expect(bottom, `${tag} bottom`).toBeLessThanOrEqual(2);

        // …and the box really is the declared shape, not a squashed one.
        expect(logoBox.w / logoBox.h, `${tag} ratio`).toBeCloseTo(aspect, 6);
      }
    }
  });

  it("scales the mark from its own 24-unit grid into the hole", () => {
    const { hole, logoTransform } = buildQrGeometry(SHORT, { logoAspect: 1 });
    // One module of bleed on each side, so the mark is drawn into `h - 2`.
    const inner = (hole?.h ?? 0) - 2;
    expect(logoTransform).toBe(`translate(${(hole?.x ?? 0) + 1} ${(hole?.y ?? 0) + 1}) scale(${inner / 24})`);
  });

  it("re-centres a wide mark inside its box rather than stretching it", () => {
    // Height-driven with a UNIFORM scale: `w` and `h` are snapped odd independently, so honouring both
    // would distort the mark by up to a module. One `scale(n)`, never `scale(x y)`.
    const { logoTransform } = buildQrGeometry(SHORT, { logoAspect: 2 });
    expect(logoTransform).toMatch(/^translate\([\d.]+ [\d.]+\) scale\([\d.]+\)$/);
  });

  it("clamps an aspect outside the band it can carry, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const wide = buildQrGeometry(SHORT, { logoAspect: 4 }).hole;
    const capped = buildQrGeometry(SHORT, { logoAspect: LOGO_ASPECT_MAX }).hole;
    expect(wide).toEqual(capped);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("clamped to 2"));

    const tall = buildQrGeometry(SHORT, { logoAspect: 0.1 }).hole;
    expect(tall).toEqual(buildQrGeometry(SHORT, { logoAspect: LOGO_ASPECT_MIN }).hole);
  });

  it("falls back to a square mark on a nonsense aspect", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(buildQrGeometry(SHORT, { logoAspect: 0 }).hole).toEqual(buildQrGeometry(SHORT, { logoAspect: 1 }).hole);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("must be a positive number"));
  });
});

describe("buildQrGeometry — the Reed–Solomon budget", () => {
  it("stays inside the recovery budget wherever the locator check is silent", () => {
    // The assertion module percentage cannot make. A codeword is 2 wide × 4 tall and RS recovers whole
    // codewords, so a hole that covers 9.6% of version 3's MODULES spends 70% of its level-H budget —
    // and a wide hole spends more than a square one of equal area, because it crosses more codewords.
    //
    // Read together with the locator test below, this says: where `holeCoversLocator` is silent, the
    // budget genuinely holds — the warning is the only thing between a caller and an unrecoverable code.
    for (const length of [15, 45, 100, 300, 700, 1200]) {
      const value = "x".repeat(length);
      for (const aspect of [LOGO_ASPECT_MIN, 1, 1.5, LOGO_ASPECT_MAX]) {
        const spend = codewordBudget(value, { ecc: "H", logoAspect: aspect });
        expect(spend).not.toBeNull();
        expect(buildQrGeometry(value, { ecc: "H", logoAspect: aspect }).holeCoversLocator).toBe(false);
        expect(spend!.destroyed).toBeLessThanOrEqual(spend!.budget);
      }
    }
  });

  it("shows the wall the clamp is set against", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // Version 3 is the binding version. At the clamp it is inside its budget; one step past it is not —
    // which is why LOGO_ASPECT_MAX is 2 and not the ~3.57 at which the hole first reaches a timing
    // pattern. The clamp is doing real work, and this fails if someone widens it.
    const v3 = "x".repeat(45);
    const at = codewordBudget(v3, { ecc: "H", logoAspect: LOGO_ASPECT_MAX })!;
    expect(at.destroyed).toBeLessThanOrEqual(at.budget);

    // `codewordBudget` clamps like the geometry does, so reach past it by asking for the raw shape.
    const past = codewordBudget(v3, { ecc: "H", logoAspect: 2.5 })!;
    expect(past.destroyed).toBe(at.destroyed); // clamped — the band cannot be escaped through this door
    expect(warn).not.toHaveBeenCalled(); // and the analysis is silent; the geometry owns the warning
  });

  it("costs a tall mark no more than a square one", () => {
    // Tall holes align with the codeword's own 1:2 shape, so `LOGO_ASPECT_MIN` is symmetry rather than
    // a measured limit. Asserted so a future widening of the low bound is a deliberate act.
    const value = "x".repeat(300);
    const tall = codewordBudget(value, { ecc: "H", logoAspect: 0.5 })!;
    const square = codewordBudget(value, { ecc: "H", logoAspect: 1 })!;
    expect(tall.destroyed).toBeLessThanOrEqual(square.destroyed);
  });

  it("reports the overspend on the geometry, so the component can warn without re-walking", () => {
    // `budgetExceeded` is the runtime half of this analysis. It existed only as a test assertion until
    // `logo.size` opened the footprint as a caller decision — an axis a caller can push needs a signal
    // the caller can see.
    const long = "x".repeat(300); // version 15 at H — comfortable at every step
    for (const size of ["sm", "md", "lg"] as const) {
      expect(buildQrGeometry(long, { ecc: "H", logoAspect: 1, logoSize: size }).budgetExceeded).toBe(false);
    }

    // A short value at the largest step is the case the axis introduced, and the case it warns about.
    expect(buildQrGeometry("SV-01", { ecc: "H", logoAspect: 1, logoSize: "lg" }).budgetExceeded).toBe(true);

    // No mark, nothing spent — the flag must never fire on a bare code.
    expect(buildQrGeometry("SV-01", { ecc: "H" }).budgetExceeded).toBe(false);
  });
});

/** The code's module count for a value, minus the quiet zone. */
function codeSize(value: string): number {
  return buildQrGeometry(value, { ecc: "H" }).extent - 8;
}

describe("buildQrGeometry — the logo size steps", () => {
  it("never orders the steps backwards, and grows across the range even where it cannot at a point", () => {
    /* **The three steps are NOT distinct at every version, and that is the deliberate outcome.**
     *
     * A hole snaps to an odd module count, so fractions map onto a handful of integers and neighbours
     * collapse. `lg` at 0.30 kept all three apart everywhere — and produced codes zxing-wasm could not
     * decode, most reproducibly at version 13, where it measures only 45% of budget (see the note on
     * `LOGO_FRACTION`). 0.28 collapses `lg` onto `md` at some versions and decodes everywhere. A step
     * that is occasionally a no-op beat a step that is occasionally unusable.
     *
     * What must hold is the weaker pair of claims: the order never inverts at any version, and the steps
     * are genuinely different sizes across the range rather than three names for one footprint. */
    let lgBeatsMd = 0;
    let smBeatsMd = 0;
    let sampled = 0;

    for (let length = 1; length <= 400; length += 7) {
      const value = "x".repeat(length);
      const version = (codeSize(value) - 17) / 4;
      if (version < 2) continue;
      sampled++;

      const [sm = 0, md = 0, lg = 0] = (["sm", "md", "lg"] as const).map((size) => buildQrGeometry(value, { ecc: "H", logoAspect: 1, logoSize: size }).hole!.w);

      expect(sm, `version ${version}: sm came out LARGER than md`).toBeLessThanOrEqual(md);
      expect(md, `version ${version}: md came out LARGER than lg`).toBeLessThanOrEqual(lg);
      if (sm < md) smBeatsMd++;
      if (md < lg) lgBeatsMd++;
    }

    // Comfortably a majority, so neither step is decorative. Measured at 0.18 / 0.24 / 0.28.
    expect(smBeatsMd / sampled).toBeGreaterThan(0.9);
    expect(lgBeatsMd / sampled).toBeGreaterThan(0.5);
  });

  it("holds the odd-parity and area invariants at every step", () => {
    // `centredHole`'s contract does not weaken because the fraction moved: both sides stay odd once the
    // one-module bleed is removed, so the mark keeps its whole-module offset and never looks tilted.
    for (const size of ["sm", "md", "lg"] as const) {
      for (const aspect of [LOGO_ASPECT_MIN, 1, LOGO_ASPECT_MAX]) {
        const { hole } = buildQrGeometry(SHORT, { ecc: "H", logoAspect: aspect, logoSize: size });
        expect(hole).not.toBeNull();
        expect((hole!.w - 2) % 2).toBe(1);
        expect((hole!.h - 2) % 2).toBe(1);
      }
    }
  });

  it("defaults to the historical footprint, which is what keeps the default byte-identical", () => {
    const implicit = buildQrGeometry(SHORT, { ecc: "H", logoAspect: 1 });
    const explicit = buildQrGeometry(SHORT, { ecc: "H", logoAspect: 1, logoSize: "md" });
    expect(implicit.hole).toEqual(explicit.hole);
    expect(implicit.logoTransform).toBe(explicit.logoTransform);
  });
});

describe("buildQrGeometry — module shapes", () => {
  it("run-length merges only for `square`", () => {
    const { extent, path } = buildQrGeometry(SHORT);
    const dark = darkModules(path);

    // `square` merges neighbours, so it emits FEWER subpaths than there are modules — that saving is the
    // whole reason it stays the default.
    expect(subpaths(path)).toBeLessThan(dark.length);

    /* The other two cannot merge by definition: a per-module shape is one that does not join its
     * neighbour. Exactly one subpath per dark module — minus the finders, which a shaped `modules` hands
     * to `eyesToPath` (99 of them: each 7×7 finder is a 24-module ring plus a 9-module pupil). */
    const outsideEyes = dark.filter(([c, r]) => !inAnyEye(extent, c, r));
    expect(dark.length - outsideEyes.length).toBe(99);

    for (const modules of ["rounded", "dot"] as const) {
      expect(subpaths(buildQrGeometry(SHORT, { modules }).path)).toBe(outsideEyes.length);
    }
  });

  it("draws `dot` as the full inscribed circle, with no inset", () => {
    // The radius is 0.5 — half a module — so adjacent dots touch at a single point and already read as
    // separated. An inset would spend real scan margin on an appearance the geometry already has.
    const { path } = buildQrGeometry(SHORT, { modules: "dot" });
    expect(path).toContain("a0.5 0.5 0 0 1 ");
    // Every subpath starts on a whole-module boundary plus the half-radius — never an inset origin.
    expect(path).not.toMatch(/M\d+\.075 /);
  });

  it("insets `rounded` so neighbours do not fuse", () => {
    /* The defect this locks down: at full cell size adjacent rounded squares butt together and fuse into
     * continuous rounded-ended runs, which is a "liquid" look and not the separated rounded squares a
     * branded code actually uses. 0.85 of the cell leaves a 0.15-module gap on every side.
     *
     * Checked as GEOMETRY rather than as a string, because the numbers are what matter: the drawn box
     * must be strictly inside its cell, and centred in it. */
    const { path } = buildQrGeometry(SHORT, { modules: "rounded" });
    expect(path).toContain("a0.2125 0.2125 0 0 1 ");

    const origins = Array.from(path.matchAll(/M(\d+\.?\d*) (\d+\.?\d*)/g), (m) => [Number(m[1]), Number(m[2])] as const);
    expect(origins.length).toBeGreaterThan(100);
    for (const [x, y] of origins) {
      // x is `col + inset + radius` = col + 0.075 + 0.2125 = col + 0.2875; y is `row + 0.075`.
      expect(Number((x % 1).toFixed(4))).toBe(0.2875);
      expect(Number((y % 1).toFixed(4))).toBe(0.075);
    }
  });

  it("still decodes with the ink an inset costs", () => {
    /* The inset is a real trade: `rounded` holds 68.4% of a cell against `dot`'s 78.5%, so it is now the
     * LEAST ink of the three — the containment argument that used to make it automatically safe died with
     * the gap. What replaces it is `tests/visual/qr-decode.spec.ts`, which decodes every member from real
     * rasterized pixels. This assertion exists to point at that file, because a unit test on a path
     * string cannot answer the question and should not look as though it did. */
    expect(buildQrGeometry(SHORT, { modules: "rounded" }).path).not.toBe("");
  });
});

describe("buildQrGeometry — the finder eyes", () => {
  it("leaves the eyes as ordinary modules only when EVERYTHING is square", () => {
    const g = buildQrGeometry(SHORT);
    expect(g.eyePath).toBe("");

    // …and they really are in the module path: the top-left corner of the code is a finder's outer ring.
    expect(darkModules(g.path)).toContainEqual([4, 4]);
  });

  it("draws the eyes solid whenever the MODULES are shaped, whatever `eyes` says", () => {
    /* The rule a decoder forced. Left in the module loop, a finder is painted by the module shape — so
     * `modules="dot"` builds its rings out of separated dots and the 1:1:3:1:1 run a detector scans for
     * stops existing. zxing-wasm failed ALL TWELVE such combinations, at every level and colour, and
     * passes all of them now (`tests/visual/qr-decode.spec.ts`).
     *
     * So `eyes` names the eye's CORNER, never whether it is drawn. Asserted here as well as there
     * because the unit suite is what runs on every commit. */
    for (const modules of ["rounded", "dot"] as const) {
      const g = buildQrGeometry(SHORT, { modules, eyes: "square" });
      // Three rings × (outer, inner) and three pupils — see the split note on `pupilPath`.
      expect(subpaths(g.eyePath)).toBe(6);
      expect(subpaths(g.pupilPath)).toBe(3);
      // Square corners, drawn as boxes — the shape is off, the DRAWING is not.
      expect(g.eyePath).not.toContain("a");
      expect(g.pupilPath).not.toContain("a");
      // And the module loop has stopped painting them.
      expect(darkModules(buildQrGeometry(SHORT, { eyes: "square" }).path)).toContainEqual([4, 4]);
      expect(g.path).not.toContain("M4 4h");
    }
  });

  it("lifts the eyes out of the module path when they are shaped", () => {
    for (const eyes of ["rounded", "circle"] as const) {
      const { extent, path, eyePath, pupilPath } = buildQrGeometry(SHORT, { eyes });

      expect(subpaths(eyePath)).toBe(6);
      expect(subpaths(pupilPath)).toBe(3);

      // Nothing the module loop draws may fall inside any 7×7 finder — that is what makes the shaped eye
      // the only thing painted there, rather than a shape sitting on top of the square it replaced.
      for (const [c, r] of darkModules(path)) expect(inAnyEye(extent, c, r)).toBe(false);
    }
  });

  it("splits ring and pupil ONLY when the eyes are drawn at all", () => {
    // The pair moves together: a `pupilPath` without an `eyePath` would be three floating dots.
    const plain = buildQrGeometry(SHORT);
    expect(plain.eyePath).toBe("");
    expect(plain.pupilPath).toBe("");
  });

  it("draws the eyes for a TINT alone, with every shape left square", () => {
    /* The second reason to leave the module loop, and the one that is an SVG fact rather than a scan one:
     * one `<path>` carries one `fill`, so a finder painted differently from the data cannot be a run in
     * the module path. Without this the colour would simply not apply and nothing would report it. */
    const g = buildQrGeometry(SHORT, { tintedEyes: true });
    expect(subpaths(g.eyePath)).toBe(6);
    expect(subpaths(g.pupilPath)).toBe(3);
    expect(g.eyePath).not.toContain("a"); // still square corners — a tint is not a shape
    expect(g.path).not.toContain("M4 4h");
  });

  it("places the eyes at the code's corners, not at the `Position` bounding box", () => {
    // The trap this locks down: `uqr` tags the separator `Position` too, and at each corner that region
    // is clipped by the code's edge to 8×8. Deriving the eye from it would draw a 7×7 finder one module
    // off. A finder is at the code's corner at every version; that is the whole spec.
    const { extent, eyePath } = buildQrGeometry(SHORT, { eyes: "circle" });
    const far = extent - 4 - 7;

    expect(eyePath).toContain("M7.5 4h0a3.5 3.5 0 0 1 3.5 3.5"); // top-left, x = 4
    expect(eyePath).toContain(`M${far + 3.5} 4h0`); // top-right
    expect(eyePath).toContain(`M7.5 ${far}h0`); // bottom-left
  });

  it("keeps the ring one module thick and the pupil proportional", () => {
    // Outer R, hole R−1 (constant thickness), pupil 3R/7 (proportional corner). One number per member,
    // two derived — which is what keeps six shape members a table rather than six code paths. The radii
    // are unchanged by the ring/pupil split; only which string carries the pupil moved.
    const circle = buildQrGeometry(SHORT, { eyes: "circle" });
    expect(circle.eyePath).toContain("a3.5 3.5 0 0 1 "); // outer
    expect(circle.eyePath).toContain("a2.5 2.5 0 0 1 "); // hole
    expect(circle.pupilPath).toContain("a1.5 1.5 0 0 1 "); // pupil — a full circle at every ring

    const rounded = buildQrGeometry(SHORT, { eyes: "rounded" });
    expect(rounded.eyePath).toContain("a2 2 0 0 1 ");
    expect(rounded.eyePath).toContain("a1 1 0 0 1 ");
    expect(rounded.pupilPath).toContain("a0.8571 0.8571 0 0 1 ");
  });
});

describe("shapeRenderingFor", () => {
  it("only disables antialiasing when everything is square", () => {
    expect(shapeRenderingFor()).toBe("crispEdges");
    expect(shapeRenderingFor("square", "square")).toBe("crispEdges");
    // A curve rendered with antialiasing off is an unpredictable polygon, not a crisp dot.
    expect(shapeRenderingFor("dot", "square")).toBe("geometricPrecision");
    expect(shapeRenderingFor("square", "circle")).toBe("geometricPrecision");
  });
});

describe("resolveQrColor", () => {
  it("measures symbol contrast rather than a WCAG ratio", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 6);
    expect(symbolContrast("#000000")).toBe(1);

    // The three that decide where the floor sits. LINE's shipped green scores an alarming 2.26:1 on the
    // WCAG scale and a perfectly healthy 58.5% here; WhatsApp green is the tightest real brand colour
    // measured; #cccccc is the lightest that genuinely fails. Nothing observed lands between the last two.
    expect(symbolContrast("#06C755")).toBeCloseTo(0.585, 2);
    expect(symbolContrast("#25D366")).toBeCloseTo(0.521, 2);
    expect(symbolContrast("#cccccc")).toBeCloseTo(0.396, 2);
  });

  it("expands a 3-digit hex", () => {
    expect(relativeLuminance("#fff")).toBeCloseTo(relativeLuminance("#ffffff"), 12);
    expect(resolveQrColor("#0c5")).toBe("#0c5");
  });

  it("passes the brand colours that ship, and warns on the ones that do not", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (const ok of ["#000000", "#06C755", "#25D366", "#1DB954"]) expect(resolveQrColor(ok)).toBe(ok);
    expect(warn).not.toHaveBeenCalled();

    // Returned unchanged: reported, never acted on. Silently darkening the caller's brand colour would
    // be the `Math.max(0, maxDigits)` defect — a clamp hides the mistake, a warning reports it.
    expect(resolveQrColor("#FFEB3B")).toBe("#FFEB3B");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("symbol contrast"));
  });

  it("rejects anything that is not a plain hex, including an alpha channel", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    // An alpha channel composites against whatever sits behind the plate, which a scanner cannot
    // threshold — and `rgb()`/`oklch()` would have to survive serialization into a standalone file.
    for (const bad of ["#00000080", "#0f0f", "rgb(0 0 0)", "black", "#ggg"]) {
      expect(resolveQrColor(bad)).toBe("#000000");
    }
    expect(warn).toHaveBeenCalledTimes(5);
  });

  it("is silent when nothing was passed", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveQrColor(undefined)).toBe("#000000");
    expect(warn).not.toHaveBeenCalled();
  });

  it("names the prop the caller actually wrote", () => {
    /* Three props now share this one check, and a warning that names the wrong one sends the reader to
     * the wrong line. The default keeps the two dozen existing call sites reading `color`. */
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    resolveQrColor("nope", "eyeColor");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`eyeColor` must be a 3- or 6-digit hex"));

    resolveQrColor("#FFEB3B", "pupilColor");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`pupilColor="#FFEB3B"`'));

    resolveQrColor("nope");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`color` must be"));
  });

  it("holds the finder to the same floor as the data, not a looser one", () => {
    /* A tempting exemption to make, and wrong: a finder is LOCATED before error correction exists, so a
     * washed-out ring costs a detection rather than a recoverable erasure. Same floor, and the argument
     * for it is stronger here than for the data modules. */
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveQrColor("#cccccc", "eyeColor")).toBe("#cccccc");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("symbol contrast"));
  });
});

describe("buildQrGeometry — the logo hole's shape", () => {
  it("leaves `square` byte-identical, which is what the frozen default rests on", () => {
    /* `inHole` moved from an integer bounds test to a CENTRE test against a rounded rect. Those are the
     * same predicate at radius 0 — a hole's box is always integral, so `c >= x && c < x + w` and
     * `c + 0.5 ∈ (x, x + w)` agree over integer `c` — and this is where that equivalence is held, since
     * the frozen-default hashes above would otherwise be the only thing noticing. */
    for (const length of [15, 45, 100, 300, 1200]) {
      for (const aspect of [LOGO_ASPECT_MIN, 1, LOGO_ASPECT_MAX]) {
        const value = "x".repeat(length);
        const bare = buildQrGeometry(value, { logoAspect: aspect });
        const declared = buildQrGeometry(value, { logoAspect: aspect, logoShape: "square" });
        expect(declared.path, `len=${length} aspect=${aspect}`).toBe(bare.path);
        expect(declared.hole?.r).toBe(0);
      }
    }
  });

  it("cuts a disc at aspect 1 and a PILL everywhere else", () => {
    // One radius, taken from the SHORT side, is what makes those two the same rule rather than two.
    for (const aspect of [0.5, 1, 2]) {
      const hole = buildQrGeometry(SHORT, { logoAspect: aspect, logoShape: "circle" }).hole;
      expect(hole, `aspect=${aspect}`).not.toBeNull();
      if (hole === null) throw new Error("no hole");
      expect(hole.r).toBe(Math.min(hole.w, hole.h) / 2);
    }
  });

  it("holds the BOX while it curves, so the mark keeps the size a square hole gives it", () => {
    /* The load-bearing half of "the saving is banked, not spent". A round hole is not a smaller hole:
     * its bounding box, its bleed and therefore its `logoBox` are the square one's to the byte. What
     * changes is only which modules inside that box survive. */
    for (const aspect of [0.5, 1, 2]) {
      const square = buildQrGeometry(SHORT, { logoAspect: aspect });
      const shaped = buildQrGeometry(SHORT, { logoAspect: aspect, logoShape: "circle" });
      const tag = `circle aspect=${aspect}`;
      expect({ ...shaped.hole, r: 0 }, tag).toEqual({ ...square.hole, r: 0 });
      expect(shaped.logoBox, tag).toEqual(square.logoBox);
      expect(shaped.logoTransform, tag).toBe(square.logoTransform);
    }
  });

  it("erases fewer modules when it is round, and fewer codewords with them", () => {
    /* π/4 ≈ 78.5% of the square's ink is the arithmetic; what a decoder cares about is the codeword
     * count, and it falls 10–26% across versions 2–25 (measured over 1,080 decodes, when the union still
     * had three members — see
     * `tests/visual/qr-decode.spec.ts`). Asserted as an ORDER rather than a number, because the exact
     * saving moves with how the disc lands on the odd grid. */
    for (const length of [45, 300, 1200]) {
      const value = "x".repeat(length);
      const spend = (logoShape: QrLogoShape) => codewordBudget(value, { logoAspect: 1, logoSize: "lg", logoShape })?.destroyed ?? 0;

      const [square, circle] = [spend("square"), spend("circle")];

      /* **A shallow radius is allowed to TIE, and that measurement is why the union has only two
       * members.** The deleted `rounded` (0.15) destroyed exactly what the square does at lengths 100 and
       * 300 — 50 and 96 — because a codeword is a 2×4 block and the handful of modules it gave back
       * belong to codewords the hole already destroyed elsewhere. `circle` is the one that buys
       * anything. */
      expect(circle, `len=${length} circle`).toBeLessThan(square);
      // The whole point: real headroom, not a rounding artefact. Measured 11–20% across these lengths.
      expect(circle / square, `len=${length} saving`).toBeLessThan(0.92);
    }
  });

  it("draws no module underneath the curve — and leaves the corners it no longer covers", () => {
    // Both halves matter. The first is the invariant the square hole already had; the second is the
    // saving itself, and without it a "round" hole would be a square one wearing a rounded plate.
    const { path, hole } = buildQrGeometry(SHORT, { logoAspect: 1, logoShape: "circle" });
    expect(hole).not.toBeNull();
    if (hole === null) throw new Error("no hole");

    const cx = hole.x + hole.w / 2;
    const cy = hole.y + hole.h / 2;
    const radius = Math.min(hole.w, hole.h) / 2;
    let inCorner = 0;

    for (const [c, r] of darkModules(path)) {
      const dx = c + 0.5 - cx;
      const dy = r + 0.5 - cy;
      const inBox = Math.abs(dx) < hole.w / 2 && Math.abs(dy) < hole.h / 2;
      // Nothing survives inside the disc…
      expect(Math.hypot(dx, dy) < radius && inBox, `module ${c},${r} is inside the curve`).toBe(false);
      // …and something survives in the bbox corners the curve gave back.
      if (inBox) inCorner += 1;
    }
    expect(inCorner).toBeGreaterThan(0);
  });

  it("narrows the locator check to what the curve actually touches", () => {
    /* `coversLocatorPattern` used to walk the hole's bounding BOX, which was the same thing as walking
     * the hole right up until the hole stopped being one. Version 2 is where it bites: the square hole
     * reaches the format bits and the disc does not, so the box-walk would report unrecoverable damage
     * that is not there — and the code decodes, which the decode suite pins. */
    const value = "x".repeat(14); // version 2 at H
    expect(buildQrGeometry(value, { logoAspect: 1 }).holeCoversLocator).toBe(true);
    expect(buildQrGeometry(value, { logoAspect: 1, logoShape: "circle" }).holeCoversLocator).toBe(false);
  });
});

describe("buildQrGeometry — the locator check", () => {
  it("stays quiet on the versions a real value lands on", () => {
    // Every one of these is version 3–40, where the hole covers Data and (from version 7) the central
    // alignment pattern. Alignment is deliberately NOT fatal: the grid always puts one dead centre from
    // version 7 up, so treating it as fatal would warn on 36 of the 40 versions.
    for (const length of [15, 45, 100, 300, 700, 1200]) {
      expect(buildQrGeometry("x".repeat(length), { logoAspect: 1 }).holeCoversLocator).toBe(false);
    }
  });

  it("reports a hole that eats the code's own structure", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    // Measured: at level H a value of ≤7 bytes is version 1 (21 modules) and ≤14 is version 2 (25).
    // At that size the mark covers the finder separators and the format bits — modules a decoder reads
    // BEFORE error correction exists, so no `ecc` recovers them.
    expect(buildQrGeometry("SV-01", { logoAspect: 1 }).holeCoversLocator).toBe(true);
    expect(buildQrGeometry("x".repeat(14), { logoAspect: 1 }).holeCoversLocator).toBe(true);

    // And the version right above it is clean, so the boundary is real rather than incidental.
    expect(buildQrGeometry("x".repeat(15), { logoAspect: 1 }).holeCoversLocator).toBe(false);

    // Reported, never acted on — the geometry is identical with and without the flag.
    expect(buildQrGeometry("SV-01", { logoAspect: 1 }).hole).not.toBeNull();
    expect(warn).not.toHaveBeenCalled(); // the warning is `QrCode`'s, keyed on this flag in an effect
  });
});

describe("buildQrGeometry — the level a mark needs", () => {
  it("DROPS a mark placed on a level that cannot recover it, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    // A mark spends the SAME budget the level buys, and at L (~7%) a centred hole alone exhausts it. The
    // failure is silent — the code renders perfectly and simply does not decode — which is why this one
    // diagnosis is ACTED ON while every other one here is only reported: there is no rendering of the
    // pair that works, so the only choice is which artefact ships, and a dead code is not an option.
    // `QrLogoLimit` makes it a compile error; this is the half that catches a JS caller.
    for (const ecc of ["L", "M"] as const) {
      vi.clearAllMocks();
      const geometry = buildQrGeometry(SHORT, { ecc, logoAspect: 1 });
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(`ecc="${ecc}"`));
      // No hole, no box, no transform — the mark is absent from the DOM, not merely un-drawn.
      expect(geometry.hole).toBeNull();
      expect(geometry.logoBox).toBeNull();
      expect(geometry.logoTransform).toBeNull();
      expect(geometry.budgetExceeded).toBe(false);
      // and what renders is the bare code that level would have rendered on its own
      expect(geometry.path).toBe(buildQrGeometry(SHORT, { ecc }).path);
    }
  });

  it("keeps the mark at Q and H", () => {
    for (const ecc of ["Q", "H"] as const) expect(buildQrGeometry(SHORT, { ecc, logoAspect: 1 }).hole).not.toBeNull();
  });

  it("is silent at Q and H, and silent at every level without a mark", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const ecc of ["Q", "H"] as const) buildQrGeometry(SHORT, { ecc, logoAspect: 1 });
    for (const ecc of ["L", "M", "Q", "H"] as const) buildQrGeometry(SHORT, { ecc });
    expect(warn).not.toHaveBeenCalled();
  });
});
