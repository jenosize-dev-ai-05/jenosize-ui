import { devWarn } from "../../lib/dev-warn";

import type * as React from "react";

/* ────────────────────────────────────────────────────────────────────────────
 * The tree's data model, and the pure functions over it.
 *
 * NO REACT beyond the type namespace. Everything here is a plain function over arrays, for two
 * reasons: it is unit-testable without a renderer, and `applyTreeMove` / `attachChildren` are
 * PUBLIC — the caller owns their `nodes`, so the caller owns applying a move or a fetch result.
 * A hook-held shadow copy of the tree would be a second source of truth that can disagree with
 * `nodes` (AGENTS §11, one state owner), so there isn't one.
 * ──────────────────────────────────────────────────────────────────────────── */

/** What a slot function is told about the row it is rendering into. */
export interface TreeNodeState {
  expanded: boolean;
  selected: boolean;
  depth: number;
  isBranch: boolean;
  /** True only while `loadChildren` is in flight for this node. */
  loading: boolean;
}

/**
 * A slot is a node, OR a function of the row's live state.
 *
 * The function form is what makes an open/closed folder glyph possible without the component
 * guessing that "a branch" means "a folder". It is DATA → NODE — the same category `docs/api-policy.md`
 * already licenses for `column.cell` and `TabItem.content` — so it is structural freedom for nobody:
 * the caller chooses what the slot SAYS, never how the tree is BUILT.
 *
 * Deliberately NOT generic over `Id`. {@link TreeNodeState} carries no id, so a type parameter here
 * would be provably dead — and a dead generic is the same dishonesty as a loose prop type: it
 * advertises a guarantee it cannot keep.
 */
export type TreeSlot = React.ReactNode | ((state: TreeNodeState) => React.ReactNode);

export interface TreeNode<Id extends string = string> {
  /** Stable identity. REQUIRED — expansion, selection and moves are all keyed by it. */
  id: Id;
  label: React.ReactNode;
  /** Nested nodes. Recursive — a child may own children of its own. */
  children?: readonly TreeNode<Id>[];
  /**
   * Force branch-ness when `children` has not been loaded yet.
   *
   *     isBranch = hasChildren ?? children != null
   *
   * So `children: []` is an **empty branch** — it keeps its chevron and expands to `emptyMessage`.
   * Conflating that with a leaf is a real bug the Table tree already shipped once: a branch whose
   * fetch resolved to nothing rendered as a leaf, and a user who had checked it could never tell.
   */
  hasChildren?: boolean;
  leading?: TreeSlot;
  trailing?: TreeSlot;
  /**
   * Override the row's composed accessible name. Wins whenever set.
   *
   * The composed name is `label` plus whatever the slots announce, and adjacent inline text runs
   * together: a row with a count chip reads **"Documents12"**. That is correct — the count is real
   * information a slot must not `aria-hidden` away (AGENTS §4) — but it reads poorly, so the host
   * offers the override rather than the slot silently dropping the chip. Same contract, same
   * spelling, as `TabItem.ariaLabel`.
   */
  ariaLabel?: string;
  /** Inert: no focus, no selection, no drag, faded. Its children stay reachable. */
  disabled?: boolean;
  /** Layout/spacing for this row only, merged via `cn()`. */
  className?: string;
}

/** Where a moved node lands relative to its target. */
export type TreeMovePosition = "before" | "after" | "child";

export interface TreeMove<Id extends string = string> {
  /** The node being moved. */
  id: Id;
  /** The reference node it is moved relative to. */
  target: Id;
  position: TreeMovePosition;
}

/* ─────────────────────────────────────────────────────────────────── predicates */

/**
 * `hasChildren ?? children != null` — the ONE place branch-ness is decided.
 *
 * Every other question (does it get a chevron, can it be dropped into, does `→` expand it) reads
 * this, so the three answers can never disagree.
 */
