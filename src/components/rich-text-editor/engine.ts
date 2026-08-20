/**
 * **The only file in `src/` allowed to name `@tiptap/*` or `prosemirror-*`.**
 *
 * The same posture `src/components/date-picker/day-picker.tsx` holds with react-day-picker,
 * `src/components/table/use-table.ts` with @tanstack/react-table, `src/components/chart/primitives.ts`
 * with recharts, and `src/form/` with react-hook-form: a real dependency does the behaviour, and none
 * of its vocabulary reaches a public type, a prop, a doc example or a playground snippet. The gate:
 *
 * ```bash
 * grep -rnE "@tiptap|prosemirror" src/ --include='*.ts' --include='*.tsx' \
 *   | grep -v "src/components/rich-text-editor/engine.ts"
 * # must return nothing but comments
 * ```
 *
 * Like `chart/primitives.ts` this is a plain BARREL rather than an adapter — Tiptap's hooks and its
 * `<EditorContent>` ARE the render tree, so there is nothing to hide behind a wrapper. What the file
 * buys is still worth it: one import site, one inventory of exactly which pieces we depend on, and
 * one place a v4 major surfaces instead of twenty.
 *
 * Nothing may be added here without a line saying why:
 *
 * - `useEditor` — the instance. **Always called with `immediatelyRender: false`** (StrictMode + SSR),
 *   which selects the overload returning `Editor | null`, so every consumer is null-safe by
 *   construction. That is a deliberate cost, not an oversight.
 * - `EditorContent` — the contenteditable host. There is no other way to mount the view in React.
 * - `useEditorState` — the toolbar's active-marks subscription. Deliberately chosen over
 *   `shouldRerenderOnTransaction`, whose own TSDoc at 3.30.0 reads *"This is legacy behavior that
 *   will be removed in future versions"* (`@default false`). A selector subscription re-renders the
 *   toolbar only when the snapshot it selected actually changes, rather than on every keystroke.
 * - `StarterKit` — the base schema. At 3.30.0 it already enables `gapcursor`, `trailingNode`,
 *   `dropcursor`, `link`, `underline`, `listItem`, `listKeymap` and `undoRedo`; read its own options
 *   type before adding an extension that is already in the box. **`gapcursor`'s CSS is NOT included**
 *   and we do not import `prosemirror-gapcursor/style/gapcursor.css` — we paint
 *   `.ProseMirror-gapcursor` in our own prose styles, the same rule `day-picker.tsx` records for rdp's
 *   stylesheet. Consequence if forgotten: the selection works and is invisible.
 * - `Placeholder` — the empty-document hint. NOT in StarterKit, so it is the one structural extension
 *   we genuinely add. Its `::before` needs `pointer-events: none` or it swallows the click that would
 *   place the caret in an empty editor.
 * - `Selection` — the decoration that keeps the selection VISIBLE while the editor is blurred, which
 *   is what lets a user see what they are about to format from inside the link popover. Its own TSDoc
 *   notes it also clears the native selection on blur so `::selection` does not overlap the
 *   decoration — a detail worth not re-deriving. Takes a `className`, so the paint stays ours.
 *
 * `Placeholder` and `Selection` come from **`@tiptap/extensions`, which is a DIRECT dependency**
 * (`^3.30.0`) even though `starter-kit` also depends on it. Under pnpm an undeclared package is
 * genuinely unresolvable — `ls node_modules/@tiptap/extensions` was ENOENT before it was declared —
 * so importing it transitively would be a phantom dependency, and `pack:check` follows every dist
 * import and requires it declared regardless.
 * - `Editor` — the parameter type of every function in `sync.ts` and every `ToolSpec` member, and
 *   the CLASS as well, for one reason only: `sync.test.ts` builds a headless instance to assert the
 *   cursor contract against the real engine rather than a mock. A mock would be worthless here —
 *   the whole point of those cases is that `setContent`'s `emitUpdate` default, the serializer's
 *   exact output, and a position throwing when out of range are all *engine* behaviour. Nothing in
 *   `src/` outside a test may `new Editor()`; the React tree gets its instance from `useEditor`.
 *
 * **Phase 3 additions.** Everything Tier 2 needs that StarterKit does not already carry. Each is a
 * DIRECT dependency for the same phantom-dependency reason `@tiptap/extensions` is, and each is pinned
 * to an EXACT version rather than a caret range: Tiptap's inter-package peers are exact pins
 * (`@tiptap/extension-table` peers `@tiptap/core: "3.30.1"`, not `^3.30.1`), so a caret range on eleven
 * packages that resolve independently is a peer mismatch waiting for the next patch release. They move
 * together or not at all.
 *
 * - `TaskList` / `TaskItem` — the checkbox list, from `@tiptap/extension-list`. **Not in StarterKit**:
 *   its `ListKit` carries bullet/ordered/listItem/listKeymap only, so this is the one list extension
 *   that has to be added by hand. `TaskItem` is configured `nested: true` so a task can sit under a
 *   task, which is what `indent` inside one already implies.
 * - `TextAlign` — writes `style="text-align: …"` on the node rather than a class, which is why the
 *   four align tools need no paint in `prose.ts`. Its `defaultAlignment` is **`null`**, not `left`
 *   (read from the 3.30.1 source), and it is left that way on purpose: the extension emits the style
 *   attribute for any truthy value, so defaulting it to `left` would stamp `style="text-align: left"`
 *   onto every paragraph in every document. The consequence — an unaligned block matches none of the
 *   four — is handled in `tools.ts`'s `activeAlignment`.
 * - `Superscript` / `Subscript` — two marks that **do not exclude each other in the schema** (checked:
 *   neither declares `excludes`), so the mutual exclusivity is enforced in their `run` commands. The
 *   type says one question; without that the document could carry both marks on one character.
 * - `Image` — configured `allowBase64: false`. A pasted screenshot would otherwise inline a megabyte
 *   of data URL into `value`, and `onChange` fires that string on every keystroke afterwards.
 * - `TableKit` — the four table nodes (table / row / header / cell) as one extension, which is how
 *   upstream ships them; adding the pieces separately is the same set with four import lines.
 *
 * **Phase 5 additions.** Two of the three are the engine's own; the third is a pair of BUILDING BLOCKS
 * rather than a finished extension, and that is the notable one.
 *
 * - `CharacterCount` — from `@tiptap/extensions`, already a direct dependency. It answers `characters()`
 *   and `words()` off the current document AND enforces `limit` by rejecting the transaction that would
 *   exceed it, which is the whole of `maxLength`. Written by hand it would be a `filterTransaction`
 *   plugin plus a word split, and the word split is the part that is quietly wrong in every hand-rolled
 *   version (it counts `  ` as a word).
 * - `Extension` ＋ `Plugin` / `PluginKey` / `Decoration` / `DecorationSet` — the ProseMirror layer, and
 *   the only place in this build that reaches it. **Find & replace is the one feature that cannot be
 *   expressed as a document change**, because a match is not content: it is a highlight over content
 *   the user has not agreed to alter yet. That is what a `Decoration` is for — a view-only overlay that
 *   never enters the document, never enters the undo history and never reaches `value`. Implemented as
 *   marks instead, a search would dirty every document it was run against. `@tiptap/pm` is already a
 *   direct dependency (Tiptap re-exports the ProseMirror packages through it, which is what keeps our
 *   copy the SAME copy the editor uses — importing `prosemirror-state` directly is how a project ends
 *   up with two, and two `PluginKey` classes never match).
 * - `Node` ＋ `mergeAttributes` — from `@tiptap/core`, and the ONE place this barrel stops being a pure
 *   inventory of upstream extensions. A mention is a node we DEFINE (`mention.ts`): upstream's
 *   `@tiptap/extension-mention` is not installed on purpose, because it ships its own suggestion plugin
 *   and we already own that surface (`SuggestionMenu.tsx`) — taking the package would put two menus on
 *   one `@`, one of them positioned by a second overlay system, which is the same objection recorded
 *   below for `BubbleMenu`. Exporting the two primitives instead keeps the *dependency* inventory
 *   honest (they are named here, with this reason) while the *node* is written where its schema,
 *   attributes and paint can be read together.
 *
 * And one deliberate ABSENCE, because it will look like an oversight: **Tiptap's `BubbleMenu` and
 * `FloatingMenu` are not here and must not be added.** They ship their own Floating-UI positioning
 * and their own DOM. Every popover in this library is a house component, and Base UI's positioner
 * already accepts a virtual anchor (`useAnchorPositioning`'s `anchor?: … | VirtualElement | …`), so
 * the suggestion plugin's anchor rect goes straight into `<Popover>`. Re-exporting Tiptap's chrome
 * would put a second overlay system in the library. Their *plugins* are fine; their *chrome* is not.
 */
