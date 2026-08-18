/**
 * RichTextEditor — **phase 2 page.** Kitchen-sink playground ＋ the cursor-spike stages, which stay
 * because they are the gate this component rests on and they are still the only place the
 * form-binding behaviour is visible.
 *
 * Not yet the story-first page AGENTS §9 requires — that is phase 6's job, together with the
 * behavioural stories, the exhaustive reference appendix and the pixel baselines. The registry entry
 * stays `status: "todo"` until then.
 *
 * **A `todo` entry does NOT exempt a slug from `check:component`** — it only keeps the page out of the
 * 110 pixel baselines. So the component, its spec, its axe test and its barrel export all have to
 * exist for `pnpm gates fast` to pass, which is why phase 2 lands them together rather than leaving
 * the spike parked.
 */
import * as React from "react";

import {
  Button,
  Callout,
  Card,
  RichTextContent,
  RichTextEditor,
  type ProseColorValue,
  type RichTextEditorSize,
  type RichTextNumbering,
  type RichTextTool,
} from "../../src";
import { highlightRichText } from "../../src/components/rich-text-editor/bake";
import { EditorContent, StarterKit, useEditor } from "../../src/components/rich-text-editor/engine";
import { sanitizeRichText } from "../../src/components/rich-text-editor/sanitize";
import { useDocumentSync } from "../../src/components/rich-text-editor/sync";
// The language union is not public API — it is a code block's own attribute, not a prop — so the page
// reads it from the same table the component does rather than duplicating eleven names.
import { CODE_LANGUAGE_ORDER, CODE_LANGUAGES, type RichTextCodeLanguage } from "../../src/components/rich-text-editor/tools";
import { useForm } from "../../src/form";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ================================================================= kitchen sink */

const TOOLBARS = [
  { value: "basic", label: "basic — bold/italic/underline · lists · link" },
  { value: "full", label: "full — all thirteen, in five groups" },
  { value: "none", label: "none — no toolbar at all" },
] as const;

const SIZES = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md (default)" },
  { value: "lg", label: "lg" },
] as const;

const NUMBERINGS = [
  { value: "decimal", label: "decimal (default) — nested restarts at 1." },
  { value: "outline", label: "outline — 1. / 1.1. / 1.1.1." },
] as const;

interface SinkConfig {
  toolbar: "basic" | "full" | "none";
  size: RichTextEditorSize;
  numbering: RichTextNumbering;
  label: string;
  placeholder: string;
  hint: boolean;
  required: boolean;
  error: boolean;
  disabled: boolean;
  readOnly: boolean;
  fullWidth: boolean;
}

/** Serialized from the SAME config the preview renders from, so the two cannot drift (AGENTS §9). */
function buildSinkCode(cfg: SinkConfig): string {
  const lines = ["<RichTextEditor", `  label="${cfg.label}"`];
  if (cfg.toolbar !== "basic") lines.push(`  toolbar="${cfg.toolbar}"`);
  if (cfg.size !== "md") lines.push(`  size="${cfg.size}"`);
  if (cfg.numbering !== "decimal") lines.push(`  numbering="${cfg.numbering}"`);
  if (cfg.placeholder) lines.push(`  placeholder="${cfg.placeholder}"`);
  if (cfg.hint) lines.push(`  hint="Markdown shortcuts work — try \`## \`"`);
  if (cfg.required) lines.push("  required");
  if (cfg.error) lines.push(`  error="Body is required"`);
  if (cfg.disabled) lines.push("  disabled");
  if (cfg.readOnly) lines.push("  readOnly");
  if (!cfg.fullWidth) lines.push("  fullWidth={false}");
  lines.push("  value={html}", "  onChange={setHtml}", "/>");
  return lines.join("\n");
}

function KitchenSink() {
  const [cfg, setCfg] = React.useState<SinkConfig>({
    toolbar: "full",
    size: "md",
    numbering: "decimal",
    label: "Article body",
    placeholder: "Tell the story…",
    hint: true,
    required: false,
    error: false,
    disabled: false,
    readOnly: false,
    fullWidth: true,
  });
  const [html, setHtml] = React.useState(
    '<h2>A short heading</h2><p>Some <strong>bold</strong> and <em>italic</em> body copy, plus a <a href="https://example.com">link</a>.</p><ul><li>a bullet</li><li>another</li></ul>'
  );
  const set = <K extends keyof SinkConfig>(key: K, value: SinkConfig[K]) => setCfg((c) => ({ ...c, [key]: value }));

  return (
    <StoryPlayground
      title="Playground"
      description="Every prop on one control. The code below serializes from the same config the preview renders from."
      layout="stack"
      preview={
        <RichTextEditor
          label={cfg.label}
          toolbar={cfg.toolbar}
          size={cfg.size}
          numbering={cfg.numbering}
          placeholder={cfg.placeholder}
          hint={cfg.hint ? "Markdown shortcuts work — try `## `" : undefined}
          required={cfg.required}
          error={cfg.error ? "Body is required" : undefined}
          disabled={cfg.disabled}
          readOnly={cfg.readOnly}
          fullWidth={cfg.fullWidth}
          value={html}
          onChange={setHtml}
        />
      }
      controls={
        <div className="grid gap-4 sm:grid-cols-2">
          <ControlSelect label="Toolbar" value={cfg.toolbar} options={TOOLBARS} onChange={(v) => set("toolbar", v)} />
          <ControlSelect label="Size" value={cfg.size} options={SIZES} onChange={(v) => set("size", v)} />
          <ControlSelect label="Numbering" value={cfg.numbering} options={NUMBERINGS} onChange={(v) => set("numbering", v)} />
          <Field label="Label">
            <input
              className="h-10 w-full rounded-lg bg-primary px-3 text-md text-primary ring-1 ring-primary outline-none ring-inset focus-visible:ring-2 focus-visible:ring-focus-ring"
              value={cfg.label}
              onChange={(e) => set("label", e.target.value)}
            />
          </Field>
          <Field label="Placeholder">
            <input
              className="h-10 w-full rounded-lg bg-primary px-3 text-md text-primary ring-1 ring-primary outline-none ring-inset focus-visible:ring-2 focus-visible:ring-focus-ring"
              value={cfg.placeholder}
              onChange={(e) => set("placeholder", e.target.value)}
            />
          </Field>
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Read only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </div>
      }
      footer={<CodeBlock code={buildSinkCode(cfg)} />}
    />
  );
}

/* ================================================================= custom toolbar */

const CUSTOM_TOOLBAR_CODE = `{/* nested arrays are the visual groups — one <Separator> between each */}
<RichTextEditor
  label="Comment"
  placeholder="Say something useful…"
  toolbar={[
    ["bold", "italic"],
    ["bulletList"],
    ["link"],
  ]}
/>`;

/* ================================================================= every tool, one story each
 *
 * One story per tool, with the toolbar scoped to exactly the tools under discussion — pressing the
 * one button IS the demo, and the source beside it is the whole call rather than a preset name.
 *
 * Tools the tool table already reasons about as ONE question share a block: the four aligns (exactly
 * one is ever lit) and the four inline marks (four independent switches over the same run). Four
 * separate stories each asking "which of us is lit?" would teach the opposite of what the table says.
 *
 * Everything a block renders comes from its own entry — the scoped toolbar, the seed document and the
 * shown source are one config, so the preview and its code cannot drift (AGENTS §9).
 */

interface ToolStory {
  title: string;
  description: string;
  /** The field label. Doubles as the story's name inside the preview. */
  label: string;
  /** The tools this block covers, nested exactly as `toolbar` takes them. */
  tools: readonly (readonly RichTextTool[])[];
  /** The seed document — already showing what the tool produces, so the story reads before it is pressed. */
  doc: string;
}

/** Serialized from the SAME entry the preview renders from. The document is emitted as an inline
 *  `const` so the snippet stays self-contained (AGENTS §9): no page-local symbol a reader cannot see. */
function buildToolCode(story: ToolStory): string {
  const groups = story.tools.map((group) => `[${group.map((tool) => `"${tool}"`).join(", ")}]`).join(", ");
  return [
    `const doc = ${JSON.stringify(story.doc)};`,
    "",
    "<RichTextEditor",
    `  label="${story.label}"`,
    `  toolbar={[${groups}]}`,
    "  defaultValue={doc}",
    "/>",
  ].join("\n");
}

function ToolStoryBlock({ story }: { story: ToolStory }) {
  // Uncontrolled on purpose: the story is about the button. A controlled value would put the sync
  // layer — which has its own stages further down the page — between the reader and the tool.
  return (
    <ExampleBlock title={story.title} description={story.description} code={buildToolCode(story)}>
      <RichTextEditor label={story.label} toolbar={story.tools} defaultValue={story.doc} />
    </ExampleBlock>
  );
}

/** Text style, marks, alignment, lists, quotes — everything up to the seam where `full` stops
 *  formatting what is there and starts inserting something new. The code-block story sits at that
 *  seam, and is a playground rather than an ExampleBlock, which is why the list is in two halves. */
