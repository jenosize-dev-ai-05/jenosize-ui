/**
 * The cursor contract, as assertions.
 *
 * **Written before `sync.ts` existed**, from the invariant list in the plan — which is the whole
 * reason `decideSync` is a pure function rather than a body of `useEffect` logic. An invariant that
 * lives inside an effect is hopeful; an invariant that is a pure function is assertable, and every
 * known Tiptap-in-React caret failure becomes a named test case here instead of a comment.
 *
 * What jsdom CANNOT see, and is therefore checked in the browser matrix in `01-cursor-spike.md`
 * rather than here: anything about where the caret is PAINTED, IME composition for real (we can set
 * the flag, not open an IME), and StrictMode double-mount timing against a live view.
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Editor, StarterKit } from "./engine";
import { EMITTED_LEDGER_MAX, applySync, clampSelection, decideSync, hashHtml, recordEmitted, useDocumentSync } from "./sync";

/** Build a ledger from documents "already emitted" — the shape `decideSync` reads. */
function ledgerOf(...htmls: readonly string[]): Set<number> {
  const ledger = new Set<number>();
  for (const h of htmls) recordEmitted(ledger, h);
  return ledger;
}

/** A headless editor on the real engine. Deliberately NOT a mock: every case below turns on engine
 *  behaviour — `setContent`'s `emitUpdate` default, the serializer's exact output, a position
 *  throwing when out of range — so a mock would assert our own assumptions back at us. */
/** Every editor this file builds, destroyed after each case — the house registry (`image.test.ts`).
 *
 *  A view that outlives its test keeps a live `DOMObserver`, and `EditorView.destroy()` arms a 20ms
 *  `setTimeout(flush)`; one landing after vitest tears the environment down throws
 *  `ReferenceError: document is not defined`. Vitest reports that as an unhandled ERROR attributed to
 *  whichever file happens to be running next, never to the one that leaked — it has cost several
 *  sessions a wrong diagnosis already.
 *
 *  **An inline `destroy()` on a test's last line is NOT this**, and it is the shape that looks
 *  correct: that line is skipped whenever an assertion above it throws, so the leak happens precisely
 *  when a test is already failing. Written down because the next person will otherwise re-add it. */
const live: Editor[] = [];

afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
});

function makeTestEditor(content: string, options: { onUpdate?: () => void } = {}): Editor {
  const editor = new Editor({ extensions: [StarterKit], content, ...options });
  live.push(editor);
  return editor;
}

/** Park the caret at the end. A freshly-created editor's selection is at the document START, so
 *  `insertContent` PREPENDS — `insertContent("!")` into `<p>start</p>` yields `!start`, not `start!`.
 *  Three tests below were written assuming the opposite and failed; placing the caret explicitly is
 *  both the fix and the honest way to write them, since none of them is about the default selection. */
function caretToEnd(editor: Editor): void {
  editor.commands.setTextSelection(editor.state.doc.content.size);
}

describe("decideSync — one case per verdict", () => {
  const base = { emitted: new Set<number>(), currentHTML: "<p>a</p>", composing: false };

  it('returns "skip-uncontrolled" when there is no `value` prop at all', () => {
    // The uncontrolled path (`defaultValue` + `onChange`) must never write. It is structurally
    // immune to caret jumps and this verdict is what keeps it that way.
    expect(decideSync({ ...base, value: undefined })).toBe("skip-uncontrolled");
  });

  it('returns "skip-composing" while an IME composition is open', () => {
    // The Thai/Japanese input case. Writing mid-composition destroys the composition, and an
    // English-only manual test never sees it. Composing outranks EVERY other reason to write —
    // including a genuine external change, which is why this is asserted with a value that would
    // otherwise be a clean "write".
    expect(decideSync({ ...base, value: "<p>external</p>", composing: true })).toBe("skip-composing");
  });

  it('returns "skip-identical" when the value already IS the document', () => {
    // Not merely an optimisation: `setContent` replaces the whole document, so writing an identical
    // value would reset the selection to nothing, for nothing.
    expect(decideSync({ ...base, value: "<p>a</p>" })).toBe("skip-identical");
  });

  it('returns "skip-echo" when the parent hands back the HTML we just emitted', () => {
    expect(decideSync({ ...base, emitted: ledgerOf("<p>ab</p>"), currentHTML: "<p>abc</p>", value: "<p>ab</p>" })).toBe("skip-echo");
  });

  it('returns "write" for a genuine external change', () => {
    expect(decideSync({ ...base, value: "<p>from the server</p>" })).toBe("write");
  });
});

