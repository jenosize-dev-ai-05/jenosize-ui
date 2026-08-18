import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it } from "vitest";

import { ruleBox, rulePaint, RULE_TEXTURES, RULE_WEIGHTS, type RuleTexture, type RuleWeight } from "../../lib/rule";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import {
  HR_RESTING,
  HR_TEXTURE_LABELS,
  parseHrColor,
  parseHrTexture,
  parseHrWeight,
  readHrTexture,
  readHrWeight,
  STORED_HR_TEXTURES,
  STORED_HR_WEIGHTS,
} from "./hr";
import { RICH_TEXT_EDITOR_LABELS } from "./labels";
import { sanitizeRichText } from "./sanitize";

/* ── the closed sets ──────────────────────────────────────────────────────────────────────────── */

describe("the stored vocabulary", () => {
  it("is the HOUSE vocabulary minus each axis's resting state", () => {
    // Derived rather than hand-listed, so a fourth texture added to `src/lib/rule.ts` reaches a
    // document instead of silently staying unreachable from the editor.
    expect(STORED_HR_TEXTURES).toEqual(RULE_TEXTURES.filter((texture) => texture !== HR_RESTING.texture));
    expect(STORED_HR_WEIGHTS).toEqual(RULE_WEIGHTS.filter((weight) => weight !== HR_RESTING.weight));
  });

  it("names every texture, so a new member cannot ship with an empty tooltip", () => {
    for (const texture of RULE_TEXTURES) expect(RICH_TEXT_EDITOR_LABELS[HR_TEXTURE_LABELS[texture]]).toBeTruthy();
  });
});

/* ── the paint, against the stylesheet ────────────────────────────────────────────────────────── */

/**
 * The declarations of one `& :where(<selector>)` block inside `@utility jz-prose`.
 *
 * Read from the file rather than trusted, for the reason `image.test.ts` reads it: `src/lib/rule.ts`
 * is a table of Tailwind CLASS strings and `jz-prose` is CSS, so the paint cannot be imported there
 * and has to be retyped — exactly as `sanitize.ts` retypes `color.ts`'s `CSS_COLOR`. Retyped and
 * unchecked is drift; retyped and compared as source text is a duplication that cannot rot.
 */
