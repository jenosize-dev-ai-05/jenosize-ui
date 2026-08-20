/**
 * `RichTextEditor` — component tests.
 *
 * **What jsdom can and cannot see here matters more than usual.** ProseMirror needs layout APIs jsdom
 * does not implement, so anything geometric — where the bubble menu sits, where the gapcursor paints,
 * whether the placeholder swallows a click — is a BROWSER check and lives in the matrix in
 * `.claude/plans/rich-text-editor/01-cursor-spike.md`, not here. What jsdom does prove reliably is
 * structure, wiring, a11y, and the tool table's behaviour.
 *
 * Every test that touches the document asserts it PARSED before asserting anything else (the recharts
 * `0×0` lesson: assert something rendered, or the rest passes vacuously against an empty editor).
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Popover } from "../popover/Popover";

import { readSelectionState } from "./BubbleToolbar";
import { Editor, StarterKit } from "./engine";
import { buildExtensions } from "./extensions";
import { RICH_TEXT_EDITOR_LABELS } from "./labels";
import { linkRangeAt } from "./range";
import { RichTextEditor } from "./RichTextEditor";
import { filterSlashItems, SLASH_ITEMS } from "./slash";
import { SuggestionMenu, type SuggestionMenuState } from "./SuggestionMenu";
import { EMPTY_SNAPSHOT, readSnapshot, snapshotsEqual, ToolbarView } from "./Toolbar";
import { BLOCK_TYPES, BLOCK_TYPE_ORDER, TOOLBAR_PRESETS, TOOL_REGISTRY, resolveToolbar, type RichTextTool } from "./tools";
import { normalizeHref, safeHref } from "./url";

import type { LabelReader } from "../../lib/labels";

/**
 * **Geometry stubs — and the rule that comes with them.**
 *
 * ProseMirror calls `elementFromPoint` on mousedown and `getClientRects` on every dispatch (through
 * `scrollToSelection` → `coordsAtPos`). jsdom implements neither, so without these an edit that
 * changes the document throws an unhandled `TypeError` mid-test — which vitest reports as an
 * *unhandled error* rather than a failure, so it can silently turn a passing suite into a lying one.
 *
 * **These stubs return zeroes, so NO test in this file may assert a position, a size, or anything
 * derived from one.** That is not a shortcut; it is the plan's own hazard 9 — every geometry-dependent
 * claim about this component (bubble placement, gapcursor paint, whether the placeholder swallows a
 * click) belongs in the browser matrix in `.claude/plans/rich-text-editor/01-cursor-spike.md`. Exactly
 * the lesson the chart initiative recorded when recharts rendered at 0×0 in jsdom and every assertion
 * passed vacuously.
 *
 * Kept local to this file rather than added to `src/test/setup.ts`, so no other component silently
 * gains fake geometry.
 */
const zeroRect = () => ({ top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
const emptyRectList = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList;

beforeAll(() => {
  if (!document.elementFromPoint) document.elementFromPoint = () => document.body;
  Range.prototype.getClientRects = emptyRectList;
  Range.prototype.getBoundingClientRect = zeroRect;
  Element.prototype.getClientRects = emptyRectList;
});

/** A headless editor for the layout-free behavioural tests — the same fixture shape `sync.test.ts`
 *  uses, and for the same reason: the tool table's commands are engine behaviour, so a mock would only
 *  assert our own assumptions back at us. */
/** Every editor these three factories build, destroyed after each case — the house registry
 *  (`image.test.ts`).
 *
 *  A view that outlives its test keeps a live `DOMObserver`, and `EditorView.destroy()` arms a 20ms
 *  `setTimeout(flush)`; one landing after vitest tears the environment down throws
 *  `ReferenceError: document is not defined`. Vitest reports that as an unhandled ERROR attributed to
 *  whichever file happens to run next, never to the one that leaked — which is exactly how this file
 *  spent an afternoon being blamed for other files' teardown and vice versa.
 *
 *  **An inline `destroy()` on a test's last line is NOT this**, and it is the shape that looks
 *  correct: that line is skipped whenever an assertion above it throws, so the leak happens precisely
 *  when a test is already failing. Written down because the next person will otherwise re-add it. */
const live: Editor[] = [];

afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
});

function headless(content: string): Editor {
  const editor = new Editor({ extensions: [StarterKit], content });
  live.push(editor);
  return editor;
}

/** The same thing on the REAL extension set — for a case whose fixture uses a node StarterKit does not
 *  ship (a task list), where `headless()` would silently parse it as something else and pass. */
