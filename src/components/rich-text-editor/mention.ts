/**
 * **The mention node — an inline atom the document owns, written here rather than installed.**
 *
 * `@tiptap/extension-mention` exists and is deliberately not a dependency: it ships its own suggestion
 * plugin, and we already own that surface. Taking the package would put two menus on one `@`, the
 * second one positioned by a system that is not our `<Popover>` — the same objection `engine.ts`
 * records for `BubbleMenu`. What is left after removing the plugin is ~40 lines of schema, and schema
 * is exactly the thing worth writing down where its attributes, its serialization and its paint can be
 * read together.
 *
 * **Three schema decisions, each of which is a bug if it goes the other way:**
 *
 * 1. **`atom: true`, so there is no caret position inside it.** A mention is one indivisible thing; a
 *    caret between `@Ja` and `ne` would let a user edit a name into something that no longer matches
 *    the `id` the app stored. ProseMirror gives an atom's DOM `contentEditable="false"` at view time —
 *    verified in `prosemirror-view`'s `NodeViewDesc.create`, which sets it on any leaf whose `toDOM`
 *    did not already declare one — so the attribute never reaches the serialized `value`. That is why
 *    this node needs no NodeView at all, and why the caret-trap hazard the plan warns about does not
 *    apply: the caret sits *beside* the atom on both sides, which is ProseMirror's default for an
 *    inline leaf.
 * 2. **The label is STORED, not derived.** `renderHTML` writes `data-mention-label` as well as the
 *    visible `@label` text, so `parseHTML` reads the name back exactly instead of stripping a `@` off
 *    the text content — which would silently corrupt a name that contains one, and would make the
 *    round-trip depend on the paint.
 * 3. **The visible text carries the `@`.** A document read WITHOUT our stylesheet — a plain-text
 *    export, an email, phase 7's `jz-prose` — still reads "…ask @Jane about it". The paint
 *    (`prose.ts`) only adds the chip; it is never what makes the mention legible.
 */
import { mergeAttributes, Node } from "./engine";

import type { Editor } from "./engine";
import type * as React from "react";

/**
 * One person (or team, or anything else) the `@` menu can insert.
 *
 * `id` is the caller's own key and the only thing that survives into the document besides the name —
 * it is what an app looks up later, so it is required rather than defaulted from the label.
 */
export interface MentionItem {
  /** The caller's stable identifier. Written to the document as `data-mention-id`. */
  id: string;
  /** The displayed name. Written to the document, so it survives without a lookup. */
  label: string;
  /** Muted text after the name in the MENU only — a handle, a team, an email. Never stored: it is how
   *  a user tells two Janes apart while choosing, not part of what they inserted. */
  hint?: string;
  /** Leading slot for the menu row — an `<Avatar size="xxs">`, an `<Indicator>`, an icon. The caller
   *  composes the node and owns its size and its a11y semantics (AGENTS §4 · Slots). Never stored. */
  leading?: React.ReactNode;
}

/** The attribute an app reads back off a stored document. Exported so a consumer's own parser and this
 *  node cannot drift on the spelling. */
export const MENTION_ID_ATTRIBUTE = "data-mention-id";

/**
 * The node.
 *
 * `draggable: false` on purpose. An inline atom that can be dragged is one a user picks up by accident
 * while selecting the words around it, and dropping it mid-word produces a mention inside another
 * word. Block-level dragging is the drag handle's job, where the grip says what is being moved.
 */
export const Mention = Node.create({
  name: "mention",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      id: {
        default: "",
        parseHTML: (element) => element.dataset.mentionId ?? "",
        renderHTML: (attributes) => ({ [MENTION_ID_ATTRIBUTE]: String(attributes.id ?? "") }),
      },
      label: {
        default: "",
        parseHTML: (element) => element.dataset.mentionLabel ?? "",
        renderHTML: (attributes) => ({ "data-mention-label": String(attributes.label ?? "") }),
      },
    };
  },

  parseHTML() {
    // Matched on the marker attribute rather than on a class: a class is paint, and a document that
    // arrives from another system (or from phase 7's class-only renderer) must still parse.
    return [{ tag: "span[data-mention]" }];
  },

  renderHTML({ HTMLAttributes, node }) {
    return ["span", mergeAttributes({ "data-mention": "" }, HTMLAttributes), `@${String(node.attrs.label ?? "")}`];
  },

  /** What `editor.getText()` and a plain-text copy produce. Without it a mention serializes to nothing
   *  at all, so a copied paragraph loses the name it was about. */
  renderText({ node }) {
    return `@${String(node.attrs.label ?? "")}`;
  },
});

/**
 * Insert one at the caret.
 *
 * The trailing space is not cosmetic: without it the caret lands immediately after an atom, where the
 * next character typed is ambiguous to the browser's own cursor logic and — more importantly — where
 * an `@` typed straight afterwards would read as a new trigger glued to the mention. A space is what
 * every editor that ships this does, for the same reason.
 */
export function insertMention(editor: Editor, item: MentionItem): void {
  editor
    .chain()
    .focus()
    .insertContent([
      { type: "mention", attrs: { id: item.id, label: item.label } },
      { type: "text", text: " " },
    ])
    .run();
}
