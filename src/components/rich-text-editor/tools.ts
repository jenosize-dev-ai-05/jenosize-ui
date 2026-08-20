/**
 * **The tool table — the ONE place a tool's behaviour is derived.**
 *
 * AGENTS §4: a closed set is a named union, and *the member owns EVERY behaviour derived from it, in
 * ONE table*. Nothing anywhere may re-derive a second behaviour from the id string — that is exactly
 * how `separators?: string[]` hid a dead paste path in this repo for months. So a `RichTextTool`
 * member is a key into {@link TOOL_REGISTRY} and the registry answers every question about it: its
 * glyph, its accessible name, its command, whether it is on, whether it is available, and how it
 * renders.
 *
 * The payoff arrives in phase 4: the slash menu is built from this same table, so a tool added in any
 * phase appears there for free and there is no second list to keep in step.
 *
 * **`kind` is present from the start rather than retrofitted.** Three tools already refuse to be a
 * toggle button — `blockType` is a `<Select>` (one question, one answer, so one control per §4) and
 * `link` opens a popover — and a discriminant added later would mean touching every member.
 */
import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BaselineIcon,
  BoldIcon,
  CodeIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  HighlighterIcon,
  ImageIcon,
  IndentDecreaseIcon,
  IndentIncreaseIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  ListTodoIcon,
  MaximizeIcon,
  MinimizeIcon,
  MinusIcon,
  PilcrowIcon,
  QuoteIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  SquareCodeIcon,
  StrikethroughIcon,
  SubscriptIcon,
  SuperscriptIcon,
  TableIcon,
  UnderlineIcon,
  Undo2Icon,
} from "../icons/core";

import { applyImageAlign, selectedImage } from "./image";

import type { Editor } from "./engine";
import type { ImageAlign } from "./image";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { IconComponent } from "../icons/shared";

/**
 * Every tool the editor can render. Phase 2 shipped the first thirteen — the marks/blocks every editor
 * on earth ships, plus history; phase 3 adds Tier 2, which is what turns `"full"` into a full toolbar.
 *
 * Ordering here is the DECLARATION order, not the toolbar order; the toolbar's order and grouping is
 * {@link TOOLBAR_PRESETS}, because the same tool sits in different groups in different presets.
 */
export type RichTextTool =
  // phase 2 · Tier 1
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "clearFormat"
  | "blockType"
  | "bulletList"
  | "orderedList"
  | "indent"
  | "outdent"
  | "link"
  | "undo"
  | "redo"
  // phase 3 · Tier 2
  | "blockquote"
  | "hr"
  | "code"
  | "codeBlock"
  | "codeLanguage"
  | "taskList"
  | "alignLeft"
  | "alignCenter"
  | "alignRight"
  | "alignJustify"
  | "superscript"
  | "subscript"
  | "image"
  | "table"
  // phase 9 · colour
  | "textColor"
  | "highlight"
  // phase 10 · the view — a tool that changes the CHROME rather than the document
  | "fullscreen";

/** Which extension a tool's command needs. Drives the dev-warn when a caller lists a tool whose
 *  extension is absent — never a silent no-op button, which is the one outcome worse than an error. */
export type ExtensionKey =
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "heading"
  | "bulletList"
  | "orderedList"
  | "listItem"
  | "link"
  | "undoRedo"
  | "blockquote"
  | "horizontalRule"
  | "code"
  | "codeBlock"
  | "taskList"
  | "taskItem"
  | "textAlign"
  | "superscript"
  | "subscript"
  | "image"
  | "table"
  | "textColor"
  | "highlight";

/**
 * How a tool renders, and — for the first two — what it MEANS.
 *
 * `toggle` vs `action` is not a rendering distinction (both are icon buttons); it is an ARIA one. A
 * toggle has an on state and announces `aria-pressed`; an action does not, and `aria-pressed="false"`
 * on one would claim to be a toggle that is currently off, which is a lie about its role. Keeping it
 * here rather than in a side-set at the render site is AGENTS §4: the member owns every behaviour
 * derived from it, in ONE table.
 */
export type ToolKind = "toggle" | "action" | "select" | "popover" | "view";

/**
 * Which kinds have an ON state — i.e. which buttons carry `aria-pressed`.
 *
 * A `Record<ToolKind, …>` rather than a `kind === "toggle" || kind === "view"` at the call site, for
 * the reason `Toolbar.tsx` already records about the `ACTION_ONLY` set it deleted: a hand-written
 * membership list is a second table that drifts from the one it describes. Exhaustive, so a kind added
 * later cannot ship without answering this question — and answering it wrong is an `action` announcing
 * `aria-pressed="false"`, which is a lie about its role.
 */
const PRESSABLE_KIND: Record<ToolKind, boolean> = { toggle: true, view: true, action: false, select: false, popover: false };

/** Whether a tool's button announces `aria-pressed` — see {@link PRESSABLE_KIND}. */
export function isPressable(id: RichTextTool): boolean {
  return PRESSABLE_KIND[TOOL_REGISTRY[id].kind];
}

