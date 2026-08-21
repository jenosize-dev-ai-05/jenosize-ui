import * as React from 'react';
import { b as ColorKind } from './color-value-DYzChVOW.js';
import { R as RichTextEditorLabels } from './labels-C992bt7G.js';
import { C as ControlSize } from './control-size-CaxQhkKh.js';

/**
 * Every tool the editor can render. Phase 2 shipped the first thirteen — the marks/blocks every editor
 * on earth ships, plus history; phase 3 adds Tier 2, which is what turns `"full"` into a full toolbar.
 *
 * Ordering here is the DECLARATION order, not the toolbar order; the toolbar's order and grouping is
 * {@link TOOLBAR_PRESETS}, because the same tool sits in different groups in different presets.
 */
type RichTextTool = "bold" | "italic" | "underline" | "strike" | "clearFormat" | "blockType" | "bulletList" | "orderedList" | "indent" | "outdent" | "link" | "undo" | "redo" | "blockquote" | "hr" | "code" | "codeBlock" | "codeLanguage" | "taskList" | "alignLeft" | "alignCenter" | "alignRight" | "alignJustify" | "superscript" | "subscript" | "image" | "table" | "textColor" | "highlight" | "fullscreen";
/**
 * The block types the `blockType` Select offers. A closed set with its own union, so the Select's
 * `value` is checked against it — never a bare `string` that could carry a level the schema has no
 * node for.
 *
 * Heading levels stop at 3 deliberately: StarterKit's `heading` allows 1–6, but a document with six
 * heading ranks is an outline nobody can hold, and the reference's own text-style menu stops at 3.
 */
type RichTextBlockType = "paragraph" | "heading1" | "heading2" | "heading3";
/**
 * What the `toolbar` prop accepts. ONE prop with a `"none"` member — never `showToolbar` +
 * `toolbarItems`, which could express the contradiction `showToolbar={false} toolbarItems={[…]}` and
 * would then need a dev-warn to police a state the type invented (AGENTS §4).
 */
type RichTextToolbar = "basic" | "full" | "none" | readonly (readonly RichTextTool[])[];

/**
 * The eight colours the library ships, in grid order.
 *
 * Eight rather than the six hues `utility-*` happens to declare: six is thin for a text editor, and
 * the palette is not the badge ramp (see the `--color-prose-*` block in `theme.css` for why it is
 * its own role family). `brand` is in the set because it is the one name whose whole point is that
 * it is late-bound — a document coloured "brand" follows the site through a rebrand.
 *
 * **`orange` was measured and cut, and the reason is the chip rather than the colour.** At the text
 * stop it and `amber` are both burnt orange (`orange-700` and `amber-700` differ by a few degrees of
 * hue), and their `-50` washes are both pale peach — so the grid rendered two adjacent circles a
 * user could not tell apart, which is a picker offering a choice that is not one. `amber` stayed
 * because it is the house's own warning hue and because a highlighter is yellow. A ninth colour that
 * is genuinely distinguishable is a `colors` entry away; a ninth that is not is worse than eight.
 */
declare const PROSE_COLOR_NAMES: readonly ["neutral", "brand", "red", "amber", "green", "blue", "purple", "pink"];
/** One of the eight names the library ships a role for. */
type ProseColorName = (typeof PROSE_COLOR_NAMES)[number];
/**
 * A colour the caller adds beyond the eight — the escape hatch that keeps the default palette bounded
 * without hard-capping it.
 *
 * `name` is **open by design** (`OPEN_BY_DESIGN` in `scripts/check-prop-types.mjs`): it is a CSS
 * class fragment and a custom-property suffix that only the consuming app's own stylesheet can
 * define, so nothing in this library could enumerate it. That openness is exactly why it owes a
 * dev-mode warning rather than silent absorption — see {@link resolveProseColors}. Everything else
 * about the slot is closed: there is no colour VALUE here, because the value lives in the app's CSS
 * and is therefore written once.
 *
 * ```css
 * :root { --color-prose-teal: #0e7490 }
 * .jz-prose .jz-color--teal { --jz-color: var(--color-prose-teal) }
 * .jz-prose .jz-mark--teal  { --jz-mark:  var(--color-prose-teal) }
 * ```
 */