export function isBranch<Id extends string>(node: TreeNode<Id>): boolean {
  return node.hasChildren ?? node.children != null;
}

/** A branch whose children have not arrived yet — the shape `loadChildren` fires for. */
export function isUnloadedBranch<Id extends string>(node: TreeNode<Id>): boolean {
  return isBranch(node) && node.children == null;
}

/* ──────────────────────────────────────────────────────────────────── traversal */

/**
 * Depth-first pre-order walk. `visit` returning `false` prunes that subtree — returning
 * `undefined` (the common case) does not, so a plain side-effecting visitor needs no `return true`.
 */
export function walkTree<Id extends string>(
  nodes: readonly TreeNode<Id>[],
  visit: (node: TreeNode<Id>, depth: number, parentId: Id | null) => boolean | void
): void {
  const step = (list: readonly TreeNode<Id>[], depth: number, parentId: Id | null): void => {
    for (const node of list) {
      if (visit(node, depth, parentId) === false) continue;
      if (node.children) step(node.children, depth + 1, node.id);
    }
  };
  step(nodes, 0, null);
}

/** id → node, flattened over the whole tree. Memoised by the hook per `nodes` identity. */
export function buildNodeMap<Id extends string>(nodes: readonly TreeNode<Id>[]): ReadonlyMap<Id, TreeNode<Id>> {
  const map = new Map<Id, TreeNode<Id>>();
  walkTree(nodes, (node) => {
    map.set(node.id, node);
  });
  return map;
}

/** id → parent id (`null` for a root). The channel `←` and `Alt+←` walk up. */
export function buildParentMap<Id extends string>(nodes: readonly TreeNode<Id>[]): ReadonlyMap<Id, Id | null> {
  const map = new Map<Id, Id | null>();
  walkTree(nodes, (node, _depth, parentId) => {
    map.set(node.id, parentId);
  });
  return map;
}

/** Root-first ancestor ids of `id`, excluding `id` itself. Empty for a root or an unknown id. */
export function ancestorIds<Id extends string>(nodes: readonly TreeNode<Id>[], id: Id): readonly Id[] {
  const trail: Id[] = [];
  let found: Id[] | null = null;

  const step = (list: readonly TreeNode<Id>[]): boolean => {
    for (const node of list) {
      if (node.id === id) return true;
      if (node.children) {
        trail.push(node.id);
        if (step(node.children)) return true;
        trail.pop();
      }
    }
    return false;
  };

  if (step(nodes)) found = [...trail];
  return found ?? [];
}

/**
 * Is `candidate` inside `id`'s subtree — **including `id` itself**?
 *
 * Self-inclusive on purpose: it is the predicate `canMove` needs, and "dropping a node onto itself"
 * and "dropping a node into its own child" are the same refusal. Making the self case true here is
 * what lets that rule be one line instead of two that can drift apart.
 */
export function isDescendant<Id extends string>(nodes: readonly TreeNode<Id>[], id: Id, candidate: Id): boolean {
  const subtree = findNode(nodes, id);
  if (!subtree) return false;
  let hit = false;
  walkTree([subtree], (node) => {
    if (node.id === candidate) hit = true;
  });
  return hit;
}

function findNode<Id extends string>(nodes: readonly TreeNode<Id>[], id: Id): TreeNode<Id> | undefined {
  let found: TreeNode<Id> | undefined;
  walkTree(nodes, (node) => {
    if (node.id === id) found = node;
  });
  return found;
}

/* ──────────────────────────────────────────────────────────────── mutation (pure) */

/**
 * Remove `id` from wherever it sits, returning a NEW list.
 *
 * A parent left with no children keeps `children: []` rather than dropping the key — `[]` is an
 * EMPTY BRANCH and `undefined` is a leaf ({@link TreeNode.hasChildren}), so silently converting one
 * into the other would delete a folder by emptying it.
 */
