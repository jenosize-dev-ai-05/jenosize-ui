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
  cn,
  RichTextContent,
  RichTextEditor,
  type ProseColorValue,
  type RichTextEditorProps,
  type RichTextEditorSize,
  type RichTextNumbering,
  type RichTextTool,
} from "../../src";
import { highlightRichText } from "../../src/components/rich-text-editor/bake";
import { EditorContent, StarterKit, useEditor } from "../../src/components/rich-text-editor/engine";
// The editable box's own padding step. Not public API — it is the CONTROL's geometry, not the
// document's (see `prose.ts`) — but the render tab has to wear it, or a comparison of two paints
// starts by comparing two gutters.
import { PROSE_PAD } from "../../src/components/rich-text-editor/prose";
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
import { formatHtml } from "../ui/formatHtml";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ================================================================= the render check
 *
 * **Every editor preview on this page goes through `EditorPreview`**, which adds two tabs over the
 * SAME live document: a `Rendered` one holding `<RichTextContent>`, and an `HTML` one holding the
 * string the editor emits.
 *
 * It is here because the page could not otherwise show the claim the design rests on. The editor
 * paints its document with `@utility jz-prose` and the renderer paints it with the same class — that
 * is the whole point of the phase-7 split (`prose.ts`) — but nothing on screen PROVES it unless the
 * two are one click apart. Type a nested list, colour a run, drop a rule in, then flip the tab: a
 * rule that only ever paints inside a live `EditorView` shows up here as a difference, which is the
 * failure the split was made to stop and the one no gate can see.
 *
 * **The editor is hidden, never unmounted.** Unmounting destroys the ProseMirror view, and an
 * uncontrolled story would come back seeded from its original `defaultValue` — so flipping the tab
 * would silently discard whatever the reader had just typed, i.e. exactly the document they wanted
 * to compare. `display: contents` on the wrapper keeps the editor a direct flex/grid child of
 * whatever stage it sits in, so nothing about the page's layout changes when the tab is added.
 *
 * The five stories whose SUBJECT is the renderer — the colour pair, the custom palette, the picker,
 * the code block, and the CMS story — render `<RichTextEditor>` directly and keep their permanent
 * side-by-side panel: they already show both halves at once, which is strictly more than a tab.
 */

type PreviewView = "editor" | "rendered" | "html";

const PREVIEW_VIEWS: ReadonlyArray<{ value: PreviewView; label: string }> = [
  { value: "editor", label: "Editor" },
  { value: "rendered", label: "Rendered" },
  // `HTML`, not `Code`: the kitchen sink shows a generated TSX `<CodeBlock>` on the same stage, so
  // `Code` would name two different things one screen apart.
  { value: "html", label: "HTML" },
];

function EditorPreview({ value, defaultValue, onChange, ...rest }: RichTextEditorProps) {
  const [view, setView] = React.useState<PreviewView>("editor");
  // Seeded once and then driven by `onChange` — the uncontrolled half. Where the caller IS
  // controlled its `value` wins outright below, so this is dead state there rather than a second
  // source of truth that could disagree with the first.
  const [echo, setEcho] = React.useState(defaultValue ?? value ?? "");
  const html = value ?? echo;
  const handleChange = React.useCallback(
    (next: string) => {
      setEcho(next);
      onChange?.(next);
    },
    [onChange]
  );
  const size = rest.size ?? "md";

  return (
    // `data-editor-preview` is the handle `tests/visual/rte-prose-parity.spec.ts` addresses one PAIR
    // by. A section id is not enough: three stories render two editors under one `<ExampleBlock>`,
    // and the picker story renders two of which only one is wrapped — so a section-scoped locator
    // would compare one editor's paint against another editor's render and call the page green.
    <div data-editor-preview="" className="flex w-full min-w-0 flex-col gap-2">
      <div role="group" aria-label="Editor, rendered or HTML" className="inline-flex w-fit gap-0.5 rounded-lg border border-secondary p-0.5">
        {PREVIEW_VIEWS.map((v) => {
          const active = v.value === view;
          return (
            <button
              key={v.value}
              type="button"
              aria-pressed={active}
              onClick={() => setView(v.value)}
              className={cn(
                "cursor-pointer rounded-lg px-2.5 py-1 font-sans text-sm font-medium transition-colors outline-none",
                "focus-visible:ring-2 focus-visible:ring-focus-ring",
                active ? "bg-tertiary text-primary shadow-sm" : "text-tertiary hover:text-primary"
              )}
            >
              {v.label}
            </button>
          );
        })}
      </div>

      <div className={view === "editor" ? "contents" : "hidden"}>
        <RichTextEditor {...rest} value={value} defaultValue={defaultValue} onChange={handleChange} />
      </div>

      {view === "rendered" ? (
        // `padding="none"` so the gutter is `PROSE_PAD`'s — the editable box's own step. A Card
        // padding would be a THIRD number beside the two paints under comparison.
        <Card variant="outlined" padding="none">
          <RichTextContent value={html} size={size} numbering={rest.numbering} className={PROSE_PAD[size]} />
        </Card>
      ) : null}

      {view === "html" ? (
        // The source view rides the SAME machinery a code block in the document does: escape it,
        // wrap it as `language-html`, bake the `hljs-` spans in, and render it through
        // `<RichTextContent>` — because `theme.css` scopes the syntax table INSIDE `@utility
        // jz-prose`, so the spans paint nowhere else. No `PROSE_PAD` and no `useMemo`: prose's own
        // `pre` rule brings the gutter and the fill, and the branch only evaluates while the tab is
        // open — where the editor is `hidden`, so `html` cannot change underneath it.
        //
        // `data-html-source` is what keeps `rte-prose-parity.spec.ts` unambiguous: this panel wears
        // `jz-prose` too, so its `.jz-prose:not(:has(.ProseMirror))` locator would have two answers
        // the day anything keeps both tabs mounted.
        <Card data-html-source="" variant="outlined" padding="none">
          <RichTextContent value={highlightRichText(`<pre><code class="language-html">${escapeHtml(formatHtml(html))}</code></pre>`)} size={size} />
        </Card>
      ) : null}
    </div>
  );
}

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

