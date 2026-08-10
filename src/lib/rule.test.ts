import { describe, expect, it } from "vitest";

import {
  RULE_PAINT,
  RULE_PAINT_AFTER,
  RULE_TEXTURE,
  RULE_TONE,
  RULE_WEIGHT,
  RULE_WEIGHT_AFTER,
  ruleBox,
  rulePaint,
  rulePaintAfter,
  type RuleAxis,
  type RuleTexture,
  type RuleTone,
} from "./rule";

const TEXTURES: RuleTexture[] = ["line", "dot", "dashed"];
const AXES: RuleAxis[] = ["y", "x"];
const TONES: RuleTone[] = ["default", "strong"];

const cells = (table: Record<RuleTexture, Record<RuleAxis, string>>) => TEXTURES.flatMap((t) => AXES.map((a) => [`${t}.${a}`, table[t][a]] as const));

describe("rule paint table", () => {
  // The one failure mode a type cannot catch: Tailwind's JIT scans source TEXT, so a class assembled
  // from fragments compiles to nothing at all — silently, with no build error and no styling.
  it.each(cells(RULE_TEXTURE))("RULE_TEXTURE.%s is a complete literal", (_key, value) => {
    expect(value).not.toContain("${");
    expect(value).not.toContain("undefined");
  });

  it.each(cells(RULE_WEIGHT))("RULE_WEIGHT.%s is a complete literal", (_key, value) => {
    expect(value).not.toContain("${");
  });

  // The inheritance invariant. All three properties inherit, so a texture that sets `--rule-size`
  // without its sibling would leak a `dot`'s 5px pitch into every descendant rule.
  it.each(cells(RULE_TEXTURE))("RULE_TEXTURE.%s sets BOTH image and size", (_key, value) => {
    expect(value).toContain("[--rule-image:");
    expect(value).toContain("[--rule-size:");
  });

  it.each(TONES)("RULE_TONE.%s sets the colour property", (tone) => {
    expect(RULE_TONE[tone]).toMatch(/^\[--rule:var\(--color-border-(secondary|strong)\)\]$/);
  });

  // The tones must be DISTINGUISHABLE, which is the one thing a class-string assertion can still
  // prove about them: two members resolving to the same token is a tone axis that ships one weight.
  // `strong` was `border-primary` — one ramp stop off the default, ΔL 5.2 in light, invisible at 1px.
  it("RULE_TONE's two members name two different tokens", () => {
    expect(RULE_TONE.strong).not.toBe(RULE_TONE.default);
  });

  // `border-dotted`/`border-dashed` are banned at hairline weight — 1px squares with 1px gaps read
  // as a fuzzy dash at fractional DPR. Every non-solid texture must be a gradient.
  it.each(cells(RULE_TEXTURE))("RULE_TEXTURE.%s never reaches for a CSS border style", (_key, value) => {
    expect(value).not.toContain("border-dotted");
    expect(value).not.toContain("border-dashed");
  });

  it("draws `line` through the reader's fallback rather than a second copy of the expression", () => {
    // `initial` on a custom property IS the guaranteed-invalid value, so `var(--rule-image, …)`
    // in `@utility rule-y` takes its fallback branch.
    expect(RULE_TEXTURE.line.y).toContain("[--rule-image:initial]");
    expect(RULE_TEXTURE.line.x).toContain("[--rule-image:initial]");
  });

  it("gives dot a per-axis pitch, so a vertical rule dots DOWN and not across", () => {
    expect(RULE_TEXTURE.dot.y).toContain("[--rule-size:5px_3px]");
    expect(RULE_TEXTURE.dot.x).toContain("[--rule-size:3px_5px]");
  });

  // The thin axis of the TILE is 3px against a 2px dot on purpose: an exact fit has nothing to give
  // when the browser snaps the paint rect to device pixels, and it clipped an edge off every dot at
  // DPR 1 / 1.25 / 1.5. Keep the tile and {@link RULE_WEIGHT} equal — a tile taller than its box is
  // clipped from the top, which is worse than what this replaced.
  it("gives the dot tile one spare px over the dot's own 2px diameter", () => {
    expect(RULE_TEXTURE.dot.y).toContain("_1px,transparent_1px)");
    expect(RULE_WEIGHT.dot.y).toBe("h-[3px]");
    expect(RULE_WEIGHT.dot.x).toBe("w-[3px]");
  });

  it("runs the dash along the rule's own axis", () => {
    expect(RULE_TEXTURE.dashed.y).toContain("to_right");
    expect(RULE_TEXTURE.dashed.x).toContain("to_bottom");
  });

  // 3px is the smallest box a 2px dot survives device-pixel snapping in; at 2px it fits exactly and
  // loses an edge, and at 1px it clips back to the banned look.
  it("gives dot a 3px thin axis where line and dashed take a hairline", () => {
    expect(RULE_WEIGHT.dot).toEqual({ y: "h-[3px]", x: "w-[3px]" });
    expect(RULE_WEIGHT.line).toEqual({ y: "h-px", x: "w-px" });
    expect(RULE_WEIGHT.dashed).toEqual({ y: "h-px", x: "w-px" });
  });

  it.each(cells(RULE_WEIGHT))("RULE_WEIGHT_AFTER mirrors RULE_WEIGHT.%s exactly", (key, value) => {
    const [texture, axis] = key.split(".") as [RuleTexture, RuleAxis];
    expect(RULE_WEIGHT_AFTER[texture][axis]).toBe(`after:${value}`);
  });

  it.each(AXES)("RULE_PAINT_AFTER mirrors RULE_PAINT.%s exactly", (axis) => {
    expect(RULE_PAINT_AFTER[axis]).toBe(`after:${RULE_PAINT[axis]}`);
  });
});

