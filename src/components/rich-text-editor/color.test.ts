/**
 * Colour and highlight, as assertions.
 *
 * The owner's one explicit request for this phase was **"make sure the behaviour is right when
 * style/deco sit on top of each other"**, so the mark-stacking matrix is the bulk of this file and
 * each row is written the way the plan states it: **assert the PAINT, not the markup shape.** A mark
 * nesting order is ProseMirror's to choose and it is not stable, so a test that pinned
 * `<strong><span class="jz-color">` would be testing the serializer rather than the feature — and it
 * would go green on the day the paint broke, because `theme.css` reads the RUN and not the tag (see
 * the `.jz-color *` rule there).
 *
 * Two structural claims are checked here as well, both of which fail SILENTLY if they drift:
 *
 * - **`CODE_EXCLUDES` stays exhaustive.** It is a hand-written list standing in for "every mark
 *   except the two colour ones", so a mark added in a later phase would quietly become legal inside
 *   inline code. The test derives the answer from the built schema instead of trusting the list.
 * - **The stylesheet has a rule for every shipped name.** A name with no `.jz-color--<name>` rule
 *   stores fine, renders fine and paints NOTHING — the same class of silent failure as an undeclared
 *   token, so `theme.css` is read and compared rather than assumed. This is `image.test.ts`'s
 *   `data-width` check applied to the palette.
 */
import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  activeProseColor,
  applyProseColor,
  customProseColors,
  documentProseColors,
  proseColorText,
  PROSE_COLOR_SCAN_LIMIT,
  isProseLiteral,
  CODE_EXCLUDES,
  DEFAULT_RICH_TEXT_COLORS,
  HIGHLIGHT_MARK,
  PROSE_COLOR_LABELS,
  PROSE_COLOR_NAMES,
  proseColorValue,
  proseMarkValue,
  proseName,
  RESERVED_PROSE_NAMES,
  resolveProseColors,
  sameProseColor,
  TEXT_COLOR_MARK,
  type ProseColorValue,
} from "./color";
import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { RICH_TEXT_EDITOR_LABELS } from "./labels";
import { cleanPastedHTML } from "./paste";
import { sanitizeRichText } from "./sanitize";
import { TOOL_REGISTRY } from "./tools";

/** See `image.test.ts` — torn down by the registry, because a `destroy()` on the last line is skipped
 *  whenever an assertion above it throws and an undestroyed view leaves a timer running past teardown. */
const live: Editor[] = [];

function makeEditor(content: string): Editor {
  const editor = new Editor({ extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  return editor;
}

afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
  vi.restoreAllMocks();
});

/** One regex literal, as SOURCE TEXT — how `sanitize.ts` and `color.ts` are compared without either
 *  importing the other (see the row that uses it). */
function readPattern(path: string, name: string): string | undefined {
  const source = readFileSync(path, "utf8");
  const found = new RegExp(`(?:export )?const ${name} = (/.*/[a-z]*);`).exec(source);
  expect(found, `${name} in ${path}`).not.toBeNull();
  return found?.[1];
}

/** Select the whole document, which is what "the user selected the words" means for these tests. */
function selectAll(editor: Editor): Editor {
  editor.commands.selectAll();
  return editor;
}

/** Which marks the FIRST text node carries, as a set of names — the paint, independent of nesting. */
function marksAt(editor: Editor, offset = 1): Set<string> {
  const { doc } = editor.state;
  const names = new Set<string>();
  doc.nodesBetween(offset, offset + 1, (node) => {
    if (node.isText) for (const mark of node.marks) names.add(mark.type.name);
  });
  return names;
}

/** The value a run carries, read off the mark rather than off the class. */
function valueAt(editor: Editor, mark: string, offset = 1): ProseColorValue | null {
  const { doc } = editor.state;
  let found: ProseColorValue | null = null;
  doc.nodesBetween(offset, offset + 1, (node) => {
    if (!node.isText) return;
    for (const m of node.marks) if (m.type.name === mark) found = (m.attrs.color as ProseColorValue | null) ?? null;
  });
  return found;
}

