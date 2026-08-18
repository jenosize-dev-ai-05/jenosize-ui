/**
 * **The slash menu's items — what `/` can insert.**
 *
 * The list is **derived from the two tables that already exist** — `BLOCK_TYPES` and `TOOL_REGISTRY`,
 * through the `slash` field each member declares. That is the payoff phase 2 paid for when it made
 * `TOOL_REGISTRY` the one source of derived behaviour: a tool added in a later phase joins the menu by
 * adding one field, and there is no second list that can drift.
 *
 * **The reading half moved out in phase 5.** When `@` and `:` arrived it became clear that "a trigger
 * character only counts at a word boundary, never in a code block, never mid-composition" is a rule
 * about SUGGESTIONS rather than about slashes, so it lives in `suggestion.ts` and takes the character
 * as a parameter. This file is now only the answer to *what does `/` offer*.
 */
import { BLOCK_TYPES, BLOCK_TYPE_ORDER, TOOL_REGISTRY, type PopoverTool, type RichTextTool, type StringLabelKey } from "./tools";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { IconComponent } from "../icons/shared";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/* ------------------------------------------------------------------ the items */

/**
 * What choosing a row does — **after** the `/query` text has been removed from the document.
 *
 * A union rather than an optional `popover` beside an always-present `run`, because the two are
 * mutually exclusive answers to one question (AGENTS §4). The `popover` member carries no command at
 * all: the host owns those surfaces, and a `run` sitting inertly beside it would be a second,
 * contradictory way to reach the same tool.
 */
export type SlashAction = { kind: "command"; run: (editor: Editor) => void } | { kind: "popover"; tool: PopoverTool };

export interface SlashItem {
  /** Stable across renders and unique in the list — it keys the row AND builds its DOM id, which is
   *  what `aria-activedescendant` on the editable region has to point at. */
  id: string;
  /** Key into the label table. The row's visible name AND what the filter matches first. */
  label: StringLabelKey;
  icon: IconComponent;
  keywords: readonly string[];
  action: SlashAction;
}

/**
 * Every row the menu can show, in the order it shows them.
 *
 * **Block conversions first, then insertions**, which is the order the two source tables happen to sit
 * in — not a third opinion about ordering. Within the tools it is `TOOL_REGISTRY`'s own declaration
 * order (`Object.keys` on an object literal is insertion order, and that is load-bearing here rather
 * than incidental): a phase that adds a tool puts its row where it declared it.
 */
export const SLASH_ITEMS: readonly SlashItem[] = [
  ...BLOCK_TYPE_ORDER.map((key): SlashItem => {
    const spec = BLOCK_TYPES[key];
    return { id: key, label: spec.label, icon: spec.icon, keywords: spec.slash.keywords, action: { kind: "command", run: spec.apply } };
  }),
  ...(Object.keys(TOOL_REGISTRY) as RichTextTool[]).flatMap((id): SlashItem[] => {
    const spec = TOOL_REGISTRY[id];
    // No `slash` field is how a member says it does not belong in the menu — see `SlashEntry`.
    if (!spec.slash) return [];
    // Every tool that declares one has a glyph today, and the type cannot prove it (`icon` is optional
    // for the Select tools). Dropping a glyph-less one is the honest fallback: a menu row is icon +
    // name, and a row with a hole where the icon goes reads as a rendering fault.
    if (!spec.icon) return [];
    const action: SlashAction = spec.kind === "popover" ? { kind: "popover", tool: id as PopoverTool } : { kind: "command", run: spec.run };
    return [{ id, label: spec.label, icon: spec.icon, keywords: spec.slash.keywords, action }];
  }),
];

/**
 * The rows matching what the user has typed after the `/`.
 *
 * Matched against the **translated label** as well as the (untranslated) keywords, so a menu in Thai
 * filters in Thai without any keyword being translated — see `SlashEntry`'s note on why aliases are
 * not copy.
 *
 * `includes`, not `startsWith`: the second word is what people reach for ("list" should find *Bulleted
 * list*), and the list is 12 rows, not 2,000 — there is nothing here that needs ranking.
 */
export function filterSlashItems(query: string, labels: Labels): readonly SlashItem[] {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return SLASH_ITEMS;
  return SLASH_ITEMS.filter((item) => {
    if (labels[item.label].toLowerCase().includes(needle)) return true;
    return item.keywords.some((keyword) => keyword.includes(needle));
  });
}
