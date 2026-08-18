/**
 * **The suggestion surface — one menu, three triggers.**
 *
 * `/` (commands), `@` (mentions) and `:` (emoji) are the same object to a user: a list that appears at
 * the caret while they keep typing, walks with ↑/↓, commits with Enter and leaves with Escape. Phase 4
 * built that once for `/`; phase 5 needed it twice more, so the behaviour lives here and each surface
 * supplies only what is genuinely its own — the rows, and what choosing one does.
 *
 * **Focus never moves.** That is the constraint the whole design falls out of: the user is typing, the
 * caret must stay in the document, and the query is typed INTO the document rather than into a field
 * of ours. Three consequences, each of which is a thing that goes wrong if you forget it:
 *
 * 1. The surface opens with **`autoFocus={false}`** — the one Popover prop phase 4 added. Base UI
 *    otherwise moves focus into the popup on open (correct for the link popover, fatal here: the caret
 *    disappears and the next keystroke goes to the page).
 * 2. Arrow keys, Enter, Tab and Escape have to be taken from the editor **before ProseMirror sees
 *    them**, and the only reliable way to do that is a CAPTURE-phase listener on an ANCESTOR — see
 *    {@link useSuggestionMenu}.
 * 3. The rows are `role="option"` **divs**, not buttons: nothing in the list is focusable, and the
 *    active row is announced through `aria-activedescendant` on the editable region — the same
 *    arrangement a combobox uses, which is the pattern this actually is.
 *
 * **`aria-activedescendant` is written by the HOST, not here** ({@link useActiveDescendant}). Three
 * surfaces share one editable region, and three effects each removing the attribute when their own
 * menu is closed would race: the two closed ones would strip what the open one just wrote, in whatever
 * order React happened to run them. Only one trigger can match at a caret, so there is only ever one
 * answer — and one writer is how that stays true.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";
import { Popover } from "../popover/Popover";

import { createRangeAnchor } from "./anchors";
import { useEditorState } from "./engine";
import { preventFocusSteal } from "./range";
import { readTriggerQuery, triggerQueriesEqual, type SuggestionTrigger, type TriggerQuery } from "./suggestion";

import type { Editor } from "./engine";
import type { PopoverAnchor } from "../popover/Popover";

/** The keys a menu takes from the document while it is open — and, by omission, every key it does not:
 *  typing continues to filter, because the query lives in the document rather than in a field. */
const MENU_KEYS = new Set(["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"]);

/* ------------------------------------------------------------------ the rows */

/**
 * One row, already resolved to what it renders.
 *
 * Deliberately **node-typed on the left** and string-typed on the text: the three surfaces put
 * different things in that slot (a tool's glyph, an emoji character, a person's `<Avatar>`), and the
 * house slot rule is that the composer owns the node and its size (AGENTS §4 · Slots). The label and
 * hint stay strings because they are what the filter matches and what a screen reader reads.
 */
export interface SuggestionRow {
  /** Stable across renders and unique in the list — it keys the row AND builds its DOM id, which is
   *  what `aria-activedescendant` on the editable region has to point at. */
  id: string;
  leading?: React.ReactNode;
  label: string;
  /** Muted text after the label — a mention's handle, an emoji's shortcode. Announced as part of the
   *  row, because it is often what distinguishes two rows with the same name. */
  hint?: string;
}

/* ------------------------------------------------------------------ the query */

/**
 * The live `<trigger>query`, as a subscription.
 *
 * Split out from {@link useSuggestionMenu} rather than folded into it, because the caller needs the
 * query TEXT to compute the rows it then passes back in — a single hook owning both ends would be a
 * cycle. This is the read half; the menu is the state half.
 */
export function useTriggerQuery(editor: Editor | null, enabled: boolean, trigger: SuggestionTrigger): TriggerQuery | null {
  return useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance && enabled ? readTriggerQuery(instance, trigger) : null),
    equalityFn: triggerQueriesEqual,
  });
}

/* ------------------------------------------------------------------ state */