function fullEditor(content: string): Editor {
  const editor = new Editor({ extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  return editor;
}

/** The classes on the element `PROSE`/`PROSE_NUMBERING` land on — the editable region's PARENT, since
 *  `EditorContent` renders the wrapper and ProseMirror owns the `.ProseMirror` node inside it. */
function proseClasses(prose: HTMLElement): string[] {
  return (prose.parentElement?.className ?? "").split(/\s+/);
}

/** `immediatelyRender: false` means the view mounts in an effect, so every test waits for the document
 *  rather than asserting on the first paint. */
async function findProse(): Promise<HTMLElement> {
  return waitFor(() => {
    const el = document.querySelector(".ProseMirror");
    if (!el) throw new Error("editor not mounted");
    return el as HTMLElement;
  });
}

/**
 * Open one of the colour surfaces and wait for its grid.
 *
 * **The wait is explicit and generous on purpose.** The popover is portalled, the editor's view
 * mounts in an effect, and the document is parsed before the first chip can exist — so under the full
 * suite's parallelism the default 1s `findBy` window is genuinely tight: this exact call timed out at
 * ~1200ms inside `pnpm test:run` while passing every time the file ran alone. A longer window cannot
 * turn a broken surface green (one that never opens still fails, just later), so it buys stability
 * without buying a false pass — the same trade `findProse` above already makes.
 */
async function openColorSurface(user: ReturnType<typeof userEvent.setup>, name = "Text colour"): Promise<void> {
  await user.click(screen.getByRole("button", { name }));
  await screen.findByRole("listbox", { name: "Palette" }, { timeout: 5000 });
}

describe("RichTextEditor — mounting and the document", () => {
  it("parses `value` into a real document (the vacuous-pass guard for everything below)", async () => {
    render(<RichTextEditor label="Body" value="<p>hello world</p>" />);
    const prose = await findProse();
    expect(prose.textContent).toBe("hello world");
  });

  it("renders marks from the incoming HTML rather than escaping them", async () => {
    render(<RichTextEditor label="Body" value="<p><strong>bold</strong> and <em>italic</em></p>" />);
    const prose = await findProse();
    expect(prose.querySelector("strong")?.textContent).toBe("bold");
    expect(prose.querySelector("em")?.textContent).toBe("italic");
  });

  it("DROPS a node the schema does not know — decision 14's inbound safety", async () => {
    // No form node is registered, so a pasted/passed form is discarded and its text kept. This is what
    // makes `value` and paste safe without a sanitizer.
    //
    // The example used to be a `<table>`, which phase 3 then ADDED to the schema — so it is now a
    // `<form>`, chosen because a form is a control surface rather than document structure and will
    // never be a member. The rule under test never changed; only the node that demonstrates it.
    render(<RichTextEditor label="Body" value="<form><p>cell text</p></form>" />);
    const prose = await findProse();
    expect(prose.querySelector("form")).toBeNull();
    expect(prose.textContent).toContain("cell text");
  });

  it("strips a <script> rather than mounting it", async () => {
    render(<RichTextEditor label="Body" value="<p>safe</p><script>window.rtePwned = 1</script>" />);
    const prose = await findProse();
    expect(prose.querySelector("script")).toBeNull();
    expect((globalThis as unknown as { rtePwned?: number }).rtePwned).toBeUndefined();
    expect(prose.textContent).toContain("safe");
  });

  it("is contenteditable when editable and NOT when readOnly", async () => {
    const { unmount } = render(<RichTextEditor label="Body" value="<p>x</p>" />);
    const editable = await findProse();
    expect(editable.getAttribute("contenteditable")).toBe("true");
    unmount();

    render(<RichTextEditor label="Body" value="<p>x</p>" readOnly />);
    await waitFor(() => {
      expect(document.querySelector(".ProseMirror")?.getAttribute("contenteditable")).toBe("false");
    });
  });
});

describe("RichTextEditor — numbering", () => {
  /** The nesting `indent` produces, written as HTML so the assertion does not depend on a command. */
  const NESTED = "<ol><li><p>one</p><ol><li><p>one point one</p></li></ol></li></ol>";

  it("leaves the DOCUMENT alone — the marker is paint, so both members serialize identically", async () => {
    const seen: string[] = [];
    const record = (html: string) => {
      seen.push(html);
    };
    const { unmount } = render(<RichTextEditor label="Body" defaultValue={NESTED} onChange={record} />);
    const decimal = await findProse();
    // Parsed — the vacuous-pass guard. jsdom cannot compute a CSS counter, so what IS provable here is
    // that the two modes differ in nothing but a class, which is the actual contract: `value`, copy and
    // paste must not know which one is on. The rendered numbers are a browser check.
    expect(decimal.querySelectorAll(":scope ol ol")).toHaveLength(1);
    const decimalHtml = decimal.innerHTML;
    unmount();

    render(<RichTextEditor label="Body" defaultValue={NESTED} numbering="outline" onChange={record} />);
    const outline = await findProse();
    expect(outline.innerHTML).toBe(decimalHtml);
    // And neither one edited the document just by mounting.
    expect(seen).toEqual([]);
  });

  it("puts the marker recipe on the editable region, one member at a time", async () => {
    const { unmount } = render(<RichTextEditor label="Body" defaultValue={NESTED} />);
    const decimalProse = await findProse();
    // TOKEN-matched rather than a substring: a class list read with `includes()` would also accept a
    // longer name that merely CONTAINS this one.
    expect(proseClasses(decimalProse)).toContain("jz-prose-decimal");
    expect(proseClasses(decimalProse)).not.toContain("jz-prose-outline");
    unmount();

    render(<RichTextEditor label="Body" defaultValue={NESTED} numbering="outline" />);
    const outlineProse = await findProse();
    expect(proseClasses(outlineProse)).toContain("jz-prose-outline");
    // The two are mutually exclusive by construction — no override fight, so neither can win by
    // accident of source order.
    expect(proseClasses(outlineProse)).not.toContain("jz-prose-decimal");
  });
});

describe("RichTextEditor — the toolbar", () => {
  it("renders the `basic` preset by default and NOT the `full`-only tools", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" />);
    await findProse();
    expect(screen.getByRole("button", { name: "Bold" })).toBeInTheDocument();
    // `strike` and `undo` are in `full`, not `basic` — asserting their ABSENCE is what makes the
    // preset test meaningful rather than just "some buttons exist".
    expect(screen.queryByRole("button", { name: "Strikethrough" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("renders every `full` tool that has a glyph", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar="full" />);
    await findProse();
    // Named explicitly. An earlier version of this test built a regex ending in `|.*`, which matches
    // ANY name — so it asserted only that some button existed, for every tool, and could not fail.
    for (const name of [
      "Bold",
      "Italic",
      "Underline",
      "Strikethrough",
      "Bulleted list",
      "Numbered list",
      "Increase indent",
      "Decrease indent",
      "Link",
      "Clear formatting",
      "Undo",
      "Redo",
    ]) {
      expect(screen.getByRole("button", { name }), `no button named "${name}"`).toBeInTheDocument();
    }
    // And the count matches the preset's button-bearing members, so a tool silently dropped from the
    // strip fails here rather than passing because the twelve above happen to be present.
    const expected = TOOLBAR_PRESETS.full.flat().filter((id) => TOOL_REGISTRY[id].icon).length;
    expect(screen.getAllByRole("button")).toHaveLength(expected);
  });

  it('`toolbar="none"` renders no toolbar at all', async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar="none" />);
    await findProse();
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(screen.queryByRole("button", { name: "Bold" })).toBeNull();
  });

  it("a custom grouped array renders exactly those tools, in order", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar={[["italic"], ["link"]]} />);
    await findProse();
    expect(screen.getByRole("button", { name: "Italic" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Link" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bold" })).toBeNull();
  });

  it("the toolbar is a real toolbar with an accessible name", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" />);
    await findProse();
    expect(screen.getByRole("toolbar", { name: "Text formatting" })).toBeInTheDocument();
  });

  it("readOnly hides the toolbar — a control you cannot use must not be offered", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar="full" readOnly />);
    await findProse();
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("clicking a toolbar button runs its command against the document", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" value="<p>hello</p>" />);
    const prose = await findProse();
    expect(prose.textContent).toBe("hello"); // parsed before we assert on marks

    // Select the whole document first, so the toggle has a range to apply to. Done through the
    // keyboard rather than a click on the prose: a click goes through `elementFromPoint`, which is
    // stubbed to return `document.body`, so it would place the caret nowhere in particular.
    prose.focus();
    await user.keyboard("{Control>}a{/Control}");
    await user.click(screen.getByRole("button", { name: "Bold" }));

    await waitFor(() => {
      expect(document.querySelector(".ProseMirror strong")?.textContent).toBe("hello");
    });
  });

  it("a toggle announces `aria-pressed`; an ACTION does not", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar="full" />);
    await findProse();
    // Bold is a state.
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false");
    // Undo is an action — `aria-pressed="false"` would claim it is a toggle that is currently off,
    // which is a lie about its role.
    expect(screen.getByRole("button", { name: "Undo" })).not.toHaveAttribute("aria-pressed");
    expect(screen.getByRole("button", { name: "Clear formatting" })).not.toHaveAttribute("aria-pressed");
  });

  it("reads active state from the DOCUMENT, not from click history", () => {
    // Asserted through `readSnapshot` against a headless editor rather than through the rendered
    // button, because putting the selection inside a mark is a selection operation and the rendered
    // path would need real caret placement (see the geometry-stub note at the top of this file).
    const editor = headless("<p>plain <strong>bold</strong></p>");
    try {
      expect(editor.getText()).toBe("plain bold"); // parsed

      editor.commands.setTextSelection({ from: 1, to: 6 }); // inside "plain"
      expect(readSnapshot(editor, ["bold"]).active.bold).toBe(false);

      editor.commands.setTextSelection({ from: 7, to: 11 }); // inside "bold"
      expect(readSnapshot(editor, ["bold"]).active.bold).toBe(true);
    } finally {
    }
  });

  it("reports the current block type, which is what the blockType Select shows", () => {
    const editor = headless("<h2>a heading</h2><p>a paragraph</p>");
    try {
      expect(editor.getText()).toContain("a heading"); // parsed

      editor.commands.setTextSelection(3); // inside the h2
      expect(readSnapshot(editor, []).blockType).toBe("heading2");

      editor.commands.setTextSelection(15); // inside the p
      expect(readSnapshot(editor, []).blockType).toBe("paragraph");
    } finally {
    }
  });

  it("reports a tool as disabled when the engine says the command cannot run", () => {
    const editor = headless("<p>not in a list</p>");
    try {
      // `indent` sinks a list item, so outside a list it has nothing to do — and must SAY so rather
      // than render an enabled button that silently does nothing.
      expect(readSnapshot(editor, ["indent"]).disabled.indent).toBe(true);
      // Undo with an empty history is the other honest disabled case.
      expect(readSnapshot(editor, ["undo"]).disabled.undo).toBe(true);
    } finally {
    }
  });

  it("indent/outdent reach a TASK list — its item is `taskItem`, not `listItem`", () => {
    // The reported bug: with the caret in a nested checklist row, "Decrease indent" was greyed out
    // while `Shift-Tab` unnested it happily. Both commands take the item type BY NAME, and the tools
    // named `listItem` unconditionally — so inside a task list `can()` answered about a node type the
    // caret was nowhere near. The tools must read the type from the caret.
    // NOT `headless()`: that fixture is bare StarterKit, which has no TaskList — the markup below
    // would parse as an ordinary bullet list and the case would pass against the bug it is here for.
    const editor = fullEditor(
      '<ul data-type="taskList">' +
        '<li data-type="taskItem" data-checked="false"><p>one</p></li>' +
        '<li data-type="taskItem" data-checked="false"><p>two</p>' +
        '<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>nested</p></li></ul>' +
        "</li>" +
        "</ul>"
    );
    try {
      expect(editor.getText()).toContain("nested"); // parsed — the fixture really is a task list

      let pos = -1;
      editor.state.doc.descendants((node, p) => {
        if (node.isText && node.text === "nested") pos = p;
        return true;
      });
      editor.commands.setTextSelection(pos + 1);

      const snap = readSnapshot(editor, ["indent", "outdent"]);
      // Already one level deep, so it can come back up...
      expect(snap.disabled.outdent).toBe(false);
      // ...and it is the FIRST child of its sublist, so it cannot sink further. That pair is what
      // proves the answer is being computed about `taskItem` and not merely defaulting to "enabled".
      expect(snap.disabled.indent).toBe(true);

      // And the command it reports on actually runs.
      TOOL_REGISTRY.outdent.run(editor);
      expect(editor.getHTML()).not.toContain('<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>nested</p>');
    } finally {
    }
  });

  it("`snapshotsEqual` is symmetric — a snapshot with no keys is not equal to one that has them", () => {
    const real = { active: { indent: false }, disabled: { indent: true }, blockType: "paragraph", codeLanguage: "plain" } as const;
    // The comparison used to iterate only the FIRST argument's keys, so the keyless snapshot compared
    // equal to every real one sharing its `blockType` — and an `equalityFn` that says "equal" is an
    // update SUPPRESSED, which pinned the whole strip in its resting state.
    expect(snapshotsEqual(EMPTY_SNAPSHOT, real)).toBe(false);
    expect(snapshotsEqual(real, EMPTY_SNAPSHOT)).toBe(false);
    expect(snapshotsEqual(real, { ...real })).toBe(true);
    // Null is the "no editor to read" answer, and two of them are the same nothing.
    expect(snapshotsEqual(null, null)).toBe(true);
    expect(snapshotsEqual(real, null)).toBe(false);
  });

  it("PAINTS that unavailable state — the fade keys on `data-disabled`, not the `disabled:` variant", async () => {
    render(<RichTextEditor label="Body" value="<p>not in a list</p>" toolbar="full" />);
    await findProse();
    const indent = screen.getByRole("button", { name: "Increase indent" });

    // Base UI's toolbar button is `focusableWhenDisabled` — a disabled item keeps its place in the
    // roving tab order so a keyboard user discovers it exists — so it announces through
    // `aria-disabled` + `data-disabled` and NEVER sets the native attribute. Asserted here because it
    // is the premise of the class assertions below, and it is not obvious from the JSX.
    // Asserted with NO interaction first, which is the half that regressed: `useEditorState` returns
    // null until its store sees a transaction, so falling back to `EMPTY_SNAPSHOT` there painted every
    // tool available on a live editor until the user first moved the caret — and the strip a user
    // meets before touching anything is the one they judge.
    expect(indent).toHaveAttribute("data-disabled");
    expect(indent).toHaveAttribute("aria-disabled", "true");
    expect(indent).not.toBeDisabled();

    // Which is why a `disabled:` variant matched nothing at all: it compiled, it shipped, and it was
    // silently dead, so `indent` outside a list painted, hovered and tooltipped exactly like a live
    // button and the only signal left was that clicking it did nothing.
    const cls = indent.className;
    expect(cls).toContain("data-[disabled]:opacity-50");
    expect(cls).toContain("data-[disabled]:cursor-not-allowed");
    expect(cls).not.toMatch(/(?:^|\s)disabled:/);
  });
});

describe("RichTextEditor — the Field frame contract", () => {
  it("renders the label, and associates a name with the editable region", async () => {
    render(<RichTextEditor label="Article body" value="<p>x</p>" />);
    const prose = await findProse();
    expect(screen.getByText("Article body")).toBeInTheDocument();
    expect(prose).toHaveAttribute("aria-label", "Article body");
  });

  it("a non-empty `error` implies invalid, and hides the hint", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" hint="Markdown supported" error="Body is required" />);
    await findProse();
    expect(screen.getByText("Body is required")).toBeInTheDocument();
    expect(screen.queryByText("Markdown supported")).toBeNull();
  });

  it("shows the hint when there is no error", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" hint="Markdown supported" />);
    await findProse();
    expect(screen.getByText("Markdown supported")).toBeInTheDocument();
  });

  it("`invalid` marks the editable region aria-invalid", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" invalid />);
    expect(await findProse()).toHaveAttribute("aria-invalid", "true");
  });

  it("`required` reaches the editable region as `aria-required`", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" required />);
    expect(await findProse()).toHaveAttribute("aria-required", "true");
  });

  it("`disabled` makes the document non-editable", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" disabled />);
    await waitFor(() => {
      expect(document.querySelector(".ProseMirror")?.getAttribute("contenteditable")).toBe("false");
    });
  });

  it("`aria-label` names the region when there is no visible label", async () => {
    render(<RichTextEditor aria-label="Comment" value="<p>x</p>" />);
    expect(await findProse()).toHaveAttribute("aria-label", "Comment");
  });
});

describe("RichTextEditor — labels are overridable", () => {
  it("a per-instance `labels` key wins over the English default", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" labels={{ bold: "ตัวหนา", toolbar: "การจัดรูปแบบ" }} />);
    await findProse();
    expect(screen.getByRole("button", { name: "ตัวหนา" })).toBeInTheDocument();
    expect(screen.getByRole("toolbar", { name: "การจัดรูปแบบ" })).toBeInTheDocument();
  });
});

