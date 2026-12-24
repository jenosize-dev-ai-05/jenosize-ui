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
declare function sanitizeRichText(html: string): string;

export { sanitizeRichText };
