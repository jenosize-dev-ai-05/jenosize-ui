import * as React from "react";

import { warnNonNegativeInt } from "../../lib/dev-warn";
import { useDebounced } from "../../lib/use-debounced";

import { structurallyAllowed, type MoveContext } from "./dnd";
import {
  ancestorIds,
  buildNodeMap,
  buildParentMap,
  isDescendant,
  isBranch as nodeIsBranch,
  isUnloadedBranch,
  walkTree,
  type TreeMove,
  type TreeNode,
} from "./nodes";

/* ────────────────────────────────────────────────────────────────────────────
 * useTree — the state layer, and the ONLY channel `<Tree>` reads.
 *
 * Same posture as `useTable()`: an exclusive engine hook plus a dumb-ish view. `<Tree tree={tree}>`
 * takes no `nodes`, no `selection`, no `filter` and no `reorder` of its own, because a second
 * channel means props that are silently dead and duplicates that can disagree
 * (docs/api-policy.md § one state owner, enforced by `pnpm state:check`).
 *
 * Five stateful axes is what earns a hook at all: expansion, selection, filter, async and reorder.
 * The invariants that fall out of their INTERACTIONS are the reason this file exists rather than a
 * pile of props — a focused node that gets filtered away, a checked branch whose children arrive
 * later, a page of expansion state surviving a data reload:
 *
 *   1. a new `nodes` identity does NOT reset expansion — ids that still exist stay expanded
 *   2. expansion of a DELETED id is dropped on the next commit, so the set can't grow unbounded
 *   3. `expandAll()` opens what is loaded, FETCHES what is not (one wave, no cascade), CLOSES nothing
 *   4. filtering never writes to `expanded`, which is what makes restore free
 *   5. a checked branch id means the whole subtree, so children arriving later inherit for free
 * ──────────────────────────────────────────────────────────────────────────── */

export type TreeSelectionMode = "none" | "single" | "multiple";

/**
 * What starts a pointer drag.
 *
 * ONE union, not a `dragHandle?: boolean` — the two answers are mutually exclusive, and the member
 * owns EVERY behaviour derived from it in one table (AGENTS §4):
 *
 *   row    the whole row drags, and the GRAB CURSOR on that whole box is the affordance. No grip
 *          glyph: the grip marks the place you drag FROM, and here that place is the entire row, so a
 *          16px mark inside it points at the one spot that is no more draggable than the rest.
 *   grip   only the grip drags, so the glyph is present and always visible: hiding the sole
 *          affordance would hide the feature, and on a touch device forever. Leaves the row's own
 *          pointer events entirely to selection and activation.
 *
 * It lives HERE rather than on `<Tree>` because a `handle` prop on the view would be silently dead
 * whenever `reorder` is `false` — a switch and its settings travel as ONE object (AGENTS §11).
 */
export type TreeDragHandle = "row" | "grip";

export interface TreeReorderOptions<Id extends string = string> {
  /** Apply the move to your own data — `(m) => setNodes((n) => applyTreeMove(n, m))`. */
  onMove: (move: TreeMove<Id>) => void;
  /** Extra veto, on top of the structural checks the hook always applies. */
  canMove?: (move: TreeMove<Id>) => boolean;
  /** @default "row" */
  handle?: TreeDragHandle;
}

export interface UseTreeOptions<Id extends string = string> {
  /** The hierarchy. The ONE data channel — `<Tree>` has none. */
  nodes: readonly TreeNode<Id>[];

  /* ── expansion ──────────────────────────────────────────────────────────── */

  /** Controlled expansion. A `Set` or an array — both are accepted. */
  expanded?: ReadonlySet<NoInfer<Id>> | readonly NoInfer<Id>[];
  /** Uncontrolled seed, read once. */
  defaultExpanded?: readonly NoInfer<Id>[];
  onExpandedChange?: (ids: ReadonlySet<Id>) => void;

  /* ── selection ──────────────────────────────────────────────────────────── */

  /** @default "none" */
  selection?: TreeSelectionMode;
  /**
   * Cascading tri-state checkboxes, where a checked branch means its whole subtree.
   *
   * Ignored unless `selection="multiple"`.
   */
  checkboxes?: boolean;
  selected?: ReadonlySet<NoInfer<Id>> | readonly NoInfer<Id>[];
  defaultSelected?: readonly NoInfer<Id>[];
  onSelectedChange?: (ids: ReadonlySet<Id>) => void;

  /** Activation is NOT selection — `Enter`, a double-click, or a second click on a selected node. */
  onActivate?: (node: TreeNode<Id>) => void;

  /* ── async ──────────────────────────────────────────────────────────────── */

  /** Fetch a branch's children on its first expand. The result reaches you via `onChildrenLoaded`. */
  loadChildren?: (node: TreeNode<Id>) => Promise<readonly TreeNode<Id>[]>;
  /** Merge the result into your own data — `(id, kids) => setNodes((n) => attachChildren(n, id, kids))`. */
  onChildrenLoaded?: (id: Id, children: readonly TreeNode<Id>[]) => void;

  /* ── filter ─────────────────────────────────────────────────────────────── */

  /** Narrow to matches plus the paths that reach them. Your own search box's state. */
  filter?: string;
  /** Override matching. Default: case-insensitive substring on a **string** `label`. */
  match?: (node: TreeNode<Id>, query: string) => boolean;
  /** @default 150 */
  filterDelay?: number;

  /* ── reorder ────────────────────────────────────────────────────────────── */

