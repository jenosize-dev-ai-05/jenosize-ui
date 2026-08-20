# RichTextEditor

> A Field-family rich text editor whose value is an HTML document — Tiptap behaviour, house visuals, one hardened caret.

- **Status:** complete. Tier 1 ＋ Tier 2 toolbar; the Tier 3 surfaces (markdown input rules, slash menu, bubble toolbar) and content (mentions, drag handle, find & replace, counts, paste cleanup); `RichTextContent`, the server-renderable renderer, and `@utility jz-prose` behind it; image layout as attributes; a pasted image URL; and **colour ＋ highlight**, where a run stores a NAME in a class (`jz-color--blue`) whose paint is late-bound through a CSS custom property — with the full `<ColorPicker>` under that grid for a value or a gradient, which travels on the same custom property so the stylesheet keeps the declaration. **full screen** ＋ the document measure (`maxWidth`). Deferred, in value order: embeds · details/callout blocks · source view.
- **Primitive:** **Tiptap v3 / ProseMirror** for the editing surface (`@tiptap/core` · `@tiptap/pm` · `@tiptap/react` · `@tiptap/starter-kit` · `@tiptap/extensions` · `@tiptap/extension-list` · `-text-align` · `-superscript` · `-subscript` · `-image` · `-table` · `-code` · `-code-block` · `-code-block-lowlight`) ＋ **`lowlight` / `highlight.js`** for the code block's syntax paint — _nine grammars registered by hand, never lowlight's `all`: `all` is 192 grammars for a Select that offers eleven members, and nine cover all eleven anyway because `html` and `tsx` are hljs aliases. Measured cost, extension included: **76 kB minified / 25 kB gzip**, on this subpath only_ — ＋ **Base UI `Toolbar`** for the chrome — _ProseMirror is the only engine with a real schema, and a schema is what makes inbound HTML safe without a sanitizer; Base UI keeps `role="toolbar"` and roving focus out of our hands._
- **Import:** `import { RichTextEditor } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react` (already a peer). The `@tiptap/*` packages, `lowlight` and `highlight.js` are plain **dependencies**, never peers — an unmet optional peer installs nothing, which would ship a consumer an editor with no engine. `highlight.js` is pinned `~11.11.0` rather than `^11` on purpose: `lowlight@3` depends on `~11.11.0`, and a caret range installs a SECOND copy, so the grammars would be registered into an instance the plugin never reads.

## Anatomy

Flat by design — **there are no public compound parts.** Internally:

```
<RichTextEditor>            FieldFrame (label · tooltip · hint · error)
 └─ shell                   the box: ring, radius, focus-within
     ├─ Toolbar             Base UI Toolbar.Root → Group → Button  (+ Separator between groups)
     │   ├─ blockType       a <Select> — one question, one answer
     │   ├─ LinkPopover     house <Popover> + <Input>, on the saved-range helper
     │   └─ ColorPopover    house <Popover> — a roving role="listbox" of NAMES, then <ColorPicker>
     ├─ SlashMenu           house <Popover autoFocus={false}> + role="listbox", anchored to the `/`
     ├─ BubbleToolbar       the SAME Toolbar, in a <Popover autoFocus={false}> over the selection
     ├─ Field.Control       a hidden <input> — carries form value + validity
     └─ EditorContent       the contenteditable ProseMirror document
```

Both floating surfaces anchor to a **virtual element** — a `{ getBoundingClientRect }` over a document
range, not a DOM node — which is what lets the house `<Popover>` position against a caret. There is no
hand-rolled overlay and no second overlay system.

## Usage

```tsx
import { RichTextEditor } from "jenosize-ui";

function ArticleBody() {
  const [html, setHtml] = React.useState("<p>Tell the story.</p>");

  return <RichTextEditor label="Article body" hint="Markdown shortcuts work — try `## `" toolbar="full" value={html} onChange={setHtml} />;
}
```

Inside a form, it binds like any other Field control:

```tsx
const [form, Form] = useForm<{ body: string }>({
  defaultValues: { body: "" },
  onSubmit: (values) => save(values),
});

<Form>
  <Form.Field name="body" render={({ field }) => <RichTextEditor label="Body" value={field.value} onChange={field.onChange} />} />
</Form>;
```

Displaying a stored document — **use `<RichTextContent>`, not `readOnly`:**

```tsx
<RichTextContent value={storedHtml} />
```

`readOnly toolbar="none"` paints the same pixels through the same schema, and for a long time this spec recommended it. It is wrong for a **published page**: `immediatelyRender: false` is pinned (an editor that paints on the server and re-parses on the client is how caret guarantees get lost), so a `readOnly` editor renders **nothing** in `renderToString` — an empty div, then a hydration flash. Keep `readOnly` for a document a user might start editing; use `RichTextContent` for one they only read.

**In a stack with no React at all, the renderer is a CSS class** — this is the primary form, and the component is a wrapper over it:

```html
<!-- Astro · Go template · Hugo · RSC · plain PHP — no JavaScript -->
<link rel="stylesheet" href="/jenosize-ui/styles.css" />
<div class="jz-prose jz-prose-decimal">…storedHtml…</div>
```

**`value` is written into the DOM as markup, and neither form sanitizes it.** Sanitizing on read runs on every paint and protects only the callers who happened to use this component; do it once, on write:

```ts
// in the CMS route handler / server action — a server-safe entry, no React, no @tiptap
import { sanitizeRichText } from "jenosize-ui/rich-text-sanitize";

await db.posts.update({ body: sanitizeRichText(submitted) });
```

**Code blocks paint on the published page only if something bakes them**, because the editor's
highlighting is a view decoration. One more server-safe call, at publish rather than on write, and
strictly AFTER sanitizing — `sanitizeRichText` allows `class` on `pre`/`code` only:

```ts
// in the publish step / page render — again no React, no @tiptap
import { highlightRichText } from "jenosize-ui/rich-text-highlight";

const published = highlightRichText(post.body); // byte-identical to what the editor shows
```

Skip it and code blocks render flat; everything else is unaffected. The output is derived — render
it, never store it back (see `codeBlock` below for why).

## Props

| Prop                    | Type                                                                  | Default     | Description                                                                                                                                                                                                  |
| ----------------------- | --------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `value`                 | `string`                                                              | —           | The document, as HTML. Controlled. Open by design — an HTML document is a grammar, not a vocabulary we own.                                                                                                  |
| `defaultValue`          | `string`                                                              | —           | Initial document for the uncontrolled shape. Read on the first render only.                                                                                                                                  |
| `onChange`              | `(html: string) => void`                                              | —           | Fires with the serialized document on every edit. Never fires merely from mounting with a `value`.                                                                                                           |
| `placeholder`           | `string`                                                              | —           | Hint shown while the document is empty. Per-instance content, so a prop rather than a label.                                                                                                                 |
| `toolbar`               | `"basic" \| "full" \| "none" \| readonly (readonly RichTextTool[])[]` | `"basic"`   | Which tools the strip carries. A nested array is the visual grouping — each inner array is one group.                                                                                                        |
| `bubbleToolbar`         | `"basic" \| "full" \| "none" \| readonly (readonly RichTextTool[])[]` | `"none"`    | A compact strip floating over a text selection — same vocabulary as `toolbar`. Off by default.                                                                                                               |
| `slashMenu`             | `boolean`                                                             | `true`      | Whether `/` at the start of a word opens the insert menu at the caret. Its contents are not configurable.                                                                                                    |
| `markdownInput`         | `boolean`                                                             | `true`      | Markdown shortcuts as you type (`# `, `- `, `> `, ` ``` `, `**bold**`). **Read when the editor is created** — see below.                                                                                     |
| `mentions`              | `(query: string) => Promise<readonly MentionItem[]>`                  | —           | Where the `@` menu's people come from — and its presence IS the switch. Debounce inside it if it hits the network.                                                                                           |
| `dragHandle`            | `boolean`                                                             | `false`     | A grip in the gutter that drags top-level blocks. Indents the document by a gutter's width, which is why it is opt-in.                                                                                       |
| `findReplace`           | `boolean`                                                             | `false`     | Whether ⌘F / Ctrl+F inside the editor opens a find & replace band instead of the browser's find. Searching never edits.                                                                                      |
| `pasteCleanup`          | `boolean`                                                             | `true`      | Clean pasted HTML from Word / Google Docs — drop the theme, keep the marks it was carrying. A cleanup, never a sanitizer.                                                                                    |
| `pasteImageUrl`         | `"image" \| "link"`                                                   | `"image"`   | What a pasted or dropped URL pointing at an image becomes. An extension-less URL is loaded to find out — see below.                                                                                          |
| `count`                 | `"none" \| "characters" \| "words" \| "both"`                         | `"none"`    | Which readout the strip under the document shows.                                                                                                                                                            |
| `maxLength`             | `number`                                                              | —           | Hard character cap. A keystroke past it is rejected, never trimmed. Open by design; read when the editor is created.                                                                                         |
| `colors`                | `readonly RichTextColor[]`                                            | the eight   | The palette grid the `textColor` / `highlight` surfaces lead with — **names, so they repaint for dark**. See below.                                                                                          |
| `customColors`          | `readonly ColorKind[]`                                                | both        | Which custom modes the full `<ColorPicker>` under that grid offers. `[]` drops the picker entirely — the names-only editor. A custom pick stores a VALUE and cannot repaint for dark; see below.             |
| `savedColors`           | `readonly ProseColorValue[]`                                          | `[]`        | Extra chips for the **Custom** group. Additive — the session's own colours and the document's are merged in beside them. Persistence is the caller's.                                                        |
| `onAddColor`            | `(value: ProseColorValue) => void`                                    | —           | A colour was authored in the picker and applied. Reported so a caller can persist it; the chip does not wait for that.                                                                                       |
| `fullscreen`            | `boolean`                                                             | `false`     | Fill the viewport — a positioned overlay, never the platform Fullscreen API (see below). **Requires `onFullscreenChange`**: the two are one union, because a controlled mode with no handler cannot be left. |
| `onFullscreenChange`    | `(fullscreen: boolean) => void`                                       | —           | Every request to enter or leave full screen — from the toolbar tool, and from Escape. Legal on its own, to observe a mode the editor drives itself.                                                          |
| `maxWidth`              | `number \| null`                                                      | `null`      | Cap the DOCUMENT's column in px, centred; the chrome stays full-bleed. `null` is uncapped. Open by design; a bad value warns rather than clamping.                                                           |
| `size`                  | `"sm" \| "md" \| "lg"`                                                | `"md"`      | Padding, text step and minimum height. Box-control steps, like `Textarea`.                                                                                                                                   |
| `numbering`             | `"decimal" \| "outline"`                                              | `"decimal"` | How an ordered list counts. `outline` is the multi-level `1.` / `1.1.` / `1.1.1.` form. Paint only — `value` is identical either way.                                                                        |
| `readOnly`              | `boolean`                                                             | `false`     | Render the document without editing it, and without a toolbar. For a document a user might start editing — a PUBLISHED page wants `<RichTextContent>`, which server-renders.                                 |
| `labels`                | `RichTextEditorLabels`                                                | —           | Override this component's copy. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins.                                                                                                         |
| `label`                 | `string`                                                              | —           | Visible label.                                                                                                                                                                                               |
| `tooltip`               | `string`                                                              | —           | Help-circle tooltip after the label (title line).                                                                                                                                                            |
| `tooltipDescription`    | `string`                                                              | —           | Secondary line under `tooltip`.                                                                                                                                                                              |
| `hint`                  | `React.ReactNode`                                                     | —           | Helper text under the field. Hidden while an `error` shows.                                                                                                                                                  |
| `required`              | `boolean`                                                             | `false`     | Visible `*` after the label ＋ `aria-required` on the region.                                                                                                                                                |
| `hideRequiredIndicator` | `boolean`                                                             | `false`     | Keep `required` semantics without the visible `*`.                                                                                                                                                           |
| `invalid`               | `boolean`                                                             | `false`     | Error edge ＋ `aria-invalid`.                                                                                                                                                                                |
| `error`                 | `string`                                                              | —           | Error message. A non-empty `error` also implies `invalid`.                                                                                                                                                   |
| `disabled`              | `boolean`                                                             | `false`     | Faded, non-editable, no toolbar.                                                                                                                                                                             |
| `fullWidth`             | `boolean`                                                             | `true`      | Whether the field column takes `w-full`. To bound the field, put a width in `className`.                                                                                                                     |
| `className`             | `string`                                                              | —           | Layout/spacing only, merged via `cn()`. Never restyles internals.                                                                                                                                            |
| `aria-label`            | `string`                                                              | —           | Accessible name for the editable region when there is no visible `label`. Required for the `readOnly` renderer.                                                                                              |
| `aria-labelledby`       | `string`                                                              | —           | Ids of elements naming the editable region, when the name already exists elsewhere on the page.                                                                                                              |

