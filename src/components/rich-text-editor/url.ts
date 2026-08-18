/**
 * **What a URL typed into this editor becomes — one owner, because there are now two things that ask.**
 *
 * The link MARK asks (`LinkPopover`), and so does the image node's `href` attribute. They used to be
 * one question with one asker, and `normalizeHref` lived beside the popover; a second copy beside the
 * image would be the shape this repo has already been burned by twice (`overlay/close-reasons.ts` and
 * `src/lib/date-labels.ts` both exist for exactly this reason — two hand-written lists that drifted).
 *
 * **The two functions are NOT the same question, and the difference is a security boundary.**
 * `normalizeHref` answers *"what did they mean to type"*; `safeHref` answers *"may we render it"*.
 * The mark only needs the first, because Tiptap's Link extension applies its own `protocols`
 * allowlist afterwards and refuses to make `javascript:` a live mark. **The image node has no such
 * layer** — it renders its own `<a>` — so it needs the second, and a missing allowlist there would be
 * a live `javascript:` anchor around a picture, which is stored XSS that survives until the caller
 * happens to run `sanitizeRichText`.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */

/**
 * The schemes an anchor this component RENDERS may carry.
 *
 * Deliberately the same four `extensions.ts` gives the Link extension and the same four
 * `sanitize.ts` allowlists, and deliberately repeated rather than imported from either: those two run
 * in different processes (one in the editor, one on a server on write), and a document can reach the
 * renderer without ever passing through the editor. Three independent statements of one policy is the
 * house posture for a safety allowlist — see `sanitize.ts`'s own note.
 */
const ALLOWED_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * The `rel` every anchor this component renders carries — the link mark's and the image node's alike.
 *
 * A new tab without `rel` leaks the referrer, and this is content a stranger typed (AGENTS §4 states
 * the invariant for nav components; it applies at least as strongly to authored content). One spelling
 * so the two sites cannot drift.
 */
export const LINK_REL = "noopener noreferrer nofollow";

/**
 * A URL the router does not own stays exactly what the user typed; anything else without a scheme gets
 * `https://` rather than becoming a relative path.
 *
 * This is the same distinction `docs/link-policy.md` draws for nav components: a bare `example.com`
 * typed into a link field is a SITE, and left as-is the browser resolves it against the current
 * document — `/editor/example.com`. A value already carrying a scheme, a protocol-relative `//`, or a
 * fragment is left alone, because guessing at those is how `mailto:` becomes `/mailto:`.
 */
export function normalizeHref(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return "";
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return trimmed; // http:, mailto:, tel:, …
  if (trimmed.startsWith("//") || trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;
  return `https://${trimmed}`;
}

/**
 * {@link normalizeHref}, then the allowlist — or `null` when the result must not be rendered.
 *
 * **The scheme test is written on the string, not on `new URL()`.** A relative path, a
 * protocol-relative `//cdn`, and a bare `#anchor` are all legal destinations and none of them parses
 * as a URL without a base — so parsing would have to invent one, and the base it invented would then
 * decide the answer. Matching the scheme prefix asks the only question that matters: *is there a
 * scheme, and if so is it one of ours.*
 *
 * Case-insensitive, because `JavaScript:` is the same scheme as `javascript:` to a browser and a
 * case-sensitive allowlist is a bypass rather than a check.
 */
export function safeHref(raw: string): string | null {
  const href = normalizeHref(raw);
  if (href.length === 0) return null;
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*:)/.exec(href)?.[1];
  // No scheme at all is a relative destination — `/about`, `//cdn.example.com`, `#section` — and the
  // page it resolves against is the one already rendering the document.
  if (scheme === undefined) return href;
  return ALLOWED_PROTOCOLS.has(scheme.toLowerCase()) ? href : null;
}
