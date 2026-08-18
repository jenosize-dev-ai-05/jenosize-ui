/**
 * The image layout vocabulary, as assertions.
 *
 * **What is here is everything jsdom can honestly reach**, and the boundary is sharp: every rect read
 * returns zeros there, so the GESTURE — a grip following the pointer, a snap the eye can see, one
 * undo per drag — is a browser-matrix row and not a test. What IS testable is the whole domain half:
 * the snap and its clamp, the parse/render round-trip through the real schema, which edge wears the
 * grip, the keyboard step, and the sanitizer's treatment of the two attributes.
 *
 * The last case is the one that would have caught the original design mistake: `theme.css` enumerates
 * the widths it can paint, and a step added here without a rule there is a value that silently does
 * nothing. So the stylesheet is read and compared rather than trusted.
 */
import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it } from "vitest";

import { Editor, NodeSelection } from "./engine";
import { buildExtensions } from "./extensions";
import {
  applyImageAlign,
  applyImageWidth,
  IMAGE_WIDTH_MAX,
  IMAGE_WIDTH_MIN,
  imageWidthFloor,
  IMAGE_WIDTH_STEP,
  IMAGE_WIDTHS,
  parseImageAlign,
  parseImageWidth,
  readImageAlign,
  readImageWidth,
  resizeEdges,
  selectedImage,
  snapImageWidth,
  stepImageWidth,
  widthFromDrag,
} from "./image";
import { sanitizeRichText } from "./sanitize";
import { TOOL_REGISTRY } from "./tools";

/**
 * A headless editor on the REAL extension set — not `StarterKit` alone, because every case below turns
 * on the `Image.extend()` in `extensions.ts`.
 *
 * **Torn down by the registry, not by a call at the end of each test.** A `destroy()` on the last line
 * is skipped whenever an assertion above it throws, and an undestroyed ProseMirror view leaves a
 * `DOMObserver` timer running — which fires after vitest has torn the jsdom environment down and
 * surfaces as `ReferenceError: document is not defined`, attributed to whichever file happened to be
 * running. Vitest reports that as an unhandled ERROR rather than a failure, so it can turn a red suite
 * into a confusingly-green one.
 *
 * **This registry is the REQUIRED pattern for every test file here that builds an `Editor`, not a
 * local nicety** — `pnpm teardown:check` enforces it, and nine of fourteen files had drifted from it
 * before anything said so out loud. The gate deliberately refuses an inline `destroy()` too: that
 * shape reads as correct and is skipped whenever an assertion above it throws, which is exactly when
 * a test is already failing.
 */
const live: Editor[] = [];

function makeEditor(content: string): Editor {
  const editor = new Editor({ extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  return editor;
}

afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
});

/** Select the first image in the document, the way clicking one does. */
function selectImage(editor: Editor): void {
  let found: number | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (found === null && node.type.name === "image") found = pos;
    return found === null;
  });
  if (found === null) throw new Error("no image in the test document");
  editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, found)));
}

const IMG = '<img src="https://example.com/a.png" alt="A">';

describe("snapImageWidth", () => {
  it("snaps to the nearest step", () => {
    expect(snapImageWidth(52)).toBe(50);
    expect(snapImageWidth(53)).toBe(55);
  });

  it("clamps AFTER snapping, at both ends", () => {
    // The order matters and this is the case that proves it: 18 snaps to 20 and is already legal, but
    // 2 snaps to 0 and must then be lifted to the floor rather than reaching a `data-` attribute.
    expect(snapImageWidth(2)).toBe(IMAGE_WIDTH_MIN);
    expect(snapImageWidth(-40)).toBe(IMAGE_WIDTH_MIN);
    expect(snapImageWidth(1000)).toBe(IMAGE_WIDTH_MAX);
  });

  it("resolves a non-finite input to the ceiling rather than to NaN", () => {
    // `NaN` would reach the attribute as the string "NaN", which paints nothing at all.
    expect(snapImageWidth(NaN)).toBe(IMAGE_WIDTH_MAX);
    expect(snapImageWidth(Infinity)).toBe(IMAGE_WIDTH_MAX);
  });
});