/**
 * The two tools that render as a `<Select>`, and the three that open a surface.
 *
 * `Extract` rather than a fresh string union, so a rename in {@link RichTextTool} fails to compile here
 * instead of quietly producing a member that matches nothing. They are still written out by hand:
 * {@link TOOL_REGISTRY} is annotated `Record<RichTextTool, ToolSpec>` — which is what makes it
 * exhaustive — and that annotation widens every `kind` to {@link ToolKind}, so the set cannot be
 * derived from the table by type.
 *
 * They live beside the table rather than in `Toolbar.tsx` because they are facts ABOUT the table, and
 * phase 4 gave them a second reader: the slash menu also has to know that `image` opens a surface
 * rather than running a command.
 */
export type SelectTool = Extract<RichTextTool, "blockType" | "codeLanguage">;
export type PopoverTool = Extract<RichTextTool, "link" | "image" | "table" | "textColor" | "highlight">;
/**
 * The tools whose effect is on the CHROME rather than on the document — today just `fullscreen`.
 *
 * They are the third kind the host has to dispatch, and they are dispatched for the same reason the
 * popover tools are: the strip is memoised on a snapshot of the EDITOR, and neither the open surface
 * nor the size of the box is a fact about the editor. `run` is inert on every one of them, exactly as
 * it is on `link`.
 */
export type ViewTool = Extract<RichTextTool, "fullscreen">;

/* Each membership set is derived from a `Record<Tool, true>` rather than written as an array, because a
 * record is EXHAUSTIVE: a member added to either union above fails to compile until it is listed here,
 * where an array would silently miss it and the tool would render as a plain button with a dead
 * command. The `Set` is what the guards actually read — a bare `in` check is banned
 * (`unicorn/no-computed-property-existence-check`), and repeated `===` comparisons are too. */
const SELECT_TOOL_SET: Record<SelectTool, true> = { blockType: true, codeLanguage: true };
const POPOVER_TOOL_SET: Record<PopoverTool, true> = { link: true, image: true, table: true, textColor: true, highlight: true };
const VIEW_TOOL_SET: Record<ViewTool, true> = { fullscreen: true };

const SELECT_TOOLS = new Set<string>(Object.keys(SELECT_TOOL_SET));
const POPOVER_TOOLS = new Set<string>(Object.keys(POPOVER_TOOL_SET));
const VIEW_TOOLS = new Set<string>(Object.keys(VIEW_TOOL_SET));

export function isSelectTool(id: RichTextTool): id is SelectTool {
  return SELECT_TOOLS.has(id);
}

/**
 * The chrome state the view tools read, **keyed by the tool that owns it** — so `view[id]` IS that
 * tool's on state and nothing anywhere re-derives a behaviour from the id string (AGENTS §4). A second
 * view tool adds a member here by adding one to {@link ViewTool}, and the type makes the host supply
 * it.
 */
export type RichTextViewState = Record<ViewTool, boolean>;

export function isViewTool(id: RichTextTool): id is ViewTool {
  return VIEW_TOOLS.has(id);
}

/**
 * Every surface the one-at-a-time popover channel can show.
 *
 * {@link PopoverTool} is the half that is ALSO a toolbar tool; `hrColor` and `cellColor` are surfaces
 * with no button on the band at all, because a divider's layout ops and a table's style axes are
 * deliberately not tool members — a dozen permanently-greyed buttons in every band toolbar is what
 * `TableToolbar` and `LinkToolbar` already refused, and the same argument covers both. They still
 * travel on the shared channel, because "which surface is showing" has exactly one answer
 * (`RichTextEditor`'s `popover` state).
 *
 * `cellColor` is reached from the table menu's *Cell fill* row (both surfaces of it), and it writes
 * every cell in the current selection — see `ColorPopover`'s `cell` target.
 */
export type PopoverSurface = PopoverTool | "hrColor" | "cellColor";

export function isPopoverTool(id: RichTextTool): id is PopoverTool {
  return POPOVER_TOOLS.has(id);
}

/**
 * A tool's entry in the **slash menu** — declared by the MEMBER, in the same table that owns its
 * glyph, its label and its command (AGENTS §4). A tool with no entry does not appear there, and the
 * absence IS the membership rule: `bold` at an empty caret formats nothing, `undo` is not something
 * anyone inserts, and neither declares one. A tool added in a later phase joins the menu by adding
 * this field, and there is no second list to keep in step.
 *
 * The menu's ORDER is the registry's declaration order for the same reason — a hand-written order is a
 * list that can drift from the table it describes.
 */
export interface SlashEntry {
  /**
   * Extra words the menu matches, **beyond the tool's own translated label** (which is always matched,
   * so a translated menu still filters in its own language).
   *
   * Deliberately NOT in `labels.ts`. A keyword is a search alias, not copy a user reads: nothing here
   * is ever rendered, so a translator overriding it could only take aliases AWAY from the label match
   * that already works. `docs/i18n-policy.md`'s line is what a user is shown, and this is not that.
   */
  keywords: readonly string[];
}

