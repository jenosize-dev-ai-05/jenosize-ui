/**
 * `RichTextEditor` — a Field-family control whose value is an HTML document.
 *
 * **Tier A · data-first, flat-only.** There are no public compound parts: no `RichTextEditor.Toolbar`,
 * no `.Content`, not even internally exported (`compound:check` fails a `TIER_A` name that ships any
 * PascalCase component property). The toolbar is configured by data — one `toolbar` prop taking a
 * preset name or a grouped array of tool ids.
 *
 * **And no `useRichText()` hook.** The document lives in the editor; `value`/`onChange` is the whole
 * state channel. That is deliberate and stated here so nobody adds one: an imperative handle is not a
 * `Use*Result` prop, so `state:check` has nothing to check, and a hook owning the doc would diverge
 * from how every other Field control looks to a caller for no capability gain.
 *
 * The caret contract it rests on is `sync.ts`, which is the thing to read first — this file is the
 * chrome around it.
 */
import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { type ColorKind } from "../../lib/color-value";
import { devWarn, warnNeedsName, warnPositiveInt } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { CONTROL_RADIUS, CONTROL_TEXT } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";

import { createRangeAnchor } from "./anchors";
import { BubbleToolbar } from "./BubbleToolbar";
import {
  DEFAULT_RICH_TEXT_COLORS,
  HIGHLIGHT_MARK,
  PROSE_COLOR_LABELS,
  resolveProseColors,
  sameProseColor,
  TEXT_COLOR_MARK,
  type ProseColorValue,
  type RichTextColor,
} from "./color";
import { ColorPopover } from "./ColorPopover";
import { CountBar, type RichTextCount } from "./CountBar";
import { DragHandle, DRAG_GUTTER } from "./DragHandle";
import { EditorContent, useEditor, useEditorState } from "./engine";
import { useExtensions } from "./extensions";
import { FindBar, useFindBar } from "./FindBar";
import { HrToolbar } from "./HrToolbar";
import { ImagePopover } from "./ImagePopover";
import { ImageResizer } from "./ImageResizer";
import { IMAGE_TOOLBAR_GROUPS, ImageToolbar } from "./ImageToolbar";
import { RICH_TEXT_EDITOR_LABELS } from "./labels";
import { LinkPopover } from "./LinkPopover";
import { LinkToolbar } from "./LinkToolbar";
import { useMentionMenu, type MentionSource } from "./MentionMenu";
import { cleanPastedHTML } from "./paste";
import { PROSE, PROSE_MIN_H, PROSE_NUMBERING, PROSE_PAD, type RichTextNumbering } from "./prose";
import { useSlashMenu } from "./SlashMenu";
import { SuggestionMenu, useActiveDescendant } from "./SuggestionMenu";
import { useDocumentSync } from "./sync";
import { TableGrips } from "./TableGrips";
import { TableInsertPopover } from "./TableInsertPopover";
import { TableToolbar } from "./TableToolbar";
import { EMPTY_SNAPSHOT, readSnapshot, snapshotsEqual, ToolbarView, warnMissingExtensions } from "./Toolbar";
import { resolveToolbar, type PopoverSurface, type PopoverTool, type RichTextTool, type RichTextToolbar, type RichTextViewState } from "./tools";
import { usePasteImage, type RichTextPasteImageUrl } from "./use-paste-image";

import type { RichTextEditorLabels } from "./labels";
import type { ControlSize } from "../field/control-size";
import type { PopoverAnchor } from "../popover/Popover";

export type RichTextEditorSize = ControlSize;

/** Both custom modes. A module constant rather than an inline `["solid", "gradient"]` default, which
 *  would be a new array identity on every render and re-run the picker's memos for nothing. */
const DEFAULT_CUSTOM_COLOR_MODES: readonly ColorKind[] = ["solid", "gradient"];

/** One empty array, for the same reason: `savedColors = []` in the destructure would give the Custom
 *  group a new identity every render and re-run its memo on every keystroke. */
const EMPTY_COLORS: readonly ProseColorValue[] = [];

/**
 * How many colours the session remembers.
 *
 * Twelve is a row and a half at the surface's width — enough that a session's working palette is
 * there, few enough that the group stays a group. Oldest out, because the newest is what a user is
 * still working with.
 */
const SESSION_COLOR_LIMIT = 12;

/** Re-exported from the modules where each table lives — a type a caller needs must be reachable from
 *  the component's own module, since that is what the barrels `export *` from. */
export type { RichTextNumbering } from "./prose";
export type { RichTextCount } from "./CountBar";
export type { MentionItem } from "./mention";
export type { MentionSource } from "./MentionMenu";
export type { ProseColorName, ProseColorSlot, ProseColorValue, RichTextColor } from "./color";

/** The extensions actually enabled by `buildExtensions`. Kept beside the editor rather than derived
 *  from the live instance because the dev-warn must fire on the FIRST render, before any transaction. */
const ENABLED_EXTENSIONS: ReadonlySet<string> = new Set([
  "bold",
  "italic",
  "underline",
  "strike",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "link",
  "undoRedo",
  // in StarterKit already — the phase 3 tools that needed a button, not an extension
  "blockquote",
  "horizontalRule",
  "code",
  "codeBlock",
  // added by `buildExtensions`
  "taskList",
  "taskItem",
  "textAlign",
  "superscript",
  "subscript",
  "image",
  "table",
  // phase 9 — our own marks (`color.ts`), always mounted for the same reason `mention` is
  "textColor",
  "highlight",
]);

/**
 * **Full screen travels as a PAIR, and the type is what enforces it.**
 *
 * A controlled `fullscreen` with no `onFullscreenChange` is a mode with no way out: Escape and the
 * toolbar tool both REQUEST the change, the prop keeps answering `true`, and the user is left in an
 * overlay covering their whole screen with no exit at all. That is not a mistake worth a dev-warn —
 * a warning is a note in a console nobody has open while a person is stuck, and this library's own
 * rule is that a hard limit belongs in the type, with the runtime as the second line rather than the
 * first.
 *
 * So the two spellings are the two REAL states: **controlled** (both, and the handler is what makes
 * the exit reachable) or **self-driving** (neither, or the handler alone to observe a mode the editor
 * is running itself). `fullscreen?: never` is what makes the third combination a compile error rather
 * than a support ticket.
 *
 * ---
 *
 * **`fullscreen`** — whether the editor fills the viewport, the whole box and toolbar included, lifted
 * out of the page. Omit it and the `fullscreen` toolbar tool (a member of the `"full"` preset, and
 * listable in any hand-written `toolbar`) drives the editor's own state; pass it and the editor
 * renders what you say, so the mode can come from your own chrome, a keyboard shortcut, or a route.
 * **`onFullscreenChange`** reports every request either way — from the tool, and from **Escape**,
 * which is the exit no button of yours can tell you about. @default false
 *
 * **It is a positioned overlay, not the platform's Fullscreen API, and that is a hard constraint
 * rather than a preference.** `requestFullscreen()` paints only DESCENDANTS of the element it was
 * called on, and every surface this component owns — eight popovers, two caret menus, four floating
 * strips, every tooltip — is PORTALLED to `document.body`. In native fullscreen the entire toolbar's
 * output would be invisible: buttons that open nothing. So the shell goes `fixed inset-0` under the
 * portal layer instead, which leaves all of it working and additionally keeps the browser's own
 * chrome, where ⌘F, the URL bar and the tab strip live.
 *
 * **Entering moves focus into the box and leaving puts it back**, and the page behind goes `inert`
 * for as long as it is covered — see the effects in the component for both, and
 * `docs/components/rich-text-editor.md` § The view for why a covered page that is still tabbable is
 * the defect those two exist to close.
 */
export type RichTextEditorFullscreenProps =
  { fullscreen: boolean; onFullscreenChange: (fullscreen: boolean) => void } | { fullscreen?: never; onFullscreenChange?: (fullscreen: boolean) => void };