/** …narrowed to the palette NAME, which is what most rows below are about. `null` for a run that has
 *  no colour AND for one carrying a literal — the two are distinguished by `valueAt` where it matters. */
function colorAt(editor: Editor, mark: string, offset = 1): string | null {
  const value = valueAt(editor, mark, offset);
  return value?.kind === "name" ? value.name : null;
}

describe("the class contract", () => {
  it("stores a NAME as a class pair and nothing else — no value reaches the document", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("blue"));
    const html = editor.getHTML();
    expect(html).toContain('class="jz-color jz-color--blue"');
    // The whole point of decision 12: nothing in a stored document is a colour VALUE.
    expect(html).not.toMatch(/#[\da-f]{3,8}\b/i);
    expect(html).not.toContain("style=");
  });

  it("uses a real `<mark>` for a highlight, so a document without our stylesheet still shows one", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, HIGHLIGHT_MARK, proseName("amber"));
    expect(editor.getHTML()).toContain('<mark class="jz-mark jz-mark--amber">');
  });

  it("round-trips its own output through the schema", () => {
    const stored = '<p><span class="jz-color jz-color--green">green</span></p>';
    expect(makeEditor(stored).getHTML()).toBe(stored);
  });

  it("drops a foreign colour, because a value cannot become a name", () => {
    // A `<span class="jz-color">` with no modifier, and a `<font>`-era colour attribute: neither maps
    // onto a palette entry, so neither becomes a mark. See `color.ts` — `getAttrs` answers `false`.
    const editor = makeEditor('<p><span class="jz-color">a</span><span style="color:#ff0000">b</span></p>');
    expect(editor.getHTML()).not.toContain("jz-color--");
    expect(colorAt(editor, TEXT_COLOR_MARK)).toBeNull();
  });

  it("keeps a bare `<mark>` out of the schema rather than painting it an unnamed colour", () => {
    expect(makeEditor("<p><mark>a</mark></p>").getHTML()).not.toContain("<mark");
  });
});

