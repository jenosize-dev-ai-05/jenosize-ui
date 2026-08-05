import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName } from "../../lib/dev-warn";
import { Slot } from "../../lib/slot";
import { ChevronRightIcon } from "../icons";

import { isBranch as nodeIsBranch, type TreeNode, type TreeNodeState, type TreeSlot } from "./nodes";
import { type UseTreeResult } from "./use-tree";

/* The public surface, listed rather than `export *`: `buildNodeMap` / `buildParentMap` /
 * `isUnloadedBranch` are memoisation and predicate plumbing the hook needs and a caller does not.
 * The four exported FUNCTIONS are here because the caller owns their `nodes` — applying a move or a
 * fetch result is theirs to do, so the pure helpers that do it have to be reachable. */
export { ancestorIds, applyTreeMove, attachChildren, isBranch, isDescendant, walkTree } from "./nodes";
export type { TreeMove, TreeMovePosition, TreeNode, TreeNodeState, TreeSlot } from "./nodes";
export * from "./use-tree";

/* -------------------------------------------------------------------------- */
/*  Tree — a content hierarchy: file browsers, org charts, permission trees.   */
/*                                                                            */
/*  The library's THIRD tree, and the three do different jobs. Sidebar is the  */
/*  app's `<nav>` landmark (route matching + `aria-current`); Table is tabular */
/*  data with expandable rows, and it deliberately REFUSES `role="treegrid"`   */
/*  because it implements no keyboard model. This is the one that claims       */
/*  `role="tree"` — and therefore owes the whole APG keyboard contract.        */
/*                                                                            */
/*  Flat and data-first: the hierarchy is `nodes` on `useTree()`, and there    */
/*  are no public parts. The view declares NO prop the hook declares — five    */
/*  stateful axes is exactly the situation that produced `useTable()`          */
/*  (docs/api-policy.md § one state owner, `pnpm state:check`).                */
/*                                                                            */
/*  Depth is STRUCTURAL: a real `<ul role="group">` per level, so depth 3      */
/*  needs no new number and no `depth` prop threaded down. No virtualization   */
/*  in v1 — the soft ceiling is ~1-2k visible nodes.                           */
/* -------------------------------------------------------------------------- */

export type TreeSize = "sm" | "md";

/**
 * How a nested level is marked in the gutter beside it.
 *
 * One question with mutually exclusive answers, so ONE union rather than a `guideLine`/`guideDots`
 * pair that could contradict each other (AGENTS §4). All three share the same 20px indent and the
 * same axis, so **no row's chevron or label moves when you switch** — that invariant is asserted
 * numerically in `Tree.test.tsx`.
 */
export type TreeGuide = "line" | "dot" | "none";

/* ── geometry ───────────────────────────────────────────────────────────────
 *
 * Table already defines the house TREE ladder (`Table.tsx:230`), and a second tree with a different
 * step would mean the library has two:
 *
 *   TREE_LEAD   28   a chevron + its gap
 *   TREE_INDENT 20   one depth step
 *
 * Table applies it as `padding-left` on the first cell because `<table>` columns are rigid. We have
 * no such constraint, so it lands STRUCTURALLY — each `<ul role="group">` carries the 20px step.
 *
 * Sidebar's 28px step does NOT transfer: that is an icon-column step sized for a TRAILING chevron,
 * and a tree's chevron LEADS. Only the technique carries over.
 *
 * The guide axis is the parent chevron's CENTRE, so the mark runs straight down through the column
 * the chevrons occupy instead of floating in the gutter:
 *
 *   axis(sm) 14 = row `px-1.5` (6) + half a `size-4` chevron (8)
 *   axis(md) 18 = row `px-2`   (8) + half a `size-5` chevron (10)
 *
 * In `line` the +1px is the BORDER itself. A border is part of the box, so the padding must pay for
 * the rule and not the indent — otherwise every level lands 1px left of its column: invisible at
 * depth 1, a 2px stagger at depth 2, growing with the tree. That exact bug is documented at
 * `SidebarNavigation.tsx:148-151`; do not rediscover it.
 *
 *   line: ml(axis) + border(1) + pl(20 − axis − 1) = 20
 *   dot:  ml(20)                                   = 20
 *   none: ml(20)                                   = 20
 */