function detach<Id extends string>(nodes: readonly TreeNode<Id>[], id: Id): readonly TreeNode<Id>[] {
  const step = (list: readonly TreeNode<Id>[]): readonly TreeNode<Id>[] =>
    list.filter((node) => node.id !== id).map((node) => (node.children ? { ...node, children: step(node.children) } : node));
  return step(nodes);
}

/** Insert `node` relative to `move.target`, returning a NEW list. Assumes `node` is already detached. */
function attach<Id extends string>(nodes: readonly TreeNode<Id>[], move: TreeMove<Id>, node: TreeNode<Id>): readonly TreeNode<Id>[] {
  const step = (list: readonly TreeNode<Id>[]): readonly TreeNode<Id>[] => {
    const at = list.findIndex((n) => n.id === move.target);

    if (at !== -1 && move.position !== "child") {
      const next = [...list];
      next.splice(move.position === "before" ? at : at + 1, 0, node);
      return next;
    }

    return list.map((n) => {
      if (n.id === move.target && move.position === "child") {
        return { ...n, children: [...(n.children ?? []), node] };
      }
      return n.children ? { ...n, children: step(n.children) } : n;
    });
  };
  return step(nodes);
}

/**
 * Apply a move and return a NEW node list. Pure — no hook required, because the caller owns
 * their data and therefore owns applying the move:
 *
 *     reorder: { onMove: (m) => setNodes((n) => applyTreeMove(n, m)) }
 *
 * A structurally impossible move (unknown id, unknown target, target inside the moved subtree)
 * **dev-warns and returns `nodes` unchanged**. It does not throw: this runs inside a drop handler
 * and a keydown, and a throw there takes the app down over a gesture the user can simply repeat.
 * `useTree`'s `canMove` already refuses all three before `onMove` fires, so reaching this is a
 * caller applying a move by hand — the warning is what tells them.
 */
export function applyTreeMove<Id extends string>(nodes: readonly TreeNode<Id>[], move: TreeMove<Id>): readonly TreeNode<Id>[] {
  const moving = findNode(nodes, move.id);
  if (!moving) {
    devWarn(`applyTreeMove: no node with id \`${move.id}\` — the move was ignored.`);
    return nodes;
  }
  if (!findNode(nodes, move.target)) {
    devWarn(`applyTreeMove: no target with id \`${move.target}\` — the move was ignored.`);
    return nodes;
  }
  // Self-inclusive, so this one check covers "onto itself" and "into its own subtree". Dropping a
  // node inside its own subtree detaches that subtree from the tree entirely, which is the single
  // most damaging thing a reorder can do.
  if (isDescendant(nodes, move.id, move.target)) {
    devWarn(`applyTreeMove: \`${move.target}\` is inside \`${move.id}\`'s own subtree — the move was ignored.`);
    return nodes;
  }

  return attach(detach(nodes, move.id), move, moving);
}

/**
 * Return a new node list with `children` attached to `id`. Pure; a no-op for an unknown id.
 *
 * The companion to `loadChildren`: the hook fetches and reports, the caller merges. Three lines at
 * the call site is the whole cost of keeping `nodes` the only source of truth.
 *
 *     onChildrenLoaded: (id, children) => setNodes((n) => attachChildren(n, id, children))
 */
export function attachChildren<Id extends string>(nodes: readonly TreeNode<Id>[], id: Id, children: readonly TreeNode<Id>[]): readonly TreeNode<Id>[] {
  let hit = false;
  const step = (list: readonly TreeNode<Id>[]): readonly TreeNode<Id>[] =>
    list.map((node) => {
      if (node.id === id) {
        hit = true;
        return { ...node, children };
      }
      return node.children ? { ...node, children: step(node.children) } : node;
    });

  const next = step(nodes);
  if (!hit) {
    devWarn(`attachChildren: no node with id \`${id}\` — nothing was attached.`);
    return nodes;
  }
  return next;
}
