/**
 * The extension set, and the ONE place its identity is stabilised.
 *
 * **Invariant 5 from the cursor spike.** An inline `extensions` array is a new identity on every
 * render, which recreates the editor and drops the selection — a caret bug with no stack trace. So
 * the set is built by a memoised factory keyed on the few things that can actually change it, and
 * `RichTextEditor` never spells an array literal at the `useEditor` call.
 *
 * What is deliberately NOT configured here: anything already correct in StarterKit's defaults. At
 * 3.30.0 it enables `gapcursor`, `trailingNode`, `dropcursor`, `link`, `underline`, `listItem`,
 * `listKeymap` and `undoRedo` out of the box, so the two structural extensions the plan expected to
 * add — gapcursor and a trailing paragraph — are already present and only their PAINT is ours.
 */
import * as React from "react";

import { token } from "../../lib/token";

import { CODE_EXCLUDES, Highlight, TextColor } from "./color";
import {
  CharacterCount,
  Code,
  CodeBlockLowlight,
  Image,
  mergeAttributes,
  Placeholder,
  Selection,
  StarterKit,
  Subscript,
  Superscript,
  TableKit,
  TaskItem,
  TaskList,
  TextAlign,
  type Extensions,
} from "./engine";
import { FindReplace } from "./find";
import { codeHighlighter } from "./highlighter";
import { HrLayoutAttributes } from "./hr";
import { IMAGE_ALIGN_ATTR, IMAGE_WIDTH_ATTR, parseImageAlign, parseImageWidth } from "./image";
import { Mention } from "./mention";
import { TableSelectionMarks } from "./table-selection";
import { ProseTableView, TableStyleAttributes } from "./table-style";
import { LINK_REL, safeHref } from "./url";

/** The class the `Selection` extension paints on text that stays "selected" while the editor is
 *  blurred. A real class rather than a Tailwind arbitrary variant because the extension takes a
 *  plain string and the rule it needs (`::selection`-free background) is authored beside the prose
 *  styles — see `PROSE` in `prose.ts`. */
export const BLURRED_SELECTION_CLASS = "jz-rte-selection";

export interface ExtensionSetOptions {
  /** Empty-document hint. `undefined` mounts Placeholder anyway with an empty string, so the
   *  extension set's LENGTH never changes — a set that grows or shrinks between renders is a
   *  different schema, and swapping schemas under a live document is worse than a wasted plugin. */
  placeholder: string | undefined;
  /** `link` is in StarterKit, but its `openOnClick` default is `true`, which inside an EDITOR means a
   *  click navigates away instead of placing the caret. Always false while editable. */
  editable: boolean;
  /**
   * Hard character cap, or `undefined` for none.
   *
   * A primitive rather than part of an options object for the same reason the other two are: it is a
   * memo key, and an object literal would defeat the memo it is passed to (invariant 5).
   */
  maxLength: number | undefined;
}

/**
 * Build the set. Callers must route through {@link useExtensions} rather than calling this in render.
 */
