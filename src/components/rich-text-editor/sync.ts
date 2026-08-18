/**
 * **The cursor contract.** The one thing this component has to get right before anything else is
 * worth building on it.
 *
 * `src/form/FormField.tsx:50` binds every control through react-hook-form's `<Controller>` —
 * `field.value` + `field.onChange` — so the moment a `<RichTextEditor>` is used inside `<Form>`,
 * which is the primary use case, the data flow is:
 *
 * ```
 * keystroke → onUpdate → onChange → RHF setValue → re-render → value prop → ???
 * ```
 *
 * If `???` is a bare `editor.commands.setContent(value)`, the document is replaced on **every
 * character** and the caret lands at the end of it. That is the single most-reported
 * Tiptap-in-React defect (mui-tiptap#91, tiptap#2216), and this repo makes it *guaranteed* rather
 * than likely.
 *
 * **The shape is the point: the DECISION is a pure function and the effect is thin.** An invariant
 * that lives inside a `useEffect` is hopeful; an invariant that is a pure function is assertable.
 * Every hazard below is a named case in `sync.test.ts` rather than a comment here.
 *
 * Four mechanisms have to be defeated and each one is independently sufficient to break the caret —
 * see the numbered invariants on the functions below.
 */
import * as React from "react";

import type { Editor } from "./engine";

/** Why an incoming external `value` was or was not written into the document. */
export type SyncVerdict =
  /** A genuine external change — apply it, then restore the clamped selection. */
  | "write"
  /** No `value` prop at all: the uncontrolled (`defaultValue`) path never writes. */
  | "skip-uncontrolled"
  /** An IME composition is open. Writing now destroys the composition. */
  | "skip-composing"
  /** We emitted this exact HTML — the parent is echoing it back. */
  | "skip-echo"
  /** Already the document's HTML; a write would reset the selection for nothing. */
  | "skip-identical";

/**
 * **Invariant 1 — the echo guard is a LEDGER of everything emitted since the last blur.**
 *
 * The obvious guard is `value === lastEmitted`, and it is not enough. A parent whose `onChange` round
 * trip takes time — an autosave, which is the normal thing for a parent to do — hands back a value the
 * editor emitted several keystrokes ago. Against a one-slot guard that value matches neither the last
 * emission nor the current document, so it reads as a genuine external change, and the write clobbers
 * live typing *and* moves the caret. So any value we have *ever* emitted (this focus session) is an
 * echo.
 *
 * ---
 *
 * **This was a fixed-size RING of 10, and the browser matrix caught it losing data.** Recording the
 * whole thing, because the original trade was written down BACKWARDS and that is what made it look
 * safe:
 *
 * The ring's documented risk was a false **skip** — "external code that deliberately sets the document
 * back to something typed within the last ten keystrokes is ignored." Annoying, recoverable. But the
 * actual failure mode is the **opposite and far worse**: a false **WRITE**. A response carrying a value
 * *older than the ring* matches nothing, so it reads as external and **overwrites everything typed
 * since**. Measured through `<RichTextEditor>` at 300 ms of autosave latency: **16 of 200 characters
 * survived.**
 *
 * The boundary is exactly the ring size, and the sweep is unambiguous — loss begins precisely where
 * `latency / keystroke-interval > 10`:
 *
 * | keystrokes stale per response | kept |
 * |---|---|
 * | 2 · 3 · 6 | 40/40 |
 * | 19 | 30/40, then 16/200 |
 *
 * So the safe window was `RING_SIZE / (latency × typing-rate)` — and that is a **mainstream** hazard,
 * not an edge case: 300 ms latency at a human 10 cps is 3 keystrokes stale and fine, but **2 s of
 * latency at the same 10 cps is 20 stale, and destroys the user's typing.** Two seconds is a mobile
 * connection, not a pathological one. Phase 1's test passed at 8–12 cps because 3–4 stale keystrokes
 * sat comfortably inside the window, which is exactly the kind of green that proves nothing.
 *
 * **The fix removes the window rather than widening it.** A bigger number would only move the cliff;
 * the ledger has no cliff. Emissions are recorded as 53-bit hashes, so a whole session costs kilobytes
 * instead of the O(n²) that keeping the strings would (one full document per keystroke), and it is
 * cleared on blur — after which any incoming value is external by definition.
 */
export const EMITTED_LEDGER_MAX = 50_000;

/**
 * A 53-bit composite of two FNV-1a passes.
 *
 * Two passes, not one: a single 32-bit hash over ~10k emissions carries roughly a 1% birthday-collision
 * chance, and a collision here means **silently skipping a genuine external write**. At 53 bits the odds
 * are negligible, and it stays exact-integer arithmetic in JS.
 */
