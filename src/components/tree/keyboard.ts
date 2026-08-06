import { type TreeMove, type TreeNode } from "./nodes";
import { type TreeSelectionMode, type VisibleTreeNode } from "./use-tree";

/* ────────────────────────────────────────────────────────────────────────────
 * The APG key model, as ONE pure function.
 *
 * It receives the visible list and the focused id and returns an INTENT. It touches nothing: no
 * state, no DOM, no `preventDefault`. That is what makes the whole model exhaustively testable
 * without a renderer, and it means the view has exactly one place where a key becomes behaviour.
 *
 * Why this file has to exist at all is recorded in `Table.tsx`: `treegrid` is a composite widget
 * whose contract is arrow-key navigation over roving tabindex, and Table claims the plain table role
 * because it implements none of that — "AT drops out of browse mode on entering a treegrid and then
 * finds the arrow keys do nothing". `<Tree>` ships `role="tree"`. Without this, it would be the
 * thing Table refused to be.
 * ──────────────────────────────────────────────────────────────────────────── */

export type TreeIntent<Id extends string> =
  /** Move the tab stop. `extend` additionally runs a selection range from the anchor to `id`. */
  | { kind: "focus"; id: Id; extend?: boolean }
  | { kind: "expand"; id: Id }
  | { kind: "collapse"; id: Id }
  | { kind: "expandSiblings"; id: Id }
  | { kind: "activate"; id: Id }
  | { kind: "toggleSelect"; id: Id; range?: boolean; additive?: boolean }
  | { kind: "clearSelection" }
  | { kind: "move"; move: TreeMove<Id> }
  /** The key is not ours. The caller must NOT `preventDefault` — see {@link treeKeydown}. */
  | null;

/** The mutable typeahead buffer. Owned by the view; this function reads and rewrites it. */
export interface TypeaheadState {
  buffer: string;
  /** Timestamp of the last accepted keystroke. */
  at: number;
}

export interface KeyContext<Id extends string> {
  visible: readonly VisibleTreeNode<Id>[];
  expanded: ReadonlySet<Id>;
  focusedId: Id | null;
  selection: TreeSelectionMode;
  reorderEnabled: boolean;
  isDisabled: (id: Id) => boolean;
  isBranch: (id: Id) => boolean;
  /** Whether anything is selected — so `Escape` only claims the key when it has something to clear. */
  hasSelection: boolean;
  typeahead: TypeaheadState;
  now: number;
}

/** A buffer goes stale after this long, so the next letter starts a fresh search. */
const TYPEAHEAD_RESET_MS = 500;

/** Only a STRING label has text to match. JSX is not stringified — documented, never warned. */
const labelText = <Id extends string>(node: TreeNode<Id>): string | null => (typeof node.label === "string" ? node.label : null);

/**
 * The visible rows that focus may LAND on.
 *
 * A disabled node is skipped for landing but stays in `visible`: it still renders, its children are
 * still reachable, and `→` on a disabled branch still expands it. This is the opposite of the Tabs
 * decision (where arrows deliberately land on a disabled tab) and the difference is deliberate — a
 * tab strip is a small closed set where skipping hides options, while a tree is an open structure
 * where a disabled row is scaffolding.
 */
const landable = <Id extends string>(ctx: KeyContext<Id>): readonly VisibleTreeNode<Id>[] => ctx.visible.filter((v) => !ctx.isDisabled(v.node.id));

const focus = <Id extends string>(id: Id | undefined, extend = false): TreeIntent<Id> =>
  id === undefined ? null : extend ? { kind: "focus", id, extend: true } : { kind: "focus", id };

/** Step `delta` rows through the landable list. Returns `null` at either end — **a tree does not wrap.** */
function step<Id extends string>(ctx: KeyContext<Id>, delta: number, extend = false): TreeIntent<Id> {
  const rows = landable(ctx);
  if (rows.length === 0) return null;
  if (ctx.focusedId === null) return focus(rows[delta > 0 ? 0 : rows.length - 1]?.node.id, extend);

  const at = rows.findIndex((v) => v.node.id === ctx.focusedId);
  // The focused node may itself be disabled (a pointer can focus one), so it is not in `rows`.
  // Falling back to a scan over `visible` keeps ↑↓ working from there instead of jumping to an end.
  if (at === -1) return focus(nearestLandable(ctx, delta), extend);
  return focus(rows[at + delta]?.node.id, extend);
}