describe("IMAGE_WIDTHS ↔ theme.css", () => {
  it("every step the vocabulary declares has a rule that paints it", () => {
    // Read rather than trusted: a step added to the set without a rule in the sheet is a width the
    // user can select and the browser ignores, and nothing else in the build would report it.
    // Cwd-relative, the way `src/lib/color.test.ts` already reads the same file — vitest runs from the
    // repo root and `import.meta.url` is not a `file:` URL under its module runner.
    const css = readFileSync("src/styles/theme.css", "utf8");
    const painted = Array.from(css.matchAll(/img\[data-width="(\d+)"]/g), (match) => Number(match[1]));
    // Compared as a set plus a length, rather than sorted: membership and no-duplicates are the two
    // things that matter, and neither depends on the order the rules happen to be written in.
    expect(new Set(painted)).toEqual(new Set(IMAGE_WIDTHS));
    expect(painted).toHaveLength(IMAGE_WIDTHS.length);
  });

  it("is a closed set with the declared bounds and step", () => {
    expect(IMAGE_WIDTHS.at(0)).toBe(IMAGE_WIDTH_MIN);
    expect(IMAGE_WIDTHS.at(-1)).toBe(IMAGE_WIDTH_MAX);
    expect(IMAGE_WIDTHS[1]! - IMAGE_WIDTHS[0]!).toBe(IMAGE_WIDTH_STEP);
  });
});

describe("reading attributes", () => {
  it("resolves absence to the resting state", () => {
    expect(readImageAlign({})).toBe("left");
    expect(readImageWidth({})).toBeNull();
  });

  it("reports an unknown alignment as left, because that is what it paints", () => {
    expect(readImageAlign({ align: "middle" })).toBe("left");
  });

  it("keeps `null` width distinct from 100", () => {
    // Not the same picture: no attribute is the image's own size, `100` forces the column and so
    // upscales a small one. Collapsing them would make "reset" unable to reach the resting state.
    expect(readImageWidth({ width: null })).toBeNull();
    expect(readImageWidth({ width: "100" })).toBe(100);
  });

  it("reads a width whether it arrives as a string or a number", () => {
    expect(readImageWidth({ width: "50" })).toBe(50);
    expect(readImageWidth({ width: 50 })).toBe(50);
  });
});

describe("parsing a document's attributes", () => {
  it("normalises an out-of-set width into the set rather than storing it verbatim", () => {
    // A foreign document's "about half" is honoured; its nonsense is bounded. Stored verbatim, either
    // would paint nothing, because the stylesheet enumerates exact steps.
    expect(parseImageWidth("52")).toBe(50);
    expect(parseImageWidth("999")).toBe(100);
  });

  it("treats junk and absence alike", () => {
    expect(parseImageWidth(null)).toBeNull();
    expect(parseImageWidth("")).toBeNull();
    expect(parseImageWidth("wide")).toBeNull();
    expect(parseImageAlign(null)).toBeNull();
    expect(parseImageAlign("middle")).toBeNull();
  });

  it("parses `left` back to absence, never to a stored default", () => {
    expect(parseImageAlign("left")).toBeNull();
    expect(parseImageAlign("center")).toBe("center");
  });
});

describe("the schema round-trip", () => {
  it("emits an untouched image byte-identically", () => {
    // The whole non-breaking claim in one assertion: a document with no layout attributes must come
    // out of this schema exactly as it went in, or every stored `value` moves.
    const editor = makeEditor(`<p>a</p>${IMG}`);
    expect(editor.getHTML()).toContain('<img src="https://example.com/a.png" alt="A">');
    expect(editor.getHTML()).not.toContain("data-align");
    expect(editor.getHTML()).not.toContain("data-width");
  });

  it("round-trips both attributes", () => {
    const editor = makeEditor(`<img src="https://example.com/a.png" alt="A" data-align="center" data-width="50">`);
    const html = editor.getHTML();
    expect(html).toContain('data-align="center"');
    expect(html).toContain('data-width="50"');
  });

  it("drops a presentational width/height, both of which upstream would have kept", () => {
    // **The case that found the collision.** `@tiptap/extension-image` declares `width` and `height`
    // as raw attributes, so before `extensions.ts` shadowed one and undeclared the other, a foreign
    // `<img width="640" height="480">` round-tripped through the editor while `sanitize.ts` stripped
    // it on write — the editor and the renderer disagreeing about the same document. If upstream ever
    // drops those declarations this test still passes; if it keeps them and ours is removed, it fails.
    const editor = makeEditor(`<img src="https://example.com/a.png" alt="A" width="640" height="480">`);
    expect(editor.getHTML()).not.toContain("width=");
    expect(editor.getHTML()).not.toContain("height=");
  });
});

