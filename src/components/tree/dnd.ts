import { type Point } from "../../lib/drag";

import { type TreeMove, type TreeMovePosition } from "./nodes";

/* ────────────────────────────────────────────────────────────────────────────
 * The tree's drop geometry — PURE, and that is the whole point of the file.
 *
 * There is no third-party vocabulary to contain here, because there is no drag dependency: reorder
 * is built on the shared `src/lib/drag.ts` (created for Calendar) plus the ~1 function below. The
 * plan originally took `@atlaskit/pragmatic-drag-and-drop` + `-hitbox`, and reversed it for two
 * reasons that are about this component: Pragmatic's element adapter IS native HTML5 DnD — the thing
 * the rejection table dings for having no touch drag — and `-hitbox/tree-item` emits FOUR
 * instructions where `TreeMovePosition` has three, because "reparent" collapses to `after` the parent,
 * which is what `Alt+←` computes by hand anyway.
 *
 * **`rowHitbox` must not read the DOM.** The rect is an argument, never a `getBoundingClientRect()`
 * call, which is what keeps this testable at all (jsdom returns zeros from that call) and what makes
 * the boundary cases assertable instead of approximable:
 *
 *     grep -v "^ \*" src/components/tree/dnd.ts | grep -n "getBoundingClientRect\|document\.\|window\."
 *
 * (comment lines excluded, or this very paragraph matches its own check — which is exactly the kind
 * of self-satisfying gate the repo's other checks are careful not to be)
 * ──────────────────────────────────────────────────────────────────────────── */

/** A row's box, in viewport coordinates. Passed IN — see the note above. */
export interface Rect {
  top: number;
  bottom: number;
  left: number;
  height: number;
}

export interface HitboxContext {
  /** One depth step, in px (`TREE_INDENT`). */
  indent: number;
  /** The target row's own depth, for the outdent-style horizontal read. */
  depth: number;
  /** Can the target hold children at all? `false` collapses the middle band into before/after. */
  canHaveChildren: boolean;
}

/**
 * Pointer position within a row → the move it means.
 *
 * Vertical bands: **top 25% → `before`**, **bottom 25% → `after`**, **middle 50% → `child`**. The
 * middle only means `child` when the target can hold children; otherwise it splits at the midpoint,
 * so a leaf still accepts a drop rather than becoming a dead zone.
 *
 * Boundaries are assigned to the OUTER band (`< 0.25` is `before`, `>= 0.75` is `after`), so the
 * three bands tile the row exactly once with no value falling through.
 */
export function rowHitbox(pt: Point, rect: Rect, ctx: HitboxContext): TreeMovePosition | null {
  if (rect.height <= 0) return null;
  if (pt.y < rect.top || pt.y > rect.bottom) return null;

  const ratio = (pt.y - rect.top) / rect.height;

  if (!ctx.canHaveChildren) return ratio < 0.5 ? "before" : "after";
  if (ratio < 0.25) return "before";
  if (ratio >= 0.75) return "after";
  return "child";
}

/**
 * How many depth steps LEFT of the target the pointer sits — the outdent read.
 *
 * A drop below the last child of a nested branch is ambiguous in a way no vertical band can resolve:
 * the reader may mean "after that child" or "after its parent", and the only signal is how far left
 * they pulled. Reported as a count of whole `indent` steps, clamped to the target's own depth (there
 * is nothing shallower than a root), so the caller can walk up that many ancestors.
 *
 * `0` means no outdent, which is every drop that is not deliberately dragged into the gutter.
 */
export function outdentSteps(pt: Point, rect: Rect, ctx: HitboxContext): number {
  if (ctx.indent <= 0) return 0;
  const left = rect.left - pt.x;
  if (left <= 0) return 0;
  return Math.min(ctx.depth, Math.floor(left / ctx.indent));
}

/** The four structural rules `canMove` applies before the caller's own veto ever runs. */
export interface MoveContext<Id extends string> {
  /** Is `candidate` inside `id`'s subtree, INCLUDING `id` itself? */
  isDescendant: (id: Id, candidate: Id) => boolean;
  isDisabled: (id: Id) => boolean;
  /** A branch whose children have not arrived — position inside it is undefined. */
  isUnloaded: (id: Id) => boolean;
  /** The node's current parent, for the no-op check. */
  parentOf: (id: Id) => Id | null;
  /** The node's index among its rendered siblings, for the no-op check. */
  indexOf: (id: Id) => number;
  /** How many rendered siblings the node has, so "already last" is decidable. */
  siblingCountOf: (id: Id) => number;
  isFiltering: boolean;
}

/**
 * The structural veto. Runs BEFORE the caller's `canMove` and cannot be overridden.
 *
 * Rule 2 is the one that matters: dropping a node into its own subtree detaches that subtree from
 * the tree entirely, which is the single most damaging thing a reorder can do. `isDescendant` is
 * self-inclusive, so it also covers "onto itself" — one rule instead of two that can drift apart.
 */
export function structurallyAllowed<Id extends string>(move: TreeMove<Id>, ctx: MoveContext<Id>): boolean {
  // 5 · Sibling positions in a filtered view are meaningless.
  if (ctx.isFiltering) return false;
  // 1 + 2 · onto itself, or into its own subtree.
  if (ctx.isDescendant(move.id, move.target)) return false;
  // 3 · into an UNLOADED branch: there is no position inside it to mean.
  if (move.position === "child" && ctx.isUnloaded(move.target)) return false;
  // 4 · either end disabled.
  if (ctx.isDisabled(move.id) || ctx.isDisabled(move.target)) return false;
  // 6 · a no-op, so no spurious `onMove` fires for a drop that changes nothing.
  return !isNoOp(move, ctx);
}

/**
 * Would this move leave the tree exactly as it is?
 *
 * Three spellings of "stay put", and all three have to be caught or a drop that moved nothing still
 * fires `onMove` — which a caller turns into a history entry, a PATCH request, or a dirty form.
 */
function isNoOp<Id extends string>(move: TreeMove<Id>, ctx: MoveContext<Id>): boolean {
  const parent = ctx.parentOf(move.id);
  const targetParent = ctx.parentOf(move.target);

  if (move.position === "child") {
    // `child` APPENDS, so being a direct child is not enough — only the LAST one stays put. A first
    // child dropped onto its own parent really does move to the end.
    return parent === move.target && ctx.indexOf(move.id) === ctx.siblingCountOf(move.id) - 1;
  }

  // `before`/`after` a sibling: it is a no-op when the node already occupies that exact slot.
  if (parent !== targetParent) return false;
  const from = ctx.indexOf(move.id);
  const to = ctx.indexOf(move.target);
  // `before` means the slot one ABOVE the target, `after` the slot one below — so the node is already
  // there when its index sits exactly on that side.
  const slot = move.position === "before" ? to - 1 : to + 1;
  return from === slot;
}

/**
 * Translate a hitbox reading into a `TreeMove`, applying the outdent walk.
 *
 * `before` never outdents: pulling left above a row means "put it before that row", and there is no
 * shallower slot at the top of a level to mean instead. `after` does, which is where the ambiguity
 * actually lives (a drop below the last child of a branch).
 */
export function toMove<Id extends string>(
  dragged: Id,
  target: Id,
  position: TreeMovePosition,
  steps: number,
  ancestorAt: (id: Id, up: number) => Id | null
): TreeMove<Id> | null {
  if (position === "after" && steps > 0) {
    const outdented = ancestorAt(target, steps);
    if (outdented !== null) return { id: dragged, target: outdented, position: "after" };
  }
  return { id: dragged, target, position };
}