/**
 * The label keys a tool may name — the **string-valued ones only**.
 *
 * Typed against the table rather than as `string`, so a renamed label key fails to compile HERE
 * instead of rendering `undefined` as a button's accessible name. The `extends string` filter is the
 * load-bearing half: a bare `keyof` also admits `shortcut`, which is a `(ctx) => string`, and every
 * consumer then has to widen to `string | Function` and hand a function to `aria-label`. The type
 * should say what is true — a tool names a plain label, never a sentence with a hole in it.
 */
export type StringLabelKey = {
  [K in keyof typeof RICH_TEXT_EDITOR_LABELS]: (typeof RICH_TEXT_EDITOR_LABELS)[K] extends string ? K : never;
}[keyof typeof RICH_TEXT_EDITOR_LABELS];

export interface ToolSpec {
  /** From `../icons/core` — never an inline `<svg>` (`icons:check` fails one in `src/`). `blockType`
   *  has none: it renders as a `<Select>` showing the current block's name, so a glyph would be
   *  decoration competing with the text that already says it. */
  icon?: IconComponent;
  /**
   * The glyph shown while the tool is ON, where the two states are different ACTIONS rather than one
   * state — `fullscreen` is the only tool with that shape and it is why this exists. Bold looks bold
   * when it is on and its glyph never changes, because "bold" is what it is either way; a maximise
   * button in full screen is a MINIMISE button, and drawing the expand arrows there is telling the
   * user the wrong thing about what pressing it does.
   *
   * The accessible NAME does not flip with it. `aria-pressed` already carries the state, and a control
   * that renames itself on press is a control a screen-reader user cannot find twice — so the tooltip
   * still reads *Full screen*, exactly as Bold's still reads *Bold*.
   */
  iconActive?: IconComponent;
  /** Key into {@link RICH_TEXT_EDITOR_LABELS} — the accessible name AND the tooltip. */
  label: StringLabelKey;
  /**
   * Display only. **Tiptap owns the actual keymap**, so this string never binds anything; it is what
   * the tooltip shows after the name. Written with the platform-neutral `Mod` that Tiptap itself
   * uses, and rendered per-platform at the call site — a hard-coded `⌘` would be wrong on Windows
   * and a hard-coded `Ctrl` wrong on macOS.
   */
  shortcut?: string;
  /** Extensions whose absence makes {@link run} a no-op. */
  requires: readonly ExtensionKey[];
  kind: ToolKind;
  /** Run the command. Always through a chain that re-focuses, or the click leaves the editor blurred
   *  and the next keystroke goes nowhere. */
  run: (editor: Editor) => void;
  /** Is the tool's state currently ON. History tools are never "active" — they are actions, not
   *  states — so they answer `false` rather than being allowed to omit this and have the toolbar
   *  guess. */
  isActive: (editor: Editor) => boolean;
  /** Is the tool currently unavailable. Only history and indent/outdent have a real answer here; for
   *  the rest, `can()` would report false on an empty selection and grey out the whole toolbar. */
  isDisabled?: (editor: Editor) => boolean;
  /** The tool's slash-menu entry, or absent when it has none — see {@link SlashEntry}. */
  slash?: SlashEntry;
}

/* Every `run` goes through `focus()` first. A toolbar button has already prevented its own mousedown
 * (so the selection survives the press), but the editor still needs to be told it is the focus target
 * again before a command that moves the caret — otherwise formatting applies and the user's next
 * keystroke lands in the page, not the document. */
const chain = (editor: Editor) => editor.chain().focus();

/**
 * The list-item node the caret actually sits in.
 *
 * A task list's item is `taskItem`, not `listItem` — two different node types, and `sinkListItem` /
 * `liftListItem` take the type by NAME. So `indent`/`outdent` hard-coded to `"listItem"` were dead
 * inside a checklist: `can()` answered `false`, the buttons greyed, and the tools looked broken while
 * `Tab`/`Shift-Tab` (which `TaskItem` binds to the SAME commands, passing its own name) kept working.
 * That mismatch is the whole bug — the caret has to choose the name.
 */
const itemType = (editor: Editor) => (editor.isActive("taskItem") ? "taskItem" : "listItem");

/**
 * Clear formatting over the selection — or, when there is none, over the **whole block the caret
 * sits in**.
 *
 * The expansion is not a nicety, it is the fix for a half-press. `unsetAllMarks` returns early on an
 * empty selection and `clearNodes` does not, so a caret-only press used to demote the heading and
 * leave every mark exactly where it was: half a clear, and the half nobody asked for. The whole
 * block is the only honest reading — the alternative, disabling the button without a selection,
 * turns the common case ("fix this one pasted paragraph") into select-then-press.
 *
 * The caret is restored by **offset within the block, not by position**: `clearNodes` can lift the
 * block out of a list, which shifts every position after it, so the old number would land somewhere
 * else.
 */
function clearFormatting(editor: Editor): void {
  const { selection } = editor.state;
  if (!selection.empty) {
    chain(editor).unsetAllMarks().clearNodes().run();
    return;
  }
  const { $from } = selection;
  const offset = $from.pos - $from.start();
  chain(editor)
    .setTextSelection({ from: $from.start(), to: $from.end() })
    .unsetAllMarks()
    .clearNodes()
    .command(({ tr, commands }) => {
      const $caret = tr.selection.$from;
      return commands.setTextSelection(Math.min($caret.start() + offset, $caret.end()));
    })
    .run();
}