  /**
   * Drag-and-drop plus `Alt`+arrow moves. Absent or `false` is off; an options object is on.
   *
   * NOT `AtLeastOne<…>` — deliberately, and this is the one place in the library where that helper
   * would make a config WEAKER. `AtLeastOne` exists to reject `{}` for an all-optional group
   * (`paginate`), and it does that by requiring one key while making **every other key optional** —
   * including a genuinely required one. `AtLeastOne<TreeReorderOptions>` therefore admits
   * `{ canMove }` with no `onMove`: a reorder that vetoes moves and can never apply one.
   *
   * `onMove` being required does the whole job on its own: `{}` is already a type error because the
   * field is missing, which is the same rejection for a better reason. Both cases are probed in
   * `Tree.test-d.tsx`, since `state:check` only compares top-level names and cannot see in here.
   */
  reorder?: false | TreeReorderOptions<Id>;

  /** Rows the caller renders as non-interactive, on top of each node's own `disabled`. */
  disabledNodes?: (node: TreeNode<Id>) => boolean;
}

/** One row of the flattened, expansion- and filter-applied list the view and the keyboard share. */
export interface VisibleTreeNode<Id extends string = string> {
  node: TreeNode<Id>;
  depth: number;
  parentId: Id | null;
  /** Position among its RENDERED siblings — what `*` and a drop position count against. */
  index: number;
  siblingCount: number;
}

export type TreeCheckedState = "checked" | "unchecked" | "mixed";

/** How a selection toggle behaves. `range` extends from the anchor; `additive` keeps the rest. */
export interface TreeToggleOptions {
  range?: boolean;
  additive?: boolean;
}

export interface UseTreeResult<Id extends string = string> {
  /** Echoed back — the view never gets a second data channel (AGENTS §11). */
  nodes: readonly TreeNode<Id>[];
  /**
   * Pre-order flattened, expansion- and filter-applied. THE list that drives roving focus, ↑↓,
   * Home/End and typeahead. Derived once here so the view and the keyboard model can never
   * disagree about what "the next node" means.
   */
  visible: readonly VisibleTreeNode<Id>[];

  expanded: ReadonlySet<Id>;
  toggleExpanded: (id: Id) => void;
  expand: (id: Id) => void;
  collapse: (id: Id) => void;
  /** Every branch whose children are LOADED. Fires zero fetches — see the note on the impl. */
  expandAll: () => void;
  collapseAll: () => void;
  /** Expand `id` and every RENDERED sibling at its level — the `*` key. ONE commit. */
  expandSiblings: (id: Id) => void;
  /** Expand every ancestor of `id` so it becomes visible. Does NOT expand `id` itself. */
  revealNode: (id: Id) => void;

  selection: TreeSelectionMode;
  checkboxes: boolean;
  /** The stored set. Under cascade a BRANCH id means its whole subtree. */
  selected: ReadonlySet<Id>;
  checkedState: (id: Id) => TreeCheckedState;
  /** Concrete LOADED leaf ids implied by `selected`. A form should submit `selected`, not this. */
  checkedLeaves: ReadonlySet<Id>;
  toggleSelected: (id: Id, opts?: TreeToggleOptions) => void;
  clearSelected: () => void;

  loading: ReadonlySet<Id>;
  failed: ReadonlySet<Id>;
  retryLoad: (id: Id) => void;

  isFiltering: boolean;
  /** The nodes that actually MATCHED — never the ancestors kept alongside them. */
  matches: ReadonlySet<Id>;
  /** The DEBOUNCED query, so a highlight can never lag the rows it marks. */
  query: string;

  reorderEnabled: boolean;
  /** Echoed for the view, which draws the grip. `"row"` when reorder is off — nothing reads it. */
  reorderHandle: TreeDragHandle;
  canMove: (move: TreeMove<Id>) => boolean;
  move: (move: TreeMove<Id>) => void;

  isDisabled: (id: Id) => boolean;
  isBranch: (id: Id) => boolean;
  nodeById: (id: Id) => TreeNode<Id> | undefined;
  parentOf: (id: Id) => Id | null;
  onActivate?: (node: TreeNode<Id>) => void;
}

const toSet = <Id extends string>(v: ReadonlySet<Id> | readonly Id[] | undefined): ReadonlySet<Id> | undefined =>
  v === undefined ? undefined : v instanceof Set ? v : new Set(v as readonly Id[]);

/** Module-level and frozen, so an uncontrolled tree does not re-render on identity churn. */
const EMPTY_SET: ReadonlySet<never> = new Set<never>();

const emptySet = <Id extends string>(): ReadonlySet<Id> => EMPTY_SET as ReadonlySet<Id>;

