import * as React from "react";

/**
 * Keyboard navigation over a table's ROWS — arrow movement, `Space` to toggle, `Shift`+arrow to
 * extend, `Home`/`End` to jump.
 *
 * ## Why it lives in the library at all
 *
 * A page cannot add it. `Table` renders its own `<tr>`s, so nothing outside can put a tabindex on
 * one, own the focus order, or bind a key to it. Before this, a selectable table's only tab stops
 * were the per-row checkboxes: picking ten rows on a queue meant ten `Tab` runs through every link,
 * menu and chevron on the way, and there was no `Shift` range at all — not even by click.
 *
 * ## Roving, not a tab stop per row
 *
 * Exactly ONE row is tabbable (`tabIndex={0}`); every other row is `-1` and reachable only by the
 * arrows. That keeps a 50-row page at one tab stop for the whole body, which is what
 * `use-table.test.tsx`'s "select/expand add NO second tab stop" assertion has always been protecting
 * — the rule was never "rows must not be focusable", it was "a row must not add a stop that repeats
 * the control already in it".
 *
 * The active row is tracked by ID rather than by index, because sorting, filtering and paging all
 * reorder the array under it. When that id leaves the view the roving stop falls back to the first
 * row, so a table can never end up with no tabbable row at all.
 *
 * ## What it deliberately does NOT do
 *
 * It does not claim `role="grid"` or `role="treegrid"`. Those promise two-dimensional movement — cell
 * by cell, across columns — which this does not implement, and a role that over-promises is worse for
 * a screen-reader user than the native `<table>` semantics they already understand. Row navigation on
 * a plain table is additive; the role would be a claim.
 */
export interface RowKeyboardOptions {
  /** The rows currently rendered, in render order. Ids, because that is what selection speaks. */
  rowIds: readonly string[];
  /** Ids that cannot be selected — skipped by `Space` but still landed on by the arrows (see below). */
  isDisabled: (id: string) => boolean;
  /** `Space` on the focused row. Absent when there is nothing to select. */
  onToggle?: (id: string) => void;
  /** `Shift`+arrow / `Shift`+click. Absent outside `selection: "multiple"`. */
  onExtend?: (fromId: string, toId: string) => void;
  /** Whether row navigation should be wired at all. */
  enabled: boolean;
}

export interface RowKeyboard {
  /** `0` for the one roving row, `-1` for the rest, `undefined` when disabled entirely. */
  tabIndexFor: (id: string) => 0 | -1 | undefined;
  /** The row's `onKeyDown`, or `undefined` when row navigation is off. */
  handlerFor: (id: string) => ((event: React.KeyboardEvent<HTMLElement>) => void) | undefined;
  /** Records where a click landed, so a later `Shift`+click has an anchor to measure from. */
  onRowPointerDown: (id: string, shiftKey: boolean) => boolean;
  /** Keeps the roving stop in sync when focus moves for any other reason (a real click). */
  onRowFocus: (id: string) => void;
}

/** The keys this owns. Anything else falls through to the browser untouched. */
const NAV_KEYS = new Set(["ArrowDown", "ArrowUp", "Home", "End", " "]);

export function useRowKeyboard({ rowIds, isDisabled, onToggle, onExtend, enabled }: RowKeyboardOptions): RowKeyboard {
  const [activeId, setActiveId] = React.useState<string | null>(null);
  /* The anchor a Shift range measures FROM — the last row deliberately landed on. Held in a ref, not
   * state: nothing renders differently because of it, and a re-render per arrow press on a 200-row
   * table is a cost with no paint to show for it. */
  const anchorRef = React.useRef<string | null>(null);

  /* The roving stop, resolved against what is actually on screen. `activeId` is a memory of intent;
   * this is the answer. A sort, a filter or a page turn can retire that id, and a table with no
   * tabbable row would be a table the keyboard cannot enter. */
  const roving = activeId && rowIds.includes(activeId) ? activeId : (rowIds[0] ?? null);

  const focusRow = React.useCallback((id: string, container: HTMLElement | null) => {
    setActiveId(id);
    anchorRef.current ??= id;
    // The rows are siblings of the focused one, so the `<tbody>` is the search root. `data-row-id`
    // rather than an index: the DOM order is the render order, but a detail panel is a `<tr>` too.
    const next = container?.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(id)}"]`);
    next?.focus();
  }, []);

  const handleKeyDown = React.useCallback(
    (id: string, event: React.KeyboardEvent<HTMLElement>) => {
      /* Only when the ROW itself has focus. Cells hold checkboxes, the expand twisty and the
       * row-action menu; without this guard, Space on a checkbox would toggle it AND the row, and an
       * arrow inside an open menu would move the table behind it. */
      if (event.target !== event.currentTarget) return;
      if (!NAV_KEYS.has(event.key)) return;

      const index = rowIds.indexOf(id);
      if (index === -1) return;

      if (event.key === " ") {
        /* Space is the SELECT key — but ONLY where there is something to select. With no selection
         * (a `rowClick` table), it must fall THROUGH untouched: the row is button-like there, and
         * WCAG expects Space to activate it. Claiming the key unconditionally is what silently broke
         * that, and the symptom was a row that answered Enter and ignored Space. */
        if (!onToggle) return;
        // A disabled row has nothing to toggle, but it still swallows the press: letting it scroll
        // the page instead would read as the table having lost focus.
        event.preventDefault();
        if (!isDisabled(id)) onToggle(id);
        return;
      }

      // Everything below MOVES, so the page must not scroll under it.
      event.preventDefault();
      const last = rowIds.length - 1;
      const targetIndex =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? last
            : /* Clamped, NOT wrapped. A wrap on a 200-row queue silently teleports you to the other
               * end of the list, and the two rows that stop are exactly the two where a user is
               * checking whether they have reached the end. */
              Math.min(last, Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)));
      const target = rowIds[targetIndex];
      if (!target || target === id) return;

      /* Shift+arrow EXTENDS from the anchor, and the anchor does not move — that is what makes a
       * second Shift+↓ grow the same range rather than start a new one-row range each press. */
      if (event.shiftKey && onExtend) onExtend(anchorRef.current ?? id, target);
      else anchorRef.current = target;

      focusRow(target, event.currentTarget.parentElement);
    },
    [focusRow, isDisabled, onExtend, onToggle, rowIds]
  );

  return {
    tabIndexFor: (id) => (enabled ? (id === roving ? 0 : -1) : undefined),
    handlerFor: (id) => (enabled ? (event) => handleKeyDown(id, event) : undefined),
    /**
     * Shift+click, the pointer half of the same gesture — and the reason this returns a boolean: the
     * caller must NOT also run its own row-click action, or a shift-click would extend the selection
     * and open a record at the same time.
     */
    onRowPointerDown: (id, shiftKey) => {
      if (!enabled) return false;
      if (shiftKey && onExtend && anchorRef.current) {
        onExtend(anchorRef.current, id);
        return true;
      }
      anchorRef.current = id;
      return false;
    },
    onRowFocus: (id) => {
      if (!enabled) return;
      setActiveId(id);
      anchorRef.current ??= id;
    },
  };
}