/**
 * Which of the four alignments the caret's block currently has — the ONE place that question is
 * answered, so the four tools cannot disagree about it.
 *
 * **It needs a helper because the unaligned state has no attribute.** `TextAlign`'s `defaultAlignment`
 * is `null` at 3.30.1 (read from the source, not the docs), so a paragraph nobody has aligned carries
 * no `textAlign` at all and `isActive({ textAlign: "left" })` is FALSE on it. Four independent reads
 * would therefore light *none* of the four buttons on a fresh document — a question with four visible
 * answers and no answer selected. Configuring `defaultAlignment: "left"` instead was measured and
 * rejected: the extension's `renderHTML` emits the style whenever the value is truthy, so every
 * paragraph in every document would gain `style="text-align: left"`.
 *
 * Unset is reported as `left` because that is what an unaligned block RENDERS as in an LTR document.
 * A right-to-left document would want the opposite, and there is no RTL story in this component yet;
 * when there is, this function is the one place it lands.
 *
 * **A selected image answers first, and that is what makes the align tools reach two things.** An
 * image is not in `TextAlign`'s `types` and cannot be — `text-align` on an `<img>` positions nothing
 * (see `extensions.ts`) — so it carries its own `data-align`. Minting three more tools for it was the
 * alternative and it is worse twice over: two vocabularies for one question, and three buttons that
 * are dead on every document without a picture in it. One question, one set of buttons, two storage
 * sites, and this is the only place that knows there are two.
 */
function activeAlignment(editor: Editor): "left" | "center" | "right" | "justify" {
  const image = selectedImage(editor);
  if (image) return image.align;
  if (editor.isActive({ textAlign: "center" })) return "center";
  if (editor.isActive({ textAlign: "right" })) return "right";
  if (editor.isActive({ textAlign: "justify" })) return "justify";
  return "left";
}

/** Align whatever is selected — a picture by its margins, a block by its `text-align`. See
 *  {@link activeAlignment} for why one tool answers for both. */
function align(editor: Editor, to: ImageAlign): void {
  if (selectedImage(editor)) {
    applyImageAlign(editor, to);
    return;
  }
  // `left` UNSETS rather than setting, for text and for images alike — see the `alignLeft` entry.
  if (to === "left") chain(editor).unsetTextAlign().run();
  else chain(editor).setTextAlign(to).run();
}