/** From a focused-but-unlandable row, the next landable one in `delta`'s direction. */
function nearestLandable<Id extends string>(ctx: KeyContext<Id>, delta: number): Id | undefined {
  const at = ctx.visible.findIndex((v) => v.node.id === ctx.focusedId);
  if (at === -1) return undefined;
  for (let i = at + delta; i >= 0 && i < ctx.visible.length; i += delta) {
    const candidate = ctx.visible[i]!;
    if (!ctx.isDisabled(candidate.node.id)) return candidate.node.id;
  }
  return undefined;
}

const rowOf = <Id extends string>(ctx: KeyContext<Id>, id: Id | null) => (id === null ? undefined : ctx.visible.find((v) => v.node.id === id));

/** The siblings of `id` as rendered — same parent, same level. Used by `*` and by `Alt`+arrows. */
function siblingsOf<Id extends string>(ctx: KeyContext<Id>, row: VisibleTreeNode<Id>): readonly VisibleTreeNode<Id>[] {
  return ctx.visible.filter((v) => v.parentId === row.parentId && v.depth === row.depth);
}

/**
 * Typeahead over the visible rows.
 *
 * Two standard listbox rules, and the second is the one that is always missed: repeating the SAME
 * character cycles through the nodes starting with it rather than searching for `"aa"`. Searching
 * wraps from the focused node, so `d` from the last "d" row lands back on the first.
 */
function typeahead<Id extends string>(ctx: KeyContext<Id>, char: string): TreeIntent<Id> {
  const t = ctx.typeahead;
  const stale = ctx.now - t.at > TYPEAHEAD_RESET_MS;
  const buffer = stale ? char : t.buffer + char;

  // Same character repeated ⇒ cycle on that one letter instead of searching for a doubled string.
  const cycling = buffer.length > 1 && [...buffer].every((c) => c === buffer[0]);
  const needle = (cycling ? buffer[0]! : buffer).toLowerCase();

  t.buffer = buffer;
  t.at = ctx.now;

  const rows = landable(ctx);
  if (rows.length === 0) return null;

  const from = rows.findIndex((v) => v.node.id === ctx.focusedId);
  // A fresh single-character search starts AT the focused row so a typo re-matches it; a cycle (or a
  // growing buffer) starts one past, so repeated presses advance.
  const offset = cycling || buffer.length > 1 ? 1 : 0;
  const start = from === -1 ? 0 : from + offset;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[(start + i) % rows.length]!;
    const text = labelText(row.node);
    if (text && text.toLowerCase().startsWith(needle)) return { kind: "focus", id: row.node.id };
  }
  return null;
}

/** `Alt`+arrow → the move it means, or `null` when there is nowhere to go. */
function reorderIntent<Id extends string>(ctx: KeyContext<Id>, key: string, row: VisibleTreeNode<Id>): TreeIntent<Id> {
  const id = row.node.id;
  const siblings = siblingsOf(ctx, row);
  const at = siblings.findIndex((v) => v.node.id === id);
  const prev = at > 0 ? siblings[at - 1]!.node.id : undefined;
  const next = at !== -1 && at < siblings.length - 1 ? siblings[at + 1]!.node.id : undefined;

  switch (key) {
    case "ArrowUp": {
      return prev === undefined ? null : { kind: "move", move: { id, target: prev, position: "before" } };
    }
    case "ArrowDown": {
      return next === undefined ? null : { kind: "move", move: { id, target: next, position: "after" } };
    }
    // Outdent: become the next sibling of the parent. This is also the "reparent" instruction a
    // hitbox library would emit as a fourth case — it collapses to `after` the parent, which is why
    // three positions are enough (`.claude/plans/tree/07-reorder.md`).
    case "ArrowLeft": {
      return row.parentId === null ? null : { kind: "move", move: { id, target: row.parentId, position: "after" } };
    }
    // Indent: become the last child of the previous sibling.
    case "ArrowRight": {
      return prev === undefined ? null : { kind: "move", move: { id, target: prev, position: "child" } };
    }
    default: {
      return null;
    }
  }
}

/**
 * One key → one intent.
 *
 * **Returning `null` is load-bearing.** The view must not `preventDefault` on a key this function
 * does not claim, or it eats browser shortcuts and the page's own bindings.
 */