const NEST: Record<TreeSize, Record<TreeGuide, string>> = {
  sm: {
    line: "ml-[0.875rem] border-l border-border pl-[0.3125rem]", // 14 + 1 + 5 = 20
    dot: "ml-5",
    none: "ml-5",
  },
  md: {
    line: "ml-[1.125rem] border-l border-border pl-px", // 18 + 1 + 1 = 20
    dot: "ml-5",
    none: "ml-5",
  },
};

/**
 * The `dot` mark. Absolutely placed INSIDE the row rather than in the gutter markup, for one
 * reason: colour. `bg-current` inherits the tone the row already computed — idle, hovered, selected,
 * disabled — so there is no second colour table to keep in sync.
 *
 * A 4px (`size-1`) dot centred on the axis means `left = axis − 2`, and {@link GUIDE_DOT_ROW} is
 * what makes that measurable from the row's own left edge.
 *
 * Component-owned glyph (AGENTS §4): never routed through `<Slot>`, always `aria-hidden` — the
 * nesting is already in the `<ul>` tree.
 */
const GUIDE_DOT: Record<TreeSize, string> = {
  sm: "absolute top-1/2 left-3 size-1 -translate-y-1/2 rounded-full bg-current", // 12 + 2 = 14
  md: "absolute top-1/2 left-4 size-1 -translate-y-1/2 rounded-full bg-current", // 16 + 2 = 18
};

/**
 * A dotted row's BOX reaches back over its own mark, so hover and the selected fill COVER the dot
 * instead of stopping short and leaving it stranded outside its own row.
 *
 * `line` must NOT do this: that rule is continuous and belongs to the level, so a fill reaching over
 * it would slice it into segments.
 *
 * Spelled as a margin the row pays back rather than as a smaller `NEST`, so CONTENT does not move:
 * `-ml-5` pulls the box back the full 20 the level indented, and the `pl` puts the chevron and label
 * back on the ladder (20 + the row's own left padding). Recursive for free — at depth 2 the box
 * starts one step in from depth 1, same as everything else.
 */
const GUIDE_DOT_ROW: Record<TreeSize, string> = {
  sm: "-ml-5 pl-[1.625rem]", // 20 + 6
  md: "-ml-5 pl-7", // 20 + 8
};

/* ── the row ────────────────────────────────────────────────────────────────── */

// `group/item` is the LI, not the row: the focus ring is drawn on the row box but focus lands on the
// treeitem (which is the `<li>`, and whose box spans its whole subtree). Hover stays on the row
// itself — `group-hover/item` would light a parent whenever the pointer was anywhere in its subtree.
const ROW_BASE =
  "relative flex min-w-0 cursor-pointer items-center rounded-md text-left select-none " +
  "transition-colors duration-100 ease-linear " +
  // INSET outline, and this is not cosmetic. A positive offset gets eaten at depth ≥ 1: the level's
  // `border-l` and the animation wrapper's `overflow-hidden` both paint over anything outside the
  // row's own box. That cost the Table row focus ring pixels on all four sides.
  "outline-ring group-focus-visible/item:outline-2 group-focus-visible/item:-outline-offset-2";

const ROW_SIZE: Record<TreeSize, string> = {
  sm: "h-8 gap-1.5 px-1.5 text-sm",
  md: "h-9 gap-2 px-2 text-sm",
};