interface ProseColorSlot {
    /** The stored name. Becomes `jz-color--<name>` in the document and `--color-prose-<name>` in CSS,
     *  so it must be a bare CSS identifier: letters, digits, `-` and `_`. */
    name: string;
    /** What the chip announces. Per-instance CONTENT, so it is a prop rather than a `labels` key —
     *  the library cannot have a default for a colour it does not ship. */
    label: string;
}
/** A member of the `colors` prop: one of ours by name, or one of the caller's own. */
type RichTextColor = ProseColorName | ProseColorSlot;
/**
 * What one coloured run carries — **exactly one of three answers, never a combination.**
 *
 * A union rather than a `name` / `custom` / `gradient` triple of nullable attributes (AGENTS §4,
 * "mutually exclusive ⇒ ONE union"): the triple can express two answers at once, which would then
 * need a rule about which wins, and every reader would have to know it. Here the parser produces one
 * member and the serializer consumes one member.
 *
 * The `kind` is DECLARED, never sniffed off the string's shape. A `gradient` is not "a `color` that
 * happens to start with `linear-gradient(`" — that is the `separators?: string[]` mistake AGENTS §4
 * names, and it would make a CSS function name load-bearing in the storage format.
 */
type ProseColorValue = 
/** One of the palette names — late-bound through `--color-prose-<name>`, so it repaints for dark. */
{
    readonly kind: "name";
    readonly name: string;
}
/** A literal CSS colour. Theme-fixed, by nature: a value cannot follow a palette it is not in. */
 | {
    readonly kind: "solid";
    readonly color: string;
}
/** A literal CSS gradient, as `toCss()` writes it. Painted through `background-clip: text`. */
 | {
    readonly kind: "gradient";
    readonly gradient: string;
};

/**
 * **The counter strip** — the band under the document that says how long it is.
 *
 * A separate component for one reason that is not tidiness: it subscribes to the document's SIZE, and
 * every keystroke changes that. Reading the counts in `RichTextEditor` would re-render the whole
 * editor — toolbar, popovers and all — on every character typed. Here the subscription is scoped to a
 * strip made of two spans, and `useEditorState`'s equality function stops even that when the numbers
 * did not change (typing inside a word changes neither count until a space arrives).
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */

/**
 * What the strip shows.
 *
 * **One union, not `showWordCount` ＋ `showCharacterCount`.** Two booleans answering the same question
 * can express every combination including the one that has no name — "neither", which would then be
 * an unspellable default — and AGENTS §4 is explicit that a set of answers to one question is a union.
 * `"none"` is the named off state, and it is the default: a counter is chrome, and chrome nobody asked
 * for is chrome they have to look past.
 *
 * `maxLength` does NOT imply a member. A cap can be enforced silently — a `<textarea maxlength>` is —
 * and a caller who wants the user to see it coming asks for `"characters"`, which then renders the
 * fraction rather than the bare number.
 */
type RichTextCount = "none" | "characters" | "words" | "both";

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

/**
 * One person (or team, or anything else) the `@` menu can insert.
 *
 * `id` is the caller's own key and the only thing that survives into the document besides the name —
 * it is what an app looks up later, so it is required rather than defaulted from the label.
 */