describe("the stacking matrix — assert the paint, not the markup", () => {
  it("colour + highlight coexist on one run; neither resets the other", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("blue"));
    applyProseColor(editor, HIGHLIGHT_MARK, proseName("amber"));
    expect(colorAt(editor, TEXT_COLOR_MARK)).toBe("blue");
    expect(colorAt(editor, HIGHLIGHT_MARK)).toBe("amber");
  });

  it.each(["bold", "italic", "underline", "strike"])("colour is orthogonal to %s", (other) => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    editor.commands.toggleMark(other);
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("red"));
    expect(marksAt(editor)).toEqual(new Set([other, TEXT_COLOR_MARK]));
    expect(colorAt(editor, TEXT_COLOR_MARK)).toBe("red");
  });

  it("colour survives on a LINK, and the href is untouched (decision D)", () => {
    const editor = selectAll(makeEditor('<p><a href="https://example.com">link</a></p>'));
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("green"));
    expect(marksAt(editor)).toEqual(new Set(["link", TEXT_COLOR_MARK]));
    expect(editor.getHTML()).toContain('href="https://example.com"');
  });

  it("colour survives being marked as inline `code` — the reason `CODE_EXCLUDES` exists (decision E)", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("purple"));
    editor.commands.toggleMark("code");
    expect(marksAt(editor)).toEqual(new Set(["code", TEXT_COLOR_MARK]));
  });

  it("…and a colour applies INSIDE a code run, rather than the chip being a live no-op", () => {
    const editor = selectAll(makeEditor("<p><code>fn()</code></p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("purple"));
    expect(colorAt(editor, TEXT_COLOR_MARK)).toBe("purple");
  });

  it("still refuses bold inside code, so the narrowing did not widen anything else", () => {
    const editor = selectAll(makeEditor("<p><code>fn()</code></p>"));
    editor.commands.toggleMark("bold");
    expect(marksAt(editor).has("bold")).toBe(false);
  });

  it("remove-colour removes ONLY its own mark", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    editor.commands.toggleMark("bold");
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("blue"));
    applyProseColor(editor, HIGHLIGHT_MARK, proseName("amber"));
    applyProseColor(editor, TEXT_COLOR_MARK, null);
    // The one row most likely to be written as `unsetAllMarks` by accident.
    expect(marksAt(editor)).toEqual(new Set(["bold", HIGHLIGHT_MARK]));
  });

  it("clear formatting takes both colour marks with everything else", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("blue"));
    applyProseColor(editor, HIGHLIGHT_MARK, proseName("amber"));
    TOOL_REGISTRY.clearFormat.run(editor);
    expect(marksAt(editor).size).toBe(0);
  });

  it("a partial overlap produces three runs, not a nested mess", () => {
    const editor = makeEditor("<p>one two three four</p>");
    // "one two three" then "two three four" — the overlap must take the second colour.
    editor.commands.setTextSelection({ from: 1, to: 14 });
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("red"));
    editor.commands.setTextSelection({ from: 5, to: 19 });
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("blue"));

    const runs: (string | null)[] = [];
    editor.state.doc.descendants((node) => {
      if (!node.isText) return;
      const value = node.marks.find((m) => m.type.name === TEXT_COLOR_MARK)?.attrs.color as ProseColorValue | undefined;
      runs.push(value?.kind === "name" ? value.name : null);
    });
    expect(runs).toEqual(["red", "blue"]);
    // and no run carries two colours at once
    expect(editor.getHTML()).not.toMatch(/jz-color--\w+[^>]*jz-color--/);
  });
});

describe("one range is ONE element — the schema rank the gradients depend on", () => {
  /**
   * The file header says to assert the paint rather than the markup shape, and this block is the one
   * narrow exception it licenses rather than a contradiction of it. What is pinned here is not the
   * nesting ORDER (still ProseMirror's, still not asserted) — it is the element COUNT for a single
   * continuous marked range, and that count IS the paint for the two literal modifiers:
   * `.jz-color--gradient` and `.jz-mark--gradient` both paint with `background-image`, which is per
   * ELEMENT, so a range split into seven elements draws the ramp seven times.
   *
   * That is what shipped: at the default priority both marks ranked below bold/italic (100) and Link
   * (1000) and therefore serialized INNERMOST, so highlighting one ordinary sentence produced
   * `<mark>Some </mark><strong><mark>bold</mark></strong>…` and read as a row of blocks. See
   * `COLOR_MARK_PRIORITY` in `color.ts`.
   */
  const MIXED = '<p>Some <strong>bold</strong> and <em>italic</em> body copy, plus a <a href="https://example.com">link</a>.</p>';

  it("a highlight over bold, italic and a link is ONE `<mark>`, not one per run", () => {
    const editor = selectAll(makeEditor(MIXED));
    applyProseColor(editor, HIGHLIGHT_MARK, proseName("amber"));
    expect(editor.getHTML().match(/<mark\b/g)).toHaveLength(1);
  });

  it("…and so is a text colour over the same line", () => {
    const editor = selectAll(makeEditor(MIXED));
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("blue"));
    expect(editor.getHTML().match(/<span class="jz-color/g)).toHaveLength(1);
  });

  it("keeps the pair's own order — `textColor` outside `highlight`, as it always was", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("blue"));
    applyProseColor(editor, HIGHLIGHT_MARK, proseName("amber"));
    expect(editor.getHTML()).toContain('<span class="jz-color jz-color--blue"><mark class="jz-mark jz-mark--amber">');
  });
});

