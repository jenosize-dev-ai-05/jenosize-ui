/**
 * **The horizontal rule's own vocabulary — texture, weight and colour — and every pure function over it.**
 *
 * A divider was the last object in this editor with no state of its own and no affordance: `tools.ts`
 * inserts one, and after that a selected rule could only be deleted. It is also the one divider in
 * the library that was painted OUTSIDE `src/lib/rule.ts` — `theme.css` hand-spelled
 * `border-0 border-t border-secondary`, so the house's three textures reached every separator, panel
 * seam and step connector but not the one a person actually authors.
 *
 * ## The vocabulary is `rule.ts`'s, imported rather than restated
 *
 * {@link RuleTexture} and {@link RuleWeight} come from `src/lib/rule.ts`. That is the whole point of
 * "ONE vocabulary library-wide" (AGENTS §4): a `dashed` divider in a document and a `dashed`
 * `<Separator>` beside it must be the same word for the same paint, and a second `HrTexture` union
 * here would be two spellings of one thing waiting to disagree.
 *
 * ## Storage: two closed `data-*` sets, and the colour cascade that already exists
 *
 * `sanitize.ts` allows `style` on `p` / `h1..h6` / `col` / `span` / `mark`, so an `<hr style="…">`
 * round-trips inside the editor and then **vanishes** the first time the document is written — the
 * argument `image.ts` records in full. Texture and weight are therefore closed `data-*` sets that the
 * stylesheet is the only interpreter of, which is what lets `@utility jz-prose` paint a stored
 * document with **zero JavaScript**.
 *
 * **Absence is the resting state for all three**, which is what leaves every existing document
 * byte-identical: no `data-texture` means `line`, no `data-weight` means `hairline`, no class means
 * the house hairline colour. A stamped default would rewrite every rule in every document for no
 * visible change.
 *
 * **Colour is NOT a third attribute.** `rule.ts` already reads its colour from an inheriting
 * `--rule`, and `color.ts` already binds a name to `--jz-color` through `class="jz-color
 * jz-color--blue"`; `jz-prose` joins them with one declaration. So a coloured rule reuses the
 * document's existing colour storage verbatim — the same palette, the same `colors` / `customColors`
 * props, the same `CSS_COLOR` grammar, the same dark-awareness for a NAME — and this file adds no
 * second way to spell a colour.
 *
 * **A gradient is refused here, and that is structural rather than a policy choice.** `jz-color--gradient`
 * paints through `background-image`, and on a rule that channel IS the texture — `--rule-image` is
 * where the dots and dashes live. One element cannot carry both, so the parser drops a gradient to
 * absence instead of storing a colour the sheet can never paint.
 *
 * Pure on purpose — no React, no DOM beyond reading an element's attributes — like `image.ts`.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import { RULE_TEXTURES, RULE_WEIGHTS, type RuleTexture, type RuleWeight } from "../../lib/rule";

import { COLOR_CLASS, proseValueAttributes, readProseValue, type ProseColorValue } from "./color";
import { Extension, NodeSelection } from "./engine";

import type { Editor, ProseMirrorNode } from "./engine";

/** The node type name, spelled once. StarterKit's, not ours — we only add attributes to it. */
export const HR_NODE = "horizontalRule";

/** The two attribute names, spelled once — `sanitize.ts`'s allowlist and the schema below read the
 *  same constants, so a rename cannot leave one of them behind. */
export const HR_TEXTURE_ATTR = "data-texture";
export const HR_WEIGHT_ATTR = "data-weight";

/**
 * The textures a rule may be STORED with — `line` is the resting state and is stored as absence, so
 * it is not a member here. Same shape `image.ts` gives `STORED_IMAGE_ALIGNS`.
 *
 * Derived from {@link RULE_TEXTURES} rather than hand-listed: a fourth texture added to the house
 * vocabulary must reach a document, and a list typed out here is how it would not.
 */
export const STORED_HR_TEXTURES = RULE_TEXTURES.filter((texture) => texture !== "line");

/** The weights a rule may be STORED with — `hairline` is the resting state, so `thick` is the only
 *  member. Derived from {@link RULE_WEIGHTS} for the reason above. */
export const STORED_HR_WEIGHTS = RULE_WEIGHTS.filter((weight) => weight !== "hairline");

/** Each texture's copy key. A table beside the set rather than a `switch` at the render site: the
 *  member owns every behaviour derived from it (AGENTS §4), and a fourth texture then fails to
 *  compile here instead of rendering an empty tooltip. */
export const HR_TEXTURE_LABELS = {
  line: "hrTextureLine",
  dashed: "hrTextureDashed",
  dot: "hrTextureDot",
} as const satisfies Record<RuleTexture, string>;

/** What one rule carries. `color` is `null` for the house hairline. */
export interface HrLayout {
  texture: RuleTexture;
  weight: RuleWeight;
  color: ProseColorValue | null;
}

/** The resting state, spelled once so a reader and a reset cannot disagree about it. */
export const HR_RESTING: HrLayout = { texture: "line", weight: "hairline", color: null };

/** Read a texture off a node's attributes, resolving absence to the resting state. Anything that is
 *  not a member reads as `line` too — an unknown value paints nothing, so reporting it as itself
 *  would light a toolbar button for a state the document is not in. */
export function readHrTexture(attrs: Record<string, unknown>): RuleTexture {
  const raw = attrs.texture ?? attrs[HR_TEXTURE_ATTR];
  return raw === "dot" || raw === "dashed" ? raw : "line";
}

/** Read a weight off a node's attributes. Absence, and anything out of set, is `hairline`. */
export function readHrWeight(attrs: Record<string, unknown>): RuleWeight {
  const raw = attrs.weight ?? attrs[HR_WEIGHT_ATTR];
  return raw === "thick" ? "thick" : "hairline";
}