describe("a linked picture", () => {
  // The gap this attribute exists for. `link` is a MARK, marks live on inline content, and a block
  // image has none — so before `href` existed every one of these lost its destination silently, with
  // no warning and no trace in `value`.
  it("keeps the destination of an `<a>` that wraps it", () => {
    const editor = makeEditor(`<a href="https://example.com">${IMG}</a>`);
    const html = editor.getHTML();
    expect(html).toContain('<a href="https://example.com"');
    expect(html).toContain("<img");
  });

  it("keeps it through the `<p>` wrapper every CMS emits", () => {
    const editor = makeEditor(`<p><a href="https://example.com">${IMG}</a></p>`);
    expect(editor.getHTML()).toContain('href="https://example.com"');
  });

  it("round-trips: the emitted anchor parses back to the same attribute", () => {
    const first = makeEditor(`<a href="https://example.com">${IMG}</a>`);
    const emitted = first.getHTML();
    const second = makeEditor(emitted);
    expect(second.getHTML()).toBe(emitted);
  });

  it("forces `rel` rather than storing whatever the document carried", () => {
    // Same posture `extensions.ts` takes for the link mark and `sanitize.ts` takes again on write: a
    // new tab without `rel` leaks the referrer, and the value in a document is whatever some other
    // tool wrote.
    const editor = makeEditor(`<a href="https://example.com" rel="">${IMG}</a>`);
    expect(editor.getHTML()).toContain('rel="noopener noreferrer nofollow"');
  });

  it("REFUSES a `javascript:` destination", () => {
    // The link mark gets this from Tiptap's `protocols` allowlist; the image node renders its own
    // anchor and so has no such layer. Without `safeHref` this is a live `javascript:` anchor around
    // a picture — stored XSS that survives until someone happens to run `sanitizeRichText`.
    const editor = makeEditor(`<a href="javascript:alert(1)">${IMG}</a>`);
    const html = editor.getHTML();
    expect(html).not.toContain("javascript");
    expect(html).toContain("<img");
  });

  it("emits no anchor at all when there is no destination", () => {
    const editor = makeEditor(IMG);
    expect(editor.getHTML()).not.toContain("<a");
  });

  it("survives sanitizeRichText, `rel` and all", () => {
    const html = sanitizeRichText(`<a href="https://example.com" rel="noopener noreferrer nofollow">${IMG}</a>`);
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain("<img");
  });
});

describe("block-only, and what it costs", () => {
  // Measured rather than assumed, because `extensions.ts` now states these three as the price of
  // `inline: false` and a claim in a comment is not a guarantee.
  it("lifts an image out of the paragraph it was written inside", () => {
    const editor = makeEditor(`<p>before ${IMG} after</p>`);
    // One sentence becomes three blocks. Accepted — the alternative is a second layout vocabulary.
    expect(editor.getHTML()).toBe(`<p>before</p><img src="https://example.com/a.png" alt="A"><p> after</p>`);
  });

  it("leaves an empty paragraph behind when the image was the paragraph's only child", () => {
    // The shape most CMSes emit, so the most common inbound one.
    const editor = makeEditor(`<p>${IMG}</p>`);
    expect(editor.getHTML()).toBe(`<p></p><img src="https://example.com/a.png" alt="A">`);
  });
});

describe("selectedImage", () => {
  it("is undefined for a caret in text", () => {
    const editor = makeEditor("<p>hello</p>");
    expect(selectedImage(editor)).toBeUndefined();
  });

  it("reports the node's position and its layout when the image is node-selected", () => {
    const editor = makeEditor(`<p>a</p><img src="https://example.com/a.png" alt="A" data-align="right" data-width="40">`);
    selectImage(editor);
    expect(selectedImage(editor)).toMatchObject({ align: "right", width: 40 });
  });

  it("is undefined for a TEXT selection that merely spans an image", () => {
    // A range of content is not a picture the user is pointing at, and "the image inside this
    // selection" would be a guess about which one.
    const editor = makeEditor(`<p>a</p>${IMG}<p>b</p>`);
    editor.commands.setTextSelection({ from: 0, to: editor.state.doc.content.size });
    expect(selectedImage(editor)).toBeUndefined();
  });
});