const TEXT_TOOL_STORIES: readonly ToolStory[] = [
  {
    title: "blockType — paragraph and three heading levels",
    description:
      "One question with one answer, so it is a <Select> and never four heading buttons of which only one can win. Put the caret in a line and the Select reports what that line IS; pick another member and it converts in place. Levels stop at 3 deliberately — StarterKit allows six, but a document with six heading ranks is an outline nobody can hold.",
    label: "Article",
    tools: [["blockType"]],
    doc: "<h1>Heading 1</h1><h2>Heading 2</h2><h3>Heading 3</h3><p>Body copy. Move the caret between these lines and the Select follows it.</p>",
  },
  {
    title: "bold · italic · underline · strike — the inline marks",
    description:
      "Four INDEPENDENT switches, not one question: a single run can carry all four at once, which is why they are four toggles rather than a Select. Each is a mark over the selection, so pressing one with no selection arms it for what you type next. Mod+B · Mod+I · Mod+U · Mod+Shift+S.",
    label: "Copy",
    tools: [["bold", "italic", "underline", "strike"]],
    doc: "<p>Plain, <strong>bold</strong>, <em>italic</em>, <u>underlined</u>, <s>struck</s> — and <strong><em><u>all three at once</u></em></strong>.</p>",
  },
  {
    title: "code — a boxed inline run",
    description:
      "A mark, like bold: it wraps a run INSIDE a paragraph, so it takes the inline recipe (a small radius and the subtle fill) and never the code block's padding. Mod+E. It and codeBlock are different nodes entirely, and the toolbar keeps them apart for that reason.",
    label: "Note",
    tools: [["code"]],
    doc: "<p>Reach the copy layer through <code>useLabels()</code> and the link layer through <code>useLinkElement()</code> — never a hand-written string or anchor.</p>",
  },
  {
    title: "textColor · highlight — a NAME first, a value on purpose",
    description:
      "Both open the same surface: a grid of chips over NAMES, and the full `<ColorPicker>` under it. A chip commits on one press and stores a class pair (`jz-color jz-color--blue`) the stylesheet binds late, so the document repaints for dark and follows a rebrand. The picker stages a draft and commits on Apply, storing a value on `--jz-color` — which is the powerful half and the one thing that can never be theme-aware. The two tools stack on one run and neither resets the other; a colour beats a link's brand colour while the underline stays, and it survives being marked as inline code. The first chip is 'None', which removes only its own mark — Clear formatting is what takes bold with it.",
    label: "Copy",
    tools: [["textColor", "highlight"], ["bold", "code", "link"], ["clearFormat"]],
    doc: '<p>Select a run and pick a chip. Here is <span class="jz-color jz-color--blue">a coloured run</span>, <mark class="jz-mark jz-mark--amber">a highlighted one</mark>, and <span class="jz-color jz-color--red"><mark class="jz-mark jz-mark--amber">both at once</mark></span>.</p><p>It composes with everything else: <span class="jz-color jz-color--green"><strong>bold and green</strong></span>, <span class="jz-color jz-color--purple"><code>coloured code</code></span>, and <span class="jz-color jz-color--red"><a href="https://example.com">a link that is red and still underlined</a></span>.</p>',
  },
  {
    title: "clearFormat — marks off AND structure off",
    description:
      "Both halves, deliberately: unsetting the marks alone would leave a heading a heading, and clearing the nodes alone would leave the bold behind. A 'clear formatting' that left one of the two is the button people press twice and still do not trust. The link mark goes with the rest — here a link IS formatting, so the text stays and the href goes (Word and Google Docs keep theirs, which is why this says so out loud). It is an action, not a toggle: there is no 'formatting is currently cleared' state to announce.",
    label: "Pasted copy",
    tools: [["bold", "italic", "code"], ["clearFormat"]],
    doc: '<h3>A <strong>bolded</strong> heading</h3><p>Body with <strong>bold</strong>, <em>italic</em>, <code>code</code> and a <a href="https://example.com">link</a>. Select all of it and press the eraser.</p>',
  },
  {
    title: "superscript · subscript",
    description:
      "Two toggles that exclude each other — pressing one unsets the other first, because a character cannot be raised and lowered at once. That exclusion is enforced by the COMMAND, not by the schema: neither mark declares `excludes` upstream, so without the unset a character could carry both. Toggles rather than one three-member question because 'neither' is the resting state, reached by pressing the lit button again. Mod+. and Mod+,",
    label: "Formula",
    tools: [["superscript", "subscript"]],
    doc: "<p>E = mc<sup>2</sup>, the solvent is H<sub>2</sub>O, and this sentence carries a footnote marker<sup>1</sup>.</p>",
  },
  {
    title: "alignLeft · alignCenter · alignRight · alignJustify — four members of one question",
    description:
      'Exactly one is ever lit. An unaligned block carries NO text-align attribute at all — the extension\'s default is null deliberately, because defaulting it to left would stamp style="text-align: left" onto every paragraph in every document. So alignLeft reports the unset state, and pressing it UNSETS rather than writing left in. Only headings and paragraphs are alignable: a list item would let the marker and its text disagree about which edge they hang from.',
    label: "Layout",
    tools: [["alignLeft", "alignCenter", "alignRight", "alignJustify"]],
    doc: '<p>Left — which is also the unset state, carrying no attribute.</p><p style="text-align: center">Centred.</p><p style="text-align: right">Right.</p><p style="text-align: justify">Justified copy needs enough words to show what it does to the gaps between them, so this line runs on a good deal longer than the three above it.</p>',
  },
  {
    title: "bulletList · orderedList",
    description:
      "Two block conversions, and each converts the other — an ordered list pressed with bulletList becomes bulleted rather than nesting inside itself. Mod+Shift+7 and Mod+Shift+8. How an ordered list COUNTS is a separate decision (`numbering`, further down) and never a content one: both members paint the same <ol><li> tree.",
    label: "Steps",
    tools: [["bulletList", "orderedList"]],
    doc: "<ul><li><p>a bullet</p></li><li><p>another</p></li></ul><ol><li><p>first</p></li><li><p>second</p></li></ol>",
  },
  {
    title: "taskList — checkboxes that live in the document",
    description:
      "The checked state is an attribute on the item, so it round-trips inside `value`: this is content, not view state, and ticking a box fires onChange like any keystroke. Items nest, because pressing indent inside one already implies it — a schema that refused would leave the button enabled and the command silently doing nothing. Mod+Shift+9.",
    label: "Checklist",
    tools: [["taskList", "indent", "outdent"]],
    doc: '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Write the tool table</p></li><li data-type="taskItem" data-checked="false"><p>Give every tool a story</p><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>…including the nested ones</p></li></ul></li></ul>',
  },
  {
    title: "indent · outdent — nesting, and only inside a list",
    description:
      "Indent in a ProseMirror document is list NESTING, not a margin: there is no indent property to increment on a paragraph. So these sink and lift a list item, and grey out everywhere else rather than pretending. That greying is a real availability question asked of the engine (`can().sinkListItem`), which is why the first item of a list cannot be indented either — it has no sibling to nest under. Tab and Shift+Tab do the same from the keyboard.",
    label: "Outline",
    tools: [["bulletList", "indent", "outdent"]],
    doc: "<ul><li><p>top level</p><ul><li><p>already nested once</p></li></ul></li><li><p>put the caret here and press indent</p></li></ul>",
  },
  {
    title: "blockquote",
    description:
      "A block that WRAPS other blocks, so a list or a second paragraph can live inside one — which is why it is a toggle over the selection rather than a conversion of one line. Mod+Shift+B, or type `> ` at the start of a line.",
    label: "Quote",
    tools: [["blockquote", "bulletList"]],
    doc: "<blockquote><p>A quote holds whole blocks, not a line.</p><ul><li><p>including a list</p></li></ul></blockquote><p>Ordinary copy after it.</p>",
  },
];

/** The other half — insertions and history. See {@link TEXT_TOOL_STORIES} for why the list is split. */
const INSERT_TOOL_STORIES: readonly ToolStory[] = [
  {
    title: "hr — a horizontal rule",
    description:
      "An action and a node in one press. A rule has no text position of its own, so the caret lands on the GAPCURSOR beside it — the thin blinking bar between blocks, which the prose styles have to paint themselves. Without that paint this tool reads as 'inserts a line and loses the cursor'. Typing `---` on an empty line does the same when markdownInput is on. Once it is there, SELECT it: a divider carries a texture, a weight and a colour, and the strip that writes them appears under it — see The divider strip below.",
    label: "Section break",
    tools: [["hr"]],
    doc: "<p>Above the rule.</p><hr><p>Below it — click just under the rule to find the gapcursor.</p>",
  },
  {
    title: "link — the URL popover",
    description:
      'Mod+K, or the button. Pressed with the caret inside an existing link it EDITS that link rather than making a second one, and clearing the field removes it. Two things are set for you and are not optional: `javascript:` never becomes a live mark (the protocol allowlist is named here rather than inherited, so a future upstream default cannot widen ours), and every link carries rel="noopener noreferrer nofollow" — a new tab without rel leaks the referrer, and this is content a stranger typed. While the editor is editable a click PLACES THE CARET instead of navigating; readOnly flips that, because there the document is being consumed.',
    label: "Body",
    tools: [["link", "clearFormat"]],
    doc: '<p>An <a href="https://example.com">existing link</a> — put the caret inside it and press the button to edit it. Typing a bare URL like https://base-ui.com autolinks as you go.</p>',
  },
  {
    title: "image — URL and alt text",
    description:
      'A URL field plus an alt field. alt="" is passed through exactly as written: an empty alt is a CLAIM (this is decorative), while a missing one is an unanswered question that assistive tech answers by reading the file name out loud. The image is always its own block (`inline: false`), and the reason is the layout vocabulary rather than the caret: data-width is a percentage of the COLUMN and data-align is margin-inline, both of which are block mechanisms an inline image has no equivalent of. The gapcursor above and below it is a consequence of that choice, not the motive for it — an inline image would need no gapcursor at all. The measured cost is that an image inside a paragraph is lifted out of it, so a sentence with a picture in the middle becomes three blocks. Base64 sources are refused by the schema — a pasted screenshot would otherwise inline a megabyte of data URL into `value`, which onChange then re-emits on every keystroke. There is no upload path yet: the library already owns an upload layer, and progress there is client-side (100% is not acceptance), so it lands as a phase of its own rather than a field here.',
    label: "Article",
    tools: [["image"]],
    doc: '<p>An image sits in its own block:</p><img src="https://picsum.photos/seed/jenosize/640/240" alt="A placeholder photograph"><p>…and the caret can reach the gap on either side of it.</p>',
  },
  {
    title: "image layout — align, and drag an edge to resize",
    description:
      'Click a picture and two things appear: a strip with the three alignments, and a grip on whichever edge the layout leaves free — right for a left-hung image, left for a right-hung one, both when it is centred (where one pointer-pixel is two picture-pixels, because both edges travel). Neither is behind a prop: alignment would otherwise be unreachable in a toolbar="none" editor. The width SNAPS to 5% steps, and that is structural rather than cosmetic — it is stored as data-width, which a stylesheet can enumerate, because an inline style is what sanitizeRichText strips from an img and what would beat every rule in the sheet. The drag writes the document ONCE, on release, so one gesture is one undo. Shift+← and Shift+→ do the same from the keyboard: the grips are aria-hidden and take no tab stop, the same call the calendar makes about its event edges. The align buttons are the SAME four tools that align text — an image is not in TextAlign\'s types and cannot be (text-align on an <img> positions nothing, because the image IS the block), so it carries its own attribute; justify is greyed, having no lines to justify.',
    label: "Article",
    tools: [["alignLeft", "alignCenter", "alignRight", "alignJustify"], ["image"]],
    doc: '<p>This one is centred at half the column — click it and drag either grip.</p><img src="https://picsum.photos/seed/jenosize/640/240" alt="A placeholder photograph" data-align="center" data-width="50"><p>This one carries no layout attributes at all, so it renders at its own size, capped by the column. That absence is the resting state: a document written before any of this existed comes out byte-identical.</p><img src="https://picsum.photos/seed/jenosize-2/320/200" alt="A smaller placeholder photograph">',
  },
  {
    title: "image — a linked picture",
    description:
      'A picture cannot carry the link MARK — marks live on inline content and a block node has none — so an <a> wrapping an <img> used to parse down to a bare image with the destination gone, silently and with no trace in the value. A banner that links, a logo that links, a thumbnail that opens an article: all ordinary. So the destination is an ATTRIBUTE on the image node, set from the popover\'s "Link to" field and rendered as a wrapping anchor. Three deliberate choices: rel is FORCED rather than stored (the value in an inbound document is whatever some other tool wrote, and a missing rel leaks the referrer); there is no target, so a linked picture opens in the same tab like every other link here; and the scheme is allowlisted to http/https/mailto/tel, because this node renders its own anchor and so gets none of the protection Tiptap gives the link mark — a javascript: destination is refused and the picture is inserted without a link rather than the insert failing.',
    label: "Article",
    tools: [["image", "link"]],
    doc: '<p>The banner below links to example.com — select it and open the image popover to see the field.</p><a href="https://example.com"><img src="https://picsum.photos/seed/jenosize-3/640/200" alt="A linked banner" data-width="75"></a><p>An anchor whose only child is a picture wears no underline: the link rule is written for a run of text, and with no baseline the underline would paint a bar across the bottom of the photograph.</p>',
  },
  {
    title: "table — one tool, two surfaces",
    description:
      "Outside a table the popover is an insert grid (rows × columns × header row); inside one it is the op list — insert and delete row and column, merge, split, turn a row or column into a header, delete the table. One column of rows rather than a grid of buttons: at two columns every op label was cut, so both row buttons read 'Add row …' and there was no way to tell from the screen which one you were about to press. The same eleven ops also reach the caret directly, as a floating strip under the table — see The table strip below. Columns are deliberately NOT resizable: the resize plugin paints a handle and wraps the table in a view div of its own, and an affordance we do not paint is worse than one we do not offer. Widths still round-trip through the <colgroup>.",
    label: "Data",
    tools: [["table"]],
    doc: "<table><tbody><tr><th><p>Tool</p></th><th><p>Kind</p></th></tr><tr><td><p>bold</p></td><td><p>toggle</p></td></tr><tr><td><p>hr</p></td><td><p>action</p></td></tr></tbody></table><p>Put the caret in a cell, then press the button.</p>",
  },
  {
    title: "undo · redo",
    description:
      "Two actions, never toggles: there is no 'currently undone' state, and aria-pressed=\"false\" on one would claim to be a toggle that is off — a lie about its role. Both ask the engine whether there is anything left (`can().undo()`), so they grey out at the ends of the stack rather than sitting enabled and doing nothing. Mod+Z and Mod+Shift+Z.",
    label: "Draft",
    tools: [
      ["bold", "italic"],
      ["undo", "redo"],
    ],
    doc: "<p>Type something here, bold a word, then walk it back and forward again.</p>",
  },
];