describe("the active colour", () => {
  it("reads back what was set, and `null` once removed", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    expect(activeProseColor(editor, TEXT_COLOR_MARK)).toBeNull();
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("pink"));
    expect(activeProseColor(editor, TEXT_COLOR_MARK)).toEqual(proseName("pink"));
    applyProseColor(editor, TEXT_COLOR_MARK, null);
    expect(activeProseColor(editor, TEXT_COLOR_MARK)).toBeNull();
  });

  it("answers per mark, so the two grids cannot show each other's tick", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, HIGHLIGHT_MARK, proseName("amber"));
    expect(activeProseColor(editor, HIGHLIGHT_MARK)).toEqual(proseName("amber"));
    expect(activeProseColor(editor, TEXT_COLOR_MARK)).toBeNull();
  });
});

/** What `RichTextEditor` passes into `resolveProseColors` — the label table, read through the
 *  name→key map, so a shipped colour is translated and a caller's slot brings its own word. */
const labelFor = (name: (typeof PROSE_COLOR_NAMES)[number]) => RICH_TEXT_EDITOR_LABELS[PROSE_COLOR_LABELS[name]];

describe("the `colors` prop", () => {
  it("resolves the shipped names to their translatable copy", () => {
    const resolved = resolveProseColors(DEFAULT_RICH_TEXT_COLORS, labelFor);
    expect(resolved).toHaveLength(PROSE_COLOR_NAMES.length);
    expect(resolved[0]).toEqual({ name: "neutral", label: "Grey" });
  });

  it("takes a caller's own slot with its own label", () => {
    expect(resolveProseColors([{ name: "teal", label: "Brand teal" }], labelFor)).toEqual([{ name: "teal", label: "Brand teal" }]);
  });

  it("refuses a name no CSS rule could match, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveProseColors([{ name: "not a name", label: "x" }], labelFor)).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });

  it("drops a duplicate rather than rendering two chips that write the same class", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveProseColors(["blue", "blue"], labelFor)).toHaveLength(1);
    expect(warn).toHaveBeenCalled();
  });
});

describe("the chip's paint", () => {
  it("reads the same role the document does, so a custom colour is written once", () => {
    /* token-ok: the literal IS the assertion — this pins the exact string `theme.css` binds, and going through token() would compare the helper against itself. */
    expect(proseColorValue("blue")).toBe("var(--color-prose-blue)");
    /* token-ok: same — the highlight half. */
    expect(proseMarkValue("blue")).toBe("var(--color-prose-blue-mark)");
    expect(proseColorValue("teal")).toBe("var(--color-prose-teal)");
  });
});

describe("the sanitizer", () => {
  it("keeps our class pair on both elements", () => {
    const stored = '<p><span class="jz-color jz-color--blue">a</span><mark class="jz-mark jz-mark--amber">b</mark></p>';
    expect(sanitizeRichText(stored)).toBe(stored);
  });

  it("drops a class that is not ours, so a document cannot paint itself with the host page's CSS", () => {
    const out = sanitizeRichText('<p><span class="jz-color jz-color--blue bg-red-500">a</span></p>');
    expect(out).toContain("jz-color--blue");
    expect(out).not.toContain("bg-red-500");
  });

  it("drops an inline style, which is why a stored hex is unrepresentable end to end", () => {
    expect(sanitizeRichText('<p><span style="color:#ff0000">a</span></p>')).not.toContain("#ff0000");
  });
});

describe("paste", () => {
  it("keeps OUR classes, so a copy out of the editor and back in survives", () => {
    const out = cleanPastedHTML('<p><span class="jz-color jz-color--blue">a</span></p>');
    expect(out).toContain("jz-color--blue");
  });

  it("still drops an inbound colour VALUE — no nearest-name mapping, deliberately", () => {
    const out = cleanPastedHTML('<p><span style="color:#ff0000">a</span></p>');
    expect(out).not.toContain("#ff0000");
    expect(out).not.toContain("jz-color");
  });

  it("keeps a code block's language alongside them", () => {
    expect(cleanPastedHTML('<pre><code class="language-ts">a</code></pre>')).toContain("language-ts");
  });
});