### `RichTextContent`

The renderer. Deliberately tiny, and deliberately **not** a Field control — no label, no validity, no `fullWidth`, and it never touches `FieldFrame`.

| Prop        | Type                     | Default     | Notes                                                                                                                                                                                 |
| ----------- | ------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`     | `string`                 | — _(req.)_  | The stored document, as HTML. **Written into the DOM as markup** — sanitize on write with `sanitizeRichText`. Open by design: an HTML document is a grammar, not a vocabulary we own. |
| `size`      | `"sm" \| "md" \| "lg"`   | `"md"`      | Base type size. Matches `RichTextEditor`'s, so an editor and its published page read at the same scale.                                                                               |
| `numbering` | `"decimal" \| "outline"` | `"decimal"` | The same closed union and the same one table the editor uses.                                                                                                                         |
| `className` | `string`                 | —           | Layout/spacing only, merged via `cn()`. Never restyles the prose — that is `jz-prose`'s.                                                                                              |

### `jz-prose` — the renderer as a CSS class

**This class is the deliverable; `<RichTextContent>` is a wrapper over it.** It is the library's first
public-facing utility class, which means the NAME is API: `pnpm styles:check` asserts it survives into
the built `dist/styles.css`, because `api-snapshot.md` is generated from TypeScript and no other gate
can see a class name.

| Class              | What it paints                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| `jz-prose`         | The whole document — headings, lists, marks, links, quote, code, tables, task lists, images, mentions. |
| `jz-prose-decimal` | `numbering="decimal"` — the native `<ol>` marker. Pair with `jz-prose`.                                |
| `jz-prose-outline` | `numbering="outline"` — the multi-level `1.1.1.` counter. Pair with `jz-prose`.                        |

Every selector matches at **any depth** (`& :where(h2)`, never `& > h2`), because one class has to serve
two different trees: the editor wears it on a wrapper whose content sits inside a `.ProseMirror` child,
while the renderer's content is its direct subtree. `:where()` also pins specificity to zero, so a
caller's own utility always wins.

**Editor chrome is not in it, on purpose** — the caret, placeholder, gapcursor, find-match and
blurred-selection decorations, and every `ProseMirror-selectednode` state stay in `prose.ts`. A selected
node is a state a reader of a stored document can never reach.

### Colour — a NAME by default, a VALUE when the user asks for one

The surface is **two panes of one popover**, and they behave differently on purpose:

| Pane                                     | Shows                                     | Gesture              | Commit                                           |
| ---------------------------------------- | ----------------------------------------- | -------------------- | ------------------------------------------------ |
| `grid` — swatches                        | **Palette** (`colors`) ＋ **Custom**      | one press            | **instant**, and closes                          |
| `picker` — behind the Custom group's `+` | the full `<ColorPicker>` (`customColors`) | drag / type / sample | **Apply**, which also SAVES the colour as a chip |

A palette pick is ONE decision, so it commits and gets out of the way. A custom pick is a gesture with
hundreds of intermediate states — committing each one would put a transaction and an undo entry on the
document per drag frame, and focusing the editor inside that loop would rip focus off the slider the
user is holding — so the picker stages a draft and **Apply is the commit**. **Cancel returns to the
grid** (nothing was committed and that is where the user came from); **Esc and an outside press close
the whole surface** and discard.

**A second PANE, never a nested popover.** Three defects in this component's history say why: a
surface with neither trigger nor anchor paints at `opacity: 0`, a popover anchored to a button whose
strip closes first lands at the viewport origin, and a floating strip gated on editor focus unmounts
the moment its own control takes focus. A pane has no anchor, no second dismiss layer and no focus
hand-off.

**The Custom group is three sources merged**, deduped, in this order: colours saved through the picker
**this session** (newest first, so the one just applied is the first chip), the caller's `savedColors`,
and the colours **already in the document** — so a pasted brand colour is re-applicable without being
mixed again. A name that already has a palette chip never appears twice; a name that does not (a
document written against a wider `colors`) keeps its Custom chip. The session list is the library's and
is gone on unmount: `localStorage` is invisible to `renderToString`, so a list read from it could only
be applied a frame after paint. A site that wants the colours to survive a reload keeps `onAddColor`
and passes them back through `savedColors`.

```html
<span class="jz-color jz-color--blue">a name</span>
<span class="jz-color jz-color--custom" style="--jz-color: #175cd3">a value</span>
<span class="jz-color jz-color--gradient" style="--jz-color-gradient: linear-gradient(90deg, #f00 0%, #00f 100%)">a ramp</span>
<mark class="jz-mark jz-mark--amber">highlighted</mark>
```

**The literal rides a CUSTOM PROPERTY, never `color:` itself**, and that is what keeps the two halves
from being two features. The declaration that paints a run still lives in `@utility jz-prose`
(`.jz-color, .jz-color * { color: var(--jz-color) }`), so an inline style supplies a value to a
mechanism the stylesheet owns — which is why a custom colour still inherits down the descendant arm,
still survives `code`, and still beats a link's brand colour. `custom` and `gradient` are therefore
**reserved** modifier names: a `colors` slot claiming either is dropped with a dev warning.

**Prefer a name, and the prop docs say so plainly.** `jz-prose` binds each name to a `--color-prose-*`
role, which buys two things a value cannot:

- **It repaints for dark.** The roles flip by ramp stop, so a document written in light mode reads
  correctly in dark with no class of its own. `--jz-color: #175cd3` is the same blue on a black page,
  and no amount of CSS can make it otherwise — that is the price of the picker, stated once here and
  once on `customColors`.
- **The site owns the palette after the fact.** One line recolours every blue run ever written.

**`customColors={[]}` is the names-only editor**, and it is the setting that keeps the old guarantee
whole: with no `+` there is no surface that accepts a literal, so every colour in every stored
document is a name. (A literal already IN a document still gets a Custom chip there — refusing to
show it would only mean a colour a user can see and cannot re-apply.) Where a site wants a colour to be both available and theme-aware, the answer is to
grow `colors` — one `:root` line and the chip appears in the grid for everyone.

A gradient paints through `background-clip: text`, which clips **per line fragment** — a gradient run
that wraps restarts its ramp on the next line. CSS has no property that changes this for an inline box,
so it is a headline affordance.

**Both colour marks serialize OUTSIDE bold, italic and a link**, so one selection is one element:
`<span class="jz-color…"><strong>bold and green</strong></span>`, never `<strong><span…>`. That is a
rank in the schema, not a nesting preference, and the gradients are what make it load-bearing —
`.jz-color--gradient` and `.jz-mark--gradient` paint with `background-image`, which paints per
ELEMENT. At the default rank both marks sat INSIDE bold/italic/link, so highlighting one ordinary
sentence emitted seven `<mark>`s and the ramp restarted at each of them: one highlight read as a row
of separate blocks. Consequence for a stored document you write by hand (a seed, a fixture, a
migration): write the colour span or `<mark>` on the OUTSIDE, or the editor parses it and re-emits it
the other way round.

**Recolour one of the eight — one line, and the picker's chip follows:**

```css
:root {
  --color-prose-blue: #1570ef;
}
```

**Add a ninth** — a `:root` value plus one rule per axis, then list it in `colors`:

```css
:root {
  --color-prose-teal: #0e7490;
}
.jz-prose .jz-color--teal {
  --jz-color: var(--color-prose-teal);
}
.jz-prose .jz-mark--teal {
  --jz-mark: var(--color-prose-teal);
}
```

```tsx
<RichTextEditor label="Body" colors={["blue", "green", { name: "teal", label: "Brand teal" }]} />
```

The rules read the `:root` value rather than repeating it, so the colour is written **once** and the
chip in the picker resolves the same role the document does. `colors` REPLACES the default palette
rather than extending it; a name that is not a bare CSS identifier is dropped with a dev warning,
because a class no rule can match paints nothing.

| Name                                                                         | Text                   | Highlight                   |
| ---------------------------------------------------------------------------- | ---------------------- | --------------------------- |
| `neutral` · `brand` · `red` · `amber` · `green` · `blue` · `purple` · `pink` | `--color-prose-<name>` | `--color-prose-<name>-mark` |

Every one of these clears WCAG AA (4.5:1) in both themes as text on the page, as body text on the
highlight wash, **and in all 64 coloured-text-on-a-highlight combinations a user can compose** —
`pnpm contrast` measures each one. The wash is the `-50` stop rather than the `-100` a badge uses for
exactly that reason: at `-100`, a fifth of them fall below 4.5 in light while dark stays clean.