// The translucent GHOST wash, not a ramp stop. A tree row rests with NO fill and may sit on a card,
// a well, a hovered host or a selected ancestor — every fixed ramp stop collides with one of those,
// which is the documented reason `--color-bg-ghost-hover` exists.
const ROW_IDLE = "text-fg hover:bg-bg-ghost-hover";
const ROW_SELECTED = "bg-bg-brand-soft text-fg-brand hover:bg-bg-ghost-hover";
// A faded variant, NOT a gray `bg-bg-muted` swap — the house disabled treatment.
const ROW_DISABLED = "cursor-not-allowed opacity-50";

// Component-owned glyph: `aria-hidden`, never through `<Slot>`, and NOT a button. A nested
// `<button>` would be a second tab stop and break the ONE-tab-stop contract APG requires of a tree.
//
// ONE transition covering both properties, not `transition-transform` + `transition-colors`: those
// are the same tailwind-merge group, so the second deletes the first and the chevron snaps instead
// of rotating. `rotate` is listed because Tailwind v4's `rotate-90` is the `rotate` longhand.
const CHEVRON = "grid shrink-0 place-items-center text-fg-subtle transition-[transform,rotate,color] duration-200 ease-out group-hover/row:text-fg";

const GLYPH_SIZE: Record<TreeSize, string> = {
  sm: "size-4 [&>svg]:size-4",
  md: "size-5 [&>svg]:size-5",
};

const EMPTY_ROW: Record<TreeSize, string> = {
  sm: "px-1.5 py-1 text-sm text-fg-subtle",
  md: "px-2 py-1.5 text-sm text-fg-subtle",
};

export interface TreeProps<Id extends string = string> extends Omit<React.ComponentPropsWithoutRef<"ul">, "children"> {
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
  render?: useRender.RenderProp<React.ComponentProps<"ul">>;
  /** Layout/spacing for the `<ul>` only, merged via `cn()`. Cannot restyle rows. */
  className?: string;
}

/** Everything a row needs that is not on the row. Passed down as ONE object, so adding a render
 *  concern in a later phase is not an N-level edit. */
interface RowContext<Id extends string> {
  tree: UseTreeResult<Id>;
  size: TreeSize;
  guide: TreeGuide;
  emptyMessage: React.ReactNode;
}

/** Resolve the function form of a slot. DATA → NODE, evaluated before `<Slot>` sees it. */
function resolveSlot(slot: TreeSlot | undefined, state: TreeNodeState): React.ReactNode {
  return typeof slot === "function" ? slot(state) : slot;
}

/* ------------------------------------------------------------------- pieces */

function TreeRow<Id extends string>({
  node,
  depth,
  ctx,
  reserve,
  rowId,
}: {
  node: TreeNode<Id>;
  depth: number;
  ctx: RowContext<Id>;
  reserve: boolean;
  rowId: string;
}) {
  const { tree, size, guide } = ctx;
  const branch = nodeIsBranch(node);
  const open = branch && tree.expanded.has(node.id);
  const disabled = tree.isDisabled(node.id);
  const selected = tree.selected.has(node.id);

  const state: TreeNodeState = { expanded: open, selected, depth, isBranch: branch, loading: tree.loading.has(node.id) };
  const leading = resolveSlot(node.leading, state);
  const trailing = resolveSlot(node.trailing, state);

  return (
    <div
      id={rowId}
      className={cn(
        "group/row",
        ROW_BASE,
        ROW_SIZE[size],
        // The payback goes AFTER the base: tailwind-merge lets a later `pl-*` refine an earlier
        // `px-*`, never the other way round.
        guide === "dot" && depth > 0 && GUIDE_DOT_ROW[size],
        selected ? ROW_SELECTED : ROW_IDLE,
        disabled && ROW_DISABLED,
        node.className
      )}
      onClick={
        disabled
          ? undefined
          : () => {
              /* phase 4 owns select/activate */
            }
      }
    >
      {/* `bg-current`, so the mark wears the tone the row already computed. */}
      {guide === "dot" && depth > 0 ? <span aria-hidden="true" className={GUIDE_DOT[size]} /> : null}

      {branch ? (
        <span
          aria-hidden="true"
          className={cn(CHEVRON, GLYPH_SIZE[size])}
          onClick={(event) => {
            // Expanding is not selecting. Stopping propagation here is what keeps the two gestures
            // separate on one row (asserted in `Tree.test.tsx` so the split can't regress).
            event.stopPropagation();
            if (!disabled) tree.toggleExpanded(node.id);
          }}
        >
          <ChevronRightIcon className={cn("size-4 transition-[transform,rotate] duration-200 ease-out", open && "rotate-90")} strokeWidth={2.5} />
        </span>
      ) : (
        // A leaf still reserves the chevron column, or its label sits 20px left of its siblings'.
        <span aria-hidden="true" className={cn("shrink-0", GLYPH_SIZE[size])} />
      )}

      {/* The caller owns the node AND its a11y; we only place and size it. A count
          `<Badge seamless>` in `trailing` must be announced, so no `aria-hidden` here. */}
      {leading == null ? (
        reserve ? (
          <span aria-hidden="true" className={cn("shrink-0", GLYPH_SIZE[size])} />
        ) : null
      ) : (
        <Slot className={GLYPH_SIZE[size]}>{leading}</Slot>
      )}

      <span className="min-w-0 flex-1 truncate">{node.label}</span>

      {trailing == null ? null : <Slot className="ml-1">{trailing}</Slot>}
    </div>
  );
}