describe("decideSync — the stale debounced echo", () => {
  // THE case the ring buffer exists for, and the reason a one-slot `value === lastEmitted` guard is
  // not enough. A parent that debounces `onChange` by 300ms hands back a value the editor emitted
  // several keystrokes ago: it matches neither the newest emission nor the current document, so a
  // one-slot guard reads it as a genuine external change — and the write both clobbers live typing
  // and moves the caret. Debouncing is the normal thing for a parent to do, so this is a mainstream
  // path, not an edge case.
  const typed = ["<p>h</p>", "<p>he</p>", "<p>hel</p>", "<p>hell</p>", "<p>hello</p>"];

  it("recognises an OLDER emission as an echo, not an external change", () => {
    const verdict = decideSync({
      value: typed[1]!, // what a 300ms-debounced parent is handing back
      emitted: ledgerOf(...typed), // what we have actually emitted since
      currentHTML: typed[4]!, // what the user has actually typed by now
      composing: false,
    });
    expect(verdict).toBe("skip-echo");
  });

  it("a one-slot guard would have got this wrong — proving the ledger is load-bearing", () => {
    // Same inputs, ledger truncated to the newest entry only. Asserted so that anyone who "simplifies"
    // this back to a single slot sees a red test with the reason attached.
    const verdict = decideSync({ value: typed[1]!, emitted: ledgerOf(typed[4]!), currentHTML: typed[4]!, composing: false });
    expect(verdict).toBe("write");
  });
});

describe("recordEmitted — the ledger", () => {
  it("records an emission so it reads as an echo", () => {
    const ledger = ledgerOf("<p>a</p>");
    expect(decideSync({ value: "<p>a</p>", emitted: ledger, currentHTML: "<p>later</p>", composing: false })).toBe("skip-echo");
  });

  it("a document never emitted reads as a genuine external change", () => {
    const ledger = ledgerOf("<p>a</p>");
    expect(decideSync({ value: "<p>from the server</p>", emitted: ledger, currentHTML: "<p>later</p>", composing: false })).toBe("write");
  });

  /**
   * THE regression this file exists for now.
   *
   * The ledger replaced a fixed 10-entry ring, and the ring lost data: a response carrying a value
   * older than 10 emissions matched nothing, so it read as external and OVERWROTE everything typed
   * since. Measured through the real component at 300ms of autosave latency: **16 of 200 characters
   * survived**, with loss beginning exactly where `latency / keystroke-interval > 10`.
   *
   * 200 emissions is 20× the old ring, so this case is precisely the one that used to corrupt the
   * document. It must be an echo.
   */
  it("a value 200 emissions old is STILL an echo — the fixed-size ring lost data here", () => {
    const emissions = Array.from({ length: 200 }, (_, i) => `<p>${"z".repeat(i)}</p>`);
    const ledger = ledgerOf(...emissions);
    // The oldest emission, handed back long after a 10-entry window would have forgotten it.
    expect(decideSync({ value: emissions[0]!, emitted: ledger, currentHTML: emissions[199]!, composing: false })).toBe("skip-echo");
    // And every intermediate one, since an autosave delivers a whole run of them.
    for (const html of [emissions[11]!, emissions[50]!, emissions[150]!]) {
      expect(decideSync({ value: html, emitted: ledger, currentHTML: emissions[199]!, composing: false })).toBe("skip-echo");
    }
  });

  it("caps at EMITTED_LEDGER_MAX, evicting the oldest — a memory backstop, not the mechanism", () => {
    // Not exercised in practice: the cap is >80 minutes of continuous typing with no blur. Asserted so
    // the eviction path is known-correct rather than assumed.
    const ledger = new Set<number>();
    for (let i = 0; i < EMITTED_LEDGER_MAX + 3; i += 1) recordEmitted(ledger, `<p>${i}</p>`);
    expect(ledger.size).toBe(EMITTED_LEDGER_MAX);
    expect(ledger.has(hashHtml("<p>0</p>"))).toBe(false); // evicted
    expect(ledger.has(hashHtml(`<p>${EMITTED_LEDGER_MAX + 2}</p>`))).toBe(true); // newest kept
  });
});