**Stacking**, in one line each: colour and highlight compose; colour wins over a link's brand colour and
the underline stays; colour applies to inline `code` (upstream's `excludes: "_"` is narrowed for that
one case, and bold inside code is still refused); the "None" chip removes only its own mark, while Clear
formatting removes both with everything else.

**Inbound colour is still dropped, deliberately.** A `style="color:#f00"` from Word or Google Docs does
not become a colour — "nearest" would write a name the user never picked, and a raw `color:` would beat
every rule in the sheet. The class is what licenses the style: paste cleanup keeps `--jz-color` /
`--jz-mark` only on an element that already carries `jz-color` / `jz-mark`, so a copy out of this editor
and back in round-trips while a foreign one does not.

**The sanitizer bounds the literal rather than banning `style`.** `sanitizeRichText` now allows `style`
on `span` and `mark`, narrowed to **four custom properties and two grammars** —
`--jz-color` / `--jz-mark` take a hex or an `rgb()`/`hsl()` function; `--jz-color-gradient` /
`--jz-mark-gradient` take a `linear-` / `radial-` / `conic-gradient()`. Neither grammar admits a `:`
(so an absolute URL is unspellable) and both refuse `url(` outright (so a relative one is too). A real
property — `color`, `position`, `background` — never survives, because the allowlist is an allowlist of
custom properties. Those two patterns are duplicated in `color.ts`, which enforces the same grammar at
schema-parse time; `color.test.ts` fails when the two copies drift.

### `RichTextTool`

**Tier 1** — `"bold"` · `"italic"` · `"underline"` · `"strike"` · `"clearFormat"` · `"blockType"` · `"bulletList"` · `"orderedList"` · `"indent"` · `"outdent"` · `"link"` · `"undo"` · `"redo"`

**Tier 2** — `"blockquote"` · `"hr"` · `"code"` · `"codeBlock"` · `"codeLanguage"` · `"taskList"` · `"alignLeft"` · `"alignCenter"` · `"alignRight"` · `"alignJustify"` · `"superscript"` · `"subscript"` · `"image"` · `"table"`

**Colour** — `"textColor"` · `"highlight"`

**View** — `"fullscreen"`. The one tool that formats nothing: it changes the BOX, not the document. `requires` is empty (there is no extension whose absence could make it a no-op), `run` is inert and `isActive` answers `false` — the editor cannot know how big its own box is, so the host supplies the state through `RichTextViewState`, keyed by the tool itself. It is in the `"full"` preset, in its own trailing group, and deliberately **out of `"basic"`** and **out of the slash menu** (every row there changes the document, and this one would be the only entry ⌘Z could not take back).

Every behaviour derived from a member — glyph, accessible name, command, active state, availability, how it renders — lives in ONE table (`TOOL_REGISTRY`). Nothing re-derives a second behaviour from the id string.

Four members behave differently from the icon buttons around them, and each does so for a stated reason:

- **`blockType` and `codeLanguage` are `<Select>`s**, because each is one question with one answer — never four heading buttons of which only one can win. `codeLanguage` is the one tool that is genuinely unavailable most of the time: outside a code block there is no node to write the attribute onto, so it renders greyed rather than inert. `blockType` offers **three heading levels, not six**: StarterKit allows six, but a document with six heading ranks is an outline nobody can hold.
- **`link`, `image` and `table` open a popover**, and only one can be open at a time — the open state is a single `PopoverTool | null`, not three booleans.
- **`table` is ONE tool with two surfaces, and they are two different KINDS of surface.** Outside a table it is an insert grid (rows × columns × header row) in a `<Popover>` anchored to the button; inside one the same button **IS the trigger of a two-level `<DropdownMenu>`** — level 1 names the axis pair (**Insert row or column · Delete row or column · Move row or column · Merge or split cells · Header row or column · Table style**) and level 2 holds that group's ops, with **Delete table** as a top-level destructive row after a separator. The alternative was a dozen conditional toolbar buttons, eleven of them greyed for everyone not currently editing a table. The ops live in ONE table (`table.ts`) and the group level is **derived from it** (`TABLE_MENU_GROUPS` walks `TABLE_OPS`), because the floating strip below renders the same ops and two copies of that list is how the two surfaces come to disagree about which op is available. **Table style is the one group NOT derived from `TABLE_OPS`, and the shape is why**: an op is a verb with an availability and no state — "add a row" is never _on_ — while a style axis has a current answer and exactly one member on at a time, which is a `type: "radio"` cluster. Forcing them into the op table would mean giving every op an `active` it never uses and then deciding per op whether to draw a tick, which is the second derivation from one string §4 forbids. They live in `table-style.ts` (`TABLE_STYLE_AXES`) and each MEMBER owns its own command. What the menu replaced: eleven full-width rows in one scrolling column, whose last two ops sat below the fold — and before that a 2×N grid where the popover's own `max-w-64` left 85px of text box against labels 105–120px wide, so both row buttons read `Add row …` and both column buttons `Add colu…`. An op row is `closeOnClick: false` (a structural op is rarely the only one you want); the delete closes.
  **The button is the menu's TRIGGER and not its anchor, and that is an upstream constraint rather than a preference:** a Base UI menu positioned by `anchor` registers no floating node id (only `Menu.Trigger` writes one), so its first submenu reads as a SIBLING menu and closes the whole thing — measured in Chromium, reason `sibling-open`, identical at `modal={true}`. The same trace explains why the button's tooltip now sits OUTSIDE the button element (`ToolButtonFace`): a `<Tooltip>` wrapped inside our own component swallowed the trigger's props, and the popup opened `aria-expanded="false"` with the same broken submenu.