export const TOOL_REGISTRY: Record<RichTextTool, ToolSpec> = {
  bold: {
    icon: BoldIcon,
    label: "bold",
    shortcut: "Mod+B",
    requires: ["bold"],
    kind: "toggle",
    run: (e) => chain(e).toggleBold().run(),
    isActive: (e) => e.isActive("bold"),
  },
  italic: {
    icon: ItalicIcon,
    label: "italic",
    shortcut: "Mod+I",
    requires: ["italic"],
    kind: "toggle",
    run: (e) => chain(e).toggleItalic().run(),
    isActive: (e) => e.isActive("italic"),
  },
  underline: {
    icon: UnderlineIcon,
    label: "underline",
    shortcut: "Mod+U",
    requires: ["underline"],
    kind: "toggle",
    run: (e) => chain(e).toggleUnderline().run(),
    isActive: (e) => e.isActive("underline"),
  },
  strike: {
    icon: StrikethroughIcon,
    label: "strike",
    shortcut: "Mod+Shift+S",
    requires: ["strike"],
    kind: "toggle",
    run: (e) => chain(e).toggleStrike().run(),
    isActive: (e) => e.isActive("strike"),
  },
  clearFormat: {
    icon: RemoveFormattingIcon,
    label: "clearFormat",
    requires: [],
    kind: "action",
    // BOTH halves, deliberately: `unsetAllMarks` drops bold/italic/link but leaves the block a
    // heading, and `clearNodes` drops the heading but leaves the marks. A "clear formatting" that
    // left one of the two behind would be the button people press twice and still not trust.
    //
    // **The link mark goes with the rest, and that is the decision** (owner, 2026-08-13). Tiptap's
    // Link declares no `clearable: false`, so `unsetAllMarks` already removes it; this comment
    // exists because Google Docs and Word both KEEP hyperlinks through their own "clear
    // formatting", so the opposite is what a reader is likely to assume. Here a link IS formatting:
    // the text stays, the href goes.
    run: clearFormatting,
    // An ACTION, not a state — it has no "on".
    isActive: () => false,
  },

  blockType: {
    label: "blockType",
    requires: ["heading"],
    kind: "select",
    // Driven by the Select's own onChange, which calls `setBlockType` directly with the chosen
    // member. A `run` that toggled something would be a second, contradictory way to reach the same
    // state — so this one is deliberately inert and the Select owns it.
    run: () => {},
    isActive: () => false,
  },
  bulletList: {
    icon: ListIcon,
    label: "bulletList",
    shortcut: "Mod+Shift+8",
    requires: ["bulletList", "listItem"],
    kind: "toggle",
    run: (e) => chain(e).toggleBulletList().run(),
    isActive: (e) => e.isActive("bulletList"),
    slash: { keywords: ["bullet", "unordered", "ul", "point"] },
  },
  orderedList: {
    icon: ListOrderedIcon,
    label: "orderedList",
    shortcut: "Mod+Shift+7",
    requires: ["orderedList", "listItem"],
    kind: "toggle",
    run: (e) => chain(e).toggleOrderedList().run(),
    isActive: (e) => e.isActive("orderedList"),
    slash: { keywords: ["numbered", "ordered", "ol", "number"] },
  },
  indent: {
    icon: IndentIncreaseIcon,
    label: "indent",
    requires: ["listItem"],
    kind: "action",
    // Indent in a ProseMirror document is list NESTING, not a margin — there is no indent property
    // to increment on a paragraph. So it sinks the list item, and is unavailable outside a list
    // rather than pretending to do something.
    run: (e) => chain(e).sinkListItem(itemType(e)).run(),
    isActive: () => false,
    isDisabled: (e) => !e.can().sinkListItem(itemType(e)),
  },
  outdent: {
    icon: IndentDecreaseIcon,
    label: "outdent",
    requires: ["listItem"],
    kind: "action",
    run: (e) => chain(e).liftListItem(itemType(e)).run(),
    isActive: () => false,
    isDisabled: (e) => !e.can().liftListItem(itemType(e)),
  },

  link: {
    icon: LinkIcon,
    label: "link",
    shortcut: "Mod+K",
    requires: ["link"],
    kind: "popover",
    // Opening the popover is the Toolbar's job (it owns the trigger and the saved range), so `run` is
    // inert for the same reason `blockType`'s is.
    run: () => {},
    isActive: (e) => e.isActive("link"),
  },

  undo: {
    icon: Undo2Icon,
    label: "undo",
    shortcut: "Mod+Z",
    requires: ["undoRedo"],
    kind: "action",
    run: (e) => chain(e).undo().run(),
    isActive: () => false,
    isDisabled: (e) => !e.can().undo(),
  },
  redo: {
    icon: Redo2Icon,
    label: "redo",
    shortcut: "Mod+Shift+Z",
    requires: ["undoRedo"],
    kind: "action",
    run: (e) => chain(e).redo().run(),
    isActive: () => false,
    isDisabled: (e) => !e.can().redo(),
  },

  /* ---------------------------------------------------------------- phase 3 · Tier 2 */

  blockquote: {
    icon: QuoteIcon,
    label: "blockquote",
    shortcut: "Mod+Shift+B",
    requires: ["blockquote"],
    kind: "toggle",
    run: (e) => chain(e).toggleBlockquote().run(),
    isActive: (e) => e.isActive("blockquote"),
    slash: { keywords: ["quote", "citation", "blockquote"] },
  },
  hr: {
    icon: MinusIcon,
    label: "hr",
    requires: ["horizontalRule"],
    kind: "action",
    // A rule has no text position of its own, so the caret lands on the gapcursor beside it —
    // which is why `prose.ts` has to PAINT `.ProseMirror-gapcursor`. Without that paint this tool
    // reads as "inserts a line and loses the cursor".
    run: (e) => chain(e).setHorizontalRule().run(),
    isActive: () => false,
    slash: { keywords: ["divider", "rule", "separator", "line", "hr"] },
  },
  code: {
    icon: CodeIcon,
    label: "code",
    shortcut: "Mod+E",
    requires: ["code"],
    kind: "toggle",
    run: (e) => chain(e).toggleCode().run(),
    isActive: (e) => e.isActive("code"),
  },
  codeBlock: {
    icon: SquareCodeIcon,
    label: "codeBlock",
    shortcut: "Mod+Alt+C",
    requires: ["codeBlock"],
    kind: "toggle",
    run: (e) => chain(e).toggleCodeBlock().run(),
    isActive: (e) => e.isActive("codeBlock"),
    slash: { keywords: ["code", "snippet", "pre", "monospace"] },
  },
  codeLanguage: {
    label: "codeLanguage",
    requires: ["codeBlock"],
    kind: "select",
    // The Select owns it, same as `blockType` — see that member.
    run: () => {},
    isActive: () => false,
    // The one tool whose availability is a QUESTION rather than a capability: a language picker
    // outside a code block has no node to write the attribute onto. Painted through `data-disabled`
    // by the toolbar, never the `disabled:` variant, which Base UI's toolbar button never emits.
    isDisabled: (e) => !e.isActive("codeBlock"),
  },
  taskList: {
    icon: ListTodoIcon,
    label: "taskList",
    shortcut: "Mod+Shift+9",
    requires: ["taskList", "taskItem"],
    kind: "toggle",
    run: (e) => chain(e).toggleTaskList().run(),
    isActive: (e) => e.isActive("taskList"),
    slash: { keywords: ["todo", "task", "checkbox", "checklist"] },
  },

  // Four members of ONE question, so exactly one is active at a time and the preset groups them
  // together — see {@link activeAlignment} for why "exactly one" needs a helper rather than four
  // independent `isActive` reads.
  alignLeft: {
    icon: AlignLeftIcon,
    label: "alignLeft",
    shortcut: "Mod+Shift+L",
    requires: ["textAlign"],
    kind: "toggle",
    // **UNSETS rather than setting `left`.** `TextAlign`'s `renderHTML` writes the style attribute
    // whenever the value is truthy, so `setTextAlign("left")` would stamp `style="text-align: left"`
    // onto a block that was already rendering left — bloat in every saved document, and a `value`
    // that changed without the text changing. Left is the resting state; returning to it is a reset.
    run: (e) => align(e, "left"),
    isActive: (e) => activeAlignment(e) === "left",
  },
  alignCenter: {
    icon: AlignCenterIcon,
    label: "alignCenter",
    shortcut: "Mod+Shift+E",
    requires: ["textAlign"],
    kind: "toggle",
    run: (e) => align(e, "center"),
    isActive: (e) => activeAlignment(e) === "center",
  },
  alignRight: {
    icon: AlignRightIcon,
    label: "alignRight",
    shortcut: "Mod+Shift+R",
    requires: ["textAlign"],
    kind: "toggle",
    run: (e) => align(e, "right"),
    isActive: (e) => activeAlignment(e) === "right",
  },
  alignJustify: {
    icon: AlignJustifyIcon,
    label: "alignJustify",
    shortcut: "Mod+Shift+J",
    requires: ["textAlign"],
    kind: "toggle",
    run: (e) => chain(e).setTextAlign("justify").run(),
    isActive: (e) => activeAlignment(e) === "justify",
    // The one member of the question a picture has no answer to: justification distributes the space
    // BETWEEN a line's words, and an image has neither. Disabled rather than silently no-op, because a
    // button that runs and does nothing is the failure AGENTS §4 singles out as worse than an error.
    isDisabled: (e) => selectedImage(e) !== undefined,
  },

  // **The exclusivity is enforced HERE because the schema does not enforce it.** Neither mark
  // declares `excludes` upstream (checked at 3.30.1), so without the unset a character could carry
  // both and render as a superscript inside a subscript. Unsetting the sibling first is also why
  // these are toggles rather than one three-member question: "neither" is the resting state, and the
  // user reaches it by pressing the lit button again.
  superscript: {
    icon: SuperscriptIcon,
    label: "superscript",
    shortcut: "Mod+.",
    requires: ["superscript"],
    kind: "toggle",
    run: (e) => chain(e).unsetSubscript().toggleSuperscript().run(),
    isActive: (e) => e.isActive("superscript"),
  },
  subscript: {
    icon: SubscriptIcon,
    label: "subscript",
    shortcut: "Mod+,",
    requires: ["subscript"],
    kind: "toggle",
    run: (e) => chain(e).unsetSuperscript().toggleSubscript().run(),
    isActive: (e) => e.isActive("subscript"),
  },

  image: {
    icon: ImageIcon,
    label: "image",
    requires: ["image"],
    kind: "popover",
    // Inert for the same reason `link`'s is: the surface is opened by the host, which owns both the
    // open state and the saved range.
    run: () => {},
    isActive: (e) => e.isActive("image"),
    slash: { keywords: ["picture", "photo", "img", "media"] },
  },
  table: {
    icon: TableIcon,
    label: "table",
    requires: ["table"],
    kind: "popover",
    run: () => {},
    // Not decoration: the popover's CONTENT switches on this — an insert grid outside a table, the
    // op list inside one. One tool rather than a dozen conditional buttons.
    isActive: (e) => e.isActive("table"),
    slash: { keywords: ["grid", "rows", "columns", "spreadsheet"] },
  },

  textColor: {
    // `Baseline` is the A-with-a-bar glyph every editor uses for this — Lucide's own name for it.
    // NOT `Palette`, which is what a picker that emits a VALUE would wear, and this one emits a name.
    icon: BaselineIcon,
    label: "textColor",
    requires: ["textColor"],
    kind: "popover",
    // Inert like every popover tool: the surface is opened by the host, which owns the open state and
    // the saved range.
    run: () => {},
    isActive: (e) => e.isActive("textColor"),
    // **No `slash` entry, for both colour tools.** The slash menu inserts a BLOCK at an empty caret;
    // a colour applies to a run that is already there, so it would offer a command whose effect is
    // invisible at the moment it is reachable. Same reason `bold` has no entry.
  },
  highlight: {
    icon: HighlighterIcon,
    label: "highlight",
    requires: ["highlight"],
    kind: "popover",
    run: () => {},
    isActive: (e) => e.isActive("highlight"),
  },
  /**
   * The one tool that formats nothing.
   *
   * `requires: []` is honest rather than lazy: full screen is a property of the BOX, so there is no
   * extension whose absence could make it a no-op — which is also why `warnMissingExtensions` has
   * nothing to say about it. `run` is inert and `isActive` answers `false` for the same reason
   * `link`'s do: the editor cannot know either answer. The host dispatches it through
   * {@link isViewTool} and supplies the on state from {@link RichTextViewState}.
   *
   * **No `slash` entry.** The slash menu inserts and converts BLOCKS — every row there changes the
   * document, and a row that resized the window instead would be the one command in the menu you
   * cannot undo with ⌘Z.
   */
  fullscreen: {
    icon: MaximizeIcon,
    iconActive: MinimizeIcon,
    label: "fullscreen",
    requires: [],
    kind: "view",
    run: () => {},
    isActive: () => false,
  },
};

