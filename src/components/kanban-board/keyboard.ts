/* ────────────────────────────────────────────────────────────────────────────
 * The board's keyboard model — PURE: `(key, state) => Intent | null`. No DOM, no React, no hook
 * instance, so every rule below is assertable without a renderer.
 *
 * That containment is not tidiness. Arrow-key behaviour has already contradicted its own source once
 * in this repo (`Tabs`), and the reason it could was that the rules lived inside a handler where the
 * only way to check them was to run a browser. Here the rules are a table and the handler is three
 * lines.
 *
 *     grep -n "hasLanes" src/components/kanban-board/keyboard.ts       # must return nothing
 *
 * Lane traversal is built in from the start rather than added with swimlanes, because the projection
 * it walks (`counts`, a dense lane × column grid) is the same shape at one lane as at six — *the
 * un-laned board IS the one-lane board*. There is no lane branch to add later, and so no lane branch
 * to get wrong.
 * ──────────────────────────────────────────────────────────────────────────── */

/** A position in the board's dense lane × column grid. `index` counts CARDS, top to bottom. */
export interface KanbanCursor {
  lane: number;
  column: number;
  index: number;
}

/**
 * What a keypress means. The view turns it into focus, a draft, or a committed move — this file
 * never touches any of them.
 */
export type KanbanIntent =
  /** Move focus. Navigate mode only. */
  | { type: "focus"; cursor: KanbanCursor }
  /** Advance the drafted destination. Grab mode only — nothing has moved yet. */
  | { type: "draft"; cursor: KanbanCursor }
  /** Pick the focused card up. */
  | { type: "grab" }
  /** Commit the draft through `board.move()`. */
  | { type: "drop" }
  /** Put it back. Restores nothing, because nothing moved. */
  | { type: "cancel" }
  /** `Alt`＋`←`/`→` on a column header — the column-reorder axis. */
  | { type: "moveColumn"; delta: -1 | 1 };

/** Just the modifier facts, so a test can call this with an object literal instead of an event. */
export interface KanbanKey {
  key: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
}

export interface KanbanKeyState {
  /** `counts[lane][column]` — how many cards the cell holds. Dense, in `layout` order. */
  counts: readonly (readonly number[])[];
  /** Per column, is it collapsed to a rail? A rail is exactly ONE landing and ONE drop slot. */
  collapsed: readonly boolean[];
  cursor: KanbanCursor;
  mode: "navigate" | "grab";
  /**
   * Where the grabbed card started. Its cell is what makes the index arithmetic asymmetric: a card
   * returning to its OWN list has `len` slots (it was removed from one of them), while any other
   * list has `len + 1`. `null` in navigate mode.
   */
  origin: KanbanCursor | null;
  /**
   * Can the card under the cursor be picked up? A disabled card is a valid navigation LANDING —
   * skipping it would hide it from a screen-reader user entirely, which is the `Tabs` precedent in
   * this repo — but it is not a valid grab SOURCE.
   */
  grabbable: boolean;
}

/* ── the two index spaces ─────────────────────────────────────────────────── */

const countAt = (state: KanbanKeyState, lane: number, column: number): number => state.counts[lane]?.[column] ?? 0;

/**
 * How many focusable landings a cell offers in NAVIGATE mode.
 *
 * A collapsed column shows a rail instead of its cards, so it offers exactly one — and it must offer
 * that one, or `←`/`→` would skip a slot that is visibly on screen.
 */
function landings(state: KanbanKeyState, lane: number, column: number): number {
  if (state.collapsed[column] === true) return 1;
  return countAt(state, lane, column);
}

/**
 * How many insertion slots a cell offers in GRAB mode.
 *
 * `len + 1` for a list the card is joining (above every card, and below the last), `len` for the list
 * it is already in — because the card vacates a slot on the way out. That single subtraction is the
 * `arrayMove` convention showing up in the keyboard model, and it is the same one `dnd.ts`'s
 * `toMove()` applies to a pointer drop; getting it wrong here would make `End` in the source column
 * aim one past the end.
 */
function slots(state: KanbanKeyState, lane: number, column: number): number {
  if (state.collapsed[column] === true) return 1;
  const len = countAt(state, lane, column);
  const origin = state.origin;
  const sameCell = origin !== null && origin.lane === lane && origin.column === column;
  return sameCell ? Math.max(1, len) : len + 1;
}

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

/* ── navigate ─────────────────────────────────────────────────────────────── */

/**
 * The nearest column at or beyond `from` (walking by `step`) that has something to land on.
 *
 * Empty columns are SKIPPED in navigate mode and only in navigate mode: there is no card in one to
 * focus, and stopping dead at the first empty column would make every column past it unreachable
 * without a pointer. In grab mode an empty column is the whole point of the gesture, so
 * {@link grabAcross} does not skip.
 */
function nextLanding(state: KanbanKeyState, lane: number, from: number, step: -1 | 1): number | null {
  const width = state.collapsed.length;
  for (let column = from; column >= 0 && column < width; column += step) {
    if (landings(state, lane, column) > 0) return column;
  }
  return null;
}

