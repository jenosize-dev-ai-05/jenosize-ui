import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { n as TreeLabels } from './labels-DPrh0se9.js';

/** What a slot function is told about the row it is rendering into. */
interface TreeNodeState {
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
type TreeSlot = React.ReactNode | ((state: TreeNodeState) => React.ReactNode);
interface TreeNode<Id extends string = string> {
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
type TreeMovePosition = "before" | "after" | "child";
interface TreeMove<Id extends string = string> {
    /** The node being moved. */
    id: Id;
    /** The reference node it is moved relative to. */
    target: Id;
    position: TreeMovePosition;
}
/**
 * `hasChildren ?? children != null` — the ONE place branch-ness is decided.
 *
 * Every other question (does it get a chevron, can it be dropped into, does `→` expand it) reads
 * this, so the three answers can never disagree.
 */
declare function isBranch<Id extends string>(node: TreeNode<Id>): boolean;
/**
 * Depth-first pre-order walk. `visit` returning `false` prunes that subtree — returning
 * `undefined` (the common case) does not, so a plain side-effecting visitor needs no `return true`.
 */
declare function walkTree<Id extends string>(nodes: readonly TreeNode<Id>[], visit: (node: TreeNode<Id>, depth: number, parentId: Id | null) => boolean | void): void;
/** Root-first ancestor ids of `id`, excluding `id` itself. Empty for a root or an unknown id. */
declare function ancestorIds<Id extends string>(nodes: readonly TreeNode<Id>[], id: Id): readonly Id[];
/**
 * Is `candidate` inside `id`'s subtree — **including `id` itself**?
 *
 * Self-inclusive on purpose: it is the predicate `canMove` needs, and "dropping a node onto itself"
 * and "dropping a node into its own child" are the same refusal. Making the self case true here is
 * what lets that rule be one line instead of two that can drift apart.
 */
declare function isDescendant<Id extends string>(nodes: readonly TreeNode<Id>[], id: Id, candidate: Id): boolean;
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
declare function applyTreeMove<Id extends string>(nodes: readonly TreeNode<Id>[], move: TreeMove<Id>): readonly TreeNode<Id>[];
/**
 * Return a new node list with `children` attached to `id`. Pure; a no-op for an unknown id.
 *
 * The companion to `loadChildren`: the hook fetches and reports, the caller merges. Three lines at
 * the call site is the whole cost of keeping `nodes` the only source of truth.
 *
 *     onChildrenLoaded: (id, children) => setNodes((n) => attachChildren(n, id, children))
 */
declare function attachChildren<Id extends string>(nodes: readonly TreeNode<Id>[], id: Id, children: readonly TreeNode<Id>[]): readonly TreeNode<Id>[];

type TreeSelectionMode = "none" | "single" | "multiple";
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
type TreeDragHandle = "row" | "grip";
interface TreeReorderOptions<Id extends string = string> {
    /** Apply the move to your own data — `(m) => setNodes((n) => applyTreeMove(n, m))`. */
    onMove: (move: TreeMove<Id>) => void;
    /** Extra veto, on top of the structural checks the hook always applies. */
    canMove?: (move: TreeMove<Id>) => boolean;
    /** @default "row" */
    handle?: TreeDragHandle;
}
interface UseTreeOptions<Id extends string = string> {
    /** The hierarchy. The ONE data channel — `<Tree>` has none. */
    nodes: readonly TreeNode<Id>[];
    /** Controlled expansion. A `Set` or an array — both are accepted. */
    expanded?: ReadonlySet<NoInfer<Id>> | readonly NoInfer<Id>[];
    /** Uncontrolled seed, read once. */
    defaultExpanded?: readonly NoInfer<Id>[];
    onExpandedChange?: (ids: ReadonlySet<Id>) => void;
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
    /** Fetch a branch's children on its first expand. The result reaches you via `onChildrenLoaded`. */
    loadChildren?: (node: TreeNode<Id>) => Promise<readonly TreeNode<Id>[]>;
    /** Merge the result into your own data — `(id, kids) => setNodes((n) => attachChildren(n, id, kids))`. */
    onChildrenLoaded?: (id: Id, children: readonly TreeNode<Id>[]) => void;
    /** Narrow to matches plus the paths that reach them. Your own search box's state. */
    filter?: string;
    /** Override matching. Default: case-insensitive substring on a **string** `label`. */
    match?: (node: TreeNode<Id>, query: string) => boolean;
    /** @default 150 */
    filterDelay?: number;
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
interface VisibleTreeNode<Id extends string = string> {
    node: TreeNode<Id>;
    depth: number;
    parentId: Id | null;
    /** Position among its RENDERED siblings — what `*` and a drop position count against. */
    index: number;
    siblingCount: number;
}
type TreeCheckedState = "checked" | "unchecked" | "mixed";
/** How a selection toggle behaves. `range` extends from the anchor; `additive` keeps the rest. */
interface TreeToggleOptions {
    range?: boolean;
    additive?: boolean;
}
interface UseTreeResult<Id extends string = string> {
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
declare function useTree<const Id extends string>(options: UseTreeOptions<Id>): UseTreeResult<Id>;

/**
 * The row ladder.
 *
 * Both steps came from the reference's own density, and only the NAMES shift so that **the default
 * size is always called `md`** across the whole library — the same re-keying the toggle family got
 * (AGENTS §4). `sm` stays unclaimed: don't mint a tighter step without a reason.
 */
type TreeSize = "md" | "lg";
/**
 * How a nested level is marked beside it.
 *
 * One question with mutually exclusive answers, so ONE union rather than a `guideLine`/`guideDots`
 * pair that could contradict each other (AGENTS §4). All three share the same 20px indent and the
 * same axis, so **no row's chevron or label moves when you switch** — that invariant is asserted
 * numerically in `Tree.test.tsx`.
 *
 *   line  a rule per ancestor level, ending in a rounded ELBOW into the last child of each level
 *   dot   a bullet in the row's OWN chevron column, so only a leaf can carry one
 *   none  nothing but the indent
 */
type TreeGuide = "line" | "dot" | "none";
interface TreeProps<Id extends string = string> extends Omit<React.ComponentPropsWithoutRef<"ul">, "children"> {
    /**
     * The engine. REQUIRED, and the ONLY data channel — there is no self-managed mode.
     *
     * See `docs/api-policy.md` § one state owner: a second channel means props that are silently dead
     * and duplicates that can disagree.
     */
    tree: UseTreeResult<Id>;
    /** @default "md" */
    size?: TreeSize;
    /**
     * How a nested level is marked in the gutter. Purely the mark — all three share the same indent
     * and the same axis, so switching moves nothing. @default "line"
     */
    guide?: TreeGuide;
    /** Shown when the tree has no visible nodes, and inside an expanded empty branch. */
    emptyMessage?: React.ReactNode;
    /** Override the component's own copy — what `emptyMessage` defaults to, the no-matches sentence,
     *  a failed branch's error + retry, and what the reorder live region announces. Merges under
     *  `<JenosizeUIProvider labels={{ tree }}>`; see `docs/i18n-policy.md`. */
    labels?: TreeLabels;
    render?: useRender.RenderProp<React.ComponentProps<"ul">>;
    /** Layout/spacing for the `<ul>` only, merged via `cn()`. Cannot restyle rows. */
    className?: string;
}
/**
 * A content hierarchy — folders and files, an org chart, a permission tree — rendered from the
 * `useTree()` instance you hand it.
 *
 * A pure VIEW: it owns no state and builds no engine, so a tree's data and behaviour are configured
 * in exactly one place, and the invariants live in one place (expansion surviving a reload, a
 * checked branch adopting children that arrive later, focus recovering when its node is filtered
 * away).
 */
declare function Tree<Id extends string = string>(props: TreeProps<Id>): React.JSX.Element;
declare namespace Tree {
    var displayName: string;
}

export { Tree, type TreeCheckedState, type TreeDragHandle, type TreeGuide, type TreeMove, type TreeMovePosition, type TreeNode, type TreeNodeState, type TreeProps, type TreeReorderOptions, type TreeSelectionMode, type TreeSize, type TreeSlot, type TreeToggleOptions, type UseTreeOptions, type UseTreeResult, type VisibleTreeNode, ancestorIds, applyTreeMove, attachChildren, isBranch, isDescendant, useTree, walkTree };