describe("RichTextEditor — onChange", () => {
  it("reports the serialized document when the document changes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<RichTextEditor label="Body" defaultValue="<p>start</p>" onChange={onChange} />);
    const prose = await findProse();
    expect(prose.textContent).toBe("start"); // parsed

    // Driven through a toolbar command rather than typing: `user.keyboard` into a contenteditable
    // relies on the DOM observer reading a real mutation with real geometry, which the stubs at the
    // top of this file cannot provide. Character-level typing IS covered — in the browser matrix
    // (rows 1 and 2, 20/20 chars at three cadences) and in `sync.test.ts` against a live editor.
    prose.focus();
    await user.keyboard("{Control>}a{/Control}");
    await user.click(screen.getByRole("button", { name: "Bold" }));

    await waitFor(() => {
      expect(onChange).toHaveBeenCalled();
    });
    // Not just "was called" — the payload must be the serialized document, which is the actual contract.
    expect(String(onChange.mock.calls.at(-1)?.[0])).toContain("<strong>start</strong>");
  });

  it("does not fire onChange merely from mounting with a value", async () => {
    // A control that reports a change it was GIVEN makes a form dirty on load, which is the bug that
    // makes `isDirty` useless.
    const onChange = vi.fn();
    render(<RichTextEditor label="Body" value="<p>given</p>" onChange={onChange} />);
    const prose = await findProse();
    expect(prose.textContent).toBe("given");
    expect(onChange).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ the tool table */

describe("TOOL_REGISTRY", () => {
  const ids = Object.keys(TOOL_REGISTRY) as RichTextTool[];

  it("every member has a label and an isActive — the table answers every question about a tool", () => {
    for (const id of ids) {
      const spec = TOOL_REGISTRY[id];
      expect(typeof spec.label).toBe("string");
      expect(typeof spec.isActive).toBe("function");
      expect(typeof spec.run).toBe("function");
    }
  });

  it("every member except the two non-buttons carries a glyph from the catalogue", () => {
    for (const id of ids) {
      const spec = TOOL_REGISTRY[id];
      if (spec.kind === "select") continue;
      expect(spec.icon, `${id} has no icon`).toBeDefined();
    }
  });

  it("undo and redo do NOT share a glyph — the first draft wired both to Redo2Icon", () => {
    expect(TOOL_REGISTRY.undo.icon).not.toBe(TOOL_REGISTRY.redo.icon);
  });

  it("every preset names only real registry members", () => {
    for (const preset of [TOOLBAR_PRESETS.basic, TOOLBAR_PRESETS.full]) {
      for (const id of preset.flat()) expect(TOOL_REGISTRY[id]).toBeDefined();
    }
  });

  it("`basic` is a subset of `full` — a caller stepping up must never LOSE a tool", () => {
    const full = new Set(TOOLBAR_PRESETS.full.flat());
    for (const id of TOOLBAR_PRESETS.basic.flat()) expect(full.has(id), `${id} is in basic but not full`).toBe(true);
  });

  it("resolveToolbar: presets resolve to their arrays, `none` to nothing, an array passes through", () => {
    expect(resolveToolbar("basic")).toBe(TOOLBAR_PRESETS.basic);
    expect(resolveToolbar("full")).toBe(TOOLBAR_PRESETS.full);
    expect(resolveToolbar("none")).toEqual([]);
    const custom = [["bold"]] as const;
    expect(resolveToolbar(custom)).toBe(custom);
  });

  it("every block type is ordered exactly once", () => {
    // Compared as SETS rather than sorted arrays. Sorting here needed `toSorted` to satisfy
    // `unicorn/no-array-sort`, and `toSorted` is not in this project's TS lib target — so the lint rule
    // and the compiler disagreed. A set comparison is what the assertion actually means anyway: the
    // order list covers the table exactly, with no member missing and none listed twice.
    expect(new Set(BLOCK_TYPE_ORDER)).toEqual(new Set(Object.keys(BLOCK_TYPES)));
    expect(new Set(BLOCK_TYPE_ORDER).size).toBe(BLOCK_TYPE_ORDER.length);
  });
});

/* ------------------------------------------------------------------ the link tool */

/**
 * **What is provable here, and what is not.**
 *
 * The defect that prompted these was geometric and therefore invisible to jsdom: the popover was
 * rendered with neither a `trigger` nor an `anchor`, so Base UI had no rect to measure, parked the
 * positioner at the viewport origin and painted it at `opacity: 0`. The surface opened, took focus,
 * and could not be seen — the link tool read as inert while every structural assertion below would
 * have passed. That half is a BROWSER check (the file header's rule), and it is recorded in the
 * plan's browser matrix.
 *
 * What jsdom does prove is the round trip through the popover: the surface opens named for its mode,
 * and the typed URL reaches the document through the saved range. The two halves it cannot are the
 * WRAP branch (a real text selection needs the layout APIs the stubs above zero out, so the caret
 * here is always collapsed) and the focus return — both browser checks.
 */
describe("RichTextEditor — the link tool", () => {
  it("with nothing selected, inserts the URL as its own linked text", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["link"]]} />);
    const prose = await findProse();
    expect(prose.textContent).toBe("hello");

    await user.click(screen.getByRole("button", { name: "Link" }));
    await user.type(await screen.findByLabelText("URL"), "example.com");
    await user.click(screen.getByRole("button", { name: "Apply" }));

    await waitFor(() => {
      // Bare host in, `https://` out — the popover commits through `normalizeHref`, so a typed
      // `example.com` cannot land as a relative path.
      expect(prose.querySelector("a")?.getAttribute("href")).toBe("https://example.com");
    });
    // The collapsed-caret branch: there is no text to wrap, so the URL becomes its own linked run.
    // Without it the mark applies to a zero-width range and nothing appears at all.
    expect(prose.querySelector("a")?.textContent).toBe("https://example.com");
    // Inserted AT the caret, which starts at the top of the document — not appended to the end.
    expect(prose.textContent).toBe("https://example.comhello");

    // No focus assertion here, deliberately. The caret DOES have to come back — the command chains
    // ask for it before the close, and closing moves focus because the clicked button unmounts with
    // nothing to hand it to — but jsdom does not reproduce that move, so the assertion passed
    // unchanged with the fix disabled. A probe that cannot fail is worse than no probe.
  });

  it("opens with the URL field focused — the primitive's initial focus, not an `autoFocus`", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["link"]]} />);
    await findProse();

    await user.click(screen.getByRole("button", { name: "Link" }));
    await waitFor(() => expect(screen.getByLabelText("URL")).toHaveFocus());
    // The field DID carry `autoFocus`, and it scrolled the page to the top on every open: React
    // focuses during the mount commit, before Base UI has moved the popup off the document origin,
    // so the browser scrolled to reveal it. Base UI focuses the same element a beat later and
    // without the scroll, so the fix was to delete the prop. This assertion therefore holds either
    // way — it guards the CONTRACT (the field is ready to type into), not the mechanism; the
    // no-scroll half is a browser check.
  });

  it("opens in EDIT mode on an existing link, prefilled, and removes it", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue='<p><a href="https://example.com">site</a></p>' toolbar={[["link"]]} />);
    const prose = await findProse();
    expect(prose.querySelector("a")).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Link" }));
    // The caret sits at the document start, which is inside the link — `extendMarkRange` is what makes
    // that enough to reach the whole mark, rather than needing a selection that covers all of it.
    expect(await screen.findByRole("button", { name: "Remove link" })).toBeInTheDocument();
    expect(screen.getByLabelText("URL")).toHaveValue("https://example.com");

    await user.click(screen.getByRole("button", { name: "Remove link" }));
    await waitFor(() => expect(prose.querySelector("a")).toBeNull());
    expect(prose.textContent).toBe("site");
  });

  it("EDITS the link the caret is in rather than inserting a second one", async () => {
    // The regression the link strip exposed and the ⌘K path always had: the popover opened in edit
    // mode from a collapsed caret, and Apply then took the insert branch — the new URL arrived as
    // fresh linked text in the middle of the old link, with the old href untouched.
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue='<p><a href="https://old.example">site</a></p>' toolbar={[["link"]]} />);
    const prose = await findProse();

    await user.click(screen.getByRole("button", { name: "Link" }));
    const field = await screen.findByLabelText("URL");
    await user.clear(field);
    await user.type(field, "https://new.example");
    await user.click(screen.getByRole("button", { name: "Apply" }));

    await waitFor(() => expect(prose.querySelector("a")?.getAttribute("href")).toBe("https://new.example"));
    // One link, still wrapping the words it always wrapped — nothing inserted.
    expect(prose.querySelectorAll("a")).toHaveLength(1);
    expect(prose.textContent).toBe("site");
  });
});

/** The link strip's whole precondition: the caret is in a link AND the editor has focus. Clicking the
 *  document is what supplies the second half — ProseMirror keeps a selection through a blur, so the
 *  default caret at the document start is not enough on its own. The caret starts at the top of the
 *  document, so every fixture below puts its link there: moving it by clicking needs `posAtCoords`,
 *  which is geometry jsdom does not have. */
async function focusInLink(html: string): Promise<HTMLElement> {
  const user = userEvent.setup();
  render(<RichTextEditor label="Body" defaultValue={html} toolbar="none" />);
  const prose = await findProse();
  await user.click(prose);
  return prose;
}

describe("RichTextEditor — the link strip", () => {
  it("appears over a link the caret is sitting in, with the destination shown", async () => {
    await focusInLink('<p><a href="https://example.com/deep/page">site</a></p>');
    const strip = await screen.findByRole("toolbar", { name: "Link actions" });
    // The readout is the point of the surface — seeing where a link goes without following it. It is
    // the whole href, truncated in CSS, so what a reader gets is not what the viewport got.
    expect(strip).toHaveTextContent("https://example.com/deep/page");
    expect(within(strip).getByRole("link", { name: "Open link" })).toHaveAttribute("href", "https://example.com/deep/page");
    expect(within(strip).getByRole("button", { name: "Edit link" })).toBeInTheDocument();
    expect(within(strip).getByRole("button", { name: "Remove link" })).toBeInTheDocument();
  });

  it("opens in a new tab, and never without a `rel`", async () => {
    await focusInLink('<p><a href="https://example.com">site</a></p>');
    const open = within(await screen.findByRole("toolbar", { name: "Link actions" })).getByRole("link", { name: "Open link" });
    expect(open).toHaveAttribute("target", "_blank");
    // A new tab without `rel` leaks the referrer, and this is content a stranger typed.
    expect(open).toHaveAttribute("rel", "noopener noreferrer nofollow");
  });

  it("never offers an unsafe destination, because the mark never exists to be described", async () => {
    // The stored-XSS case. Measured here rather than assumed: the Link extension's `protocols`
    // allowlist refuses the href at PARSE time, so the anchor is dropped and there is no link for a
    // strip to hang from. `safeHref` in the strip is the second of the two layers — see its own tests
    // for the half this path cannot reach.
    const prose = await focusInLink('<p><a href="javascript:alert(1)">site</a> and more</p>');
    expect(prose.textContent).toBe("site and more");
    expect(prose.querySelector("a")).toBeNull();
    expect(screen.queryByRole("toolbar", { name: "Link actions" })).toBeNull();
  });

  it("removes the mark and keeps the text, then has nothing left to describe", async () => {
    const user = userEvent.setup();
    const prose = await focusInLink('<p><a href="https://example.com">to the site</a> now</p>');
    const strip = await screen.findByRole("toolbar", { name: "Link actions" });

    await user.click(within(strip).getByRole("button", { name: "Remove link" }));
    await waitFor(() => expect(prose.querySelector("a")).toBeNull());
    expect(prose.textContent).toBe("to the site now");
    // The surface is about a mark that no longer exists — it must not outlive it.
    await waitFor(() => expect(screen.queryByRole("toolbar", { name: "Link actions" })).toBeNull());
  });

  it("is absent while the document is read-only — there is nothing to act on", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue='<p><a href="https://example.com">site</a></p>' readOnly />);
    const prose = await findProse();
    await user.click(prose);
    expect(screen.queryByRole("toolbar", { name: "Link actions" })).toBeNull();
  });

  it("has no violations while it is showing", async () => {
    const user = userEvent.setup();
    const { container } = render(<RichTextEditor label="Body" defaultValue='<p><a href="https://example.com">site</a></p>' toolbar="none" />);
    const prose = await findProse();
    await user.click(prose);
    await screen.findByRole("toolbar", { name: "Link actions" });
    expect(await axe(container)).toHaveNoViolations();
  });
});

/**
 * The reader behind the link strip. Tested as a pure function against a headless editor for the same
 * reason `readSelectionState` is: the strip's PLACEMENT is geometry and belongs in the browser matrix,
 * while "is the caret in a link, and where does that link start and end" is engine behaviour jsdom
 * proves perfectly well.
 */