function navigateVertical(state: KanbanKeyState, step: -1 | 1): KanbanIntent | null {
  const { lane, column, index } = state.cursor;
  const here = landings(state, lane, column);
  const next = index + step;
  if (next >= 0 && next < here) return { type: "focus", cursor: { lane, column, index: next } };

  /* Off the end of a cell: cross into the adjacent LANE, same column. On an un-laned board there is
   * no adjacent lane and this returns null — which is why this needs no `hasLanes` branch. */
  for (let candidate = lane + step; candidate >= 0 && candidate < state.counts.length; candidate += step) {
    const size = landings(state, candidate, column);
    if (size > 0) return { type: "focus", cursor: { lane: candidate, column, index: step === 1 ? 0 : size - 1 } };
  }
  return null;
}

function navigateAcross(state: KanbanKeyState, step: -1 | 1): KanbanIntent | null {
  const { lane, column, index } = state.cursor;
  /* CLAMPED, never wrapped. A board is spatial: wrapping from the last column to the first teleports
   * the reader across the screen, and it would make the bound dishonest for the drop veto too. */
  const target = nextLanding(state, lane, column + step, step);
  if (target === null) return null;
  return { type: "focus", cursor: { lane, column: target, index: clamp(index, landings(state, lane, target) - 1) } };
}

/* ── grab ─────────────────────────────────────────────────────────────────── */

function grabVertical(state: KanbanKeyState, step: -1 | 1): KanbanIntent | null {
  const { lane, column, index } = state.cursor;
  const next = index + step;
  if (next >= 0 && next < slots(state, lane, column)) return { type: "draft", cursor: { lane, column, index: next } };

  for (let candidate = lane + step; candidate >= 0 && candidate < state.counts.length; candidate += step) {
    const size = slots(state, candidate, column);
    if (size > 0) return { type: "draft", cursor: { lane: candidate, column, index: step === 1 ? 0 : size - 1 } };
  }
  return null;
}

function grabAcross(state: KanbanKeyState, step: -1 | 1): KanbanIntent | null {
  const { lane, column, index } = state.cursor;
  const target = column + step;
  // No skipping here: an EMPTY column is a legitimate destination, and refusing to walk into one
  // would make it undroppable by keyboard while a pointer could reach it. A column the veto will
  // refuse is still walked to — the draft simply reports `index: null` and draws no indicator,
  // which is a wall rather than an error.
  if (target < 0 || target >= state.collapsed.length) return null;
  return { type: "draft", cursor: { lane, column: target, index: clamp(index, slots(state, lane, target) - 1) } };
}

/* ── the table ────────────────────────────────────────────────────────────── */

/**
 * One keypress → one intent, or `null` for "this key means nothing here".
 *
 * `null` is a WALL, not an error: the view neither moves nor announces. A board is walked at speed,
 * and an error announcement on every bound press is unusable — the same rule `Tree` and `Calendar`
 * both hold.
 */
export function keyIntent(event: KanbanKey, state: KanbanKeyState): KanbanIntent | null {
  const grabbing = state.mode === "grab";

  /* `Alt`＋`←`/`→` is the column-reorder axis, and it is checked FIRST so it cannot fall through to
   * plain navigation. `Alt` alone — `Alt+⌘+←` must do nothing rather than silently navigate.
   * `Ctrl+←/→` is Mission Control on macOS, hijacked at OS level, which is why this is `Alt`. */
  if (event.altKey === true && !grabbing) {
    if (event.ctrlKey === true || event.metaKey === true || event.shiftKey === true) return null;
    if (event.key === "ArrowLeft") return { type: "moveColumn", delta: -1 };
    if (event.key === "ArrowRight") return { type: "moveColumn", delta: 1 };
    return null;
  }
  // Any other modifier is someone else's shortcut (⌘←  is Back, ⇧↓ extends a selection).
  if (event.altKey === true || event.ctrlKey === true || event.metaKey === true || event.shiftKey === true) return null;

  switch (event.key) {
    case "ArrowUp": {
      return grabbing ? grabVertical(state, -1) : navigateVertical(state, -1);
    }
    case "ArrowDown": {
      return grabbing ? grabVertical(state, 1) : navigateVertical(state, 1);
    }
    case "ArrowLeft": {
      return grabbing ? grabAcross(state, -1) : navigateAcross(state, -1);
    }
    case "ArrowRight": {
      return grabbing ? grabAcross(state, 1) : navigateAcross(state, 1);
    }
    case "Home": {
      const { lane, column } = state.cursor;
      const size = grabbing ? slots(state, lane, column) : landings(state, lane, column);
      if (size === 0 || state.cursor.index === 0) return null;
      return { type: grabbing ? "draft" : "focus", cursor: { lane, column, index: 0 } };
    }
    case "End": {
      const { lane, column } = state.cursor;
      const size = grabbing ? slots(state, lane, column) : landings(state, lane, column);
      if (size === 0 || state.cursor.index === size - 1) return null;
      return { type: grabbing ? "draft" : "focus", cursor: { lane, column, index: size - 1 } };
    }
    case " ":
    case "Enter": {
      if (grabbing) return { type: "drop" };
      // A rail has no card to pick up, and a disabled card refuses to be one — both arrive here as
      // `grabbable: false`, so this file needs to know about neither.
      return state.grabbable ? { type: "grab" } : null;
    }
    case "Escape": {
      // Only meaningful mid-grab. In navigate mode `Escape` belongs to whatever encloses the board
      // (a dialog, a drawer), so swallowing it here would trap the reader.
      return grabbing ? { type: "cancel" } : null;
    }
    default: {
      return null;
    }
  }
}