/* ================================================================= codeBlock · codeLanguage */

/**
 * One snippet per member of the language union — the story covers the whole Select rather than the
 * one language whoever wrote the page happened to reach for.
 *
 * **Each one is a BLOCK, and each one paints every role its grammar can emit** — the five
 * `--color-prose-syntax-*` roles are comment · keyword · name · value · string, and the two-line
 * snippets these replaced reached three of them at best, so the control they were demonstrating looked
 * half-broken (`bash` painted NOTHING: `pnpm` is not one of the built-ins its grammar knows). Nine
 * members now hit all five. The three that do not are facts about the languages rather than gaps in
 * the demo, and they are worth knowing: `plain` has no grammar and paints nothing by design; `json`
 * has no comment syntax and no name scope at all (a key is `hljs-attr`, i.e. the VALUE role, which is
 * why an object of keys does not paint blue); and hljs's `sql` grammar never emits a name scope
 * either — a table or column identifier is body text, and only its keywords, types, functions,
 * strings, numbers and `--` comments carry colour.
 *
 * Coverage was measured against the real highlighter, not read off the screen: the roles are a
 * MANY-to-one mapping (`theme.css` folds ~30 hljs scopes onto five), so `built_in`, `literal`, `meta`
 * and `doctag` all read as `keyword`, and eyeballing a block cannot tell you which of them fired.
 *
 * Written as flush-left template literals because a code block's content is whitespace-significant —
 * indenting them to the object would indent every rendered line. Backticks and `${` are escaped for
 * the same reason they are escaped in the generated snippet below: the text is code ABOUT code.
 *
 * Keyed on the union rather than a loose record, so a member added to `CODE_LANGUAGES` fails to
 * compile here until it has a snippet: the same rule the tool table follows, applied to the demo.
 */

/** No grammar, so no paint — the control case. Deliberately prose-shaped: a block that is not code at
 *  all is the honest use for `plain`, and it also shows the block's wrapping without a single span. */
const PLAIN_SNIPPET = `Release checklist — v0.3.0

  1. pnpm gates full          (fast + full, in that order)
  2. update the two baselines (rich-text-editor, both themes)
  3. tag, push, publish

Nothing here is coloured. \`plain\` writes no class onto the
node at all, and auto-detection is refused rather than left
unconfigured, so the editor never guesses at a block whose
author left it plain.`;

const BASH_SNIPPET = `#!/usr/bin/env bash
# Cut a release: gates, then baselines, then the tag.
set -euo pipefail

readonly LEVEL="\${1:-patch}"
readonly BASELINES=122

baseline() {
  local slug=$1
  if [[ ! -d dist ]]; then
    echo "no dist — run pnpm build first" >&2
    return 1
  fi
  pnpm exec playwright test -g "$slug —" --update-snapshots=all
}

for theme in light dark; do
  printf 'checking %s against %d baselines\\n' "$theme" "$BASELINES"
done

baseline rich-text-editor && pnpm release "$LEVEL" --push`;

const CSS_SNIPPET = `/* One paint for every divider — the three custom properties
   travel together, so a half-set leaks. */
@layer components {
  .rule-y {
    background-image: var(--rule-image);
    background-size: var(--rule-size);
    background-repeat: repeat-x;
    color: var(--rule, #d5d7da);
  }

  .rule-y[data-tone="strong"]:not(:last-child)::after {
    content: "";
    display: block;
    block-size: 3px;
    opacity: 0.72;
  }
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --color-prose-syntax-string: oklch(87.1% 0.15 154.449);
  }
}`;

const HTML_SNIPPET = `<!doctype html>
<!-- What a published page ships: the same document with no editor
     view, so the block below is plain. -->
<article class="jz-prose" data-theme="dark" lang="en">
  <h2 id="rules">Rule vocabulary</h2>
  <p>Three textures &amp; one table: <em>line</em>, <em>dot</em>, <em>dashed</em>.</p>
  <figure data-align="center" data-width="75">
    <img src="/cover.png" alt="" width="640" height="240" loading="lazy" />
    <figcaption>A caption, and an entity: &#8212;</figcaption>
  </figure>
  <pre><code class="language-ts">export const weight = 3;</code></pre>
  <input type="checkbox" checked disabled />
</article>`;

const JAVASCRIPT_SNIPPET = `/**
 * Merge Tailwind classes — clsx for the conditionals, tailwind-merge
 * for the conflicts. \`className\` is LAST so the caller wins.
 * @param {...string} parts
 * @returns {string}
 */
export function cn(...parts) {
  return twMerge(clsx(parts));
}

const RULE_PROPERTY = /^--rule(-image|-size)?$/;

export const paint = {
  texture: "dashed",
  weight: 1.5,
  inherits: false,
  fallback: null,
};

// They inherit, so set all three or none.
for (const [key, value] of Object.entries(paint)) {
  if (!RULE_PROPERTY.test(\`--\${key}\`)) continue;
  console.warn(\`unset \${key}\`, value ?? "—");
}`;

/** JSON reaches three roles and cannot reach the other two: there is no comment syntax, and a key is an
 *  `attr` (the VALUE role), not a name. Stated in the story rather than papered over. */
const JSON_SNIPPET = `{
  "name": "jenosize-ui",
  "version": "0.2.2",
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
    "./button": { "types": "./dist/button.d.ts", "import": "./dist/button.js" }
  },
  "peerDependencies": { "react": ">=19", "react-dom": ">=19" },
  "gates": ["fast", "full"],
  "baselines": 122,
  "publishConfig": { "access": "public", "provenance": null }
}`;

/** The two HTML entities are deliberate rather than decorative: an entity is the ONLY construct in
 *  hljs's markdown grammar that reaches the keyword role (it lands as `hljs-literal`), so without one
 *  this block colours four roles out of five. Headings are `section`, bullets are `bullet` (value), a
 *  quote is `quote` (comment), a link is `link` plus its `string`, and a footnote ref is `symbol`. */
const MARKDOWN_SNIPPET = `## Rule policy

Three textures &mdash; **line**, **dot** &amp; _dashed_ &mdash; and one paint.

- \`line\` — a hairline at the default tone
- \`dot\` — a 3px box, one px more than its own 2px dot
- \`dashed\` — a bounds affordance keeps its border

> A texture is a \`background-image\`, so it cannot follow a
> radius or turn a corner.[^1]

1. Read [the doc](docs/rule-policy.md)
2. Run \`pnpm rule:check\`

\`\`\`ts
const seam = ruleEdge("dot", "top");
\`\`\`

[^1]: Perimeters &amp; grid tessellations are permanently out.`;

const PYTHON_SNIPPET = String.raw`"""Regenerate docs/theme.md from theme.css — never hand-edit the table."""

from dataclasses import dataclass
from pathlib import Path

ROLES = ("keyword", "string", "comment", "name", "value")


@dataclass(frozen=True)
class Token:
    name: str
    value: str
    stops: int = 25

    def slug(self) -> str:
        # A role name is a slug, not copy — nothing translates it.
        return self.name.lower().replace(" ", "-")


def emit(tokens: list[Token], out: Path) -> None:
    if not tokens:
        raise ValueError("no tokens — @theme vars are pruned unless static")
    rows = [f"| {t.slug()} | {t.value} | {t.stops} |" for t in tokens]
    out.write_text("\n".join(rows), encoding="utf-8")
    print(f"wrote {len(rows)} rows to {out}")`;

const SQL_SNIPPET = `-- Components that still owe a pixel baseline, newest first.
with tagged as (
  select c.slug,
         c.status,
         count(b.id) as baselines,
         max(b.captured_at) as last_run
    from components as c
    left join baselines as b on b.slug = c.slug
   where c.status = 'ready'
     and c.updated_at >= date '2026-08-01'
   group by c.slug, c.status
)
select slug,
       baselines,
       case when baselines < 2 then 'missing' else 'ok' end as verdict
  from tagged
 where last_run is null
    or baselines <> 2
 order by baselines desc, slug
 limit 25;`;

const TSX_SNIPPET = `import * as React from "react";

import { Card, Separator, type RuleTexture } from "jenosize-ui";

interface HintProps {
  texture?: RuleTexture;
  children: React.ReactNode;
}

/** A \`tsx\` block highlights as TypeScript: nine grammars serve eleven members. */
export function Hint({ texture = "line", children }: HintProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <Card variant="outlined" padding="md" className="max-w-96">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide" : "Show"} the rule
      </button>
      {open ? <Separator texture={texture} tone="strong" className="my-3" /> : null}
      <p className="text-sm text-tertiary">{children}</p>
    </Card>
  );
}`;

const TYPESCRIPT_SNIPPET = `/** The paint travels on three INHERITING custom properties: set all three, or none. */
export type RuleTexture = "line" | "dot" | "dashed";

export interface RulePaint {
  readonly image: string;
  readonly size: string;
  /** 2px for a line, 3px for a dot — an exact fit loses an edge at DPR 1.25. */
  readonly weight: 2 | 3;
}

const PAINT: Record<RuleTexture, RulePaint> = {
  line: { image: "linear-gradient(…)", size: "100% 1px", weight: 2 },
  dot: { image: "radial-gradient(…)", size: "3px 3px", weight: 3 },
  dashed: { image: "repeating-linear-gradient(…)", size: "6px 1px", weight: 2 },
};

export async function measure(texture: RuleTexture): Promise<number> {
  const paint = PAINT[texture] ?? null;
  if (paint === null) throw new Error(\`unknown texture: \${texture}\`);
  await Promise.resolve();
  return paint.weight;
}`;