export { EditorContent, useEditor, useEditorState } from "@tiptap/react";
// Named, not the default — `@tiptap/starter-kit` ships `StarterKit as default` as well, and the
// named export is the one that survives a `verbatimModuleSyntax` re-export unambiguously.
export { StarterKit } from "@tiptap/starter-kit";
export { CharacterCount, Placeholder, Selection } from "@tiptap/extensions";

/**
 * `Code` — the ONE StarterKit member re-imported standalone, and the reason is a schema field a
 * bundle cannot reach.
 *
 * At the pinned 3.30.1 the mark ships `excludes: "_"` (`dist/index.js:42`), i.e. it excludes EVERY
 * other mark. `StarterKit.configure()` sets extension OPTIONS, not extension FIELDS, so there is no
 * way to narrow that through the bundle: phase 9's colour marks have to be taken off the list
 * explicitly, and taking one member out (`code: false`) and re-adding it extended is the only shape
 * that does it. See `CODE_EXCLUDES` in `color.ts` for what the narrowing is and why.
 *
 * Declared as a direct dependency at the same exact pin, even though StarterKit already depends on
 * it: under pnpm an undeclared package is unresolvable, so importing it transitively is a phantom
 * dep — the lesson `@tiptap/extension-list` and `@tiptap/extensions` both taught here already.
 */