/**
 * The block types the `blockType` Select offers. A closed set with its own union, so the Select's
 * `value` is checked against it — never a bare `string` that could carry a level the schema has no
 * node for.
 *
 * Heading levels stop at 3 deliberately: StarterKit's `heading` allows 1–6, but a document with six
 * heading ranks is an outline nobody can hold, and the reference's own text-style menu stops at 3.
 */
export type RichTextBlockType = "paragraph" | "heading1" | "heading2" | "heading3";

export interface BlockTypeSpec {
  label: StringLabelKey;
  /**
   * The glyph the SLASH MENU shows for this member — the toolbar's `blockType` control is a
   * `<Select>` and deliberately has none (see the `blockType` member of {@link TOOL_REGISTRY}: there
   * the text already says it, so a glyph would be decoration competing with it). A menu row is not a
   * select option: it sits in a list of a dozen other insertions, and the glyph is what makes it
   * findable at a glance.
   */
  icon: IconComponent;
  apply: (editor: Editor) => void;
  isActive: (editor: Editor) => boolean;
  /** Same field, same meaning as {@link ToolSpec.slash}. Every block member declares one, because
   *  converting the current block IS the thing a slash menu is most used for. */
  slash: SlashEntry;
}

/** The one table mapping a block member to its schema node + attrs. Same rule as `TOOL_REGISTRY`:
 *  the member owns the behaviour, so nothing parses `"heading1"` for its trailing digit. */