- **The four align tools are one question**, so exactly one is lit. An unaligned block carries no `text-align` attribute at all (the extension's `defaultAlignment` is `null`, deliberately — defaulting it to `left` would stamp `style="text-align: left"` onto every paragraph in every document), so `alignLeft` reports the unset state and pressing it **unsets** rather than writing `left` in.

#### `codeBlock` — a language, and the highlighting it paints

The `codeLanguage` Select writes the block's own `language` attribute, which round-trips as `<pre><code class="language-ts">` — the convention every renderer already reads. **It also paints.** For a long time it did not: eleven members wrote eleven attributes and rendered identically, which made the control decorative. `CodeBlockLowlight` now colours the block from five semantic roles (`--color-prose-syntax-keyword` · `-string` · `-comment` · `-name` · `-value`, both themes, recolourable in one line the same way a prose colour is).

Four things that follow, and the third is a real limit rather than a detail:

- **`value` is byte-identical.** The paint is a ProseMirror **decoration** — a view-only overlay, the same mechanism find & replace uses — so it never enters the document, the undo history or `onChange`. That is why the sanitizer carries no `hljs-` entry and why every document stored before this existed is unaffected.
- **Nine grammars serve eleven members.** `html` is a highlight.js alias of `xml` and `tsx` of `typescript`; a test asserts every language the Select offers resolves, so the table and the registered set cannot drift. Consequence: `tsx` and `typescript` share one grammar, so a `.tsx` block's JSX highlights as TypeScript expressions.
- **A published page matches it, through one call at publish time.** `RichTextContent` and a bare `<div class="jz-prose">` render stored HTML with no editor view, so on their own they show plain code — a stylesheet cannot highlight, because highlighting means parsing. `highlightRichText(html)` from **`jenosize-ui/rich-text-highlight`** (a server-safe entry, like `rich-text-sanitize`) bakes the spans in, and the output is **byte-identical to what the editor renders**: both walk the same flattened run list from the same lowlight instance, and a test compares a live editor's `<pre>` against the baked string for all eleven languages. Three rules, all measured rather than asserted:
  - **Bake AFTER sanitizing, never before.** The sanitizer allows `class` on `pre`/`code` only, matching `language-*`, so a baked document handed back to it comes out plain. The order is `editor → sanitizeRichText → store → highlightRichText → render`, and baking last is also what keeps that allowlist as narrow as it is — widening it to accept `hljs-*` would be permanent and buys nothing.
  - **Never store the baked output back.** It is derived, and it is not a value: ProseMirror's document parser drops a whitespace-only text node between element siblings, so feeding baked HTML back through `value` loses every line break (`preserveWhitespace: "full"` does not rescue it). A **paste** is a different code path and is fine — prosemirror-view handles `<pre>` specially, verified in Chromium.
  - **It is idempotent and conservative.** Running it twice changes nothing, and it leaves alone anything it does not fully understand: a block with no language, a language outside the union (`language-go`), and any block already carrying `hljs-` spans.
- **`plain` and an unknown language paint nothing, on purpose.** The upstream plugin falls back to auto-detection whenever a language is absent or unregistered, which would guess at a block the author explicitly left plain and at a foreign `language-go` one. That fallback is refused outright. A `language-go` document still reads as `Plain text` in the Select and **keeps its attribute untouched** — rewriting it to match the control would edit the caller's document to suit our chrome.

#### `taskList` — the checked state, and what it does outside an editor

**A tick is CONTENT.** The state is `data-checked="true|false"` on the `<li data-type="taskItem">`, so it
rides inside `value` like any other markup: ticking a box fires `onChange`, the sanitizer keeps the
attribute (`li: ["data-checked", "data-type"]`), and paste cleanup keeps every `data-*` for the same
reason. There is no second channel and nothing to persist separately.

**Outside an editable document the box takes no pointer.** This is not free and it is not upstream's
doing: at the pinned `@tiptap/extension-list` 3.30.1 `TaskItem` never sets `checkbox.disabled` — its
node view only REVERTS the box on `change` when the editor is not editable. That leaves
`<RichTextEditor readOnly>` flickering, and it leaves `<RichTextContent>` — `dangerouslySetInnerHTML`
with no JavaScript at all, which is the path a published page takes — with nothing to revert with: the
box would stick ticked while `data-checked` stayed put, so the strikethrough would not follow and the
checklist would lie. So `jz-prose` holds the box inert by DEFAULT and lets the editable document opt
back in, keyed on the `contenteditable="true"` ProseMirror writes onto the node inside the wrapper.
A renderer has no such node, which is why the rule is written that way round rather than as
"not editable" — it has to cover `<RichTextContent>` and a hand-written `<div class="jz-prose">` too.
The switch sits on the **`<label>`**, not on the `<input>`: a label activates the control it wraps, so
a click anywhere on it ticks the box and stopping pointer events at the input alone changes nothing.

**Two gaps it does not close, stated rather than hidden.** `pointer-events` stops mouse and touch, not
`Tab`＋`Space` — and in the static render there is still nothing to revert that, so a keyboard user can
desync the box from its own strikethrough. And the checkbox has **no accessible name** there: upstream's
static `renderHTML` emits an empty `<span>` inside the `<label>`, and only the live node view fills it
in. Both need an ATTRIBUTE on the element — `sanitizeRichText` injecting `disabled` / `aria-label` on
write, or a NodeView — so neither is reachable from the paint layer, and neither is shipped. The
consequence for coverage is deliberate: `RichTextContent.test.tsx` runs no axe assertion over a task
list, because it would fail on that unnamed input rather than on anything this component controls.

#### `image` — URL and alt text

A URL field, an alt field and an optional **Link to** field. Opened on a picture that already exists it **updates** that node rather than replacing it, so correcting an alt text or adding a link keeps the size and alignment the picture already had. **No upload path yet**: the library already owns an upload layer (`useUploads` / `<Dropzone>`), and progress there is client-side (100% is not acceptance), so it lands as a phase of its own rather than a field here. Base64 sources are refused by the schema — a pasted screenshot would otherwise inline a megabyte of data URL into `value`, which `onChange` then re-emits on every keystroke. `alt=""` is passed through as written: an empty alt is a claim (decorative), while a missing one is an unanswered question that assistive tech fills in by reading the file name out loud.

#### An image is always its own block — and what that costs

`inline: false`, always. The reason is the layout vocabulary below, not the caret: `data-width` is a percentage of the **column** and `data-align` is `margin-inline`, and an inline image has no equivalent of either — its alignment is its paragraph's `text-align` and its width is relative to nothing in particular. Supporting both would mean a second, incompatible vocabulary for the same node. The gapcursor above and below a picture is a **consequence** of that choice; an inline image would need no gapcursor at all.

Three measured costs, all pinned by tests rather than asserted here:

| You write                             | You get                                                               |
| ------------------------------------- | --------------------------------------------------------------------- |
| `<p>before <img> after</p>`           | `<p>before</p><img><p> after</p>` — one sentence becomes three blocks |
| `<p><img></p>` (what most CMSes emit) | `<p></p><img>` — an empty paragraph is left behind                    |
| `<a href><img></a>`                   | **the link is kept** — see below; it used to be dropped               |

The first two are accepted. The third was not a trade-off but a hole, and it is closed.

#### A linked picture

A picture cannot carry the `link` **mark** — marks live on inline content and a block node has none — so `<a href="…"><img></a>` used to parse down to a bare `<img>` with the destination gone, silently and with no trace in `value`. A banner that links, a logo that links, a thumbnail that opens an article: all ordinary, all previously unrepresentable.

The destination is therefore an **attribute on the image node**, set from the popover's `Link to` field and rendered as a wrapping anchor:

```html
<a href="https://example.com" rel="noopener noreferrer nofollow"><img src="…" alt="…" data-width="50" /></a>
```

Three things it does deliberately. `rel` is **forced**, never stored — the same posture the link mark takes and the sanitizer takes again on write, because the value in an inbound document is whatever some other tool wrote and a missing `rel` leaks the referrer. There is no `target`, so a linked picture opens in the same tab, which is the answer our links already give. And the scheme is **allowlisted** to `http` · `https` · `mailto` · `tel`: the link mark gets that from Tiptap's own `protocols` option, but this node renders its own anchor and has no such layer, so without it a `javascript:` destination would be a live anchor around a picture — stored XSS that survives until someone happens to run `sanitizeRichText`. A refused destination inserts the picture **without** a link rather than failing the insert.

In `jz-prose` an anchor whose only child is an image wears no underline: the link rule is written for a run of text, and with no text baseline the underline paints a brand-coloured bar across the bottom edge of the photograph.

#### Image layout — alignment and width

Select a picture and two things appear: a **strip** above it with the three alignments, and a **grip** on whichever edge is free to move. Both are unconditional — they are not behind a prop and not behind `bubbleToolbar`, because alignment would otherwise be unreachable in a `toolbar="none"` editor, which is the embedded case this component exists for. `readOnly` and `disabled` suppress both.

**The two attributes, and why neither is an inline style.**

| Attribute    | Values                              | Absent means                                      |
| ------------ | ----------------------------------- | ------------------------------------------------- |
| `data-align` | `center` · `right`                  | left — what an unaligned block already renders as |
| `data-width` | `20`, `25`, `30` … `100` (17 steps) | the image's own size, capped at the column        |

Both defaults are **absence**, so a document authored before this existed comes out byte-identical. And `data-width="100"` is a real value rather than the default: no attribute is the picture's natural size, while `100` forces the column and so upscales a small one.

A stored `style="width:…"` would be the obvious implementation and it is the wrong one twice over. `sanitizeRichText` allows `style` on a closed list of tags and, on each, a closed list of PROPERTIES — `text-align` on the blocks, `width` on a `col`, the four `--jz-*` colour properties on `span`/`mark`, and nothing else — so an inline width round-trips inside the editor and **vanishes the first time the document is sanitized on write**, a failure that looks correct until it is stored. And a real inline property beats every rule in the stylesheet, which is the same objection that keeps a raw `color:` out of the colour marks (their literal rides a custom property that `jz-prose` reads, so the declaration stays ours). A closed attribute set inverts it: the stylesheet stays the only place the value is interpreted, so `@utility jz-prose` paints a stored document with **zero JavaScript**.

That is also why the width **snaps** rather than being continuous. CSS cannot read a `data-*` value into a length, so an arbitrary percentage would force the inline style back in; the 5% step is what turns the vocabulary into seventeen rules a stylesheet can enumerate. `max-width: 100%` still caps every one of them, so a resized picture stays responsive in a narrow column without a media query.

**The 20% floor is per-picture, not global.** It says "20% of the column is the smallest size worth choosing", which is right for a photograph and wrong as a hard limit — a picture can already be narrower on its own. An 80×80 icon is 10% of a 796px column, and a fixed floor did not merely refuse to shrink it, it **doubled it on the first pixel of a drag** and offered no way back. So the floor is whichever is smaller: the picture's own width, or 20%. A small image can be grown and returned; it can never be ballooned by grabbing its grip.

The other half of that rule lives in one place: **a width below the smallest painted step is stored as absence, not as a number.** The stylesheet has no rule under `20`, so such a value would paint nothing and fall back to the natural size anyway — writing it would only be a lie in the document. That is also what makes **reset** reachable: drag a small picture back down to its own size, or press `Shift`+← at its floor, and the attribute is removed rather than pinned.

A stored `data-width` is therefore always a member of the table, or absent. There is no third state.

**Alignment reuses the four align tools rather than adding three more.** An image is not in `TextAlign`'s `types` and cannot be — `text-align` on an `<img>` positions nothing, because the image _is_ the block — so it carries its own attribute. But it is the same question, so it gets the same buttons: with a picture selected they write `data-align`, and with a caret in text they write `text-align` exactly as before. `alignJustify` is greyed over a picture, which has no lines to justify.

**Resizing has a keyboard path, and the grips are not it.** `Shift`+← / `Shift`+→ step the selected picture by one 5% stop and announce the result. The grips themselves are `aria-hidden` and take **no tab stop** — a focusable handle per image would put two extra stops between every two paragraphs, which is the same call the calendar makes about its event edges. A drag writes the document **once**, on release: a transaction per pointer-move would re-emit the whole document through `onChange` at pointer frequency and leave one undo entry per frame.

**A foreign document's `width` and `height` are dropped**, not converted. Tiptap's own image node declares both as raw presentational attributes; this component undeclares them, because a pixel count means nothing without the column it was measured in — and that column belongs to the site rendering the document, not to the one that produced it. Keeping them would also mean the editor and `RichTextContent` disagreeing about the same file, since the sanitizer strips them on write.

#### `pasteImageUrl` — pasting a URL that points at an image

Pasting the address of an image inserts the **picture**, not a link. `pasteImageUrl="link"` keeps the anchor a paste has always produced, which is what you want when the document is linking _to_ an image file.

**How it decides, and why the second half exists.** A URL whose path ends `.png` · `.jpg` · `.jpeg` · `.gif` · `.webp` · `.avif` · `.svg` is an image immediately, with no network call. Any other `http(s)` URL is pasted as a link and then **loaded** to find out, and replaced only if it really is one. That second tier is not defensive engineering — it is the majority case:

```
https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQWcByVuh6…&s
```

That is what **Copy image address** gives you on Google Images, and it is the shape of every signed S3 link and most CDN transforms. The path is `/images`, there is no extension, and nothing in the string proves it is an image — only the network knows. The cost is a request per pasted URL, so it is stated plainly: it is sent with `referrerPolicy="no-referrer"` (a probe never says which page you pasted into), memoised per editor (a URL pasted twice is asked about once), and `pasteImageUrl="link"` sends none at all.

**Four things it deliberately does not do.** It never fires when the paste **replaces a selection** — that is "link this text", and an image would destroy the words you chose. It does not touch a paste that already carries HTML: `Copy image` puts an `<img>` on the clipboard and the schema has always turned that into a picture on its own, so only the plain-text address was ever broken. The late replacement **moves neither the caret nor the scroll position** — by the time it lands you have been typing somewhere else, and it announces itself through a live region instead. And a link you edited or deleted while the answer was in flight is left alone.

**One ⌘Z gives you the link back.** Pasting an image URL is a _transformation_, so it undoes in two stages — the transformation first, the content second, exactly as typing `# ` makes a heading and one undo returns the literal `# ` rather than deleting it:

```
paste an image URL  →  the image
⌘Z                  →  the link      ← what you pasted
⌘Z again            →  nothing
```

That single gesture is the answer to three separate questions, which is why there is no fourth mechanism for any of them: _"I wanted a link here, not a picture"_, _"that `.png` was not really an image"_ (the instant tier reads the string, so a dead or misnamed URL does insert a broken picture — visibly, and undoably), and _"the probe guessed wrong"_. Nothing self-heals and nothing is re-checked behind your back; you get the reversal and you decide. Both paths behave identically here, which needs `closeHistory` in `engine.ts` — without it the two transactions merge inside prosemirror-history's 500 ms grouping window and one undo deletes the URL outright.

Alt text differs between the two paths, deliberately. The instant path inserts `alt=""` and **opens the image popover on the new node** with the alt field focused, so describing it is one keystroke and Esc leaves the picture in place. The probed path cannot do that — a popover opening a few hundred milliseconds after you moved on is an interruption, not a convenience — so it only announces. A pasted **image file or screenshot** is not supported at all and says so with a dev warning rather than vanishing: base64 sources are refused by the schema, and the real answer is the upload phase.

### The Tier 3 surfaces — reaching a tool without the toolbar

Three surfaces that change how a command is **reached**, never what commands exist. All three read from the same tables the toolbar renders from, so nothing here is a second list.

#### `slashMenu` — the insert menu at the caret

Typing `/` at the **start of a word** opens a filtered list of block conversions and insertions: ↑/↓ moves, Enter (or Tab) chooses, Escape dismisses, and typing filters — the query is typed into the document, not into a field of ours.

Its membership is declared **by the tool**: a member of `TOOL_REGISTRY` (or of the block-type table) carries a `slash` entry with search aliases, and a tool without one — `bold`, `undo`, `alignRight` — never appears. That is why a tool added in a later phase joins the menu for free, and it is also the rule for _what belongs there_: a formatting mark at an empty caret formats nothing.

Four rules keep it out of the way of ordinary prose, and each is a test rather than a hope:

- **A `/` mid-word is punctuation** — `and/or`, `https://x`, `/usr/local` open nothing. The slash has to start the token.
- **A query that matches nothing CLOSES the menu**, rather than sitting over the document saying "no results". Typing a date or a path should not require pressing Escape.
- **Never inside a code block**, and never past 24 characters of query.
- **Never mid-composition** — guarded on `view.composing`, the same rule `sync.ts` uses for writes, because an IME buffer holds characters the user has not committed and Enter belongs to the input method.

Dismissing with Escape is remembered **per `/`**, not globally: keep typing and this menu stays shut, but the next `/` is a new question.

#### `bubbleToolbar` — the strip over a selection

Opt-in, and it takes the same union `toolbar` does. It appears while a selection **contains text** and the editor has focus — so not over a selected image, and not after you have clicked away (ProseMirror keeps its selection through a blur; "there is a selection" is not "the user is working here").

A picture gets its **own** strip instead — see [Image layout](#image-layout--alignment-and-width). This one still stays away from it: most of its buttons are inert over a node with no text, and the image strip's contents are fixed rather than taken from `bubbleToolbar`, because "which buttons apply to a picture" is not a preference a caller expresses.

It renders the **same** strip component as the band, with `surface="bubble"` — no second button recipe, no second set of ARIA semantics. What differs is only the seam (none — the popover's edge is the boundary), the wrap (none — the surface is `w-max`) and the gutter (the popover's).

A tool that opens a popover (`link`, `image`, `table`) is anchored **to the selection, not to the button** when it is pressed from this strip. That is measured, not defensive: pressing the button blurs the editor, which closes the strip, so a button anchor is already detached when Base UI measures it — and a detached element's rect is all zeros, which parks the popover in the top-left corner of the viewport at full opacity.

#### Link actions — the strip over a link

Put the caret in a link and a strip appears below it: the **destination**, then **Open link** · **Edit link** · **Remove link**. Unconditional, on the same terms as [Image layout](#image-layout--alignment-and-width) — not behind a prop, not behind `bubbleToolbar`, suppressed by `readOnly` and `disabled`.

It exists because a link was the one thing you could create here and then not reach. The bubble strip bails on a **collapsed** selection, and the link popover only opens on demand from a toolbar button — so fixing a typo in a URL meant first selecting the link text, which is the step nobody thinks to take. The two strips cannot collide by construction: that one needs a selection, this one needs none.

Three details worth knowing:

- **It hangs from the whole link, not the caret**, so it holds still while you arrow through the word it is describing. A range anchor also has nothing to detach — _Remove link_ destroys the very mark the surface is about, and an element anchor pointing at the vanished `<a>` would measure all zeros and park the exit animation in the corner of the viewport.
- **A caret at the seam _after_ a link is outside it.** Tiptap's Link mark is non-inclusive, so typing there does not extend the link; a strip claiming otherwise would be describing the wrong run. A caret at the end of a paragraph that _ends_ in a link is inside it, because there is no next run to belong to instead.
- **_Open_ is a real `<a target="_blank">`** — through the same `useLinkElement` layer every other href in the library goes through, which for a new tab is a plain anchor by that layer's own rule. A `window.open` handler would lose middle-click, "open in new window" and "copy link address", all of which someone reaching for this strip plausibly wants.

Its three controls are not `RichTextTool` members — _Open link_ on a band toolbar would be a button that is dead on every document — so they cannot come from the registry, and the strip is not a `ToolbarView`. It still imports the band's own button recipe rather than re-spelling it.

#### Table controls — the strip under a table

Put the caret in any cell and a strip appears **below** the table with **six group triggers plus one button**: Insert row or column · Delete row or column · Move row or column · Merge or split cells · Header row or column · Table style, each opening that group's members as a menu, then a separator and **Delete table**. Unconditional, on the same terms as the image and link strips — not behind a prop, not behind `bubbleToolbar`, suppressed by `readOnly` and `disabled`.

It exists for the same reason the link strip does. `table` is a member of the `full` preset only, so with `toolbar="none"` — the embedded/CMS case this component is built for — a table was something you could **insert** (`/table`) and then never edit: there was no affordance on or near it at all.

Four details worth knowing:

- **Below the table, never above it, and that is a collision rule.** The bubble strip floats above a text selection, and a text selection inside a cell is an ordinary thing to have — two surfaces anchored above the same region would sit on top of each other. Below the table they cannot meet, and the row being edited stays uncovered.
- **It hangs from the table's own box** (`createNodeAnchor`), not from the selection. A caret inside a cell is a zero-width point in the middle of the grid, so a range anchor would park the strip there.
- **It is seven controls, not twenty-five, because the ops are grouped.** It shipped flat and icon-only: eleven marks in a wrapping row, of which the four `between-*` insert glyphs are distinguishable from each other but never at a glance, and the two deletes wore the row and column glyphs in the error role because Lucide ships no delete-row mark at all. A group trigger carries the group's glyph plus a caret, and its ops arrive as a menu with names on them — the rows-or-columns question answered once before the four-way one. Delete table keeps its own button: a submenu of one would put a hover delay in front of the most final action here. The delete group's trigger is still red, and that is **derived** — every op behind it is destructive.
- **A group menu taking focus must not close the strip.** The strip is open while the editor is focused, and a menu popup moves DOM focus into itself: without a second reason to stay open, opening a group would blur the editor, close the strip, unmount the trigger and close the menu with it — one click, nothing on screen. The open group is one piece of state (`null` = neither), so two menus can never be open at once.

`toggleHeaderCell` is deliberately **not** offered, unlike the row and column toggles. It flips a single cell, so it produces a `<th>` in the middle of a body row — a shape `jz-prose` paints, no reader of the stored HTML expects, and no other affordance here can produce.

Its controls are not `RichTextTool` members either — a table's fifteen ops and nine style members in the public tool union would put two dozen permanently-greyed buttons within reach of every band toolbar, which is the arrangement `table`-as-one-tool exists to avoid. They come from the same `table.ts` op list the band menu renders (through the one item builder in `TableMenu.tsx`), and the triggers wear the band's own button recipe.

#### Table style — treatment, cell fill, vertical alignment, column width

Four axes under one **Table style** group, on both surfaces. Everything else a table can do changes its
SHAPE; these change how it looks, and nothing here moves a character of content.

| Axis                   | Members                                    | Stored as                                                       | Resting state         |
| ---------------------- | ------------------------------------------ | --------------------------------------------------------------- | --------------------- |
| **Table**              | `grid` · `striped` · `plain`               | `data-treatment` on `<table>`                                   | `grid` — no attribute |
| **Vertical alignment** | `top` · `middle` · `bottom`                | `data-valign` on `<th>`/`<td>`                                  | `top` — no attribute  |
| **Column width**       | `auto` · `narrow` (120px) · `wide` (320px) | prosemirror-tables' own `colwidth`                              | `auto` — no attribute |
| **Cell fill**          | the whole colour surface                   | `class="jz-cell jz-cell--<name>"`, or `--jz-cell` for a literal | none — no class       |

**Absence is the resting state on every one of them**, which is what leaves every table in every
existing document byte-identical: a stamped `data-treatment="grid"` on every table would move every
stored `value` and every pixel baseline for no visible change. `grid` still has a real NAME rather
than being an unspellable default (§4), so a reader can choose it back deliberately.

**A cell fill is not a new vocabulary.** It is a `ProseColorValue` written through `color.ts`'s own
serializer — the same storage a coloured run and a coloured rule use — so it gets the palette, the
`colors` prop, the `CSS_COLOR` grammar and the dark-awareness of a NAME for free. It opens the **same
`<ColorPopover>`** the text and highlight tools open, sharing the one session list of custom colours
that lives on `RichTextEditor`: a colour mixed for text is one click away for a cell. Unlike a rule it
keeps **gradients** — a rule's `background-image` is where its texture lives, and a cell has no
texture competing for the channel.

It paints from the `--color-prose-*-**mark**` roles, not the plain ones, and that is a contrast fact
rather than a preference: a fill sits behind body text exactly as a `<mark>` does, and the wash half of
the palette is the half already tuned to keep `text-primary` legible on it in both themes. A site
adding a ninth colour therefore writes a third line beside the two `color.ts` documents:

```css
.jz-prose .jz-cell--teal {
  --jz-cell: var(--color-prose-teal-mark);
}
```

**Two capabilities refuse a table that carries a merged cell** — column width, and the two move ops.
Both need to know which COLUMN a cell is in, and with a `colspan`/`rowspan` in play a cell's index
within its row is not its column index; prosemirror-tables answers that with a `TableMap`, which lives
behind the `engine.ts` import boundary. Guessing would silently widen the wrong column, so the rows
grey out instead — the same posture `tableShape` takes about the two deletes `editor.can()` lies
about.

**Move row / move column is hand-written**, because `@tiptap/extension-table` ships no command for it:
add, delete, merge, split and the header toggles are all one call, and changing the ORDER of what is
already there is not offered at all. It is one `replaceWith` of the rebuilt table (one undo step, not
two) plus an explicit `TextSelection.near` — a whole-node replace maps every position inside it to the
same place, so without that the caret would stay where it LOOKED while its row travelled.

**A column width is written to every cell in the column, in every row.** `createColGroup` builds the
`<colgroup>` from the FIRST row only, so a `colwidth` on the caret's own cell changes nothing unless
the caret happens to be in row 1 — a tool that works on the top row and silently no-ops everywhere
else.

##### The node view that swallowed the attribute

`TableKit` is configured `resizable: false`, and that does **not** mean "no node view":
`Table.addNodeView()` bails only on `isResizable || !View`, and `View` defaults to `TableView` — so
turning resizing off _installs_ one. That class writes the node's attributes onto the `<table>` in its
**constructor only**, and its `update(node)` re-runs `updateColumns` and returns `true` for any node of
the same type. An attribute change therefore lands in the document and never reaches the DOM: measured
against the real page, a treatment toggle left `editor.getHTML()` reading `plain` while the rendered
`<table>` still said `striped`, permanently, with nothing thrown and every gate green.

`ProseTableView` (`table-style.ts`) is the correction and it is one line — decline the in-place update
when the table's own markup changed (`node.sameMarkup`) and let ProseMirror rebuild; hand everything
else to upstream. `View: null` was the other candidate and trades one defect for another: it drops the
node view, so attributes re-render and the `<colgroup>` — built once by `renderHTML`, outside the
table's contentDOM — stops tracking `colwidth`, and a column-width change paints nothing.

#### Selecting — the caret's cell, a range, and the grips

Three affordances, and they answer three different questions a table asks that a paragraph does not.

**The caret's cell wears a 1px brand outline.** Every table op is relative to it — _Add row above_ means above THAT row, _Delete column_ deletes THAT one — and before this it had no mark at all, so the menu that runs them pointed at a cell the user could only infer from a blinking caret. Two details are load-bearing. It is an **`outline` pulled back onto the cell's own hairline** (`-outline-offset-1`), not a `ring`: a ring is a `box-shadow`, which can only sit inside or outside the border box, so it painted a 2px bar with the table's grey line still drawn beside it — two borders arguing rather than one cell marked. And it **waits for the view's first focus**, because a fresh editor has a selection before anyone touches it: a document that opens with a table used to ring cell 1,1 on load. It is not gated on live focus — every surface that acts on that cell takes focus to do it (the op menu is a `role="menu"`), so a "focused right now" rule would hide the mark exactly while you are choosing the op.

**A selected rectangle wears one 1px ring around the whole range**, plus a whisper of `bg-selected` inside it — and the ring is the caret cell's trick applied per side: there is no per-side `outline`, so the equivalent is an overlay whose box is EXPANDED by 1px (`-inset-px`) carrying a border only on the sides that are on the range's edge, which puts the line on the table's own hairline rather than beside it. Two layers per cell, because the wash and the ring want opposite boxes: the wash stays at `inset-0`, since two expanded washes overlap by 1px and a translucent wash counted twice would draw the interior grid in the very colour this design removes. Both artefacts of the first version were visible only at zoom — a 2px bar running alongside the grey hairline, and rails INTERRUPTED by a notch at every row boundary. `prosemirror-tables` marks every cell of a `CellSelection` with one flat class, which is enough for a wash and not enough for an outline — a ring drawn per cell draws the interior grid lines too and reads as N boxes rather than one range. So `table-selection.ts` publishes which SIDE of the rectangle each cell is on and the four arms meet as one box. The wash used to be `bg-brand-solid/25`, and both it and the `/10` that followed were the same mistake at two strengths: a brand sheet over a cell whose FILL the author chose shifts that colour's hue (measured: a red cell went `#fef2f2` → `#f1e2ef`). A neutral wash cannot — it moves lightness only, and `bg-selected` is the library's own selected role rather than an alpha spelled at the call site, which is what makes the pair gateable: `check-contrast.mjs` now measures the ring against the wash it encloses (4.67 light / 3.48 dark, where `focus-ring` measured 2.91 and would have failed §1.4.11's 3:1).

**Row and column grips.** A bar per column along the table's top edge, one per row down its left, and a corner that takes every cell — Google Docs' affordance. Before them a whole band could only be selected by dragging across every cell in it, a gesture that gets harder the bigger the band is and that nothing advertises. They appear with the caret (the same trigger as the strip), they are real buttons with names (_Select column 2_), and each reports `aria-pressed` when its band IS the selection — which is only when the selection covers the WHOLE of it, because a grip that lit up for a partial rectangle would claim a state the ops cannot see.

Two facts worth knowing about them:

- **The geometry is the DOM's and the grid is the MAP's.** How wide column 3 is, is rendered; WHICH cells it contains is a document fact, because a merged cell is one `<td>` covering two columns. So bars are measured off `HTMLTableElement` and the selection is built by the engine's own `CellSelection.colSelection` / `.rowSelection` — which also means a band containing a merged cell **widens** to a true rectangle. Assembling the rectangle ourselves with `cellsInRect` produced the other answer and it was wrong in the way that matters: that helper answers cells whose top-left corner is inside the rect, so asking for column 1 of a table whose first row spans both columns skipped the wide cell entirely.
- **The table element is re-resolved on every measure, never captured.** A table here is rendered by a node view, and a node view may replace its own DOM — after which a captured reference is detached and every rect reads zero. That shipped for one build: every bar rendered at `left: -339px; width: 0`, i.e. the negative of the shell's own offset.

#### Divider options — the strip under a horizontal rule

Select a divider — click it, or arrow onto it — and a strip appears **below** it with everything a rule has: **Solid · Dashed · Dotted**, a **Thick** toggle, and **Divider colour**. Unconditional, on the same terms as the image, link and table strips — not behind a prop, not behind `bubbleToolbar`, suppressed by `readOnly` and `disabled`.

It exists because a rule was the last object here with state worth setting and nowhere to set it. It can be inserted three ways (the band's Divider button, `/divider`, and typing `---`), and after that the only thing that had ever happened to a selected one was a colour change to say it was selected: `bubbleToolbar` bails on a node selection, so no surface could reach it.

Four details worth knowing:

- **The vocabulary is the library's, not the editor's.** `Solid` · `Dashed` · `Dotted` are `src/lib/rule.ts`'s three textures — the same words a `<Separator>`, a `Card` divider and a `ProgressSteps` connector use. A divider authored in a document and one placed in a layout are the same paint, deliberately.
- **The texture buttons wear the real paint, not a glyph.** Lucide ships no dashed-rule or dotted-rule mark, and the nearest candidates would be a guess the reader has to decode — so each button face is the rule it produces, drawn by the shared paint at the geometry that texture requires.
- **Below the rule, never above it**, for the collision reason the table strip records: the bubble strip floats above a text selection, and the paragraph above a divider is ordinary text.
- **The three textures are a radio group; the weight is a toggle.** Every texture has its own button, so `Solid` is reachable without a toggle-back. The weight axis has exactly two steps, so the resting one needs no button of its own.

Its controls are not `RichTextTool` members, for the reason the link and table strips give: five divider ops in the public tool union would put five permanently-greyed buttons within reach of every band toolbar.

#### Divider colour

A rule takes a colour from **the same palette a coloured run does** — the `colors` names, plus a custom literal where `customColors` allows one. There is no separate prop and no separate list: a named rule stores `class="jz-color jz-color--blue"` and `jz-prose` hands that name to the rule paint, so it repaints for dark exactly as coloured text does.

**A gradient is refused**, and that is structural rather than a policy choice: a gradient paints through `background-image`, which on a rule is where the _texture_ lives. One element cannot carry both. The surface therefore offers the solid half of whatever `customColors` allows, and a stored gradient is dropped by the schema on the way in and by `sanitizeRichText` on the way out — two boundaries, because a document reaches `<RichTextContent>` without ever passing through the editor.

#### Divider layout — texture and weight

Two attributes, both closed sets, both `data-*` rather than an inline style — the same argument [Image layout](#image-layout--alignment-and-width) makes, and for the same reason: `style` on an `<hr>` is stripped on write, so it would round-trip inside the editor and vanish the first time the document is stored.

| Attribute      | Members          | Absent means              |
| -------------- | ---------------- | ------------------------- |
| `data-texture` | `dashed` · `dot` | `line` — a solid rule     |
| `data-weight`  | `thick`          | `hairline` — the 1px rule |

**Absence is the resting state for both**, which is what leaves every document written before this feature byte-identical: a `data-texture="line"` stamped onto every rule would move every stored `value`. An out-of-set value from another authoring tool is normalised away on parse rather than round-tripped, because the stylesheet enumerates the members and anything else would paint nothing.

The stored HTML is therefore ordinary and self-describing:

```html
<hr data-texture="dot" data-weight="thick" class="jz-color jz-color--blue" />
```

…and `jz-prose` paints it with no JavaScript at all.

#### `markdownInput` — shortcuts as you type

`# `, `## `, `- `, `1. `, `> `, ` ``` `, `---`, `**bold**`, `*italic*`, `` `code` ``. Every rule ships with the extension that owns the node or mark it produces, so this is a switch rather than a feature.

**It is read when the editor is created.** The rules are compiled into the document's plugin list at construction, and rebuilding that under a live document would mean recreating the editor and discarding its undo history — so flipping the prop afterwards warns in dev rather than doing nothing quietly. Set it before mount, or remount with a new `key`. Paste is a separate mechanism and is unaffected either way.

Input rules are also **composition-safe by construction**: ProseMirror does not deliver text input mid-composition, and the rules run once on `compositionend`, which is how an IME user gets them at all.

#### `mentions` — the `@` menu

`mentions` is a **function**, and its presence is the whole switch: supply it and `@` becomes a trigger, omit it and `@` is a character. There is no `showMentions` boolean beside it, because a boolean could express "on, with nothing to show" — a state the type would have invented.

```tsx
<RichTextEditor
  label="Comment"
  mentions={async (query) => {
    const people = await fetch(`/api/people?q=${encodeURIComponent(query)}`).then((r) => r.json());
    return people.map((p) => ({ id: p.id, label: p.name, hint: p.handle, leading: <Avatar size="xxs" src={p.avatar} alt="" /> }));
  }}
/>
```

**The wire is yours, the state is ours.** We own the query, the pending flag, the out-of-order-response guard and the surface. You own the request — which is why there is **no built-in debounce**: an in-memory directory should answer on every keystroke, and a networked one should be debounced where you can also cache, abort and retry it.

`hint` and `leading` are menu-only. What reaches the document is `id` and `label`, as `<span data-mention data-mention-id data-mention-label>@Name</span>` — an inline **atom**, so the name cannot be edited into something the id no longer matches, and the `@` is in the text itself so a document read without our stylesheet still says who was mentioned. **A stored mention parses back with no `mentions` function at all**: the node is always in the schema, so a read-only view of a document containing one renders it correctly.

#### `findReplace` — ⌘F inside the editor

Off by default, because turning it on takes the browser's own find shortcut — something a caller opts into rather than something a component does on their behalf. Enabled, ⌘F / Ctrl+F **inside the editor's box** opens a band with find, replace, ↑/↓, Replace and Replace all; Enter walks the matches, Shift+Enter walks back, Escape closes and hands focus to the document.

**Searching never edits.** Matches are a ProseMirror **decoration**, so a search leaves `value` byte-identical, adds nothing to the undo stack and fires no `onChange`. Replace all is **one** undo step, not one per match.

Matching is per text block, so a word split by a mark (`wo<strong>rd</strong>`) is still found. Deliberately not offered: regular expressions, whole-word matching, and matching across a block boundary — the last cannot be replaced without inventing structure.

#### `dragHandle` — reordering blocks

A grip appears in the gutter beside the block under the pointer and drags it to a new place. It is a real `<button>` — pressing it selects the block, so the feature is not mouse-only.

Two things to know before turning it on: it **indents the document by a gutter's width** (a grip floating over the text would sit on the first character of every line), and it moves **top-level blocks only** — a grip on a list item would need drop logic that understands list structure, and half of that is worse than none.

**Top-level is a rule about the DROP as well as the pickup, and that is not a simplification.** A stock ProseMirror drop resolves its target depth from the pointer's **X**, and a gutter drag holds the pointer outside the text column for the whole gesture. Measured over a document whose second block was a list containing a nested list: at one fixed `y`, moving the pointer only horizontally produced **three different drop targets** — the gap above the whole list at the far left, a nested slot 60px in, and a different nested slot 200px in — and the leftmost, where a gutter drag actually lives, stayed pinned to "before the list" for the list's whole height. The same X-resolved depth is what let a paragraph dropped over a list **become a list item**, the exact inverse of the rule the pickup already followed. So a handle drag resolves from **`y` alone, always to a gap between two top-level blocks**: one answer per pointer position, and what came out of the top level goes back into it. The indicator is ours for the same reason — the `dragover` is taken in the capture phase, so `dropcursor` cannot paint a second, differently-placed line. Every other drag (a pasted image, a text selection dragged inside the document) is still ProseMirror's and still uses `dropcursor`.

**The grip does not blink between blocks.** `posAtCoords` answers a depth-0 position for a point in the margin between two blocks, so the direct read is `null` there — on a 24px block at a 32px pitch that is one pointer position in four, and running down the gutter made the grip flicker. It falls back to the nearest block, bounded by the first block's top and the last one's bottom, so the empty space below the document still shows nothing.

**What the cursor carries is a card, and what leaves the editor is HTML.** The drag image is the block's own markup on a real surface at the block's own width, not the transparent snapshot of unstyled text a raw element produces; and the payload carries `text/html` beside `text/plain`, so a block dropped into another application arrives with its formatting rather than as a bare line.

#### `count` and `maxLength` — how long the document is

`count` is one prop with four members (`"none"` · `"characters"` · `"words"` · `"both"`) rather than two booleans that could both be off with no name for it. It renders a quiet `role="status"` strip under the document, in the editor's own box, and it is shown in a `readOnly` view too — "how long is this" is a fact about the content, not an editing affordance.

`maxLength` **rejects** the keystroke that would exceed it rather than trimming after the fact, so the caret never jumps and nothing typed disappears. It does **not** imply a counter: a cap can be enforced silently exactly as `<textarea maxlength>` is; pass `count="characters"` to render it as `120 / 500`. Like `markdownInput`, it is read when the editor is created and a later change warns in dev.

#### `pasteCleanup` — Word and Google Docs

On by default. Word and Docs both express ordinary formatting as inline `style` on `<span>`, so the naive fix — delete every `style` — loses every bold, italic, underline and strike in the pasted text. Instead each is converted to the element the schema knows, and only then is the attribute dropped. `text-align` survives (the schema reads it back), as does `data-*` and a code block's `language-*` class.

**The rule that matters most:** a Google Docs copy is wrapped in `<b style="font-weight:normal">`. Strip styles first and that becomes a real `<b>` — the entire pasted document turns bold. The wrapper is unwrapped before anything else runs.

Deliberately not done: collapsing Word's empty paragraphs (an empty paragraph is also something a person typed), and reconstructing Word's `mso-list` paragraphs into real lists (a private numbering format that is worse half-right). This is a cleanup layered on top of the schema, never a sanitizer — inbound safety is the schema's either way.

#### `clearFormat` — what it clears

**A link is formatting here: the text stays, the href goes.** `clearFormat` drops every mark in range (bold, italic, underline, strike, code, **and `link`**) _and_ resets the block to a paragraph — both halves, because a clear that left one behind is the button people press twice and still don't trust. Worth stating because Google Docs and Word both keep hyperlinks through their own "clear formatting"; this one does not.

Two consequences to know:

- **With no selection it clears the whole block the caret sits in**, marks included, and puts the caret back at the same offset. (Without that expansion the press would demote the heading and leave every mark in place — `unsetAllMarks` skips an empty selection, `clearNodes` doesn't.)
- **Selecting the middle of a link splits it**, leaving the two unselected ends linked — which is what a range operation on a mark means, not a bug.

### The view — full screen and the measure

Two props, one job: make a long document readable on a big screen. Neither touches the document — `value` is byte-identical in both modes.

#### `fullscreen` — an overlay, never `requestFullscreen()`

**The platform's Fullscreen API is unusable here, and the reason is structural rather than stylistic.** `element.requestFullscreen()` paints only the DESCENDANTS of the element it was called on. Every surface this component owns is **portalled to `document.body`** — the eight popovers (link · image · table · four colour grids), the three caret menus, the four floating strips, every tooltip. In native fullscreen none of them is inside the fullscreen element, so the entire toolbar becomes buttons that open nothing: `Link` presses and no popover appears, `/` opens a menu you cannot see. Measured constraint, not a guess about one browser.

So full screen is `fixed inset-0` at **`z-40`**, one step below the `z-50` every portalled layer in this library sits at. That gap is load-bearing in the other direction: raise it to `z-50` and stacking falls back to DOM order, which is a link popover painting behind the document it is editing. It also keeps the browser's own chrome — the tab strip, the URL bar, and the ⌘F that `findReplace` may not have taken.

Four things it does, each for a stated reason:

- **The state is the library's; the wire is the caller's.** Omit `fullscreen` and the toolbar tool drives the editor's own state, so the feature works with zero wiring. Pass it and it wins, so the mode can come from a keyboard shortcut, a route, or the caller's own chrome. `onFullscreenChange` fires either way — including for Escape, which is the exit no button reports.
- **Escape leaves it**, through a NATIVE listener on the shell rather than a React `onKeyDown`. React events bubble through the React tree, so a portalled popover's Escape would arrive here too and dismissing a link surface would collapse the editor with it. A DOM listener sees only what is physically in the box, and a portal is not. **`defaultPrevented` is not the guard**, and that is measured rather than sloppy: `EditorView` handles Escape on the contenteditable and prevents it, so the flag is already `true` by the time the shell sees the event — with nothing open, on every press. jsdom does not reproduce that, so the unit test passed and `tests/visual/rte-fullscreen.spec.ts` is what caught it. What arbitrates instead is whether something INSIDE the box owns the key: the find band, or any trigger there with a popup open (`aria-expanded="true"` — the block-type `<Select>`, the table menu). While a search is open, Escape closes the search.
- **The body is locked** while it is covered. The shell leaves the flow when it goes `fixed`, so its own column collapses and the page behind reflows — a wheel gesture over the overlay would scroll a page the user cannot see and land them somewhere else on exit. The previous `overflow` is restored rather than cleared, so an editor inside a host that already locked the body (a Dialog) hands it back unchanged.
- **The edge, the radius and the shadow go.** A ring around the entire viewport is not a focus indicator, and a corner radius flush with four screen edges paints four notches of the page behind.

The tool's glyph flips (Maximize → Minimize) because in full screen the button IS a minimise button; its accessible NAME does not, because `aria-pressed` already carries the state and a control that renames itself on press is one a screen-reader user cannot find twice.

##### Getting out — the part that is an accessibility contract, not a nicety

An overlay covering the whole viewport is only safe if leaving it is guaranteed. Three ways it was not, all found by driving the real thing in a browser rather than by reading the code, and all now closed:

- **A controlled `fullscreen` with no `onFullscreenChange` was a mode with no exit at all.** The tool and Escape both _request_ the change; a prop that keeps answering `true` refuses every one of them, on a page where every other control is now covered. **The type is the fix**: the two props are one union (`{ fullscreen; onFullscreenChange }` | `{ fullscreen?: never; onFullscreenChange? }`), so the third combination does not compile. A dev-warn was the obvious alternative and it is the wrong tool — it is a message in a console nobody has open while a person is stuck. Pinned by `RichTextEditor.test-d.tsx`.
- **Entering from the caller's own button stranded focus outside the box.** The button is covered the instant the overlay opens, the Escape listener was scoped to the shell, and the controlled story's editor is `toolbar="none"` — so there was no tool, no visible trigger, and no key. Two changes: **focus moves into the box on entry** (the editable region, or the shell itself, which carries `tabIndex={-1}` in this mode because a read-only document is `contenteditable="false"` and cannot take focus), and **the Escape listener is on `document`**, so the key works wherever focus ended up. Leaving **puts focus back** where it came from — dropping it on `<body>` restarts a keyboard user at the top of a page they were halfway down.
- **Tab walked out of the overlay into the covered page.** Measured: one press landed on a `<button>` behind it — invisible, un-scrollable-to, still operable. The page behind now goes **`inert`** while it is covered, which removes it from the tab order _and_ from the accessibility tree, which is the honest description of content nobody can see.

Two implementation facts worth keeping, because both were bugs first:

- **The `inert` walk stops below `document.body`.** Base UI mounts every portal as a direct child of `body` (verified — a popover arrives as `<div id="_r_…">` beside `#root`), so a body-level sweep would inert the popovers, menus and tooltips this component opens — the native Fullscreen API's failure, reintroduced by hand. Marking only the branches _inside_ the app root leaves every portal live, whether it was open when the mode was entered or opened afterwards.
- **The `inert` effect is declared before the focus effect**, because React runs cleanups in declaration order and **`focus()` on an inert element is silently refused**. The other way round, leaving full screen restored focus to a control that was still inert and the call did nothing — the user landed on `<body>`. jsdom does not implement that refusal, so the unit test passed; the Playwright spec caught it.

**It is a MODE, not a modal, and nothing announces it beyond the button.** The tool carries `aria-pressed`, so pressing it is announced; entering from elsewhere moves focus into the editable region, which announces the textbox; leaving returns focus to the trigger, which announces it again. A live-region message on top of that would be the same fact said twice.

#### `maxWidth` — the document's measure

A line of text 2,500px wide is not a taste question: the eye loses the start of the next line on the return sweep. `maxWidth={720}` caps the DOCUMENT's column at 720px and centres it; the toolbar, the find band and the count strip stay full-bleed. `720` is a good reading measure at this type scale, `960` leaves tables and code blocks room, and `null` (the default) is uncapped.

**It cannot be `className` and that is why it is a prop.** `className` is layout-only and lands on the FIELD column, so it bounds the whole control — chrome included — and in full screen there is no outer column left to bound. The cap lands on `.ProseMirror` rather than on the scroller around it, because the padding, the drag gutter and the scrollbar belong to the BOX: cap the box and the gutter centres with the text while the scrollbar floats in the middle of the page.

**Open by design.** A length is a genuinely open range, so no union could describe it — which is why it owes a dev-mode warning instead of a silent clamp, the same contract `maxLength` keeps. `maxWidth={4}` warns; it does not quietly become 320.

## Variants

- **`toolbar`** — **`basic`** (bold/italic/underline · lists · link) · `full` (all twenty-seven, in eight groups: text style · marks · scripts · alignment · lists · blocks · insertions · history) · `none` · or an explicit grouped array. `basic` is a strict subset of `full`, so stepping up never loses a tool — and `basic` is deliberately **frozen** as later phases grow `full`, because a preset that grew every phase would eventually put a table button in a comment box. One prop with a `"none"` member rather than `showToolbar` ＋ `toolbarItems`, which could express a contradiction the type would then need a dev-warn to police.
- **`size`** — `sm` · **`md`** · `lg`. Padding `px-3 py-3` / `px-3.5 py-3` / `px-4 py-3` and minimum heights `min-h-20` / `min-h-28` / `min-h-36`. These are `Textarea`'s box steps, not a bar control's, because the editor is a box.
- **`numbering`** — **`decimal`** · `outline`. A native `<ol>` marker only counts its OWN list, so a nested one restarts at `1.` — no `list-style-type` can express `1.1`. `outline` swaps the marker for a CSS counter (`counters()`, which walks the whole nesting chain) drawn as a `::before` in a two-column grid row, so a third-level `1.1.1.` sizes its own gutter instead of colliding with the text. The recipe is `@utility jz-prose-outline` in `theme.css`, because a counter is not a value Tailwind has a utility for.

  Three things it is not: it is **not a document change** (both members paint the same `<ol><li>` tree, so `value`, copy and paste are byte-identical, and a reader that does not ship this CSS shows plain restarting decimals); it is **not per list** (Word can number one list differently from its neighbour — that needs an attribute on the list node, a different feature); and it **cannot honour `<ol start>`**, since a CSS counter cannot read an attribute. Pass `decimal` where a document relies on `start`.

- **`bubbleToolbar`** — the same four spellings as `toolbar`, defaulting to **`none`**. The pairing it exists for is `toolbar="none" bubbleToolbar="basic"`: no band at all, and the tools arrive where the work is. It is opt-in because a strip that appears uninvited over every selection is the behaviour people turn off first in every editor that ships it on.

- **`readOnly`** — an independent boolean, not a variant axis: it is orthogonal to both of the above. It also turns both Tier 3 surfaces off: a read-only document has nothing to insert into and no selection to format.

## States

| State             | Visual                                                                                                 | Token                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| resting           | inset 1px ring, no border underneath                                                                   | `ring-primary`, `bg-primary`, `shadow-xs`               |
| focus-within      | ring widens to 2px and recolours to brand                                                              | `ring-focus-ring`                                       |
| invalid           | error ring; focus ring recolours to the error variant                                                  | `ring-error_subtle`, `ring-focus-ring-error`            |
| disabled          | 50% opacity, `cursor-not-allowed`, non-editable, toolbar removed                                       | opacity only — the ring colour clause stays independent |
| empty             | placeholder text on the first line, `pointer-events-none` so it cannot swallow the caret-placing click | `text-quaternary`                                       |
| toolbar hover     | translucent ghost wash                                                                                 | `bg-ghost-hover`, `text-fg-quaternary_hover`            |
| toolbar active/on | brand wash ＋ brand foreground, with `aria-pressed="true"`                                             | `bg-brand-primary`, `text-fg-brand-secondary`           |
| toolbar disabled  | faded glyph, not focusable-out (Base UI keeps it focusable)                                            | `text-fg-disabled`                                      |
| blurred selection | the selection stays visible while a popover holds focus                                                | `bg-brand-primary` on `.jz-rte-selection`               |
| gap cursor        | a 2px brand bar beside a block node                                                                    | `text-fg-brand-secondary`                               |
| slash row         | resting is transparent; the active row takes the neutral menu highlight                                | `bg-secondary`, `text-secondary_hover`                  |
| slash glyph       | muted, non-text foreground                                                                             | `text-fg-quaternary`                                    |

## Tokens used

- Surfaces — `bg-primary`, `bg-secondary` (the code fill and the table header band), `bg-brand-primary` (the blurred selection), `bg-brand-solid/25` (a table's selected cells — an overlay ABOVE the cell content, so it has to be see-through, and `brand-600` is the one brand role that is the same value in both themes), `bg-ghost-hover`
- Type — `text-primary`, `text-secondary` (quoted text), `text-tertiary` (a completed task), `text-quaternary`, `text-brand-secondary`, `text-brand-secondary_hover`, `caret-text-primary`
- Document edges — `border-secondary` (the blockquote rail, the `<hr>`'s resting colour, every table cell). A selected rule is `outline-focus-ring` at `outline-offset-2`, like a selected image or mention — **not** a recolour, because a rule's colour is now the author's and a selection mark must not sit on the property being edited
- Non-text foreground — `text-fg-quaternary`, `text-fg-quaternary_hover`, `text-fg-disabled`, `text-fg-brand-secondary`, `text-fg-brand-secondary_hover`
- Edges + focus — `ring-primary`, `ring-error_subtle`, `ring-focus-ring`, `ring-focus-ring-error`, `outline-focus-ring`
- Rules — the group separators draw `border-strong` through `<Separator>` / `src/lib/rule.ts`
- Geometry — `rounded-lg` (`CONTROL_RADIUS`), `shadow-xs`

## Accessibility

**From the primitives, for free:** Base UI `Toolbar` gives `role="toolbar"`, roving arrow-key focus, `loopFocus`, and disabled-item semantics that keep a disabled control focusable (so it is discoverable rather than skipped). ProseMirror gives the editing model and the selection.

**What we add:**

- **`role="textbox"` ＋ `aria-multiline="true"` on the editable region, explicitly.** A `contenteditable` div carries no _implicit_ ARIA role, so without the role `aria-required` / `aria-invalid` are **prohibited attributes** — axe flags `aria-allowed-attr` and assistive tech drops them. This was a real axe failure during phase 2, not a precaution.
- An accessible name on the region from `label` / `aria-label` / `aria-labelledby`, because a contenteditable `<div>` cannot be labelled by `<label for>`.
- `aria-pressed` on toggles **only**. Actions (undo, redo, indent, outdent, clear formatting) carry none — `aria-pressed="false"` on an action would claim to be a toggle that is currently off.
- Every toolbar control prevents its own `mousedown` default, so pressing it does not blur the editor and collapse the selection before the command runs.
- The `Selection` extension keeps the selection **visibly** decorated while a popover holds focus, so a keyboard or screen-magnifier user can still see what they are formatting.
- Shortcut hints appear in the **tooltip only**, never folded into `aria-label` — the platform already announces key bindings, so doing both makes every button announce its shortcut twice.
- **The slash menu is the combobox pattern, spelled out.** Focus never leaves the document, so the list is a `role="listbox"` of non-focusable `role="option"` rows and the editable region carries `aria-controls` ＋ `aria-activedescendant` while it is open — both removed on close, because an `aria-controls` pointing at an id that no longer exists is an axe failure and closed is the state this surface spends its life in.
- **A bubble strip is a SECOND `role="toolbar"` on the page, so it gets its own name** ("Selection formatting", translatable). Two regions both called "Text formatting" is a landmark list nobody can navigate. The image strip ("Image layout"), the link strip ("Link actions") and the table strip ("Table controls") follow the same rule, which is why there are five names for five regions.
- **The link strip's destination is text, not a button's name.** A truncated URL read out as the label of _Open link_ would be a name that changes with the viewport, and "what does this button do" and "where does this go" are different questions. So the href is plain text inside the toolbar and the control keeps a stable name.

**Not covered by the pixel gate:** the link popover, the slash menu, the bubble strip and the link strip are all popups, and `test:visual` shoots pages at rest, so no open state appears in any baseline. Their geometry — anchoring, following a scroll, flipping on collision — is verified in the browser instead, and both surfaces additionally get an axe pass while OPEN in the unit tests (the default pass cannot reach them).

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts.** No `RichTextEditor.Toolbar`, no `.Content`, not even internally exported — Tier A · data-first, flat-only.
- **No `useRichText()` hook.** The document lives in the editor and `value`/`onChange` is the whole state channel. An imperative handle is not a `Use*Result` prop, so there is nothing for `state:check` to check — and a hook owning the doc would diverge from every other Field control for no capability gain.
- **No Tiptap vocabulary in the public API.** No `extensions` prop, no `editorProps`, no `Editor` instance handed out. `src/components/rich-text-editor/engine.ts` is the only file in `src/` allowed to name `@tiptap/*` or `prosemirror-*`.
- **No polymorphic `as` prop** — `render`/`useRender` is the house mechanism, and an editor has no meaningful element to swap.
- **No \_un_bounded colours.** The picker's output is narrowed to a hex / `rgb()` / `hsl()` colour or a `linear-`/`radial-`/`conic-gradient()`, on four custom properties, enforced at the schema AND at the sanitizer — a raw `color:`, a `url()` or any other property is refused at both. _(This REPLACES "no arbitrary colours", the 2026-08-14 rule: a full `<ColorPicker>` was requested on 2026-08-16 and the palette became the default half rather than the only one. What survives that reversal is the reason the old rule existed — the paint mechanism stays in `jz-prose`, so a literal is a value fed to our declaration and never a declaration of its own.)_
- **No editor-side sanitization on read.** `<RichTextContent>` does not clean `value`. Sanitizing is a property of the data, not of the paint — cleaned on write it is clean for every reader forever; cleaned on read it is only as safe as the last renderer somebody added, and it costs a parse per request. `sanitizeRichText` is the layer.
- **No `@tiptap/html` schema round-trip in the sanitizer.** It would be the most faithful possible allowlist — literally the schema — but at the pinned 3.30.1 it peer-depends on `happy-dom` (8.58 MB unpacked, itself depending on `ws`). A component library cannot make a full DOM implementation a condition of sanitizing a paragraph, so the allowlist is transcribed from the schema instead and tested against it.
- **No Markdown or ProseMirror-JSON `value`.** Markdown cannot express what Tier 2 ships (colours, highlights, colspan); JSON renders only through the engine's own serializer, which is exactly the lock-in the containment rule exists to prevent.
- **Seamless (required decision — see `docs/seamless-policy.md`): NOT applicable.** `seamless` means "take the box from the host", and it exists for controls that get placed inside another control's slot — a `<Button>` in an `<Input>` add-on, a `<Badge>` in a tab. A rich text editor is a multi-line box that owns a toolbar; it is never an add-on inside another control's bar, so there is no host whose box it could inherit. Its own internal `<Select>` **is** `seamless`, which is the affordance being used correctly one level down.