export interface RichTextEditorBaseProps {
  /**
   * The document, as an HTML string. Controlled.
   *
   * **Open by design** (`OPEN_BY_DESIGN` in `scripts/check-prop-types.mjs`): an HTML document is a
   * grammar, not a vocabulary we own, so there is no union that could describe it. Inbound safety is
   * the schema's — ProseMirror drops any node or mark it does not know at parse time, which is what
   * makes both this prop and paste safe without a sanitizer. Outbound is the caller's.
   */
  value?: string;
  /** Initial document for the uncontrolled shape. Read on the first render only — Tiptap owns the
   *  document after that, so later changes are ignored rather than silently fighting the user. */
  defaultValue?: string;
  /** Fires with the serialized document on every edit. */
  onChange?: (html: string) => void;
  /** Hint shown while the document is empty. Per-instance CONTENT, so a prop and not a label. */
  placeholder?: string;
  /**
   * Which tools the toolbar carries. ONE prop with a `"none"` member — never `showToolbar` +
   * `toolbarItems`, which could express the contradiction `showToolbar={false} toolbarItems={[…]}`
   * and would then need a dev-warn to police a state the type invented (AGENTS §4).
   *
   * A nested array is the visual grouping: each inner array is one group, separated by a rule.
   * @default "basic"
   */
  toolbar?: RichTextToolbar;
  /**
   * A compact strip that floats over a **text selection** — the same tools, in the same vocabulary as
   * {@link toolbar}, so `"basic"` and a grouped array mean exactly what they mean there.
   *
   * **Off by default**, and that is a decision rather than caution: a formatting strip nobody asked
   * for, appearing over the words they just selected, is the behaviour people turn off first in every
   * editor that ships it on. Turn it on where the toolbar is far away — a full-page document, or an
   * editor with `toolbar="none"`, which is the pairing this exists for.
   *
   * The strip never takes focus, so the selection stays live and visible underneath it.
   * @default "none"
   */
  bubbleToolbar?: RichTextToolbar;
  /**
   * Whether typing `/` at the start of a word opens the **insert menu** at the caret — the block
   * conversions and insertions from the same tables the toolbar renders from, filtered as you type,
   * chosen with ↑/↓ and Enter.
   *
   * A plain boolean because it is an independent switch, not a second answer to what the toolbar shows
   * (AGENTS §4 keeps booleans for exactly that case). The menu's CONTENTS are not configurable: they
   * are every tool that declares a slash entry, which is what stops the menu and the toolbar drifting.
   *
   * It stays out of the way by construction — a `/` mid-word, in a code block, or mid-composition
   * never opens it, and a query that matches nothing closes it rather than sitting over the document.
   * @default true
   */
  slashMenu?: boolean;
  /**
   * Whether markdown shortcuts apply as you type: `# `, `## `, `- `, `1. `, `> `, ` ``` `, `---`,
   * `**bold**`, `*italic*`, `` `code` ``.
   *
   * **Read when the editor is created.** Toggling it on a live editor cannot take effect — the rules
   * are compiled into the schema's plugin list at construction, and rebuilding that under a live
   * document would mean recreating the editor and losing the undo history with it. Changing it after
   * mount warns in dev rather than failing silently. Pasting is unaffected either way: paste rules are
   * a different mechanism and stay on.
   * @default true
   */
  markdownInput?: boolean;
  /**
   * Where the `@` menu's people come from — **and the presence of this function is the switch.**
   *
   * There is no `mentions={true}` beside a list, and no `showMentions` boolean: a directory the
   * library cannot know is the only thing the feature needs, so supplying it turns `@` into a trigger
   * and omitting it leaves `@` a character. A boolean beside the function could express "on, with
   * nothing to show", which is a state the type would have invented (AGENTS §4).
   *
   * It is called with whatever has been typed after the `@` — including the empty string the moment
   * the menu opens, which is the call that fills the list before anyone types. **Debounce inside it if
   * it hits the network**: the library owns the query, the race guard and the pending state; the
   * request is the caller's, because only the caller can cache, abort or retry it.
   *
   * A stored mention parses back with no `mentions` function at all — the node is always in the
   * schema, so a read-only view of a document containing one renders it correctly.
   */
  mentions?: MentionSource;
  /**
   * Whether pasted HTML is cleaned before the schema parses it.
   *
   * What it removes is the source application's THEME — fonts, colours, margins, Word's `mso-`
   * properties — while converting the marks those styles were carrying (`font-weight: 700` and
   * friends) into the bold/italic/underline/strike the schema knows. It also unwraps the
   * `<b style="font-weight:normal">` a Google Docs copy is wrapped in, which is the one that matters:
   * without it, a naive style strip turns an entire pasted document bold.
   *
   * Turn it off to take pasted markup exactly as the schema parses it. This is a cleanup, never a
   * sanitizer — inbound safety is the schema's either way. @default true
   */
  pasteCleanup?: boolean;
  /**
   * What a pasted — or dropped — **URL that points at an image** becomes.
   *
   * `"image"` inserts the picture; `"link"` keeps the anchor a paste has always produced, which is the
   * opt-out for authoring a link *to* an image file. A union rather than a boolean because both
   * outcomes are real answers and the off state deserves a name (AGENTS §4).
   *
   * **A URL naming an image extension is inserted immediately. Any other `http(s)` URL is pasted as a
   * link and then LOADED to find out**, and replaced only if it really is an image. That second half
   * is not defensive engineering: `https://encrypted-tbn0.gstatic.com/images?q=…` is what "Copy image
   * address" gives you on Google Images, and nothing in that string says "image". The cost is a
   * request per pasted URL — sent with `no-referrer`, memoised per editor, and never for a URL you
   * paste twice. Set `"link"` to send none at all.
   *
   * Three things it deliberately does not do: it never fires when the paste **replaces a selection**
   * (that is "link this text"), it never moves the caret when the late replacement lands, and it does
   * not touch a paste that already carries HTML — `Copy image` puts an `<img>` on the clipboard and
   * the schema has always turned that into a picture on its own. @default "image"
   */
  pasteImageUrl?: RichTextPasteImageUrl;
  /**
   * Whether a **grip appears in the gutter** beside the block under the pointer, and drags it to a new
   * place in the document.
   *
   * Turning it on indents the document by a gutter's width — a grip that floated over the text would
   * sit on the first character of every line, and one that fitted inside the existing padding would
   * clip at the box's edge. That indent is the visible cost, which is why this is opt-in.
   *
   * It moves **top-level blocks only**. A grip on a list item would need drop logic that understands
   * list structure, and half of that is worse than none — a handle that sometimes flattens a list.
   * The grip is a real `<button>`: pressing it selects the block, so the feature is not mouse-only.
   * @default false
   */
  dragHandle?: boolean;
  /**
   * Whether **⌘F / Ctrl+F inside the editor** opens a find & replace band instead of the browser's own
   * find.
   *
   * **Off by default, and that is the same decision `bubbleToolbar` records**: taking a platform-wide
   * shortcut is something a caller opts into, never something a component does on their behalf. Turn it
   * on for a full-page document, where the browser's find cannot help anyway once the text is inside a
   * scroller of its own.
   *
   * Searching changes nothing: matches are a view decoration, so `value` is byte-identical while a
   * search is open and the undo stack is untouched. Replacing all is ONE undo step. @default false
   */
  findReplace?: boolean;
  /**
   * Which readout the strip under the document shows. `"none"` is the named off state and the
   * default — a counter is chrome, and chrome nobody asked for is chrome they have to look past.
   *
   * ONE prop with four members rather than `showWordCount` ＋ `showCharacterCount`: two booleans
   * answering the same question can express a combination with no name (AGENTS §4). @default "none"
   */
  count?: RichTextCount;
  /**
   * Hard cap on the document's character count — a keystroke that would exceed it is rejected rather
   * than trimmed, so the caret never jumps and nothing the user typed disappears behind their back.
   *
   * **Open by design** (`OPEN_BY_DESIGN` in `scripts/check-prop-types.mjs`): a length is a genuinely
   * open range. It therefore owes a dev-mode warning rather than a silent clamp — a `Math.max(0, …)`
   * here would absorb a `maxLength={-1}` and leave the caller wondering why the editor takes nothing.
   *
   * It does NOT imply a visible counter: a cap can be enforced silently, exactly as `<textarea
   * maxlength>` is. Pass `count="characters"` to show the fraction.
   *
   * **Read when the editor is created**, like {@link markdownInput} — the limit is compiled into the
   * document's plugin list. Changing it after mount recreates nothing and warns in dev.
   */
  maxLength?: number;
  /**
   * The palette the `textColor` and `highlight` surfaces offer — **names, never values.**
   *
   * A coloured run stores `class="jz-color jz-color--blue"`, and `@utility jz-prose` binds that name
   * to a `--color-prose-*` role. So the colour repaints for dark mode on its own, and a site
   * recolours every blue run ever written with one `:root` line. **This is still the default answer
   * and still the one-click path** — it is the grid at the top of the surface, above the picker
   * {@link customColors} adds.
   *
   * A member is one of the eight names the library ships a role for, or a `{ name, label }` slot the
   * consuming app defines in its own CSS —
   *
   * ```css
   * :root { --color-prose-teal: #0e7490 }
   * .jz-prose .jz-color--teal { --jz-color: var(--color-prose-teal) }
   * .jz-prose .jz-mark--teal  { --jz-mark:  var(--color-prose-teal) }
   * ```
   *
   * — written once, because the picker's chip reads the same role the document does. The list is
   * shared by both grids: a site that adds a brand colour means it for text and for highlighting
   * alike. `[]` leaves both grids with only their "none" chip; drop the two tools from `toolbar`
   * instead if the feature is not wanted.
   *
   * `custom` and `gradient` are reserved (they are how a run stores a literal) and a slot claiming
   * either is dropped with a dev-warn.
   *
   * @default the eight shipped names — grey · brand · red · amber · green · blue · purple · pink
   */
  colors?: readonly RichTextColor[];
  /**
   * Which CUSTOM colour modes the surface offers under the palette — the full `<ColorPicker>`:
   * saturation plane, hue and opacity tracks, five notations, the eyedropper, and a Gradient tab.
   *
   * **`[]` is the names-only editor**, and it is the one setting that keeps the old guarantee whole:
   * with no picker there is no surface that accepts a literal, so every colour in every stored
   * document is a NAME and therefore theme-aware.
   *
   * **The cost of the other settings, stated plainly, because it is not recoverable later:** a custom
   * pick stores its value (`style="--jz-color:#175cd3"`), and **a value cannot repaint for dark.** A
   * document coloured from the palette reads correctly on a black page; one coloured from the picker
   * is the same blue on both. `colors` is what a site should grow when it wants a colour to be both
   * available and theme-aware — one `:root` line and a chip appears in the grid for everyone.
   *
   * A gradient additionally paints through `background-clip: text`, which clips PER LINE FRAGMENT —
   * a gradient run that wraps restarts its ramp on the next line. It is a headline affordance.
   *
   * @default ["solid", "gradient"]
   */
  customColors?: readonly ColorKind[];
  /**
   * Extra chips for the **Custom** group, beside the palette — the caller's own saved colours.
   *
   * **Additive, never the whole group.** What the surface renders is these, plus whatever this editor
   * saved through the picker in this session, plus the colours already IN the document — deduped, in
   * that order. So a caller that passes nothing still gets a Custom group as soon as a document
   * carries a literal, and a caller that persists colours does not have to re-send the session's.
   *
   * **Persistence is the caller's**, the same contract `<ColorPicker>` and `<ColorInput>` state: a
   * saved palette is a preference, and a preference the server must render is a cookie that arrives
   * as a prop — `localStorage` is invisible to `renderToString`. What the library keeps is the
   * SESSION list only, which is gone on unmount by design.
   *
   * A {@link ProseColorValue}, not a bare string: the kind is DECLARED rather than sniffed off the
   * string's shape, which is the same rule the storage format follows (AGENTS §4 — a gradient is not
   * "a colour that happens to start with `linear-gradient(`").
   */
  savedColors?: readonly ProseColorValue[];
  /**
   * A colour was authored in the picker and applied.
   *
   * Reported so a caller can persist it; the chip does not wait for that, because the library already
   * holds the session list — which is why there is no `adding…` flag here. Fires once per Apply, with
   * the value exactly as it was stored.
   */
  onAddColor?: (value: ProseColorValue) => void;
  /**
   * Cap the DOCUMENT's own column, in pixels — the text is centred at that width while the toolbar,
   * the find band and the count strip stay full-bleed. `null` (and omitting it) is uncapped.
   *
   * **This is not `className`'s job and cannot be**: `className` is layout-only and lands on the FIELD
   * column, so it bounds the whole control — chrome included — and in {@link fullscreen} there is no
   * outer column left to bound. The measure is the one geometry a caller cannot reach from outside,
   * which is why it is a prop.
   *
   * **What it is for:** a line of text 2,500px wide is not a design preference, it is unreadable — the
   * eye loses the start of the next line on the return sweep. Editors cap it for that reason
   * (Notion ~700px, Medium ~700px), and full screen is exactly where the cap starts to matter. `720`
   * is a good reading measure at this type scale; `960` leaves tables and code blocks room.
   *
   * **Open by design** (`OPEN_BY_DESIGN` in `scripts/check-prop-types.mjs`): a length is a genuinely
   * open range, so no union could describe it. It therefore owes a dev-mode warning rather than a
   * silent clamp, the same contract {@link maxLength} keeps — a `Math.max(320, …)` here would absorb
   * `maxWidth={4}` and leave the caller wondering why their document is one character wide.
   */
  maxWidth?: number | null;
  /** Padding / text / minimum height. The editor is a BOX control like `Textarea`, so it takes
   *  Textarea's padding step rather than a bar control's. @default "md" */
  size?: RichTextEditorSize;
  /**
   * How an ordered list COUNTS: `decimal` is the native marker, which restarts at `1.` inside a nested
   * list; `outline` is the multi-level `1.` / `1.1.` / `1.1.1.` form.
   *
   * **A rendering decision, not a content one, and that is why it is a prop rather than a tool.** Both
   * members paint the same `<ol><li>` tree, so `value` is byte-identical either way and a reader that
   * does not ship our CSS shows plain restarting decimals. It is per EDITOR, not per list — Word lets
   * you number one list differently from its neighbour, and that would need a node attribute on the
   * list itself, which is a document change and a different feature.
   *
   * One thing `outline` cannot carry: an `<ol start="7">`. A CSS counter cannot read an attribute, so
   * a list that begins part-way through renders from `1.` again — pass `decimal` where a document
   * relies on `start`. @default "decimal"
   */
  numbering?: RichTextNumbering;
  /**
   * Render the document without editing it — and **this is the documented safe renderer for stored
   * HTML**: it round-trips through the same schema that sanitizes inbound content, so
   * `<RichTextEditor readOnly toolbar="none" value={html} />` is how a saved document is displayed
   * where a user might still start editing it.
   *
   * **For a PUBLISHED page, reach for `<RichTextContent>` instead.** The pixels are identical — same
   * class, same schema — but this one is a live ProseMirror instance with `immediatelyRender: false`,
   * so it renders NOTHING on the server and ships the whole Tiptap runtime to a route that never
   * edits. @default false
   */
  readOnly?: boolean;
  /** Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`;
   *  a per-instance key wins. See `docs/i18n-policy.md`. */
  labels?: RichTextEditorLabels;