export const BLOCK_TYPES: Record<RichTextBlockType, BlockTypeSpec> = {
  paragraph: {
    label: "paragraph",
    icon: PilcrowIcon,
    apply: (e) => chain(e).setParagraph().run(),
    isActive: (e) => e.isActive("paragraph"),
    slash: { keywords: ["text", "body", "plain", "p"] },
  },
  heading1: {
    label: "heading1",
    icon: Heading1Icon,
    apply: (e) => chain(e).setHeading({ level: 1 }).run(),
    isActive: (e) => e.isActive("heading", { level: 1 }),
    slash: { keywords: ["h1", "title", "big"] },
  },
  heading2: {
    label: "heading2",
    icon: Heading2Icon,
    apply: (e) => chain(e).setHeading({ level: 2 }).run(),
    isActive: (e) => e.isActive("heading", { level: 2 }),
    slash: { keywords: ["h2", "subtitle", "section"] },
  },
  heading3: {
    label: "heading3",
    icon: Heading3Icon,
    apply: (e) => chain(e).setHeading({ level: 3 }).run(),
    isActive: (e) => e.isActive("heading", { level: 3 }),
    slash: { keywords: ["h3", "subsection"] },
  },
};

/** Declaration order for the Select's option list. */
export const BLOCK_TYPE_ORDER: readonly RichTextBlockType[] = ["paragraph", "heading1", "heading2", "heading3"];

/* ------------------------------------------------------------------ code block language */

/**
 * The languages the `codeLanguage` Select offers — a closed union for the same reason
 * {@link RichTextBlockType} is one, and deliberately NOT highlight.js's ~190 open string ids.
 *
 * **These paint.** For a long time they did not — the Select wrote an attribute nothing rendered, so
 * all eleven members looked identical and the control was decorative. `CodeBlockLowlight` (see
 * `engine.ts`) now colours the block from five `--color-prose-syntax-*` roles.
 *
 * Three facts the `attr` column carries, none of them obvious:
 *
 * - Each string is a real highlight.js name **or alias** — `html` is an alias of `xml`, `tsx` of
 *   `typescript` — which is what lets nine registered grammars serve eleven members.
 *   `highlight.test.ts` asserts every non-null `attr` resolves, so this table and that list cannot
 *   drift apart. (Consequence worth stating: `tsx` and `typescript` share ONE grammar, so a `.tsx`
 *   block's JSX highlights as TypeScript expressions. A naming fact, not a defect.)
 * - The attribute round-trips as `<pre><code class="language-ts">` **exactly as before**, because the
 *   paint is a ProseMirror decoration and never enters the document. That is what left every stored
 *   document, the sanitizer and all four round-trip cases below untouched — and it is also the limit:
 *   a document rendered through `RichTextContent`, with no editor view, shows plain code.
 * - `plain`'s `attr` is `null` and means *no grammar*. It is enforced by REFUSING auto-detection in
 *   `engine.ts`, not by configuring a default — the plugin would otherwise guess a language for it,
 *   and for any unrecognised `language-*` too.
 */
export type RichTextCodeLanguage = "plain" | "bash" | "css" | "html" | "javascript" | "json" | "markdown" | "python" | "sql" | "tsx" | "typescript";

/**
 * Member → the value written to the node's `language` attribute. The ONE table, same rule as
 * {@link BLOCK_TYPES}: nothing derives a second answer from the member's spelling.
 *
 * **The display names are not copy and are not in `labels.ts`**, on the same grounds as the keyboard
 * shortcut glyphs: `TypeScript` and `JSON` are proper nouns, and a translator overriding them could
 * only make them wrong. `plain` is the exception — it is a word, so its name comes from the label
 * table and this entry carries no `name`.
 */