export function useTree<const Id extends string>(options: UseTreeOptions<Id>): UseTreeResult<Id> {
  const { nodes, onExpandedChange, onSelectedChange, onActivate, disabledNodes } = options;

  const nodeMap = React.useMemo(() => buildNodeMap(nodes), [nodes]);
  const parentMap = React.useMemo(() => buildParentMap(nodes), [nodes]);

  // The one genuinely-open scalar here, and it owes a tripwire because nothing else would report it:
  // a negative delay arms no timer and a fractional one is meaningless, and both would just look
  // like "the filter feels wrong". Non-negative, not positive — `0` means apply every keystroke.
  React.useEffect(() => {
    warnNonNegativeInt("Tree", "filterDelay", options.filterDelay);
  }, [options.filterDelay]);

  /* ── expansion ────────────────────────────────────────────────────────────
   * Controlled-or-uncontrolled exactly like `useTable`: state seeded once from `default*`, the
   * controlled prop shadowing it when present, and every mutation copy-on-write through ONE commit
   * that skips `setState` while controlled. */

  const [expandedState, setExpandedState] = React.useState<ReadonlySet<Id>>(() => toSet(options.defaultExpanded) ?? emptySet<Id>());
  const expanded = toSet(options.expanded) ?? expandedState;

  /* The expand actions are defined above the async block that implements the fetch, so they reach it
   * through a ref rather than by hoisting the whole loader. Deliberately NOT an effect on `expanded`:
   * the fetch hangs off the expand ACTION, because a resolver called during render reading a mutable
   * cache is the "spins forever" bug the Table tree already paid for.
   *
   * It REPORTS BACK, and `expandAll` is why: an unloaded branch is worth opening only when something
   * will render inside it — a skeleton while a fetch is in flight, or the failure row if one already
   * failed. `true` means "this branch has an attempt behind it", so with no `loadChildren` at all the
   * answer is always `false` and nothing opens over an empty group. `expand`/`toggleExpanded` ignore
   * the result: the user pointed at that one row, so it opens either way. */
  const maybeFetch = React.useRef<(id: Id) => boolean>(() => false);

  /** Read by the expansion actions above, which are declared before the filter block computes it. */
  const filteringRef = React.useRef(false);

  /* The set as of the LAST COMMIT, not the last render — the baseline every mutation builds from.
   *
   * Without it, two `expand()` calls in one tick both start from the same rendered `expanded` and the
   * second silently discards the first. That is not hypothetical: `*` (expand siblings) was written
   * as a loop over `expand()` and, in the browser, expanded exactly one sibling and dropped the rest.
   * jsdom reproduced it too — the state was simply never asserted at the set level.
   *
   * Re-synced to the authoritative value on every render, so drift is bounded to a single tick even
   * for a controlled tree that ignores `onExpandedChange`. */
  const latestExpanded = React.useRef(expanded);
  latestExpanded.current = expanded;

  const commitExpanded = React.useCallback(
    (next: ReadonlySet<Id>) => {
      // Drop ids that no longer exist. Expansion survives a data reload on purpose (ids that are
      // still there stay open), but a set that only ever GREW would accumulate every folder the
      // user ever opened across every reload — and a persisted copy of it would never shrink.
      let pruned = next;
      for (const id of next) {
        if (!nodeMap.has(id)) {
          pruned = new Set([...next].filter((candidate) => nodeMap.has(candidate)));
          break;
        }
      }
      latestExpanded.current = pruned;
      if (options.expanded === undefined) setExpandedState(pruned);
      onExpandedChange?.(pruned);
    },
    [nodeMap, onExpandedChange, options.expanded]
  );

  const expand = React.useCallback(
    (id: Id) => {
      const base = latestExpanded.current;
      // The fetch is attempted even when already expanded is false-y here, because `expand` on an
      // open branch is a no-op and there is nothing new to load.
      if (base.has(id)) return;
      maybeFetch.current(id);
      commitExpanded(new Set(base).add(id));
    },
    [commitExpanded]
  );

  const collapse = React.useCallback(
    (id: Id) => {
      const base = latestExpanded.current;
      if (!base.has(id)) return;
      const next = new Set(base);
      next.delete(id);
      commitExpanded(next);
    },
    [commitExpanded]
  );

  const toggleExpanded = React.useCallback(
    (id: Id) => {
      const next = new Set(latestExpanded.current);
      if (next.has(id)) next.delete(id);
      else {
        next.add(id);
        maybeFetch.current(id);
      }
      commitExpanded(next);
    },
    [commitExpanded]
  );

  const expandAll = React.useCallback(() => {
    // A no-op while filtering, not an error: everything kept is already rendered expanded by the
    // override, so writing the whole tree into `expanded` would only corrupt what clearing restores.
    if (filteringRef.current) return;
    /* Every branch it can reach: the LOADED ones open immediately (`children: []` included — that one
     * opens to `emptyMessage`, which is honest), and every UNFETCHED one gets its fetch fired and
     * opens onto its own skeleton.
     *
     * Fetching here is a deliberate reversal, so the old reasoning is worth keeping visible: this
     * used to expand only what was already loaded, on the grounds that one keystroke must never fan
     * out into N requests. It is the owner's call, and the trade it buys is the obvious reading of the
     * button — "expand all" on a lazy tree that opens nothing is a dead control, and on the async
     * story it looked exactly like a bug. The fan-out is real and it is the accepted cost.
     *
     * ONE WAVE, not a cascade. Children that ARRIVE from this press are not chased: a branch three
     * levels down is unknown at press time, and following arrivals would turn one click into an
     * open-ended crawl of the whole remote tree — with no way to stop it and no idea how large it is.
     * Press again to take the next level; each press is bounded by what is on screen.
     *
     * A failed branch is NOT retried — its live `failed` attempt still gates the fetch, and `retryLoad` stays the
     * only way back from a failure, so a bulk expand can't quietly re-spend requests on branches that
     * are already known to fail. It does OPEN, which is what surfaces its "Couldn't load / Retry" row.
     *
     * A UNION with what is already open, never a fresh set — "expand all" EXPANDS, and it must not
     * close a single row. Replacing the set read as "leave unloaded branches closed" and did something
     * much worse: it CLOSED every branch that was open-but-unloaded, which is exactly the two rows the
     * async story exists to show. Mid-flight, the skeleton vanished while the row kept reporting
     * `aria-busy`, and the children then landed in a branch the user had opened and never asked to
     * close. After a failure, the "Couldn't load / Retry" row disappeared — and `retryLoad` is only
     * reachable through that button, so one press of Expand all deleted the only way back. */
    const base = latestExpanded.current;
    const next = new Set(base);
    for (const node of nodeMap.values()) {
      if (!nodeIsBranch(node)) continue;
      if (node.children != null) {
        next.add(node.id);
        continue;
      }
      // Unloaded: fire the fetch, and open it only if there is now something inside to see. With no
      // `loadChildren` nothing ever arrives, so it stays closed rather than reporting `aria-expanded`
      // over a group that does not exist.
      if (maybeFetch.current(node.id)) next.add(node.id);
    }
    // A union can only grow, so equal size ⇒ nothing changed, and an unchanged commit would fire
    // `onExpandedChange` for a keystroke that expanded nothing (`collapseAll` guards the same way).
    // The FETCHES above still fired — this guards the expansion commit, not the requests.
    if (next.size === base.size) return;
    commitExpanded(next);
  }, [commitExpanded, nodeMap]);

  const collapseAll = React.useCallback(() => {
    if (latestExpanded.current.size === 0) return;
    commitExpanded(emptySet<Id>());
  }, [commitExpanded]);

  const revealNode = React.useCallback(
    (id: Id) => {
      if (!nodeMap.has(id)) return;
      const base = latestExpanded.current;
      const trail = ancestorIds(nodes, id);
      const missing = trail.filter((ancestor) => !base.has(ancestor));
      // A root node has no ancestors, and re-committing an unchanged set would fire
      // `onExpandedChange` for a call that changed nothing.
      if (missing.length === 0) return;
      const next = new Set(base);
      for (const ancestor of missing) next.add(ancestor);
      commitExpanded(next);
    },
    [commitExpanded, nodeMap, nodes]
  );

  /* ── filter ───────────────────────────────────────────────────────────────
   * Typing narrows the tree to matches PLUS the paths that reach them, opens those paths, and puts
   * everything back exactly as it was when the query clears.
   *
   * `filter` is a controlled prop with no `onFilterChange`: it is the caller's own search box state,
   * so it never enters the controlled/uncontrolled pattern and there is nothing to desync.
   *
   * RESTORE IS FREE, and that is the whole design: while filtering, every kept branch renders expanded
   * as an OVERRIDE inside the `visible` computation — `expanded` is never written to. Writing to it is
   * what makes restore impossible, so there is no snapshot to take and nothing to put back. */

  const rawQuery = options.filter ?? "";
  const filterDelay = options.filterDelay ?? 150;
  const debounced = useDebounced(rawQuery, filterDelay);
  /* Clearing is never debounced — the same exemption `useTable`'s `appliedQuery` makes. A Clear button
   * that leaves the narrowed rows on screen for another 150ms reads as a dead control, and restoring
   * the full tree costs nothing: there is no request to save. */
  const query = rawQuery === "" ? "" : debounced;
  const isFiltering = query.trim().length > 0;
  filteringRef.current = isFiltering;

  const match = options.match;

  /* ONE pass, memoised on `nodes` + the DEBOUNCED query + `match` identity.
   *
   * `kept` is what renders; `matches` holds only the GENUINE matches, so the view can mark those rows
   * and only those — which is exactly how a reader tells "this row matched" from "this row is on the
   * way to one". */
  const { kept, matches } = React.useMemo(() => {
    if (!isFiltering) return { kept: null, matches: emptySet<Id>() };

    const needle = query.trim().toLowerCase();
    const hit = (node: TreeNode<Id>) => {
      if (match) return match(node, query);
      // Only a STRING label has text to match. JSX is not stringified — documented, never warned.
      return typeof node.label === "string" && node.label.toLowerCase().includes(needle);
    };

    const keptIds = new Set<Id>();
    const matchIds = new Set<Id>();

    const step = (list: readonly TreeNode<Id>[]): boolean => {
      let any = false;
      for (const node of list) {
        const self = hit(node);
        if (self) matchIds.add(node.id);
        const below = node.children ? step(node.children) : false;
        // An UNLOADED branch is always kept and never marked: we cannot know whether it matches, and
        // hiding it would claim it does not.
        const unloaded = isUnloadedBranch(node);
        if (self || below || unloaded) {
          keptIds.add(node.id);
          any = true;
        }
      }
      return any;
    };
    step(nodes);

    return { kept: keptIds as ReadonlySet<Id>, matches: matchIds as ReadonlySet<Id> };
  }, [isFiltering, match, nodes, query]);

  /* ── the visible list ─────────────────────────────────────────────────────── */

  const visible = React.useMemo<readonly VisibleTreeNode<Id>[]>(() => {
    const out: VisibleTreeNode<Id>[] = [];
    const step = (list: readonly TreeNode<Id>[], depth: number, parentId: Id | null) => {
      // Filtered out FIRST, so `index` / `siblingCount` count RENDERED siblings: with a filter
      // dropping one child, the rest renumber.
      const rendered = kept === null ? list : list.filter((node) => kept.has(node.id));
      const siblingCount = rendered.length;
      for (const [index, node] of rendered.entries()) {
        out.push({ node, depth, parentId, index, siblingCount });
        const children = node.children;
        // While filtering, every kept branch renders EXPANDED. An override here, never a write to
        // `expanded` — see the note on the filter block. A user who manually collapses mid-filter is
        // deliberately ignored: the query is their intent, and honouring both would need a third state.
        const open = kept === null ? expanded.has(node.id) : true;
        // `isBranch` gates it so an explicit `hasChildren: false` beats a populated `children`.
        if (nodeIsBranch(node) && children && children.length > 0 && open) {
          step(children, depth + 1, node.id);
        }
      }
    };
    step(nodes, 0, null);
    return out;
  }, [expanded, kept, nodes]);

  /**
   * `id` and every RENDERED sibling at its level, in ONE commit.
   *
   * A set-level operation rather than a loop over `expand()` in the view, for the same reason
   * `expandAll` and `revealNode` are: one commit means one `onExpandedChange`, so a caller persisting
   * expansion writes once per keystroke instead of once per sibling.
   *
   * "Rendered siblings" reads `visible`, so under a filter it means the siblings the user can
   * actually see — and the parent's own siblings are untouched, which is what makes `*` a
   * level-scoped key rather than a second `expandAll`.
   *
   * UNLOADED siblings are FETCHED, exactly like `expandAll` — and `*` is the easier call of the two,
   * because it is strictly the smaller fan-out: one level of rendered rows, not the whole tree. What it
   * must not do is what it did before: open them without fetching, which put `aria-expanded="true"` on a
   * row whose group does not exist — no children, no skeleton, no failure row. With no `loadChildren`
   * there is nothing to wait for, so the sibling stays closed instead.
   */
  const expandSiblings = React.useCallback(
    (id: Id) => {
      const row = visible.find((v) => v.node.id === id);
      if (!row) return;
      const next = new Set(latestExpanded.current);
      const before = next.size;
      for (const candidate of visible) {
        if (candidate.parentId !== row.parentId || candidate.depth !== row.depth) continue;
        const node = nodeMap.get(candidate.node.id);
        if (!node || !nodeIsBranch(node)) continue;
        // A loaded sibling just opens. An unloaded one is fetched first, and opens only if there is now
        // a skeleton or a failure row to see — the `||` short-circuits, so a loaded branch fires nothing.
        if (node.children != null || maybeFetch.current(candidate.node.id)) next.add(candidate.node.id);
      }
      // The fetches above have already fired; this guards the expansion commit only.
      if (next.size === before) return;
      commitExpanded(next);
    },
    [commitExpanded, nodeMap, visible]
  );

  /* ── lookups ──────────────────────────────────────────────────────────────── */

  const nodeById = React.useCallback((id: Id) => nodeMap.get(id), [nodeMap]);
  const parentOf = React.useCallback((id: Id) => parentMap.get(id) ?? null, [parentMap]);

  const isDisabled = React.useCallback(
    (id: Id) => {
      const node = nodeMap.get(id);
      if (!node) return false;
      return node.disabled === true || disabledNodes?.(node) === true;
    },
    [disabledNodes, nodeMap]
  );

  const isBranchById = React.useCallback(
    (id: Id) => {
      const node = nodeMap.get(id);
      return node ? nodeIsBranch(node) : false;
    },
    [nodeMap]
  );

  /* ── selection ────────────────────────────────────────────────────────────
   * Three products from one union plus one boolean, with ONE derivation table so the member owns
   * every behaviour it implies (AGENTS §4):
   *
   *   selection    checkboxes    chrome              cascade   `mixed`   click
   *   "none"       ignored       none                —         —         activate only
   *   "single"     ignored       row fill            —         —         select; 2nd click activates
   *   "multiple"   false         row fill            no        no        replace; ctrl/shift modify
   *   "multiple"   true          checkbox + fill     YES       YES       toggle this node
   *
   * `checkboxes` being inert under `none`/`single` is a known, accepted cost (the owner chose it over
   * a four-member union). What keeps it contained is that CASCADE IS DERIVED FROM IT rather than
   * being a second prop — one knob, one table — and that the TSDoc says "Ignored unless
   * selection='multiple'" verbatim. No dev-warn: a warning policing a type-invented state is the
   * smell, not the fix. */

  const selection = options.selection ?? "none";
  const checkboxes = options.checkboxes ?? false;
  /** Cascade is DERIVED. There is no `cascade` prop, and there must not be one. */
  const cascade = selection === "multiple" && checkboxes;

  const [selectedState, setSelectedState] = React.useState<ReadonlySet<Id>>(() => toSet(options.defaultSelected) ?? emptySet<Id>());
  const selected = toSet(options.selected) ?? selectedState;

  // Same within-tick baseline as expansion, for the same reason.
  const latestSelected = React.useRef(selected);
  latestSelected.current = selected;

  /* The anchor a `Shift`-range runs from: the last node picked by a PLAIN selection.
   *
   * A hook-internal ref, not view state — which is a deliberate deviation from the plan. The plan put
   * it in the view "because it is presentation", but the signature it also specifies
   * (`toggleSelected(id, { range })`) has nowhere to pass an anchor in, and a range is computed from
   * the same commits this file already owns. It is not a sixth desyncable axis: no caller can see it
   * or set it. */
  const anchor = React.useRef<Id | null>(null);

  const commitSelected = React.useCallback(
    (next: ReadonlySet<Id>) => {
      latestSelected.current = next;
      if (options.selected === undefined) setSelectedState(next);
      onSelectedChange?.(next);
    },
    [onSelectedChange, options.selected]
  );

  /**
   * `"checked"` · `"unchecked"` · `"mixed"`.
   *
   * Under cascade a BRANCH ID MEANS ITS WHOLE SUBTREE, which is the decision the whole async story
   * rests on: checking a collapsed, never-fetched folder stores that one id, and children arriving
   * later inherit for free — no fetch-on-click, no request fan-out, and it survives a reload.
   * Unloaded children are simply never visited, which is exactly why the model works.
   */
  const checkedState = React.useCallback(
    (id: Id): TreeCheckedState => {
      if (selected.has(id)) return "checked";
      // Without cascade there is no inheritance and no partial state — `mixed` must never appear.
      if (!cascade) return "unchecked";
      for (const ancestor of ancestorIds(nodes, id)) if (selected.has(ancestor)) return "checked";

      const node = nodeMap.get(id);
      if (!node || !nodeIsBranch(node)) return "unchecked";
      let hit = false;
      walkTree(node.children ?? [], (descendant) => {
        if (selected.has(descendant.id)) hit = true;
      });
      return hit ? "mixed" : "unchecked";
    },
    [cascade, nodeMap, nodes, selected]
  );

  /**
   * The concrete LOADED leaves implied by `selected` — the getter the branch-id model owes callers.
   *
   * It only ever sees loaded nodes, so **a form should submit `selected`** (the subtree claims) and
   * not this. Documented loudly for the same reason it exists: on a lazy tree the two answers differ.
   */
  const checkedLeaves = React.useMemo<ReadonlySet<Id>>(() => {
    if (selection === "none") return emptySet<Id>();
    const out = new Set<Id>();
    const step = (list: readonly TreeNode<Id>[], inherited: boolean) => {
      for (const node of list) {
        const claimed = inherited || selected.has(node.id);
        if (nodeIsBranch(node)) step(node.children ?? [], cascade && claimed);
        else if (claimed) out.add(node.id);
      }
    };
    step(nodes, false);
    return out;
  }, [cascade, nodes, selected, selection]);

  /**
   * Uncheck a node whose checked state is INHERITED from an ancestor.
   *
   * The interesting case, and the one that needs its own helper: the ancestor's claim has to be
   * broken up rather than dropped. Remove it, then walk down the path to `id` adding every sibling
   * we step PAST — so everything that was implicitly checked stays checked, and only `id`'s branch of
   * the path loses the claim. `id` itself is never re-added.
   */
  const explodeAncestor = React.useCallback(
    (base: ReadonlySet<Id>, ancestor: Id, id: Id): Set<Id> => {
      const next = new Set(base);
      next.delete(ancestor);

      const trail = ancestorIds(nodes, id);
      const path = [...trail.slice(trail.indexOf(ancestor) + 1), id];
      let current: Id = ancestor;
      for (const stepId of path) {
        const siblings = nodeMap.get(current)?.children ?? [];
        for (const child of siblings) {
          if (child.id !== stepId) next.add(child.id);
        }
        current = stepId;
      }
      return next;
    },
    [nodeMap, nodes]
  );

  /** The ids between the anchor and `id` in VISIBLE order — so a range never silently includes
   *  collapsed descendants the user cannot see. */
  const rangeIds = React.useCallback(
    (from: Id, to: Id): readonly Id[] => {
      const a = visible.findIndex((v) => v.node.id === from);
      const b = visible.findIndex((v) => v.node.id === to);
      if (a === -1 || b === -1) return [to];
      return visible.slice(Math.min(a, b), Math.max(a, b) + 1).map((v) => v.node.id);
    },
    [visible]
  );

  const toggleSelected = React.useCallback(
    (id: Id, opts?: TreeToggleOptions) => {
      if (selection === "none") return;
      // A disabled row is untouchable, not merely un-highlighted: selection must agree with the UI or
      // a bulk action receives rows the tree rendered as inert.
      if (isDisabled(id)) return;

      const base = latestSelected.current;

      if (selection === "single") {
        // SET, not toggle — and the name is still `toggleSelected` because that is what it does under
        // `multiple`. Deselecting on a re-click would fight the documented "a second click on an
        // already-selected node activates": the row would go dark at the moment it fires `onActivate`.
        if (base.size === 1 && base.has(id)) return;
        anchor.current = id;
        commitSelected(new Set([id]));
        return;
      }

      if (opts?.range && anchor.current !== null) {
        const next = new Set(base);
        for (const rangeId of rangeIds(anchor.current, id)) {
          if (!isDisabled(rangeId)) next.add(rangeId);
        }
        commitSelected(next);
        return;
      }

      // Cascade always toggles the one node (a checkbox click means that and nothing else); without
      // checkboxes, a PLAIN click replaces the selection and only ctrl/⌘ is additive.
      const additive = cascade || opts?.additive === true;

      if (!additive) {
        anchor.current = id;
        commitSelected(new Set([id]));
        return;
      }

      anchor.current = id;

      if (base.has(id)) {
        const next = new Set(base);
        next.delete(id);
        commitSelected(next);
        return;
      }

      if (cascade) {
        const inheritedFrom = ancestorIds(nodes, id).find((a) => base.has(a));
        if (inheritedFrom !== undefined) {
          commitSelected(explodeAncestor(base, inheritedFrom, id));
          return;
        }
        // Checking a node makes every descendant id in the set REDUNDANT. Leaving them makes the set
        // grow without bound across sessions, and a persisted copy never shrinks.
        const next = new Set(base);
        const node = nodeMap.get(id);
        if (node) walkTree(node.children ?? [], (descendant) => void next.delete(descendant.id));
        next.add(id);
        // NOTE what is deliberately absent: no walk UP to auto-add a parent whose children are now
        // all checked. That would convert an explicit leaf selection into a subtree claim, which then
        // swallows children added later. `checkedState` step 3 still DISPLAYS the parent as checked;
        // the stored set stays honest.
        commitSelected(next);
        return;
      }

      commitSelected(new Set(base).add(id));
    },
    [cascade, commitSelected, explodeAncestor, isDisabled, nodeMap, nodes, rangeIds, selection]
  );

  const clearSelected = React.useCallback(() => {
    if (latestSelected.current.size === 0) return;
    anchor.current = null;
    commitSelected(emptySet<Id>());
  }, [commitSelected]);

  /* ── async children ──────────────────────────────────────────────────────
   * A branch fetches its children on FIRST EXPAND, and the hook does not merge the result: it calls
   * `loadChildren`, tracks in-flight and failed ids, and hands the children to `onChildrenLoaded`.
   * The caller merges and passes a new `nodes` array (`attachChildren` is exported for exactly that).
   *
   * That is the same line `<Table>` holds — the engine echoes state, the caller owns the rows — and it
   * is what keeps "one state owner" true. A hook-held shadow tree would be a second source of truth
   * that can disagree with `nodes`.
   *
   * Three traps are already recorded from the Table tree, and all three are handled here:
   *   · an empty branch read as a leaf     → `hasChildren` / `children: []` (phase 1)
   *   · a resolver called during RENDER    → the fetch hangs off the expand ACTION, never a render
   *   · new children as a mutated array   → they arrive as a new `nodes` identity, from the caller
   */

  const [loading, setLoading] = React.useState<ReadonlySet<Id>>(() => emptySet<Id>());
  const [failed, setFailed] = React.useState<ReadonlySet<Id>>(() => emptySet<Id>());

  /* Every branch with a LIVE attempt behind it, and what that attempt is. Synchronous — `loading` and
   * `failed` above are the public mirrors and they are a render behind, which is too late for the
   * decision `shouldFetch` has to make inside the click that starts the fetch.
   *
   * "Live" is the whole point, and this used to be a `Set` of every id ever fired at ("attempted") that
   * NOTHING ever pruned. A successful load left its id in the set forever, so if those children later
   * went away — a data reload, a `Reset` button, any new `nodes` that drops them — the branch could
   * never be fetched again: `shouldFetch` said no, and it opened onto an empty group for the rest of the
   * session. The playground's own Reset did exactly that.
   *
   * What actually blocks a second request is narrower than "we tried once", and both members say so:
   *   flight   don't duplicate a request that is already out
   *   failed   `retryLoad` is the only way back — a reopen must not silently spend another request
   * A SUCCESS is not a blocker at all: the loaded `children` are, and `isUnloadedBranch` reads them
   * from the data, so the entry is dropped and the truth stays in one place. */
  const attemptState = React.useRef(new Map<Id, "flight" | "failed">());
  /** Per-id attempt counter, so a settle that a `retryLoad` superseded can be dropped. */
  const attempt = React.useRef(new Map<Id, number>());
  /* Unmount safety — and note it sets `true` on MOUNT, not only `false` on cleanup.
   *
   * A cleanup-only version is wrong in dev and silently so: StrictMode mounts, cleans up, and mounts
   * again, so `mounted.current` latched `false` on that first cleanup and never came back. Every
   * settle was then dropped by the guard below — a branch spun forever, `loading` never cleared, and
   * a failure never reached `failed`. It cost nothing in tests (no StrictMode there) and broke the
   * whole async story in the playground, which is the one place it exists to be seen. */
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Read through refs so `fetchChildren` is stable: a caller passing an inline
  // `loadChildren={(n) => api.get(n.id)}` would otherwise re-create every expand handler each render.
  const loadRef = React.useRef(options.loadChildren);
  const loadedRef = React.useRef(options.onChildrenLoaded);
  const nodeMapRef = React.useRef(nodeMap);
  loadRef.current = options.loadChildren;
  loadedRef.current = options.onChildrenLoaded;
  nodeMapRef.current = nodeMap;

  const fetchChildren = React.useCallback((node: TreeNode<Id>) => {
    const load = loadRef.current;
    if (!load) return;

    const id = node.id;
    attemptState.current.set(id, "flight");
    const mine = (attempt.current.get(id) ?? 0) + 1;
    attempt.current.set(id, mine);

    setLoading((prev) => new Set(prev).add(id));
    setFailed((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

    const settle = (fn: () => void) => {
      // Three ways a settle becomes irrelevant, and each one is a real bug if ignored:
      //   · the component unmounted        → setState into a dead tree
      //   · a `retryLoad` superseded this  → the older answer would overwrite the newer
      //   · the node left `nodes`          → state for an id nobody renders
      if (!mounted.current) return;
      if (attempt.current.get(id) !== mine) return;
      if (!nodeMapRef.current.has(id)) return;
      fn();
    };

    /* The attempt is no longer in flight, whatever else we do with the answer.
     *
     * OUTSIDE `settle` on purpose: it is a ref, so it is safe to write after unmount and for a node
     * that has left `nodes` — and those are exactly the cases where leaving `flight` behind would
     * PERMANENTLY block the branch. A node that vanished mid-flight and came back on the next reload
     * would arrive already marked as fetching, and nothing would ever clear it. The one settle guard
     * that still applies is the supersede check: a `retryLoad` that started after this one owns the
     * entry, and an older answer must not touch it. */
    const release = (next: "failed" | null) => {
      if (attempt.current.get(id) !== mine) return;
      if (next === null) attemptState.current.delete(id);
      else attemptState.current.set(id, next);
    };

    void load(node).then(
      (children) => {
        release(null);
        settle(() => {
          setLoading((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          loadedRef.current?.(id, children);
        });
      },
      () => {
        // The rejection is SWALLOWED into `failed` — never rethrown into a render, and never
        // console.errored. A caller who wants telemetry has their own `loadChildren` body.
        release("failed");
        settle(() => {
          setLoading((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          setFailed((prev) => new Set(prev).add(id));
        });
      }
    );
  }, []);

  /** Should expanding `id` fire a fetch? Once per node, and never again after a failure. */
  const shouldFetch = React.useCallback(
    (id: Id) => {
      if (!loadRef.current) return false;
      const node = nodeMap.get(id);
      // `children: []` is LOADED (an empty branch) — only a null `children` is unfetched.
      if (!node || !isUnloadedBranch(node)) return false;
      /* Only a LIVE attempt blocks this one — in flight (don't duplicate) or failed (`retryLoad` is the
       * only way back; a user who reopened a broken folder must not silently spend another request).
       *
       * "We fetched this once" is NOT a blocker, and treating it as one is what made a reloaded branch
       * permanently unfetchable: the reopen case is already handled one line up, by the children the
       * load actually produced. */
      return !attemptState.current.has(id);
    },
    [nodeMap]
  );

  const retryLoad = React.useCallback(
    (id: Id) => {
      const node = nodeMapRef.current.get(id);
      if (!node || !isUnloadedBranch(node)) return;
      fetchChildren(node);
    },
    [fetchChildren]
  );

  // Close the loop the expand actions above call through. Assigned during render rather than in an
  // effect so the very first expand — which can happen before any effect runs, e.g. from a
  // `defaultExpanded` row clicked immediately — already reaches the real loader.
  maybeFetch.current = (id: Id) => {
    if (shouldFetch(id)) {
      const node = nodeMap.get(id);
      if (node) fetchChildren(node);
    }
    /* Whether this branch has a LIVE attempt behind it — in flight now, or failed earlier. Read AFTER
     * the fetch, since `fetchChildren` records `flight` synchronously, so a branch that just started
     * loading answers `true` on this same call. It is the honest test for "opening this will show
     * something", and it is why the state had to be a ref: `loading`/`failed` are a render behind. */
    return attemptState.current.has(id);
  };

  /* Reorder's ENABLEMENT lands here rather than with the rest of reorder, because what it mostly
   * encodes is the FILTER interaction: sibling positions in a filtered view are meaningless — a drop
   * "after the 2nd child" is nonsense when children 1, 3 and 4 are hidden. So a filter switches the
   * whole axis off, drag handles disappear, and `Alt`+arrow yields nothing. */
  const reorderEnabled = options.reorder != null && options.reorder !== false && !isFiltering;

  /* ── reorder ──────────────────────────────────────────────────────────────
   * The hook VALIDATES and reports; the caller applies. `onMove` is required inside the options
   * object precisely because the caller owns their data:
   *
   *     reorder: { onMove: (m) => setNodes((n) => applyTreeMove(n, m)) }
   *
   * The structural rules live in `dnd.ts` as a pure function over five lookups, so the drag path, the
   * `Alt`+arrow path and a caller calling `canMove` by hand all get the same answer. */

  const reorderOptions = options.reorder === false ? undefined : options.reorder;

  const moveContext = React.useMemo<MoveContext<Id>>(
    () => ({
      isDescendant: (id, candidate) => isDescendant(nodes, id, candidate),
      isDisabled: (id) => {
        const node = nodeMap.get(id);
        return node ? node.disabled === true || disabledNodes?.(node) === true : false;
      },
      isUnloaded: (id) => {
        const node = nodeMap.get(id);
        return node ? isUnloadedBranch(node) : false;
      },
      parentOf: (id) => parentMap.get(id) ?? null,
      indexOf: (id) => visible.find((v) => v.node.id === id)?.index ?? -1,
      siblingCountOf: (id) => visible.find((v) => v.node.id === id)?.siblingCount ?? 0,
      isFiltering,
    }),
    [disabledNodes, isFiltering, nodeMap, nodes, parentMap, visible]
  );

  const canMove = React.useCallback(
    (move: TreeMove<Id>) => {
      if (!reorderEnabled || !reorderOptions) return false;
      // Structural first, and it cannot be overridden — the caller's veto only ever narrows.
      if (!structurallyAllowed(move, moveContext)) return false;
      return reorderOptions.canMove?.(move) ?? true;
    },
    [moveContext, reorderEnabled, reorderOptions]
  );

  const move = React.useCallback(
    (candidate: TreeMove<Id>) => {
      if (!canMove(candidate)) return;
      reorderOptions?.onMove(candidate);
    },
    [canMove, reorderOptions]
  );

  return {
    nodes,
    visible,

    expanded,
    toggleExpanded,
    expand,
    collapse,
    expandAll,
    collapseAll,
    expandSiblings,
    revealNode,

    selection,
    checkboxes,
    selected,
    checkedState,
    checkedLeaves,
    toggleSelected,
    clearSelected,

    loading,
    failed,
    retryLoad,

    isFiltering,
    matches,
    query,

    reorderEnabled,
    reorderHandle: reorderOptions?.handle ?? "row",
    canMove,
    move,

    isDisabled,
    isBranch: isBranchById,
    nodeById,
    parentOf,
    onActivate,
  };
}