describe("the invariants a later phase would break silently", () => {
  it("`CODE_EXCLUDES` is every mark in the schema except the two colour ones", () => {
    const editor = makeEditor("<p>x</p>");
    const all = Object.keys(editor.schema.marks);
    const expected = all.filter((name) => name !== TEXT_COLOR_MARK && name !== HIGHLIGHT_MARK);
    // Compared as SETS: the list is ordered for a reader and the schema's order is Tiptap's, so an
    // order assertion would fail on a reshuffle that changes nothing. The length check is what keeps
    // the set comparison honest about a duplicate.
    expect(new Set(CODE_EXCLUDES)).toEqual(new Set(expected));
    expect(CODE_EXCLUDES).toHaveLength(expected.length);
  });

  it("`theme.css` has a rule for every shipped name, on both halves of the palette", () => {
    const css = readFileSync("src/styles/theme.css", "utf8");
    for (const name of PROSE_COLOR_NAMES) {
      expect(css, `.jz-color--${name}`).toContain(`.jz-color--${name}`);
      expect(css, `.jz-mark--${name}`).toContain(`.jz-mark--${name}`);
      expect(css, `--color-prose-${name}`).toContain(`--color-prose-${name}:`);
      expect(css, `--color-prose-${name}-mark`).toContain(`--color-prose-${name}-mark:`);
    }
  });

  it("both tools are popovers with no slash entry — a colour needs a run to apply to", () => {
    for (const id of [TEXT_COLOR_MARK, HIGHLIGHT_MARK] as const) {
      expect(TOOL_REGISTRY[id].kind).toBe("popover");
      expect(TOOL_REGISTRY[id].slash).toBeUndefined();
    }
  });
});

/**
 * The 2026-08-16 hybrid — a run may now carry a VALUE as well as a name.
 *
 * Every row here is written against the same rule the block above states: the class is the
 * discriminator and the style carries only a value. What is asserted is that the two halves stay
 * separable — a literal never becomes a name, a name never grows a style, and a FORGED literal is
 * refused at both boundaries (the schema and the sanitizer) rather than at one.
 */