export const CODE_LANGUAGES: Record<RichTextCodeLanguage, { name?: string; attr: string | null }> = {
  // `null`, not `"plain"`: it is `CodeBlock`'s own attribute default, so choosing it produces a bare
  // `<pre><code>` rather than a `class="language-plain"` no renderer knows.
  plain: { attr: null },
  bash: { name: "Bash", attr: "bash" },
  css: { name: "CSS", attr: "css" },
  html: { name: "HTML", attr: "html" },
  javascript: { name: "JavaScript", attr: "javascript" },
  json: { name: "JSON", attr: "json" },
  markdown: { name: "Markdown", attr: "markdown" },
  python: { name: "Python", attr: "python" },
  sql: { name: "SQL", attr: "sql" },
  tsx: { name: "TSX", attr: "tsx" },
  typescript: { name: "TypeScript", attr: "typescript" },
};

/** Declaration order for the Select's option list — `plain` first, then alphabetical. */
export const CODE_LANGUAGE_ORDER: readonly RichTextCodeLanguage[] = [
  "plain",
  "bash",
  "css",
  "html",
  "javascript",
  "json",
  "markdown",
  "python",
  "sql",
  "tsx",
  "typescript",
];

/**
 * Which member the caret's code block currently carries.
 *
 * A document can arrive holding a language this union does not name — pasted HTML, or a document
 * authored against a different editor. That is read as `plain` rather than crashing or widening the
 * type, and the unknown attribute survives untouched until the user actually picks something: a
 * Select cannot display a value it has no option for, and silently REWRITING the attribute to make
 * the control look right would edit the caller's document to suit our chrome.
 */
export function readCodeLanguage(editor: Editor): RichTextCodeLanguage {
  const attr = editor.getAttributes("codeBlock").language as unknown;
  if (typeof attr !== "string") return "plain";
  return CODE_LANGUAGE_ORDER.find((key) => CODE_LANGUAGES[key].attr === attr) ?? "plain";
}

/**
 * The presets. **Named arrays, not a separate code path** — so `"full"` and a hand-written array
 * cannot diverge in behaviour, which is the whole reason `toolbar` accepts both spellings of the same
 * thing.
 *
 * The nesting IS the visual grouping: each inner array becomes one `Toolbar.Group`, separated from
 * its neighbours by a `<Separator orientation="vertical">`.
 */
export const TOOLBAR_PRESETS: Record<"basic" | "full", readonly (readonly RichTextTool[])[]> = {
  /** What a comment box needs and nothing more. */
  basic: [["bold", "italic", "underline"], ["bulletList", "orderedList"], ["link"]],
  /**
   * Everything Tier 1 + Tier 2 ships. Later phases extend this array; `basic` is deliberately frozen —
   * it is what a comment box needs, and a preset that grows every phase would eventually put a table
   * button in a comment box.
   *
   * Grouping is the argument the strip makes: text style · marks · scripts · alignment · lists ·
   * blocks · insertions · history. `codeLanguage` sits beside `codeBlock` because it is that tool's
   * second half, and it is inert (greyed) everywhere else.
   */
  full: [
    ["blockType"],
    ["bold", "italic", "underline", "strike", "code"],
    // Colour sits with the marks it composes with rather than with the insertions, and in its own
    // group because both members open a surface: a strip where a press sometimes formats and
    // sometimes opens a grid reads better when the two kinds are not interleaved.
    ["textColor", "highlight"],
    ["superscript", "subscript"],
    ["alignLeft", "alignCenter", "alignRight", "alignJustify"],
    ["bulletList", "orderedList", "taskList", "indent", "outdent"],
    ["blockquote", "codeBlock", "codeLanguage", "hr"],
    ["link", "image", "table", "clearFormat"],
    ["undo", "redo"],
    // Its own group, at the end, because it is the one button here that does not touch the document —
    // a view control interleaved with the formatting ones reads as a formatting one.
    ["fullscreen"],
  ],
};

/**
 * What the `toolbar` prop accepts. ONE prop with a `"none"` member — never `showToolbar` +
 * `toolbarItems`, which could express the contradiction `showToolbar={false} toolbarItems={[…]}` and
 * would then need a dev-warn to police a state the type invented (AGENTS §4).
 */
export type RichTextToolbar = "basic" | "full" | "none" | readonly (readonly RichTextTool[])[];

/** Resolve the prop to the grouped array the Toolbar renders. `"none"` resolves to no groups at all,
 *  which is how the read-only renderer and a chrome-less editor share one path. */
export function resolveToolbar(toolbar: RichTextToolbar): readonly (readonly RichTextTool[])[] {
  if (toolbar === "none") return [];
  // Named explicitly rather than `TOOLBAR_PRESETS[toolbar]`: `unicorn/no-unsafe-property-key` rejects
  // a computed key even from a narrowed union, and spelling both members out is what the rule wants.
  if (toolbar === "basic") return TOOLBAR_PRESETS.basic;
  if (toolbar === "full") return TOOLBAR_PRESETS.full;
  return toolbar;
}