describe("hashHtml", () => {
  it("is stable for the same input and differs for different input", () => {
    expect(hashHtml("<p>a</p>")).toBe(hashHtml("<p>a</p>"));
    expect(hashHtml("<p>a</p>")).not.toBe(hashHtml("<p>b</p>"));
  });

  it("stays inside JS's exact-integer range, so Set membership is reliable", () => {
    for (const html of ["", "<p>a</p>", "<p>" + "x".repeat(10_000) + "</p>"]) {
      const h = hashHtml(html);
      expect(Number.isSafeInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
    }
  });

  it("collides on none of 20k realistic documents — a collision would SKIP a real external write", () => {
    // The reason for two FNV passes rather than one: at 32 bits this set would collide with ~1% odds.
    const seen = new Set<number>();
    for (let i = 0; i < 20_000; i += 1) seen.add(hashHtml(`<p>paragraph number ${i} with some body text</p>`));
    expect(seen.size).toBe(20_000);
  });
});

describe("clampSelection", () => {
  // Load-bearing, not defensive: an incoming document is usually SHORTER than the one it replaces,
  // and an out-of-range position THROWS inside ProseMirror rather than degrading.
  it("pulls a selection back inside a shorter document", () => {
    expect(clampSelection(40, 45, 10)).toEqual({ from: 10, to: 10 });
  });

  it("leaves a selection alone when the new document is longer", () => {
    expect(clampSelection(3, 7, 100)).toEqual({ from: 3, to: 7 });
  });

  it("preserves a collapsed selection as collapsed", () => {
    expect(clampSelection(5, 5, 100)).toEqual({ from: 5, to: 5 });
  });

  it("normalises an inverted range rather than passing it through", () => {
    expect(clampSelection(9, 4, 100)).toEqual({ from: 4, to: 9 });
  });

  it("floors at 0 — position 0 is not a valid text position but a negative one crashes", () => {
    expect(clampSelection(-5, -1, 100)).toEqual({ from: 0, to: 0 });
  });

  it("handles an empty document (size 0)", () => {
    expect(clampSelection(3, 8, 0)).toEqual({ from: 0, to: 0 });
  });

  it("clamps each end independently when only one end overflows", () => {
    expect(clampSelection(4, 90, 12)).toEqual({ from: 4, to: 12 });
  });
});

/* ------------------------------------------------------------------------------------------------
 * Against a REAL editor.
 *
 * The recharts `0×0` lesson, applied: assert the document actually PARSED before asserting anything
 * about selection, or every later assertion passes vacuously against an empty document.
 * ---------------------------------------------------------------------------------------------- */

describe("the write path against a real editor", () => {
  it("the fixture editor actually parses its content (the vacuous-pass guard)", () => {
    const editor = makeTestEditor("<p>hello world</p>");
    try {
      // If THIS fails, every selection assertion below would have been meaningless.
      expect(editor.getText()).toBe("hello world");
      expect(editor.state.doc.content.size).toBeGreaterThan(0);
    } finally {
    }
  });

  it("a caret past the end of a SHORTER incoming document lands at that document's end", () => {
    // Asserted as an EXACT position on purpose. The obvious shape for this test — `after >= 0 &&
    // after <= docSize` — passes just as happily when the caret has jumped to position 0, which is a
    // caret bug, and passes when it has jumped to the end of a document that happens to be short.
    // A range assertion here could never fail for the reason the test exists.
    const editor = makeTestEditor("<p>a much longer starting document</p>");
    try {
      editor.commands.setTextSelection(25);
      expect(editor.state.selection.from).toBe(25); // the fixture is set up as intended

      applySync(editor, "<p>hi</p>");

      expect(editor.getText()).toBe("hi");
      // 3, not 4. `doc.content.size` is 4 for `<p>hi</p>` — it counts the paragraph's open and close
      // tokens — but the last valid TEXT position is 3. `setTextSelection` clamps to
      // `TextSelection.atEnd(doc).to`, so the engine's clamp is the one that binds here, not ours.
      // Asserting 4 (our ceiling) is what this test did first, and it was wrong.
      expect(editor.state.doc.content.size).toBe(4);
      expect(editor.state.selection.from).toBe(3);
    } finally {
    }
  });

  it("a caret INSIDE the incoming document keeps its exact offset — it does not jump to the end", () => {
    // The actual reported defect ("caret jumps to end on every character") in its purest form: the
    // incoming document is long enough to hold the old position, so the position must be untouched.
    const editor = makeTestEditor("<p>hello world</p>");
    try {
      editor.commands.setTextSelection(4);
      applySync(editor, "<p>hello brave new world</p>");

      expect(editor.getText()).toBe("hello brave new world");
      expect(editor.state.selection.from).toBe(4);
      // And explicitly NOT parked at the end, which is what the defect looks like.
      expect(editor.state.selection.from).not.toBe(editor.state.doc.content.size);
    } finally {
    }
  });

  it("a non-collapsed selection survives as a RANGE, not as a collapsed caret", () => {
    const editor = makeTestEditor("<p>hello world</p>");
    try {
      editor.commands.setTextSelection({ from: 3, to: 8 });
      applySync(editor, "<p>hello brave new world</p>");

      expect(editor.state.selection.from).toBe(3);
      expect(editor.state.selection.to).toBe(8);
      expect(editor.state.selection.empty).toBe(false);
    } finally {
    }
  });

  it("an accepted write does NOT re-fire onUpdate — invariant 2, `emitUpdate: false`", () => {
    // `SetContentOptions.emitUpdate` is `@default true` at 3.30.0 (it was false in v2), so a naive
    // sync closes the feedback loop a second way that the echo ring alone would not stop.
    const onUpdate = vi.fn();
    const editor = makeTestEditor("<p>start</p>", { onUpdate });
    try {
      applySync(editor, "<p>external</p>");
      expect(onUpdate).not.toHaveBeenCalled();
      expect(editor.getText()).toBe("external"); // and it really did write
    } finally {
    }
  });

  it("typing DOES fire onUpdate — proving the assertion above is not vacuous", () => {
    const onUpdate = vi.fn();
    const editor = makeTestEditor("<p>start</p>", { onUpdate });
    try {
      editor.commands.insertContent("!");
      expect(onUpdate).toHaveBeenCalled();
    } finally {
    }
  });

  it("decideSync agrees with a real editor's own serialization", () => {
    // The echo/identical verdicts compare against `editor.getHTML()`, so a mismatch between what we
    // emit and what the engine serializes would make BOTH guards permanently miss. This pins the two
    // together against the real serializer rather than a hand-written string.
    const editor = makeTestEditor("<p>round trip</p>");
    try {
      const html = editor.getHTML();
      expect(decideSync({ value: html, emitted: new Set<number>(), currentHTML: html, composing: false })).toBe("skip-identical");
    } finally {
    }
  });
});

/* ------------------------------------------------------------------------------------------------
 * The hook — where the ring, the blur clear and the composition epoch are actually WIRED.
 *
 * `decideSync` being pure is what makes the verdicts above cheap to assert, but a correct decision
 * wired to the wrong side of the editor is still a caret bug. These cases exercise the wiring.
 * ---------------------------------------------------------------------------------------------- */

describe("useDocumentSync", () => {
  it("onUpdate reports the document AND records it, so the echo of it is refused", () => {
    const editor = makeTestEditor("<p>start</p>");
    const onChange = vi.fn();
    try {
      const { result, rerender } = renderHook(({ value }: { value: string | undefined }) => useDocumentSync(editor, value, onChange), {
        initialProps: { value: "<p>start</p>" as string | undefined },
      });

      // The user types; the editor emits.
      act(() => {
        caretToEnd(editor);
        editor.commands.insertContent("!");
        result.current.onUpdate({ editor });
      });
      const emittedHTML = onChange.mock.calls.at(-1)?.[0] as string;
      expect(emittedHTML).toContain("start!");

      // The parent echoes that value straight back. The document must be untouched.
      const before = editor.getHTML();
      act(() => rerender({ value: emittedHTML }));
      expect(editor.getHTML()).toBe(before);
    } finally {
    }
  });

  it("a genuine external value IS written", () => {
    // The counterpart to the case above — without it, "nothing was written" would also pass for a
    // hook that never writes at all.
    const editor = makeTestEditor("<p>start</p>");
    try {
      const { rerender } = renderHook(({ value }: { value: string | undefined }) => useDocumentSync(editor, value, undefined), {
        initialProps: { value: "<p>start</p>" as string | undefined },
      });
      act(() => rerender({ value: "<p>from the server</p>" }));
      expect(editor.getText()).toBe("from the server");
    } finally {
    }
  });

  it("onBlur clears the ledger, so the SAME value applies afterwards", () => {
    // Matrix row 6, as a unit test. After a blur any incoming value is external by definition — and
    // clearing is also what bounds the ledger's memory across a long session.
    const editor = makeTestEditor("<p>start</p>");
    const onChange = vi.fn();
    try {
      const { result, rerender } = renderHook(({ value }: { value: string | undefined }) => useDocumentSync(editor, value, onChange), {
        initialProps: { value: "<p>start</p>" as string | undefined },
      });

      act(() => {
        caretToEnd(editor);
        editor.commands.insertContent("!");
        result.current.onUpdate({ editor });
      });
      const emittedHTML = onChange.mock.calls.at(-1)?.[0] as string;
      expect(emittedHTML).toContain("start!"); // the fixture emitted what this test thinks it did

      // Move the document somewhere else, blur, then push the recorded value back in.
      act(() => {
        editor.commands.setContent("<p>elsewhere</p>", { emitUpdate: false });
        result.current.onBlur();
      });
      act(() => rerender({ value: emittedHTML }));

      expect(editor.getText()).toBe("start!");
    } finally {
    }
  });

  it("an uncontrolled editor is never written to", () => {
    const editor = makeTestEditor("<p>mine</p>");
    try {
      const { rerender } = renderHook(({ value }: { value: string | undefined }) => useDocumentSync(editor, value, undefined), {
        initialProps: { value: undefined as string | undefined },
      });
      act(() => {
        caretToEnd(editor);
        editor.commands.insertContent("!");
      });
      act(() => rerender({ value: undefined }));
      expect(editor.getText()).toBe("mine!");
    } finally {
    }
  });

  it("a value refused mid-composition is applied after compositionend — NOT stranded", () => {
    // The hole the plan glossed over. It said the deferred value would be "picked up by the next
    // effect run after compositionend" — but the effect's deps are `[editor, value]`, and neither
    // changes when a composition merely ends, so without a composition epoch in the deps the write
    // is lost forever. That is a real stranding case: a server pushes a value while the user is
    // mid-composition in Thai, the write is correctly refused, and then never retried.
    const editor = makeTestEditor("<p>start</p>");
    try {
      // Force the view to report an open composition. `composing` is a getter on EditorView backed
      // by its internal composition state, so it is stubbed rather than driven — jsdom cannot open a
      // real IME, which is why matrix row 4 exists in a browser as well as this test.
      let composing = true;
      Object.defineProperty(editor.view, "composing", { get: () => composing, configurable: true });

      const { rerender } = renderHook(({ value }: { value: string | undefined }) => useDocumentSync(editor, value, undefined), {
        initialProps: { value: "<p>start</p>" as string | undefined },
      });

      act(() => rerender({ value: "<p>queued while composing</p>" }));
      expect(editor.getText()).toBe("start"); // correctly refused

      // The IME commits. No new `value` arrives — only the composition ending.
      composing = false;
      act(() => {
        editor.view.dom.dispatchEvent(new CompositionEvent("compositionend"));
      });

      expect(editor.getText()).toBe("queued while composing");
    } finally {
    }
  });
});