describe("a custom colour", () => {
  it("stores its value on a custom property, under a reserved modifier", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, { kind: "solid", color: "#175cd3" });
    // The declaration that PAINTS still lives in `jz-prose`; the style supplies its value only.
    expect(editor.getHTML()).toContain('<span class="jz-color jz-color--custom" style="--jz-color: #175cd3;">');
  });

  it("stores a gradient on its own property, so the two cannot be read as one another", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, { kind: "gradient", gradient: "linear-gradient(90deg, #ff0000 0%, #0000ff 100%)" });
    const html = editor.getHTML();
    expect(html).toContain("jz-color--gradient");
    expect(html).toContain("--jz-color-gradient: linear-gradient(90deg, #ff0000 0%, #0000ff 100%)");
  });

  it("highlights with a value too, on the mark's own property", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, HIGHLIGHT_MARK, { kind: "solid", color: "rgba(255, 0, 0, 0.25)" });
    expect(editor.getHTML()).toContain('<mark class="jz-mark jz-mark--custom" style="--jz-mark: rgba(255, 0, 0, 0.25);">');
  });

  it.each([
    ['<p><span class="jz-color jz-color--custom" style="--jz-color: #175cd3;">a</span></p>', { kind: "solid", color: "#175cd3" }],
    [
      '<p><span class="jz-color jz-color--gradient" style="--jz-color-gradient: linear-gradient(90deg, #ff0000 0%, #0000ff 100%);">a</span></p>',
      { kind: "gradient", gradient: "linear-gradient(90deg, #ff0000 0%, #0000ff 100%)" },
    ],
  ])("round-trips %s through the schema", (stored, value) => {
    const editor = makeEditor(stored);
    expect(valueAt(editor, TEXT_COLOR_MARK)).toEqual(value);
    expect(editor.getHTML()).toBe(stored);
  });

  it("is not a name, and a name is not a value — the tick and the storage both depend on it", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, { kind: "solid", color: "#175cd3" });
    expect(colorAt(editor, TEXT_COLOR_MARK)).toBeNull();
    expect(sameProseColor(valueAt(editor, TEXT_COLOR_MARK), proseName("blue"))).toBe(false);
  });

  it("takes a colour off the caret and puts it back, which is what the picker seeds from", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, { kind: "solid", color: "#175CD3" });
    expect(activeProseColor(editor, TEXT_COLOR_MARK)).toEqual({ kind: "solid", color: "#175CD3" });
    // Case is the picker's, not the document's — a hex is one colour however it is spelled.
    expect(sameProseColor(activeProseColor(editor, TEXT_COLOR_MARK), { kind: "solid", color: "#175cd3" })).toBe(true);
  });

  it.each(["url(https://evil.test/x.png)", "red; position: fixed", "expression(alert(1))", "var(--anything)"])(
    "refuses %s on the way in, so a forged document cannot smuggle a declaration",
    (forged) => {
      const editor = makeEditor(`<p><span class="jz-color jz-color--custom" style="--jz-color: ${forged}">a</span></p>`);
      // No mark at all: the modifier says "literal" and the literal is not one, so there is no colour.
      expect(valueAt(editor, TEXT_COLOR_MARK)).toBeNull();
      expect(editor.getHTML()).not.toContain("jz-color");
    }
  );

  it("refuses a gradient carrying a url(), which the character class alone would admit", () => {
    expect(isProseLiteral("linear-gradient(90deg, url(a.png), #fff)", "gradient")).toBe(false);
    expect(isProseLiteral("linear-gradient(90deg, #ff0000 0%, #0000ff 100%)", "gradient")).toBe(true);
  });

  it("refuses a modifier with no value, rather than storing a colour nobody can see or remove", () => {
    const editor = makeEditor('<p><span class="jz-color jz-color--custom">a</span></p>');
    expect(valueAt(editor, TEXT_COLOR_MARK)).toBeNull();
  });
});

describe("the reserved modifiers", () => {
  it.each(["custom", "gradient"])("refuses a `colors` slot named %s — the class is the discriminator", (name) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveProseColors([{ name, label: "x" }], labelFor)).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });

  it("is the set `color.ts` actually branches on, not a second list", () => {
    expect([...RESERVED_PROSE_NAMES]).toEqual(["custom", "gradient"]);
  });
});

