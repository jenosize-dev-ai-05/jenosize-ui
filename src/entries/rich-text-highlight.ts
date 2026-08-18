/**
 * `jenosize-ui/rich-text-highlight` — a SERVER-SAFE entry, and the fourth of them.
 *
 * **No `"use client"` banner on purpose**, and built by tsup's `SERVER` config beside `theme-script`,
 * `sidebar-state` and `rich-text-sanitize` so it shares no chunk with the client graph. It is the
 * same argument as its sanitize sibling: baking a document's syntax highlighting happens once, at
 * PUBLISH, in a route handler or a build step — a place where importing `@tiptap/*` or React would be
 * absurd. It reaches the highlighter through `highlighter.ts`, which names no engine and no DOM
 * exactly so this import is possible; `boundary:check` is what says so if that ever stops being true.
 *
 * The function, the pipeline position (bake AFTER sanitize, never before) and the byte-for-byte
 * claim against the editor live in `src/components/rich-text-editor/bake.ts`.
 */
export { highlightRichText } from "../components/rich-text-editor/bake";