const CODE_SNIPPETS: Record<RichTextCodeLanguage, string> = {
  plain: PLAIN_SNIPPET,
  bash: BASH_SNIPPET,
  css: CSS_SNIPPET,
  html: HTML_SNIPPET,
  javascript: JAVASCRIPT_SNIPPET,
  json: JSON_SNIPPET,
  markdown: MARKDOWN_SNIPPET,
  python: PYTHON_SNIPPET,
  sql: SQL_SNIPPET,
  tsx: TSX_SNIPPET,
  typescript: TYPESCRIPT_SNIPPET,
};

/** A code block's content is TEXT. An unescaped `<` in the seed would be parsed as markup and dropped
 *  by the schema — which is exactly what the `html` snippet demonstrates when it is NOT escaped. */
function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** The seed is written in the shape the block ROUND-TRIPS to — `<pre><code class="language-x">` — so
 *  the story shows the output contract rather than an approximation of it. `plain` carries no class
 *  at all, because `null` is CodeBlock's own attribute default and `language-plain` is a class no
 *  renderer knows. */
function codeDoc(language: RichTextCodeLanguage): string {
  const attr = CODE_LANGUAGES[language].attr;
  const open = attr === null ? "<code>" : `<code class="language-${attr}">`;
  return `<p>Put the caret inside the block — the language Select follows it.</p><pre>${open}${escapeHtml(CODE_SNIPPETS[language])}</code></pre>`;
}

/** Built from the ONE table, so the option list cannot drift from the Select inside the editor.
 *  `plain` is the only member whose name comes from the label table — it is a word, not a proper noun. */
const CODE_LANGUAGE_OPTIONS = CODE_LANGUAGE_ORDER.map((value) => ({ value, label: CODE_LANGUAGES[value].name ?? "Plain text" }));

/** The seed is shown as a TEMPLATE LITERAL rather than a `JSON.stringify` string, because it is now a
 *  twenty-line document and one escaped line of it is neither readable nor what anybody would paste.
 *  The three escapes are the template-literal ones — backslash, backtick, `${` — in that order, so the
 *  shown code produces the byte-identical string the preview renders from. The line breaks are the
 *  DOCUMENT's: nothing is prettified, which is why the first line still carries the `<p>` and the
 *  opening `<code>` tag. */
function templateLiteral(text: string): string {
  return text.replaceAll("\\", "\\\\").replaceAll("`", "\\`").replaceAll("${", "\\${");
}

function buildCodeBlockCode(language: RichTextCodeLanguage): string {
  return [
    `const [doc, setDoc] = React.useState(\`${templateLiteral(codeDoc(language))}\`);`,
    "",
    "<RichTextEditor",
    '  label="Snippet"',
    '  toolbar={[["codeBlock", "codeLanguage"]]}',
    "  value={doc}",
    "  onChange={setDoc}",
    "/>",
    "",
    "// …and on the published page, one call at publish time is what makes it MATCH.",
    "// Bake AFTER sanitizing, never before: the sanitizer allows `language-*` only.",
    'import { highlightRichText } from "jenosize-ui/rich-text-highlight";',
    "",
    "<RichTextContent value={highlightRichText(doc)} />",
  ].join("\n");
}

function CodeBlockStory() {
  const [language, setLanguage] = React.useState<RichTextCodeLanguage>("typescript");
  const [html, setHtml] = React.useState(() => codeDoc("typescript"));
  // Picking a language REPLACES the document, which makes this control an external write — the same
  // path a server-pushed value takes. It is the sync layer's job that the caret survives it.
  const pick = (next: RichTextCodeLanguage) => {
    setLanguage(next);
    setHtml(codeDoc(next));
  };

  return (
    <StoryPlayground
      title="codeBlock · codeLanguage — every language the Select offers"
      description="Eleven members, one real BLOCK each — fifteen to twenty-five lines, not a token sample — and each written so the grammar actually fires every role it has. The paint folds ~30 hljs scopes onto five semantic roles (comment · keyword · name · value · string), so nine of the eleven colour all five here: a `bash` function and its `${…}` expansions, a `css` at-rule with a pseudo-class and a `content` string, an `html` doctype with entities and a nested `<pre>`, a `javascript` JSDoc block with a regexp and a template literal, `markdown` headings · bullets · a quote · a footnote · an entity, a `python` docstring with a decorator and a dataclass, a `tsx` component with JSX attributes, a `typescript` union with an `interface` and an `async` function. The three that do not are language facts, not gaps: `json` has no comment syntax and no name scope (a key is an `attr`, which is the VALUE role), hljs's `sql` grammar never names a table or a column (its keywords, types, functions, strings, numbers and `--` comments are the whole of it), and `plain` paints nothing at all — auto-detection is refused outright, so the editor never guesses at a block left plain. Before this, the snippets were two lines each and reached three roles at best; `bash` painted nothing whatsoever, because `pnpm` is not one of the built-ins its grammar knows. The paint is a ProseMirror decoration, which is why `value` is byte-identical to what it was before highlighting existed: the panel on the right is that same string rendered with NO editor view, and it matches the editor exactly because one call at publish time bakes the spans in: `highlightRichText(value)` from `jenosize-ui/rich-text-highlight`, a server-safe entry. Drop that call and the panel paints flat — a stylesheet cannot highlight code, because highlighting means parsing it. Bake AFTER sanitizing, never before, and never store the result back: it is derived, and the unbaked document stays the source of truth. A document arriving with a language the union does not name (language-go) paints nothing, reads as Plain text, and KEEPS its attribute untouched — rewriting it to match the control would edit the caller's document to suit our chrome. Move the caret out of the block and the Select greys: it is the one tool that is genuinely unavailable most of the time, because outside a code block there is no node to write the attribute onto."
      layout="stack"
      preview={
        <div className="grid gap-4 lg:grid-cols-2">
          <RichTextEditor label="Snippet" toolbar={[["codeBlock", "codeLanguage"]]} value={html} onChange={setHtml} />
          <Card variant="outlined" padding="md">
            <p className="mb-3 text-sm font-medium text-secondary">Published — no editor, `highlightRichText(value)`</p>
            <RichTextContent value={highlightRichText(html)} />
          </Card>
        </div>
      }
      controls={<ControlSelect label="Language" value={language} options={CODE_LANGUAGE_OPTIONS} onChange={pick} />}
      footer={<CodeBlock code={buildCodeBlockCode(language)} />}
    />
  );
}

/* ================================================================= tier 3 surfaces */

const SURFACES_CODE = `{/* markdown shortcuts and the slash menu are ON by default; the bubble strip is opt-in
     and takes the same vocabulary as \`toolbar\` — a preset name or grouped arrays */}
<RichTextEditor
  label="Document"
  placeholder="Type / for a block, or # for a heading…"
  toolbar="full"
  bubbleToolbar={[
    ["bold", "italic", "underline"],
    ["link"],
  ]}
/>`;

const CHROMELESS_CODE = `{/* no band at all: the tools come to the selection instead */}
<RichTextEditor
  label="Notes"
  placeholder="Select some text…"
  toolbar="none"
  bubbleToolbar="basic"
  defaultValue="<p>Select a few words here and the strip appears above them.</p>"
/>`;

const LINK_STRIP_CODE = `{/* nothing to configure: put the caret in a link and its strip appears */}
<RichTextEditor
  label="Release note"
  toolbar="basic"
  defaultValue={
    '<p>Read the <a href="https://example.com/changelog/2026-08">full changelog</a> ' +
    'or ask in <a href="mailto:team@example.com">the team inbox</a>.</p>'
  }
/>`;

const TABLE_STRIP_CODE = `{/* toolbar="none", and the table is still fully editable — the strip is not behind a prop */}
<RichTextEditor
  label="Spec"
  toolbar="none"
  defaultValue={
    "<table><tbody>" +
    "<tr><th><p>Prop</p></th><th><p>Default</p></th></tr>" +
    "<tr><td><p>size</p></td><td><p>md</p></td></tr>" +
    "<tr><td><p>fullWidth</p></td><td><p>true</p></td></tr>" +
    "</tbody></table><p>Put the caret in any cell.</p>"
  }
/>`;

const HR_STRIP_CODE = `{/* toolbar="none", and every divider is still fully editable — the strip is not behind a prop */}
<RichTextEditor
  label="Article"
  toolbar="none"
  defaultValue={
    "<p>Click any rule below.</p>" +
    "<hr>" +
    '<hr data-texture="dashed">' +
    '<hr data-texture="dot">' +
    '<hr data-texture="dot" data-weight="thick">' +
    '<hr class="jz-color jz-color--blue">'
  }
/>`;

const PLAIN_CODE = `{/* both switches off — a comment box where a stray / or ** is just punctuation */}
<RichTextEditor
  label="Comment"
  placeholder="Plain typing only…"
  toolbar="basic"
  slashMenu={false}
  markdownInput={false}
/>`;

/* ================================================================= numbering */

/** One document, rendered by both members. Written out here so the two previews below cannot differ in
 *  anything except the prop under test — the whole point of the story. */
const NUMBERED_DOC =
  "<ol><li><p>Scope the work</p><ol><li><p>Read the brief</p></li><li><p>List the unknowns</p><ol><li><p>Ask the owner</p></li></ol></li></ol></li><li><p>Ship it</p></li></ol>";

const NUMBERING_CODE = `{/* the same document, twice — nesting is Tab / the indent button, either way */}
const doc =
  "<ol><li><p>Scope the work</p>" +
  "<ol><li><p>Read the brief</p></li>" +
  "<li><p>List the unknowns</p>" +
  "<ol><li><p>Ask the owner</p></li></ol></li></ol></li>" +
  "<li><p>Ship it</p></li></ol>";

{/* decimal (default) — a native marker counts its OWN list, so a nested one restarts at 1. */}
<RichTextEditor label="decimal" value={doc} onChange={setDoc} />

{/* outline — a CSS counter walks the whole chain: 1. / 1.1. / 1.1.2. / 1.1.2.1. */}
<RichTextEditor label="outline" numbering="outline" value={doc} onChange={setDoc} />`;

function NumberingStory() {
  // Uncontrolled on purpose: two editors sharing ONE controlled value would fight over the caret, and
  // the thing being demonstrated is the paint, not the sync layer (which has its own stages below).
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <RichTextEditor label="decimal (default)" toolbar={[["orderedList", "indent", "outdent"]]} defaultValue={NUMBERED_DOC} />
      <RichTextEditor label='numbering="outline"' numbering="outline" toolbar={[["orderedList", "indent", "outdent"]]} defaultValue={NUMBERED_DOC} />
    </div>
  );
}

/* ================================================================= readOnly renderer */

/** The stored document the `readOnly` story renders, shared with its snippet so the two cannot drift.
 *  It carries a task list because that is the one node whose non-editable behaviour is a real
 *  question: `TaskItem` never disables its checkbox, so the box is held inert by `jz-prose` instead. */
const STORED_HTML =
  "<h3>Shipped</h3><p>A stored document, rendered.</p>" +
  '<ul data-type="taskList">' +
  '<li data-type="taskItem" data-checked="true"><p>Ship the release notes</p></li>' +
  '<li data-type="taskItem" data-checked="false"><p>Backfill the changelog</p></li>' +
  "</ul>";