describe("applying layout", () => {
  it("writes an alignment and unsets it for `left`", () => {
    const editor = makeEditor(IMG);
    selectImage(editor);
    applyImageAlign(editor, "center");
    expect(editor.getHTML()).toContain('data-align="center"');
    applyImageAlign(editor, "left");
    expect(editor.getHTML()).not.toContain("data-align");
  });

  it("writes a width and returns to the natural size on null", () => {
    const editor = makeEditor(IMG);
    selectImage(editor);
    applyImageWidth(editor, 50);
    expect(editor.getHTML()).toContain('data-width="50"');
    applyImageWidth(editor, null);
    expect(editor.getHTML()).not.toContain("data-width");
  });

  it("snaps whatever it is handed, so no caller can write an unpaintable value", () => {
    const editor = makeEditor(IMG);
    selectImage(editor);
    applyImageWidth(editor, 63);
    expect(editor.getHTML()).toContain('data-width="65"');
  });
});

describe("editing a picture keeps its layout", () => {
  it("UPDATES the node rather than replacing it", () => {
    // The defect: `setImage` is `insertContent` underneath, so correcting the alt text of a resized,
    // centred picture silently discarded both attributes. The likeliest path there is — resize, then
    // fix the description — and nothing reported it.
    const editor = makeEditor(`<img src="https://example.com/a.png" alt="A" data-width="50" data-align="center">`);
    selectImage(editor);
    editor.chain().focus().setNodeSelection(editor.state.selection.from).updateAttributes("image", { alt: "A better description" }).run();
    const html = editor.getHTML();
    expect(html).toContain('alt="A better description"');
    expect(html).toContain('data-width="50"');
    expect(html).toContain('data-align="center"');
  });

  it("shows what the old path did, so the difference is not a matter of opinion", () => {
    const editor = makeEditor(`<img src="https://example.com/a.png" alt="A" data-width="50" data-align="center">`);
    selectImage(editor);
    editor.chain().focus().setImage({ src: "https://example.com/a.png", alt: "A better description" }).run();
    expect(editor.getHTML()).not.toContain("data-width");
    expect(editor.getHTML()).not.toContain("data-align");
  });
});

describe("the align tools reach both storage sites", () => {
  it("aligns an image by its own attribute, not by text-align", () => {
    const editor = makeEditor(IMG);
    selectImage(editor);
    TOOL_REGISTRY.alignCenter.run(editor);
    expect(editor.getHTML()).toContain('data-align="center"');
    expect(editor.getHTML()).not.toContain("text-align");
  });

  it("reports the image's own alignment as the active one", () => {
    const editor = makeEditor(`<img src="https://example.com/a.png" alt="A" data-align="right">`);
    selectImage(editor);
    expect(TOOL_REGISTRY.alignRight.isActive(editor)).toBe(true);
    expect(TOOL_REGISTRY.alignLeft.isActive(editor)).toBe(false);
  });

  it("still aligns TEXT with text-align when no image is selected", () => {
    const editor = makeEditor("<p>a</p>");
    TOOL_REGISTRY.alignCenter.run(editor);
    expect(editor.getHTML()).toContain("text-align: center");
  });

  it("disables justify over a picture, because a picture has no lines to justify", () => {
    const editor = makeEditor(IMG);
    selectImage(editor);
    expect(TOOL_REGISTRY.alignJustify.isDisabled?.(editor)).toBe(true);
  });
});

describe("resizeEdges", () => {
  it("puts the grip on the edge the layout leaves free", () => {
    // A grip on a pinned edge is a control that visibly does nothing — the defect that deleted
    // `ProgressSteps`' `align` prop.
    expect(resizeEdges("left")).toEqual(["right"]);
    expect(resizeEdges("right")).toEqual(["left"]);
    expect(resizeEdges("center")).toEqual(["left", "right"]);
  });
});

