/**
 * `sanitizeRichText` — make an untrusted HTML string safe to render as a stored document.
 *
 * **Call it ONCE, on WRITE.** Sanitizing is a property of the data, not of the paint: a document
 * cleaned on the way into your database is clean for every reader forever, while one cleaned on the
 * way out is re-cleaned on every request and is only as safe as the last renderer somebody added.
 *
 * ── Why this file exists at all ───────────────────────────────────────────────────────────────────
 *
 * Decision 14 said inbound HTML is safe *because* it round-trips through the ProseMirror schema —
 * which drops any node or mark the schema does not know, at parse time. That is still true of the
 * EDITOR. It stopped covering everything the moment `RichTextContent` shipped, because that renderer
 * writes `value` straight into the DOM: there is no schema in the path. And `dangerouslySetInnerHTML`
 * on the SERVER is not a lesser version of the same risk — the payload lands in the HTTP response, so
 * "sanitize on the client after mount" is theatre. It has already executed.
 *
 * ── Why not run the real schema ───────────────────────────────────────────────────────────────────
 *
 * The obvious answer was `@tiptap/html`'s `generateJSON` → `generateHTML`, i.e. literally the
 * round-trip decision 14 describes. **Measured at the pinned 3.30.1: it peer-depends on
 * `happy-dom@^20.8.9`, which is 8.58 MB unpacked and itself depends on `ws`, `@types/node` and
 * `buffer-image-size`.** A component library cannot make a full DOM implementation with a WebSocket
 * server a condition of sanitizing a paragraph. `sanitize-html` is 75 KB, parses with `htmlparser2`
 * and needs no DOM at all.
 *
 * **The allowlist below is the schema, transcribed.** That transcription is the thing to keep honest:
 * every entry corresponds to an extension in `extensions.ts`, and `sanitize.test.ts` asserts the two
 * agree by round-tripping real documents through both. Add an extension, add its tags here.
 */
import sanitizeHtml from "sanitize-html";

/**
 * The tags a stored document can contain, and nothing else.
 *
 * **Ordered to match `extensions.ts`**, so a reader can check them off against it. `h4`–`h6` are here
 * even though the toolbar only offers `h1`–`h3`: StarterKit's `heading` is unconfigured, so the SCHEMA
 * accepts all six and a document that arrives with an `h4` round-trips through the editor today. The
 * sanitizer's job is to stop script execution, not to enforce the toolbar's menu — narrowing it here
 * would silently delete content the editor itself preserves.
 *
 * Deliberately absent and worth naming: `<style>` (a stylesheet is not content, and it can reach the
 * whole page), `<iframe>` (no embed extension is installed — when one lands, it comes with its own
 * `allowedIframeHostnames`), `<form>` and every control (the schema has never had them — this is the
 * node `RichTextEditor.test.tsx` uses to demonstrate schema dropping), and `<svg>`/`<math>`, whose
 * attribute surfaces carry their own script vectors.
 */
const ALLOWED_TAGS = [
  // StarterKit — structure
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "blockquote",
  "pre",
  "hr",
  "br",
  // StarterKit — marks
  "strong",
  "b",
  "em",
  "i",
  "s",
  "del",
  "u",
  "code",
  "a",
  // phase 9 — the highlight mark. The COLOUR mark is a `span`, already present below.
  "mark",
  // phase 3 — Tier 2
  "sup",
  "sub",
  "img",
  "table",
  "colgroup",
  "col",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  // task list + mention both render as attribute-marked generic elements
  "div",
  "label",
  "input",
  "span",
] as const;

/**
 * Attributes, per tag.
 *
 * **`href` is not enough on its own** — the protocol allowlist below is what actually stops
 * `javascript:`, and it deliberately repeats the one `extensions.ts` gives the Link extension
 * (`http`/`https`/`mailto`/`tel`) rather than inheriting it, because these two run in different
 * processes and a document can reach the renderer without ever passing through the editor.
 *
 * **`rel` is forced rather than allowed.** A stored `target="_blank"` without `rel` leaks the
 * referrer, and the value in the document is whatever the authoring editor happened to write — so it
 * is rewritten unconditionally below, exactly as `extensions.ts` writes it on the way in.
 *
 * `input` keeps `type`/`checked`/`disabled` because that IS the task-list checkbox as the schema
 * renders it; every other input attribute (`name`, `value`, `formaction`, every `on*`) is dropped, so
 * what survives cannot submit anything or run anything.
 */
