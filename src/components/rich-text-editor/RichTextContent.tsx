"use client";

/**
 * `RichTextContent` — a stored document, painted, with no editor in the bundle.
 *
 * **The renderer is `@utility jz-prose` in `theme.css`; this is a wrapper over it.** That ordering is
 * the whole design and not an implementation detail: because the paint is a CSS class, a stored
 * document renders in Astro, a Go template, Hugo or plain PHP with **no JavaScript at all** —
 *
 * ```html
 * <div class="jz-prose jz-prose-decimal">…storedHtml…</div>
 * ```
 *
 * — and this component exists only because a React CMS wants a component rather than a magic string.
 * If the two ever disagree, the class is right.
 *
 * ── Why `<RichTextEditor readOnly>` is not this ───────────────────────────────────────────────────
 *
 * It was, for a while, and the spec said so. The argument was about PIXELS and it was correct about
 * them — the same schema, the same paint. It was silent about WHEN those pixels exist. Decision 9 pins
 * `immediatelyRender: false` always, because an editor that paints on the server and re-parses on the
 * client is how the caret guarantees get lost — so a `readOnly` editor renders **nothing** in
 * `renderToString`. A landing page built that way ships an empty div and a hydration flash, and
 * `RichTextEditor.test.tsx` § "server rendering" asserts exactly that so nobody "fixes" it by flipping
 * the flag.
 *
 * ── It does not sanitize, and that is deliberate ──────────────────────────────────────────────────
 *
 * `value` goes into the DOM as HTML. Sanitizing here would run on every paint and protect only the
 * callers who happened to use this component; the correct layer is once, on write, which is what
 * `sanitizeRichText` from `jenosize-ui/rich-text-sanitize` is for. See `sanitize.ts`.
 */
import { cn } from "../../lib/cn";
import { CONTROL_TEXT, type ControlSize } from "../field/control-size";

import { PROSE_NUMBERING, type RichTextNumbering } from "./prose";

export interface RichTextContentProps {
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
export function RichTextContent({ value, size = "md", numbering = "decimal", className }: RichTextContentProps) {
  return <div className={cn("jz-prose", PROSE_NUMBERING[numbering], CONTROL_TEXT[size], className)} dangerouslySetInnerHTML={{ __html: value }} />;
}

RichTextContent.displayName = "RichTextContent";
