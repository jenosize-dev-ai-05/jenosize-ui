import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * The editor's copy. **Every toolbar control's accessible name lives here**, because a toolbar is
 * ~13 icon-only buttons and an icon-only button's name IS its whole announcement — a hard-coded
 * literal there is a component that cannot be translated at all, not a cosmetic slip.
 *
 * Two things deliberately NOT in this table:
 *
 * - **`placeholder`** — it is per-instance CONTENT, so it stays a prop. Same rule as
 *   `emptyMessage`/`label` elsewhere in the library: the table only supplies what a prop DEFAULTS
 *   to, and this one has no default worth having.
 * - **The keyboard shortcut hints** (`⌘B`). They are not copy — the modifier glyph is a platform
 *   fact and the letter comes from Tiptap's own keymap, so a translator overriding them could only
 *   make them wrong. They are composed at the call site from {@link RICH_TEXT_EDITOR_LABELS.shortcut}
 *   plus the registry's own `shortcut` string.
 *
 * Per AGENTS §4, every default here is the exact English the component would otherwise have
 * hard-coded, so adding this table changes no rendered pixel.
 */
export const RICH_TEXT_EDITOR_LABELS = {
  /** The `role="toolbar"` container's accessible name. */
  toolbar: "Text formatting",
  /** The editable region itself, when the caller supplies no `label`/`aria-label`. */
  editor: "Rich text editor",
  /** The bubble strip's own name. **Distinct from {@link RICH_TEXT_EDITOR_LABELS.toolbar} on purpose**:
   *  with a `bubbleToolbar` configured there are two `role="toolbar"` regions on the page, and two of
   *  them answering to "Text formatting" is a landmark list a screen-reader user cannot navigate. */
  bubbleToolbar: "Selection formatting",
  /** The slash menu's `role="listbox"`. It is not "Commands" — the name has to say how it was reached,
   *  because it is the only surface here a user opens by typing a punctuation mark. */
  slashMenu: "Insert block",
  /** The `@` menu's `role="listbox"`. */
  mentionMenu: "Mention someone",
  /** Shown in the `@` menu while the caller's `mentions` function has not answered yet. */
  mentionLoading: "Searching…",
  /** Shown when it answered with nobody. **The one status message that is not optional**: an empty
   *  directory result is an ANSWER, and a surface that closed instead would read as the feature being
   *  broken. The SLASH menu still has no equivalent — there, no rows means the character was prose. */
  mentionEmpty: "No matches",

  /* ------------------------------------------------------------------ marks */
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
  strike: "Strikethrough",
  clearFormat: "Clear formatting",

  /* ------------------------------------------------------------------ blocks */
  /** The block-type `<Select>`'s accessible name. */
  blockType: "Text style",
  paragraph: "Paragraph",
  heading1: "Heading 1",
  heading2: "Heading 2",
  heading3: "Heading 3",
  bulletList: "Bulleted list",
  orderedList: "Numbered list",
  indent: "Increase indent",
  outdent: "Decrease indent",

  /* ------------------------------------------------------------------ link */
  link: "Link",
  /** The popover's own heading, when editing an existing link rather than adding one. */
  editLink: "Edit link",
  /** The URL field's visible label. */
  linkUrl: "URL",
  /** Confirm button in the link popover. */
  linkApply: "Apply",
  /** Removes the mark without touching the text it covered. */
  linkRemove: "Remove link",
  /** Opens the current target in a new tab. */
  linkOpen: "Open link",
  /** The strip that appears over a link the caret is sitting in. **Distinct from every other toolbar
   *  name in this table on purpose**, on the grounds {@link RICH_TEXT_EDITOR_LABELS.bubbleToolbar}
   *  gives: two `role="toolbar"` regions answering to one name is a landmark list nobody can
   *  navigate. "Actions" rather than "Link", which is already the TOOL's name. */
  linkToolbar: "Link actions",

  /* ------------------------------------------------------------------ blocks · Tier 2 */
  blockquote: "Quote",
  hr: "Divider",
  code: "Inline code",
  codeBlock: "Code block",
  /** The code-block language `<Select>`'s accessible name. The language NAMES themselves are not copy
   *  — they are proper nouns, and live in `CODE_LANGUAGES` (see its TSDoc). */
  codeLanguage: "Code language",
  /** The `plain` member's display name — the one language option that IS a word rather than a name. */
  codeLanguagePlain: "Plain text",
  taskList: "Task list",

  /* ------------------------------------------------------------------ alignment */
  alignLeft: "Align left",
  alignCenter: "Align center",
  alignRight: "Align right",
  alignJustify: "Justify",

  /* ------------------------------------------------------------------ scripts */
  superscript: "Superscript",
  subscript: "Subscript",

  /* ------------------------------------------------------------------ colour */
  /** The text-colour tool's accessible name and its popover's heading. */
  textColor: "Text colour",
  /** The highlight tool's. */
  highlight: "Highlight",
  /**
   * The "no colour" chip in each grid, and it is a REMOVE rather than a colour — the only way back
   * without it is Clear formatting, which also takes bold and italic with it.
   *
   * One key for both grids on purpose: a chip that removes a text colour and one that removes a
   * highlight say the same word in every language this could be translated into, and two keys would
   * be two things to keep in step for no gain.
   */
  colorNone: "None",
  /**
   * How a colour chip announces itself — the swatch is a coloured square with no text, so this is
   * its whole accessible name.
   *
   * A `Label<Ctx>` rather than a plain string because the colour's own name is the hole in the
   * sentence, and that name may be the CALLER's (a custom `{ name, label }` slot brings its own
   * label, which arrives here as `ctx.color`). The ctx carries an already-DISPLAY string, never a
   * token or a hue id — formatting is the component's decision and the label only orders words.
   */
  colorSwatch: (ctx: { color: string }) => `Text colour ${ctx.color}`,
  /** The highlight grid's equivalent. Separate from {@link colorSwatch} because the two grids are on
   *  screen at different times and "Highlight blue" is not "Text colour blue". */
  markSwatch: (ctx: { color: string }) => `Highlight ${ctx.color}`,
  /** The cell grid's equivalent. A third key rather than reusing {@link markSwatch}, even though the
   *  two grids paint from the SAME `--color-prose-*-mark` roles: what is being coloured is a table
   *  cell, not a run of text, and "Highlight blue" over a cell would name the wrong object. */
  cellSwatch: (ctx: { color: string }) => `Cell fill ${ctx.color}`,

  /**
   * The two group headings in the colour surface.
   *
   * `colorPalette` names the chips the SITE chose (`colors`); `colorCustom` names everything else —
   * a literal already in the document, one the caller passed, and one saved this session. "Custom"
   * rather than "Recent" or "In document" because it is the only word true of all three sources, and
   * it is also what the second pane is: the same word does both jobs, so a reader who presses `+`
   * lands somewhere that is still called what they pressed.
   */
  colorPalette: "Palette",
  colorCustom: "Custom",
  /**
   * The `+` that opens the picker.
   *
   * Its visible text is the picker's own `add` ("Add"), because the button belongs to the row it
   * sits in — but "Add" alone is not a name a screen-reader user can act on when the same panel also
   * offers eight colours, so the accessible name says what is added.
   */
  colorAddCustom: "Add a custom colour",
  /** Back to the swatch groups. The picker pane is a SECOND pane of the same popover, not a second
   *  popover — so the way out of it is Back, and Esc still closes the whole thing. */
  colorBack: "Back",

  /* The eight names the library ships. They are COPY — a chip announces them and nothing else names
   * the colour — so they are translatable, unlike the stored name itself, which is a class fragment
   * and part of the document. A caller's own colour brings its label as a prop instead
   * (`ProseColorSlot.label`), because the library cannot default a word for a colour it does not
   * ship. */
  colorNeutral: "Grey",
  colorBrand: "Brand",
  colorRed: "Red",
  colorAmber: "Amber",
  colorGreen: "Green",
  colorBlue: "Blue",
  colorPurple: "Purple",
  colorPink: "Pink",

  /* ------------------------------------------------------------------ image */
  image: "Image",
  /** The popover's heading when an image is already selected. */
  editImage: "Edit image",
  imageUrl: "Image URL",
  /** The alt field's visible label. Deliberately not marked optional in the copy: an empty alt is a
   *  decision (a decorative image), and the hint below says so. */
  imageAlt: "Alt text",
  imageAltHint: "Describe the image for screen readers. Leave empty if it is decorative.",
  imageApply: "Insert",
  imageRemove: "Remove image",
  /** Turns the picture back into a text link to its own URL — the discoverable form of the undo that
   *  a paste already offers, for anyone who does not know ⌘Z reverts a transformation before it
   *  reverts content. Deliberately NOT worded like `imageHref` below: that one says where a picture
   *  NAVIGATES when clicked, this one says the picture should not be a picture at all. */
  imageToLink: "Replace with link",
  /** Where the picture goes when clicked. Its own field rather than the link tool, because a picture is
   *  a block and cannot carry the link MARK — see `extensions.ts`. */
  imageHref: "Link to",
  imageHrefHint: "Optional. Leave empty for a picture that is not a link.",
  /** Announced when a pasted URL turned out to be an image and the link was swapped for one. The
   *  document changed without the user acting — a few hundred milliseconds after they pasted — so it
   *  is the one edit in this component that owes a live region. */
  imagePasteReplaced: "Pasted link replaced with an image.",
  /** The strip that appears over a selected picture. **Distinct from both other toolbars on purpose**,
   *  for the reason {@link RICH_TEXT_EDITOR_LABELS.bubbleToolbar} gives: two regions answering to one
   *  name is two regions a screen-reader user cannot tell apart. */
  imageToolbar: "Image layout",
  /**
   * Announced after a resize — by drag or by `Shift`+arrow — because the width is the one thing about
   * the picture that changed and nothing on screen says it in words.
   *
   * `ctx.width` arrives **already formatted**, as a display string. Formatting a percentage is the
   * component's decision (it owns the locale), and a label only orders the words around it — see
   * `docs/i18n-policy.md`.
   */
  imageWidth: (ctx: { width: string }) => `Image width ${ctx.width}`,
  /** The other end of the same announcement: a picture narrower than the smallest painted step carries
   *  no width at all, so there is no percentage to read out — see `applyImageWidth`. */
  imageNaturalWidth: "Image at its natural size",

  /* ------------------------------------------------------------------ the view */
  /** The full-screen toggle's name — and it does NOT flip to "Exit full screen" when it is on. The
   *  button carries `aria-pressed`, which is what states the mode, and a control that renames itself
   *  on press is one a screen-reader user cannot find twice. The GLYPH flips (see `ToolSpec.iconActive`),
   *  because sighted users read the arrows as the action rather than the state. */
  fullscreen: "Full screen",

  /* ------------------------------------------------------------------ table */
  table: "Table",
  tableRows: "Rows",
  tableColumns: "Columns",
  tableHeaderRow: "Header row",
  tableInsert: "Insert table",
  /** **Level 1 of the table menu — the four group names**, which are also the tooltips on the floating
   *  strip's four group triggers. Each one names the AXIS PAIR rather than the group's internal key
   *  ("Insert row or column", not "Insert"): a submenu row and a tooltip are both read on their own,
   *  with nothing beside them to say what is being inserted. */
  tableGroupInsert: "Insert row or column",
  tableGroupDelete: "Delete row or column",
  tableGroupCells: "Merge or split cells",
  tableGroupHeader: "Header row or column",
  tableAddRowBefore: "Add row above",
  tableAddRowAfter: "Add row below",
  tableAddColumnBefore: "Add column left",
  tableAddColumnAfter: "Add column right",
  tableDeleteRow: "Delete row",
  tableDeleteColumn: "Delete column",
  tableMergeCells: "Merge cells",
  tableSplitCell: "Split cell",
  /** The two header toggles. Distinct from {@link tableHeaderRow}, which names the CHECKBOX in the
   *  insert grid ("should the table I am about to make have one") — this one names the op that turns
   *  an existing row into a header and back, and a translation that reused the noun would read as a
   *  state rather than an action. */
  tableToggleHeaderRow: "Toggle header row",
  tableToggleHeaderColumn: "Toggle header column",
  tableDelete: "Delete table",
  /**
   * The three grips — a bar per column along the table's top edge, one per row down its left, and the
   * corner that takes every cell.
   *
   * A `Label<Ctx>` for the two that name a band, because the band's NUMBER is the hole in the sentence
   * and a `{token}` grammar could not express a language that orders it differently. The ctx carries an
   * already-formatted display string (the component decides that it is 1-based and how it is written),
   * never an index — same rule the colour swatch labels follow.
   */
  tableSelectColumn: (ctx: { index: string }) => `Select column ${ctx.index}`,
  tableSelectRow: (ctx: { index: string }) => `Select row ${ctx.index}`,
  /** The corner grip. "All cells" rather than "table": what it selects is every CELL, which is what the
   *  ops act on — selecting the table as a NODE is a different thing this does not do. */
  tableSelectAll: "Select all cells",
  /** The floating strip under a table the caret is inside. A SECOND `role="toolbar"` on the page, so it
   *  must not answer to the band's name — two toolbars called "Text formatting" is a list a screen
   *  reader user cannot navigate. Same rule as `bubbleToolbar` / `imageToolbar` / `linkToolbar`. */
  /** **Level 1 · the two style groups.** They name an axis pair for the reason the four structural
   *  groups do — a submenu row and a strip tooltip are both read with nothing beside them. */
  tableGroupMove: "Move row or column",
  tableGroupStyle: "Table style",
  tableMoveRowUp: "Move row up",
  tableMoveRowDown: "Move row down",
  tableMoveColumnLeft: "Move column left",
  tableMoveColumnRight: "Move column right",
  /** The three sub-headings inside the style group. Each names the axis, so the members below it can
   *  be one word each without losing what they are one word ABOUT. */
  /** Heading for the treatment cluster. "Table" rather than "Rows": the axis decides how the whole
   *  grid is ruled — `Grid` is not a statement about rows at all — and the members below it are the
   *  three looks. */
  tableTreatment: "Table",
  tableCellAlign: "Vertical alignment",
  tableColumnWidth: "Column width",
  /** The treatment members. "Grid" is the resting state and has a real name for the reason the union
   *  does (AGENTS §4 — the neither state gets a name), so a reader can choose it back deliberately
   *  rather than hunting for an off switch. */
  tableTreatmentGrid: "Grid",
  tableTreatmentStriped: "Striped",
  tableTreatmentPlain: "Plain",
  tableAlignTop: "Top",
  tableAlignMiddle: "Middle",
  tableAlignBottom: "Bottom",
  tableWidthAuto: "Auto",
  tableWidthNarrow: "Narrow",
  tableWidthWide: "Wide",
  /** The colour surface a cell opens — the THIRD target of the one shared grid, after the two text
   *  marks and the divider. It names what is filled ("Cell"), never how, because the same surface
   *  offers a palette name, a literal and a gradient. */
  tableCellFill: "Cell fill",
  tableToolbar: "Table controls",

  /* ------------------------------------------------------------------ the divider's own strip */
  /** The floating strip over a selected divider — a FIFTH `role="toolbar"` on the page, so it takes a
   *  distinct name for the reason every sibling above does. "Divider" alone is already the TOOL's
   *  name ({@link RICH_TEXT_EDITOR_LABELS.hr}), same collision `linkToolbar` avoids. */
  hrToolbar: "Divider options",
  /** The three textures. They are the HOUSE vocabulary's members (`src/lib/rule.ts`), so the words
   *  here name what a reader sees rather than translating the code's spelling: `line` is drawn solid,
   *  and "Solid" is what every other editor calls it. */
  hrTextureLine: "Solid",
  hrTextureDashed: "Dashed",
  hrTextureDot: "Dotted",
  /** The weight toggle. One button rather than a hairline/thick pair, because the axis has exactly
   *  two steps and the resting one needs no button of its own to return to. */
  hrThick: "Thick",
  /** The divider's colour surface. Distinct from {@link RICH_TEXT_EDITOR_LABELS.textColor} because the
   *  two write different things — a run's colour and a rule's — and a shared word would name one
   *  popover for both. */
  hrColor: "Divider colour",

  /* ------------------------------------------------------------------ history */
  undo: "Undo",
  redo: "Redo",

  /** The drag handle's accessible name. It is a real `<button>`, so it is reachable by keyboard and
   *  announces itself; pressing it selects the block, which is the keyboard-usable half of a feature
   *  whose main gesture is a mouse drag. */
  dragBlock: "Drag to move block",

  /* ------------------------------------------------------------------ find & replace */
  /** The band's `role="search"` region. */
  findReplace: "Find and replace",
  /** The search field's accessible name AND its placeholder — the same word does both jobs here, and
   *  a placeholder that repeats a visible label is the correct pattern for a control with no room for
   *  one. */
  findLabel: "Find",
  replaceLabel: "Replace with",
  /** The `n of m` readout. A function, because the two numbers arrive already formatted and a
   *  translation may want them in the other order. */
  findCount: (ctx: { position: string; total: string }) => `${ctx.position} of ${ctx.total}`,
  findPrevious: "Previous match",
  findNext: "Next match",
  /** The button that replaces the CURRENT match only. */
  replace: "Replace",
  replaceAll: "Replace all",
  findClose: "Close find",

  /* ------------------------------------------------------------------ counts */
  /**
   * The character and word readouts, and the limited form of the first.
   *
   * **Functions, because a count is a sentence with a hole in it** — and the hole carries an
   * already-FORMATTED string, never the raw number (`docs/i18n-policy.md`). The component owns the
   * formatting because it owns the locale; the label only decides where the number sits and what the
   * word around it is. That is also what makes a plural rule expressible: an override can call
   * `Intl.PluralRules` on its own, which a `{count} characters` token grammar could not.
   */
  characterCount: (ctx: { count: string }) => `${ctx.count} characters`,
  wordCount: (ctx: { count: string }) => `${ctx.count} words`,
  /** The limited form. Deliberately not "N characters of M": the readout sits under a live editor and
   *  is read at a glance, so it is a fraction. */
  characterLimit: (ctx: { count: string; limit: string }) => `${ctx.count} / ${ctx.limit}`,
  /** The counter strip's own accessible name — it is a `role="status"`, so it needs one to be
   *  navigable rather than announced as a bare number. */
  counter: "Document length",

  /**
   * How a shortcut is appended to a control's name in its tooltip — NOT in its accessible name.
   *
   * A screen reader already announces the key binding from the platform, so folding it into
   * `aria-label` would make every button announce its shortcut twice. This key exists so the
   * bracketing punctuation is translatable; the keys themselves are not copy (see the header).
   */
  shortcut: (ctx: { name: string; keys: string }) => `${ctx.name} (${ctx.keys})`,
} satisfies LabelTable;

export type RichTextEditorLabels = LabelOverrides<typeof RICH_TEXT_EDITOR_LABELS>;