export function buildExtensions(options: ExtensionSetOptions): Extensions {
  const { placeholder, editable, maxLength } = options;
  return [
    StarterKit.configure({
      // **Taken out here and re-added extended below** — the only way to reach a schema FIELD on a
      // bundled member. `configure()` sets options; `excludes` is not one. See `engine.ts`.
      code: false,
      // Taken out for the same SHAPE of reason as `code` above, though the thing being reached for is
      // a PLUGIN rather than a schema field: `CodeBlockLowlight` is `CodeBlock.extend(…)` carrying one
      // decoration plugin, and `configure()` cannot add a plugin to a bundled member. Re-added below.
      codeBlock: false,
      // The line that shows where a dragged block will land. StarterKit enables the extension but its
      // default `color` is `currentColor`, which paints the drop indicator in the PROSE colour — a
      // near-black hairline that reads as a stray rule rather than as a target. Brand, and 2px, so it
      // is unmistakably an indicator. `var(--color-…)` rather than a literal because §7 forbids a raw
      // value in a component, and this option takes a CSS colour string rather than a class — the same
      // escape the task-list checkbox's `accent-[var(--color-bg-brand-solid)]` already uses.
      dropcursor: { color: token("bg-brand-solid"), width: 2 },
      link: {
        // In an editor a link click must place the caret, not navigate. Read-only is the opposite:
        // there the document is being CONSUMED, so a link should behave like a link.
        openOnClick: !editable,
        // Never let a pasted `javascript:` URL become a live mark. Tiptap's own default allowlist is
        // http/https/ftp/mailto/tel; naming it here means a future default change cannot widen ours.
        protocols: ["http", "https", "mailto", "tel"],
        autolink: true,
        HTMLAttributes: {
          // A new tab without `rel` leaks the referrer — the same invariant the link policy states
          // for nav components (AGENTS §4), applied to content the user authored.
          rel: LINK_REL,
        },
      },
    }),
    Placeholder.configure({ placeholder: placeholder ?? "" }),
    Selection.configure({ className: BLURRED_SELECTION_CLASS }),

    /* ---------------------------------------------------------------- phase 3 · Tier 2 */

    TaskList,
    // A task under a task is what pressing `indent` inside one already implies, so the schema had
    // better allow it — otherwise the button is enabled and the command silently does nothing.
    TaskItem.configure({ nested: true }),
    // Only the two block types a caller can actually align. Adding `listItem` here would let a list
    // marker and its text disagree about which edge they hang from, and `image` is not a candidate at
    // all: `TextAlign` writes `style="text-align: …"` ON the node, and `text-align` on an `<img>`
    // positions nothing — an image is aligned by its own margins. It gets its own attribute below,
    // and the four align TOOLS reach both (see `tools.ts`).
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Superscript,
    Subscript,
    // **`inline: false` — an image is always its own block, and the reason is the LAYOUT vocabulary.**
    // (This replaces an earlier note claiming the reason was gapcursor reachability. That is backwards:
    // the gapcursor is a CONSEQUENCE of being a block — the caret cannot sit beside one — and an inline
    // image would need no gapcursor at all.)
    //
    // `data-width` is a percentage of the COLUMN and `data-align` is `margin-inline: auto`. Both are
    // block mechanisms: an inline image's alignment is its paragraph's `text-align`, and its width is
    // relative to nothing in particular. So `inline: true` would not extend the feature below — it
    // would need a SECOND, incompatible vocabulary for the same node, which is the "two ways to write
    // one thing" AGENTS §11 exists to prevent.
    //
    // The cost, measured rather than assumed (`image.test.ts` pins all three): an image inside a
    // paragraph is LIFTED out of it, so `<p>a <img> b</p>` becomes three blocks, `<p><img></p>` — the
    // shape most CMSes emit — leaves an empty paragraph behind, and an `<a>` wrapping an `<img>` used
    // to lose its href outright, because `link` is a MARK and a block node cannot carry one. The first
    // two are accepted; the third was a capability gap rather than a trade-off, and is what the `href`
    // attribute below exists for.
    //
    // `allowBase64: false` is the other load-bearing one: a pasted screenshot would otherwise inline a
    // megabyte of data URL into `value`, and `onChange` re-emits that entire string on every
    // subsequent keystroke.
    //
    // **`.extend()`, not a NodeView.** The two layout attributes need to reach the SCHEMA (a parse
    // rule and a render rule); the affordances that set them are overlays positioned against the
    // document, the way `DragHandle` already works. A NodeView would put a React tree inside every
    // image in every document — including a read-only one — to paint two grips that only ever exist
    // while one node is selected.
    //
    // Both `renderHTML`s return `{}` for the resting state rather than a `null` attribute value, and
    // that is what keeps an untouched image byte-identical to the HTML this component emitted before
    // this phase: a `data-align="null"` in every document would move every stored `value` and
    // every baseline. See `image.ts` for why the resting state is absence in the first place.
    //
    // **Upstream already declares `width` AND `height`, as raw presentational attributes** (read from
    // `@tiptap/extension-image` 3.30.1, not assumed — a test asserts it stays true). That is a
    // collision, not a coincidence, and both halves of it need answering:
    //
    // - our `width` SHADOWS theirs, which is the intent: one width vocabulary, closed and snapped and
    //   paintable, rather than a percentage step and a raw pixel count that can disagree in the same
    //   node (AGENTS §11 — two ways to write one thing);
    // - `height` is then declared away, because leaving it would let a document round-trip a raw
    //   `height="480"` that `jz-prose`'s `h-auto` overrides on screen and `sanitize.ts` strips on
    //   write — the editor and the renderer disagreeing about the same document, which is the one
    //   outcome this whole phase exists to prevent.
    //
    // The accepted cost, stated: a foreign document's `width="640"` is dropped rather than converted.
    // It cannot be converted — a pixel count means nothing without the column it was measured in, and
    // that column belongs to the site the document is being rendered on, not to the one it came from.
    Image.extend({
      addAttributes() {
        return {
          // `this.parent()` IS Tiptap's extend protocol — the config object's methods are invoked with
          // the extension as `this` — and dropping the call would silently delete `src`/`alt`/`title`
          // from the schema, i.e. every image in every document.
          // eslint-disable-next-line unicorn/no-this-outside-of-class -- see above.
          ...this.parent?.(),
          align: {
            default: null,
            // Normalised on the way IN, not stored verbatim — see `parseImageAlign`. A document from
            // another tool cannot smuggle a value the stylesheet has no rule for.
            parseHTML: (element) => parseImageAlign(element.getAttribute(IMAGE_ALIGN_ATTR)),
            renderHTML: (attributes) => (attributes.align ? { [IMAGE_ALIGN_ATTR]: attributes.align } : {}),
          },
          width: {
            default: null,
            parseHTML: (element) => parseImageWidth(element.getAttribute(IMAGE_WIDTH_ATTR)),
            renderHTML: (attributes) => (attributes.width ? { [IMAGE_WIDTH_ATTR]: String(attributes.width) } : {}),
          },
          /**
           * **Where a linked picture stores its destination.**
           *
           * A block node cannot carry the `link` MARK — marks live on inline content — so before this
           * attribute existed, `<a href="…"><img></a>` parsed to a bare `<img>` and the destination
           * was gone with no warning and no trace in `value`. That is not the inline-vs-block
           * trade-off (which is accepted, see the note above); it was a capability hole, and a banner
           * that links, a logo that links and a thumbnail that opens an article are all ordinary.
           *
           * Read from the WRAPPING anchor, not from the `<img>`: that is the shape every other
           * authoring tool emits, and it is what this node renders below, so a document round-trips
           * through itself. `safeHref` is the load-bearing part — see `url.ts` for why the image node
           * needs an allowlist the link mark gets from Tiptap for free.
           */
          href: {
            default: null,
            parseHTML: (element) => safeHref(element.parentElement?.closest("a")?.getAttribute("href") ?? ""),
            // Never an attribute ON the image — the node's `renderHTML` below turns it into a wrapper.
            // Left to the default, `href` would land on the `<img>`, where it means nothing and
            // `sanitize.ts` would strip it.
            renderHTML: () => ({}),
          },
          // Declared purely to UNDECLARE it — see the note above. A `parseHTML` that always answers
          // `null` is how an inherited attribute is removed from the schema; deleting the key would
          // just fall back to the parent's definition.
          height: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
        };
      },

      /**
       * The anchor wrapper — the only reason this node overrides `renderHTML` at all.
       *
       * `rel` is FORCED rather than stored, exactly as `extensions.ts` forces it on the link mark and
       * `sanitize.ts` forces it again on write: the value in a document is whatever the authoring tool
       * happened to write, and a missing `rel` leaks the referrer. `target` is deliberately absent, so
       * a linked picture opens in the same tab — the same answer our links already give.
       */
      renderHTML({ HTMLAttributes, node }) {
        // eslint-disable-next-line unicorn/no-this-outside-of-class -- Tiptap's extend protocol; see `addAttributes`.
        const img = ["img", mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)] as const;
        const href = node.attrs.href as string | null;
        return href ? ["a", { href, rel: LINK_REL }, img] : img;
      },
    }).configure({ inline: false, allowBase64: false }),
    // `resizable: false` deliberately. The resize plugin paints a `.column-resize-handle` and wraps
    // the table in its own `TableView` div, and an affordance we do not paint is worse than one we do
    // not offer — the same reason the gapcursor's CSS is ours rather than imported. Column widths
    // still round-trip through the `<colgroup>`.
    //
    // **The node view is REPLACED, not removed, and that pair is load-bearing.** `resizable: false`
    // does not mean "no node view": `Table.addNodeView()` returns `null` only when `isResizable ||
    // !View`, and `View` defaults to `TableView` — so turning resizing off *installs* one, and that
    // class applies the node's attributes in its constructor only. See `ProseTableView`, which
    // declines the in-place update when the table's own markup changed and hands everything else to
    // upstream so the `<colgroup>` keeps tracking `colwidth`.
    TableKit.configure({ table: { resizable: false, View: ProseTableView } }),
    // What the table selection LOOKS like — the caret's cell, and the four edges of a selected
    // rectangle, as decorations `prose.ts` paints. Always mounted (the extension set's length must not
    // change with a prop) and inert outside a table; see `table-selection.ts`.
    TableSelectionMarks,
    /**
     * The table's LOOK — treatment on the table, fill and vertical alignment on every cell, plus the
     * `colwidth` writer that makes the three width steps reachable (`table-style.ts`).
     *
     * A global-attribute extension for the same reason `HrLayoutAttributes` below is one: an
     * attribute is a schema field, and `TableKit.configure()` sets OPTIONS. Mounting it separately
     * also keeps `TableKit` the single bundled table import this file documents.
     *
     * Always mounted, never behind a prop — the third time this file makes that call and the same
     * reason each time: a document that ARRIVES with a striped table must parse in every editor, and
     * a set whose LENGTH tracks a prop is a schema swapped under a live document (invariant 5).
     */
    TableStyleAttributes,

    /* ---------------------------------------------------------------- phase 5 · Tier 3 */

    // Our own node, not `@tiptap/extension-mention` — see `mention.ts` for why the package is
    // deliberately absent. Always mounted, like Placeholder: the extension set's LENGTH must not
    // change with a prop, because a set that grows or shrinks between renders is a different schema
    // and swapping schemas under a live document is worse than a wasted node type. Without the `@`
    // menu nothing can insert one; a document that ARRIVES with one still parses, which is the more
    // important half — a stored mention must not be silently dropped because the app that renders it
    // passes no `mentions` function.
    Mention,
    // Counts the document and, given a `limit`, refuses the transaction that would exceed it. The
    // word counter is replaced because upstream's default splits on a literal `" "`, so a line break
    // or a double space merges two words into one; `\s+` is what anybody reading "words" means.
    CharacterCount.configure({
      limit: maxLength ?? null,
      wordCounter: (text) => text.split(/\s+/).filter((word) => word !== "").length,
    }),
    // The search DECORATION, always mounted for the same reason as `Mention`: a plugin holding an empty
    // term costs one `if` per transaction, while a set whose LENGTH depends on a prop is a schema that
    // changes under a live document. Nothing it does reaches the document — see `find.ts`.
    FindReplace,

    /* ---------------------------------------------------------------- phase 9 · colour */

    // Our own marks, not `@tiptap/extension-color` / `-highlight` — see `color.ts`. Always mounted,
    // for the third time and the same reason: a document that ARRIVES with a coloured run must parse
    // even in an editor whose `colors` prop is empty, and a set whose LENGTH tracks a prop is a
    // schema swapped under a live document.
    TextColor,
    Highlight,
    /**
     * Inline `code`, with its exclusion list narrowed from "everything" to "everything except a
     * colour" — decision E, and it needs a schema change rather than a UI one.
     *
     * Upstream's `excludes: "_"` is right about formatting and wrong about paint: a code run is
     * verbatim, so bold and italic inside it are meaningless, but a COLOUR is how the run is
     * displayed and not a claim about the code. Left alone, the mark produces the defect this
     * component has already paid for once with `indent` — with the caret inside a code run every
     * colour chip is live and every press does nothing, because `setMark` is refused by the schema
     * and refuses silently.
     *
     * It sits at the END of the array rather than beside its StarterKit siblings so it reads next
     * to the two marks it makes room for. **Array position is not the rank, though, and the rank is
     * load-bearing**: Tiptap orders the schema by `priority`, and a mark's rank decides which element
     * ends up outermost — which decides how many elements one marked range serializes to, which the
     * two gradient paints depend on. Both colour marks therefore declare a priority of their own; the
     * reasoning is written out at `COLOR_MARK_PRIORITY` in `color.ts`. (This clause used to say the
     * ordering "affects only the serialization nesting, which nothing here depends on" — it did.)
     */
    Code.extend({ excludes: CODE_EXCLUDES.join(" ") }),
    /**
     * The code BLOCK, taken out of StarterKit above and re-added with a highlighter.
     *
     * Same node name, same commands, same ` ``` ` input rule — it is `CodeBlock.extend(…)` — so
     * `toggleCodeBlock()`, `isActive("codeBlock")` and the toolbar's
     * `updateAttributes("codeBlock", { language })` all keep working untouched. What it adds is one
     * plugin emitting `Decoration.inline` spans, which is why the `language` attribute finally paints
     * something and why `value` is nevertheless byte-identical to what it was before (a decoration
     * never enters the document). `codeHighlighter` refuses auto-detection, so `plain` and an
     * unrecognised `language-*` both paint nothing — see `engine.ts`.
     *
     * Not gated behind a prop: highlighting is always on. A `highlight?: boolean` would change the
     * set's LENGTH between renders, which is invariant 5 at the top of this file.
     */
    CodeBlockLowlight.configure({ lowlight: codeHighlighter }),

    /* ---------------------------------------------------------------- the divider's own layout */

    /**
     * Texture, weight and colour on StarterKit's `horizontalRule` — three attributes, no new node.
     *
     * A global-attribute extension rather than a member taken out of `StarterKit.configure` and
     * re-added: `code` above has to make that trip because `excludes` is a schema FIELD, and there
     * is no equivalent here. See `hr.ts` for why the storage is two closed `data-*` sets plus the
     * colour cascade `color.ts` already owns.
     */
    HrLayoutAttributes,
  ];
}

/**
 * The memoised set. Keyed on the three primitives that change it — never on an object, because an
 * options object literal would defeat the memo it is passed to and put us back at invariant 5.
 */
export function useExtensions(placeholder: string | undefined, editable: boolean, maxLength: number | undefined): Extensions {
  return React.useMemo(() => buildExtensions({ placeholder, editable, maxLength }), [placeholder, editable, maxLength]);
}