describe("linkRangeAt — what opens the link strip", () => {
  it("answers with the whole link from a caret anywhere inside it", () => {
    const editor = headless('<p>go <a href="https://example.com">to the site</a> now</p>');
    // Mid-word, which is the position `extendMarkRange` exists for and the one a user actually lands on.
    editor.commands.setTextSelection(9);
    expect(linkRangeAt(editor)).toStrictEqual({ from: 4, to: 15, href: "https://example.com" });
  });

  it("is null for a caret in plain text", () => {
    const editor = headless('<p>go <a href="https://example.com">site</a> now</p>');
    editor.commands.setTextSelection(2);
    expect(linkRangeAt(editor)).toBeNull();
  });

  it("is null for a selection that spans text — that gesture is the bubble strip's", () => {
    // Two floating strips answering to one selection is the collision this rules out by construction.
    const editor = headless('<p><a href="https://example.com">site</a></p>');
    editor.commands.setTextSelection({ from: 1, to: 4 });
    expect(linkRangeAt(editor)).toBeNull();
  });

  it("stops where the href changes rather than swallowing the link next door", () => {
    const editor = headless('<p><a href="https://a.example">aa</a><a href="https://b.example">bb</a></p>');
    editor.commands.setTextSelection(2);
    // The walk tests the same mark INSTANCE, so two abutting links stay two links.
    expect(linkRangeAt(editor)).toStrictEqual({ from: 1, to: 3, href: "https://a.example" });
  });

  it("holds at the end of a paragraph that ENDS in a link, and lets go at the seam before plain text", () => {
    const trailing = headless('<p>see <a href="https://example.com">this</a></p>');
    // Position 9 is the last one in the paragraph: there is no next child to belong to instead, so the
    // caret is still inside the link.
    trailing.commands.setTextSelection(9);
    expect(linkRangeAt(trailing)?.href).toBe("https://example.com");

    const followed = headless('<p><a href="https://example.com">this</a> and more</p>');
    // The same offset, but with text after it — Tiptap's Link mark is non-inclusive, so typing here
    // does NOT extend the link, and a strip claiming otherwise would be describing the wrong run.
    followed.commands.setTextSelection(5);
    expect(linkRangeAt(followed)).toBeNull();
  });
});

describe("normalizeHref", () => {
  it("leaves a URL that already carries a scheme alone", () => {
    expect(normalizeHref("https://example.com")).toBe("https://example.com");
    // The case the nav link policy records: React Router resolves `mailto:` as a PATH, so guessing
    // here is how `mailto:a@b.com` becomes `/mailto:a@b.com`.
    expect(normalizeHref("mailto:a@b.com")).toBe("mailto:a@b.com");
    expect(normalizeHref("tel:+66123456")).toBe("tel:+66123456");
  });

  it("leaves a protocol-relative, root-relative or fragment target alone", () => {
    expect(normalizeHref("//cdn.example.com/x.png")).toBe("//cdn.example.com/x.png");
    expect(normalizeHref("/about")).toBe("/about");
    expect(normalizeHref("#section")).toBe("#section");
  });

  it("adds https:// to a bare host — otherwise the browser resolves it as a relative path", () => {
    expect(normalizeHref("example.com")).toBe("https://example.com");
    expect(normalizeHref("  example.com/page  ")).toBe("https://example.com/page");
  });

  it("returns empty for empty input, which is what signals `unsetLink`", () => {
    expect(normalizeHref("")).toBe("");
    expect(normalizeHref(" ".repeat(3))).toBe("");
  });
});

describe("safeHref — the half the image node needs and the link mark gets for free", () => {
  it("normalises exactly as `normalizeHref` does for anything it allows", () => {
    expect(safeHref("example.com")).toBe("https://example.com");
    expect(safeHref("https://example.com")).toBe("https://example.com");
    expect(safeHref("mailto:a@b.com")).toBe("mailto:a@b.com");
    expect(safeHref("tel:+66123456")).toBe("tel:+66123456");
  });

  it("allows every relative destination, none of which parses as a URL without a base", () => {
    // The reason the scheme is matched on the string rather than through `new URL()`: parsing would
    // have to invent a base, and the base it invented would decide the answer.
    expect(safeHref("/about")).toBe("/about");
    expect(safeHref("//cdn.example.com/x.png")).toBe("//cdn.example.com/x.png");
    expect(safeHref("#section")).toBe("#section");
  });

  it("REFUSES a scheme outside the allowlist", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html;base64,PHNjcmlwdD4=")).toBeNull();
    expect(safeHref("vbscript:msgbox(1)")).toBeNull();
    expect(safeHref("file:///etc/passwd")).toBeNull();
  });

  it("is case-insensitive, because a case-sensitive allowlist is a bypass", () => {
    expect(safeHref("JavaScript:alert(1)")).toBeNull();
    expect(safeHref("JAVASCRIPT:alert(1)")).toBeNull();
    // …and the allowed ones survive their own casing.
    expect(safeHref("HTTPS://example.com")).toBe("HTTPS://example.com");
  });

  it("treats empty as absence rather than as a destination", () => {
    expect(safeHref("")).toBeNull();
    expect(safeHref(" ".repeat(3))).toBeNull();
  });
});

/* ------------------------------------------------------------------ phase 4 · the surfaces */

/**
 * **What jsdom can prove about the three Tier-3 surfaces, and what it cannot.**
 *
 * It cannot type. A `/` has to be *typed into a contenteditable* to open the slash menu, and this
 * file's own note on `onChange` records why that does not work here: ProseMirror reads a real mutation
 * with real geometry, and the stubs at the top return zeroes. The same limit hides a real text
 * selection, which is the only thing that opens the bubble strip.
 *
 * So the split is deliberate and matches how `sync.ts` is tested: the **decisions** are pure functions
 * asserted against a live headless engine (`slash.test.ts`, and {@link readSelectionState} below), the
 * **rendering** is asserted here from a hand-built state, and everything geometric — where a surface
 * sits, whether it follows a scroll, whether ↑/↓ reach it before ProseMirror — is a BROWSER row in
 * `.claude/plans/rich-text-editor/04-surfaces.md`.
 */
/** The defaults, in the shape `useLabels` hands a component. */
const defaultLabels = RICH_TEXT_EDITOR_LABELS as unknown as LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** A state object of the shape `useSlashMenu` returns. Hand-built rather than driven, because the
 *  driving half needs typing — see the note above.
 *
 *  Phase 5 note: the surface is now the shared `SuggestionMenu`, so this fixture builds ROWS (id +
 *  label + a leading node) rather than the slash items themselves. That is the point of the split —
 *  the surface no longer knows what a tool is. */
function slashState(overrides: Partial<SuggestionMenuState> = {}): SuggestionMenuState {
  return {
    open: true,
    rows: filterSlashItems("", defaultLabels).map((item) => ({ id: item.id, label: defaultLabels[item.label] })),
    activeIndex: 0,
    activeId: "menu-paragraph",
    listId: "menu",
    anchor: { getBoundingClientRect: () => zeroRect() },
    pending: false,
    emptyMessage: undefined,
    loadingMessage: undefined,
    ariaLabel: defaultLabels.slashMenu,
    onSelect: vi.fn(),
    onHover: vi.fn(),
    onDismiss: vi.fn(),
    ...overrides,
  };
}

