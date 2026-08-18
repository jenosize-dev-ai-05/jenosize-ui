/**
 * **Paste cleanup — the unglamorous feature that prevents the ugliest real-world bugs.**
 *
 * The schema already drops any node or mark it does not know, which is what makes paste *safe*. This
 * file is about the markup that IS in schema and is still wrong: Word and Google Docs both express
 * ordinary formatting as inline `style` on `<span>`, and both wrap the whole selection in a container
 * that means the opposite of what it says.
 *
 * **The single most valuable rule here is the Google Docs one.** A Docs copy is wrapped in
 * `<b style="font-weight:normal" id="docs-internal-guid-…">`. Strip styles naively — which is what
 * "clean the paste" sounds like — and that becomes a plain `<b>`: **the entire pasted document turns
 * bold**, and the user's only recourse is to select it all and unbold. So the derived marks are read
 * BEFORE anything is stripped, and a bold tag that declares itself not-bold is unwrapped.
 *
 * The mirror of that rule is why this is not simply "delete every `style`": Docs writes bold as
 * `<span style="font-weight:700">`, so stripping first would lose every bold, italic, underline and
 * strike in the pasted text. Each one is converted to the semantic element the schema actually knows,
 * and only then is the attribute dropped.
 *
 * **What is deliberately NOT done:**
 *
 * - **Empty paragraphs are kept.** Word emits a lot of them, and they are the most-complained-about
 *   part of a Word paste — but an empty paragraph is also something a person can genuinely have
 *   typed, and deleting authored content is a worse failure than leaving tidy-up to the user.
 * - **Word's list markup is not reconstructed.** Word writes a bulleted list as ordinary paragraphs
 *   carrying `mso-list` metadata and a literal bullet character; turning that back into `<ul>` means
 *   parsing a private numbering format, and getting it half right produces lists that look correct and
 *   nest wrongly. The paragraphs come through as paragraphs.
 * - **No sanitization claims.** This runs on top of the schema, never instead of it (decision 14).
 */

/** Attributes worth keeping. Everything else goes — including `class`, except the one case below. */
const KEEP_ATTRIBUTES = new Set(["href", "src", "alt", "title", "colspan", "rowspan", "start", "type", "target", "rel"]);

/** Elements removed outright, with their contents. `<style>` is the one that matters: Word pastes
 *  kilobytes of it, and while ProseMirror ignores the node, its TEXT can survive as a paragraph. */
const DROP_ELEMENTS = "style, script, meta, link, title, base, xml";

/** A style-derived mark and the element it becomes. Ordered outermost-first so nesting is stable —
 *  strong wraps em wraps u wraps s, always, rather than in whatever order the source happened to
 *  declare them. */
const DERIVED_MARKS: readonly { tag: string; matches: (style: CSSStyleDeclaration) => boolean }[] = [
  { tag: "strong", matches: (style) => isBold(style.fontWeight) },
  { tag: "em", matches: (style) => style.fontStyle === "italic" || style.fontStyle === "oblique" },
  { tag: "u", matches: (style) => decoration(style).includes("underline") },
  { tag: "s", matches: (style) => decoration(style).includes("line-through") },
];

function isBold(weight: string): boolean {
  if (weight === "bold" || weight === "bolder") return true;
  const numeric = Number(weight);
  // 600 rather than 700: Docs writes 700, Word writes 600 for a semibold run, and both are "bold" to
  // a schema that has exactly one bold mark.
  return Number.isFinite(numeric) && numeric >= 600;
}

/** `text-decoration-line` where the browser split it, `text-decoration` where it did not — jsdom and
 *  Chrome disagree about which one a shorthand lands in, and reading only one loses underlines in
 *  exactly one of the two environments. */
function decoration(style: CSSStyleDeclaration): string {
  return `${style.textDecorationLine} ${style.textDecoration}`;
}