describe("the sanitizer, on the hybrid", () => {
  it("keeps a custom colour and a gradient, on both elements", () => {
    const stored =
      '<p><span class="jz-color jz-color--custom" style="--jz-color:#175cd3">a</span>' +
      '<mark class="jz-mark jz-mark--gradient" style="--jz-mark-gradient:linear-gradient(90deg, #ff0000 0%, #0000ff 100%)">b</mark></p>';
    const out = sanitizeRichText(stored);
    expect(out).toContain("--jz-color:#175cd3");
    expect(out).toContain("--jz-mark-gradient:linear-gradient(90deg, #ff0000 0%, #0000ff 100%)");
  });

  it.each([
    ["color:#ff0000", "a real property, which would beat every rule in the sheet"],
    ["--jz-color:url(https://evil.test/x.png)", "an absolute URL"],
    ["--jz-color:url(x.png)", "a relative one, which the character class alone admits"],
    ["--jz-color-gradient:linear-gradient(90deg, url(x.png), #fff)", "a URL nested inside a legal gradient"],
    ["position:fixed", "a property that is not a colour at all"],
  ])("drops %s (%s)", (declaration) => {
    const out = sanitizeRichText(`<p><span class="jz-color jz-color--custom" style="${declaration}">a</span></p>`);
    expect(out).not.toContain("url(");
    expect(out).not.toContain("position");
    expect(out).not.toMatch(/(^|[;"\s])color:/);
  });

  it("repeats `color.ts`'s two grammars VERBATIM — the duplication is deliberate, the drift is not", () => {
    // Two processes, one grammar: a document reaches `<RichTextContent>` without passing through the
    // editor, so the sanitizer cannot import the schema's copy. What it CAN do is fail when they part.
    for (const name of ["CSS_COLOR", "CSS_GRADIENT"]) {
      expect(readPattern("src/components/rich-text-editor/sanitize.ts", name)).toBe(readPattern("src/components/rich-text-editor/color.ts", name));
    }
  });
});

describe("paste, on the hybrid", () => {
  it("keeps a custom value on OUR element, so a copy out and back in survives", () => {
    const out = cleanPastedHTML('<p><span class="jz-color jz-color--custom" style="--jz-color: #175cd3;">a</span></p>');
    expect(out).toContain("--jz-color: #175cd3");
    expect(out).toContain("jz-color--custom");
  });

  it("keeps a gradient the same way", () => {
    const html = '<p><span class="jz-color jz-color--gradient" style="--jz-color-gradient: linear-gradient(90deg, #ff0000 0%, #0000ff 100%);">a</span></p>';
    expect(cleanPastedHTML(html)).toContain("--jz-color-gradient: linear-gradient(90deg, #ff0000 0%, #0000ff 100%)");
  });

  it("still drops a foreign one — the class is what licenses the style, and Word has no class", () => {
    const out = cleanPastedHTML('<p><span style="--jz-color: #ff0000">a</span></p>');
    expect(out).not.toContain("--jz-color");
  });
});

describe("the stylesheet, on the hybrid", () => {
  it("paints a gradient run through background-clip, and a custom one through the existing rule", () => {
    const css = readFileSync("src/styles/theme.css", "utf8");
    expect(css).toContain(".jz-color--gradient");
    expect(css).toContain("background-clip: text");
    expect(css).toContain(".jz-mark--gradient");
    // `custom` deliberately has NO rule: the inline `--jz-color` feeds `color: var(--jz-color)`, which
    // is what keeps every decision written on that rule (the `.jz-color *` arm, code, links) intact.
    expect(css).not.toContain(".jz-color--custom");
  });
});

describe("a literal, applied", () => {
  it("stores the reserved modifier and the custom property — the same command path as a name", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, { kind: "solid", color: "#dd2590" });
    expect(activeProseColor(editor, TEXT_COLOR_MARK)).toEqual({ kind: "solid", color: "#dd2590" });
    const html = editor.getHTML();
    expect(html).toContain('class="jz-color jz-color--custom"');
    expect(html).toContain("--jz-color: #dd2590;");
  });

  it("a gradient takes the other reserved name and the other property", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    const gradient = "linear-gradient(90deg, #7f56d9 0%, #dd2590 100%)";
    applyProseColor(editor, TEXT_COLOR_MARK, { kind: "gradient", gradient });
    const html = editor.getHTML();
    expect(html).toContain('class="jz-color jz-color--gradient"');
    expect(html).toContain(`--jz-color-gradient: ${gradient};`);
  });

  it("replaces a literal with a name, so the two storage forms cannot stack on one run", () => {
    const editor = selectAll(makeEditor("<p>hello</p>"));
    applyProseColor(editor, TEXT_COLOR_MARK, { kind: "solid", color: "#dd2590" });
    applyProseColor(editor, TEXT_COLOR_MARK, proseName("blue"));
    const html = editor.getHTML();
    expect(html).toContain("jz-color--blue");
    expect(html).not.toContain("--jz-color:");
    expect(html).not.toContain("jz-color--custom");
  });
});