function block(selector: string): string {
  const css = readFileSync("src/styles/theme.css", "utf8");
  const escaped = selector.replaceAll(/[.[\]"^$|?*+()\\]/g, String.raw`\$&`);
  const match = new RegExp(String.raw`&\s*:where\(${escaped}\)\s*\{([^}]*)\}`).exec(css);
  if (match === null) throw new Error(`no jz-prose rule for \`${selector}\``);
  return match[1] ?? "";
}

/** Both spellings, reduced to the one thing that has to agree. Tailwind's arbitrary-property syntax
 *  writes a space as `_` and omits the space after a comma; CSS does neither. Neither difference is a
 *  difference in the PAINT, and stripping both is what lets the two be compared at all. */
const normalize = (value: string) => value.replaceAll(/[\s_]/g, "");

/** The `--rule-image` a texture paints at a weight, taken from the house table via its public reader
 *  so the test cannot drift from `rulePaint`'s own idea of a cell. */
function houseImage(texture: RuleTexture, weight: RuleWeight): string {
  const match = /\[--rule-image:(.*?)]\s/.exec(`${rulePaint({ texture, weight })} `);
  return normalize(match?.[1] ?? "");
}

/** The same, read out of the stylesheet. */
function sheetImage(selector: string): string {
  const match = /--rule-image:([^;]*);/.exec(block(selector));
  return normalize(match?.[1] ?? "");
}

describe("jz-prose paints the house rule vocabulary", () => {
  it("sets all three custom properties on the base rule", () => {
    // The inheritance invariant: `--rule-image` / `--rule-size` / `--rule` travel together, because a
    // half-set leaks into descendants. An `<hr>` has none to leak into, but the block is copyable.
    const base = block("hr");
    expect(base).toContain("--rule-image:");
    expect(base).toContain("--rule-size:");
    expect(base).toContain("--rule:");
  });

  it.each(STORED_HR_TEXTURES)("paints `%s` with the house gradient", (texture) => {
    expect(sheetImage(`hr[data-texture="${texture}"]`)).toBe(houseImage(texture, "hairline"));
  });

  it.each(STORED_HR_TEXTURES)("paints `%s` at the thick step with the house gradient", (texture) => {
    expect(sheetImage(`hr[data-weight="thick"][data-texture="${texture}"]`)).toBe(houseImage(texture, "thick"));
  });

  /**
   * The geometry, which is measured rather than chosen.
   *
   * `RULE_WEIGHT` in `src/lib/rule.ts` records why a dot needs ONE SPARE PIXEL on its thin axis: at an
   * exact fit the browser's device-pixel snapping shaves an edge off every dot at DPR 1, 1.25 and 1.5
   * and is correct only at DPR 2 — which is how the bug survived review on a retina display once
   * already. A sheet that painted a dot in the base 1px box would re-ship exactly that.
   */
  it("gives each texture and weight the box its own table specifies", () => {
    expect(block("hr")).toContain(ruleBox("line", "y"));
    expect(block(`hr[data-texture="dot"]`)).toContain(ruleBox("dot", "y"));
    expect(block(`hr[data-weight="thick"]`)).toContain(ruleBox("line", "y", "thick"));
    expect(block(`hr[data-weight="thick"][data-texture="dot"]`)).toContain(ruleBox("dot", "y", "thick"));
  });

  it("hands a coloured rule's `--rule` to the document's own colour cascade", () => {
    // One declaration is the whole colour feature: no second storage, no `data-color`, and a NAME
    // therefore repaints for dark exactly as a coloured run does.
    expect(normalize(block("hr.jz-color"))).toBe(normalize("--rule: var(--jz-color);"));
  });

  it("has no thick cell for `line`, because it paints through the reader's solid fallback", () => {
    // Not an omission — a solid fill scales to any box height, so the box alone is the whole change.
    // Asserted so that adding a redundant cell is a decision rather than an accident.
    expect(() => block(`hr[data-weight="thick"][data-texture="line"]`)).toThrow();
  });
});

/* ── reading and parsing ──────────────────────────────────────────────────────────────────────── */

describe("reading attributes", () => {
  it("resolves absence to the resting state", () => {
    expect(readHrTexture({})).toBe(HR_RESTING.texture);
    expect(readHrWeight({})).toBe(HR_RESTING.weight);
  });

  it("reports an unknown value as the resting state, because that is what it paints", () => {
    expect(readHrTexture({ texture: "wavy" })).toBe("line");
    expect(readHrWeight({ weight: "heavy" })).toBe("hairline");
  });

  it("reads either spelling — the attribute or the schema key", () => {
    expect(readHrTexture({ "data-texture": "dot" })).toBe("dot");
    expect(readHrWeight({ "data-weight": "thick" })).toBe("thick");
  });
});

describe("parsing a document", () => {
  it("stores a resting value as ABSENCE, never as a stamped default", () => {
    // A `data-texture="line"` in every document would move every stored `value` and every baseline.
    expect(parseHrTexture("line")).toBeNull();
    expect(parseHrTexture(null)).toBeNull();
    expect(parseHrWeight("hairline")).toBeNull();
    expect(parseHrWeight(null)).toBeNull();
  });

  it("normalises an out-of-set value in rather than round-tripping it", () => {
    // A foreign document's `data-texture="wavy"` would otherwise survive and paint nothing at all.
    expect(parseHrTexture("wavy")).toBeNull();
    expect(parseHrWeight("900")).toBeNull();
  });

  it.each(STORED_HR_TEXTURES)("keeps `%s`", (texture) => {
    expect(parseHrTexture(texture)).toBe(texture);
  });
});

/** One element from a source string — the shape a stored document arrives in. */
function element(html: string): HTMLElement {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host.firstElementChild as HTMLElement;
}

describe("parsing a rule's colour", () => {
  it("reads a palette name through the document's own colour parser", () => {
    expect(parseHrColor(element(`<hr class="jz-color jz-color--blue">`))).toEqual({ kind: "name", name: "blue" });
  });

  it("reads a custom literal off the same custom property a coloured run uses", () => {
    expect(parseHrColor(element(`<hr class="jz-color jz-color--custom" style="--jz-color:#175cd3">`))).toEqual({
      kind: "solid",
      color: "#175cd3",
    });
  });

  it("refuses a GRADIENT, because on a rule that channel is the texture", () => {
    // `background-image` cannot carry both, so a stored gradient could never render — dropped to
    // absence here and refused again by `sanitize.ts`, which runs in a different process.
    const html = `<hr class="jz-color jz-color--gradient" style="--jz-color-gradient:linear-gradient(90deg,#fff,#000)">`;
    expect(parseHrColor(element(html))).toBeNull();
  });

  it("is null for a rule that carries no colour of ours", () => {
    expect(parseHrColor(element(`<hr>`))).toBeNull();
    expect(parseHrColor(element(`<hr style="color:#f00">`))).toBeNull();
  });
});

/* ── the sanitizer, which is the OTHER boundary ───────────────────────────────────────────────── */

describe("the sanitizer", () => {
  it("keeps a divider's two layout attributes", () => {
    const stored = '<hr data-texture="dot" data-weight="thick">';
    expect(sanitizeRichText(stored)).toContain('data-texture="dot"');
    expect(sanitizeRichText(stored)).toContain('data-weight="thick"');
  });

  it("keeps a named colour, so a rule repaints for dark like every coloured run", () => {
    const out = sanitizeRichText('<hr class="jz-color jz-color--blue">');
    expect(out).toContain("jz-color--blue");
  });

  it("keeps a custom literal on the same custom property a coloured run uses", () => {
    const out = sanitizeRichText('<hr class="jz-color jz-color--custom" style="--jz-color:#175cd3">');
    expect(out).toContain("--jz-color:#175cd3");
  });

  it("refuses a GRADIENT class on a rule, where `span` and `mark` keep theirs", () => {
    // Stated at BOTH boundaries deliberately: `hr.ts` refuses it at parse time and this refuses it at
    // write time, and the two run in different processes — a document reaches `<RichTextContent>`
    // without ever passing through the editor.
    const out = sanitizeRichText('<hr class="jz-color jz-color--gradient" style="--jz-color-gradient:linear-gradient(90deg,#fff,#000)">');
    expect(out).not.toContain("gradient");
  });

  it.each([
    ["color:#ff0000", "a real property, which would beat every rule in the sheet"],
    ["--jz-color:url(x.png)", "a relative URL the character class alone admits"],
    ["position:fixed", "a property that could lift the rule out of the document"],
  ])("drops `%s` — %s", (style) => {
    expect(sanitizeRichText(`<hr style="${style}">`)).not.toContain(style.split(":", 2)[1]);
  });
});

/* ── the schema, round-tripped ────────────────────────────────────────────────────────────────── */

/** See `image.test.ts` — torn down by the registry, because a `destroy()` on the last line is skipped
 *  whenever an assertion above it throws, and an undestroyed view leaves a timer running past
 *  teardown. */
const live: Editor[] = [];

afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
});