const READONLY_CODE = `{/* the documented safe renderer for stored HTML — it round-trips through the
     same schema that sanitizes inbound content, so there is no second component */}
const STORED_HTML =
  "<h3>Shipped</h3><p>A stored document, rendered.</p>" +
  '<ul data-type="taskList">' +
  '<li data-type="taskItem" data-checked="true"><p>Ship the release notes</p></li>' +
  '<li data-type="taskItem" data-checked="false"><p>Backfill the changelog</p></li>' +
  "</ul>";

<RichTextEditor
  readOnly
  toolbar="none"
  aria-label="Stored article"
  value={STORED_HTML}
/>`;

/* ============================================================ pasting an image URL */

const PASTE_IMAGE_CODE = `{/* default — a pasted image URL becomes the picture.
     An extension (.png) is recognised instantly; anything else is
     pasted as a link and LOADED to find out, then swapped if it is one. */}
<RichTextEditor
  label="Paste an image address"
  toolbar="full"
  placeholder="Paste an image URL here…"
/>

{/* opt out — every pasted URL stays an anchor, and no request is sent */}
<RichTextEditor
  label="Links only"
  toolbar="full"
  pasteImageUrl="link"
  placeholder="Paste the same URL here…"
/>`;

/* ================================================================= schema safety */

const SANITIZE_CODE = `{/* ProseMirror drops any node or mark its schema does not know, at PARSE time.
     The <table> and the <script> below never reach the document — no sanitizer involved. */}
<RichTextEditor
  label="Pasted from elsewhere"
  value={
    "<p>kept</p>" +
    "<table><tbody><tr><td>table text kept, table dropped</td></tr></tbody></table>" +
    "<script>alert(1)</script>"
  }
/>`;

/* ================================================================= labels */

const LABELS_CODE = `{/* app-wide: every editor under the provider */}
<JenosizeUIProvider labels={{ richTextEditor: { bold: "ตัวหนา", toolbar: "การจัดรูปแบบ" } }}>
  <RichTextEditor label="เนื้อหา" />
</JenosizeUIProvider>

{/* per-instance wins, because it is the more specific statement */}
<RichTextEditor
  label="เนื้อหา"
  labels={{ bold: "ตัวหนา", italic: "ตัวเอียง", link: "ลิงก์", toolbar: "การจัดรูปแบบ" }}
/>`;

/* ================================================================= form-bound (the real component)
 *
 * The cursor matrix's home once the component exists. The spike stages further down drive the RAW
 * engine to isolate the sync layer; **these two drive `<RichTextEditor>` itself**, which is the only
 * way to exercise the caret against the surface a caller actually gets — a toolbar is a new focus
 * surface, and a popover is another.
 *
 * `data-matrix` attributes are here so the matrix can address each stage unambiguously instead of
 * indexing into `.ProseMirror` and hoping the order holds. They are inert markers, not test hooks
 * into behaviour.
 */

const FORM_BOUND_CODE = `const [form, Form] = useForm<{ body: string }>({
  defaultValues: { body: "<p>Type mid-sentence.</p>" },
  onSubmit: (values) => save(values),
});

<Form>
  <Form.Field
    name="body"
    render={({ field }) => (
      <RichTextEditor label="Body" toolbar="full" value={field.value} onChange={field.onChange} />
    )}
  />
</Form>

{/* an external write — a form reset, or a value pushed from a server */}
<Button onClick={() => form.reset({ body: "<p>Reset from outside.</p>" })}>Reset</Button>`;

interface BodyValues {
  body: string;
}

function FormBoundStory() {
  const [form, Form] = useForm<BodyValues>({
    defaultValues: { body: "<p>Type mid-sentence. The caret must never move on its own.</p>" },
    onSubmit: () => {},
  });

  return (
    <div className="flex flex-col gap-4" data-matrix="form-bound">
      <Form>
        <Form.Field
          name="body"
          render={({ field }) => (
            <RichTextEditor label="Body" toolbar="full" hint="Bound through the real Form → Controller path." value={field.value} onChange={field.onChange} />
          )}
        />
      </Form>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" data-matrix-action="reset" onClick={() => form.reset({ body: "<p>Reset from outside.</p>" })}>
          Reset form externally
        </Button>
        <Button size="sm" variant="secondary" data-matrix-action="set-value" onClick={() => form.setValue("body", "<p>Set from outside.</p>")}>
          setValue() externally
        </Button>
      </div>
      <ValueReadout value={form.watch("body")} />
    </div>
  );
}

const COMPONENT_AUTOSAVE_CODE = `{/* the stale-echo case against the real component: latency, not batching.
     A trailing-edge debounce fires once AFTER typing stops, carrying the live
     document — so it can never produce a stale value. */}
const latest = React.useRef(html);

function onChange(next: string) {
  latest.current = next;
  setTimeout(() => setHtml(next), 300); // deliberately NOT cancelled
}

<RichTextEditor label="Body" toolbar="full" value={html} onChange={onChange} />`;

function ComponentAutosaveStory() {
  const [html, setHtml] = React.useState("<p>Type fast, mid-sentence. Every keystroke autosaves with 300ms of latency.</p>");
  const [stale, setStale] = React.useState(0);
  const latest = React.useRef(html);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  const onChange = React.useCallback((next: string) => {
    latest.current = next;
    const t = setTimeout(() => {
      if (next !== latest.current) setStale((n) => n + 1);
      setHtml(next);
    }, AUTOSAVE_LATENCY_MS);
    timers.current.push(t);
  }, []);

  React.useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const t of pending) clearTimeout(t);
    };
  }, []);

  return (
    <div className="flex flex-col gap-4" data-matrix="component-autosave">
      <RichTextEditor label="Body" toolbar="full" value={html} onChange={onChange} />
      <p className="text-sm text-tertiary">
        Stale commits delivered:{" "}
        <strong data-component-stale-count className="text-primary">
          {stale}
        </strong>{" "}
        — at 0 this stage proved nothing.
      </p>
      <ValueReadout value={html} />
    </div>
  );
}

/* ================================================================= the cursor spike */

/** Hoisted to module scope — invariant 5. An inline `[StarterKit]` is a new identity every render,
 *  which recreates the editor and drops the selection. */
const SPIKE_EXTENSIONS = [StarterKit];
const SPIKE_SURFACE = "min-h-24 w-full text-md text-primary [&_.ProseMirror]:min-h-24 [&_.ProseMirror]:outline-none";

interface BareEditorProps {
  value?: string;
  onChange?: (html: string) => void;
  initialContent?: string;
}

/** Deliberately the RAW engine, not `<RichTextEditor>`: these stages exist to test the sync layer in
 *  isolation, so putting the finished component here would test the chrome as well and make a failure
 *  ambiguous. */
function BareEditor({ value, onChange, initialContent }: BareEditorProps) {
  const editor = useEditor({
    extensions: SPIKE_EXTENSIONS,
    content: initialContent ?? value ?? "",
    immediatelyRender: false,
  });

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

  return <EditorContent editor={editor} className={SPIKE_SURFACE} />;
}

interface SpikeValues {
  body: string;
}

function ImmediateStage() {
  const [form, Form] = useForm<SpikeValues>({
    defaultValues: { body: "<p>Type mid-sentence. The caret must never move on its own.</p>" },
    onSubmit: () => {},
  });

  return (
    <Card padding="md" className="flex flex-col gap-4">
      <Form>
        <Form.Field name="body" render={({ field }) => <BareEditor value={field.value} onChange={field.onChange} initialContent={field.value} />} />
      </Form>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => form.reset({ body: "<p>Reset from outside.</p>" })}>
          Reset form externally
        </Button>
        <Button size="sm" variant="secondary" onClick={() => form.setValue("body", "<p>Set from outside.</p>")}>
          setValue() externally
        </Button>
      </div>
      <ValueReadout value={form.watch("body")} />
    </Card>
  );
}

const AUTOSAVE_LATENCY_MS = 300;

/**
 * The stale-echo stage, and the reason it is shaped this way is worth keeping: **a trailing-edge
 * debounce cannot produce the hazard.** It resets its timer per keystroke, so it fires once after
 * typing STOPS, carrying the live document — `skip-identical`, and the echo ring is never consulted.
 * What generates a stale value is LATENCY: an autosave that posts the document and sets state from the
 * value captured at request time. `staleDelivered` is what makes this provable — at 0, it proved
 * nothing.
 */
function StaleEchoStage() {
  const [committed, setCommitted] = React.useState("<p>Type fast, mid-sentence. Every keystroke autosaves with 300ms of latency.</p>");
  const [staleDelivered, setStaleDelivered] = React.useState(0);
  const latest = React.useRef(committed);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  const onChange = React.useCallback((html: string) => {
    latest.current = html;
    const t = setTimeout(() => {
      if (html !== latest.current) setStaleDelivered((n) => n + 1);
      setCommitted(html);
    }, AUTOSAVE_LATENCY_MS);
    timers.current.push(t);
  }, []);

  React.useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const t of pending) clearTimeout(t);
    };
  }, []);

  return (
    <Card padding="md" className="flex flex-col gap-4">
      <BareEditor value={committed} onChange={onChange} initialContent={committed} />
      <p className="text-sm text-tertiary">
        Stale commits delivered:{" "}
        <strong data-stale-count className="text-primary">
          {staleDelivered}
        </strong>{" "}
        — if this stays 0, this stage proved nothing.
      </p>
      <ValueReadout value={committed} />
    </Card>
  );
}

function UncontrolledStage() {
  const [seen, setSeen] = React.useState("");
  return (
    <Card padding="md" className="flex flex-col gap-4">
      <BareEditor initialContent="<p>Uncontrolled — nothing is ever written back.</p>" onChange={setSeen} />
      <ValueReadout value={seen} />
    </Card>
  );
}

/* ------------------------------------------------------------------ phase 5 · Tier 3 content */

/** A directory that lives in memory. Real enough to show the loading row: `mentions` is declared async
 *  so a caller can move it behind an API later without a breaking change at the call site. */
const PEOPLE: readonly { id: string; label: string; hint: string }[] = [
  { id: "u_1", label: "Jane Doe", hint: "@jane · Design" },
  { id: "u_2", label: "Jay Katana", hint: "@jay · Engineering" },
  { id: "u_3", label: "Kim Lee", hint: "@kim · Product" },
  { id: "u_4", label: "Ann Rivera", hint: "@ann · Design" },
  { id: "u_5", label: "Sam Osei", hint: "@sam · Engineering" },
];

const MENTION_CODE = `{/* the presence of the function IS the switch — there is no \`showMentions\` boolean */}
const PEOPLE = [
  { id: "u_1", label: "Jane Doe", hint: "@jane · Design" },
  { id: "u_2", label: "Jay Katana", hint: "@jay · Engineering" },
];

<RichTextEditor
  label="Comment"
  toolbar="none"
  defaultValue="<p>Type @ to mention someone.</p>"
  mentions={async (query) =>
    PEOPLE.filter((person) => person.label.toLowerCase().includes(query.toLowerCase()))
  }
/>`;

function MentionStory() {
  const source = React.useCallback(async (query: string) => PEOPLE.filter((person) => person.label.toLowerCase().includes(query.trim().toLowerCase())), []);
  return <RichTextEditor label="Comment" toolbar="none" defaultValue="<p>Type @ to mention someone.</p>" mentions={source} />;
}

