// src/lib/rule.ts
var RULE_TEXTURES = ["line", "dashed", "dot"];
var RULE_TEXTURE = {
  line: {
    y: "[--rule-image:initial] [--rule-size:auto]",
    x: "[--rule-image:initial] [--rule-size:auto]"
  },
  dot: {
    y: "[--rule-image:radial-gradient(circle,var(--rule,var(--color-border-secondary))_1px,transparent_1px)] [--rule-size:5px_3px]",
    x: "[--rule-image:radial-gradient(circle,var(--rule,var(--color-border-secondary))_1px,transparent_1px)] [--rule-size:3px_5px]"
  },
  dashed: {
    y: "[--rule-image:repeating-linear-gradient(to_right,var(--rule,var(--color-border-secondary))_0_3px,transparent_3px_6px)] [--rule-size:auto]",
    x: "[--rule-image:repeating-linear-gradient(to_bottom,var(--rule,var(--color-border-secondary))_0_3px,transparent_3px_6px)] [--rule-size:auto]"
  }
};
var RULE_TONE = {
  default: "[--rule:var(--color-border-secondary)]",
  strong: "[--rule:var(--color-border-strong)]"
};
var RULE_PAINT = { y: "rule-y", x: "rule-x" };
var RULE_PAINT_AFTER = { y: "after:rule-y", x: "after:rule-x" };
var RULE_WEIGHT = {
  line: { y: "h-px", x: "w-px" },
  dot: { y: "h-[3px]", x: "w-[3px]" },
  dashed: { y: "h-px", x: "w-px" }
};
var RULE_WEIGHT_AFTER = {
  line: { y: "after:h-px", x: "after:w-px" },
  dot: { y: "after:h-[3px]", x: "after:w-[3px]" },
  dashed: { y: "after:h-px", x: "after:w-px" }
};
var RULE_WEIGHTS = ["hairline", "thick"];
var RULE_WEIGHT_THICK = {
  line: { y: "h-0.5", x: "w-0.5" },
  dot: { y: "h-[5px]", x: "w-[5px]" },
  dashed: { y: "h-0.5", x: "w-0.5" }
};
var RULE_TEXTURE_THICK = {
  dot: {
    y: "[--rule-image:radial-gradient(circle,var(--rule,var(--color-border-secondary))_2px,transparent_2px)] [--rule-size:10px_5px]",
    x: "[--rule-image:radial-gradient(circle,var(--rule,var(--color-border-secondary))_2px,transparent_2px)] [--rule-size:5px_10px]"
  },
  dashed: {
    y: "[--rule-image:repeating-linear-gradient(to_right,var(--rule,var(--color-border-secondary))_0_6px,transparent_6px_12px)] [--rule-size:auto]",
    x: "[--rule-image:repeating-linear-gradient(to_bottom,var(--rule,var(--color-border-secondary))_0_6px,transparent_6px_12px)] [--rule-size:auto]"
  }
};
function ruleBox(texture, axis, weight = "hairline") {
  return (weight === "thick" ? RULE_WEIGHT_THICK : RULE_WEIGHT)[texture][axis];
}
function rulePaint({ texture = "line", axis = "y", tone = "default", weight = "hairline" } = {}) {
  return `${RULE_PAINT[axis]} ${ruleTexture(texture, axis, weight)} ${RULE_TONE[tone]}`;
}
function ruleTexture(texture, axis, weight) {
  if (weight === "thick") return RULE_TEXTURE_THICK[texture]?.[axis] ?? RULE_TEXTURE[texture][axis];
  return RULE_TEXTURE[texture][axis];
}
function rulePaintAfter({ texture = "line", axis = "y", tone = "default", weight = "hairline" } = {}) {
  return `${RULE_PAINT_AFTER[axis]} ${ruleTexture(texture, axis, weight)} ${RULE_TONE[tone]}`;
}
var EDGE_AXIS = { top: "y", bottom: "y", left: "x", right: "x" };
var EDGE_BORDER = {
  top: "border-t",
  bottom: "border-b",
  left: "border-l",
  right: "border-r"
};
var EDGE_SPAN = {
  top: "after:inset-x-0",
  bottom: "after:inset-x-0",
  left: "after:inset-y-0",
  right: "after:inset-y-0"
};
var EDGE_OFFSET = {
  line: { top: "after:-top-px", bottom: "after:-bottom-px", left: "after:-left-px", right: "after:-right-px" },
  dot: { top: "after:-top-[2px]", bottom: "after:-bottom-[2px]", left: "after:-left-[2px]", right: "after:-right-[2px]" },
  dashed: { top: "after:-top-px", bottom: "after:-bottom-px", left: "after:-left-px", right: "after:-right-px" }
};
function ruleEdge(texture, edge, tone = "default") {
  if (texture === "none") return "";
  const offset = EDGE_OFFSET[texture];
  if (!offset) return "";
  const axis = EDGE_AXIS[edge];
  return [
    // `relative` so the pseudo positions against THIS box, not some distant ancestor.
    "relative",
    EDGE_BORDER[edge],
    "border-transparent",
    "after:pointer-events-none after:absolute",
    EDGE_SPAN[edge],
    offset[edge],
    RULE_WEIGHT_AFTER[texture][axis],
    rulePaintAfter({ texture, axis, tone })
  ].join(" ");
}

export { RULE_PAINT, RULE_TEXTURE, RULE_TEXTURES, RULE_TONE, RULE_WEIGHT, RULE_WEIGHTS, ruleBox, ruleEdge, rulePaint };
//# sourceMappingURL=chunk-EVINS473.js.map
//# sourceMappingURL=chunk-EVINS473.js.map