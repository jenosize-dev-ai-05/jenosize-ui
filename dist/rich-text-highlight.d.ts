/**
 * Bake syntax highlighting into every code block of a stored document.
 *
 * @param html - a document as produced by `<RichTextEditor>`'s `onChange` (ideally already through
 *   `sanitizeRichText`).
 * @returns the same document with `<span class="hljs-…">` runs inside its highlightable code blocks.
 *   Every other byte is unchanged, and a document with no code block comes back identical.
 */
declare function highlightRichText(html: string): string;

export { highlightRichText };