/**
 * One treeitem: the row, plus the group it owns.
 *
 * The `<li>` is the treeitem — that is what APG focuses and what carries `aria-expanded` — but its
 * BOX spans the whole subtree, so it cannot also be the thing that gets a hover fill or a focus
 * ring. Those belong to the row `<div>` inside it (drawn through `group/item`), which is also why
 * hover is a plain `hover:` on the row rather than a `group-hover`: a group-hover would light a
 * parent whenever the pointer was anywhere inside its subtree.
 */
function TreeItem<Id extends string>({ node, depth, ctx, reserve }: { node: TreeNode<Id>; depth: number; ctx: RowContext<Id>; reserve: boolean }) {
  const { tree, size, guide, emptyMessage } = ctx;
  const rowId = React.useId();
  const branch = nodeIsBranch(node);
  const open = branch && tree.expanded.has(node.id);
  const children = node.children;

  return (
    <li
      role="treeitem"
      /* NAMED FROM THE ROW, not from content — and this is a correctness fix, not a nicety.
       *
       * `treeitem` allows name-from-content, and the content of a branch's `<li>` includes the
       * nested `<ul role="group">`. So a parent row's accessible name was its ENTIRE SUBTREE
       * flattened: "Documents" announced as "Documents spec.md Notes deep.md". Pointing the name at
       * the row box instead gives exactly the row — label plus whatever the slots announce, with the
       * `aria-hidden` chevron excluded — and stops at the subtree boundary.
       *
       * Only ONE of the two is emitted, because `aria-labelledby` WINS over `aria-label`: shipping
       * both would make `ariaLabel` silently dead. */
      aria-label={node.ariaLabel}
      aria-labelledby={node.ariaLabel == null ? rowId : undefined}
      // Omitted on a leaf on purpose: `aria-expanded="false"` on a leaf announces a disclosure that
      // does not exist. Only a branch has a state to report.
      aria-expanded={branch ? open : undefined}
      aria-disabled={tree.isDisabled(node.id) || undefined}
      // Phase 3 replaces this wholesale with ONE roving tab stop.
      tabIndex={-1}
      className="group/item outline-none"
    >
      <TreeRow node={node} depth={depth} ctx={ctx} reserve={reserve} rowId={rowId} />

      {/* Mounted even while collapsed, so the `grid-rows` transition has something to slide. A
          native `<details>` cannot animate its height, and Base UI `Collapsible` was rejected at
          tree scale (one Root+Panel per node). `visibility` rides the SAME transition, so collapsed
          content leaves the accessibility tree and the tab order AFTER the rows have slid away
          rather than on frame 1. `tree.visible` already excludes it, so ↑↓ never lands on a node
          that is animating out.

          The cost, paid deliberately: every LOADED subtree is in the DOM, expanded or not. That is
          what buys a collapse animation in both directions, and it is within the documented ~1-2k
          node soft ceiling. */}
      {branch && children != null ? (
        <div
          className={cn(
            "grid transition-[grid-template-rows,visibility] duration-200 ease-out",
            open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
          )}
        >
          <div className="overflow-hidden">
            <ul role="group" className={NEST[size][guide]}>
              {children.length > 0 ? (
                <TreeRows nodes={children} depth={depth + 1} ctx={ctx} />
              ) : (
                /* The third empty state, and the one that gets forgotten: an EXPANDED EMPTY BRANCH.
                   `children: []` is a branch (`nodes.ts`), so it keeps its chevron and opens to this
                   instead of silently reading as a leaf. `role="group"` has no required owned
                   elements, so a bare `<li role="none">` is legal here. */
                <li role="none" className={EMPTY_ROW[size]}>
                  {emptyMessage}
                </li>
              )}
            </ul>
          </div>
        </div>
      ) : null}
    </li>
  );
}

