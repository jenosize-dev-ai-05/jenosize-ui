/**
 * **The mention menu** — `@` at a word boundary opens the caller's directory at the caret.
 *
 * The one suggestion surface whose rows the library does not know. `mentions` is a FUNCTION, and that
 * is the whole configuration: present ⇒ the feature is on, absent ⇒ `@` is a plain character. A
 * separate `showMentions` boolean beside it could express the contradiction "on, with nothing to show"
 * and would need a dev-warn to police a state the type invented (AGENTS §4).
 *
 * **The wire is the caller's, the state is ours** — the same split the library holds everywhere else.
 * We own the query, the debouncing question, the pending flag, the race guard and the surface; the
 * caller owns the request. Concretely: **there is no debounce here on purpose.** A directory that lives
 * in memory should answer on every keystroke, and one that lives behind HTTP should be debounced by
 * the function that makes the request — where the caller can also cache, abort and retry. A debounce
 * baked in here would be latency the in-memory case cannot remove.
 *
 * What we DO own is the race: responses can arrive out of order, and a slow answer for `ja` landing
 * after a fast one for `jane` would show the wrong list under the right query. Every request carries a
 * sequence number and a stale one is dropped — the same guard `Combobox`'s async search uses.
 */
import * as React from "react";

import { devWarn } from "../../lib/dev-warn";

import { insertMention, type MentionItem } from "./mention";
import { useSuggestionMenu, useTriggerQuery, type SuggestionMenuState, type SuggestionRow } from "./SuggestionMenu";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/**
 * Where the rows come from.
 *
 * Async by declaration even for an in-memory list, because the two cannot be one type without the
 * caller having to know which one we will `await` — and a directory that starts in memory and moves
 * behind an API later should not be a breaking change at the call site. `async () => PEOPLE` is the
 * in-memory spelling and costs one microtask.
 *
 * The `query` is what was typed after the `@`, already trimmed of the trigger. It is `""` the moment
 * the menu opens, and that call is a real one: it is what fills the list before anyone has typed.
 */
export type MentionSource = (query: string) => Promise<readonly MentionItem[]>;

export interface UseMentionMenuOptions {
  editor: Editor | null;
  /** `false` turns the surface off entirely — a read-only document, or no `mentions` function. */
  enabled: boolean;
  source: MentionSource | undefined;
  labels: Labels;
  containerRef: React.RefObject<HTMLElement | null>;
}

export function useMentionMenu(options: UseMentionMenuOptions): SuggestionMenuState {
  const { editor, enabled, source, labels, containerRef } = options;

  const active = enabled && source !== undefined;
  const query = useTriggerQuery(editor, active, "@");
  const queryText = query?.query ?? "";
  const hasQuery = query !== null;

  const [items, setItems] = React.useState<readonly MentionItem[]>([]);
  const [pending, setPending] = React.useState(false);

  /** Bumped per request; a response whose number is not the current one is a stale answer to a query
   *  the user has already typed past. A ref rather than state — comparing it must not itself be a
   *  render. */
  const sequence = React.useRef(0);

  React.useEffect(() => {
    if (!active || !source || !hasQuery) {
      // Not "leave the last list up": closing the menu and reopening it must not flash the previous
      // person's name under a fresh `@`.
      sequence.current += 1;
      setItems([]);
      setPending(false);
      return;
    }
    const ticket = (sequence.current += 1);
    setPending(true);
    void (async () => {
      try {
        const result = await source(queryText);
        if (sequence.current !== ticket) return;
        setItems(result);
      } catch (error) {
        if (sequence.current !== ticket) return;
        // Reported rather than swallowed: a rejected lookup renders exactly like an empty directory, and
        // "nobody matches" is a very different thing from "the request failed". Dev-only, because the
        // production answer is the empty state the user can already see.
        devWarn(`<RichTextEditor> the \`mentions\` function rejected for query ${JSON.stringify(queryText)}: ${String(error)}`);
        setItems([]);
      } finally {
        // Inside the ticket guard as well: a stale request finishing last must not clear the pending
        // flag the CURRENT one just set, or the menu shows "no matches" over a search still running.
        if (sequence.current === ticket) setPending(false);
      }
    })();
  }, [active, source, hasQuery, queryText]);

  const rows = React.useMemo<readonly SuggestionRow[]>(
    () => items.map((item) => ({ id: item.id, label: item.label, hint: item.hint, leading: item.leading })),
    [items]
  );

  const byId = React.useMemo(() => new Map<string, MentionItem>(items.map((item) => [item.id, item])), [items]);

  const onCommit = React.useCallback(
    (row: SuggestionRow, instance: Editor) => {
      const item = byId.get(row.id);
      if (item) insertMention(instance, item);
    },
    [byId]
  );

  return useSuggestionMenu({
    editor,
    enabled: active,
    trigger: "@",
    query,
    rows,
    containerRef,
    pending,
    // Both present, and that is the difference from the slash menu: an `@` that matches nobody is an
    // ANSWER about the directory, not a sign the character was prose. Closing the surface there would
    // read as the feature being broken.
    emptyMessage: labels.mentionEmpty,
    loadingMessage: labels.mentionLoading,
    ariaLabel: labels.mentionMenu,
    onCommit,
  });
}