  /* ---- the shared Field frame contract (AGENTS §6 — all ten, declared AND forwarded) ---- */
  /** Visible label, auto-associated with the editable region. */
  label?: string;
  /** Help-circle tooltip after the label (title line). */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip}. */
  tooltipDescription?: string;
  /** Helper text under the field. Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Append a required `*` after the label. @default false */
  required?: boolean;
  /** Suppress the visual `*` while keeping `required` semantics. @default false */
  hideRequiredIndicator?: boolean;
  /** Error state: error edge + `aria-invalid`. @default false */
  invalid?: boolean;
  /** Error message. A non-empty `error` also implies `invalid`. */
  error?: string;
  /** Disabled styling + a non-editable document. @default false */
  disabled?: boolean;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would let the column
   *  shrink-to-fit. To BOUND the field, put a width in `className`. @default true */
  fullWidth?: boolean;
  /** Layout/spacing only, merged via `cn()`. Never restyles internals. */
  className?: string;
  /** Accessible name when there is no visible `label`. */
  "aria-label"?: string;
  /** Ids of elements naming the editable region. */
  "aria-labelledby"?: string;
}

/** The component's props: everything above, plus the full-screen pair — see
 *  {@link RichTextEditorFullscreenProps} for why those two are a union rather than two optionals. */
export type RichTextEditorProps = RichTextEditorBaseProps & RichTextEditorFullscreenProps;

