/**
 * The table op MENU — two levels, mounted DIRECTLY.
 *
 * Direct rather than through `<RichTextEditor>` for the reason `HrToolbar.test.tsx` records: reaching
 * a table cell in the real component means CLICKING one, ProseMirror resolves a click through
 * `posAtCoords`, and jsdom has no geometry to resolve. Putting the selection in a cell programmatically
 * is the same state a click produces, minus the part jsdom cannot do. What that leaves to the browser
 * pass (`tests/visual/rte-popovers.spec.ts`) is the WIRING — that the Table button becomes this menu's
 * trigger, and that a submenu actually opens, which is the failure mode Base UI's floating tree owns.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { RICH_TEXT_EDITOR_LABELS } from "./labels";
import { TABLE_MENU_GROUPS } from "./table";
import { TableMenu, tableOpItems } from "./TableMenu";

import type { RICH_TEXT_EDITOR_LABELS as LabelTable } from "./labels";
import type { LabelReader } from "../../lib/labels";

const labels = RICH_TEXT_EDITOR_LABELS as unknown as LabelReader<typeof LabelTable>;

const TABLE_DOC = "<table><tbody><tr><td><p>cell</p></td><td><p>other</p></td></tr><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table><p>after</p>";

/** Torn down by the registry — see `image.test.ts`: a `destroy()` on the last line is skipped whenever
 *  an assertion above it throws, and an undestroyed view leaves a `DOMObserver` timer armed past this
 *  file's teardown, where it throws and gets blamed on the NEXT file. */
const live: Editor[] = [];

afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
});