/** The measure, as three named steps — a text field would be a fourth number to type before anything
 *  happened, and the prop's own point is that only a few values are worth choosing. */
const MEASURES = [
  { value: "none", label: "uncapped (default) — the text fills the box" },
  { value: "720", label: "720px — the reading measure" },
  { value: "960", label: "960px — room for tables and code" },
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
  measure: "none" | "720" | "960";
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
  if (cfg.measure !== "none") lines.push(`  maxWidth={${cfg.measure}}`);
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
    measure: "none",
  });
  const [html, setHtml] = React.useState(
    '<h2>A short heading</h2><p>Some <strong>bold</strong> and <em>italic</em> body copy, plus a <a href="https://example.com">link</a>.</p><ul><li><p>a bullet</p></li><li><p>another</p></li></ul>'
  );
  const set = <K extends keyof SinkConfig>(key: K, value: SinkConfig[K]) => setCfg((c) => ({ ...c, [key]: value }));

  return (
    <StoryPlayground
      title="Playground"
      description="Every prop on one control. The code below serializes from the same config the preview renders from."
      layout="stack"
      preview={
        <EditorPreview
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
          maxWidth={cfg.measure === "none" ? null : Number(cfg.measure)}
          value={html}
          onChange={setHtml}
        />
      }
      controls={
        <div className="grid gap-4 sm:grid-cols-2">
          <ControlSelect label="Toolbar" value={cfg.toolbar} options={TOOLBARS} onChange={(v) => set("toolbar", v)} />
          <ControlSelect label="Size" value={cfg.size} options={SIZES} onChange={(v) => set("size", v)} />
          <ControlSelect label="Numbering" value={cfg.numbering} options={NUMBERINGS} onChange={(v) => set("numbering", v)} />
          <ControlSelect label="Document width" value={cfg.measure} options={MEASURES} onChange={(v) => set("measure", v)} />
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
      <EditorPreview label={story.label} toolbar={story.tools} defaultValue={story.doc} />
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
      "One question with one answer, so it is a <Select> and never four heading buttons of which only one can win. Put the caret in a line and the Select reports what that line IS. Levels stop at 3.",
    label: "Article",
    tools: [["blockType"]],
    doc: "<h1>Heading 1</h1><h2>Heading 2</h2><h3>Heading 3</h3><p>Body copy. Move the caret between these lines and the Select follows it.</p>",
  },
  {
    title: "bold · italic · underline · strike — the inline marks",
    description:
      "Four INDEPENDENT switches, not one question — a single run can carry all four at once. Pressing one with no selection arms it for what you type next. Mod+B · Mod+I · Mod+U · Mod+Shift+S.",
    label: "Copy",
    tools: [["bold", "italic", "underline", "strike"]],
    doc: "<p>Plain, <strong>bold</strong>, <em>italic</em>, <u>underlined</u>, <s>struck</s> — and <strong><em><u>all three at once</u></em></strong>.</p>",
  },
  {
    title: "code — a boxed inline run",
    description:
      "A mark, like bold: it wraps a run INSIDE a paragraph, so it takes the inline recipe and never the code block's padding. Mod+E. `code` and `codeBlock` are different nodes entirely.",
    label: "Note",
    tools: [["code"]],
    doc: "<p>Reach the copy layer through <code>useLabels()</code> and the link layer through <code>useLinkElement()</code> — never a hand-written string or anchor.</p>",
  },
  {
    title: "textColor · highlight — a NAME first, a value on purpose",
    description:
      "Both open the same surface: a grid of chips over NAMES, and the full `<ColorPicker>` under it. The two stack on one run and neither resets the other. The first chip, None, removes only its own mark.",
    label: "Copy",
    tools: [["textColor", "highlight"], ["bold", "code", "link"], ["clearFormat"]],
    // The colour marks wrap `<strong>` and `<a>`, never the other way round — that is the order the
    // editor EMITS (`COLOR_MARK_PRIORITY` in `color.ts`, which is what makes one highlighted line one
    // `<mark>` instead of one per bold/italic/link run). A seed written the other way parses fine and
    // then re-emits, which `rte-prose-parity.spec.ts` reads as a structure difference.
    doc: '<p>Select a run and pick a chip. Here is <span class="jz-color jz-color--blue">a coloured run</span>, <mark class="jz-mark jz-mark--amber">a highlighted one</mark>, and <span class="jz-color jz-color--red"><mark class="jz-mark jz-mark--amber">both at once</mark></span>.</p><p>It composes with everything else: <span class="jz-color jz-color--green"><strong>bold and green</strong></span>, <span class="jz-color jz-color--purple"><code>coloured code</code></span>, and <span class="jz-color jz-color--red"><a href="https://example.com">a link that is red and still underlined</a></span>.</p>',
  },
  {
    title: "clearFormat — marks off AND structure off",
    description:
      "Marks off AND structure off, deliberately — clearing one and not the other is the button people press twice and still do not trust. The link goes with them: the text stays and the href goes.",
    label: "Pasted copy",
    tools: [["bold", "italic", "code"], ["clearFormat"]],
    doc: '<h3>A <strong>bolded</strong> heading</h3><p>Body with <strong>bold</strong>, <em>italic</em>, <code>code</code> and a <a href="https://example.com">link</a>. Select all of it and press the eraser.</p>',
  },
  {
    title: "superscript · subscript",
    description:
      "Two toggles that exclude each other — pressing one unsets the other first, because a character cannot be raised and lowered at once. 'Neither' is the resting state. Mod+. and Mod+,",
    label: "Formula",
    tools: [["superscript", "subscript"]],
    doc: "<p>E = mc<sup>2</sup>, the solvent is H<sub>2</sub>O, and this sentence carries a footnote marker<sup>1</sup>.</p>",
  },
  {
    title: "alignLeft · alignCenter · alignRight · alignJustify — four members of one question",
    description:
      "Exactly one is ever lit, and an unaligned block carries NO text-align attribute at all — so alignLeft reports the unset state and pressing it UNSETS. The first two paragraphs carry the same copy at the same width; only the justified one has a flush right edge.",
    label: "Layout",
    tools: [["alignLeft", "alignCenter", "alignRight", "alignJustify"]],
    doc: '<p>Left, which is also the unset state, carrying no attribute at all. Justify stretches the gaps between words so every line except the last ends flush at both margins, which is why it needs a paragraph long enough to wrap several times before it shows anything at all. Compare the right edge of this paragraph with the one below: the same copy at the same width, and only one of them is ragged.</p><p style="text-align: justify">Justified, and the last line is the one that gives it away. Justify stretches the gaps between words so every line except the last ends flush at both margins, which is why it needs a paragraph long enough to wrap several times before it shows anything at all. Compare the right edge of this paragraph with the one above: the same copy at the same width, and only one of them is ragged.</p><p style="text-align: center">Centred.</p><p style="text-align: right">Right.</p>',
  },
  {
    title: "bulletList · orderedList",
    description:
      "Two block conversions, and each converts the other. Mod+Shift+7 and Mod+Shift+8. How an ordered list COUNTS is a separate decision (`numbering`, below) — both members paint the same <ol><li> tree.",
    label: "Steps",
    tools: [["bulletList", "orderedList"]],
    doc: "<ul><li><p>a bullet</p></li><li><p>another</p></li></ul><ol><li><p>first</p></li><li><p>second</p></li></ol>",
  },
  {
    title: "taskList — checkboxes that live in the document",
    description:
      "The checked state is an attribute on the item, so it round-trips inside `value`: content, not view state, and ticking a box fires onChange like any keystroke. Items nest, and each tick is its OWN — a checked parent neither checks its children nor is checked by them, so a done parent over an open sub-task is a legal state the strike must not paint over. Mod+Shift+9.",
    label: "Checklist",
    tools: [["taskList", "indent", "outdent"]],
    // In the SERIALIZED form the editor emits — `<label><input>` and all — not the terse parse-only
    // one. Both round-trip through the editor identically, because `data-checked` is what the schema
    // reads; the difference shows up in the Rendered tab, where there is no node view to build a
    // checkbox and the terse form comes out as two bare lines. A stored document is what the editor
    // WROTE, so the story seeds that.
    doc:
      '<ul data-type="taskList">' +
      '<li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Write the tool table</p>' +
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>…including the nested ones</p></div></li></ul>' +
      "</div></li>" +
      '<li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Give every tool a story</p></div></li></ul>',
  },
  {
    title: "indent · outdent — nesting, and only inside a list",
    description:
      "Indent here is list NESTING, not a margin — there is no indent property on a paragraph. So these grey out outside a list, and on a list's first item, which has no sibling to nest under. Tab and Shift+Tab.",
    label: "Outline",
    tools: [["bulletList", "indent", "outdent"]],
    doc: "<ul><li><p>top level</p><ul><li><p>already nested once</p></li></ul></li><li><p>put the caret here and press indent</p></li></ul>",
  },
  {
    title: "blockquote",
    description:
      "A block that WRAPS other blocks, so a list or a second paragraph can live inside one — which is why it toggles over the selection rather than converting one line. Mod+Shift+B, or type `> `.",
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
      "An action and a node in one press. A rule has no text position of its own, so the caret lands on the gapcursor beside it. SELECT the rule to set its texture, weight and colour — see The divider strip below.",
    label: "Section break",
    tools: [["hr"]],
    doc: "<p>Above the rule.</p><hr><p>Below it — click just under the rule to find the gapcursor.</p>",
  },
  {
    title: "link — the URL popover",
    description:
      'Mod+K, or the button. With the caret inside an existing link it EDITS that link rather than making a second one, and clearing the field removes it. `javascript:` never becomes a live mark, and every link carries rel="noopener noreferrer nofollow".',
    label: "Body",
    tools: [["link", "clearFormat"]],
    doc: '<p>An <a href="https://example.com">existing link</a> — put the caret inside it and press the button to edit it. Typing a bare URL like https://base-ui.com autolinks as you go.</p>',
  },
  {
    title: "image — URL and alt text",
    description:
      "A URL field plus an alt field, passed through exactly as written: an empty alt is a CLAIM, a missing one is an unanswered question. The image is always its own block, and base64 sources are refused by the schema.",
    label: "Article",
    tools: [["image"]],
    doc: '<p>An image sits in its own block:</p><img src="https://picsum.photos/seed/jenosize/640/240" alt="A placeholder photograph"><p>…and the caret can reach the gap on either side of it.</p>',
  },
  {
    title: "image layout — align, and drag an edge to resize",
    description:
      "Click a picture and two things appear: a strip with the three alignments, and a grip on whichever edge the layout leaves free. The width snaps to 5% steps and is stored as data-width; Shift+← and Shift+→ do the same from the keyboard.",
    label: "Article",
    tools: [["alignLeft", "alignCenter", "alignRight", "alignJustify"], ["image"]],
    doc: '<p>This one is centred at half the column — click it and drag either grip.</p><img src="https://picsum.photos/seed/jenosize/640/240" alt="A placeholder photograph" data-align="center" data-width="50"><p>This one carries no layout attributes at all, so it renders at its own size, capped by the column. That absence is the resting state: a document written before any of this existed comes out byte-identical.</p><img src="https://picsum.photos/seed/jenosize-2/320/200" alt="A smaller placeholder photograph">',
  },
  {
    title: "image — a linked picture",
    description:
      "A picture cannot carry the link MARK, so the destination is an ATTRIBUTE on the image node, set from the popover's “Link to” field. rel is forced, there is no target, and the scheme is allowlisted.",
    label: "Article",
    tools: [["image", "link"]],
    doc: '<p>The banner below links to example.com — select it and open the image popover to see the field.</p><a href="https://example.com"><img src="https://picsum.photos/seed/jenosize-3/640/200" alt="A linked banner" data-width="75"></a><p>An anchor whose only child is a picture wears no underline: the link rule is written for a run of text, and with no baseline the underline would paint a bar across the bottom of the photograph.</p>',
  },
  {
    title: "table — one tool, two surfaces",
    description:
      "Outside a table the popover is an insert grid; inside one the same button opens a two-level MENU — Insert row or column · Delete row or column · Move row or column · Merge or split cells · Header row or column · Table style, each holding its own members, then Delete table on its own row. Click a cell and three things appear: a 1px ring on the cell every op is relative to, a bar per column along the top edge and per row down the left (click one to select that band, or the corner for every cell), and — once you drag across cells — one ring around the whole selected rectangle. The same menu reaches the caret directly — see The table strip below.",
    label: "Data",
    tools: [["table"]],
    doc: "<table><tbody><tr><th><p>Tool</p></th><th><p>Kind</p></th></tr><tr><td><p>bold</p></td><td><p>toggle</p></td></tr><tr><td><p>hr</p></td><td><p>action</p></td></tr></tbody></table><p>Put the caret in a cell, then press the button.</p>",
  },
  {
    title: "undo · redo",
    description:
      "Two actions, never toggles: there is no 'currently undone' state to announce. Both ask the engine whether there is anything left, so they grey out at the ends of the stack. Mod+Z and Mod+Shift+Z.",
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
      description="Eleven members, one real BLOCK each — nine paint all five semantic roles, and `json`, `sql` and `plain` paint fewer, which is a language fact rather than a gap. The panel on the right is that same string baked at publish time by `highlightRichText()`. Move the caret out of the block and the Select greys."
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

/**
 * The styled-table story's document — and **every attribute and every mark in it is what the editor
 * EMITS**, not a shorthand a parser would accept.
 *
 * `<td><p>…</p></td>` rather than `<td>…</td>`, `<li><p>…</p></li>` rather than `<li>…`, `colwidth` on
 * every cell of the pinned column rather than on the first row alone (`createColGroup` reads row 0,
 * but the whole column is what the tool writes), and a fill as `class="jz-cell jz-cell--brand"` rather
 * than an inline `background`. A seed written any other way renders in the editor and differs from the
 * Rendered tab beside it, which is exactly what `tests/visual/rte-prose-parity.spec.ts` fails on — and
 * the lesson this page teaches everywhere else: a stored document is what the editor WROTE.
 *
 * `120` and not some other number, for the same reason: it is `COLUMN_WIDTH_PX.narrow`, so the story
 * opens on a state the tool can actually reproduce and the *Narrow* row is ticked when the caret is in
 * that column. An arbitrary width is a legal document — the menu answers it by ticking nothing, which
 * is deliberate — but a demo showing a state its own control cannot reach teaches the wrong thing.
 *
 * **No two marks are nested here, deliberately.** ProseMirror does not promise a mark NESTING order,
 * so a seed written `<strong><span class="jz-color…">` can be re-emitted the other way round, which
 * the parity spec reads as a structure difference. Each run carries at most one mark.
 */
const STYLED_TABLE_DOC =
  '<table data-treatment="striped"><tbody>' +
  "<tr>" +
  '<th colwidth="120" class="jz-cell jz-cell--brand"><p>Plan</p></th>' +
  '<th class="jz-cell jz-cell--brand"><p>What it covers</p></th>' +
  '<th class="jz-cell jz-cell--brand"><p>Status</p></th>' +
  "</tr>" +
  "<tr>" +
  '<td colwidth="120"><p>Starter</p></td>' +
  "<td><p>One workspace and three seats. Raise <code>maxSeats</code> in the " +
  '<a href="https://example.com/docs/limits">limits doc</a>' +
  ".</p></td>" +
  '<td data-valign="middle" class="jz-cell jz-cell--green"><p>Live</p></td>' +
  "</tr>" +
  "<tr>" +
  '<td colwidth="120"><p>Team</p></td>' +
  "<td><p>Shared libraries and review. " +
  '<mark class="jz-mark jz-mark--amber">Rolling out this week</mark>' +
  " — up to twenty-five seats.</p></td>" +
  '<td data-valign="middle" class="jz-cell jz-cell--amber"><p>In review</p></td>' +
  "</tr>" +
  "<tr>" +
  '<td colwidth="120"><p>Enterprise</p></td>' +
  "<td><ul>" +
  "<li><p>SSO, audit export and a named contact</p></li>" +
  "<li><p>" +
  '<span class="jz-color jz-color--red">Legal review</span>' +
  " pending — " +
  '<a href="mailto:sales@example.com">sales@example.com</a>' +
  "</p></li>" +
  "</ul></td>" +
  '<td data-valign="middle" class="jz-cell jz-cell--red"><p>Blocked</p></td>' +
  "</tr>" +
  "</tbody></table>" +
  "<p>Put the caret in a cell and open <strong>Table style</strong> — on the button above, or on the strip under the table.</p>";

const STYLED_TABLE_CODE = `{/* A cell holds BLOCKS, not text — so everything the editor can write goes inside one. */}
<RichTextEditor
  label="Plans"
  toolbar={[["textColor", "highlight"], ["link"], ["table"]]}
  defaultValue={
    /* striped rows are one attribute on the table */
    '<table data-treatment="striped"><tbody>' +
    /* a fill is a NAME, so it repaints for dark; colwidth pins the first column */
    '<tr><th colwidth="120" class="jz-cell jz-cell--brand"><p>Plan</p></th>' +
    '<th class="jz-cell jz-cell--brand"><p>What it covers</p></th></tr>' +

    /* a link and inline code, inside a cell */
    '<tr><td colwidth="120"><p>Starter</p></td>' +
    "<td><p>Raise <code>maxSeats</code> in the " +
    '<a href="https://example.com/docs/limits">limits doc</a>.</p></td></tr>' +

    /* a highlight, inside a cell — same jz-mark storage a highlighted run uses anywhere else */
    '<tr><td colwidth="120"><p>Team</p></td>' +
    '<td><p><mark class="jz-mark jz-mark--amber">Rolling out this week</mark></p></td></tr>' +

    /* a LIST and a coloured run, inside a cell — a cell's content is block+, not inline */
    '<tr><td colwidth="120"><p>Enterprise</p></td>' +
    "<td><ul><li><p>SSO and audit export</p></li>" +
    '<li><p><span class="jz-color jz-color--red">Legal review</span> pending</p></li></ul></td></tr>' +

    "</tbody></table>"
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
      <EditorPreview label="decimal (default)" toolbar={[["orderedList", "indent", "outdent"]]} defaultValue={NUMBERED_DOC} />
      <EditorPreview label='numbering="outline"' numbering="outline" toolbar={[["orderedList", "indent", "outdent"]]} defaultValue={NUMBERED_DOC} />
    </div>
  );
}

/* ================================================================= readOnly renderer */

/** The stored document the `readOnly` story renders, shared with its snippet so the two cannot drift.
 *  It carries a task list because that is the one node whose non-editable behaviour is a real
 *  question: `TaskItem` never disables its checkbox, so the box is held inert by `jz-prose` instead. */
/** In the SERIALIZED form the editor emits, for the same reason `PUBLISHED_HTML` is: a task item's
 *  checkbox is built by a node view, so the terse `<li data-checked><p>…` form an editor happily
 *  PARSES renders as two bare lines anywhere there is no editor. This story's own claim is that
 *  `readOnly` and `<RichTextContent>` are the same pixels — seeding the parse-only form made that
 *  false in the Rendered tab, which is the tab's whole job. */
const STORED_HTML =
  "<h3>Shipped</h3><p>A stored document, rendered.</p>" +
  '<ul data-type="taskList">' +
  '<li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Ship the release notes</p></div></li>' +
  '<li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Backfill the changelog</p></div></li>' +
  "</ul>";

const READONLY_CODE = `{/* the documented safe renderer for stored HTML — it round-trips through the
     same schema that sanitizes inbound content, so there is no second component */}
const STORED_HTML =
  "<h3>Shipped</h3><p>A stored document, rendered.</p>" +
  '<ul data-type="taskList">' +
  '<li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Ship the release notes</p></div></li>' +
  '<li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Backfill the changelog</p></div></li>' +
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
            <EditorPreview label="Body" toolbar="full" hint="Bound through the real Form → Controller path." value={field.value} onChange={field.onChange} />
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
      <EditorPreview label="Body" toolbar="full" value={html} onChange={onChange} />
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
  return <EditorPreview label="Comment" toolbar="none" defaultValue="<p>Type @ to mention someone.</p>" mentions={source} />;
}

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
  defaultValue="<h3>First</h3><p>Hover a block, then drag its grip.</p><p>Second paragraph.</p><ul><li><p>A list moves as one block.</p></li></ul>"
/>`;

const COUNT_CODE = `{/* one prop with four members, never showWordCount + showCharacterCount */}
<RichTextEditor label="Bio" toolbar="none" count="both" defaultValue="<p>Two hundred and eighty characters is not very many.</p>" />

{/* a cap RENDERS as a fraction, and rejects the keystroke past it rather than trimming after the fact */}
<RichTextEditor label="Summary" toolbar="none" count="characters" maxLength={80} defaultValue="<p>Keep it short.</p>" />`;

const PASTE_CODE = `{/* on by default — paste a paragraph out of Google Docs or Word and watch what survives */}
<RichTextEditor label="Paste here" defaultValue="<p></p>" />

{/* off, to take the markup exactly as the schema parses it */}
<RichTextEditor label="Paste here (raw)" pasteCleanup={false} defaultValue="<p></p>" />`;

const FULLSCREEN_CODE = `{/* the tool is in the "full" preset already; listed here so the strip is short enough to read */}
<RichTextEditor
  label="Draft"
  toolbar={[["bold", "italic"], ["bulletList", "orderedList"], ["fullscreen"]]}
  maxWidth={720}
  defaultValue="<h2>Long-form</h2><p>Press the expand button, or Escape to come back.</p>"
/>`;

const FULLSCREEN_CONTROLLED_CODE = `const [big, setBig] = React.useState(false);

<Button variant="secondary" onClick={() => setBig(true)}>
  Write in full screen
</Button>

{/* controlled: the prop wins, so the mode can come from a shortcut, a route, or a button of your own.
    Escape still reports through onFullscreenChange — it is the exit no button can tell you about. */}
<RichTextEditor
  label="Notes"
  toolbar="none"
  bubbleToolbar="basic"
  maxWidth={720}
  fullscreen={big}
  onFullscreenChange={setBig}
  defaultValue="<p>Select some words — the bubble strip is the only chrome here.</p>"
/>`;

const MEASURE_CODE = `{/* uncapped: the line runs the full width of the box, which on a wide screen is unreadable */}
<RichTextEditor label="Uncapped" toolbar="none" defaultValue="<p>…</p>" />

{/* capped and centred — the toolbar, the find band and the count strip stay full-bleed */}
<RichTextEditor label="maxWidth={640}" toolbar="none" maxWidth={640} defaultValue="<p>…</p>" />`;

/** The controlled half of full screen — a button outside the editor driving the mode.
 *
 *  Worth a live story rather than a code sample: `onFullscreenChange` is what keeps the caller's own
 *  state honest when the reader leaves with **Escape**, and that is the one exit no button reports. */
function FullscreenControlledStory() {
  const [big, setBig] = React.useState(false);
  return (
    <div className="flex flex-col gap-3">
      <Button variant="secondary" onClick={() => setBig(true)}>
        Write in full screen
      </Button>
      <EditorPreview
        label="Notes"
        toolbar="none"
        bubbleToolbar="basic"
        maxWidth={720}
        fullscreen={big}
        onFullscreenChange={setBig}
        defaultValue="<p>Select some words — the bubble strip is the only chrome here.</p>"
      />
    </div>
  );
}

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
      <EditorPreview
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
        description="A Field-family rich text editor whose value is an HTML document — Tiptap behaviour, house visuals, and a sync layer built so the caret cannot jump."
        importLine={'import { RichTextEditor } from "jenosize-ui"'}
      />

      <KitchenSink />

      <Category title="The toolbar" description="One prop, four spellings: two presets, an off switch, or an explicit grouped array." />

      <ExampleBlock
        title="A custom grouped toolbar"
        description="Nested arrays are the visual grouping — each inner array is one group, separated by a rule. `basic` is a strict subset of `full`, so stepping up never loses a tool."
        code={CUSTOM_TOOLBAR_CODE}
      >
        <EditorPreview label="Comment" placeholder="Say something useful…" toolbar={[["bold", "italic"], ["bulletList"], ["link"]]} />
      </ExampleBlock>

      <Category
        title="Every tool"
        description="All twenty-seven, one story each, with the toolbar scoped to the tool under discussion. The four aligns share a block because they are one question; the four inline marks share one because they are four switches."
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
        description="Three surfaces that change how a command is REACHED, not what commands exist: markdown shortcuts as you type, a slash menu at the caret, and a strip that floats over a selection."
      />

      <ExampleBlock
        title="The slash menu and the bubble strip"
        description="Type `/` at the start of a word to open the insert menu — ↑/↓, Enter, Escape, and typing filters it. Select a few words for the bubble strip. Neither surface takes focus, so the caret stays where it was."
        code={SURFACES_CODE}
      >
        <EditorPreview
          label="Document"
          placeholder="Type / for a block, or # for a heading…"
          toolbar="full"
          bubbleToolbar={[["bold", "italic", "underline"], ["link"]]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="A chrome-less editor — bubble only"
        description="The pairing `bubbleToolbar` exists for: with no band the document owns the whole box and the tools arrive where the work is. Opt-in, because an uninvited strip is what people turn off first."
        code={CHROMELESS_CODE}
      >
        <EditorPreview
          label="Notes"
          placeholder="Select some text…"
          toolbar="none"
          bubbleToolbar="basic"
          defaultValue="<p>Select a few words here and the strip appears above them.</p>"
        />
      </ExampleBlock>

      <ExampleBlock
        title="The link strip — the caret is enough"
        description="Click into either link. The strip below it shows where the link goes and offers Open · Edit · Remove — no selection, no toolbar trip. Escape dismisses it; moving to another link brings it back."
        code={LINK_STRIP_CODE}
      >
        <EditorPreview
          label="Release note"
          toolbar="basic"
          defaultValue={
            '<p>Read the <a href="https://example.com/changelog/2026-08">full changelog</a> or ask in <a href="mailto:team@example.com">the team inbox</a>.</p>'
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="The table strip — six groups, no toolbar"
        description="Put the caret in any cell. The strip appears UNDER the table: six group triggers, then Delete table. Each trigger opens its group's members by name, and some are greyed until they apply — merge needs more than one cell selected, the last row and column refuse to delete themselves, and a first row cannot move up."
        code={TABLE_STRIP_CODE}
      >
        <EditorPreview
          label="Spec"
          toolbar="none"
          defaultValue={
            "<table><tbody><tr><th><p>Prop</p></th><th><p>Default</p></th></tr><tr><td><p>size</p></td><td><p>md</p></td></tr><tr><td><p>fullWidth</p></td><td><p>true</p></td></tr></tbody></table><p>Put the caret in any cell.</p>"
          }
        />
      </ExampleBlock>

      <ExampleBlock
        title="A table that is not bland — fill, stripes, alignment, width"
        description="Four axes the editor never used to reach, all under Table style: striped rows on the table, a colour fill on any cell or selection, vertical alignment against a tall neighbour, and a three-step column width. The fill opens the SAME picker the text and highlight tools use, sharing the same custom colours — and a named fill is stored as a name, so it repaints for dark. The cells are the other half: a cell holds BLOCKS, not text, so everything the editor can write goes inside one — a link and inline code in the first row, a highlight in the second, and a bullet list carrying a coloured run and a mailto link in the third. Select inside any cell and the colour and link tools above behave exactly as they do in a paragraph."
        code={STYLED_TABLE_CODE}
      >
        <EditorPreview label="Plans" toolbar={[["textColor", "highlight"], ["link"], ["table"]]} defaultValue={STYLED_TABLE_DOC} />
      </ExampleBlock>

      <ExampleBlock
        title="The divider strip — a rule is a rule"
        description="Click any of the five rules. The strip appears UNDER it with Solid · Dashed · Dotted, a Thick toggle and a colour — the same three textures a Separator draws. Each button's face is the rule it produces."
        code={HR_STRIP_CODE}
      >
        <EditorPreview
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
        description="A comment box where `/` and `**` are punctuation. `markdownInput` is read when the editor is created — flipping it on a live editor warns in dev rather than silently doing nothing."
        code={PLAIN_CODE}
      >
        <EditorPreview label="Comment" placeholder="Plain typing only…" toolbar="basic" slashMenu={false} markdownInput={false} />
      </ExampleBlock>

      <Category
        title="Numbering"
        description="How an ordered list COUNTS — a rendering decision, never a content one. Both members paint the same `<ol><li>` tree, so `value` is byte-identical either way."
      />

      <ExampleBlock
        title="decimal vs outline — the same document"
        description="A native <ol> marker only ever counts its own list, so nesting restarts it at 1. `outline` uses a CSS counter, which walks the whole chain — per editor, not per list, and it cannot honour an <ol start>."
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
        description="A FUNCTION, and its presence is the whole switch: we own the query, the pending flag and the out-of-order guard, you own the request. What reaches the document is `id` + `label`."
        code={MENTION_CODE}
      >
        <MentionStory />
      </ExampleBlock>

      <ExampleBlock
        title="findReplace — ⌘F inside the editor"
        description="Press ⌘F (Ctrl+F) with the caret in the document. Matches are a DECORATION, so `value` stays byte-identical and nothing enters the undo stack; Replace all is one undo step, not one per match."
        code={FIND_CODE}
      >
        <EditorPreview label="Article" findReplace defaultValue="<p>The cat sat on the mat. Another cat walked past the cat.</p>" />
      </ExampleBlock>

      <ExampleBlock
        title="dragHandle — reordering blocks"
        description="Hover a block and its grip appears in the gutter. Top-level blocks only, on both ends of the gesture — the drop resolves from the pointer's vertical position alone, always to a gap between two top-level blocks."
        code={DRAG_CODE}
      >
        <EditorPreview
          label="Outline"
          dragHandle
          toolbar="none"
          defaultValue="<h3>First</h3><p>Hover a block, then drag its grip.</p><p>Second paragraph.</p><ul><li><p>A list moves as one block.</p></li></ul>"
        />
      </ExampleBlock>

      <ExampleBlock
        title="count and maxLength"
        description="`count` is one prop with four members rather than two booleans that could both be off with no name for it. A cap does NOT imply a counter — it can be enforced silently, as <textarea maxlength> is."
        code={COUNT_CODE}
      >
        <div className="flex flex-col gap-4">
          <EditorPreview label="Bio" toolbar="none" count="both" defaultValue="<p>Two hundred and eighty characters is not very many.</p>" />
          <EditorPreview label="Summary" toolbar="none" count="characters" maxLength={80} defaultValue="<p>Keep it short.</p>" />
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
          <EditorPreview label="Paste here" defaultValue="<p></p>" />
          <EditorPreview label="Paste here (raw)" pasteCleanup={false} defaultValue="<p></p>" />
        </div>
      </ExampleBlock>

      <Category
        title="The view"
        description="Two props that change the BOX and never the document — `value` is byte-identical in both modes. They exist for the same reason: a long document on a wide screen."
      />

      <ExampleBlock
        title="Full screen — the editor takes the viewport"
        description="A positioned overlay at `z-40`, never `requestFullscreen()`: every surface here is portalled to the body, and in native fullscreen none of them would paint — the toolbar would become buttons that open nothing. Escape comes back, and the page behind is locked so it cannot scroll away underneath you."
        code={FULLSCREEN_CODE}
      >
        <EditorPreview
          label="Draft"
          toolbar={[["bold", "italic"], ["bulletList", "orderedList"], ["fullscreen"]]}
          maxWidth={720}
          defaultValue="<h2>Long-form</h2><p>Press the expand button, or Escape to come back.</p>"
        />
      </ExampleBlock>

      <ExampleBlock
        title="Full screen, driven from outside"
        description="The state is the library's until you pass `fullscreen`, and then it is yours. `onFullscreenChange` reports every request either way — including Escape, which is the exit no button of yours can tell you about."
        code={FULLSCREEN_CONTROLLED_CODE}
      >
        <FullscreenControlledStory />
      </ExampleBlock>

      <ExampleBlock
        title="maxWidth — the document's measure"
        description="A 2,500px line is not a taste question: the eye loses the start of the next line on the return sweep. The cap lands on the DOCUMENT, not the box — so the padding, the drag gutter and the scrollbar stay where they were. `className` cannot express this: it bounds the field, and in full screen there is no field column left to bound."
        code={MEASURE_CODE}
      >
        <div className="flex flex-col gap-4">
          <EditorPreview
            label="Uncapped"
            toolbar="none"
            defaultValue="<p>The eye reads a line by sweeping back to the start of the next one, and it finds that start by how far it has to travel. Past about ninety characters the return sweep starts missing, and the reader re-reads the line they just finished — which is why every editor that ships a full-screen mode also ships a measure.</p>"
          />
          <EditorPreview
            label="maxWidth={640}"
            toolbar="none"
            maxWidth={640}
            defaultValue="<p>The eye reads a line by sweeping back to the start of the next one, and it finds that start by how far it has to travel. Past about ninety characters the return sweep starts missing, and the reader re-reads the line they just finished — which is why every editor that ships a full-screen mode also ships a measure.</p>"
          />
        </div>
      </ExampleBlock>

      <Category
        title="Colour"
        description="Two tools, one surface, two halves: a palette of NAMES that repaints for dark and follows a rebrand, and the full `<ColorPicker>` under it for the colour the palette does not have."
      />

      <ExampleBlock
        title="What gets stored"
        description="Colour a run on the left and watch the string in the middle: a class pair, never a value. The panel on the right paints that string with `jz-prose` and no editor — flip the theme and both repaint."
        code={COLOR_STORAGE_CODE}
      >
        <ColorStorageStory />
      </ExampleBlock>

      <ExampleBlock
        title="A ninth colour — four real CSS lines"
        description="`teal` is not one of the eight the library ships. Its rules are real and live in `playground/styles.css`, where a consuming app writes them. `colors` REPLACES the default palette rather than extending it."
        code={CUSTOM_COLOR_CODE}
      >
        <CustomColorStory />
      </ExampleBlock>

      <ExampleBlock
        title="…and the full picker, for the colour the palette does not have"
        description="Under the grid sits `<ColorPicker>` entire. The grid commits on one press; the picker stages a draft and commits on Apply, because a drag has hundreds of intermediate states. A VALUE cannot repaint for dark."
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
        description='It round-trips through the same schema that sanitizes inbound content, so `readOnly toolbar="none"` and `<RichTextContent>` are the same pixels — but this one is a live editor that renders nothing on the server. Try the checkboxes: they take no pointer.'
        code={READONLY_CODE}
      >
        <EditorPreview readOnly toolbar="none" aria-label="Stored article" value={STORED_HTML} />
      </ExampleBlock>

      <ExampleBlock
        title="Pasting a URL that is an image"
        description="Paste an image address into the first field and it becomes the picture. An extension-less URL is pasted as a link and then LOADED to find out, so it swaps itself. One ⌘Z gives the link back."
        code={PASTE_IMAGE_CODE}
      >
        <div className="flex flex-col gap-4">
          <EditorPreview label="Paste an image address" toolbar="full" placeholder="Paste an image URL here…" />
          <EditorPreview label="Links only" toolbar="full" pasteImageUrl="link" placeholder="Paste the same URL here…" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Unknown nodes are dropped at parse time"
        description="ProseMirror discards any node or mark its schema does not know — so the table below loses its structure and the script never reaches the document. This is why `value` and paste are safe without a sanitizer."
        code={SANITIZE_CODE}
      >
        <EditorPreview
          label="Pasted from elsewhere"
          value={"<p>kept</p><table><tbody><tr><td>table text kept, table dropped</td></tr></tbody></table><script>alert(1)</script>"}
        />
      </ExampleBlock>

      <Category title="Copy" description="Every toolbar control's accessible name is translatable — an icon-only button's name IS its whole announcement." />

      <ExampleBlock
        title="labels — the i18n seam"
        description="Two layers that compose: an app-wide table on the provider, and a per-instance `labels` prop, which wins. With neither, every site renders the exact English it always did."
        code={LABELS_CODE}
      >
        <EditorPreview label="เนื้อหา" labels={{ bold: "ตัวหนา", italic: "ตัวเอียง", link: "ลิงก์", toolbar: "การจัดรูปแบบ" }} />
      </ExampleBlock>

      <Category
        title="Bound to a form"
        description="The primary use case, and where the cursor matrix runs. Every keystroke round-trips through react-hook-form's Controller and comes back as a new `value` — the setup that makes a caret bug guaranteed."
      />

      <ExampleBlock
        title="Form.Field → RichTextEditor, with external writes"
        description="The two buttons are the external-write cases: a form reset replaces the whole document, and a setValue after a blur must APPLY, because the echo ring is cleared on blur."
        code={FORM_BOUND_CODE}
      >
        <FormBoundStory />
      </ExampleBlock>

      <ExampleBlock
        title="Autosave with latency — the stale echo, against the component"
        description="Each keystroke posts the document and the response lands 300ms later carrying the value captured at request time. Watch the counter: at 0 this proves nothing."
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
        description="7 of 8 matrix rows are verified in Chromium, both themes. Row 4 — Thai IME — is NOT: synthetic CompositionEvents do not drive ProseMirror's composition state, so it needs a real IME and a human."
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
        description="Each keystroke posts the document; the response lands 300ms later carrying a value several keystrokes old. This is the only case where the echo RING, rather than a one-slot guard, keeps the caret still."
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
        description="The same HTML, live. `<RichTextContent>` server-renders and ships no editor. Tick a box on the LEFT and the right follows — the state travels inside the value; click one on the RIGHT and nothing happens."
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
        description="`value` becomes markup, and neither the component nor the class cleans it. Do it once, when the document is saved. Edit the payload and watch the prose survive while the attack does not."
        code={`// in the CMS route handler / server action
import { sanitizeRichText } from "jenosize-ui/rich-text-sanitize";

await db.posts.update({ body: sanitizeRichText(submitted) });`}
      >
        <SanitizeStory />
      </ExampleBlock>
    </div>
  );
}