const ALLOWED_ATTRIBUTES: sanitizeHtml.IOptions["allowedAttributes"] = {
  a: ["href", "target", "rel"],
  // **`data-align` / `data-width`, NOT `width`/`height`, and the swap is deliberate.** The schema
  // declares those two `data-*` attributes and nothing else (`extensions.ts`), so a presentational
  // `width="640"` is dropped the moment a document is opened in the editor — allowing it here would
  // mean a stored document that renders one way through `<RichTextContent>` and another way after a
  // round-trip. The values are then bounded by the STYLESHEET rather than by this list: `jz-prose`
  // paints seventeen `data-width` steps and two alignments, so anything else is inert.
  img: ["src", "alt", "title", "data-align", "data-width"],
  // `textAlign` is configured for `heading` and `paragraph` only, and it stores as an inline style —
  // which is why `allowedStyles` below exists and is limited to that one property.
  p: ["style"],
  h1: ["style"],
  h2: ["style"],
  h3: ["style"],
  h4: ["style"],
  h5: ["style"],
  h6: ["style"],
  // The table's own treatment — a closed `data-*` set the STYLESHEET is the only interpreter of,
  // exactly as the divider's texture is. An out-of-set value paints nothing and falls back to the
  // hairline grid, so the allowlist bounds the ATTRIBUTE and `jz-prose` bounds the values.
  table: ["data-treatment"],
  // tables: spans are content, and `colwidth` is what makes a resized column round-trip.
  //
  // `data-valign` is the cell's vertical alignment, on the same closed-set terms as `data-treatment`.
  // `class` + `style` are the cell FILL and nothing else: it stores in the same `jz-cell` cascade a
  // coloured run stores in, so there is ONE spelling of a stored colour in the document rather than a
  // second `data-fill` that could disagree with it. `allowedClasses` and `allowedStyles` below are
  // what bound both.
  //
  // Allowing `style` here also lets a cell's own `text-align` survive, which is a fix rather than a
  // side effect: `@tiptap/extension-table` declares an `align` attribute on both cell types (it is
  // how a pasted markdown table carries its column alignment) and renders it as an inline style — so
  // before this line a pasted alignment rendered in the editor and vanished the first time the
  // document was written. The `*` rule in `allowedStyles` is what bounds it to four values.
  th: ["colspan", "rowspan", "colwidth", "data-valign", "class", "style"],
  td: ["colspan", "rowspan", "colwidth", "data-valign", "class", "style"],
  col: ["style", "width"],
  // task list: the node writes `data-type` on the list and `data-checked` on each item
  ul: ["data-type"],
  li: ["data-checked", "data-type"],
  input: ["type", "checked", "disabled"],
  // mention: the marker attribute plus the two the node stores. `data-mention-label` is what makes a
  // name survive without a lookup, so dropping it would silently corrupt the document.
  // code blocks store their language as a class, which is what lets a consuming site highlight them
  pre: ["class"],
  code: ["class"],
  // phase 9 — the colour marks store their NAME as a class, so `class` is the document's own
  // vocabulary here and not paint. `allowedClasses` below is what bounds the values.
  // `style` is here for the 2026-08-16 hybrid and for nothing else: a CUSTOM colour stores its value
  // on `--jz-color` / `--jz-mark`, which `allowedStyles` below narrows to two properties and a
  // grammar. Everything a `style` attribute is normally dangerous for — `position`, `background:
  // url(…)`, a second `color` beating the sheet — is unreachable, because the property allowlist is
  // an allowlist of CUSTOM properties only.
  span: ["data-mention", "data-mention-id", "data-mention-label", "class", "style"],
  mark: ["class", "style"],
  // The divider's layout. `data-texture` / `data-weight` are closed sets the STYLESHEET bounds — an
  // out-of-set value paints nothing and falls back to the resting rule — exactly as `img`'s two are.
  // `class` + `style` are here for the colour, and for nothing else: a rule stores its colour in the
  // same `jz-color` cascade a coloured run does, so there is one spelling of a stored colour in the
  // document rather than a second `data-color` that could disagree with it. `allowedClasses` below
  // is what bounds the class, and it deliberately refuses `--gradient` — see `hr.ts`.
  hr: ["data-texture", "data-weight", "class", "style"],
};

/**
 * The inline styles that survive, and the reason there is a list at all.
 *
 * `TextAlign` has no other way to store itself — it is an inline style by the extension's own design
 * — so `style` cannot simply be banned. It can be reduced to a handful of properties with fixed value
 * sets, which is what this does: no `position`, no `background-image: url(…)`, no `expression()`.
 *
 * **The four `--jz-*` entries are the 2026-08-16 hybrid's whole attack surface.** A custom colour
 * stores `style="--jz-color:#175cd3"` and a gradient `style="--jz-color-gradient:linear-gradient(…)"`;
 * a custom property declares a VALUE and paints nothing on its own, so the worst a forged one can do
 * is feed a string to the `color:` / `background-image:` declarations `@utility jz-prose` already
 * owns. The patterns still bound it, because that `background-image` would happily take a `url()`:
 * **these two regexes repeat `color.ts`'s `CSS_COLOR` / `CSS_GRADIENT` deliberately**, exactly as
 * `allowedSchemes` above repeats the Link extension's protocol list — the two run in different
 * processes, and `color.test.ts` asserts they agree. Neither character class admits a `:`, which is
 * what makes an absolute URL unspellable; `sanitize.test.ts` covers the relative one.
 */