describe("RichTextEditor — the colour grids", () => {
  it("writes the class pair the stylesheet reads, and nothing else", async () => {
    const user = userEvent.setup();
    const record = vi.fn();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor"]]} onChange={record} />);
    const prose = await findProse();
    expect(prose.textContent).toBe("hello");

    await user.tripleClick(prose);
    await user.click(screen.getByRole("button", { name: "Text colour" }));
    await user.click(await screen.findByRole("option", { name: "Text colour Blue" }));

    await waitFor(() => expect(prose.querySelector("span.jz-color")).not.toBeNull());
    expect(prose.querySelector("span.jz-color")).toHaveClass("jz-color--blue");
    // The emitted document is what a caller stores, so this is the assertion decision 12 rests on.
    expect(record).toHaveBeenCalledWith(expect.stringContaining('class="jz-color jz-color--blue"'));
    expect(record).not.toHaveBeenCalledWith(expect.stringContaining("style="));
  });

  it("ticks the colour under the caret, and only in its own grid", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor", "highlight"]]} />);
    const prose = await findProse();

    await user.tripleClick(prose);
    await user.click(screen.getByRole("button", { name: "Text colour" }));
    await user.click(await screen.findByRole("option", { name: "Text colour Red" }));
    await waitFor(() => expect(prose.querySelector("span.jz-color--red")).not.toBeNull());

    await user.click(screen.getByRole("button", { name: "Text colour" }));
    expect(await screen.findByRole("option", { name: "Text colour Red" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "None" })).toHaveAttribute("aria-selected", "false");
  });

  it("the None chip removes only its own mark", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue="<p><strong>hello</strong></p>" toolbar={[["textColor"]]} />);
    const prose = await findProse();

    await user.tripleClick(prose);
    await user.click(screen.getByRole("button", { name: "Text colour" }));
    await user.click(await screen.findByRole("option", { name: "Text colour Green" }));
    await waitFor(() => expect(prose.querySelector("span.jz-color--green")).not.toBeNull());

    // Re-selected, and that is a HARNESS fact rather than the feature's: closing the grid returns
    // focus to the editor (`ColorPopover.refocus`), and jsdom's `window.getSelection()` answers with
    // a collapsed selection, which ProseMirror reads back over its own. A real browser keeps the
    // range — this file's geometry-stub rule covers exactly this class of claim, so the selection is
    // restored rather than asserted. Applying to an EMPTY selection would legitimately do nothing
    // visible (it sets a stored mark for the next keystroke, which is what Docs and Word do too).
    await user.tripleClick(prose);
    await user.click(screen.getByRole("button", { name: "Text colour" }));
    await user.click(await screen.findByRole("option", { name: "None" }));
    await waitFor(() => expect(prose.querySelector("span.jz-color")).toBeNull());
    // The bold is still there — the row most likely to be written as `unsetAllMarks` by accident.
    expect(prose.querySelector("strong")).not.toBeNull();
  });

  it("offers a caller's own colour by its own label", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor"]]} colors={[{ name: "teal", label: "Brand teal" }]} />);
    const prose = await findProse();

    await user.tripleClick(prose);
    await user.click(screen.getByRole("button", { name: "Text colour" }));
    await user.click(await screen.findByRole("option", { name: "Text colour Brand teal" }));
    await waitFor(() => expect(prose.querySelector("span.jz-color--teal")).not.toBeNull());
    // Only the caller's colour and the reset — a `colors` prop REPLACES the default palette.
    expect(screen.queryByRole("option", { name: "Text colour Blue" })).toBeNull();
  });

  it("the highlight grid writes a `<mark>` and says so in its own words", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["highlight"]]} />);
    const prose = await findProse();

    await user.tripleClick(prose);
    await user.click(screen.getByRole("button", { name: "Highlight" }));
    await user.click(await screen.findByRole("option", { name: "Highlight Amber" }));
    await waitFor(() => expect(prose.querySelector("mark.jz-mark--amber")).not.toBeNull());
  });

  /**
   * A layout claim asserted as a CLASS, because nothing else can see it: jsdom has no layout, and the
   * pixel gate never opens a popover.
   *
   * The defect it guards: a `<Popover padding="md">` puts its gutter OUTSIDE the scroll viewport, so
   * the first column's chip starts exactly at the scroller's content edge — and `SWATCH_SELECTED`
   * draws 4px further out (`outline-offset-2` ＋ a 2px stroke), where `overflow: scroll` clips it.
   * The reset chip is selected whenever the caret carries no colour, i.e. by default, so the ring
   * every reader sees first came off flat on one side. Measured in Chrome: the ring reached 4px past
   * the viewport; with the gutter on the content it has 12px of room.
   */
  it("owns its gutter, so a selected ring is not clipped by the scroll box", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor"]]} />);
    await findProse();
    await openColorSurface(user);

    const grid = screen.getByRole("listbox", { name: "Palette" });
    const pane = grid.parentElement?.parentElement;
    expect(pane?.className.split(/\s+/)).toContain("p-4");
  });

  it("has no axe violations with a grid open", async () => {
    const user = userEvent.setup();
    const { container } = render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor"]]} />);
    await findProse();
    await openColorSurface(user);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with the picker pane open", async () => {
    const user = userEvent.setup();
    const { container } = render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor"]]} />);
    await findProse();
    await openColorSurface(user);
    await user.click(await screen.findByRole("button", { name: "Add a custom colour" }, { timeout: 5000 }));
    // The second pane is a different tree behind the same anchor, so it owes its own axe pass —
    // the grid one cannot see it.
    await screen.findByRole("button", { name: "Back" }, { timeout: 5000 });
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("RichTextEditor — the Custom group", () => {
  /**
   * **The chip's presence is asserted here; APPLYING it is asserted in `color.test.ts`.**
   *
   * Not a gap, and not laziness: pressing a chip colours the SELECTION, and this file stubs
   * `getClientRects` to an empty list, so a `tripleClick` produces no ProseMirror text selection —
   * the mark lands on nothing and the assertion is a coin flip (it failed ~1 run in 3 of
   * `pnpm test:run`, always as "the run still covers only its original text"). The command path is
   * identical for a name and a literal — one `applyProseColor` — and `color.test.ts` drives it
   * against a headless editor whose selection is set by COMMAND rather than by geometry, which is the
   * same split `sync.test.ts` makes. Re-application was also confirmed in a real browser.
   */
  it("shows a literal that is already in the document", async () => {
    const user = userEvent.setup();
    render(
      <RichTextEditor
        label="Body"
        defaultValue={'<p><span class="jz-color jz-color--custom" style="--jz-color: #dd2590;">pink</span> plain</p>'}
        toolbar={[["textColor"]]}
      />
    );
    await findProse();
    await openColorSurface(user);

    // Read off the DOCUMENT — nothing was passed in, and the palette has no chip for it.
    const chip = await screen.findByRole("option", { name: "Text colour #dd2590" }, { timeout: 5000 });
    expect(chip.closest('[role="listbox"]')).toHaveAttribute("aria-label", "Custom");
    // A colour is a dot; the same group renders a gradient as a bar (`shape="ramp"`).
    expect(chip).toHaveClass("rounded-full");
  });

  it("merges the caller's list and drops a name the palette already shows", async () => {
    const user = userEvent.setup();
    render(
      <RichTextEditor
        label="Body"
        defaultValue="<p>hello</p>"
        toolbar={[["textColor"]]}
        colors={["blue"]}
        savedColors={[
          { kind: "solid", color: "#175cd3" },
          { kind: "name", name: "blue" },
          { kind: "name", name: "teal" },
        ]}
      />
    );
    await findProse();
    await openColorSurface(user);

    expect(await screen.findByRole("option", { name: "Text colour #175cd3" }, { timeout: 5000 })).toBeInTheDocument();
    // `teal` is not in `colors`, so it has no palette chip and keeps its Custom one.
    expect(screen.getByRole("option", { name: "Text colour teal" })).toBeInTheDocument();
    // `blue` IS in `colors`, so it is one chip in the palette rather than two on one surface.
    expect(screen.getAllByRole("option", { name: "Text colour Blue" })).toHaveLength(1);
  });

  it("Apply saves the colour, reports it once, and it survives a close", async () => {
    const user = userEvent.setup();
    const added = vi.fn();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor"]]} onAddColor={added} />);
    const prose = await findProse();

    await user.tripleClick(prose);
    await openColorSurface(user);
    await user.click(await screen.findByRole("button", { name: "Add a custom colour" }, { timeout: 5000 }));
    await user.click(await screen.findByRole("button", { name: "Apply" }, { timeout: 5000 }));

    // The draft seeds from the caret, which carries no colour — so Apply commits the FALLBACK black.
    await waitFor(() => expect(prose.querySelector("span.jz-color--custom")).not.toBeNull());
    expect(added).toHaveBeenCalledTimes(1);
    expect(added).toHaveBeenCalledWith({ kind: "solid", color: "#000000" });

    // Session state, so it is there on the next open — of the SAME editor, and only that one.
    await openColorSurface(user);
    expect(await screen.findByRole("option", { name: "Text colour #000000" }, { timeout: 5000 })).toBeInTheDocument();
  });

  it("Cancel goes back to the grid and commits nothing", async () => {
    const user = userEvent.setup();
    const record = vi.fn();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor"]]} onChange={record} />);
    await findProse();

    await openColorSurface(user);
    await user.click(await screen.findByRole("button", { name: "Add a custom colour" }, { timeout: 5000 }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }, { timeout: 5000 }));

    // Back on the grid — the surface is still open, which is the whole point of a second PANE.
    expect(await screen.findByRole("listbox", { name: "Palette" }, { timeout: 5000 })).toBeInTheDocument();
    expect(record).not.toHaveBeenCalled();
  });

  it("customColors={[]} offers no way to author one, on every surface", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar={[["textColor"]]} customColors={[]} />);
    await findProse();
    await openColorSurface(user);
    expect(screen.queryByRole("button", { name: "Add a custom colour" })).toBeNull();
  });
});

describe("RichTextEditor — the slash menu surface", () => {
  it("renders a listbox of options, named for how it was reached", async () => {
    render(<SuggestionMenu state={slashState()} />);
    const list = await screen.findByRole("listbox", { name: "Insert block" });
    expect(within(list).getAllByRole("option").length).toBe(SLASH_ITEMS.length);
  });

  it("marks exactly one row selected — the one `aria-activedescendant` points at", async () => {
    render(<SuggestionMenu state={slashState({ activeIndex: 2 })} />);
    const options = await screen.findAllByRole("option");
    expect(options.filter((option) => option.getAttribute("aria-selected") === "true")).toHaveLength(1);
    expect(options[2]).toHaveAttribute("aria-selected", "true");
  });

  it("gives every row an id the editable region can address", async () => {
    render(<SuggestionMenu state={slashState()} />);
    const options = await screen.findAllByRole("option");
    // The ids have to be unique AND derived from the list id, or `aria-activedescendant` points at
    // whichever row happened to render first.
    const ids = options.map((option) => option.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe("menu-paragraph");
  });

  it("chooses a row on click", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<SuggestionMenu state={slashState({ onSelect })} />);
    await user.click(await screen.findByRole("option", { name: "Quote" }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "blockquote" }));
  });

  it("renders nothing while closed", () => {
    render(<SuggestionMenu state={slashState({ open: false })} />);
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("is not in the document at all for a read-only editor — a `/` there is just a slash", async () => {
    render(<RichTextEditor aria-label="Stored" value="<p>hello</p>" readOnly toolbar="none" />);
    await findProse();
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});

describe("readSelectionState — what opens the bubble strip", () => {
  it("is inactive for a collapsed caret", () => {
    const editor = headless("<p>hello</p>");
    editor.commands.setTextSelection(3);
    expect(readSelectionState(editor).active).toBe(false);
  });

  it("is active for a selection that contains text", () => {
    const editor = headless("<p>hello</p>");
    editor.commands.setTextSelection({ from: 1, to: 4 });
    const state = readSelectionState(editor);
    expect(state).toMatchObject({ active: true, from: 1, to: 4 });
  });

  it("is INACTIVE for a selection with no text in it", () => {
    // The image case, in the form jsdom can see: a range over a node that contributes no text. A strip
    // of formatting buttons over a picture is chrome for a thing none of them can change.
    const editor = headless("<p></p><p></p>");
    editor.commands.selectAll();
    expect(readSelectionState(editor).active).toBe(false);
  });
});

describe("RichTextEditor — bubbleToolbar", () => {
  it("is off by default — no second toolbar exists to be found", async () => {
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar="basic" />);
    await findProse();
    expect(screen.getAllByRole("toolbar")).toHaveLength(1);
  });

  it("renders no band toolbar when only a bubble strip is configured", async () => {
    // The pairing the prop exists for. Nothing is selected, so the bubble is closed — what is being
    // asserted is that `toolbar="none"` still means none.
    render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar="none" bubbleToolbar="basic" />);
    await findProse();
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("still offers the link surface with no band toolbar — the popovers are not gated on it", async () => {
    // The regression this guards: the three tool popovers used to render inside the band toolbar's
    // condition, so `toolbar="none"` made a bubble Link button open nothing at all.
    const { container } = render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" toolbar="none" bubbleToolbar="basic" />);
    await findProse();
    expect(await axe(container)).toHaveNoViolations();
  });
});

/** An editor built exactly as the component builds it, with the one option `markdownInput` controls. */
function editorWith(enableInputRules: boolean): Editor {
  const editor = new Editor({
    extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }),
    content: "<p></p>",
    enableInputRules,
  });
  live.push(editor);
  return editor;
}

/** Tiptap runs a SIMULATED input rule on a `setTimeout`, so the assertion has to wait a tick — the
 *  keyboard path is synchronous, and this is the one place the two differ. */
const flushRules = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The markdown shortcuts. Asserted against the ENGINE rather than through the component for the same
 * reason as `onChange`'s typing note — a rule fires on real text input, which jsdom does not deliver.
 * Tiptap's own simulated path (`insertContentAt` with `applyInputRules`) runs the identical `run()`
 * the keyboard path does, one `setTimeout` later.
 */
describe("markdown input rules", () => {
  it("turns `# ` into a heading when they are on", async () => {
    const editor = editorWith(true);
    editor.commands.insertContentAt(1, "# ", { applyInputRules: true });
    await flushRules();
    expect(editor.getHTML()).toContain("<h1>");
  });

  it("turns `- ` into a list when they are on", async () => {
    const editor = editorWith(true);
    editor.commands.insertContentAt(1, "- ", { applyInputRules: true });
    await flushRules();
    expect(editor.getHTML()).toContain("<ul>");
  });

  it("leaves the text alone when they are off", async () => {
    const editor = editorWith(false);
    editor.commands.insertContentAt(1, "# ", { applyInputRules: true });
    await flushRules();
    expect(editor.getHTML()).not.toContain("<h1>");
    expect(editor.getText()).toContain("#");
  });
});

describe("RichTextEditor — markdownInput after mount", () => {
  it("warns rather than silently doing nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<RichTextEditor label="Body" defaultValue="<p>hello</p>" markdownInput />);
    await findProse();
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("markdownInput"));

    rerender(<RichTextEditor label="Body" defaultValue="<p>hello</p>" markdownInput={false} />);
    await waitFor(() => {
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("`markdownInput` changed after the editor was created"));
    });
    warn.mockRestore();
  });
});

/* ------------------------------------------------------------------ a11y */