const EMOJI_CODE = `{/* \`:\` plus at least TWO characters — a lone colon after a space is a time, not a trigger */}
<RichTextEditor label="Message" toolbar="none" defaultValue="<p>Try :tada or :lgtm</p>" />`;

const FIND_CODE = `{/* off by default: turning it on takes the browser's own ⌘F inside this box */}
<RichTextEditor
  label="Article"
  findReplace
  defaultValue="<p>The cat sat on the mat. Another cat walked past the cat.</p>"
/>`;

const DRAG_CODE = `{/* the gutter is the visible cost — a grip floating over the text would sit on every first character */}
<RichTextEditor
  label="Outline"
  dragHandle
  toolbar="none"
  defaultValue="<h3>First</h3><p>Hover a block, then drag its grip.</p><p>Second paragraph.</p><ul><li>A list moves as one block.</li></ul>"
/>`;

const COUNT_CODE = `{/* one prop with four members, never showWordCount + showCharacterCount */}
<RichTextEditor label="Bio" toolbar="none" count="both" defaultValue="<p>Two hundred and eighty characters is not very many.</p>" />

{/* a cap RENDERS as a fraction, and rejects the keystroke past it rather than trimming after the fact */}
<RichTextEditor label="Summary" toolbar="none" count="characters" maxLength={80} defaultValue="<p>Keep it short.</p>" />`;

const PASTE_CODE = `{/* on by default — paste a paragraph out of Google Docs or Word and watch what survives */}
<RichTextEditor label="Paste here" defaultValue="<p></p>" />

{/* off, to take the markup exactly as the schema parses it */}
<RichTextEditor label="Paste here (raw)" pasteCleanup={false} defaultValue="<p></p>" />`;

function ValueReadout({ value }: { value: string }) {
  return (
    <Card variant="subtle" padding="none">
      <pre className="overflow-x-auto p-3 text-xs text-tertiary">{value || "(nothing emitted yet)"}</pre>
    </Card>
  );
}

/* ================================================ phase 9 · the colour palette */

/** The stored document behind the palette stories. A literal rather than something the reader types,
 *  so the point — that this is what lands in a database — is on screen from the first paint. */
const COLOR_DOC =
  '<p>The palette is a set of <span class="jz-color jz-color--blue">names</span>, so a stored run says <span class="jz-color jz-color--purple">which colour</span> and never <mark class="jz-mark jz-mark--amber">what colour</mark>.</p>';

/**
 * The four lines a consuming app writes to add a ninth colour — **real ones**: they live in
 * `playground/styles.css`, and the story below renders a chip and a document painted by them.
 *
 * Built line-by-line rather than as one template literal so each `var()` can carry its own waiver:
 * `token()` cannot reach a name the library does not declare, and NOT declaring it is the entire
 * point of this block.
 */
const CUSTOM_COLOR_CSS = [
  "/* the app's own stylesheet, beside the brand tokens it already sets */",
  ":root      { --color-prose-teal: #0e7490 }",
  ".dark      { --color-prose-teal: #67e8f9 }",
  "",
  /* token-ok: `prose-teal` is the consuming APP's role, not ours — that is what this story documents. */
  ".jz-prose .jz-color--teal { --jz-color: var(--color-prose-teal) }",
  /* token-ok: same, the highlight half. */
  ".jz-prose .jz-mark--teal  { --jz-mark:  var(--color-prose-teal) }",
].join("\n");

const COLOR_STORAGE_CODE = `const [html, setHtml] = React.useState(
  '<p>A <span class="jz-color jz-color--blue">named</span> run.</p>'
);

// the editor writes the class pair …
<RichTextEditor
  label="Colour a run"
  value={html}
  onChange={setHtml}
  toolbar={[["textColor", "highlight"], ["clearFormat"]]}
/>

// … and \`jz-prose\` is what paints it — no editor in this bundle
<RichTextContent value={html} />`;

const CUSTOM_COLOR_CODE = `${CUSTOM_COLOR_CSS}

// …then name it. The value is written ONCE, above: both rules read the role,
// and so does the chip in the picker.
<RichTextEditor
  label="Release note"
  toolbar={[["textColor", "highlight"]]}
  colors={["blue", "green", { name: "teal", label: "Brand teal" }]}
  defaultValue='<p>A <span class="jz-color jz-color--teal">teal</span> run.</p>'
/>`;

/**
 * The stored document, live, beside what it renders as — the whole argument for storing a name.
 *
 * Editing on the left rewrites the string in the middle, which the right-hand panel paints with **no
 * editor in the bundle**. Flip the page's theme and the same string reads correctly in both, which is
 * the thing an inline colour value cannot do.
 */
function ColorStorageStory() {
  const [html, setHtml] = React.useState(COLOR_DOC);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <RichTextEditor label="Colour a run" value={html} onChange={setHtml} toolbar={[["textColor", "highlight"], ["clearFormat"]]} />
      <div className="flex flex-col gap-4">
        <ValueReadout value={html} />
        <Card variant="outlined" padding="md">
          <p className="mb-3 text-sm font-medium text-secondary">Painted by `jz-prose` alone</p>
          <RichTextContent value={html} />
        </Card>
      </div>
    </div>
  );
}

/**
 * The escape hatch, proven rather than described.
 *
 * `teal` is not one of the eight. The four CSS lines shown here are REAL — they live in
 * `playground/styles.css`, which is where a consuming app would write them — so the chip below, the
 * run you colour with it, and the `jz-prose` render at the bottom are all painted by them. Faking it
 * with an inline style would demonstrate exactly the thing this design forbids.
 */
function CustomColorStory() {
  const [html, setHtml] = React.useState('<p>Select this and pick <span class="jz-color jz-color--teal">Brand teal</span>.</p>');
  return (
    <div className="flex flex-col gap-4">
      <Card variant="subtle" padding="md">
        <pre className="overflow-x-auto font-mono text-sm whitespace-pre text-primary">{CUSTOM_COLOR_CSS}</pre>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <RichTextEditor
          label="Release note"
          value={html}
          onChange={setHtml}
          toolbar={[["textColor", "highlight"]]}
          colors={["blue", "green", { name: "teal", label: "Brand teal" }]}
        />
        <Card variant="outlined" padding="md">
          <p className="mb-3 text-sm font-medium text-secondary">The same document, rendered</p>
          <RichTextContent value={html} />
        </Card>
      </div>
    </div>
  );
}

const CUSTOM_PICKER_CODE = `const [saved, setSaved] = React.useState<ProseColorValue[]>([{ kind: "solid", color: "#175cd3" }]);

<RichTextEditor
  label="Headline"
  toolbar={[["textColor", "highlight"], ["clearFormat"]]}
  // the palette is still the default answer and still one click
  colors={["brand", "red", "amber", "green", "blue", "purple"]}
  // …and this is the half that stores a VALUE, behind the grid's "+"
  customColors={["solid", "gradient"]}
  // additive: the session's own colours and the document's are merged in for free
  savedColors={saved}
  onAddColor={(value) => setSaved((list) => [value, ...list].slice(0, 12))}
/>

// …and the names-only editor, where no surface accepts a literal at all
<RichTextEditor label="Body" toolbar={[["textColor", "highlight"]]} customColors={[]} />`;

/**
 * The reversal, shown as what it costs rather than as what it adds.
 *
 * Both editors carry the same palette. The left one also carries the picker, so a run can store a
 * VALUE — and the readout under it is the whole story: a named run is a class, a custom one is a
 * class plus a custom property. Flip this page's theme with a run of each and the difference is on
 * screen: the name moves, the value does not.
 */
function CustomPickerStory() {
  const [html, setHtml] = React.useState(
    '<p>A <span class="jz-color jz-color--blue">named</span> run, a <span class="jz-color jz-color--custom" style="--jz-color: #dd2590;">custom</span> one, and a <span class="jz-color jz-color--gradient" style="--jz-color-gradient: linear-gradient(90deg, #7f56d9 0%, #dd2590 100%);">gradient</span>.</p>'
  );
  const [saved, setSaved] = React.useState<ProseColorValue[]>([{ kind: "solid", color: "#175cd3" }]);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <RichTextEditor
          label="Headline"
          value={html}
          onChange={setHtml}
          toolbar={[["textColor", "highlight"], ["clearFormat"]]}
          colors={["brand", "red", "amber", "green", "blue", "purple"]}
          savedColors={saved}
          onAddColor={(value) => setSaved((list) => [value, ...list].slice(0, 12))}
        />
        <div className="flex flex-col gap-4">
          <ValueReadout value={html} />
          <Card variant="outlined" padding="md">
            <p className="mb-3 text-sm font-medium text-secondary">Painted by `jz-prose` alone</p>
            <RichTextContent value={html} />
          </Card>
        </div>
      </div>
      <RichTextEditor
        label="Names only — customColors={[]}"
        hint="No picker, so no surface accepts a literal: every colour in this document is a name, and every one of them repaints for dark."
        toolbar={[["textColor", "highlight"]]}
        customColors={[]}
        defaultValue='<p>A <span class="jz-color jz-color--green">named</span> run, and nothing else is spellable.</p>'
      />
    </div>
  );
}

/* ================================================================= the page */

/* ================================================ phase 7 · the renderer */

/** The driving case, and the reason the renderer exists: a CMS authors the document, a landing page
 *  displays it. Both halves live so the reader can watch the second follow the first. */
/** The seed is in the SERIALIZED form the editor emits — `<label><input>` and all — because the
 *  right-hand side is `dangerouslySetInnerHTML` with no node view to build a checkbox for it. That is
 *  also the case the inert rule exists for: nothing here can revert a click, so without it the box
 *  would stick ticked while `data-checked` stayed put and the strikethrough never followed. */
const PUBLISHED_HTML =
  "<h2>Quarterly review</h2>" +
  '<p>Revenue rose by <strong>12%</strong>, driven by <a href="https://example.com">the new plan</a>.</p>' +
  "<ul><li><p>APAC ahead of forecast</p></li><li><p>Churn flat</p></li></ul>" +
  '<ul data-type="taskList">' +
  '<li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Sign off the numbers</p></div></li>' +
  '<li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Send it to the board</p></div></li>' +
  "</ul>";

function RendererStory() {
  const [html, setHtml] = React.useState(PUBLISHED_HTML);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <RichTextEditor label="The CMS — author here" value={html} onChange={setHtml} toolbar="basic" />
      <Card variant="outlined" padding="md">
        <p className="mb-3 text-sm font-medium text-secondary">The landing page — no editor in the bundle</p>
        <RichTextContent value={html} />
      </Card>
    </div>
  );
}

/** What the sanitizer actually removes, shown on a payload rather than described. Live, because the
 *  interesting part is that the prose survives intact while the attack does not. */
function SanitizeStory() {
  const [raw, setRaw] = React.useState(
    '<p>Perfectly normal copy.</p><script>steal(document.cookie)</script><p><a href="javascript:alert(1)">Click me</a></p><p onmouseover="alert(1)">Hover me.</p>'
  );
  const clean = sanitizeRichText(raw);

  return (
    <div className="flex flex-col gap-4">
      <Field label="Untrusted HTML — from a form, an import, another CMS">
        <textarea
          className="h-28 w-full rounded-lg bg-primary p-3 font-mono text-sm text-primary ring-1 ring-secondary ring-inset"
          value={raw}
          onChange={(event) => setRaw(event.target.value)}
        />
      </Field>
      <Card variant="subtle" padding="md">
        <p className="mb-2 text-sm font-medium text-secondary">After `sanitizeRichText`</p>
        <pre className="overflow-x-auto font-mono text-sm break-all whitespace-pre-wrap text-primary">{clean}</pre>
      </Card>
      <Card variant="outlined" padding="md">
        <p className="mb-2 text-sm font-medium text-secondary">Rendered</p>
        <RichTextContent value={clean} />
      </Card>
    </div>
  );
}