export interface UseSuggestionMenuOptions {
  editor: Editor | null;
  /** `false` turns the surface off entirely — no open state, no key listener. */
  enabled: boolean;
  trigger: SuggestionTrigger;
  /** The live query, from {@link useTriggerQuery}. */
  query: TriggerQuery | null;
  /** The rows for that query — filtered or fetched by the caller. */
  rows: readonly SuggestionRow[];
  /** The element the capture-phase key listener attaches to. It must CONTAIN the editable region and
   *  must not BE it — see below for why an ancestor is the only choice that works. */
  containerRef: React.RefObject<HTMLElement | null>;
  /** An async source has not answered yet. Holds the surface open with a status row, so a mention menu
   *  does not blink out of existence between keystrokes. */
  pending?: boolean;
  /** Shown INSTEAD of closing when there are no rows. Absent — the slash menu's case — means an empty
   *  result closes the surface, because a `/` that matches nothing was prose. Present — the mention
   *  case — means "we looked, there is nobody", which is an answer and has to be shown. */
  emptyMessage?: string;
  /** Shown while {@link pending}. */
  loadingMessage?: string;
  /** The listbox's accessible name. */
  ariaLabel: string;
  /** What a chosen row does, **after** the `<trigger>query` text has been removed from the document. */
  onCommit: (row: SuggestionRow, editor: Editor) => void;
}

export interface SuggestionMenuState {
  open: boolean;
  rows: readonly SuggestionRow[];
  activeIndex: number;
  /** DOM id of the active row — goes on the editable region's `aria-activedescendant`, which is how a
   *  screen reader follows a list its user never focuses. `undefined` while closed. */
  activeId: string | undefined;
  listId: string;
  /** `undefined` only before the editor exists — and the surface is closed then anyway. */
  anchor: PopoverAnchor | undefined;
  pending: boolean;
  emptyMessage: string | undefined;
  loadingMessage: string | undefined;
  ariaLabel: string;
  onSelect: (row: SuggestionRow) => void;
  onHover: (index: number) => void;
  onDismiss: () => void;
}

/**
 * The menu's state, owned by the HOST rather than by the surface below.
 *
 * Two things force that: `activeId` has to reach the editable region (see {@link useActiveDescendant}),
 * and the key listener has to attach to the host's shell. Splitting state from render is also what
 * keeps the surface a pure function of props, so it can be rendered in a test without an editor.
 *
 * **Why a capture-phase listener on an ancestor.** ProseMirror registers its own `keydown` handler on
 * the contenteditable element itself, at view-mount time. Listeners on the SAME element fire in
 * registration order regardless of phase, and ours would be registered later (an effect runs after the
 * view mounts), so a listener on the editable element loses the race every time. On an ancestor, the
 * capture phase is guaranteed to run first — the event has not reached the target yet — and
 * `stopPropagation()` there means ProseMirror never sees the key at all. That is what makes ↑/↓/Enter
 * belong to the menu while it is open and to the document the moment it is not.
 */