export function hashHtml(html: string): number {
  let a = 0x81_1c_9d_c5;
  let b = 0x01_00_01_93;
  // Iterated by CODE POINT rather than by index + `charCodeAt`. Either is deterministic and so either
  // hashes correctly, but `unicorn/prefer-code-point` bans the latter — and by code point an emoji or
  // a CJK character outside the BMP contributes one value instead of two surrogate halves, which is
  // the less surprising thing for a document hash to do.
  for (const ch of html) {
    // `?? 0` rather than a non-null assertion: the string iterator never yields an empty chunk, so the
    // fallback is unreachable — but it is free, and it keeps the assertion out of the file.
    const c = ch.codePointAt(0) ?? 0;
    a = Math.imul(a ^ c, 0x01_00_01_93) >>> 0;
    b = Math.imul(b ^ c, 0x85_eb_ca_6b) >>> 0;
  }
  // 21 low bits of `b` on top of all 32 of `a` — 53 bits, the exact-integer ceiling.
  return a + (b % 0x20_00_00) * 0x1_00_00_00_00;
}

/**
 * Record an emission. Mutates in place — the ledger is held in a ref and never rendered, so copying it
 * per keystroke would be the one genuinely hot allocation in this file.
 *
 * {@link EMITTED_LEDGER_MAX} is a memory backstop, NOT the mechanism: at 10 cps it is over 80 minutes
 * of continuous typing with no blur. Past it the oldest entry is evicted (JS `Set` preserves insertion
 * order), which reintroduces the windowed behaviour — at a window ~5000× wider than the bug's.
 */
export function recordEmitted(ledger: Set<number>, html: string): void {
  ledger.add(hashHtml(html));
  if (ledger.size > EMITTED_LEDGER_MAX) {
    const oldest = ledger.values().next().value;
    if (oldest !== undefined) ledger.delete(oldest);
  }
}

/**
 * **Invariant 3 (half) — keep a restored selection inside the NEW document.**
 *
 * **What this does NOT do, corrected by measurement rather than assumed:** it is not a crash guard.
 * The plan for this phase said an out-of-range position "throws inside ProseMirror rather than
 * degrading" — that is **false** for the path we actually take. `@tiptap/core`'s `setTextSelection`
 * command clamps both ends itself, between `TextSelection.atStart(doc).from` and
 * `TextSelection.atEnd(doc).to`, so an overflowing position resolves to the nearest valid text
 * position and nothing throws. Measured: restoring position 25 into `<p>hi</p>` lands at **3**, not
 * at our ceiling of `doc.content.size` (4) — because `content.size` counts the paragraph's open and
 * close tokens, so it is a DOCUMENT position bound and always at least one more than the last valid
 * TEXT position. The engine's clamp is the one that binds.
 *
 * So it is kept for three narrower reasons, all real:
 *
 * 1. It **normalises an inverted range** (`from > to`), which the engine's per-end `minMax` does not
 *    — that would build a backwards selection instead.
 * 2. It **floors at 0**, so our own arithmetic can never hand the engine a negative.
 * 3. It makes the restore step **assertable as a unit**, without spinning up an editor. Deleting it
 *    would reduce invariant 3 to "trust the engine", and trusting the engine about selection is what
 *    produced this whole class of bug in the first place.
 *
 * Treat `docSize` as an upper BOUND, not as the last valid text position.
 */
export function clampSelection(from: number, to: number, docSize: number): { from: number; to: number } {
  const ceiling = Math.max(0, docSize);
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const fit = (n: number) => Math.min(Math.max(n, 0), ceiling);
  return { from: fit(lo), to: fit(hi) };
}

export interface SyncInput {
  /** The incoming `value` prop. `undefined` means uncontrolled. */
  value: string | undefined;
  /** Hashes of every document emitted since the last blur — see {@link EMITTED_LEDGER_MAX}. */
  emitted: ReadonlySet<number>;
  /** What the editor currently serializes to. */
  currentHTML: string;
  /** `editor.view.composing` — true while an IME is open. */
  composing: boolean;
}

/**
 * The whole decision, as one pure function.
 *
 * **Order is part of the contract.** `composing` outranks every reason to write, including a
 * genuine external change (**invariant 4**): `editor.view.composing` is true while an IME is open,
 * and writing then destroys the composition. That is the **Thai input** case — the failure a
 * Thai-speaking team hits first and an English-only test suite never sees. `skip-identical` is
 * checked before `skip-echo` only because it is the cheaper comparison; the two are not otherwise
 * ordered.
 */
