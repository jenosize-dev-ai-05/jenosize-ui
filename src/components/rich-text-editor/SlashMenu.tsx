/**
 * **The slash menu** — `/` at a word boundary opens a command palette at the caret.
 *
 * The single highest-value Tier 3 surface: it replaces half the toolbar for anyone who does not want
 * to move their hands, and it renders from the SAME two tables the toolbar does (`slash.ts` derives
 * `SLASH_ITEMS` from `BLOCK_TYPES` ＋ `TOOL_REGISTRY`), so a tool added in a later phase appears here
 * for free.
 *
 * **The surface itself is `SuggestionMenu.tsx`.** Phase 4 built the caret-menu machinery here; phase 5
 * needed the same thing for `@` and `:`, so it moved and this file is now the thin half — which rows,
 * and what choosing one does. Everything about *how* a caret menu behaves (focus never moves, the
 * capture-phase key listener, the per-trigger dismissal, the anchor) is documented over there.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { filterSlashItems, type SlashItem } from "./slash";
import { useSuggestionMenu, useTriggerQuery, type SuggestionMenuState, type SuggestionRow } from "./SuggestionMenu";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { PopoverTool } from "./tools";
import type { LabelReader } from "../../lib/labels";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** The glyph's own colour. `text-fg-quaternary` because an icon is NON-TEXT foreground — the `text-*`
 *  and `fg-*` families carry the same value in light and diverge in dark (AGENTS §7). */
const ROW_ICON = "text-fg-quaternary";

export interface UseSlashMenuOptions {
  editor: Editor | null;
  /** `false` turns the surface off entirely — no open state, no key listener. */
  enabled: boolean;
  labels: Labels;
  /** The element the capture-phase key listener attaches to. It must CONTAIN the editable region. */
  containerRef: React.RefObject<HTMLElement | null>;
  /** Opens one of the host's surfaces at the caret, for a row whose action is a popover rather than a
   *  command. The host supplies the anchor, because it is the same caret anchor the bubble toolbar
   *  uses and only one of them should own it. */
  onOpenPopover: (tool: PopoverTool) => void;
}

/**
 * The slash menu's state.
 *
 * **No `emptyMessage`, deliberately.** A `/` that matches nothing was prose — the user is typing a
 * date or a path — so the surface closes rather than parking "No results" over the sentence they are
 * writing. That is the opposite of the mention menu, where an empty result is a real answer about the
 * directory and has to be shown; the difference is what the option exists for.
 */
export function useSlashMenu(options: UseSlashMenuOptions): SuggestionMenuState {
  const { editor, enabled, labels, containerRef, onOpenPopover } = options;

  const query = useTriggerQuery(editor, enabled, "/");
  const queryText = query?.query ?? "";
  const hasQuery = query !== null;

  const items = React.useMemo(() => (hasQuery ? filterSlashItems(queryText, labels) : []), [hasQuery, queryText, labels]);

  const rows = React.useMemo<readonly SuggestionRow[]>(
    () =>
      items.map((item) => {
        const Icon = item.icon;
        return { id: item.id, label: labels[item.label], leading: <Icon aria-hidden className={ROW_ICON} /> };
      }),
    [items, labels]
  );

  /** Row id → the item that produced it. The surface deals in rows (a label and a node); the ACTION is
   *  ours, and looking it back up beats widening `SuggestionRow` with a payload every other caller
   *  would have to leave empty. */
  const byId = React.useMemo(() => new Map<string, SlashItem>(items.map((item) => [item.id, item])), [items]);

  const onCommit = React.useCallback(
    (row: SuggestionRow, instance: Editor) => {
      const item = byId.get(row.id);
      if (!item) return;
      if (item.action.kind === "popover") {
        onOpenPopover(item.action.tool);
        return;
      }
      item.action.run(instance);
    },
    [byId, onOpenPopover]
  );

  return useSuggestionMenu({
    editor,
    enabled,
    trigger: "/",
    query,
    rows,
    containerRef,
    ariaLabel: labels.slashMenu,
    onCommit,
  });
}