/**
 * The class prefixes worth keeping — the ones the SCHEMA reads back.
 *
 * `language-` is a code block's language. `jz-color` / `jz-mark` are phase 9's colour marks, and they
 * are here for the same reason `data-*` survives `stripAttributes`: a copy OUT of this editor and
 * back IN must round-trip, and for a coloured run the class IS the storage — strip it and the colour
 * is gone, not merely unstyled.
 *
 * **This is the "keep ours" half of a two-part clause, and the other half is still "drop theirs".** A
 * `style="color:#f00"` or a `<font color>` from Word is dropped by `stripAttributes` below and stays
 * dropped: the palette is a set of NAMES a consuming site defines, so "nearest colour" would write a
 * name the user never picked and would not even be stable between two sites using this component.
 * There is deliberately no mapping from an inbound value onto a name; `color.ts`'s `parseHTML`
 * answers `false` for anything that is not already ours.
 */
const KEEP_CLASS = ["language-", "jz-color", "jz-mark"] as const;

function keepClass(value: string): string | null {
  const kept = value.split(/\s+/).filter((name) => KEEP_CLASS.some((prefix) => name.startsWith(prefix)));
  return kept.length > 0 ? kept.join(" ") : null;
}

/**
 * Clean one pasted HTML fragment.
 *
 * Given a string that is not parseable — or a runtime with no `DOMParser`, which is every server — it
 * returns the input untouched. That is the right failure: the schema is still downstream, so the worst
 * case is the un-cleaned paste this feature is an improvement on, never a lost one.
 */
export function cleanPastedHTML(html: string): string {
  if (typeof DOMParser === "undefined") return html;
  let body: HTMLElement | null = null;
  try {
    body = new DOMParser().parseFromString(html, "text/html").body;
  } catch {
    return html;
  }
  if (!body) return html;

  for (const node of body.querySelectorAll(DROP_ELEMENTS)) node.remove();
  removeComments(body);

  // `querySelectorAll` returns a STATIC list, which is what makes this walk safe: the body below moves
  // and unwraps elements, and a live collection would visit the nodes it created and skip the ones it
  // moved. (`element.attributes` is the opposite case — see `stripAttributes`.)
  for (const element of body.querySelectorAll("*")) {
    // A namespaced tag (`o:p`, `w:sdt`, `v:shapetype`) is Word's private markup. Unwrapping rather
    // than removing keeps the text that was inside it — `<o:p>` frequently holds real content.
    if (element.tagName.includes(":")) {
      unwrap(element);
      continue;
    }
    if (element instanceof HTMLElement) applyDerivedMarks(element);
  }

  for (const element of body.querySelectorAll("*")) stripAttributes(element);

  // Last, because unwrapping depends on an element having lost its attributes above. `font` is Word's
  // and every ancient editor's colour carrier; a bare `span` is Docs's. `div` is deliberately NOT in
  // the list: ProseMirror treats an unknown block wrapper as a paragraph boundary, and unwrapping one
  // would run two pasted paragraphs together.
  for (const element of body.querySelectorAll("span, font")) {
    if (element.attributes.length === 0) unwrap(element);
  }

  return body.innerHTML;
}

/** Comments carry Word's conditional markup (`<!--[if gte mso 9]>`), which is not markup a parser
 *  reads but IS text a naive strip would surface. */
function removeComments(root: HTMLElement): void {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
  const comments: Comment[] = [];
  let current = walker.nextNode();
  while (current) {
    comments.push(current as Comment);
    current = walker.nextNode();
  }
  for (const comment of comments) comment.remove();
}

/**
 * Turn an element's inline `style` into the semantic elements the schema knows, and neutralise a
 * bold/italic tag that declares itself off.
 *
 * The neutralisation half is what saves a Google Docs paste; the conversion half is what stops the
 * same paste losing every mark it had.
 */