/** The box. Same recipe as `Textarea`: the resting edge IS an inset ring, focus widens it to 2px and
 *  recolours it to brand — one clean line, no gray border underneath. The ring lives on the WRAPPER
 *  rather than the contenteditable, because the toolbar sits inside the same box and a ring around
 *  only the prose would draw the wrong shape. */
const SHELL = "relative isolate flex w-full flex-col overflow-hidden bg-primary shadow-xs";

/**
 * …and what it becomes in full screen.
 *
 * **`z-40`, not `z-50`, and the gap is the whole design.** Every portalled surface in this library
 * sits at `z-50` — popovers, menus, tooltips, toasts, the drag ghost — so one step below is what keeps
 * the editor's own output painting ABOVE the box it came from. Raise this to `z-50` and the stacking
 * order falls back to DOM order, which is a link popover appearing behind the document it is editing.
 *
 * `rounded-none` because a corner radius on a box that is flush with all four viewport edges paints
 * four notches of the page behind, and `shadow-none` for the same reason: there is nothing left to
 * cast a shadow onto. The edge overlay goes with them — see the shell's own `after:` note. A ring
 * around the entire viewport is not a focus indicator, it is a border on the screen.
 */
const SHELL_FULLSCREEN = "fixed inset-0 z-40 rounded-none shadow-none after:hidden";

/** The `maxWidth` cap — see the prop, and the call site for why it lands on the document rather than
 *  on the scroller around it. One literal class, with the length arriving on a custom property. */
const MEASURE = "[&_.ProseMirror]:mx-auto [&_.ProseMirror]:max-w-[var(--jz-rte-measure)]";

/**
 * …and the edge is an OVERLAY pseudo, not a ring on the box itself.
 *
 * This box is the one field in the library with a band inside it, and a band has a seam. A positioned
 * `::after` on a DESCENDANT paints in the positioned-descendant step, which is **above** its host's
 * `ring`/`outline` — "the ring paints last so it covers what's inside it" is simply false. So the
 * toolbar's full-bleed seam knocked a hairline notch out of this ring at both ends: measured, focused,
 * at the shell's left edge, the ring's 2 brand px became `e5e5e5` for the seam's one row. `<Table>`'s
 * row ring hit the same wall from the other side (there the CARD's edge overlay ate the ring, fixed
 * with `-outline-offset-3`).
 *
 * Insetting the seam instead is not a fix, it just moves the artifact: clear the 2px focus ring and the
 * resting 1px ring gains a white gap at each end; clear 1px and the focused ring still loses a px. The
 * ring is the a11y indicator and the seam is decoration, so the ring wins — and the way to let it win
 * is to lift it above the band. `after:z-4` ＋ `isolate` is `SURFACE_EDGE_OVERLAY`'s shape from
 * `src/lib/surface.ts`, spelled out here rather than reused because that constant hardcodes
 * `ring-secondary` while this edge has to carry four states (rest · focus · invalid · invalid+focus).
 *
 * `after:transition-shadow` rather than the box's: a ring IS a box-shadow, so the widen-and-recolour
 * transition has to live on whichever box now draws it.
 */
const SHELL_EDGE =
  "after:pointer-events-none after:absolute after:inset-0 after:z-4 after:rounded-[inherit] after:ring-1 after:ring-inset after:transition-shadow after:duration-100 after:ease-linear";