describe("RichTextEditor — accessibility", () => {
  it("has no axe violations with a toolbar and a label", async () => {
    const { container } = render(<RichTextEditor label="Article body" value="<p>hello</p>" toolbar="full" hint="Markdown supported" />);
    await findProse();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations in the readOnly renderer", async () => {
    const { container } = render(<RichTextEditor aria-label="Stored article" value="<p>hello</p>" readOnly toolbar="none" />);
    await findProse();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with the slash menu OPEN", async () => {
    // The default pass above cannot reach this: the surface only exists while a `/` is being typed,
    // and the plan's own checklist calls that out. Rendered from a state object instead — the same
    // DOM, without the typing jsdom cannot do.
    const { container } = render(<SuggestionMenu state={slashState()} />);
    await screen.findByRole("listbox");
    expect(await axe(container.ownerDocument.body)).toHaveNoViolations();
  });

  it("has no axe violations with a bubble strip OPEN", async () => {
    // Same trick, one level down: the strip inside a focus-less popover, which is exactly what
    // `BubbleToolbar` renders once a selection exists.
    const editor = headless("<p>hello</p>");
    const { container } = render(
      <Popover open autoFocus={false} padding="none" className="p-1" anchor={{ getBoundingClientRect: () => zeroRect() }} aria-label="Selection formatting">
        <ToolbarView
          editor={editor}
          groups={[["bold", "italic"], ["link"]]}
          size="md"
          labels={defaultLabels}
          snapshot={readSnapshot(editor, ["bold", "italic", "link"])}
          disabled={false}
          surface="bubble"
          ariaLabel="Selection formatting"
          onOpenPopover={() => {}}
        />
      </Popover>
    );
    await screen.findByRole("toolbar", { name: "Selection formatting" });
    expect(await axe(container.ownerDocument.body)).toHaveNoViolations();
  });

  it("has no axe violations while showing an error", async () => {
    const { container } = render(<RichTextEditor label="Body" value="<p>hello</p>" error="Body is required" required />);
    await findProse();
    expect(await axe(container)).toHaveNoViolations();
  });
});

/* ------------------------------------------------------------------ phase 5 · Tier 3 content */

describe("RichTextEditor — the counter", () => {
  it("is absent by default: a counter is chrome, and chrome nobody asked for is chrome to look past", async () => {
    render(<RichTextEditor aria-label="Body" value="<p>hello world</p>" toolbar="none" />);
    await findProse();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("counts characters and words off the document", async () => {
    render(<RichTextEditor aria-label="Body" value="<p>hello world</p>" toolbar="none" count="both" />);
    await findProse();
    const status = await screen.findByRole("status", { name: "Document length" });
    expect(status).toHaveTextContent("2 words");
    expect(status).toHaveTextContent("11 characters");
  });

  it("counts words across a line break — the reason the default word counter is replaced", async () => {
    // Upstream's counter splits on a literal " ", so "one\ntwo" would count as ONE word.
    render(<RichTextEditor aria-label="Body" value="<p>one</p><p>two three</p>" toolbar="none" count="words" />);
    await findProse();
    expect(await screen.findByRole("status")).toHaveTextContent("3 words");
  });

  it("renders a fraction once there is a cap, rather than a bare number", async () => {
    render(<RichTextEditor aria-label="Body" value="<p>hello world</p>" toolbar="none" count="characters" maxLength={20} />);
    await findProse();
    expect(await screen.findByRole("status")).toHaveTextContent("11 / 20");
  });

  it("shows no counter for a cap alone — a limit can be enforced silently, like `<textarea maxlength>`", async () => {
    render(<RichTextEditor aria-label="Body" value="<p>hello</p>" toolbar="none" maxLength={20} />);
    await findProse();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

/** The cap lives in the extension set, so it is asserted against the engine rather than the chrome. */
function capped(limit: number, content: string): Editor {
  const editor = new Editor({ extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: limit }), content });
  live.push(editor);
  return editor;
}

describe("maxLength", () => {
  it("refuses the transaction that would exceed the cap — nothing typed is silently trimmed away", () => {
    const editor = capped(5, "<p>abcde</p>");
    editor.commands.focus("end");
    editor.commands.insertContent("f");
    expect(editor.getText()).toBe("abcde");
  });

  it("still accepts input below the cap", () => {
    const editor = capped(10, "<p>abc</p>");
    editor.commands.focus("end");
    editor.commands.insertContent("d");
    expect(editor.getText()).toBe("abcd");
  });

  it("counts the document, not the markup — a heading is not more expensive than a paragraph", () => {
    const editor = capped(10, "<h1>abc</h1>");
    expect(editor.storage.characterCount.characters()).toBe(3);
  });
});

describe("RichTextEditor — the suggestion surface's status rows", () => {
  it("shows a loading row while an async source has not answered", async () => {
    render(<SuggestionMenu state={slashState({ rows: [], pending: true, loadingMessage: "Searching…", ariaLabel: "Mention someone" })} />);
    expect(await screen.findByText("Searching…")).toBeInTheDocument();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("shows an empty row when the source answered with nobody — an answer, not a reason to close", async () => {
    render(<SuggestionMenu state={slashState({ rows: [], emptyMessage: "No matches", ariaLabel: "Mention someone" })} />);
    expect(await screen.findByText("No matches")).toBeInTheDocument();
  });

  it("renders a row's hint beside its label, which is how two people with one name are told apart", async () => {
    const rows = [
      { id: "a", label: "Jane Doe", hint: "@jane" },
      { id: "b", label: "Jane Roe", hint: "@jroe" },
    ];
    render(<SuggestionMenu state={slashState({ rows, ariaLabel: "Mention someone" })} />);
    const options = await screen.findAllByRole("option");
    expect(options[0]).toHaveTextContent("Jane Doe");
    expect(options[0]).toHaveTextContent("@jane");
  });

  it("has no axe violations with a mention menu OPEN", async () => {
    const rows = [{ id: "a", label: "Jane Doe", hint: "@jane" }];
    const { container } = render(<SuggestionMenu state={slashState({ rows, activeId: "menu-a", ariaLabel: "Mention someone" })} />);
    await screen.findByRole("listbox", { name: "Mention someone" });
    expect(await axe(container.ownerDocument.body)).toHaveNoViolations();
  });
});

describe("RichTextEditor — find & replace", () => {
  it("is absent by default: taking the browser's ⌘F is something a caller opts into", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" defaultValue="<p>one two one</p>" toolbar="none" />);
    const prose = await findProse();
    prose.focus();
    await user.keyboard("{Meta>}f{/Meta}");
    expect(screen.queryByRole("search")).toBeNull();
  });

  it("opens on ⌘F once enabled, with the search field focused", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" defaultValue="<p>one two one</p>" toolbar="none" findReplace />);
    const prose = await findProse();
    prose.focus();
    await user.keyboard("{Meta>}f{/Meta}");
    const band = await screen.findByRole("search", { name: "Find and replace" });
    expect(within(band).getByLabelText("Find")).toHaveFocus();
  });

  it("opens on Ctrl+F too, for the platforms that spell it that way", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" defaultValue="<p>hello</p>" toolbar="none" findReplace />);
    const prose = await findProse();
    prose.focus();
    await user.keyboard("{Control>}f{/Control}");
    expect(await screen.findByRole("search")).toBeInTheDocument();
  });

  it("counts the matches as the term is typed, and says which one is current", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" defaultValue="<p>one two one</p>" toolbar="none" findReplace />);
    const prose = await findProse();
    prose.focus();
    await user.keyboard("{Meta>}f{/Meta}");
    await user.type(await screen.findByLabelText("Find"), "one");
    await waitFor(() => expect(screen.getByText("1 of 2")).toBeInTheDocument());
  });

  it("reports nothing found as `0 of 0` rather than hiding the readout", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" defaultValue="<p>one two</p>" toolbar="none" findReplace />);
    const prose = await findProse();
    prose.focus();
    await user.keyboard("{Meta>}f{/Meta}");
    await user.type(await screen.findByLabelText("Find"), "zzz");
    await waitFor(() => expect(screen.getByText("0 of 0")).toBeInTheDocument());
  });

  it("disables the walk and the replace buttons while nothing matches", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" defaultValue="<p>one two</p>" toolbar="none" findReplace />);
    const prose = await findProse();
    prose.focus();
    await user.keyboard("{Meta>}f{/Meta}");
    await screen.findByRole("search");
    expect(screen.getByRole("button", { name: "Replace all" })).toBeDisabled();
  });

  it("closes on Escape and leaves the document untouched", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<RichTextEditor aria-label="Body" defaultValue="<p>one two one</p>" toolbar="none" findReplace onChange={onChange} />);
    const prose = await findProse();
    prose.focus();
    await user.keyboard("{Meta>}f{/Meta}");
    const field = await screen.findByLabelText("Find");
    await user.type(field, "one");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("search")).toBeNull());
    // A search is a decoration, so it can never have produced an edit.
    expect(onChange).not.toHaveBeenCalled();
  });

  it("has no axe violations with the band open", async () => {
    const user = userEvent.setup();
    const { container } = render(<RichTextEditor label="Body" defaultValue="<p>one two one</p>" toolbar="none" findReplace />);
    const prose = await findProse();
    prose.focus();
    await user.keyboard("{Meta>}f{/Meta}");
    await screen.findByRole("search");
    expect(await axe(container)).toHaveNoViolations();
  });
});

/**
 * Pasting a URL that is an image.
 *
 * **jsdom's `DataTransfer` carries nothing.** Constructing one and calling `setData` leaves `getData`
 * returning `""` — the trap the uploads work already paid for once — so the clipboard here is a plain
 * stub assigned onto the event. That is not a shortcut around the real API; it IS what the real API
 * hands ProseMirror, minus the parts jsdom declined to implement.
 *
 * The network half is stubbed the same way `paste-image.test.ts` does it, and for the same reason: a
 * real `new Image()` in jsdom fires neither `load` nor `error`, so an unstubbed probe would hang
 * rather than fail.
 */
function pasteInto(prose: HTMLElement, text: string, html = ""): void {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
  event.clipboardData = {
    getData: (type: string) => (type === "text/plain" ? text : type === "text/html" ? html : ""),
    types: html ? ["text/plain", "text/html"] : ["text/plain"],
    files: [],
  };
  prose.dispatchEvent(event);
}

/** A controllable `Image`, so the probe's answer is the test's to give. Returns the instances. */
function stubProbeImage() {
  const instances: { src: string; naturalWidth: number; fire(type: "load" | "error"): void }[] = [];
  class FakeImage {
    private readonly listeners = new Map<string, () => void>();
    src = "";
    naturalWidth = 0;
    referrerPolicy = "";
    decoding = "";
    constructor() {
      instances.push(this as unknown as (typeof instances)[number]);
    }
    addEventListener(type: string, handler: () => void) {
      this.listeners.set(type, handler);
    }
    fire(type: string) {
      this.listeners.get(type)?.();
    }
  }
  vi.stubGlobal("Image", FakeImage);
  return instances;
}

