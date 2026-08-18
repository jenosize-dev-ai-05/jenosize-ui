/**
 * The slash menu's ITEM list — what `/` offers, and how it filters.
 *
 * The reading half (when a `/` does and does not open a menu) moved to `suggestion.test.ts` in phase
 * 5, where the same rules are asserted once for all three triggers instead of three times for one.
 */
import { describe, expect, it } from "vitest";

import { RICH_TEXT_EDITOR_LABELS } from "./labels";
import { filterSlashItems, SLASH_ITEMS } from "./slash";
import { TOOL_REGISTRY } from "./tools";

import type { LabelReader } from "../../lib/labels";

/** The defaults, read the way `useLabels` hands them to a component. Every label here is a plain
 *  string; the one function member (`shortcut`) is not something the menu reads. */
const labels = RICH_TEXT_EDITOR_LABELS as unknown as LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

describe("SLASH_ITEMS", () => {
  it("is derived from the tables — every tool declaring a slash entry is in it, and nothing else is", () => {
    const fromRegistry = Object.entries(TOOL_REGISTRY)
      .filter(([, spec]) => spec.slash)
      .map(([id]) => id);
    const ids = new Set(SLASH_ITEMS.map((item) => item.id));
    for (const id of fromRegistry) expect(ids.has(id)).toBe(true);
    // …and no tool without an entry sneaked in through some other path.
    for (const item of SLASH_ITEMS) {
      const spec = TOOL_REGISTRY[item.id as keyof typeof TOOL_REGISTRY] as { slash?: unknown } | undefined;
      if (spec) expect(spec.slash).toBeTruthy();
    }
  });

  it("leads with the block conversions, which is what a caret menu is mostly for", () => {
    expect(SLASH_ITEMS.slice(0, 4).map((item) => item.id)).toEqual(["paragraph", "heading1", "heading2", "heading3"]);
  });

  it("routes the surface tools to a popover instead of a command", () => {
    const table = SLASH_ITEMS.find((item) => item.id === "table");
    expect(table?.action).toEqual({ kind: "popover", tool: "table" });
  });

  it("gives every row a glyph and a label that resolves", () => {
    for (const item of SLASH_ITEMS) {
      expect(item.icon).toBeTruthy();
      expect(typeof labels[item.label]).toBe("string");
    }
  });
});

describe("filterSlashItems", () => {
  it("returns everything for an empty query", () => {
    expect(filterSlashItems("", labels)).toHaveLength(SLASH_ITEMS.length);
  });

  it("matches the label, mid-word", () => {
    // "Bulleted list" and "Numbered list" both contain it — the reason the match is `includes`.
    const ids = filterSlashItems("list", labels).map((item) => item.id);
    expect(ids).toContain("bulletList");
    expect(ids).toContain("orderedList");
  });

  it("matches a keyword the label does not contain", () => {
    // Nothing is called "todo" — `taskList`'s label is "Task list".
    expect(filterSlashItems("todo", labels).map((item) => item.id)).toEqual(["taskList"]);
  });

  it("matches an alias for a heading", () => {
    expect(filterSlashItems("h2", labels).map((item) => item.id)).toEqual(["heading2"]);
  });

  it("returns nothing for prose — which is what closes the menu instead of parking it over the text", () => {
    expect(filterSlashItems("year", labels)).toHaveLength(0);
  });

  it("ignores case and surrounding space", () => {
    expect(filterSlashItems(" QUOTE ", labels).map((item) => item.id)).toEqual(["blockquote"]);
  });
});