export function useSuggestionMenu(options: UseSuggestionMenuOptions): SuggestionMenuState {
  const { editor, enabled, trigger, query, rows, containerRef, pending = false, emptyMessage, loadingMessage, ariaLabel, onCommit } = options;
  const listId = React.useId();

  const hasQuery = query !== null;
  const queryText = query?.query ?? "";

  /**
   * The trigger position the user dismissed with Escape.
   *
   * A boolean `dismissed` would be wrong: it has to be per-trigger-position, or dismissing one menu
   * suppresses the next one too — the user presses Escape, keeps typing, starts a new `@` and gets
   * nothing. Keyed on the position, a new trigger is a new question.
   */
  const [dismissedAt, setDismissedAt] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!hasQuery) setDismissedAt(null);
  }, [hasQuery]);

  const [activeIndex, setActiveIndex] = React.useState(0);
  // Every edit to the query is a new list, so the highlight goes back to the top. Keyed on the TEXT
  // rather than the row list: `rows` is a fresh array whenever the labels object changes identity, and
  // resetting the highlight because a provider re-rendered would fight the arrow keys.
  React.useEffect(() => {
    setActiveIndex(0);
  }, [queryText]);

  // `enabled` is read here as well as in the query selector: the selector is only re-run on the next
  // TRANSACTION, so turning the prop off with a query already open would otherwise leave the surface up
  // until the user typed again.
  const hasStatusRow = pending || emptyMessage !== undefined;
  const open = enabled && hasQuery && query.from !== dismissedAt && (rows.length > 0 || hasStatusRow);
  const active = rows.length === 0 ? 0 : Math.min(activeIndex, rows.length - 1);

  // Read by the anchor below, which is created ONCE and must not close over a stale query.
  const queryRef = React.useRef<TriggerQuery | null>(query);
  queryRef.current = query;

  const anchor = React.useMemo(
    () =>
      editor
        ? // Anchored to the trigger itself, collapsed — not to the query text, which grows to the right
          // as the user types and would drag the surface with it.
          createRangeAnchor(editor, () => {
            const current = queryRef.current;
            return current ? { from: current.from, to: current.from } : null;
          })
        : null,
    [editor]
  );

  const onSelect = React.useCallback(
    (row: SuggestionRow) => {
      if (!editor) return;
      // Re-read rather than trusting the render's snapshot: a row can be clicked a frame after the
      // document moved under it, and deleting the WRONG range would eat the user's text.
      const current = readTriggerQuery(editor, trigger);
      if (current) editor.chain().focus().deleteRange({ from: current.from, to: current.to }).run();
      onCommit(row, editor);
    },
    [editor, trigger, onCommit]
  );

  const onDismiss = React.useCallback(() => {
    setDismissedAt(queryRef.current?.from ?? null);
  }, []);

  React.useEffect(() => {
    if (!open || !editor) return;
    const container = containerRef.current;
    if (!container) return;

    const onKeyDown = (event: KeyboardEvent) => {
      // The menu belongs to the document, so a key pressed in the toolbar (a `<Select>` is one arrow
      // press from being useless) is none of its business — even though its own state says open.
      const target = event.target;
      if (!(target instanceof Node) || !editor.view.dom.contains(target)) return;

      // Not a key this surface owns — hand it straight back to the document.
      if (!MENU_KEYS.has(event.key)) return;
      // A menu showing only a status row owns Escape and NOTHING else. Swallowing Enter there would
      // stop a user breaking the line while a slow `mentions` fetch is in flight — the surface would
      // be eating keystrokes to run a command it has no row for.
      if (rows.length === 0 && event.key !== "Escape") return;

      event.preventDefault();
      // Capture-phase on an ancestor, so this is what stops ProseMirror ever seeing the key.
      event.stopPropagation();

      switch (event.key) {
        case "ArrowDown": {
          setActiveIndex((index) => (index + 1) % rows.length);
          return;
        }
        case "ArrowUp": {
          setActiveIndex((index) => (index - 1 + rows.length) % rows.length);
          return;
        }
        case "Escape": {
          onDismiss();
          return;
        }
        default: {
          // Enter and Tab — both commit, because both are what a filtered list trains you to press.
          const row = rows[active];
          if (row) onSelect(row);
        }
      }
    };

    container.addEventListener("keydown", onKeyDown, { capture: true });
    return () => container.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [open, editor, containerRef, rows, active, onSelect, onDismiss]);

  const activeRow = rows[active];
  const activeId = open && activeRow ? rowId(listId, activeRow) : undefined;

  return {
    open,
    rows,
    activeIndex: active,
    activeId,
    listId,
    anchor: anchor ?? undefined,
    pending,
    emptyMessage,
    loadingMessage,
    ariaLabel,
    onSelect,
    onHover: setActiveIndex,
    onDismiss,
  };
}

function rowId(listId: string, row: SuggestionRow): string {
  return `${listId}-${row.id}`;
}

/* ------------------------------------------------------------------ the a11y wiring */

/**
 * The combobox half of the a11y contract: the element that HOLDS focus points at the row that is
 * highlighted in the list it does not contain.
 *
 * Written straight onto the view's DOM node rather than through `editorProps.attributes`, and that is
 * safe rather than a shortcut: ProseMirror's attribute sync only removes attributes it set itself on a
 * previous update (`updateAttrs` diffs prev against cur), so one it has never seen is left alone. Going
 * through `editorProps` instead would mean this state existing one level above the hook that owns it,
 * and — because the options object is read where `useEditor` is CALLED — it would arrive a render late,
 * which for a highlight is the same as being wrong.
 *
 * Both attributes are removed when no menu is open. A dangling `aria-controls` pointing at an id that
 * no longer exists is an axe failure (`aria-valid-attr-value`), and it is the state the editable region
 * spends almost all of its life in.
 *
 * Called ONCE by the host with whichever menu is open — see the file header on why three writers race.
 */
export function useActiveDescendant(editor: Editor | null, activeId: string | undefined, listId: string | undefined): void {
  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const dom = editor.view.dom;
    if (!activeId || !listId) {
      dom.removeAttribute("aria-activedescendant");
      dom.removeAttribute("aria-controls");
      return;
    }
    dom.setAttribute("aria-activedescendant", activeId);
    dom.setAttribute("aria-controls", listId);
  }, [editor, activeId, listId]);
}