function makeEditor(content: string): Editor {
  const editor = new Editor({ extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  return editor;
}

describe("the schema", () => {
  it("leaves a plain divider byte-identical — no stamped defaults", () => {
    // The whole reason absence is the resting state: a `data-texture="line"` on every rule in every
    // document would move every stored `value` and every pixel baseline for no visible change.
    expect(makeEditor("<p>a</p><hr><p>b</p>").getHTML()).toBe("<p>a</p><hr><p>b</p>");
  });

  it.each(STORED_HR_TEXTURES)("round-trips `data-texture=%s`", (texture) => {
    const html = `<p>a</p><hr data-texture="${texture}">`;
    expect(makeEditor(html).getHTML()).toContain(`data-texture="${texture}"`);
  });

  it("round-trips the thick step", () => {
    expect(makeEditor(`<hr data-weight="thick">`).getHTML()).toContain(`data-weight="thick"`);
  });

  it("round-trips a named colour as the class pair a coloured run uses", () => {
    const out = makeEditor(`<hr class="jz-color jz-color--blue">`).getHTML();
    expect(out).toContain("jz-color");
    expect(out).toContain("jz-color--blue");
  });

  it("normalises an out-of-set value on the way IN rather than storing it", () => {
    // A foreign document's `data-texture="wavy"` would otherwise survive and paint nothing.
    expect(makeEditor(`<hr data-texture="wavy" data-weight="900">`).getHTML()).toBe("<hr>");
  });

  it("drops a gradient rather than storing a colour the sheet can never paint", () => {
    const html = `<hr class="jz-color jz-color--gradient" style="--jz-color-gradient:linear-gradient(90deg,#fff,#000)">`;
    expect(makeEditor(html).getHTML()).toBe("<hr>");
  });
});