/** One level of siblings. The `reserve` decision is per level, so it lives here. */
function TreeRows<Id extends string>({ nodes, depth, ctx }: { nodes: readonly TreeNode<Id>[]; depth: number; ctx: RowContext<Id> }) {
  // A level where SOME row has a leading slot reserves the column on the rows that don't, so labels
  // stay on one vertical rule instead of stair-stepping.
  const reserve = nodes.some((node) => node.leading != null);
  return (
    <>
      {nodes.map((node) => (
        <TreeItem key={node.id} node={node} depth={depth} ctx={ctx} reserve={reserve} />
      ))}
    </>
  );
}

/* --------------------------------------------------------------------- root */

/**
 * A content hierarchy — folders and files, an org chart, a permission tree — rendered from the
 * `useTree()` instance you hand it.
 *
 * A pure VIEW: it owns no state and builds no engine, so a tree's data and behaviour are configured
 * in exactly one place, and the invariants live in one place (expansion surviving a reload, a
 * checked branch adopting children that arrive later, focus recovering when its node is filtered
 * away).
 */
export function Tree<Id extends string = string>(props: TreeProps<Id>) {
  const { tree, size = "md", guide = "line", emptyMessage = "Nothing here", render, className, ...rest } = props;

  // No `label` prop: `aria-label` / `aria-labelledby` arrive through rest props, and a `label` prop
  // would be a second spelling of an attribute the DOM already has.
  warnNeedsName("Tree", rest["aria-label"] != null || rest["aria-labelledby"] != null, "`aria-label` or `aria-labelledby`");

  const ctx = React.useMemo<RowContext<Id>>(() => ({ tree, size, guide, emptyMessage }), [tree, size, guide, emptyMessage]);

  // The FIRST of three empty states (`.claude/plans/tree/02-render.md`): nothing to show at all.
  // Phase 6 splits the filtered case out of it — "No matches for …" is a different sentence.
  const empty = tree.visible.length === 0;

  const element = useRender({
    defaultTagName: "ul",
    render,
    props: mergeProps<"ul">(
      {
        // Dropped when there is nothing to render, deliberately. `role="tree"` REQUIRES owned
        // `treeitem`/`group` children, so an empty one is an aria-required-children violation — and
        // an empty tree is not a tree. Without the role it is an honest one-item list saying so.
        role: empty ? undefined : "tree",
        className: cn("font-sans", className),
        children: empty ? (
          <li role="none" className={EMPTY_ROW[size]}>
            {emptyMessage}
          </li>
        ) : (
          <TreeRows nodes={tree.nodes} depth={0} ctx={ctx} />
        ),
      },
      rest
    ),
  });

  return element;
}

Tree.displayName = "Tree";