export function treeKeydown<Id extends string>(
  event: Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey">,
  ctx: KeyContext<Id>
): TreeIntent<Id> {
  const { key } = event;

  // `Alt`+arrows are reorder, and the branch is taken on `altKey` ALONE so an Alt chord can never
  // fall through to plain navigation: `Alt+⌘+↑` used to reach `case "ArrowUp"` and move focus.
  //
  // Alt, not Ctrl: `Ctrl+↑↓` is Mission Control on macOS and is intercepted before the page sees it.
  if (event.altKey) {
    if (event.ctrlKey || event.metaKey) return null; // a three-key chord belongs to the OS
    const focused = rowOf(ctx, ctx.focusedId);
    if (!ctx.reorderEnabled || !focused) return null;
    return reorderIntent(ctx, key, focused);
  }

  // Nothing in this model is bound to Ctrl or ⌘, and both carry meanings we must not shadow — `⌘↑`
  // is the browser's own scroll/history, `^A` is select-all, `⌘C` is copy.
  if (event.ctrlKey || event.metaKey) return null;

  const row = rowOf(ctx, ctx.focusedId);
  const id = row?.node.id;

  switch (key) {
    case "ArrowDown": {
      // `Shift+↓` moves AND extends the range from the anchor, which is why `extend` rides on the
      // focus intent rather than being a second one: the two are inseparable, and the range has to
      // run to wherever focus actually landed.
      return step(ctx, 1, event.shiftKey && ctx.selection === "multiple");
    }
    case "ArrowUp": {
      return step(ctx, -1, event.shiftKey && ctx.selection === "multiple");
    }

    case "ArrowRight": {
      if (!row || id === undefined) return null;
      // The whole difference from a listbox, and it is two-step: expand, THEN descend.
      if (!ctx.isBranch(id)) return null;
      if (!ctx.expanded.has(id)) return { kind: "expand", id };
      // Expanded: the first child is the row immediately after it in `visible`, if it has one.
      const at = ctx.visible.indexOf(row);
      const child = ctx.visible[at + 1];
      if (!child || child.parentId !== id) return null; // an empty or unloaded branch
      return focus(child.node.id);
    }

    case "ArrowLeft": {
      if (!row || id === undefined) return null;
      if (ctx.isBranch(id) && ctx.expanded.has(id)) return { kind: "collapse", id };
      return row.parentId === null ? null : focus(row.parentId);
    }

    case "Home": {
      const rows = landable(ctx);
      return focus(rows[0]?.node.id);
    }
    case "End": {
      // The last VISIBLE row — a deep expanded descendant, not the last root.
      const rows = landable(ctx);
      return focus(rows.at(-1)?.node.id);
    }

    case "Enter": {
      // Activation only. Under `single` the view ALSO selects, mirroring the pointer model where a
      // click selects and a second click on an already-selected row activates — one rule in one
      // place (`Tree.tsx`), rather than two intents that could disagree about which came first.
      return id === undefined ? null : { kind: "activate", id };
    }

    case " ": {
      // Space belongs to the typeahead buffer while one is OPEN, and to selection otherwise. This is
      // the standard resolution of the conflict, and both halves are tested.
      if (ctx.typeahead.buffer.length > 0 && ctx.now - ctx.typeahead.at <= TYPEAHEAD_RESET_MS) return typeahead(ctx, " ");
      if (id === undefined) return null;
      if (ctx.selection === "none") return null;
      if (ctx.selection === "single") return { kind: "activate", id };
      return { kind: "toggleSelect", id, additive: true };
    }

    case "*": {
      // Expands the focused node's siblings, at that level only.
      return id === undefined ? null : { kind: "expandSiblings", id };
    }

    case "Escape": {
      // Clearing the buffer is unconditional and invisible, so it is a side effect rather than an
      // intent. What it must NOT do is claim the key on that basis: a tree inside a Dialog needs
      // Escape to keep bubbling and close it. So the intent is returned only when there is a real
      // selection to drop — which is also the only case a reader would expect Escape to be consumed.
      ctx.typeahead.buffer = "";
      return ctx.selection === "multiple" && ctx.hasSelection ? { kind: "clearSelection" } : null;
    }

    default: {
      // Printable single characters own typeahead. Ctrl/⌘ already returned above, so a chord can
      // never be swallowed here.
      if (key.length === 1 && key !== " ") return typeahead(ctx, key);
      return null;
    }
  }
}