describe("rulePaint", () => {
  it("emits reader, texture and tone together — a texture can never ship without a tone", () => {
    for (const texture of TEXTURES) {
      for (const axis of AXES) {
        for (const tone of TONES) {
          const out = rulePaint({ texture, axis, tone });
          expect(out).toContain(RULE_PAINT[axis]);
          expect(out).toContain(RULE_TEXTURE[texture][axis]);
          expect(out).toContain(RULE_TONE[tone]);
        }
      }
    }
  });

  it("defaults to a solid horizontal hairline in the library tone", () => {
    expect(rulePaint()).toBe(`rule-y ${RULE_TEXTURE.line.y} ${RULE_TONE.default}`);
  });

  it("prefixes ONLY the reader in the pseudo form — the setters must inherit in", () => {
    const after = rulePaintAfter({ texture: "dot" });
    expect(after).toContain("after:rule-y");
    expect(after).toContain(RULE_TEXTURE.dot.y);
    expect(after).not.toContain("after:[--rule");
  });
});

/* The weight step. Additive by construction: every pre-existing caller omits `weight`, so the one
 * thing that MUST hold is that omitting it is byte-identical to what shipped. That invariant is what
 * lets a second step exist at all without re-keying the tables 57 call sites read. */
describe("rule weight step", () => {
  it.each(cells(RULE_TEXTURE))("leaves %s byte-identical when no weight is asked for", (key) => {
    const [texture, axis] = key.split(".") as [RuleTexture, RuleAxis];
    expect(rulePaint({ texture, axis })).toBe(rulePaint({ texture, axis, weight: "hairline" }));
    expect(ruleBox(texture, axis)).toBe(ruleBox(texture, axis, "hairline"));
  });

  it("doubles the ink for line and dashed", () => {
    for (const texture of ["line", "dashed"] as const) {
      expect(ruleBox(texture, "y", "hairline")).toBe("h-px");
      expect(ruleBox(texture, "y", "thick")).toBe("h-0.5");
      expect(ruleBox(texture, "x", "thick")).toBe("w-0.5");
    }
  });

  // A dot's ink IS the dot, so `thick` is a bigger dot — 2px → 4px, in a box that keeps its one spare
  // px (3 → 5, not 3 → 6). A 4px dot in a 4px box measured CLIPPED FLAT at DPR 1.
  it("doubles the dot and keeps its spare pixel", () => {
    expect(ruleBox("dot", "y", "hairline")).toBe("h-[3px]");
    expect(ruleBox("dot", "y", "thick")).toBe("h-[5px]");
    expect(ruleBox("dot", "x", "thick")).toBe("w-[5px]");
  });

  // The PITCH doubles with the dot. A 4px dot left on the hairline's 5px stride is 1px of gap — very
  // nearly a solid line, i.e. the texture would stop being a dot rule at exactly the step meant to
  // make it more emphatic.
  it("doubles the dot's pitch, not only its radius", () => {
    expect(rulePaint({ texture: "dot" })).toContain("[--rule-size:5px_3px]");
    expect(rulePaint({ texture: "dot", weight: "thick" })).toContain("[--rule-size:10px_5px]");
    expect(rulePaint({ texture: "dot", weight: "thick" })).toContain("_2px,transparent_2px)");
    expect(rulePaint({ texture: "dot", axis: "x", weight: "thick" })).toContain("[--rule-size:5px_10px]");
  });

  // `line` paints through the reader's solid-fill fallback, which scales to any box height, so the
  // thick step is a box change ONLY — a second gradient here would be a second source to drift.
  it("thickens a line without minting a gradient for it", () => {
    expect(rulePaint({ weight: "thick" })).toContain("[--rule-image:initial]");
    expect(rulePaint({ weight: "thick" })).toBe(rulePaint());
  });

  // The dash scales 2x WITH the box. Left alone, a 3px dash in a 2px box collapses from a 3:1 aspect
  // toward square and reads as a coarse dot rule — the texture stops being a dash.
  it("scales the dash with the box so its aspect ratio survives", () => {
    expect(rulePaint({ texture: "dashed" })).toContain("_0_3px,transparent_3px_6px)");
    expect(rulePaint({ texture: "dashed", weight: "thick" })).toContain("_0_6px,transparent_6px_12px)");
    expect(rulePaint({ texture: "dashed", axis: "x", weight: "thick" })).toContain("to_bottom");
  });

  it("carries the weight into the pseudo form too", () => {
    expect(rulePaintAfter({ texture: "dashed", weight: "thick" })).toContain("_0_6px,transparent_6px_12px)");
    expect(rulePaintAfter({ texture: "dashed", weight: "thick" })).toContain("after:rule-y");
  });

  it("still emits a tone at every weight — the inheritance invariant does not get a hole", () => {
    for (const texture of TEXTURES) {
      expect(rulePaint({ texture, weight: "thick" })).toContain(RULE_TONE.default);
      expect(rulePaint({ texture, weight: "thick", tone: "strong" })).toContain(RULE_TONE.strong);
    }
  });
});