export function decideSync(input: SyncInput): SyncVerdict {
  const { value, emitted, currentHTML, composing } = input;
  if (value === undefined) return "skip-uncontrolled";
  if (composing) return "skip-composing";
  if (value === currentHTML) return "skip-identical";
  if (emitted.has(hashHtml(value))) return "skip-echo";
  return "write";
}

/**
 * **Invariants 2 and 3 — the accepted write, which is three steps and never one.**
 *
 * 2. **`emitUpdate: false`, always.** Confirmed against the installed 3.30.0 `SetContentOptions`,
 *    where it is `@default true` — it was `false` in v2, so every v2-era snippet on the internet is
 *    wrong here. Without it an accepted write re-fires `onUpdate` → `onChange` → a new `value`, and
 *    the feedback loop closes a second way that the echo ring alone would not stop.
 * 3. **Snapshot, write, restore — clamped.** `setContent` replaces the whole document and its type
 *    carries no selection-preserving option, so the selection has to be carried across by hand.
 */
export function applySync(editor: Editor, html: string): void {
  const { from, to } = editor.state.selection;
  editor.commands.setContent(html, { emitUpdate: false });
  editor.commands.setTextSelection(clampSelection(from, to, editor.state.doc.content.size));
}

export interface DocumentSyncHandlers {
  /** Wire to `useEditor`'s `onUpdate`. Records the emission, then reports it. */
  onUpdate: (props: { editor: Editor }) => void;
  /** Wire to `useEditor`'s `onBlur`. Clears the emission ledger — see {@link EMITTED_LEDGER_MAX}. */
  onBlur: () => void;
}

/**
 * Wires both directions in one place so they cannot be connected wrongly.
 *
 * `editor` is `Editor | null` because **invariant 5** requires `immediatelyRender: false` (StrictMode
 * and SSR safety), which selects the `useEditor` overload returning `Editor | null`. That null is
 * handled here rather than pushed onto callers.
 *
 * **Invariant 5 also covers the caller's side, and this hook cannot enforce it:** `extensions` and
 * `editorProps` must be memoized on a derived key, never passed as inline array/object literals. An
 * inline array is a new identity every render, which recreates the editor and drops the selection —
 * a caret bug with no stack trace.
 *
 * **Invariant 6 — no `shouldRerenderOnTransaction`.** Deprecated in 3.30.0 by its own TSDoc
 * (*"legacy behavior that will be removed in future versions"*, `@default false`), and it re-renders
 * the whole subtree per keystroke. Toolbar state comes from `useEditorState` instead. Noted here
 * because the docs and most blog posts still say otherwise.
 */
export function useDocumentSync(editor: Editor | null, value: string | undefined, onChange?: (html: string) => void): DocumentSyncHandlers {
  // A mutable Set held in a ref: never rendered, never compared, so mutation is correct here and
  // copying it per keystroke would be the one genuinely hot allocation in this file.
  const emitted = React.useRef<Set<number>>(new Set());

  // A composition ending is a reason to RE-EVALUATE a value we refused to write, and it is not a
  // `value` change — so without this the effect below would never run again and the deferred write
  // would be lost. The plan assumed "the next effect run after compositionend" would happen on its
  // own; it only does when the parent also happens to push a new `value`, which is not guaranteed
  // (a value pushed by a server while the user was mid-composition is exactly the case that
  // strands). One re-render per composition, not per keystroke.
  const [compositionEpoch, setCompositionEpoch] = React.useState(0);

  React.useEffect(() => {
    const dom = editor?.view.dom;
    if (!dom) return;
    const bump = () => setCompositionEpoch((n) => n + 1);
    dom.addEventListener("compositionend", bump);
    return () => dom.removeEventListener("compositionend", bump);
  }, [editor]);

  const onUpdate = React.useCallback(
    ({ editor: instance }: { editor: Editor }) => {
      const html = instance.getHTML();
      recordEmitted(emitted.current, html);
      onChange?.(html);
    },
    [onChange]
  );

  const onBlur = React.useCallback(() => {
    // After a blur any incoming value is external by definition, so the ledger's whole purpose is
    // spent — and clearing it is what bounds its memory in a long session.
    emitted.current.clear();
  }, []);

  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const verdict = decideSync({
      value,
      emitted: emitted.current,
      currentHTML: editor.getHTML(),
      composing: editor.view.composing,
    });
    if (verdict === "write" && value !== undefined) applySync(editor, value);
    // `compositionEpoch` is a real input: it is what re-runs this after a `skip-composing`.
  }, [editor, value, compositionEpoch]);

  return { onUpdate, onBlur };
}