export { Code } from "@tiptap/extension-code";
export { TaskItem, TaskList } from "@tiptap/extension-list";
export { TextAlign } from "@tiptap/extension-text-align";
export { Superscript } from "@tiptap/extension-superscript";
export { Subscript } from "@tiptap/extension-subscript";
export { Image } from "@tiptap/extension-image";
/**
 * `TableKit` — the four table nodes as one extension.
 *
 * `TableView` comes with it, and only so it can be SUBCLASSED (`table-style.ts`). Its `update(node)`
 * re-runs `updateColumns` and returns `true` for any node of the same type, which is right for the
 * `<colgroup>` it owns and wrong for everything else: the node's attributes are written onto the
 * `<table>` in the CONSTRUCTOR only, so an attribute change lands in the document and never reaches
 * the DOM. Measured — a `data-treatment` toggle left `getHTML()` reading `plain` while the rendered
 * element still said `striped`, permanently, with nothing thrown anywhere. The subclass declines the
 * in-place update when the table's own markup changed and lets ProseMirror rebuild; everything else
 * still goes to upstream, which is what keeps column widths repainting.
 *
 * `View: null` was the other candidate and it trades one defect for another: it drops the node view
 * entirely, so attributes re-render correctly and the `<colgroup>` — built once by `renderHTML` and
 * outside the table's contentDOM — stops tracking `colwidth` (a column-width change then paints
 * nothing until the table is rebuilt for some other reason). Only the subclass fixes both.
 */
export { TableKit, TableView } from "@tiptap/extension-table";