export function RichTextEditorPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="RichTextEditor"
        description="A Field-family rich text editor whose value is an HTML document — Tiptap behaviour, house visuals, and a sync layer built so the caret cannot jump. Complete: the full toolbar, the Tier 3 surfaces and content, a server-renderable renderer, and a colour palette a stored run names rather than carries."
        importLine={'import { RichTextEditor } from "jenosize-ui"'}
      />

      <KitchenSink />

      <Category title="The toolbar" description="One prop, four spellings: two presets, an off switch, or an explicit grouped array." />

      <ExampleBlock
        title="A custom grouped toolbar"
        description="Nested arrays are the visual grouping — each inner array is one group, separated by a rule from the library's own texture vocabulary. `basic` is a strict subset of `full`, so stepping up never loses a tool."
        code={CUSTOM_TOOLBAR_CODE}
      >
        <RichTextEditor label="Comment" placeholder="Say something useful…" toolbar={[["bold", "italic"], ["bulletList"], ["link"]]} />
      </ExampleBlock>

      <Category
        title="Every tool"
        description="All twenty-seven, one story each, with the toolbar scoped to the tool under discussion — so a story shows one button doing one thing, and its source is the whole call. The four aligns share a block because they are four members of ONE question, and the four inline marks share one because they are four independent switches over the same run."
      />

      {TEXT_TOOL_STORIES.map((story) => (
        <ToolStoryBlock key={story.title} story={story} />
      ))}

      <CodeBlockStory />

      {INSERT_TOOL_STORIES.map((story) => (
        <ToolStoryBlock key={story.title} story={story} />
      ))}

      <Category
        title="Reaching the tools without the toolbar"
        description="Three surfaces that change how a command is REACHED, not what commands exist: markdown shortcuts as you type, a slash menu at the caret, and a strip that floats over a selection. All three render from the same tool table the toolbar does."
      />

      <ExampleBlock
        title="The slash menu and the bubble strip"
        description="Type `/` at the start of a word to open the insert menu — ↑/↓ to move, Enter to choose, Escape to dismiss; typing filters it, and a query that matches nothing closes it rather than sitting over your prose. Select a few words for the bubble strip. Neither surface takes focus, so the caret and the selection stay exactly where they were. Markdown shortcuts (`# `, `- `, `> `, `**bold**`) are on by default."
        code={SURFACES_CODE}
      >
        <RichTextEditor
          label="Document"
          placeholder="Type / for a block, or # for a heading…"
          toolbar="full"
          bubbleToolbar={[["bold", "italic", "underline"], ["link"]]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="A chrome-less editor — bubble only"
        description="The pairing `bubbleToolbar` exists for. With no band the document owns the whole box, and the tools arrive where the work is. It is opt-in because a strip that appears uninvited over every selection is the behaviour people turn off first in every editor that ships it on."
        code={CHROMELESS_CODE}
      >
        <RichTextEditor
          label="Notes"
          placeholder="Select some text…"
          toolbar="none"
          bubbleToolbar="basic"
          defaultValue="<p>Select a few words here and the strip appears above them.</p>"
        />
      </ExampleBlock>

      <ExampleBlock
        title="The link strip — the caret is enough"
        description="Click into either link. The strip below it shows where the link goes and offers Open · Edit · Remove — no selection, no toolbar trip. It is not behind a prop: a link was otherwise the one thing here you could create and then not reach, because the bubble strip needs a selection and the link popover needs a button. Escape dismisses it; moving to another link brings it back."
        code={LINK_STRIP_CODE}
      >
        <RichTextEditor
          label="Release note"
          toolbar="basic"
          defaultValue={
            '<p>Read the <a href="https://example.com/changelog/2026-08">full changelog</a> or ask in <a href="mailto:team@example.com">the team inbox</a>.</p>'
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="The table strip — eleven ops, no toolbar"
        description='Put the caret in any cell. The strip appears UNDER the table with every structural op: insert a row above or below, a column left or right, delete either, merge and split cells, turn a row or a column into a header, and delete the table. Like the image and link strips it is not behind a prop — with toolbar="none" a table was otherwise the one thing here you could insert (/table) and then never edit. Below the table rather than above it on purpose: the bubble strip floats above a selection, and a selection inside a cell is ordinary. Two ops are greyed until they apply — merge needs more than one cell selected, and the last row and column refuse to delete themselves.'
        code={TABLE_STRIP_CODE}
      >
        <RichTextEditor
          label="Spec"
          toolbar="none"
          defaultValue={
            "<table><tbody><tr><th><p>Prop</p></th><th><p>Default</p></th></tr><tr><td><p>size</p></td><td><p>md</p></td></tr><tr><td><p>fullWidth</p></td><td><p>true</p></td></tr></tbody></table><p>Put the caret in any cell.</p>"
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="The divider strip — a rule is a rule"
        description="Click any of the five rules. The strip appears UNDER it with Solid · Dashed · Dotted, a Thick toggle and a colour — the last object here that had state worth setting and nowhere to set it, because the bubble strip bails on a node selection. The three words are the LIBRARY's, not the editor's: they are the same textures a Separator, a Card divider and a ProgressSteps connector draw, so a rule authored in a document and one placed in a layout are one paint. Each button's face is the rule it produces rather than a glyph — Lucide ships no dotted-rule mark, and a guessed icon is one the reader has to decode. A gradient is refused on purpose: it paints through background-image, which on a rule is where the texture lives."
        code={HR_STRIP_CODE}
      >
        <RichTextEditor
          label="Article"
          toolbar="none"
          defaultValue={
            "<p>Click any rule below. Each one is a different texture — and the strip under it writes them.</p>" +
            "<hr>" +
            "<p>Solid, the resting state, which stores no attribute at all.</p>" +
            '<hr data-texture="dashed">' +
            "<p>Dashed.</p>" +
            '<hr data-texture="dot">' +
            "<p>Dotted — a 2px dot in a 3px box, because an exact fit loses an edge to device-pixel snapping.</p>" +
            '<hr data-texture="dot" data-weight="thick">' +
            "<p>The same, at the thick step.</p>" +
            '<hr class="jz-color jz-color--blue">' +
            "<p>And a coloured one, which stores the same class a coloured run does.</p>"
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="Both switches off"
        description="A comment box where `/` and `**` are punctuation. `markdownInput` is read when the editor is created — flipping it on a live editor warns in dev rather than silently doing nothing, because the rules are compiled into the document's plugin list."
        code={PLAIN_CODE}
      >
        <RichTextEditor label="Comment" placeholder="Plain typing only…" toolbar="basic" slashMenu={false} markdownInput={false} />
      </ExampleBlock>

      <Category
        title="Numbering"
        description="How an ordered list COUNTS — a rendering decision, never a content one. Both members paint the same `<ol><li>` tree, so `value` is byte-identical either way."
      />

      <ExampleBlock
        title="decimal vs outline — the same document"
        description="A native `<ol>` marker only ever counts its own list, so nesting restarts it at 1. — no `list-style-type` can say 1.1. `outline` uses a CSS counter, which walks the whole nesting chain. It is per editor, not per list: numbering one list differently from its neighbour would need an attribute on the list itself, which is a document change. `outline` cannot honour an `<ol start>`, because a counter cannot read an attribute."
        code={NUMBERING_CODE}
      >
        <NumberingStory />
      </ExampleBlock>

      <Category
        title="Tier 3 content"
        description="The Notion-class surfaces: two more caret menus, a gutter grip, a find band, a length readout, and the paste cleanup that runs on every paste whether or not you asked."
      />

      <ExampleBlock
        title="mentions — the @ menu"
        description="A FUNCTION, and its presence is the whole switch. We own the query, the pending flag and the out-of-order-response guard; you own the request — which is why there is no built-in debounce. `hint` and `leading` are menu-only; what reaches the document is `id` + `label`, as an inline atom."
        code={MENTION_CODE}
      >
        <MentionStory />
      </ExampleBlock>

      <ExampleBlock
        title="emoji — the : menu"
        description="Two characters minimum, because a lone colon after a space is a time or a ratio. The chosen emoji is inserted as the Unicode CHARACTER — no node, no shortcode, nothing for a renderer to understand. The names here are two and three words long, so the query takes ONE space and matches word by word in any order: :red heart and :heart red both find it. Past the floor, a query that matches nothing says so rather than closing — a surface that vanished mid-word read as the menu being broken."
        code={EMOJI_CODE}
      >
        <RichTextEditor label="Message" toolbar="none" defaultValue="<p>Try :tada or :lgtm</p>" />
      </ExampleBlock>

      <ExampleBlock
        title="findReplace — ⌘F inside the editor"
        description="Press ⌘F (Ctrl+F) with the caret in the document. Matches are a DECORATION, so a search leaves `value` byte-identical and adds nothing to the undo stack; Replace all is one undo step, not one per match."
        code={FIND_CODE}
      >
        <RichTextEditor label="Article" findReplace defaultValue="<p>The cat sat on the mat. Another cat walked past the cat.</p>" />
      </ExampleBlock>

      <ExampleBlock
        title="dragHandle — reordering blocks"
        description="Hover a block and its grip appears in the gutter. Top-level blocks only, on both ends of the gesture: a grip on a list item would need drop logic that understands list structure, and the DROP resolves from the pointer's vertical position alone, always to a gap between two top-level blocks. That is not a simplification — a stock drop resolves depth from the pointer's X, and the pointer is out in the gutter, so one horizontal wobble over a nested list offered three different targets on the same line and a paragraph dropped on a list quietly became a list item. What the cursor carries is the block itself, on a card; what lands in another application is real HTML, not the plain text a block used to arrive as."
        code={DRAG_CODE}
      >
        <RichTextEditor
          label="Outline"
          dragHandle
          toolbar="none"
          defaultValue="<h3>First</h3><p>Hover a block, then drag its grip.</p><p>Second paragraph.</p><ul><li>A list moves as one block.</li></ul>"
        />
      </ExampleBlock>

      <ExampleBlock
        title="count and maxLength"
        description="`count` is one prop with four members rather than two booleans that could both be off with no name for it. A cap does NOT imply a counter — it can be enforced silently, exactly as <textarea maxlength> is."
        code={COUNT_CODE}
      >
        <div className="flex flex-col gap-4">
          <RichTextEditor label="Bio" toolbar="none" count="both" defaultValue="<p>Two hundred and eighty characters is not very many.</p>" />
          <RichTextEditor label="Summary" toolbar="none" count="characters" maxLength={80} defaultValue="<p>Keep it short.</p>" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="pasteCleanup — Word and Google Docs"
        description={
          'Paste a formatted paragraph out of either into both boxes. A Docs copy is wrapped in `<b style="font-weight:normal">`, so a naive style strip turns the whole paste bold; the cleanup unwraps that first, then converts the marks the styles were carrying before dropping them.'
        }
        code={PASTE_CODE}
      >
        <div className="flex flex-col gap-4">
          <RichTextEditor label="Paste here" defaultValue="<p></p>" />
          <RichTextEditor label="Paste here (raw)" pasteCleanup={false} defaultValue="<p></p>" />
        </div>
      </ExampleBlock>

      <Category
        title="Colour"
        description="Two tools, one surface, two halves: a palette of NAMES that repaint for dark and follow a rebrand, and the full `<ColorPicker>` under it for the colour the palette does not have. The name is the default answer and the one-click one; a value is a deliberate second step, and the stories below show what it buys and what it costs."
      />

      <ExampleBlock
        title="What gets stored"
        description="Colour a run on the left and watch the string in the middle: a class pair, never a value. The panel on the right paints that string with `jz-prose` and no editor in the bundle — and flipping this page's theme repaints both, because the name resolves to a role that flips by ramp stop. An inline `style='color:#175cd3'` beats every rule in the sheet, so a stored hex is the one thing that could never be made theme-aware. Every chip clears WCAG AA against the page, against every highlight wash, and in all 64 text-on-highlight combinations you can compose here — `pnpm contrast` measures each one."
        code={COLOR_STORAGE_CODE}
      >
        <ColorStorageStory />
      </ExampleBlock>

      <ExampleBlock
        title="A ninth colour — four real CSS lines"
        description="`teal` is not one of the eight the library ships. The rules below are real — they live in `playground/styles.css`, which is where a consuming app writes them, beside the brand tokens it already sets — so the chip in the picker, the run you colour with it and the render underneath are all painted by them. The value is written ONCE: both rules read the role, and so does the chip, which is why there is no second `swatch` prop to keep in step. `colors` REPLACES the default palette rather than extending it, and a name that is not a bare CSS identifier is dropped with a dev warning, because a class no rule can match paints nothing."
        code={CUSTOM_COLOR_CODE}
      >
        <CustomColorStory />
      </ExampleBlock>

      <ExampleBlock
        title="…and the full picker, for the colour the palette does not have"
        description="Under the grid sits `<ColorPicker>` entire — saturation plane, hue and opacity tracks, five notations, the eyedropper where the browser has one, saved colours, and a Gradient tab. The grid commits on one press because a palette pick is one decision; the picker stages a draft and commits on **Apply**, because a drag has hundreds of intermediate states and each one would be a transaction and an undo entry. What it costs is in the readout: a named run is a class the stylesheet binds late, a custom one carries its value on `--jz-color`, and **a value cannot repaint for dark** — flip this page's theme with a run of each and watch only the name move. Where a colour should be both available and theme-aware, grow `colors` instead. `customColors={[]}` is the editor with no picker at all."
        code={CUSTOM_PICKER_CODE}
      >
        <CustomPickerStory />
      </ExampleBlock>

      <Category
        title="Reading, not writing"
        description="`readOnly` renders a stored document a user might still start editing; `<RichTextContent>` is the one that server-renders a published page."
      />

      <ExampleBlock
        title="readOnly — the same document, not editable"
        description='It round-trips through the same schema that sanitizes inbound content, so `readOnly toolbar="none"` and `<RichTextContent>` are the same pixels. What differs is WHEN those pixels exist: this one is a live ProseMirror instance that renders nothing on the server, so a published page wants the renderer below instead. Try the checkboxes: they take no pointer. Nothing disables them — `TaskItem` never has — so `jz-prose` holds them inert outside an editable document, which is the only place the renderer below could be reached from at all.'
        code={READONLY_CODE}
      >
        <RichTextEditor readOnly toolbar="none" aria-label="Stored article" value={STORED_HTML} />
      </ExampleBlock>

      <ExampleBlock
        title="Pasting a URL that is an image"
        description="Paste an image address into the first field and it becomes the picture. A `.png` URL is recognised from the string; an extension-less one (Google Images' `…/images?q=…`, a signed S3 link) is pasted as a link and then LOADED to find out — so it appears as a link for a moment and swaps itself, announcing the change. Pasting over a selection stays a link, because that is 'link this text'. One ⌘Z gives the link back — the transformation undoes before the content does, the way a markdown shortcut undoes to its literal characters. Or select the picture, open the image tool and press 'Replace with link', which stays reachable long after the undo stack has moved on. Either way, that is also how you recover from a .png that turned out not to be an image. The second field opts out and sends no request at all."
        code={PASTE_IMAGE_CODE}
      >
        <div className="flex flex-col gap-4">
          <RichTextEditor label="Paste an image address" toolbar="full" placeholder="Paste an image URL here…" />
          <RichTextEditor label="Links only" toolbar="full" pasteImageUrl="link" placeholder="Paste the same URL here…" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Unknown nodes are dropped at parse time"
        description="ProseMirror discards any node or mark its schema does not know — so the table below loses its structure (no table node is registered yet) and the script never reaches the document. This is why `value` and paste are safe without a sanitizer."
        code={SANITIZE_CODE}
      >
        <RichTextEditor
          label="Pasted from elsewhere"
          value={"<p>kept</p><table><tbody><tr><td>table text kept, table dropped</td></tr></tbody></table><script>alert(1)</script>"}
        />
      </ExampleBlock>

      <Category title="Copy" description="Every toolbar control's accessible name is translatable — an icon-only button's name IS its whole announcement." />

      <ExampleBlock
        title="labels — the i18n seam"
        description="Two layers that compose: an app-wide table on the provider, and a per-instance `labels` prop which wins because it is the more specific statement. With neither, every site renders the exact English it always did."
        code={LABELS_CODE}
      >
        <RichTextEditor label="เนื้อหา" labels={{ bold: "ตัวหนา", italic: "ตัวเอียง", link: "ลิงก์", toolbar: "การจัดรูปแบบ" }} />
      </ExampleBlock>

      <Category
        title="Bound to a form"
        description="The primary use case, and where the cursor matrix now runs. Every keystroke round-trips through react-hook-form's Controller and comes back as a new `value` — the exact setup that makes a caret bug guaranteed rather than likely."
      />

      <ExampleBlock
        title="Form.Field → RichTextEditor, with external writes"
        description="The two buttons are the external-write cases: a form reset replaces the whole document, and a setValue after a blur must APPLY (the echo ring is cleared on blur, so an incoming value is external by definition)."
        code={FORM_BOUND_CODE}
      >
        <FormBoundStory />
      </ExampleBlock>

      <ExampleBlock
        title="Autosave with latency — the stale echo, against the component"
        description="Each keystroke posts the document and the response lands 300ms later carrying the value captured at request time, so while you type the editor is handed documents several keystrokes old. Watch the counter: at 0 this proves nothing, which is what a trailing-edge debounce would have given."
        code={COMPONENT_AUTOSAVE_CODE}
      >
        <ComponentAutosaveStory />
      </ExampleBlock>

      <Category
        title="The cursor spike"
        description="Phase 1's gate, kept because it isolates the sync layer: these stages drive the RAW engine — not <RichTextEditor> — so a failure here is unambiguously the sync layer's rather than the chrome's."
      />

      <Callout
        color="warning"
        title="A gate, not a demo"
        description="7 of 8 matrix rows are verified in Chromium, both themes. Row 4 — Thai IME — is NOT verified: synthetic CompositionEvents do not drive ProseMirror's composition state, so it needs a real IME and a human. Full results in .claude/plans/rich-text-editor/01-cursor-spike.md."
      />

      <ExampleBlock
        title="Stage 1 — immediate <Form> binding"
        description="Every keystroke round-trips through react-hook-form's Controller and comes back as a new `value`. Matrix rows 1, 3, 6 and 7."
        code={`{/* the primary use case, and the one that makes a caret bug guaranteed rather than likely */}
<Form.Field
  name="body"
  render={({ field }) => <RichTextEditor label="Body" value={field.value} onChange={field.onChange} />}
/>`}
      >
        <ImmediateStage />
      </ExampleBlock>

      <ExampleBlock
        title="Stage 2 — the stale echo (autosave with 300ms latency)"
        description="Each keystroke posts the document; the response lands 300ms later carrying the value captured at request time. So while you type, the editor is handed documents several keystrokes old — the only case where the echo RING, rather than a one-slot guard, is what keeps the caret still."
        code={`{/* NOT a trailing-edge debounce — that fires once after typing stops, carrying the
     live document, so it can never produce a stale value. Latency is what does. */}
const latest = React.useRef(committed);

function onChange(html: string) {
  latest.current = html;
  setTimeout(() => {
    if (html !== latest.current) countStale();
    setCommitted(html);
  }, 300);
}`}
      >
        <StaleEchoStage />
      </ExampleBlock>

      <ExampleBlock
        title="Stage 3 — uncontrolled (the control case)"
        description="No `value` prop at all, so nothing is ever written back. If the caret misbehaves HERE, the fault is not in the sync layer."
        code={`{/* structurally immune to caret jumps: the sync layer's verdict is "skip-uncontrolled" */}
<RichTextEditor label="Body" defaultValue="<p>Mine.</p>" onChange={setSeen} />`}
      >
        <UncontrolledStage />
      </ExampleBlock>

      <Category
        title="Displaying a stored document"
        description="The renderer is a CSS class; the React component is a wrapper over it. `readOnly` is NOT this — `immediatelyRender: false` is pinned, so a read-only editor paints nothing on the server."
      />

      <ExampleBlock
        title="Author here, display there"
        description="The same HTML, live. `<RichTextContent>` server-renders and ships no editor, so a landing page pays for the stylesheet and nothing else. Tick a box on the LEFT and the right follows, because the checked state is `data-checked` on the item and travels inside the value; click one on the RIGHT and nothing happens, because there is no editor there to own the change."
        code={`{/* the CMS */}
<RichTextEditor label="Body" value={html} onChange={setHtml} toolbar="basic" />

{/* the landing page — server-rendered, no editor in the bundle */}
<RichTextContent value={html} />`}
      >
        <RendererStory />
      </ExampleBlock>

      <ExampleBlock
        title="No React at all"
        description="The class is the renderer, so a stored document paints in Astro, a Go template, Hugo or plain PHP with zero JavaScript. Pair `jz-prose` with the numbering member you want."
        code={`<!-- any stack — the stylesheet is the only dependency -->
<link rel="stylesheet" href="/jenosize-ui/styles.css" />

<div class="jz-prose jz-prose-decimal">
  <h2>Quarterly review</h2>
  <p>Revenue rose by <strong>12%</strong>.</p>
</div>`}
      >
        <div className="jz-prose jz-prose-decimal">
          <h2>Quarterly review</h2>
          <p>
            Revenue rose by <strong>12%</strong>.
          </p>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sanitize on write, never on read"
        description="`value` becomes markup, and neither the component nor the class cleans it. Do it once, when the document is saved — a server-safe entry with no React and no Tiptap in it. Edit the payload and watch the prose survive while the attack does not."
        code={`// in the CMS route handler / server action
import { sanitizeRichText } from "jenosize-ui/rich-text-sanitize";

await db.posts.update({ body: sanitizeRichText(submitted) });`}
      >
        <SanitizeStory />
      </ExampleBlock>
    </div>
  );
}