interface MentionItem {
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

/**
 * **The mention menu** — `@` at a word boundary opens the caller's directory at the caret.
 *
 * The one suggestion surface whose rows the library does not know. `mentions` is a FUNCTION, and that
 * is the whole configuration: present ⇒ the feature is on, absent ⇒ `@` is a plain character. A
 * separate `showMentions` boolean beside it could express the contradiction "on, with nothing to show"
 * and would need a dev-warn to police a state the type invented (AGENTS §4).
 *
 * **The wire is the caller's, the state is ours** — the same split the library holds everywhere else.
 * We own the query, the debouncing question, the pending flag, the race guard and the surface; the
 * caller owns the request. Concretely: **there is no debounce here on purpose.** A directory that lives
 * in memory should answer on every keystroke, and one that lives behind HTTP should be debounced by
 * the function that makes the request — where the caller can also cache, abort and retry. A debounce
 * baked in here would be latency the in-memory case cannot remove.
 *
 * What we DO own is the race: responses can arrive out of order, and a slow answer for `ja` landing
 * after a fast one for `jane` would show the wrong list under the right query. Every request carries a
 * sequence number and a stale one is dropped — the same guard `Combobox`'s async search uses.
 */

/**
 * Where the rows come from.
 *
 * Async by declaration even for an in-memory list, because the two cannot be one type without the
 * caller having to know which one we will `await` — and a directory that starts in memory and moves
 * behind an API later should not be a breaking change at the call site. `async () => PEOPLE` is the
 * in-memory spelling and costs one microtask.
 *
 * The `query` is what was typed after the `@`, already trimmed of the trigger. It is `""` the moment
 * the menu opens, and that call is a real one: it is what fills the list before anyone has typed.
 */
type MentionSource = (query: string) => Promise<readonly MentionItem[]>;

/**
 * How an ordered list COUNTS. A closed set, so a named union whose member owns every behaviour
 * derived from it (AGENTS §4) — there is one table below and nothing re-derives a second answer.
 */
type RichTextNumbering = "decimal" | "outline";

/** What a pasted image URL becomes. A closed set of outcomes, so a union rather than a boolean — and
 *  `"link"` is a real member rather than an unspellable "feature off" (AGENTS §4). */
type RichTextPasteImageUrl = "image" | "link";

type RichTextEditorSize = ControlSize;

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
type RichTextEditorFullscreenProps = {
    fullscreen: boolean;
    onFullscreenChange: (fullscreen: boolean) => void;
} | {
    fullscreen?: never;
    onFullscreenChange?: (fullscreen: boolean) => void;
};
interface RichTextEditorBaseProps {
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
type RichTextEditorProps = RichTextEditorBaseProps & RichTextEditorFullscreenProps;
declare function RichTextEditor(props: RichTextEditorProps): React.JSX.Element;

interface RichTextContentProps {
    /**
     * The stored document, as HTML.
     *
     * **Open by design** — an HTML document is a grammar, not a vocabulary we own, so there is no
     * narrower type available (the same reason `RichTextEditor`'s `value` is open). It is written into
     * the DOM as markup: pass something produced by `RichTextEditor`, or run it through
     * `sanitizeRichText` on write. See the note above for why this component does not do it for you.
     */
    value: string;
    /** Base type size for the document. Matches `RichTextEditor`'s, so an editor and its published
     *  page read at the same scale. @default "md" */
    size?: ControlSize;
    /** How an ordered list counts — the same closed union, and the same ONE table, the editor uses.
     *  @default "decimal" */
    numbering?: RichTextNumbering;
    /** Layout and spacing only, merged via `cn()`. Never restyles the prose — that is `jz-prose`'s. */
    className?: string;
}
/**
 * Render a stored `RichTextEditor` document.
 *
 * Not a Field control: no label, no validity, no `fullWidth`, and it must never touch `FieldFrame` —
 * that would enrol it in `field:check` and owe it all ten frame props for nothing.
 */
declare function RichTextContent({ value, size, numbering, className }: RichTextContentProps): React.JSX.Element;
declare namespace RichTextContent {
    var displayName: string;
}

export { type MentionItem, type MentionSource, type ProseColorName, type ProseColorSlot, type ProseColorValue, type RichTextBlockType, type RichTextColor, RichTextContent, type RichTextContentProps, type RichTextCount, RichTextEditor, type RichTextEditorBaseProps, type RichTextEditorFullscreenProps, RichTextEditorLabels, type RichTextEditorProps, type RichTextEditorSize, type RichTextNumbering, type RichTextTool, type RichTextToolbar };