function applyDerivedMarks(element: HTMLElement): void {
  const style = element.style;
  if (style.length === 0) return;

  const tag = element.tagName;
  // `<b style="font-weight:normal">` — Docs's wrapper — and its `<i>`/`<em>` equivalents. Unwrapping
  // is the whole fix: the element says "bold" and the style says otherwise, and the style is the one
  // the source application meant.
  if ((tag === "B" || tag === "STRONG") && !isBold(style.fontWeight) && style.fontWeight !== "") {
    unwrap(element);
    return;
  }

  const wanted = DERIVED_MARKS.filter((mark) => mark.matches(style)).map((mark) => mark.tag);
  if (wanted.length === 0) return;

  const document_ = element.ownerDocument;
  // Built outermost-first, in `DERIVED_MARKS`'s declared order, so `<strong><em>` comes out the same
  // way regardless of which order the source declared its style properties in.
  let outermost: HTMLElement | null = null;
  let innermost: HTMLElement | null = null;
  for (const name of wanted) {
    const wrapper = document_.createElement(name);
    if (innermost) innermost.append(wrapper);
    else outermost = wrapper;
    innermost = wrapper;
  }
  if (!outermost || !innermost) return;

  innermost.append(...element.childNodes);
  element.append(outermost);
}

/** The alignments worth carrying through a paste. `left` is missing on purpose: it is what an
 *  unaligned block already renders as, and writing it would stamp a style attribute onto every
 *  paragraph — the same trap `TextAlign`'s `defaultAlignment` sets, recorded in `engine.ts`. */
const KEEP_ALIGNMENTS = new Set(["center", "right", "justify"]);

/**
 * The declarations worth carrying through a paste — and there are exactly two kinds.
 *
 * `text-align` is what the schema reads back (the TextAlign extension parses it), so a centred
 * heading survives. The `--jz-*` pair is the 2026-08-16 hybrid's storage: a run coloured with a
 * CUSTOM value keeps its value in a custom property, so a copy out of this editor and back in has to
 * keep it for the same reason `keepClass` keeps the class — for a literal run the style IS the
 * colour, not its styling.
 *
 * **Gated on our own class, which is what keeps "drop theirs" intact.** A Word `style="color:#f00"`
 * carries no `jz-color--custom`, so it is still dropped and still becomes no mark: there is no
 * mapping from an inbound value onto one of ours, deliberately. The VALUE is not validated here —
 * `color.ts`'s `readProseValue` refuses anything outside its grammar on the way into the schema,
 * which is the boundary that matters, and re-checking it here would be a second copy of a pattern to
 * keep in step.
 */
function keepStyle(element: HTMLElement): string | null {
  for (const base of ["jz-color", "jz-mark"] as const) {
    if (!element.classList.contains(base)) continue;
    for (const property of [`--${base}`, `--${base}-gradient`]) {
      const value = element.style.getPropertyValue(property).trim();
      if (value !== "") return `${property}: ${value}`;
    }
  }
  const align = element.style.textAlign;
  return KEEP_ALIGNMENTS.has(align) ? `text-align: ${align}` : null;
}

function stripAttributes(element: Element): void {
  // `element.attributes` is a LIVE NamedNodeMap, so the copy is load-bearing rather than stylistic:
  // removing an attribute while iterating the map itself skips the next one.
  // eslint-disable-next-line unicorn/no-useless-spread -- see above; the collection is live
  for (const attribute of [...element.attributes]) {
    const name = attribute.name.toLowerCase();
    // `data-*` is how the document's own nodes identify themselves — a mention, a task item — so a
    // copy out of this editor and back in must survive.
    if (name.startsWith("data-") || KEEP_ATTRIBUTES.has(name)) continue;
    if (name === "class") {
      const language = keepClass(attribute.value);
      if (language) {
        element.setAttribute("class", language);
        continue;
      }
    } else if (name === "style") {
      const kept = keepStyle(element as HTMLElement);
      if (kept !== null) {
        element.setAttribute("style", kept);
        continue;
      }
    }
    element.removeAttribute(attribute.name);
  }
}

function unwrap(element: Element): void {
  element.replaceWith(...element.childNodes);
}