// `Mark` joins `Node` for the same reason and on the same terms — phase 9's `textColor`/`highlight`
// are marks we DEFINE (`color.ts`), because the thing being stored is a NAME from our own palette and
// upstream's `@tiptap/extension-color` / `-highlight` both store a CSS colour VALUE in an inline
// `style`, which is the one storage `jz-prose` can never repaint for dark. What is left after
// removing that is ~30 lines of schema, and schema is worth writing where its class contract, its
// parse rule and its paint can be read together.
export { Editor, Extension, Mark, mergeAttributes, Node } from "@tiptap/core";
// `NodeSelection` is what a drag handle picks up: selecting the BLOCK (rather than a text range inside
// it) is what makes ProseMirror's own drop handler move the whole node and delete it from its old
// place. Without it the grip would drag the paragraph's text and leave an empty paragraph behind.
// `TextSelection` joins them for `table-move.ts`, and for one reason: a row or column move is
// expressed as ONE `replaceWith` of the whole table node, and a whole-node replace maps every
// position inside it to the same place — so the caret would stay where it LOOKED while the row it
// was in travelled. `TextSelection.near(resolve(cellStart))` is what puts it back in the cell the
// user was typing in. Tiptap's `setTextSelection` cannot do it: the target position is only
// computable from the rebuilt rows, i.e. from inside the command that builds them.
export { NodeSelection, Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
export { Decoration, DecorationSet } from "@tiptap/pm/view";
/**
 * The table's own selection vocabulary — for `table-selection.ts` (what the caret cell and the selected
 * RECTANGLE are, so both can be painted) and for `TableGrips.tsx` (which builds a whole-row or
 * whole-column `CellSelection` from a click).
 *
 * `prosemirror-tables` is the one engine that has a selection type of its own: a `CellSelection` is a
 * RECTANGLE, not a range, so neither the caret's cell nor the range's four edges are derivable from
 * `state.selection.from/to` — `TableMap` is what turns a cell position into `{ left, right, top,
 * bottom }` grid coordinates and back. Imported here rather than at the call sites because
 * `engine:check` allows a `prosemirror-*` / `@tiptap/*` import in this file only.
 *
 * `TableMap` being available here also removes, later, the reason `table-style.ts` gives for refusing a
 * MERGED table in its column-width and move ops — that limitation is a missing map, not a missing
 * design. Not changed in this pass; read that file's header before you take it on.
 */
export { CellSelection, TableMap } from "@tiptap/pm/tables";
/**
 * `closeHistory` — phase 8, and it exists for one reason: **a paste that TRANSFORMS what you pasted
 * has to be undoable in two stages.**
 *
 * Pasting an image URL inserts a link and then replaces it with a picture. Both transactions land
 * inside prosemirror-history's `newGroupDelay` (500 ms), so they merge into ONE undo event and ⌘Z
 * jumps straight to an empty document — measured, on the instant AND the probed path. The URL is
 * simply gone, and pasting again produces the image again: there was no way back to a link at the
 * call site, only the app-wide `pasteImageUrl="link"`.
 *
 * `closeHistory(tr)` forces the group break, which buys the idiom Tiptap already ships for input
 * rules — typing `# ` makes a heading, and one ⌘Z gives back the literal `# ` rather than deleting
 * it. The transformation undoes before the content does: **⌘Z once → the link, ⌘Z twice → nothing.**
 * That same mechanism is the answer to "the `.png` was not really an image" — a broken picture undoes
 * back to its link, rather than needing a second automatic change to chase the first.
 */
export { closeHistory } from "@tiptap/pm/history";

export type { Extensions } from "@tiptap/core";
export type { EditorState } from "@tiptap/pm/state";
export type { Node as ProseMirrorNode } from "@tiptap/pm/model";

/**
 * **Phase 10 — the code block's highlighter.**
 *
 * `CodeBlockLowlight` IS `CodeBlock.extend(…)` (read at 3.30.1): same node name `codeBlock`, same
 * commands, same ` ``` ` input rule, plus ONE ProseMirror plugin whose only output is
 * `props.decorations`. That is the whole reason it is safe to swap in for the StarterKit member — a
 * decoration is a view artefact, so nothing enters the document, the undo history or
 * `editor.getHTML()`. `value` stays byte-identical to what it was before highlighting existed, which
 * is why `sanitize.ts` needs no `hljs-` entry and every stored document is untouched. Same argument
 * `Decoration` above records for find & replace, applied to paint instead of search.
 *
 * **The lowlight instance itself is NOT here** — it lives in `./highlighter`, which names no
 * `@tiptap/*` and no React. That split is load-bearing rather than tidy: `jenosize-ui/rich-text-highlight`
 * is a SERVER-safe entry (a publish step bakes the same spans into stored HTML), and a server entry
 * that reached the instance through this barrel would drag the whole editor into a route handler.
 * `engine:check` therefore names two owners — this file for Tiptap/ProseMirror, `highlighter.ts` for
 * lowlight/highlight.js.
 */
export { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