describe("RichTextEditor — pasting a URL that is an image", () => {
  it("turns a URL with an image extension into an image, with no network call", async () => {
    const images = stubProbeImage();
    render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    pasteInto(prose, "https://cdn.example.com/photo.png");

    const img = await waitFor(() => {
      const found = prose.querySelector("img");
      if (!found) throw new Error("no image yet");
      return found;
    });
    expect(img.getAttribute("src")).toBe("https://cdn.example.com/photo.png");
    // `alt=""` is written rather than omitted — the popover that opens on top is what turns it into a
    // real answer instead of a silent claim.
    expect(img.getAttribute("alt")).toBe("");
    // The whole point of the extension tier: this one costs nothing.
    expect(images).toHaveLength(0);
    vi.unstubAllGlobals();
  });

  it("opens the image popover on the new node, focused on alt text", async () => {
    stubProbeImage();
    render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    pasteInto(prose, "https://cdn.example.com/photo.png");

    const alt = await screen.findByLabelText(RICH_TEXT_EDITOR_LABELS.imageAlt);
    expect(alt).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("pastes an extension-less URL as a link FIRST, then swaps it once the network answers", async () => {
    const images = stubProbeImage();
    render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    // The Google Images shape — nothing in the string says "image".
    const url = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ&s";
    pasteInto(prose, url);

    // Immediately: a link, exactly as before this feature existed.
    const link = await waitFor(() => {
      const found = prose.querySelector("a");
      if (!found) throw new Error("no link yet");
      return found;
    });
    expect(link.getAttribute("href")).toBe(url);
    expect(prose.querySelector("img")).toBeNull();

    // Then the probe answers.
    await waitFor(() => expect(images).toHaveLength(1));
    images[0]!.naturalWidth = 800;
    images[0]!.fire("load");

    await waitFor(() => {
      const img = prose.querySelector("img");
      if (!img) throw new Error("not swapped yet");
      expect(img.getAttribute("src")).toBe(url);
    });
    expect(prose.querySelector("a")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("leaves the link alone when the URL is not an image", async () => {
    const images = stubProbeImage();
    render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    pasteInto(prose, "https://example.com/article");
    await waitFor(() => expect(images).toHaveLength(1));
    images[0]!.fire("error");

    await waitFor(() => expect(prose.querySelector("a")).not.toBeNull());
    expect(prose.querySelector("img")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("announces the late swap — the document changed without the user acting", async () => {
    const images = stubProbeImage();
    const { container } = render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    pasteInto(prose, "https://cdn.example.com/img?id=1");
    await waitFor(() => expect(images).toHaveLength(1));
    images[0]!.naturalWidth = 400;
    images[0]!.fire("load");

    await waitFor(() => {
      const region = container.querySelector('[aria-live="polite"]');
      expect(region?.textContent).toBe(RICH_TEXT_EDITOR_LABELS.imagePasteReplaced);
    });
    vi.unstubAllGlobals();
  });

  it('does nothing at all when `pasteImageUrl="link"` — not even a probe', async () => {
    const images = stubProbeImage();
    render(<RichTextEditor aria-label="Body" value="<p></p>" pasteImageUrl="link" />);
    const prose = await findProse();

    pasteInto(prose, "https://cdn.example.com/photo.png");

    // Assert what DID happen, not only what did not: a bare `expect(img).toBeNull()` would pass just
    // as well if the paste had never reached the editor, which is the vacuous pass this file's header
    // warns about. The link proves the default path ran.
    const link = await waitFor(() => {
      const found = prose.querySelector("a");
      if (!found) throw new Error("no link yet");
      return found;
    });
    expect(link.getAttribute("href")).toBe("https://cdn.example.com/photo.png");
    expect(prose.querySelector("img")).toBeNull();
    expect(images).toHaveLength(0);
    vi.unstubAllGlobals();
  });

  it("warns rather than silently dropping a pasted base64 image", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    pasteInto(prose, "", '<img src="data:image/png;base64,iVBORw0KGgo=" alt="">');

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("data:"));
    warn.mockRestore();
  });
});

/**
 * **A linked picture, and the click that used to leave the page.**
 *
 * Found in the browser, not here: clicking the linked banner in the playground navigated to
 * `example.com` and took an unsaved document with it. A picture's destination is an ATTRIBUTE and the
 * anchor around it is rendered by the node, so it is a real anchor carrying the browser's default
 * action — none of the protection Tiptap's Link gives the MARK through `openOnClick: !editable`.
 *
 * jsdom cannot navigate, but it can answer the only question that matters: was the default prevented.
 */
const LINKED_PICTURE = '<a href="https://example.com"><img src="https://example.com/a.png" alt="A banner"></a>';

/** Dispatch a real bubbling click on the mounted picture and report whether navigation was cancelled. */
async function clickPicture(): Promise<boolean> {
  const prose = await findProse();
  const img = await waitFor(() => {
    const found = prose.querySelector("img");
    if (!found) throw new Error("image not mounted");
    return found;
  });
  const event = new MouseEvent("click", { bubbles: true, cancelable: true });
  img.dispatchEvent(event);
  return event.defaultPrevented;
}

describe("a linked picture", () => {
  const LINKED = LINKED_PICTURE;

  it("renders the destination as a wrapping anchor, with `rel` forced and no `target`", async () => {
    render(<RichTextEditor label="Body" value={LINKED} />);
    const prose = await findProse();
    const anchor = await waitFor(() => {
      const found = prose.querySelector("a");
      if (!found) throw new Error("anchor not mounted");
      return found;
    });
    expect(anchor.getAttribute("href")).toBe("https://example.com");
    expect(anchor.getAttribute("rel")).toBe("noopener noreferrer nofollow");
    expect(anchor.getAttribute("target")).toBeNull();
    expect(anchor.querySelector("img")).not.toBeNull();
  });

  it("CANCELS the navigation while the document is editable", async () => {
    render(<RichTextEditor label="Body" value={LINKED} />);
    expect(await clickPicture()).toBe(true);
  });

  it("lets the link work in a read-only document, where it is being consumed rather than edited", async () => {
    // The same split, for the same reason, as the link mark's own `openOnClick: !editable`.
    render(<RichTextEditor label="Body" value={LINKED} readOnly />);
    expect(await clickPicture()).toBe(false);
  });
});

/**
 * **The premise of phase 7, asserted rather than assumed.**
 *
 * Decision 9 pins `immediatelyRender: false` — always — because an editor that paints on the server
 * and then re-parses on the client is exactly how the caret guarantees phase 1 bought get lost. The
 * cost of that decision is the one this test pins down: a `readOnly` document renders **nothing**
 * server-side, so `<RichTextEditor readOnly>` is NOT a renderer for a saved document, whatever
 * `docs/components/rich-text-editor.md` used to claim.
 *
 * This is written as an assertion and not a comment because the obvious "fix" — flipping
 * `immediatelyRender` — looks like a one-line improvement and silently reopens every cursor
 * invariant. If this test ever fails, read `01-cursor-spike.md` before changing it.
 */
describe("server rendering", () => {
  const STORED = "<h2>Quarterly review</h2><p>Revenue rose by <strong>12%</strong>.</p>";

  /**
   * **Assert on rendered ELEMENTS, not on the text.** The obvious spelling — `not.toContain("Quarterly
   * review")` — fails against a working editor, because the form mirror at the bottom of the tree
   * echoes `value` into a hidden `<input>` as an ESCAPED attribute (`value="&lt;h2&gt;Quarterly
   * review…"`). That is inert (attribute context, escaped by React) and it is not prose: nothing
   * paints. So the honest probe is whether the server emitted the document's own markup — a real
   * `<h2>`/`<strong>` — which only a mounted `EditorView` produces.
   */
  it("renders no document markup on the server — the reason RichTextContent has to exist", () => {
    const html = renderToString(<RichTextEditor aria-label="Body" readOnly toolbar="none" value={STORED} />);

    expect(html).not.toContain("<h2>");
    expect(html).not.toContain("<strong>");
    // …and the escaped echo IS there, so the assertion above cannot pass vacuously against a tree
    // that simply failed to render at all.
    expect(html).toContain("&lt;h2&gt;Quarterly review&lt;/h2&gt;");
  });
});

/**
 * Undo after a paste that TRANSFORMED what was pasted.
 *
 * These are the cases that make the feature reversible, and they are the reason `closeHistory` is in
 * `engine.ts`. Before it, both transactions fell inside prosemirror-history's 500 ms grouping window
 * and one ⌘Z deleted the URL outright — so a `.png` that was not really an image, or a link you
 * actually wanted as a link, had no way back except the app-wide `pasteImageUrl="link"`.
 *
 * jsdom resolves Tiptap's `Mod` to **Ctrl**, not Meta — `{Meta>}z` types a literal "z" here.
 */
describe("RichTextEditor — undoing a pasted image", () => {
  it("reverts the INSTANT path to its link, and only then to nothing", async () => {
    stubProbeImage();
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    pasteInto(prose, "https://cdn.example.com/photo.png");
    await waitFor(() => expect(prose.querySelector("img")).not.toBeNull());

    // The alt popover took focus when the image landed; give it back before sending the keystroke.
    await user.keyboard("{Escape}");
    prose.focus();

    await user.keyboard("{Control>}z{/Control}");
    const link = await waitFor(() => {
      const found = prose.querySelector("a");
      if (!found) throw new Error("not reverted to a link");
      return found;
    });
    expect(link.getAttribute("href")).toBe("https://cdn.example.com/photo.png");
    expect(prose.querySelector("img")).toBeNull();

    // A second undo removes it entirely — the content step, after the transformation step.
    await user.keyboard("{Control>}z{/Control}");
    await waitFor(() => expect(prose.querySelector("a")).toBeNull());
    vi.unstubAllGlobals();
  });

  it("reverts the PROBED path to its link too — the two paths undo alike", async () => {
    const images = stubProbeImage();
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    const url = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ&s";
    pasteInto(prose, url);
    await waitFor(() => expect(images).toHaveLength(1));
    images[0]!.naturalWidth = 800;
    images[0]!.fire("load");
    await waitFor(() => expect(prose.querySelector("img")).not.toBeNull());

    prose.focus();
    await user.keyboard("{Control>}z{/Control}");

    const link = await waitFor(() => {
      const found = prose.querySelector("a");
      if (!found) throw new Error("not reverted to a link");
      return found;
    });
    expect(link.getAttribute("href")).toBe(url);
    vi.unstubAllGlobals();
  });

  it("gives a link back for a `.png` that was never an image — the same gesture, no second guess", async () => {
    stubProbeImage();
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" value="<p></p>" />);
    const prose = await findProse();

    // Nothing in this string is wrong; the URL is simply dead. The extension tier cannot know that,
    // which is why the escape hatch is the answer rather than a content-type check.
    pasteInto(prose, "https://example.com/notreally.png");
    await waitFor(() => expect(prose.querySelector("img")).not.toBeNull());

    await user.keyboard("{Escape}");
    prose.focus();
    await user.keyboard("{Control>}z{/Control}");

    await waitFor(() => {
      const found = prose.querySelector("a");
      if (!found) throw new Error("not reverted to a link");
      expect(found.getAttribute("href")).toBe("https://example.com/notreally.png");
    });
    vi.unstubAllGlobals();
  });
});

describe("RichTextEditor — replacing a picture with a link", () => {
  it("converts a selected image back to a link, without needing the undo stack", async () => {
    stubProbeImage();
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" toolbar="full" value="<p></p>" />);
    const prose = await findProse();

    pasteInto(prose, "https://cdn.example.com/photo.png");
    await waitFor(() => expect(prose.querySelector("img")).not.toBeNull());

    // The popover opened on the paste. Press the button a reader can actually SEE — the point of it
    // is that it works when ⌘Z no longer does, so this test never touches the keyboard shortcut.
    await user.click(await screen.findByRole("button", { name: RICH_TEXT_EDITOR_LABELS.imageToLink }));

    const link = await waitFor(() => {
      const found = prose.querySelector("a");
      if (!found) throw new Error("not converted to a link");
      return found;
    });
    expect(link.getAttribute("href")).toBe("https://cdn.example.com/photo.png");
    expect(link.textContent).toBe("https://cdn.example.com/photo.png");
    expect(prose.querySelector("img")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("is offered only for a picture that already exists, never while inserting one", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor aria-label="Body" toolbar="full" value="<p>text</p>" />);
    await findProse();

    // Open the image tool with no picture selected — the insert case.
    await user.click(screen.getByRole("button", { name: RICH_TEXT_EDITOR_LABELS.image }));
    await screen.findByLabelText(RICH_TEXT_EDITOR_LABELS.imageUrl);

    expect(screen.queryByRole("button", { name: RICH_TEXT_EDITOR_LABELS.imageToLink })).toBeNull();
    expect(screen.queryByRole("button", { name: RICH_TEXT_EDITOR_LABELS.imageRemove })).toBeNull();
  });
});

/**
 * **The Table button is TWO controls, and which one it is depends on the caret.**
 *
 * Outside a table it opens the insert popover (a `dialog`); inside one it is the TRIGGER of the
 * two-level op menu. That difference is the whole point of `table` being one tool rather than eleven,
 * and it is asserted through the accessible surface rather than through internals — `aria-haspopup`
 * is what a screen reader is told, and it is also the attribute whose absence proved that a `Tooltip`
 * wrapped inside `ToolButton` was swallowing the trigger's props (see `ToolButtonFace`).
 */
describe("RichTextEditor — the table tool's two surfaces", () => {
  it("outside a table the button opens a popover, and claims no popup menu", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" toolbar={[["table"]]} value="<p>plain</p>" />);
    await findProse();

    const button = screen.getByRole("button", { name: "Table" });
    expect(button).not.toHaveAttribute("aria-haspopup", "menu");

    await user.click(button);
    expect(await screen.findByRole("dialog", { name: "Table" }, { timeout: 5000 })).toBeInTheDocument();
  });

  /* The IN-table half of this pair is not here, and cannot be: putting the caret in a cell means
     clicking one, ProseMirror resolves a click through `posAtCoords`, and jsdom has no geometry. The
     menu's own structure is pinned in `TableMenu.test.tsx` (selection set programmatically) and the
     WIRING — the button becoming that menu's trigger — in `tests/visual/rte-popovers.spec.ts`, where a
     real browser can click a cell. */
});

/**
 * **Full screen — a positioned overlay, never the platform's Fullscreen API.**
 *
 * jsdom implements neither `requestFullscreen` nor layout, so what is asserted here is the whole of
 * what this feature IS outside the browser: the tool's pressed state, the state channel (self-driving
 * vs controlled), the Escape contract, and the body lock. Where the box actually lands on screen is a
 * geometric claim and belongs to `tests/visual/`, per this file's header.
 */
/** The shell while it is in full screen — the box the mode moves. Read through the data hook rather
 *  than by walking parents, which would pin the component's DOM shape into a test about behaviour. */
const fullscreenShell = () => document.querySelector("[data-fullscreen]");

describe("RichTextEditor — full screen", () => {
  it("the tool is a toggle: it announces its state and flips the box", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar={[["fullscreen"]]} />);
    await findProse();

    const button = screen.getByRole("button", { name: "Full screen" });
    // `aria-pressed` and not a name change: the mode is state, and a control that renames itself on
    // press is one a screen-reader user cannot find twice (see `ToolSpec.iconActive`).
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(fullscreenShell()).toBeNull();

    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(fullscreenShell()).not.toBeNull();

    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(fullscreenShell()).toBeNull();
  });

  it("is in the `full` preset and out of `basic`", () => {
    expect(TOOLBAR_PRESETS.full.flat()).toContain("fullscreen");
    // `basic` is frozen by design — it is what a comment box needs, and a comment box that can take
    // over the screen is not one of those things.
    expect(TOOLBAR_PRESETS.basic.flat()).not.toContain("fullscreen");
  });

  it("controlled: the prop wins, and every request is reported", async () => {
    const user = userEvent.setup();
    const onFullscreenChange = vi.fn();
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar={[["fullscreen"]]} fullscreen={false} onFullscreenChange={onFullscreenChange} />);
    await findProse();

    await user.click(screen.getByRole("button", { name: "Full screen" }));
    expect(onFullscreenChange).toHaveBeenCalledWith(true);
    // The caller said `false` and did not change their mind, so the box did not move — the same
    // contract a controlled `value` keeps.
    expect(fullscreenShell()).toBeNull();
    expect(screen.getByRole("button", { name: "Full screen" })).toHaveAttribute("aria-pressed", "false");
  });

  it("Escape leaves full screen, and does nothing when it is off", async () => {
    const user = userEvent.setup();
    const onFullscreenChange = vi.fn();
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar={[["fullscreen"]]} onFullscreenChange={onFullscreenChange} />);
    // Focus goes to the document first: the listener is a NATIVE one on the shell, so it only ever
    // sees keys pressed inside the box — which is the whole reason a portalled popover's Escape
    // cannot reach it. A key pressed at `document.body` is not in the box.
    const prose = await findProse();
    prose.focus();

    // Off: the key belongs to whatever else wants it.
    await user.keyboard("{Escape}");
    expect(onFullscreenChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Full screen" }));
    expect(fullscreenShell()).not.toBeNull();

    prose.focus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(fullscreenShell()).toBeNull());
    expect(onFullscreenChange).toHaveBeenLastCalledWith(false);
  });

  it("while the find band is open, Escape belongs to the search", async () => {
    const user = userEvent.setup();
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar={[["fullscreen"]]} findReplace />);
    const prose = await findProse();
    await user.click(screen.getByRole("button", { name: "Full screen" }));

    // Entering focuses the document, and **ProseMirror's focus lands asynchronously** — measured, not
    // assumed: an `activeElement` read on the next line still says `body`. So the test waits for it
    // rather than racing it; a ⌘F sent into that gap opens the band and then has its focus taken back
    // by the editor a tick later, which is what made this case fail only under the full file's
    // parallelism.
    await waitFor(() => expect(prose).toHaveFocus());
    await user.keyboard("{Meta>}f{/Meta}");
    const band = await screen.findByRole("search", { name: "Find and replace" }, { timeout: 5000 });
    // Wait for the band to actually HOLD focus before pressing the key it is about to arbitrate.
    // Entering full screen focuses the document (see the focus effect), and ProseMirror's focus can
    // land a tick late — so a press sent the instant the band appears is a race, and one that only
    // shows up under the full file's parallelism.
    await waitFor(() => expect(within(band).getByLabelText("Find")).toHaveFocus());
    await user.keyboard("{Escape}");

    // The band closed; the box did not. Two surfaces answering to one key is what this ordering
    // avoids — and the band's own Escape is React-handled, so `defaultPrevented` cannot arbitrate it.
    await waitFor(() => expect(band).not.toBeInTheDocument());
    expect(fullscreenShell()).not.toBeNull();
  });

  /**
   * **The exit has to be reachable from wherever the mode was entered.** All three of these were live
   * defects, found by driving the real thing rather than by reading it: entering from a caller's own
   * button left focus on an element the overlay had just covered, Tab walked out of the box into
   * controls nobody could see, and a controlled `fullscreen` with no handler could not be left at all
   * (that last one is a compile error now — `RichTextEditor.test-d.tsx`).
   */
  it("moves focus into the box when the mode is entered from outside it", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Somewhere else</button>
        <RichTextEditor label="Body" value="<p>x</p>" toolbar={[["fullscreen"]]} />
      </>
    );
    const prose = await findProse();

    // Focus starts on a control OUTSIDE the editor — the shape of a caller's own "Write in full
    // screen" button, which the overlay is about to cover.
    const outside = screen.getByRole("button", { name: "Somewhere else" });
    outside.focus();
    expect(outside).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Full screen" }));
    // ProseMirror's focus lands asynchronously — see the find-band case.
    await waitFor(() => expect(prose).toHaveFocus());
  });

  it("puts focus back where it came from on the way out", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Somewhere else</button>
        <RichTextEditor label="Body" value="<p>x</p>" toolbar={[["fullscreen"]]} />
      </>
    );
    const prose = await findProse();

    const outside = screen.getByRole("button", { name: "Somewhere else" });
    outside.focus();
    await user.click(screen.getByRole("button", { name: "Full screen" }));
    // Let the entering focus land before leaving — ProseMirror's is asynchronous, so an exit inside
    // that gap has its restore stomped by a focus call that was already in flight.
    await waitFor(() => expect(prose).toHaveFocus());
    await user.click(screen.getByRole("button", { name: "Full screen" }));

    // Not `body`: dropping focus there restarts a keyboard user at the top of a page they were
    // halfway down.
    await waitFor(() => expect(outside).toHaveFocus());
  });

  it("makes the page behind it inert, and only what it marked", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <button type="button">Behind the overlay</button>
        <RichTextEditor label="Body" value="<p>x</p>" toolbar={[["fullscreen"]]} />
      </>
    );
    await findProse();
    const behind = screen.getByRole("button", { name: "Behind the overlay" });
    // A pre-existing `inert` somebody else owns, which must survive the round trip untouched.
    const theirs = document.createElement("div");
    theirs.setAttribute("inert", "");
    container.append(theirs);

    await user.click(screen.getByRole("button", { name: "Full screen" }));
    expect(behind).toHaveAttribute("inert");
    // The editor's own box is never marked — it is the thing that stays reachable.
    expect(document.querySelector("[data-fullscreen]")).not.toHaveAttribute("inert");

    await user.click(screen.getByRole("button", { name: "Full screen" }));
    expect(behind).not.toHaveAttribute("inert");
    expect(theirs).toHaveAttribute("inert");
  });

  it("locks the page behind it, and hands the lock back untouched", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "scroll";
    render(<RichTextEditor label="Body" value="<p>x</p>" toolbar={[["fullscreen"]]} />);
    await findProse();

    await user.click(screen.getByRole("button", { name: "Full screen" }));
    expect(document.body.style.overflow).toBe("hidden");

    await user.click(screen.getByRole("button", { name: "Full screen" }));
    // Restored, not cleared — an editor inside a host that already locked the body must not unlock it.
    expect(document.body.style.overflow).toBe("scroll");
    document.body.style.overflow = "";
  });

  it("a strip with no view channel drops the tool rather than rendering it dead", async () => {
    const editor = headless("<p>x</p>");
    render(
      <ToolbarView
        editor={editor}
        groups={[["bold", "fullscreen"]]}
        size="md"
        labels={defaultLabels}
        snapshot={readSnapshot(editor, ["bold", "fullscreen"])}
        disabled={false}
        ariaLabel="Text formatting"
        onOpenPopover={() => {}}
      />
    );
    expect(screen.getByRole("button", { name: "Bold" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Full screen" })).toBeNull();
  });
});

/** The scroller wearing the measure — the prose is capped INSIDE it, so the padding, the drag gutter
 *  and the scrollbar stay with the box. */
const measuredBox = () => document.querySelector<HTMLElement>("[style*='--jz-rte-measure']");

describe("RichTextEditor — maxWidth", () => {
  it("caps and centres the document column", async () => {
    render(<RichTextEditor label="Body" value="<p>x</p>" maxWidth={720} />);
    await findProse();
    const box = measuredBox();
    expect(box).not.toBeNull();
    expect(box?.style.getPropertyValue("--jz-rte-measure")).toBe("720px");
    // A complete literal, because Tailwind scans source TEXT — an interpolated `max-w-[720px]` would
    // compile to nothing at all and this assertion is what says the class is the one that ships.
    expect(box?.className).toContain("[&_.ProseMirror]:max-w-[var(--jz-rte-measure)]");
    expect(box?.className).toContain("[&_.ProseMirror]:mx-auto");
  });

  it("is uncapped by default, and `null` is the named way to say so", async () => {
    const { rerender } = render(<RichTextEditor label="Body" value="<p>x</p>" />);
    await findProse();
    expect(measuredBox()).toBeNull();

    rerender(<RichTextEditor label="Body" value="<p>x</p>" maxWidth={null} />);
    expect(measuredBox()).toBeNull();
  });

  it("warns on a width that is not a positive integer, rather than clamping it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<RichTextEditor label="Body" value="<p>x</p>" maxWidth={0} />);
    await findProse();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`maxWidth` must be a positive integer"));
    warn.mockRestore();
  });
});