export function RichTextEditor(props: RichTextEditorProps) {
  const {
    value,
    defaultValue,
    onChange,
    placeholder,
    toolbar = "basic",
    bubbleToolbar = "none",
    slashMenu = true,
    markdownInput = true,
    mentions,
    pasteCleanup = true,
    pasteImageUrl = "image",
    dragHandle = false,
    findReplace = false,
    count = "none",
    maxLength,
    colors = DEFAULT_RICH_TEXT_COLORS,
    customColors = DEFAULT_CUSTOM_COLOR_MODES,
    savedColors = EMPTY_COLORS,
    onAddColor,
    fullscreen: fullscreenProp,
    onFullscreenChange,
    maxWidth = null,
    size = "md",
    numbering = "decimal",
    readOnly = false,
    labels,
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
  } = props;

  const t = useLabels("richTextEditor", RICH_TEXT_EDITOR_LABELS, labels);
  /**
   * The palette, resolved once — a bad name is dropped with a dev-warn rather than rendering a chip
   * that paints nothing (see `resolveProseColors`).
   *
   * `labelFor` reads the label table, so a shipped name is translated and a caller's slot brings its
   * own word. Memoised on the two inputs that change it: the grid is rendered by two popovers, and
   * an array literal per render would give both a new identity on every keystroke.
   */
  const paletteColors = React.useMemo(() => resolveProseColors(colors, (name) => t[PROSE_COLOR_LABELS[name]]), [colors, t]);
  /**
   * The divider surface's modes — `customColors` minus `gradient`, never a fixed `["solid"]`.
   *
   * A hard-coded list would ignore `customColors={[]}`, the names-only editor, and hand a caller who
   * deliberately turned custom colours OFF a picker on one surface anyway. Filtering keeps the
   * caller's decision and removes only the mode that cannot render on a rule (see `hr.ts`).
   */
  const hrColorModes = React.useMemo(() => customColors.filter((mode) => mode !== "gradient"), [customColors]);
  /**
   * Colours authored in the picker this session — newest first, so the one just applied is the first
   * chip in the Custom group.
   *
   * **The library owns this state and the caller owns the wire.** It is deliberately not persisted:
   * `localStorage` is invisible to `renderToString`, so a list read from it can only be applied after
   * hydration, and a colour palette that pops in one frame late is worse than one that starts empty.
   * A caller that wants it to survive a reload keeps `onAddColor` and passes the result back through
   * `savedColors`, which is a cookie-or-database decision only it can make.
   *
   * ONE list for all three surfaces: a colour a user mixed is a colour they mixed, and asking them to
   * mix it again to highlight with it would be the surface remembering the tool rather than the
   * colour.
   */
  const [sessionColors, setSessionColors] = React.useState<readonly ProseColorValue[]>(EMPTY_COLORS);
  const onSaveColor = React.useCallback(
    (value: ProseColorValue) => {
      setSessionColors((list) => [value, ...list.filter((seen) => !sameProseColor(seen, value))].slice(0, SESSION_COLOR_LIMIT));
      onAddColor?.(value);
    },
    [onAddColor]
  );
  /** The custom half, in one object — the three surfaces take an identical set and a second spelling
   *  of it is one more place for them to drift apart (the same reason `colors` is shared). */
  const customColorProps = { modes: customColors, savedColors, sessionColors, onSaveColor };
  const { isInvalid, showError } = useFieldValidity(invalid, error);

  const editable = !readOnly && !disabled;
  const groups = React.useMemo(() => resolveToolbar(toolbar), [toolbar]);
  const bubbleGroups = React.useMemo(() => resolveToolbar(bubbleToolbar), [bubbleToolbar]);
  // ONE tool set across ALL THREE strips, deduped — the snapshot is keyed by tool id, so a tool on
  // both the band and the bubble must be read once, not twice, and a tool on one strip alone must
  // still be read or its button paints its resting state forever. The image strip's set is fixed and
  // always present, because that strip is not gated on a prop — see `ImageToolbar`.
  const flatTools = React.useMemo(
    () => [...new Set<RichTextTool>([...groups.flat(), ...bubbleGroups.flat(), ...IMAGE_TOOLBAR_GROUPS.flat()])],
    [groups, bubbleGroups]
  );

  // Invariant 5: the set is memoised on primitives, never an inline array literal — an inline array is
  // a new identity every render, which recreates the editor and drops the selection.
  const extensions = useExtensions(placeholder, editable, maxLength);

  warnNeedsName("RichTextEditor", Boolean(label) || Boolean(ariaLabel) || Boolean(ariaLabelledBy), "a `label`, `aria-label`, or `aria-labelledby`");
  warnMissingExtensions(flatTools, ENABLED_EXTENSIONS);
  // A cap of 0 or -1 is a document nothing can be typed into, and a clamp would hide it. See the prop.
  warnPositiveInt("RichTextEditor", "maxLength", maxLength);
  // A length is an open range, so the type cannot reject a bad one — reported rather than clamped, for
  // the reason `maxLength` records: a clamp hides the mistake, a warning names it. `null` is the
  // documented "uncapped" and must not warn, which is why the guard reads the resolved value.
  warnPositiveInt("RichTextEditor", "maxWidth", maxWidth ?? undefined);

  // Read through a ref so the handler's IDENTITY never changes. `editorProps` is compared by reference
  // by `useEditor`, and a new function here every render would push a fresh `view.setProps` on every
  // keystroke — for a switch that flips approximately never.
  const pasteCleanupRef = React.useRef(pasteCleanup);
  pasteCleanupRef.current = pasteCleanup;
  const transformPastedHTML = React.useCallback((html: string) => (pasteCleanupRef.current ? cleanPastedHTML(html) : html), []);

  /**
   * The paste/drop handlers, reached through refs for the same identity reason as `transformPastedHTML`
   * — and for a second one: `usePasteImage` needs both the editor and the popover opener, and both are
   * created BELOW this call. The ref is what lets a handler `useEditor` captures at construction reach
   * a function defined afterwards.
   */
  const pasteImageHandlers = React.useRef<{ handlePaste: (event: ClipboardEvent) => boolean; handleDrop: (event: DragEvent) => boolean } | null>(null);

  /** `editable` for the handlers `useEditor` captured at construction — same identity reason as
   *  `pasteCleanupRef`, and it must be a ref because `editorProps` is compared by reference. */
  const editableRef = React.useRef(editable);
  editableRef.current = editable;

  const editor = useEditor({
    extensions,
    // First render only. `value ?? defaultValue` rather than the other way round so a controlled
    // editor starts at its controlled value instead of flashing the default and being corrected.
    content: value ?? defaultValue ?? "",
    editable,
    // Invariant 9: StrictMode + SSR safety, and it selects the `Editor | null` overload — which is
    // why every consumer below is null-guarded.
    immediatelyRender: false,
    // The markdown shortcuts, in one line — every rule (`# `, `- `, `**bold**`, ` ``` `) already ships
    // with the extension that owns the node or mark it produces, so this is a switch rather than a
    // feature. It is read when the extension manager builds its plugin list, i.e. HERE and only here;
    // see the effect below for what happens when a caller flips it afterwards.
    enableInputRules: markdownInput,
    editorProps: {
      // Runs BEFORE the schema parses, which is the only place the Google Docs bold wrapper can still
      // be told apart from a real `<b>` — see `paste.ts`.
      transformPastedHTML,
      // A view prop, NOT a plugin, and that is what makes it work: prosemirror-view's `someProp` reads
      // `view._props` before any plugin's, so this is consulted ahead of Link's `linkOnPaste` and can
      // claim a URL before it becomes an anchor. `_view` is unused — everything these need is on the
      // event or reached through the editor instance, which is also why no `@tiptap` type is imported.
      handlePaste: (_view, event) => pasteImageHandlers.current?.handlePaste(event) ?? false,
      handleDrop: (_view, event) => pasteImageHandlers.current?.handleDrop(event as DragEvent) ?? false,
      handleDOMEvents: {
        /**
         * **A linked picture must not navigate while the document is being edited.**
         *
         * Measured, and it is data loss rather than a nuisance: clicking the linked banner in the
         * playground left the page and loaded `example.com`, taking an unsaved document with it. The
         * link MARK is immune because Tiptap's Link takes `openOnClick: !editable` (see
         * `extensions.ts`), but a picture's destination is an ATTRIBUTE and the anchor around it is
         * rendered by the node — so it is a real anchor the editor knows nothing about, and the
         * browser's default action applies.
         *
         * `readOnly` is the opposite case and deliberately falls through: there the document is being
         * consumed, so a linked picture should behave like a link. Same split, same reason, as the
         * mark's own `openOnClick`.
         *
         * Returns `false` either way — this suppresses the NAVIGATION, not ProseMirror's own click
         * handling, so the press still selects the picture and brings up its strip.
         */
        click: (_view, event) => {
          if (!editableRef.current) return false;
          const target = event.target instanceof Element ? event.target : null;
          if (target?.closest("a")?.querySelector("img")) event.preventDefault();
          return false;
        },
      },
      attributes: {
        // **`role="textbox"` is explicit, and it is load-bearing rather than decorative.** A
        // `contenteditable` div carries no IMPLICIT ARIA role, so without this the region is a generic
        // `<div>` — and `aria-required`/`aria-invalid` are *prohibited* on a generic element, which
        // axe reports as `aria-allowed-attr` and assistive tech simply drops. The same trap the
        // library already paid for once with `aria-required` on a `role="button"`
        // (`~/.claude/.../aria-required-is-illegal-on-a-button.md`) — the fix there was to change the
        // announcement; here it is to give the element a role that can legally carry the attribute.
        role: "textbox",
        // A rich text document is multi-line by definition, and a textbox does not say so by default.
        "aria-multiline": "true",
        // The name has to be given explicitly: a contenteditable `<div>` is not labelable by
        // `<label for>`, so FieldFrame's automatic association cannot reach it.
        "aria-label": ariaLabel ?? label ?? t.editor,
        ...(ariaLabelledBy && { "aria-labelledby": ariaLabelledBy }),
        ...(isInvalid && { "aria-invalid": "true" }),
        ...(required && { "aria-required": "true" }),
      },
    },
  });

  // `editable` is a constructor option that `useEditor` does not re-read, so a `readOnly`/`disabled`
  // flip after mount has to be pushed in. Without this, toggling `readOnly` on a live editor changes
  // the chrome and leaves the document editable — the state the user can see disagreeing with the
  // state the document is in.
  React.useEffect(() => {
    if (editor && !editor.isDestroyed && editor.isEditable !== editable) editor.setEditable(editable, false);
  }, [editor, editable]);

  const { onUpdate, onBlur } = useDocumentSync(editor, value, onChange);

  React.useEffect(() => {
    if (!editor) return;
    const update = () => onUpdate({ editor });
    editor.on("update", update);
    editor.on("blur", onBlur);
    return () => {
      editor.off("update", update);
      editor.off("blur", onBlur);
    };
  }, [editor, onUpdate, onBlur]);

  // Invariant 6: a selector subscription, NOT `shouldRerenderOnTransaction` (deprecated at 3.30.0 by
  // its own TSDoc). The toolbar re-renders only when this cheap snapshot actually changes.
  const selected = useEditorState({
    editor,
    // `null`, NOT `EMPTY_SNAPSHOT`, when there is no editor yet: the store caches whatever the selector
    // first returned and does not recompute until a TRANSACTION arrives, so an empty snapshot handed
    // over here is not a placeholder — it is a lasting claim that every tool is available, and it
    // survives past the moment the editor exists. Returning null keeps "no state to read" distinct
    // from "read, and everything is available", which is what lets the fallback below fire.
    selector: ({ editor: instance }) => (instance ? readSnapshot(instance, flatTools) : null),
    equalityFn: snapshotsEqual,
  });
  // `useEditorState`'s `Editor | null` overload widens the result to `| null`, and the hook returns
  // null until its store has seen a TRANSACTION — not merely until the editor exists. Coalesced rather
  // than used as a render gate (see `EMPTY_SNAPSHOT`), but read straight off the instance while it is
  // still null: `EMPTY_SNAPSHOT` says every tool is available, so falling back to it on a live editor
  // renders a strip that is WRONG until the user first moves the caret — `undo`/`redo`/`indent` all
  // paint enabled on a document where none of them can run. That is the state a user meets FIRST, and
  // clicking `indent` in it is the "indent does nothing" report: the button had never been told it was
  // unavailable. The read is a pure query of editor state, and it stops the moment the subscription
  // yields its first value.
  const snapshot = selected ?? (editor ? readSnapshot(editor, flatTools) : EMPTY_SNAPSHOT);

  /**
   * Which surface is open, and what it hangs from — **ONE state, not three booleans plus three refs.**
   *
   * The tools that open a popover answer the same question ("which surface is showing"), and only one
   * can win: opening the table popover while the link one is up would anchor two dismissable layers to
   * the same strip. Three booleans could express that contradiction and would then need a dev-warn to
   * police a state the type invented (AGENTS §4). `null` in `tool` is the named "neither".
   *
   * **The anchor travels with it, and phase 4 is why.** It used to be a ref per tool, bound to the
   * band toolbar's button. There are now three ways to reach the same surface — the band, the bubble
   * strip, and a slash row — so a single ref per tool would have had two elements racing to claim it
   * and a caret position that is no element at all. Carrying the anchor in the state makes the opener
   * say what it opened against.
   *
   * `tool` going `null` while the anchor STAYS is deliberate: Base UI plays an exit animation before it
   * unmounts, and a surface whose anchor disappeared first would fly off-screen to finish it.
   */
  const [popover, setPopover] = React.useState<{ tool: PopoverSurface | null; anchor: PopoverAnchor } | null>(null);

  /** The caret / selection, as something a popover can hang from. One per editor, stable, and always
   *  reading the CURRENT selection — see `anchors.ts`. Both surfaces that have no element to point at
   *  (the bubble strip, a slash row that opens a popover) use this one. */
  const selectionAnchor = React.useMemo(
    () =>
      editor
        ? createRangeAnchor(editor, () => {
            const { from, to } = editor.state.selection;
            return { from, to };
          })
        : undefined,
    [editor]
  );

  /** From a strip: against the button that was pressed. */
  const openPopoverAt = React.useCallback((tool: PopoverTool, anchor: HTMLElement) => setPopover({ tool, anchor }), []);
  /** From the slash menu: against the caret, which is where the row's text just was. */
  const openPopoverAtCaret = React.useCallback(
    (tool: PopoverSurface) => {
      if (selectionAnchor) setPopover({ tool, anchor: selectionAnchor });
    },
    [selectionAnchor]
  );
  // Each surface takes the `(open: boolean) => void` shape Popover expects, and closing resolves to the
  // named "neither" rather than to some other tool.
  const closePopover = React.useCallback((next: boolean) => {
    if (!next) setPopover((current) => (current ? { ...current, tool: null } : null));
  }, []);

  /**
   * Paste/drop of a URL that is an image.
   *
   * A pasted image lands with `alt=""`, and the image popover opens on it so the alt text is one
   * keystroke rather than a thing to remember — the surface already exists, prefills from the selected
   * node, and Esc leaves the picture in place. The LATE path (a URL the network had to identify) gets
   * an announcement instead: see `use-paste-image.ts` for why the two halves differ.
   */
  const openImagePopover = React.useCallback(() => openPopoverAtCaret("image"), [openPopoverAtCaret]);
  const { handlePaste, handleDrop, announcement } = usePasteImage({
    editor,
    mode: pasteImageUrl,
    onImageInserted: openImagePopover,
    replacedMessage: t.imagePasteReplaced,
  });
  pasteImageHandlers.current = { handlePaste, handleDrop };

  /** The resizer's announcements, held here because there is exactly ONE live region below and it must
   *  have exactly one writer. Taking precedence over the paste announcement is the honest order: a
   *  resize is something the user just did, while a probed paste is something that happened to them a
   *  few hundred milliseconds ago. */
  const [imageMessage, setImageMessage] = React.useState("");

  /** The capture-phase key listener's host — see `useSlashMenu`. It has to be an ANCESTOR of the
   *  editable region, which is what this shell is. */
  const shellRef = React.useRef<HTMLDivElement | null>(null);

  /**
   * The two caret menus.
   *
   * They cannot collide: each one only opens on ITS trigger at a word boundary, and one caret has one
   * character before it — so `@` and `/` are mutually exclusive by construction rather than by
   * arbitration. What they DO share is the editable region's `aria-activedescendant`, and that is
   * written once below rather than by each of them (see `useActiveDescendant`).
   *
   * Both are gated on `editable`: a read-only document has nothing to insert into, and every one
   * of these characters is then just a character.
   */
  const slash = useSlashMenu({
    editor,
    enabled: slashMenu && editable,
    labels: t,
    containerRef: shellRef,
    onOpenPopover: openPopoverAtCaret,
  });
  const mention = useMentionMenu({ editor, enabled: editable, source: mentions, labels: t, containerRef: shellRef });

  // First open wins, and only one can be. Written straight onto the view's DOM node, so it must have a
  // single writer — two effects each clearing the attribute when their own menu is shut would strip
  // what the open one wrote, in whatever order React happened to run them.
  const openMenu = slash.open ? slash : mention.open ? mention : null;
  useActiveDescendant(editor, openMenu?.activeId, openMenu?.listId);

  // Not one of the caret menus: it is a band with two real fields, so it owns focus rather than
  // refusing it, and it is the one surface here a read-only document still deserves — searching a
  // document you cannot edit is the most ordinary thing to want to do with it.
  const find = useFindBar({ editor, enabled: findReplace && !disabled, containerRef: shellRef });

  /**
   * Full screen — **the library owns the state, the caller owns the wire.**
   *
   * Uncontrolled by default so the toolbar tool works with no wiring at all; `fullscreenProp` wins
   * whenever it is passed, and every request is reported either way. The uncontrolled copy is still
   * updated under a controlled parent, deliberately: a caller who passes `fullscreen` for one render
   * and then stops has a mode that is already where they left it, rather than one that snaps back.
   */
  const [selfFullscreen, setSelfFullscreen] = React.useState(false);
  const fullscreen = fullscreenProp ?? selfFullscreen;
  const setFullscreen = React.useCallback(
    (next: boolean) => {
      setSelfFullscreen(next);
      onFullscreenChange?.(next);
    },
    [onFullscreenChange]
  );
  /** What the strips render the view tools from — keyed by the tool, so nothing re-derives it from the
   *  id (see `RichTextViewState`). Memoised: `ToolbarView` is `React.memo`, and a fresh object per
   *  render would defeat it on every keystroke. */
  const view = React.useMemo<RichTextViewState>(() => ({ fullscreen }), [fullscreen]);
  const onToggleView = React.useCallback(() => setFullscreen(!fullscreen), [fullscreen, setFullscreen]);

  /**
   * Escape leaves full screen — **from anywhere on the page, not only from inside the box.**
   *
   * The listener is on `document` and that placement is the fix for a real trap rather than a
   * preference. Scoped to the shell (the first version) it never fired when the mode was entered from
   * a caller's OWN button: focus stays on that button, the button is now COVERED by the overlay, and
   * with `toolbar="none"` there was then no way out at all — no tool, no visible trigger, no key.
   * Measured in `tests/visual/rte-fullscreen.spec.ts`.
   *
   * **`defaultPrevented` is deliberately NOT the guard either**, and that too is measured:
   * `EditorView` handles Escape on the contenteditable and prevents it, so the flag is already `true`
   * by the time the event leaves the editor — every press, with nothing open. jsdom does not reproduce
   * it, so the unit test passed and only the browser spec caught it.
   *
   * What arbitrates instead is whether something currently OWNS the key, asked in the three ways it
   * can be true: one of the host's own surfaces is open (a popover, one of the caret menus), the find
   * band is open, or a trigger inside the box has a popup up — the block-type `<Select>`, the table
   * menu — which Base UI marks `aria-expanded="true"`. Each of those closes on Escape, and a key that
   * closes two things is a key users stop trusting.
   */
  React.useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (find.open || popover !== null || openMenu !== null) return;
      if (shellRef.current?.querySelector('[aria-expanded="true"]')) return;
      event.preventDefault();
      setFullscreen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [fullscreen, find.open, popover, openMenu, setFullscreen]);

  /**
   * The page behind is COVERED, so it stops being reachable — `inert` on every branch that is not an
   * ancestor of the shell.
   *
   * Without it the overlay is a lie for exactly one group of people: Tab walks straight out of the
   * editor into the buttons and links underneath, which are invisible, un-scrollable-to, and still
   * operable. Measured — one Tab out of a full-screen editor landed on a `<button>` behind the
   * overlay. `inert` is the whole fix: it removes those subtrees from the tab order AND from the
   * accessibility tree, which is the honest description of content nobody can see.
   *
   * **The walk stops BELOW `document.body`, and that is what keeps the editor's own surfaces alive.**
   * Base UI mounts every portal as a direct child of `body` (verified: a popover arrives as
   * `<div id="_r_…">` beside `#root`), so marking body-level siblings would inert the popovers, menus
   * and tooltips this component opens — the same failure the native Fullscreen API has, reintroduced
   * by hand. Marking only the branches INSIDE the app's own root leaves every portal untouched,
   * whether it existed when the mode was entered or was opened afterwards.
   *
   * Elements already `inert` for someone else's reason are left alone on the way out; only the ones
   * this effect set are cleared, so nesting inside a host that inerts things itself is safe.
   *
   * **It is declared BEFORE the focus effect on purpose.** React runs cleanups in declaration order,
   * and `HTMLElement.focus()` on an inert element is silently refused — so with the two the other way
   * round, leaving full screen restored focus to a control that was still inert and the call did
   * nothing at all, dropping the user on `<body>`. jsdom does not implement that refusal, so the unit
   * test passed; `tests/visual/rte-fullscreen.spec.ts` is what caught it.
   */
  React.useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return;
    const shell = shellRef.current;
    if (!shell) return;
    const marked: Element[] = [];
    /** One level of the walk: everything beside this node, minus what is already inert for someone
     *  else's reason. Its own function because extracting it is what UN-nests the loop — inside the
     *  ancestor walk below, `unicorn/no-break-in-nested-loop` would ban the early `continue` that
     *  reads best here. Out here, the lint asks for that `continue` instead. */
    const markSiblings = (node: Element, parent: Element) => {
      for (const sibling of parent.children) {
        // Skip the branch the editor is IN, and anything already inert for someone else's reason. An
        // early `continue` is what the lint wants HERE precisely because this loop is no longer nested —
        // extracting it into this function is what made the nested-loop ban stop applying.
        if (sibling === node || sibling.hasAttribute("inert")) continue;
        sibling.setAttribute("inert", "");
        marked.push(sibling);
      }
    };
    for (let node: Element | null = shell; node?.parentElement && node.parentElement !== document.body; node = node.parentElement) {
      markSiblings(node, node.parentElement);
    }
    return () => {
      for (const element of marked) element.removeAttribute("inert");
    };
  }, [fullscreen]);

  /**
   * Focus goes INTO the box on the way in, and back where it came from on the way out.
   *
   * Both halves are the ordinary contract for a change of context this size, and both are load-bearing
   * here rather than polish. Entering from a caller's own button used to leave focus on an element the
   * overlay had just covered — so the next keystroke went to a control nobody could see. Leaving used
   * to drop focus on `document.body`, which restarts a keyboard user at the top of the page they were
   * halfway down.
   *
   * **Declared after the `inert` sweep**, so that sweep's cleanup unwinds first and the element this
   * one focuses is reachable again — see there.
   *
   * The editable region is the target where there is one; a read-only or disabled document has
   * `contenteditable="false"`, which is **not focusable**, so the shell takes it instead — it carries
   * `tabIndex={-1}` in this mode for exactly that case, and without it a read-only editor in full
   * screen would have nothing focusable in it at all.
   */
  const restoreFocusRef = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return;
    const previous = document.activeElement;
    restoreFocusRef.current = previous instanceof HTMLElement ? previous : null;
    // Already inside the box (the tool's own button is) — moving focus off it would take the press
    // away from the control the user just used, and lose `aria-pressed`'s announcement with it.
    if (!(previous instanceof Node) || !shellRef.current?.contains(previous)) {
      if (editable && editor) editor.commands.focus();
      else shellRef.current?.focus();
    }
    return () => {
      const target = restoreFocusRef.current;
      restoreFocusRef.current = null;
      // Only if it is still in the document and still focusable — a caller that unmounted its own
      // trigger while the overlay was up gets the default (`body`) rather than a throw.
      if (target?.isConnected) target.focus();
    };
  }, [fullscreen, editable, editor]);

  /**
   * The page behind cannot scroll while it is covered.
   *
   * Not decoration: the shell leaves the flow when it goes `fixed`, so its own column collapses and
   * the document behind reflows — a wheel gesture over the overlay would then scroll a page the user
   * cannot see and land them somewhere else on exit. Locking the body preserves `scrollTop` across
   * both transitions, which is what makes leaving full screen return you to the paragraph you started
   * from. The previous value is restored rather than cleared, so an editor inside a host that already
   * locked the body (a Dialog) hands it back unchanged.
   */
  React.useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return;
    const { body } = document;
    const previous = body.style.overflow;
    body.style.overflow = "hidden";
    return () => {
      body.style.overflow = previous;
    };
  }, [fullscreen]);

  // Read at creation and only there — see the prop's own note. Reported rather than absorbed, because
  // a switch that silently does nothing is the one outcome AGENTS §4 singles out as worse than an
  // error. Held in a ref rather than compared to a prop, so it survives a re-render that changed
  // nothing else.
  const initialMarkdownInput = React.useRef(markdownInput);
  React.useEffect(() => {
    if (initialMarkdownInput.current === markdownInput) return;
    devWarn(
      "<RichTextEditor> `markdownInput` changed after the editor was created, and cannot take effect — the input rules are compiled into the document's plugin list when it is built. Set it before the editor mounts, or remount it with a new `key`."
    );
  }, [markdownInput]);

  // Same shape, same reason: the cap lives in a plugin built with the extension manager, and Tiptap's
  // `setOptions` updates the options object without rebuilding that list. So a raised cap would appear
  // to apply — the readout would show it — while the old one kept rejecting keystrokes, which is the
  // most confusing possible failure. Reported instead.
  const initialMaxLength = React.useRef(maxLength);
  React.useEffect(() => {
    if (initialMaxLength.current === maxLength) return;
    devWarn(
      "<RichTextEditor> `maxLength` changed after the editor was created, and cannot take effect — the limit is compiled into the document's plugin list when it is built. Set it before the editor mounts, or remount it with a new `key`."
    );
  }, [maxLength]);

  const showToolbar = editable && groups.length > 0;
  const showBubble = editable && bubbleGroups.length > 0;

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      <div
        ref={shellRef}
        className={cn(
          SHELL,
          SHELL_EDGE,
          CONTROL_RADIUS,
          // Ring COLOUR and the disabled fade are independent clauses — composed the way FieldShell
          // does it. As one ternary the disabled branch REPLACES the colour, and `ring-1` is still in
          // the base, so `--tw-ring-color` falls back to `currentcolor`: a disabled field draws its
          // edge in the TEXT colour, near-white in dark. Textarea's own note records that exact bug.
          isInvalid ? "after:ring-error_subtle focus-within:after:ring-focus-ring-error" : "after:ring-primary focus-within:after:ring-focus-ring",
          "focus-within:after:ring-2",
          disabled && "cursor-not-allowed opacity-50",
          // Last, so every geometry class above it is overridden rather than merged against.
          fullscreen && SHELL_FULLSCREEN
        )}
        // A styling and test hook, and nothing more — it announces nothing. The mode is already
        // spoken by the tool that set it (`aria-pressed`), which is the control the user pressed.
        data-fullscreen={fullscreen || undefined}
        // Programmatically focusable in this mode only, and only as the fallback the focus effect
        // needs: a read-only document is `contenteditable="false"` and cannot take focus, so without
        // this a read-only editor in full screen has nothing focusable in it — and Escape is a key
        // pressed somewhere, not nowhere. `-1`, so it never joins the tab order.
        tabIndex={fullscreen ? -1 : undefined}
      >
        {/* Mounted whenever the feature is on, not only while the band is showing: closing it has to
            CLEAR the highlight, and an unmounted component runs no cleanup. It renders null when shut. */}
        {findReplace && editor ? <FindBar editor={editor} state={find} size={size} labels={t} /> : null}
        {showToolbar && editor ? (
          <ToolbarView
            editor={editor}
            groups={groups}
            size={size}
            labels={t}
            snapshot={snapshot}
            disabled={disabled}
            ariaLabel={t.toolbar}
            view={view}
            onToggleView={onToggleView}
            onOpenPopover={openPopoverAt}
            // At the CARET — the table menu's *Cell fill* row unmounts itself on press, and a popup
            // anchored to a detached element lands at the viewport origin.
            onOpenSurface={openPopoverAtCaret}
          />
        ) : null}
        {/* The three tool surfaces sit OUTSIDE the toolbar's condition: every one of them is now
            reachable from the bubble strip and the slash menu as well, so gating them on a band
            toolbar being present would make `toolbar="none" bubbleToolbar="basic"` a link button that
            opens nothing. */}
        {editor ? (
          <>
            <LinkPopover editor={editor} labels={t} open={popover?.tool === "link"} onOpenChange={closePopover} anchor={popover?.anchor} />
            <ImagePopover editor={editor} labels={t} open={popover?.tool === "image"} onOpenChange={closePopover} anchor={popover?.anchor} />
            {/* The INSERT grid only. Inside a table the same button is the trigger of a two-level op
                menu instead (`TableMenu`, rendered by `ToolbarView`) — an anchored menu cannot hold a
                submenu, which `TableMenu`'s header measures. */}
            <TableInsertPopover editor={editor} labels={t} open={popover?.tool === "table"} onOpenChange={closePopover} anchor={popover?.anchor} />
            {/* Four instances of one grid — see `ColorPopover`. They differ in WHAT they write and
                the role their chips read; everything structural is shared, session colours included,
                so a colour mixed for text is one click away for a cell. */}
            <ColorPopover
              editor={editor}
              labels={t}
              target={{ kind: "mark", mark: TEXT_COLOR_MARK }}
              colors={paletteColors}
              {...customColorProps}
              open={popover?.tool === "textColor"}
              onOpenChange={closePopover}
              anchor={popover?.anchor}
            />
            <ColorPopover
              editor={editor}
              labels={t}
              target={{ kind: "mark", mark: HIGHLIGHT_MARK }}
              colors={paletteColors}
              {...customColorProps}
              open={popover?.tool === "highlight"}
              onOpenChange={closePopover}
              anchor={popover?.anchor}
            />
            {/* The third: a DIVIDER's colour, opened from `HrToolbar` rather than from the band,
                because a rule's layout ops are not tool members (see `hr.ts`). `modes` is narrowed
                to the solid half and never carries `customColorProps`' gradient mode — a gradient
                paints through `background-image`, which on a rule is where the TEXTURE lives, so
                offering one would be a chip that stores a colour the stylesheet can never paint. */}
            <ColorPopover
              editor={editor}
              labels={t}
              target={{ kind: "hr" }}
              colors={paletteColors}
              {...customColorProps}
              modes={hrColorModes}
              open={popover?.tool === "hrColor"}
              onOpenChange={closePopover}
              anchor={popover?.anchor}
            />
            {/* The fourth: a table CELL's fill, opened from the *Cell fill* row of the table menu on
                either surface — the band's Table button or the floating strip's style trigger. It
                keeps the full `customColorProps`, gradient mode included, because unlike a rule a
                cell has no texture competing for `background-image`. Its chips paint from the
                `--color-prose-*-mark` roles (the wash half), which is what keeps `text-primary`
                legible on every one of them in both themes. */}
            <ColorPopover
              editor={editor}
              labels={t}
              target={{ kind: "cell" }}
              colors={paletteColors}
              {...customColorProps}
              open={popover?.tool === "cellColor"}
              onOpenChange={closePopover}
              anchor={popover?.anchor}
            />
            {/* One surface per trigger rather than one surface fed by whichever is open: Base UI plays
                an exit animation, and a single popup whose rows changed identity mid-flight would
                finish that animation showing the NEXT menu's contents. */}
            <SuggestionMenu state={slash} />
            <SuggestionMenu state={mention} />
            {/* Inside the shell rather than the scroller, because `EditorContent` renders its own div
                and there is nowhere to put a sibling inside it. It positions itself against that
                scroller all the same — see `DragHandle`. */}
            {dragHandle && editable ? <DragHandle editor={editor} containerRef={shellRef} labels={t} /> : null}
            {/* The table's row/column grips. Chrome, so OUTSIDE the editable element and positioned
                against the same shell `DragHandle` measures into — and gated on `editable` for the
                reason every other affordance here is: a read-only document offers no selection to act
                on. They appear with the caret, beside the strip that acts on what they select. */}
            {editable ? <TableGrips editor={editor} containerRef={shellRef} labels={t} /> : null}
            {/* Not behind a prop, and not behind `bubbleToolbar` either — see `ImageToolbar`. A
                selected picture gets its grips and its strip in any configuration; `readOnly` and
                `disabled` are what suppress them, because both resolve to `editable`. */}
            {editable ? (
              <>
                <ImageResizer editor={editor} containerRef={shellRef} labels={t} onAnnounce={setImageMessage} />
                <ImageToolbar editor={editor} size={size} labels={t} snapshot={snapshot} onOpenPopover={openPopoverAtCaret} />
                {/* The mark's equivalent, and ungated for the same reason: a link the caret is inside
                    is otherwise the one object here with no affordance at all — `BubbleToolbar` bails
                    on a collapsed selection, so editing a URL meant selecting the link text first. It
                    cannot collide with the bubble strip (that one needs a selection, this one needs
                    none) nor with the image strip (a picture is a NodeSelection, which is not empty). */}
                <LinkToolbar editor={editor} size={size} labels={t} onOpenPopover={openPopoverAtCaret} />
                {/* The third floating strip, and ungated for the third time and the same reason: with
                    `toolbar="none"` a table was the one object here you could INSERT (`/table`) and
                    then never edit, because every one of its ops lived behind the band's Table button.
                    It cannot collide with the other two — the bubble needs a text selection and floats
                    ABOVE it, the image strip needs a NodeSelection, and this one hangs BELOW the table
                    (see `TableToolbar`). */}
                <TableToolbar editor={editor} size={size} labels={t} onOpenPopover={openPopoverAtCaret} />
                {/* The fourth floating strip, and ungated for the fourth time and the same reason: a
                    divider could be inserted from the band, from `/divider` and by typing `---`, and
                    then had NO affordance at all — `BubbleToolbar` bails on a `NodeSelection`, so a
                    selected rule could only ever be deleted. It cannot collide with the other three:
                    the bubble needs a text selection, the image strip needs a NodeSelection on an
                    `<img>`, the table strip hangs below a table, and this one hangs below a rule. */}
                <HrToolbar editor={editor} size={size} labels={t} onOpenPopover={openPopoverAtCaret} />
              </>
            ) : null}
            {/* The one edit in this component nobody asked for at the moment it happens: a probed URL
                turning into an image, a few hundred milliseconds after the paste. Rendered ALWAYS (not
                only while there is a message) because a live region has to exist before its content
                changes, or the change is not announced.

                A bare `aria-live` rather than `role="status"`, which is Calendar's idiom and NOT
                Tree's, because this component already spends that role on something else: `CountBar`
                is a `role="status"` with a NAME and deliberately no live setting, so the counter is
                readable on demand and never announced. Two elements answering to one role, meaning
                opposite things, is the confusion — for a reader and for a `getByRole` alike. */}
            <div aria-live="polite" aria-atomic="true" className="sr-only">
              {imageMessage || announcement}
            </div>
          </>
        ) : null}
        {showBubble && editor ? (
          <BubbleToolbar
            editor={editor}
            groups={bubbleGroups}
            size={size}
            labels={t}
            snapshot={snapshot}
            anchor={selectionAnchor}
            view={view}
            onToggleView={onToggleView}
            // At the caret, NOT at the button — pressing it blurs the editor, which closes this strip
            // and detaches the element a button anchor would have pointed at. See `BubbleToolbar`.
            onOpenPopover={openPopoverAtCaret}
          />
        ) : null}
        {/* `Field.Control` registers a hidden input so the frame's validity + form value work; the
            document the user edits is the contenteditable beside it. A composite control does the same
            thing in DateInput — see FieldFrame's `messageId` note. */}
        <Field.Control render={<input type="hidden" value={value ?? ""} readOnly />} />
        <EditorContent
          editor={editor}
          className={cn(
            "relative min-w-0 flex-1 overflow-y-auto",
            PROSE,
            PROSE_NUMBERING[numbering],
            PROSE_PAD[size],
            // After `PROSE_PAD`, so tailwind-merge lets the gutter win over that step's `px-*`.
            dragHandle && editable && DRAG_GUTTER,
            PROSE_MIN_H[size],
            CONTROL_TEXT[size],
            // The measure caps `.ProseMirror` and not this scroller: the padding, the drag gutter and
            // the scrollbar belong to the BOX, so capping the box would centre the gutter with the
            // text and leave the scrollbar floating in the middle of the page. `max-w-*` is read from
            // a custom property because Tailwind scans source TEXT — an interpolated `max-w-[720px]`
            // compiles to nothing at all, silently (the trap `prose.ts` opens with).
            maxWidth !== null && MEASURE
          )}
          style={maxWidth !== null ? ({ "--jz-rte-measure": `${maxWidth}px` } as React.CSSProperties) : undefined}
        />
        {/* Below the document, and shown in a read-only view too: "how long is this" is a fact about
            the content, not an editing affordance. */}
        {count !== "none" && editor ? <CountBar editor={editor} count={count} maxLength={maxLength} size={size} labels={t} /> : null}
      </div>
    </FieldFrame>
  );
}
