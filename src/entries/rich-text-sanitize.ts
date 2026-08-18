/**
 * `jenosize-ui/rich-text-sanitize` — a SERVER-SAFE entry, and the third of them.
 *
 * **It has no `"use client"` banner on purpose**, and it is built by tsup's `SERVER` config beside
 * `theme-script` and `sidebar-state` so it shares no chunk with the client graph. The reason is the
 * whole point of the export: sanitizing happens once, on WRITE, in a route handler or a server action
 * — a place where importing `@tiptap/*` or React would be absurd. If this ever ends up in the client
 * bundle, `boundary:check` is what says so.
 *
 * The function itself, and why it is not the ProseMirror schema round-trip decision 14 describes,
 * live in `src/components/rich-text-editor/sanitize.ts`.
 */
export { sanitizeRichText } from "../components/rich-text-editor/sanitize";