describe("the colours a document already carries", () => {
  it("reports each distinct one once, in document order", () => {
    const editor = makeEditor(
      '<p><span class="jz-color jz-color--custom" style="--jz-color: #dd2590;">a</span>' +
        '<span class="jz-color jz-color--blue">b</span>' +
        '<span class="jz-color jz-color--custom" style="--jz-color: #dd2590;">c</span></p>'
    );
    expect(documentProseColors(editor, { kind: "mark", mark: TEXT_COLOR_MARK })).toEqual([{ kind: "solid", color: "#dd2590" }, proseName("blue")]);
  });

  it("answers per mark, so a highlight is not a text colour", () => {
    const editor = makeEditor('<p><mark class="jz-mark jz-mark--amber">a</mark><span class="jz-color jz-color--red">b</span></p>');
    expect(documentProseColors(editor, { kind: "mark", mark: HIGHLIGHT_MARK })).toEqual([proseName("amber")]);
    expect(documentProseColors(editor, { kind: "mark", mark: TEXT_COLOR_MARK })).toEqual([proseName("red")]);
  });

  it("reads a NODE attribute too — that is what the divider surface needs", () => {
    const editor = makeEditor('<hr class="jz-color jz-color--green" /><p>after</p>');
    expect(documentProseColors(editor, { kind: "node", nodes: ["horizontalRule"], attribute: "color" })).toEqual([proseName("green")]);
  });

  it("stops at the cap rather than handing a popover a pasted document's whole palette", () => {
    const runs = Array.from({ length: PROSE_COLOR_SCAN_LIMIT + 6 }, (_, i) => {
      const hex = `#${(i + 1).toString(16).padStart(6, "0")}`;
      return `<span class="jz-color jz-color--custom" style="--jz-color: ${hex};">${i}</span>`;
    }).join("");
    const found = documentProseColors(makeEditor(`<p>${runs}</p>`), { kind: "mark", mark: TEXT_COLOR_MARK });
    expect(found).toHaveLength(PROSE_COLOR_SCAN_LIMIT);
    // Document order, so the cap keeps the colours a reader met FIRST.
    expect(found[0]).toEqual({ kind: "solid", color: "#000001" });
  });
});

describe("the Custom group", () => {
  const palette = [{ name: "blue", label: "Blue" }];

  it("merges session, caller and document — in that order, deduped", () => {
    expect(
      customProseColors({
        session: [{ kind: "solid", color: "#111111" }],
        saved: [{ kind: "solid", color: "#222222" }],
        content: [
          { kind: "solid", color: "#111111" },
          { kind: "solid", color: "#333333" },
        ],
        palette,
        gradients: true,
      })
    ).toEqual([
      { kind: "solid", color: "#111111" },
      { kind: "solid", color: "#222222" },
      { kind: "solid", color: "#333333" },
    ]);
  });

  it("drops a name the palette already shows, and keeps one it does not", () => {
    expect(customProseColors({ session: [], saved: [proseName("blue"), proseName("teal")], content: [], palette, gradients: true })).toEqual([
      proseName("teal"),
    ]);
  });

  it("drops a gradient where the surface cannot paint one", () => {
    const ramp = { kind: "gradient", gradient: "linear-gradient(90deg, #ff0000 0%, #0000ff 100%)" } as const;
    expect(customProseColors({ session: [], saved: [ramp], content: [], palette, gradients: true })).toEqual([ramp]);
    // The rule: its texture IS a `background-image`, so a gradient chip there would store a colour
    // the stylesheet can never paint.
    expect(customProseColors({ session: [], saved: [ramp], content: [], palette, gradients: false })).toEqual([]);
  });
});

describe("what a nameless chip announces", () => {
  it("is the literal itself — a display string, which is what a label ctx may carry", () => {
    expect(proseColorText({ kind: "solid", color: "#175cd3" })).toBe("#175cd3");
    expect(proseColorText(proseName("teal"))).toBe("teal");
    expect(proseColorText({ kind: "gradient", gradient: "linear-gradient(90deg, #f00 0%, #00f 100%)" })).toContain("linear-gradient");
  });
});