const CSS_COLOR = /^#[\da-f]{3,8}$|^(rgb|hsl)a?\([\d\s.,%/-]+\)$/i;
const CSS_GRADIENT = /^(?!.*url\()(linear|radial|conic)-gradient\([\w\s.,%()#/-]*\)$/i;

const ALLOWED_STYLES: sanitizeHtml.IOptions["allowedStyles"] = {
  "*": { "text-align": [/^(left|right|center|justify)$/] },
  col: { width: [/^\d+(\.\d+)?(px|%)$/] },
  span: { "--jz-color": [CSS_COLOR], "--jz-color-gradient": [CSS_GRADIENT] },
  mark: { "--jz-mark": [CSS_COLOR], "--jz-mark-gradient": [CSS_GRADIENT] },
  // A custom-coloured divider — the solid half only. There is no `--jz-color-gradient` counterpart
  // and there must not be: a gradient paints through `background-image`, which on a rule is where the
  // TEXTURE lives, so a stored one could never render. Refused here rather than allowed and ignored.
  hr: { "--jz-color": [CSS_COLOR] },
  // A custom-filled cell. BOTH halves, unlike the rule above: a cell has no texture competing for
  // `background-image`, so a gradient fill is paintable and is therefore storable.
  td: { "--jz-cell": [CSS_COLOR], "--jz-cell-gradient": [CSS_GRADIENT] },
  th: { "--jz-cell": [CSS_COLOR], "--jz-cell-gradient": [CSS_GRADIENT] },
};

/** Options assembled once — `sanitize-html` deep-merges its defaults per call otherwise. */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [...ALLOWED_TAGS],
  allowedAttributes: ALLOWED_ATTRIBUTES,
  allowedStyles: ALLOWED_STYLES,
  allowedClasses: {
    // Only the code-block language class, and only in the shape the editor writes it. An open `class`
    // allowlist would let a document paint itself with the host page's own utility classes.
    pre: [/^language-[\w-]+$/],
    code: [/^language-[\w-]+$/],
    // phase 9 — `jz-color jz-color--blue`, and nothing else. The MODIFIER is what a stored run means,
    // so both halves have to survive; the pattern is what stops a document painting itself with the
    // host page's own utility classes, which is why `class` is not simply allowed on a `span`.
    span: [/^jz-color(--[A-Za-z][\w-]*)?$/],
    mark: [/^jz-mark(--[A-Za-z][\w-]*)?$/],
    // A divider borrows the same cascade, minus one member: the negative lookahead is what refuses
    // `jz-color--gradient`, which `hr.ts` also refuses at parse time. Two boundaries for one rule,
    // deliberately — a document reaches `<RichTextContent>` without ever passing through the editor.
    hr: [/^jz-color(--(?!gradient$)[A-Za-z][\w-]*)?$/],
    // The cell fill's own base-plus-modifier pair, on the same terms as `span`/`mark` — and with no
    // gradient refusal, because a cell can paint one.
    td: [/^jz-cell(--[A-Za-z][\w-]*)?$/],
    th: [/^jz-cell(--[A-Za-z][\w-]*)?$/],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  // Images are the one place a data URL is tempting; `Image.configure({ allowBase64: false })` already
  // refuses them on the way in, and repeating that here keeps a document from a different authoring
  // tool from smuggling one past.
  allowedSchemesByTag: { img: ["http", "https"] },
  // Drop the CONTENT of a disallowed tag as well as the tag, for the tags where the content is not
  // prose. The default keeps inner text, which is right for `<form><p>x</p></form>` (the schema does
  // the same) and wrong for a `<script>` body, which would otherwise be emitted as visible text.
  nonTextTags: ["script", "style", "textarea", "option", "noscript"],
  transformTags: {
    // Whatever `rel` a document arrives with, ours is the one that ships — see the note above.
    a: (tagName, attribs) => ({
      tagName,
      attribs: attribs.target === "_blank" ? { ...attribs, rel: "noopener noreferrer nofollow" } : attribs,
    }),
  },
};

/**
 * Strip anything a stored `RichTextEditor` document cannot legitimately contain.
 *
 * Server-safe: no DOM, no React, no `@tiptap/*` — which is why it ships from its own entry
 * (`jenosize-ui/rich-text-sanitize`) rather than from the component's. Importing it must not drag the
 * editor into a server bundle.
 *
 * @example
 * ```ts
 * // in the CMS, on write — once per document
 * import { sanitizeRichText } from "jenosize-ui/rich-text-sanitize";
 * await db.posts.update({ body: sanitizeRichText(submitted) });
 * ```
 */
export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, OPTIONS);
}