/** An editor whose caret sits in the first cell — the menu's whole precondition. */
function editorInACell(content = TABLE_DOC): Editor {
  const element = document.createElement("div");
  document.body.append(element);
  const editor = new Editor({ element, extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  let pos = -1;
  editor.state.doc.descendants((node, at) => {
    if (pos < 0 && node.type.name === "paragraph" && node.textContent === "cell") pos = at + 1;
  });
  expect(pos).toBeGreaterThanOrEqual(0);
  editor.commands.setTextSelection(pos);
  expect(editor.isActive("table")).toBe(true);
  return editor;
}

async function openMenu(editor: Editor, onOpenCellColor?: () => void): Promise<{ menu: HTMLElement; user: ReturnType<typeof userEvent.setup> }> {
  const user = userEvent.setup();
  render(<TableMenu editor={editor} labels={labels} size="md" trigger={<button type="button">Table</button>} onOpenCellColor={onOpenCellColor} />);
  await user.click(screen.getByRole("button", { name: "Table" }));
  return { menu: await screen.findByRole("menu"), user };
}

/** Open one level-1 branch and hand back its own menu. Keyboard rather than a click, for the reason
 *  `rte-popovers.spec.ts` records about the browser pass: a pointer press on a submenu row races Base
 *  UI's hover-intent, and here it would also have to travel through a portal. */
async function openBranch(menu: HTMLElement, user: ReturnType<typeof userEvent.setup>, name: string): Promise<HTMLElement> {
  const row = within(menu).getByRole("menuitem", { name });
  row.focus();
  await user.keyboard("{ArrowRight}");
  const submenu = await screen.findByRole("menu", { name });
  return submenu;
}

describe("TableMenu — level 1", () => {
  it("offers a row per group, then the standalone op — never eleven flat rows", async () => {
    const { menu } = await openMenu(editorInACell());
    const rows = within(menu)
      .getAllByRole("menuitem")
      .map((row) => row.textContent);
    expect(rows).toEqual([
      "Insert row or column",
      "Delete row or column",
      "Move row or column",
      "Merge or split cells",
      "Header row or column",
      "Table style",
      "Delete table",
    ]);
  });

  it("makes exactly the GROUPS openable — the single-op one stays a plain row", async () => {
    const { menu } = await openMenu(editorInACell());
    const branches = within(menu)
      .getAllByRole("menuitem")
      .filter((row) => row.getAttribute("aria-haspopup") === "menu");
    // The op groups, PLUS the style group — the one level-1 branch not derived from `TABLE_OPS`,
    // because its members are radio axes rather than verbs (`tableStyleItems`).
    expect(branches).toHaveLength(TABLE_MENU_GROUPS.length + 1);
    expect(within(menu).getByRole("menuitem", { name: "Delete table" })).not.toHaveAttribute("aria-haspopup", "menu");
  });

  it("greys a group only when every op behind it is unavailable", async () => {
    // A caret in ONE cell can merge nothing and split nothing, so that group is the dead one — and the
    // three that still have a live op are not.
    const { menu } = await openMenu(editorInACell());
    expect(within(menu).getByRole("menuitem", { name: "Merge or split cells" })).toHaveAttribute("aria-disabled", "true");
    for (const name of ["Insert row or column", "Delete row or column", "Header row or column"]) {
      expect(within(menu).getByRole("menuitem", { name })).not.toHaveAttribute("aria-disabled", "true");
    }
  });

  it("has no axe violations with the menu open", async () => {
    const { menu } = await openMenu(editorInACell());
    expect(await axe(menu.closest("[data-base-ui-portal]") ?? menu)).toHaveNoViolations();
  });
});

describe("tableOpItems — level 2", () => {
  it("keeps a structural op's menu OPEN and lets the final one close it", () => {
    const insert = TABLE_MENU_GROUPS.find((spec) => spec.group === "insert");
    expect(insert).toBeDefined();
    const rows = tableOpItems(insert?.ops ?? [], null, labels, () => {});
    // `closeOnClick: false` is what lets a user add three rows without re-opening the menu three times.
    expect(rows.every((row) => "closeOnClick" in row && row.closeOnClick === false)).toBe(true);
    expect(rows.map((row) => ("label" in row ? row.label : null))).toEqual(["Add row above", "Add row below", "Add column left", "Add column right"]);
  });

  it("paints a destructive op as destructive — read from the op table, not re-decided", () => {
    const del = TABLE_MENU_GROUPS.find((spec) => spec.group === "delete");
    const rows = tableOpItems(del?.ops ?? [], null, labels, () => {});
    expect(rows.every((row) => "variant" in row && row.variant === "destructive")).toBe(true);
  });

  it("runs the op it names, against the real document", async () => {
    // The ROW's own handler, not a click through the submenu: opening a submenu is a floating-tree
    // dance that only a real browser performs faithfully (`tests/visual/rte-popovers.spec.ts` drives
    // it there). What is worth pinning here is that the row named *Add row above* runs THAT op against
    // the document rather than some neighbouring one.
    const editor = editorInACell();
    const insert = TABLE_MENU_GROUPS.find((spec) => spec.group === "insert");
    const rows = tableOpItems(insert?.ops ?? [], null, labels, (op) => op.run(editor));
    const addRowAbove = rows.find((row) => "label" in row && row.label === "Add row above");
    expect(addRowAbove && "onClick" in addRowAbove).toBe(true);

    const before = editor.state.doc.firstChild?.childCount ?? 0;
    (addRowAbove as { onClick: (event: unknown) => void }).onClick({} as never);
    expect(editor.state.doc.firstChild?.childCount).toBe(before + 1);
  });
});

describe("TableMenu — the style group", () => {
  it("offers the three axes as radio clusters, each ticking what the document actually says", async () => {
    const editor = editorInACell();
    const { menu, user } = await openMenu(editor);
    const style = await openBranch(menu, user, "Table style");

    const checked = within(style)
      .getAllByRole("menuitemradio", { checked: true })
      .map((row) => row.textContent);
    // The resting answer on every axis, which is what an untouched table is in: a hairline grid, top
    // alignment, no column width.
    expect(checked).toEqual(["Grid", "Top", "Auto"]);
  });

  it("writes the document from a cluster, and the tick follows", async () => {
    const editor = editorInACell();
    const { menu, user } = await openMenu(editor);
    const style = await openBranch(menu, user, "Table style");
    await user.click(within(style).getByRole("menuitemradio", { name: "Striped" }));
    expect(editor.getHTML()).toContain('data-treatment="striped"');
  });

  it("greys the two CELL axes on a merged table, because the column index is unknowable there", async () => {
    const merged = '<table><tbody><tr><td colspan="2"><p>cell</p></td></tr><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table>';
    const { menu, user } = await openMenu(editorInACell(merged));
    const style = await openBranch(menu, user, "Table style");
    for (const name of ["Auto", "Narrow", "Wide"]) {
      expect(within(style).getByRole("menuitemradio", { name })).toHaveAttribute("aria-disabled", "true");
    }
    // Treatment is a fact about the TABLE, so a merge does not touch it.
    expect(within(style).getByRole("menuitemradio", { name: "Grid" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("offers Cell fill only when the host can open the colour surface", async () => {
    const withoutHost = await openMenu(editorInACell());
    const noFill = await openBranch(withoutHost.menu, withoutHost.user, "Table style");
    expect(within(noFill).queryByRole("menuitem", { name: "Cell fill" })).toBeNull();
  });

  it("hands the cell fill over to the host rather than opening a popover inside the menu", async () => {
    let opened = 0;
    const { menu, user } = await openMenu(editorInACell(), () => {
      opened += 1;
    });
    const style = await openBranch(menu, user, "Table style");
    await user.click(within(style).getByRole("menuitem", { name: "Cell fill" }));
    expect(opened).toBe(1);
  });
});