/* ------------------------------------------------------------------ the surface */

/** A row. Deliberately the DropdownMenu row's geometry and tokens rather than a new recipe — the two
 *  are the same object to a user, and the library having two menu-row looks is how they drift. */
const ROW = "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-secondary select-none [&>svg]:size-4 [&>svg]:shrink-0";
const ROW_ACTIVE = "bg-secondary text-secondary_hover";
/** The status row (loading / empty). Not an `option` and not selectable, so it is quieter than a row
 *  and carries no hover fill — it is a sentence, not a choice. */
const STATUS_ROW = "px-2 py-1.5 text-sm text-tertiary";
/** The left slot's own box: a fixed square so a tool's glyph, an emoji character and a person's avatar
 *  all leave the labels on one vertical line. Geometry only — the SEMANTICS belong to `<Slot>`, which
 *  is why the caller's node is never `aria-hidden` here: a mention row's avatar carries its own `alt`
 *  and an emoji character IS the row's subject (AGENTS §4 · Slots). */
const ROW_LEADING = "size-4 items-center justify-center";
/** The hint. Pushed to the right so the labels stay left-aligned when hints vary in length. */
const ROW_HINT = "ml-auto truncate pl-2 text-xs text-quaternary";

export interface SuggestionMenuProps {
  state: SuggestionMenuState;
}

export function SuggestionMenu({ state }: SuggestionMenuProps) {
  const { open, rows, activeIndex, listId, anchor, pending, emptyMessage, loadingMessage, ariaLabel, onSelect, onHover, onDismiss } = state;
  const listRef = React.useRef<HTMLDivElement | null>(null);

  // Keep the highlight in view when the arrow keys walk past the fold. `block: "nearest"` scrolls the
  // list and nothing else — `scrollIntoView()`'s default would scroll the PAGE to bring a popover row
  // into the middle of the viewport, which is the same class of jump `LinkPopover`'s `autoFocus` note
  // records.
  React.useEffect(() => {
    if (!open) return;
    const row = listRef.current?.children[activeIndex];
    if (row instanceof HTMLElement) row.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const status = rows.length > 0 ? null : pending ? loadingMessage : emptyMessage;

  return (
    <Popover
      open={open}
      // Every close that is not a selection is a dismissal (Esc, an outside press, a scroll away), and
      // they all mean the same thing: this trigger was prose. Base UI's own Escape handling is what
      // fires this, so the capture listener's Escape branch and this one agree by construction.
      onOpenChange={(next) => {
        if (!next) onDismiss();
      }}
      anchor={anchor}
      // The caret stays in the document — the whole point of this surface. See the file header.
      autoFocus={false}
      side="bottom"
      align="start"
      size="sm"
      // The rows carry their own gutter and their own hover fill, so the panel's `p-4` would inset every
      // one of them by a second gutter — and a highlighted row would stop short of the surface edge on
      // all four sides. `padding="none"` hands the spacing over; `p-1` is the 4px the fill needs to not
      // touch the ring.
      padding="none"
      className="max-h-72 overflow-y-auto p-1"
      aria-label={ariaLabel}
    >
      {status === null ? null : (
        // `aria-live` deliberately absent: the region already carries `aria-activedescendant`, and a
        // live region that announces "Searching…" on every keystroke talks over the user's own typing.
        <div className={STATUS_ROW}>{status}</div>
      )}
      <div ref={listRef} id={listId} role="listbox" aria-label={ariaLabel} className="flex flex-col">
        {rows.map((row, index) => (
          <div
            key={row.id}
            id={rowId(listId, row)}
            role="option"
            aria-selected={index === activeIndex}
            className={cn(ROW, index === activeIndex && ROW_ACTIVE)}
            // Same rule as every toolbar control: a press must not blur the editor, or the range the
            // command is about to run against collapses before the click handler fires.
            {...preventFocusSteal}
            onClick={() => onSelect(row)}
            onMouseEnter={() => onHover(index)}
          >
            {row.leading === undefined ? null : <Slot className={ROW_LEADING}>{row.leading}</Slot>}
            <span className="truncate">{row.label}</span>
            {row.hint === undefined ? null : <span className={ROW_HINT}>{row.hint}</span>}
          </div>
        ))}
      </div>
    </Popover>
  );
}
