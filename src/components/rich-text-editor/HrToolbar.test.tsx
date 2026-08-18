import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { HrToolbar } from "./HrToolbar";
import { RICH_TEXT_EDITOR_LABELS } from "./labels";

import type { RICH_TEXT_EDITOR_LABELS as LabelTable } from "./labels";
import type { LabelReader } from "../../lib/labels";

/**
 * The strip is mounted DIRECTLY rather than through `<RichTextEditor>`, and that is a jsdom fact
 * rather than a preference: reaching a rule in the real component means clicking it, ProseMirror
 * resolves a click through `posAtCoords`, and jsdom has no geometry to resolve. Selecting the node
 * programmatically is the same state a click produces, minus the part jsdom cannot do — which is why
 * this file exists at all where `ImageToolbar` and `TableToolbar` have no jsdom coverage.
 */
const labels = RICH_TEXT_EDITOR_LABELS as unknown as LabelReader<typeof LabelTable>;

/** Torn down by the registry — see `image.test.ts`: a `destroy()` on the last line is skipped whenever
 *  an assertion above it throws, and an undestroyed view leaves a timer running past teardown. */
const live: Editor[] = [];

/** Torn down by the registry — see `image.test.ts`: a `destroy()` on the last line is skipped whenever
 *  an assertion above it throws, and an undestroyed view leaves a timer running past teardown. */
afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
});

/** An editor whose only rule is SELECTED and whose view is focused — the strip's whole precondition
 *  (ProseMirror keeps a selection through a blur, so the selection alone is not enough). */
function makeEditor(content: string): Editor {
  // **Mounted into the document, not detached.** `useEditorFocus` listens for the editor's own
  // `focus` event, which ProseMirror emits from a real DOM focus — an editor built with no `element`
  // has a view whose `dom` is in no document, so `commands.focus()` fires nothing and the strip's
  // second precondition can never become true. Measured: every assertion below failed on an empty
  // body until this line existed.
  const element = document.createElement("div");
  document.body.append(element);
  const editor = new Editor({
    element,
    extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }),
    content,
  });
  live.push(editor);
  return editor;
}

function selectTheRule(content = "<p>a</p><hr><p>b</p>"): Editor {
  const editor = makeEditor(content);
  let pos = -1;
  editor.state.doc.descendants((node, at) => {
    if (node.type.name === "horizontalRule") pos = at;
  });
  expect(pos).toBeGreaterThanOrEqual(0);
  editor.commands.setNodeSelection(pos);
  editor.commands.focus();
  return editor;
}

function mount(editor: Editor, onOpenPopover = vi.fn()) {
  render(<HrToolbar editor={editor} size="md" labels={labels} onOpenPopover={onOpenPopover} />);
  return onOpenPopover;
}

const strip = () => screen.findByRole("toolbar", { name: "Divider options" });

describe("HrToolbar", () => {
  it("appears over a selected divider, offering every axis a rule has", async () => {
    mount(selectTheRule());
    const found = within(await strip());
    // The three textures are a radio group — every member has its own button, so `line` is reachable
    // without a toggle and the set reads as one question with three answers.
    for (const name of ["Solid", "Dashed", "Dotted"]) expect(found.getByRole("button", { name })).toBeInTheDocument();
    expect(found.getByRole("button", { name: "Thick" })).toBeInTheDocument();
    expect(found.getByRole("button", { name: "Divider colour" })).toBeInTheDocument();
  });

  it("reports the resting state — solid, not thick", async () => {
    mount(selectTheRule());
    const found = within(await strip());
    expect(found.getByRole("button", { name: "Solid" })).toHaveAttribute("aria-pressed", "true");
    expect(found.getByRole("button", { name: "Dotted" })).toHaveAttribute("aria-pressed", "false");
    expect(found.getByRole("button", { name: "Thick" })).toHaveAttribute("aria-pressed", "false");
  });

  it("reads a stored document's texture and weight back onto the buttons", async () => {
    mount(selectTheRule(`<p>a</p><hr data-texture="dashed" data-weight="thick">`));
    const found = within(await strip());
    expect(found.getByRole("button", { name: "Dashed" })).toHaveAttribute("aria-pressed", "true");
    expect(found.getByRole("button", { name: "Thick" })).toHaveAttribute("aria-pressed", "true");
  });

  it("writes a texture, and writes the resting one as ABSENCE", async () => {
    const user = userEvent.setup();
    const editor = selectTheRule();
    mount(editor);
    const found = within(await strip());

    await user.click(found.getByRole("button", { name: "Dotted" }));
    await waitFor(() => expect(editor.getHTML()).toContain(`data-texture="dot"`));

    // Back to `line` must leave NO trace — an attribute spelling the default is what the resting
    // state exists to avoid, and it would move every stored value and every baseline.
    await user.click(found.getByRole("button", { name: "Solid" }));
    await waitFor(() => expect(editor.getHTML()).not.toContain("data-texture"));
  });

  it("toggles the weight, both ways", async () => {
    const user = userEvent.setup();
    const editor = selectTheRule();
    mount(editor);
    const thick = within(await strip()).getByRole("button", { name: "Thick" });

    await user.click(thick);
    await waitFor(() => expect(editor.getHTML()).toContain(`data-weight="thick"`));
    await user.click(thick);
    await waitFor(() => expect(editor.getHTML()).not.toContain("data-weight"));
  });

  it("routes the colour through the host's one-at-a-time popover channel", async () => {
    // Not a popover nested inside this popover: only one surface may be open, and a second
    // dismissable layer over the first is what `ImageToolbar` already refused.
    const user = userEvent.setup();
    const onOpenPopover = mount(selectTheRule());
    await user.click(within(await strip()).getByRole("button", { name: "Divider colour" }));
    expect(onOpenPopover).toHaveBeenCalledWith("hrColor");
  });

  it("stays away while nothing is selected", async () => {
    const editor = makeEditor("<p>a</p><hr>");
    editor.commands.focus();
    mount(editor);
    await waitFor(() => expect(screen.queryByRole("toolbar", { name: "Divider options" })).toBeNull());
  });

  it("has no violations while it is showing", async () => {
    const { container } = render(<HrToolbar editor={selectTheRule()} size="md" labels={labels} onOpenPopover={vi.fn()} />);
    await strip();
    expect(await axe(container)).toHaveNoViolations();
  });
});