describe("widthFromDrag", () => {
  const base = { startWidth: 50, hostWidth: 800, align: "left" } as const;

  it("grows to the right and shrinks to the left", () => {
    expect(widthFromDrag({ ...base, dx: 80, edge: "right" })).toBe(60);
    expect(widthFromDrag({ ...base, dx: -80, edge: "right" })).toBe(40);
  });

  it("inverts the delta on a left grip", () => {
    expect(widthFromDrag({ ...base, align: "right", dx: -80, edge: "left" })).toBe(60);
  });

  it("moves twice as fast when centred, because both edges travel", () => {
    expect(widthFromDrag({ ...base, align: "center", dx: 80, edge: "right" })).toBe(70);
  });

  it("returns the start value for a zero-width host instead of NaN", () => {
    // jsdom's rects are all zeros, so this is the path every non-browser run takes.
    expect(widthFromDrag({ ...base, hostWidth: 0, dx: 500, edge: "right" })).toBe(50);
  });
});

describe("a picture already narrower than the floor", () => {
  // The 80×80 case, measured in Chromium before it was fixed: an 80px icon in a 796px column is 10%,
  // and one 5px nudge of the grip took it to 159px — TWICE its natural size, visibly upscaled, with no
  // way back. A floor that enlarges is not a floor.
  const TINY = 10.05; // 80px of a 796px column

  it("floors at its own size, not at the global minimum", () => {
    expect(imageWidthFloor(TINY)).toBe(10);
    // A picture already wider than the minimum is unaffected — the global floor still applies.
    expect(imageWidthFloor(40)).toBe(IMAGE_WIDTH_MIN);
    expect(imageWidthFloor(100)).toBe(IMAGE_WIDTH_MIN);
  });

  it("never floors at zero, however small the picture", () => {
    // `snapToStep(1, 5)` is 0, and a floor of 0 lets a drag resolve to nothing.
    expect(imageWidthFloor(1)).toBe(IMAGE_WIDTH_STEP);
    expect(imageWidthFloor(0)).toBe(IMAGE_WIDTH_MIN);
  });

  it("does not jump on the first pixel of a drag", () => {
    const floor = imageWidthFloor(TINY);
    // The exact gesture that doubled it: the smallest move past the 4px threshold.
    expect(widthFromDrag({ startWidth: TINY, dx: 5, hostWidth: 796, align: "left", edge: "right", floor })).toBe(10);
  });

  it("can still be grown, and returned", () => {
    const floor = imageWidthFloor(TINY);
    expect(widthFromDrag({ startWidth: TINY, dx: 200, hostWidth: 796, align: "left", edge: "right", floor })).toBe(35);
    expect(widthFromDrag({ startWidth: 35, dx: -200, hostWidth: 796, align: "left", edge: "right", floor })).toBe(10);
  });

  it("stores a below-minimum width as ABSENCE, so the document never carries an unpaintable value", () => {
    const editor = makeEditor(IMG);
    selectImage(editor);
    applyImageWidth(editor, 50);
    expect(editor.getHTML()).toContain('data-width="50"');
    // Back below the smallest painted step — the attribute goes, and the picture is at natural size.
    applyImageWidth(editor, 10);
    expect(editor.getHTML()).not.toContain("data-width");
  });
});

describe("stepImageWidth", () => {
  it("moves one step per press and stops at the bounds", () => {
    expect(stepImageWidth(50, 1)).toBe(55);
    expect(stepImageWidth(50, -1)).toBe(45);
    expect(stepImageWidth(IMAGE_WIDTH_MIN, -1)).toBe(IMAGE_WIDTH_MIN);
    expect(stepImageWidth(IMAGE_WIDTH_MAX, 1)).toBe(IMAGE_WIDTH_MAX);
  });

  it("snaps a measured start value onto the ladder before stepping", () => {
    // The keyboard path starts from a MEASURED percentage when the image has no attribute, so the
    // first press has to land on a step rather than 5 points from wherever the picture happened to be.
    expect(stepImageWidth(52.4, 1)).toBe(55);
  });
});

describe("sanitizeRichText", () => {
  it("keeps the two layout attributes", () => {
    const html = sanitizeRichText(`<img src="https://example.com/a.png" alt="A" data-align="center" data-width="50">`);
    expect(html).toContain('data-align="center"');
    expect(html).toContain('data-width="50"');
  });

  it("drops a presentational width and an inline style, which the schema cannot read back", () => {
    // Allowing either would mean a document that renders one way through `RichTextContent` and
    // another way after a round-trip through the editor.
    const html = sanitizeRichText(`<img src="https://example.com/a.png" alt="A" width="640" style="width:80%">`);
    expect(html).not.toContain("width=");
    expect(html).not.toContain("style=");
  });
});