/**
 * Read a texture off raw HTML — the schema's `parseHTML` side.
 *
 * Separate from {@link readHrTexture} even though it delegates, for the reason `image.ts` gives:
 * parsing is about what a DOCUMENT may say, reading is about what a NODE currently holds, and the
 * two stop being the same function the first time a legacy spelling has to be migrated. `line`
 * parses back to `null`, because storing it would re-introduce exactly the stamped default the
 * resting state exists to avoid.
 */
export function parseHrTexture(raw: string | null): RuleTexture | null {
  const texture = readHrTexture({ texture: raw });
  return texture === "line" ? null : texture;
}

export function parseHrWeight(raw: string | null): RuleWeight | null {
  const weight = readHrWeight({ weight: raw });
  return weight === "hairline" ? null : weight;
}

/**
 * Read a rule's colour off an element — the palette half of `color.ts`, minus gradients.
 *
 * Delegates to {@link readProseValue} so there is exactly one parser for `class="jz-color
 * jz-color--blue"` in the codebase; the only thing added is the gradient refusal, which is a fact
 * about the RULE (its `background-image` is spoken for) rather than about the colour.
 */
export function parseHrColor(element: HTMLElement): ProseColorValue | null {
  const value = readProseValue(element, COLOR_CLASS);
  return value === null || value.kind === "gradient" ? null : value;
}

/** What the selection is, when it is one horizontal rule. */
export interface SelectedHr extends HrLayout {
  /** The node's own position, which is what `updateAttributes` and `view.nodeDOM` both take. */
  pos: number;
  node: ProseMirrorNode;
}

/**
 * The selected rule, or `undefined`.
 *
 * A `NodeSelection` and nothing else, for the reason `selectedImage` gives: a text selection that
 * happens to SPAN a rule is a range of content, not a divider the user is pointing at. Clicking one
 * in ProseMirror produces exactly this selection.
 */
export function selectedHr(editor: Editor): SelectedHr | undefined {
  const { selection } = editor.state;
  if (!(selection instanceof NodeSelection)) return undefined;
  const { node } = selection;
  if (node.type.name !== HR_NODE) return undefined;
  const attrs = node.attrs as Record<string, unknown>;
  const color = attrs.color;
  return {
    pos: selection.from,
    node,
    texture: readHrTexture(attrs),
    weight: readHrWeight(attrs),
    // The attribute holds the parsed union already — it is only ever written by this file.
    color: color === null || color === undefined ? null : (color as ProseColorValue),
  };
}

/**
 * Write one layout axis onto the selected rule.
 *
 * A resting value writes `null`, which REMOVES the attribute — the same reset `applyImageAlign`
 * performs, and for the identical reason: the resting state must leave no trace in the document.
 * Every mutation of a rule's layout goes through this file, so there is one place that knows an
 * empty value means absence.
 */
export function applyHrLayout(editor: Editor, patch: Partial<HrLayout>): void {
  const attrs: Record<string, unknown> = {};
  if (patch.texture !== undefined) attrs.texture = patch.texture === "line" ? null : patch.texture;
  if (patch.weight !== undefined) attrs.weight = patch.weight === "hairline" ? null : patch.weight;
  // A gradient can never reach a rule (see the header), so it is dropped rather than stored.
  if (patch.color !== undefined) attrs.color = patch.color === null || patch.color.kind === "gradient" ? null : patch.color;
  editor.chain().focus().updateAttributes(HR_NODE, attrs).run();
}

/**
 * The three attributes, added to StarterKit's `horizontalRule` rather than replacing it.
 *
 * **`addGlobalAttributes`, not `HorizontalRule.extend()`.** Reaching a bundled member's own class
 * means taking it out of `StarterKit.configure` and re-adding it — which is what `code: false` does,
 * because `excludes` is a schema FIELD there and nothing else can set it. Here there is no schema
 * field to reach: three ordinary attributes on one existing node type is exactly what a global
 * attribute is, and this route needs no new dependency (`@tiptap/extension-horizontal-rule` is not
 * installed; the node arrives inside `starter-kit`).
 *
 * Every `renderHTML` returns `{}` for the resting state rather than a `null` value, which is what
 * keeps an untouched rule byte-identical to the HTML this component emitted before this phase — a
 * `data-texture="null"` in every document would move every stored `value` and every baseline.
 */
export const HrLayoutAttributes = Extension.create({
  name: "hrLayout",
  addGlobalAttributes() {
    return [
      {
        types: [HR_NODE],
        attributes: {
          texture: {
            default: null,
            // Normalised on the way IN, never stored verbatim: a document from another tool cannot
            // smuggle a `data-texture="wavy"` the stylesheet has no rule for.
            parseHTML: (element: HTMLElement) => parseHrTexture(element.getAttribute(HR_TEXTURE_ATTR)),
            renderHTML: (attributes: Record<string, unknown>) => (attributes.texture ? { [HR_TEXTURE_ATTR]: attributes.texture } : {}),
          },
          weight: {
            default: null,
            parseHTML: (element: HTMLElement) => parseHrWeight(element.getAttribute(HR_WEIGHT_ATTR)),
            renderHTML: (attributes: Record<string, unknown>) => (attributes.weight ? { [HR_WEIGHT_ATTR]: attributes.weight } : {}),
          },
          color: {
            default: null,
            parseHTML: (element: HTMLElement) => parseHrColor(element),
            // The class-and-style pair `color.ts` already writes for a coloured run, on an `<hr>`.
            // Sharing the serializer is what keeps ONE spelling of a stored colour in the document.
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.color ? proseValueAttributes(attributes.color as ProseColorValue, COLOR_CLASS) : {},
          },
        },
      },
    ];
  },
});
