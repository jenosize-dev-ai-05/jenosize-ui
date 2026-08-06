import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName } from "../../lib/dev-warn";
import { useAutoScroll, useDrag, type DragHandlers, type Point } from "../../lib/drag";
import { SkeletonBar } from "../../lib/skeleton";
import { Slot } from "../../lib/slot";
import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";
import { AlertCircleIcon, ChevronRightIcon } from "../icons";

import { outdentSteps, rowHitbox, toMove } from "./dnd";
import { treeKeydown } from "./keyboard";
import { ancestorIds, isBranch as nodeIsBranch, type TreeMove, type TreeMovePosition, type TreeNode, type TreeNodeState, type TreeSlot } from "./nodes";
import { type TreeCheckedState, type UseTreeResult } from "./use-tree";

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
/** One depth step, in px. The same 20 the `NEST` table spends structurally — see the note above. */
const TREE_INDENT = 20;

/** How long a collapsed branch must be hovered mid-drag before it opens. */
const HOVER_OPEN_MS = 600;

/** Collapse a burst of moves into one announcement — a held `Alt+↓` must not flood the buffer. */
const ANNOUNCE_DEBOUNCE_MS = 300;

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
const ROW_BASE = "relative flex min-w-0 cursor-pointer items-center rounded-md text-left select-none transition-colors duration-100 ease-linear";

/**
 * The focus ring, declared on the TREEITEM and aimed at its own row — a DIRECT-CHILD selector.
 *
 * It was `group-focus-visible/item:outline-2` on the row, and that is a **descendant** selector: a
 * `<li role="treeitem">` contains its whole subtree, so focusing a branch drew the ring on every row
 * inside it. Three rows lit up at once, and only in the browser — jsdom applies no CSS, so the class
 * assertions all passed. Same shape as the blanket `[&_svg]` hazard `field/control-size.ts` documents:
 * a descendant selector beats the nested owners it should not reach.
 *
 * INSET (`-outline-offset-2`), and that part is not cosmetic either. A positive offset gets eaten at
 * depth ≥ 1: the level's `border-l` and the animation wrapper's `overflow-hidden` both paint over
 * anything outside the row's own box. That cost the Table row focus ring pixels on all four sides.
 */
const ROW_FOCUS_RING =
  "outline-none [&:focus-visible>[data-tree-row]]:outline-2 [&:focus-visible>[data-tree-row]]:-outline-offset-2 [&:focus-visible>[data-tree-row]]:outline-ring";

const ROW_SIZE: Record<TreeSize, string> = {
  sm: "h-8 gap-1.5 px-1.5 text-sm",
  md: "h-9 gap-2 px-2 text-sm",
};

// The translucent GHOST wash, not a ramp stop. A tree row rests with NO fill and may sit on a card,
// a well, a hovered host or a selected ancestor — every fixed ramp stop collides with one of those,
// which is the documented reason `--color-bg-ghost-hover` exists.
const ROW_IDLE = "text-fg hover:bg-bg-ghost-hover";

/* A selected row DEEPENS its own tint on hover; it does NOT take the ghost wash.
 *
 * This is a correctness fix, not a preference. `--color-bg-ghost-hover` is deliberately translucent
 * (`color-mix(in oklab, var(--color-fg) 6%, transparent)`) so a ghost can step off an unknown host —
 * but `background-color` holds ONE value, so on hover the wash REPLACES `bg-bg-brand-soft` rather
 * than layering over it, and what composites through is the card behind the row. The selected fill
 * disappears the moment the pointer arrives.
 *
 * That is precisely the bug we refused to port from UUI's table, where selected and hovered were both
 * `bg-secondary` and selection vanished under the cursor. `--color-utility-brand-soft-hover` is the
 * token that exists for this (Sidebar's current row uses it), and it keeps the three states — idle,
 * hovered, selected, selected+hovered — visibly distinct. Measured in the browser, both themes. */
const ROW_SELECTED = "bg-bg-brand-soft text-fg-brand hover:bg-utility-brand-soft-hover";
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

/* The checkbox MARKER — a component-owned glyph, not a control.
 *
 * A non-focusable `<span aria-hidden="true">`: a real `<Checkbox>` in here would be a second tab stop
 * and break the one-tab-stop contract phase 3 established. The state that matters lives on the
 * TREEITEM as `aria-checked` (`true`/`false`/`mixed`), which is what APG requires of a multi-select
 * tree, so the marker carries no semantics at all — it is paint.
 *
 * Same recipe as `<Checkbox>`'s own box (`ring-1 ring-inset`, brand fill when set) so the two read as
 * one control family, but keyed off our own state rather than Base UI's data attributes.
 */
const MARKER_BASE = "relative inline-flex shrink-0 items-center justify-center ring-1 ring-inset text-fg-on-brand transition-colors duration-100 ease-linear";

const MARKER_SIZE: Record<TreeSize, string> = {
  sm: "size-4 rounded-xs",
  md: "size-4 rounded-xs",
};

const MARKER_STATE: Record<TreeCheckedState, string> = {
  checked: "bg-bg-brand ring-border-brand-solid",
  mixed: "bg-bg-brand ring-border-brand-solid",
  unchecked: "ring-border-strong",
};

/** The two glyphs, both mounted so the swap FADES on the same curve as the fill. */
function MarkerGlyphs({ state }: { state: TreeCheckedState }) {
  return (
    <>
      <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={cn(MARKER_GLYPH, state === "checked" && "opacity-100")}>
        <path d="M11.6666 3.5L5.24992 9.91667L2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={cn(MARKER_GLYPH, state === "mixed" && "opacity-100")}>
        <path d="M2.91675 7H11.0834" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </>
  );
}

const MARKER_GLYPH = "pointer-events-none absolute size-3.5 opacity-0 transition-opacity duration-100 ease-linear";

/** The in-flight glyph, replacing the chevron. Component-owned: `aria-hidden`, never via `<Slot>`. */
function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("animate-spin", className)}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** The placeholder bar's height, matched to the row's text line rather than to the whole row. */
const SKELETON_ROW: Record<TreeSize, string> = { sm: "h-3", md: "h-3.5" };

const RETRY_BUTTON =
  "cursor-pointer rounded-sm font-medium text-fg-brand underline decoration-transparent underline-offset-2 outline-ring " +
  "transition-[color,text-decoration-color] duration-100 ease-linear hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2";

const EMPTY_ROW: Record<TreeSize, string> = {
  sm: "px-1.5 py-1 text-sm text-fg-subtle",
  md: "px-2 py-1.5 text-sm text-fg-subtle",
};

/* ── drag chrome ──────────────────────────────────────────────────────────── */

/** The row being dragged, in place. Faded rather than removed, so the list does not reflow. */
const DRAG_SOURCE = "opacity-50";

/** The custom preview: the row's label on a raised chip. `bg-bg-raised` because a black shadow is
 *  invisible in dark, which is why that role steps up a stop there. */
const DRAG_PREVIEW =
  "pointer-events-none fixed z-50 max-w-64 truncate rounded-md bg-bg-raised px-2 py-1 text-sm text-fg shadow-md ring-1 ring-border ring-inset";

/** `before`/`after`: a 2px rule at the row edge, INSET to the target's own indent so it starts where
 *  the new sibling would. `child`: a ring around the whole row. */
const DROP_LINE = "pointer-events-none absolute right-0 left-0 h-0.5 bg-bg-brand";
const DROP_INTO = "ring-2 ring-ring ring-inset";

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
  /** Which node holds the single tab stop. VIEW state — see the note in {@link Tree}. */
  focusedId: Id | null;
  /** Pointer focus reporting back, so clicking then arrowing continues from where the pointer was. */
  onRowFocus: (id: Id) => void;
  /** Does ANY row need the marker column? A level-independent decision, unlike `leading`. */
  showMarkers: boolean;
  /**
   * While filtering, the ids that survive — otherwise `null`.
   *
   * The view recurses over `nodes` structurally and mounts collapsed subtrees for the animation, so it
   * cannot simply render `tree.visible` (which excludes collapsed children by design). WHILE FILTERING
   * it can, though, and exactly: every kept branch renders expanded, so "in `visible`" and "kept" are
   * the same set. That is what makes this a projection of `visible` rather than a second filter
   * implementation the two could disagree about.
   */
  keptIds: ReadonlySet<Id> | null;
  onRowClick: (id: Id, event: React.MouseEvent) => void;
  onRowDoubleClick: (id: Id) => void;
  /** The live drag, or `null`. Drives the source fade and the drop indicator. */
  drag: DragView<Id> | null;
  dragHandlers: DragHandlers;
}

/** What the view needs to know about a drag in flight. */
interface DragView<Id extends string> {
  id: Id;
  targetId: Id | null;
  /** `null` when the hovered position is refused — never draw an indicator for a rejected drop. */
  position: TreeMovePosition | null;
  point: Point;
  label: React.ReactNode;
}

/**
 * Wrap the matched substring in a `<mark>`.
 *
 * Only for a STRING label — a `ReactNode` label renders untouched, the same rule typeahead and the
 * default `match` follow. The query is escaped before it reaches a regex, or a `(` in the search box
 * throws; and the split is done by index rather than by `String.replace`, so the caller's own text is
 * never re-parsed as a pattern.
 *
 * `<mark>` carries no `aria-label` and no extra role: the native element's own semantics are the
 * point, and an ancestor-of-a-match gets no mark at all — which is exactly how a reader tells "this
 * row matched" from "this row is on the way to one".
 */
function highlight(label: React.ReactNode, query: string): React.ReactNode {
  if (typeof label !== "string" || query === "") return label;
  const needle = query.trim().toLowerCase();
  if (needle === "") return label;

  const parts: React.ReactNode[] = [];
  const haystack = label.toLowerCase();
  let cursor = 0;
  for (let at = haystack.indexOf(needle, cursor); at !== -1; at = haystack.indexOf(needle, cursor)) {
    if (at > cursor) parts.push(label.slice(cursor, at));
    parts.push(
      <mark key={at} className="rounded-sm bg-bg-warning-soft px-0.5 text-fg">
        {label.slice(at, at + needle.length)}
      </mark>
    );
    cursor = at + needle.length;
  }
  if (parts.length === 0) return label;
  if (cursor < label.length) parts.push(label.slice(cursor));
  return parts;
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
  open,
}: {
  node: TreeNode<Id>;
  depth: number;
  ctx: RowContext<Id>;
  reserve: boolean;
  rowId: string;
  /* Passed IN, never re-derived. It used to be computed here as `expanded.has(id)` while `TreeItem`
   * computed the group's own answer — two sources, and under a filter they disagreed: the chevron
   * pointed closed on a row whose children were on screen. */
  open: boolean;
}) {
  const { tree, size, guide } = ctx;
  const branch = nodeIsBranch(node);
  const disabled = tree.isDisabled(node.id);
  // Under cascade an INHERITED row is selected too, and the fill has to say so.
  const selected = tree.checkedState(node.id) === "checked";

  const isLoading = tree.loading.has(node.id);
  const hasFailed = tree.failed.has(node.id);
  const state: TreeNodeState = { expanded: open, selected, depth, isBranch: branch, loading: isLoading };
  const checked = tree.checkedState(node.id);
  const dropPosition = ctx.drag !== null && ctx.drag.targetId === node.id ? ctx.drag.position : null;
  const leading = resolveSlot(node.leading, state);
  const trailing = resolveSlot(node.trailing, state);

  return (
    <div
      id={rowId}
      // The handle {@link ROW_FOCUS_RING} aims at. A data attribute rather than `:first-child`,
      // because a branch's `<li>` also holds the group wrapper and `> div` would match both.
      data-tree-row=""
      className={cn(
        "group/row",
        ROW_BASE,
        ROW_SIZE[size],
        // The payback goes AFTER the base: tailwind-merge lets a later `pl-*` refine an earlier
        // `px-*`, never the other way round.
        guide === "dot" && depth > 0 && GUIDE_DOT_ROW[size],
        selected ? ROW_SELECTED : ROW_IDLE,
        disabled && ROW_DISABLED,
        ctx.drag?.id === node.id && DRAG_SOURCE,
        dropPosition === "child" && DROP_INTO,
        // A refused drop reads as a wall rather than an error: no indicator, and the cursor says so.
        ctx.drag !== null && ctx.drag.targetId === node.id && ctx.drag.position === null && "cursor-not-allowed",
        node.className
      )}
      onClick={disabled ? undefined : (event) => ctx.onRowClick(node.id, event)}
      onDoubleClick={disabled ? undefined : () => ctx.onRowDoubleClick(node.id)}
      /* A disabled row is untouchable — "not even focus". The `<li>` carries `tabIndex`, so a click
       * would otherwise focus it (an element with tabindex=-1 IS click-focusable), landing the tab
       * stop on a row that can never be selected or activated. */
      onMouseDown={
        disabled
          ? (event) => event.preventDefault()
          : (event) => {
              // The WHOLE ROW is the handle — a tree row is small and a grip would eat the space the
              // chevron and the marker already claim.
              ctx.dragHandlers.onMouseDown(event);
            }
      }
      onTouchStart={disabled ? undefined : ctx.dragHandlers.onTouchStart}
    >
      {/* No indicator at all for a drop `canMove` refuses — a rejected drop must never look legal. */}
      {dropPosition === "before" ? <span aria-hidden="true" className={cn(DROP_LINE, "top-0")} /> : null}
      {dropPosition === "after" ? <span aria-hidden="true" className={cn(DROP_LINE, "bottom-0")} /> : null}
      {/* `bg-current`, so the mark wears the tone the row already computed. */}
      {guide === "dot" && depth > 0 ? <span aria-hidden="true" className={GUIDE_DOT[size]} /> : null}

      {branch ? (
        <span
          aria-hidden="true"
          className={cn(CHEVRON, GLYPH_SIZE[size], hasFailed && "text-fg-error")}
          onClick={(event) => {
            // Expanding is not selecting. Stopping propagation here is what keeps the two gestures
            // separate on one row (asserted in `Tree.test.tsx` so the split can't regress).
            event.stopPropagation();
            if (!disabled) tree.toggleExpanded(node.id);
          }}
        >
          {/* Three states in the chevron's own slot. The FAILED mark matters most: it is what makes a
              broken folder still legible once it has been collapsed again. */}
          {isLoading ? (
            <Spinner className="size-4" />
          ) : hasFailed ? (
            <AlertCircleIcon className="size-4" strokeWidth={2.5} />
          ) : (
            <ChevronRightIcon className={cn("size-4 transition-[transform,rotate] duration-200 ease-out", open && "rotate-90")} strokeWidth={2.5} />
          )}
        </span>
      ) : (
        // A leaf still reserves the chevron column, or its label sits 20px left of its siblings'.
        <span aria-hidden="true" className={cn("shrink-0", GLYPH_SIZE[size])} />
      )}

      {/* The marker column is reserved on EVERY row including leaves, exactly like `leading`, or the
          labels stair-step by 16px wherever a level happens to be all leaves. */}
      {ctx.showMarkers ? (
        <span aria-hidden="true" className={cn(MARKER_BASE, MARKER_SIZE[size], MARKER_STATE[checked])}>
          <MarkerGlyphs state={checked} />
        </span>
      ) : null}

      {/* The caller owns the node AND its a11y; we only place and size it. A count
          `<Badge seamless>` in `trailing` must be announced, so no `aria-hidden` here. */}
      {leading == null ? (
        reserve ? (
          <span aria-hidden="true" className={cn("shrink-0", GLYPH_SIZE[size])} />
        ) : null
      ) : (
        <Slot className={GLYPH_SIZE[size]}>{leading}</Slot>
      )}

      {/* Marked only when this row is a GENUINE match — never an ancestor kept alongside one. */}
      <span className="min-w-0 flex-1 truncate">{tree.matches.has(node.id) ? highlight(node.label, tree.query) : node.label}</span>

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
  const children = node.children;
  /* While filtering, a kept branch renders OPEN — but only when it actually has a KEPT CHILD to show.
   *
   * "Open everything kept" is the obvious reading and it lies twice: an UNLOADED branch is always kept
   * (we cannot know whether it matches) and would report `aria-expanded="true"` over an empty group,
   * and so would a branch that matched on its own name while every one of its children was filtered
   * out. That is the same lie `expandAll()` refuses to tell about an unfetched branch. */
  const open = branch && (ctx.keptIds === null ? tree.expanded.has(node.id) : (children?.some((child) => ctx.keptIds!.has(child.id)) ?? false));
  const isLoading = tree.loading.has(node.id);
  const hasFailed = tree.failed.has(node.id);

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
      /* ONE of the two, never both — they would be two sources of truth for the same fact. With
       * checkboxes the row reports `aria-checked` (and only then can it be `mixed`); without them it
       * reports `aria-selected`. Under `selection: "none"` it reports neither, because there is no
       * selection to be in. */
      aria-selected={tree.selection !== "none" && !ctx.showMarkers ? tree.checkedState(node.id) === "checked" : undefined}
      aria-checked={ctx.showMarkers ? (tree.checkedState(node.id) === "mixed" ? "mixed" : tree.checkedState(node.id) === "checked") : undefined}
      aria-disabled={tree.isDisabled(node.id) || undefined}
      /* `aria-busy` is what CARRIES the meaning while children are in flight: the skeleton bars are
       * `aria-hidden`, so the group announces as empty, which is correct only because this says why. */
      aria-busy={tree.loading.has(node.id) || undefined}
      /* ONE tab stop for the whole widget — every other treeitem is -1. That is the contract APG
       * requires, and it is why neither the chevron nor the checkbox marker may be a button. */
      tabIndex={ctx.focusedId === node.id ? 0 : -1}
      /* The handle the root's focus effect finds this row by. An id-keyed lookup rather than an index
       * one, because a move or a filter renumbers the rows out from under an index. */
      data-tree-id={node.id}
      /* Pointer focus reports back so clicking a row then arrowing continues from THERE. It fires on
       * programmatic focus too, which is harmless: the id is already the focused one. */
      onFocus={(event) => {
        // Only the treeitem's own focus, never a bubbled focus from the retry button inside it
        // (phase 5) — that would drag the tab stop onto a row the user did not navigate to.
        if (event.target === event.currentTarget) ctx.onRowFocus(node.id);
      }}
      className={ROW_FOCUS_RING}
    >
      <TreeRow node={node} depth={depth} ctx={ctx} reserve={reserve} rowId={rowId} open={open} />

      {/* Mounted even while collapsed, so the `grid-rows` transition has something to slide. A
          native `<details>` cannot animate its height, and Base UI `Collapsible` was rejected at
          tree scale (one Root+Panel per node). `visibility` rides the SAME transition, so collapsed
          content leaves the accessibility tree and the tab order AFTER the rows have slid away
          rather than on frame 1. `tree.visible` already excludes it, so ↑↓ never lands on a node
          that is animating out.

          The cost, paid deliberately: every LOADED subtree is in the DOM, expanded or not. That is
          what buys a collapse animation in both directions, and it is within the documented ~1-2k
          node soft ceiling. */}
      {/* An UNLOADED branch has no children to mount, but it still owns a group once it is expanded:
          the in-flight placeholder and the failure row live there. Rendered only while open, since
          there is nothing to animate away and nothing to keep in the DOM otherwise. */}
      {branch && children == null && open && (isLoading || hasFailed) ? (
        <div>
          <ul role="group" className={NEST[size][guide]}>
            {isLoading ? (
              /* TWO bars, not one: a single bar reads as a real row that failed to render. Always
                 `aria-hidden` — `aria-busy` on the treeitem is what announces the state. */
              <li role="none" className={cn("flex flex-col gap-1.5", EMPTY_ROW[size])}>
                <SkeletonBar className={cn(SKELETON_ROW[size], "w-3/5")} />
                <SkeletonBar className={cn(SKELETON_ROW[size], "w-4/5")} />
              </li>
            ) : (
              /* The ONE genuinely focusable control inside a tree, and it needs the care: a `<button>`
                 in `<li role="none">` — a SIBLING of the treeitems, never inside one, so it never
                 joins a row's accessible name. It is a real second tab stop, which APG allows for
                 interactive content in a tree, and it is NOT in `tree.visible`, so ↑↓ skip it. */
              <li role="none" className={cn("flex items-center gap-2", EMPTY_ROW[size])}>
                <span className="text-fg-error">Couldn&rsquo;t load</span>
                <button type="button" onClick={() => tree.retryLoad(node.id)} className={RETRY_BUTTON}>
                  Retry
                </button>
              </li>
            )}
          </ul>
        </div>
      ) : null}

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
  // Filtered out FIRST, so `reserve` is decided over the rows that actually render.
  const rows = ctx.keptIds === null ? nodes : nodes.filter((node) => ctx.keptIds!.has(node.id));
  // A level where SOME row has a leading slot reserves the column on the rows that don't, so labels
  // stay on one vertical rule instead of stair-stepping.
  const reserve = rows.some((node) => node.leading != null);
  return (
    <>
      {rows.map((node) => (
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

  const rootRef = React.useRef<HTMLUListElement | null>(null);

  /* ── the tab stop ─────────────────────────────────────────────────────────
   * `focusedId` is VIEW state, not hook state. It is presentation — which row currently holds the
   * single tab stop — and putting it in `useTree` would make it a sixth axis a caller could desync
   * from the DOM's real `document.activeElement`.
   *
   * The typeahead buffer is a mutable ref for the same reason plus one more: it changes on every
   * keystroke and nothing renders from it, so state would mean a render per letter typed. */
  const [focusedId, setFocusedId] = React.useState<Id | null>(null);
  const typeahead = React.useRef({ buffer: "", at: 0 });
  /** The anchor a `Shift`-range runs from. Presentation, like `focusedId`. */
  const anchorRef = React.useRef<Id | null>(null);
  /** Set when WE move focus, so the layout effect knows to pull the DOM along. */
  const pendingFocus = React.useRef<Id | null>(null);

  /* ── the initial tab stop, and recovery ───────────────────────────────────
   * The single most likely bug in this component is losing the tab stop: when the focused node is
   * collapsed away, filtered out, deleted or moved, focus must land somewhere DELIBERATE. Landing
   * nowhere silently drops the user out of the widget with no way back in except Tab-cycling the
   * whole page.
   *
   * Resolved from `tree.visible` on every render rather than patched at each event site, because the
   * ways a row can vanish are open-ended (five axes, and the caller's own data too) and every one of
   * them shows up here as "the id is no longer in the list". */
  const resolvedFocus = React.useMemo<Id | null>(() => {
    const landable = tree.visible.filter((v) => !tree.isDisabled(v.node.id));
    if (landable.length === 0) return null;
    if (focusedId !== null && tree.visible.some((v) => v.node.id === focusedId)) return focusedId;

    // The nearest still-visible ANCESTOR first: a collapse is the common case, and the ancestor that
    // swallowed the row is where the user's attention already is.
    if (focusedId !== null) {
      for (const ancestor of ancestorIds(tree.nodes, focusedId)) {
        if (tree.visible.some((v) => v.node.id === ancestor) && !tree.isDisabled(ancestor)) return ancestor;
      }
    }
    // Otherwise the first SELECTED row, then the first landable one — the APG order for entering a
    // tree that has never been focused.
    const selected = landable.find((v) => tree.selected.has(v.node.id));
    return selected?.node.id ?? landable[0]!.node.id;
  }, [focusedId, tree]);

  /** Move the tab stop, and remember that the DOM has to follow. */
  const moveFocus = React.useCallback((id: Id) => {
    pendingFocus.current = id;
    setFocusedId(id);
  }, []);

  /** Has the user's focus been inside this tree? Gates recovery, so a tree nobody has touched never
   *  steals focus just because its data changed. */
  const hadFocus = React.useRef(false);
  /** The id that held the tab stop on the previous commit — the only way to see one VANISH. */
  const prevFocus = React.useRef<Id | null>(null);

  /* Pull the DOM along AFTER the tab stop moves, in a layout effect so it commits before paint and
   * the focus ring never flashes on the old row.
   *
   * Two reasons to move DOM focus, and they are not the same:
   *
   *   1. WE moved the tab stop (an arrow key, a committed reorder). A pointer focus is deliberately
   *      NOT in this set — focus is already there and re-focusing would fight the browser.
   *   2. RECOVERY: the row that held focus is gone from the DOM. When a focused element is removed
   *      the browser drops focus to `<body>`, which silently ejects the user from the widget with no
   *      way back in except Tab-cycling the whole page. This is the single most likely bug in the
   *      component, so it is handled from the one place that can see every cause — a collapse, a
   *      filter, a delete and a move all look identical here: the id left `visible`.
   *
   * `block: "nearest"`, never `"center"`: centring yanks the whole list on every keypress. */
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const explicit = pendingFocus.current !== null && pendingFocus.current === resolvedFocus;
    pendingFocus.current = null;

    const previous = prevFocus.current;
    prevFocus.current = resolvedFocus;

    if (!root || resolvedFocus === null) return;

    const rowFor = (id: Id) => [...root.querySelectorAll<HTMLElement>('[role="treeitem"]')].find((el) => el.dataset.treeId === id);

    const active = document.activeElement;
    const treeHasFocus = active instanceof HTMLElement && root.contains(active);
    const vanished = hadFocus.current && !treeHasFocus && previous !== null && previous !== resolvedFocus && rowFor(previous) === undefined;

    if (!explicit && !vanished) return;

    const row = rowFor(resolvedFocus);
    row?.focus();
    row?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [resolvedFocus]);

  const onRowFocus = React.useCallback((id: Id) => {
    hadFocus.current = true;
    setFocusedId(id);
  }, []);

  /* ── the live region ──────────────────────────────────────────────────────
   * ONE `aria-live="polite"` region, updated once per COMMITTED move. Debounced to the last move
   * within ~300ms because a held `Alt+↓` would otherwise flood the buffer with one message per
   * keystroke, and a screen reader reading six announcements is worse than reading none. */
  const [announcement, setAnnouncement] = React.useState("");
  const announceTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => clearTimeout(announceTimer.current ?? undefined), []);

  const announce = React.useCallback(
    (committed: TreeMove<Id>) => {
      const moved = tree.nodeById(committed.id);
      const target = tree.nodeById(committed.target);
      // Only STRING labels can be announced — a ReactNode has no text, the same rule typeahead follows.
      const name = typeof moved?.label === "string" ? moved.label : "Item";
      const into = typeof target?.label === "string" ? target.label : "";
      const verb = committed.position === "child" ? "into" : committed.position;
      clearTimeout(announceTimer.current ?? undefined);
      announceTimer.current = setTimeout(() => setAnnouncement(into ? `${name} moved ${verb} ${into}` : `${name} moved`), ANNOUNCE_DEBOUNCE_MS);
    },
    [tree]
  );

  /* ── the pointer model ────────────────────────────────────────────────────
   * The row's click, per the derivation table on `useTree`'s selection block:
   *
   *   none                  activate only
   *   single                select; a SECOND click on an already-selected row activates
   *   multiple, no boxes    plain replaces · ctrl/⌘ toggles · shift ranges
   *   multiple + checkboxes toggle this node (a plain click IS the checkbox click)
   *
   * Clicking the chevron is deliberately NOT here — it stops propagation, so expanding never selects. */
  const onRowClick = React.useCallback(
    (id: Id, event: React.MouseEvent) => {
      const node = tree.nodeById(id);
      if (!node) return;

      if (tree.selection === "none") {
        tree.onActivate?.(node);
        return;
      }

      // Under `single`, a click on the row you are already on is an ACTIVATION, not a re-select. This
      // is the one place the two gestures share a single click, so the order is fixed here.
      if (tree.selection === "single" && tree.checkedState(id) === "checked") {
        tree.onActivate?.(node);
        return;
      }

      tree.toggleSelected(id, { range: event.shiftKey, additive: event.ctrlKey || event.metaKey });
    },
    [tree]
  );

  const onRowDoubleClick = React.useCallback(
    (id: Id) => {
      const node = tree.nodeById(id);
      if (node) tree.onActivate?.(node);
    },
    [tree]
  );

  /** The marker column exists only where a checkbox can. Derived, never a prop. */
  const showMarkers = tree.selection === "multiple" && tree.checkboxes;

  /* ── pointer drag ─────────────────────────────────────────────────────────
   * Built on the shared `src/lib/drag.ts` (threshold, long-press, `Escape`, listener teardown) plus
   * the pure `dnd.ts` geometry. There is no drag dependency to ship: reorder costs ~0kB because that
   * layer is already here for `Calendar`.
   *
   * `useDrag` never calls `getBoundingClientRect()` — rect reads live in these closures, which is
   * what keeps `rowHitbox` pure and testable. */

  /** Which row is under a point, with its box. The ONE DOM read in the drag path. */
  const rowUnder = React.useCallback((pt: Point) => {
    const root = rootRef.current;
    if (!root) return null;
    for (const item of root.querySelectorAll<HTMLElement>('[role="treeitem"]')) {
      const box = item.firstElementChild;
      if (!box) continue;
      const rect = box.getBoundingClientRect();
      if (pt.y < rect.top || pt.y > rect.bottom) continue;
      const id = item.dataset.treeId as Id | undefined;
      if (id === undefined) return null;
      return { id, rect: { top: rect.top, bottom: rect.bottom, left: rect.left, height: rect.height } };
    }
    return null;
  }, []);

  /** Walk `up` ancestors from `id`, for the outdent read. */
  const ancestorAt = React.useCallback(
    (id: Id, up: number): Id | null => {
      const trail = ancestorIds(tree.nodes, id);
      // Root-first, so the Nth ancestor UP is the Nth from the end.
      return trail[trail.length - up] ?? null;
    },
    [tree.nodes]
  );

  /** Resolve a pointer position into the move it means, or `null` when refused. */
  const resolveDrop = React.useCallback(
    (draggedId: Id, pt: Point) => {
      const hit = rowUnder(pt);
      if (!hit) return { targetId: null, position: null, move: null };

      const row = tree.visible.find((v) => v.node.id === hit.id);
      const ctxHit = { indent: TREE_INDENT, depth: row?.depth ?? 0, canHaveChildren: tree.isBranch(hit.id) && !tree.failed.has(hit.id) };
      const position = rowHitbox(pt, hit.rect, ctxHit);
      if (position === null) return { targetId: hit.id, position: null, move: null };

      const candidate = toMove(draggedId, hit.id, position, outdentSteps(pt, hit.rect, ctxHit), ancestorAt);
      if (candidate === null || !tree.canMove(candidate)) return { targetId: hit.id, position: null, move: null };
      return { targetId: hit.id, position, move: candidate };
    },
    [ancestorAt, rowUnder, tree]
  );

  /** Hovering a collapsed branch for this long opens it, so a reader can drag INTO a closed folder. */
  const hoverOpen = React.useRef<{ id: Id; timer: ReturnType<typeof setTimeout> } | null>(null);
  const cancelHoverOpen = React.useCallback(() => {
    if (hoverOpen.current) clearTimeout(hoverOpen.current.timer);
    hoverOpen.current = null;
  }, []);

  const autoScroll = useAutoScroll(rootRef);

  const { handlers: dragHandlers, draft: drag } = useDrag<DragView<Id>>({
    onStart: (pt) => {
      if (!tree.reorderEnabled) return null;
      const hit = rowUnder(pt);
      if (!hit || tree.isDisabled(hit.id)) return null;
      const node = tree.nodeById(hit.id);
      if (!node) return null;
      // `useAutoScroll` follows the pointer itself and resolves the scrollport from the tree root, so
      // arming once per gesture is the whole integration — there is nothing to feed it per move.
      autoScroll.arm();
      return { id: hit.id, targetId: null, position: null, point: pt, label: node.label };
    },
    onMove: (draft, pt) => {
      const { targetId, position } = resolveDrop(draft.id, pt);

      /* Hover-to-expand goes through `tree.expand` — REAL state, so the branch stays open after the
       * drop rather than snapping shut. It deliberately does NOT trigger `loadChildren`: rule 3
       * already refuses a drop into an unloaded branch, so opening one would promise something the
       * drop then rejects. */
      if (targetId !== null && position === "child" && tree.isBranch(targetId) && !tree.expanded.has(targetId)) {
        if (hoverOpen.current?.id !== targetId) {
          cancelHoverOpen();
          hoverOpen.current = { id: targetId, timer: setTimeout(() => tree.expand(targetId), HOVER_OPEN_MS) };
        }
      } else {
        cancelHoverOpen();
      }

      return { ...draft, targetId, position, point: pt };
    },
    onEnd: (draft) => {
      cancelHoverOpen();
      autoScroll.disarm();
      const { move: committed } = resolveDrop(draft.id, draft.point);
      if (committed) {
        tree.move(committed);
        announce(committed);
        moveFocus(committed.id);
      }
    },
    onCancel: () => {
      cancelHoverOpen();
      autoScroll.disarm();
    },
  });

  /** The surviving ids, projected from `visible` — see {@link RowContext.keptIds}. */
  const keptIds = React.useMemo<ReadonlySet<Id> | null>(
    () => (tree.isFiltering ? new Set(tree.visible.map((v) => v.node.id)) : null),
    [tree.isFiltering, tree.visible]
  );

  /* Focus LEAVING for somewhere real clears the recovery flag. A blur whose `relatedTarget` is null
   * is the removal case (or a click on dead space) and must NOT clear it — that is precisely when
   * recovery is owed. `isConnected` separates the two where the browser lets us see it. */
  const handleBlur = React.useCallback((event: React.FocusEvent<HTMLUListElement>) => {
    const next = event.relatedTarget as Node | null;
    const leaving = next !== null && !event.currentTarget.contains(next);
    if (leaving || (next === null && event.target instanceof HTMLElement && event.target.isConnected)) {
      hadFocus.current = false;
    }
  }, []);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLUListElement>) => {
      // Typeahead must not fire while a text input inside the tree has focus (a rename field, an
      // inline search box), and neither must the arrows — the caret owns them there.
      const target = event.target as HTMLElement | null;
      if (target && target !== event.currentTarget && target.closest("input, textarea, select, [contenteditable='true']")) return;

      const intent = treeKeydown(event.nativeEvent, {
        visible: tree.visible,
        expanded: tree.expanded,
        focusedId: resolvedFocus,
        selection: tree.selection,
        reorderEnabled: tree.reorderEnabled,
        isDisabled: tree.isDisabled,
        isBranch: tree.isBranch,
        hasSelection: tree.selected.size > 0,
        typeahead: typeahead.current,
        now: Date.now(),
      });

      // `null` means the key is NOT ours, and the early return is the whole point: calling
      // preventDefault here would eat browser shortcuts and the page's own bindings.
      if (intent === null) return;
      event.preventDefault();

      switch (intent.kind) {
        case "focus": {
          moveFocus(intent.id);
          if (intent.extend) tree.toggleSelected(intent.id, { range: true });
          else anchorRef.current = intent.id;
          return;
        }
        case "expand": {
          tree.expand(intent.id);
          return;
        }
        case "collapse": {
          tree.collapse(intent.id);
          return;
        }
        case "expandSiblings": {
          /* ONE call, not a loop over `expand()`. The loop was the first implementation and it
           * expanded exactly one sibling: each call rebuilt the set from the same rendered value, so
           * the last write discarded the others. The hook owns set-level expansion for that reason. */
          tree.expandSiblings(intent.id);
          return;
        }
        case "activate": {
          const node = tree.nodeById(intent.id);
          if (!node) return;
          // Under `single`, Enter selects AND activates — the same rule the pointer model uses, kept
          // in one place so the two can never disagree about the order.
          if (tree.selection === "single") tree.toggleSelected(intent.id);
          tree.onActivate?.(node);
          return;
        }
        case "toggleSelect": {
          tree.toggleSelected(intent.id, { range: intent.range, additive: intent.additive });
          anchorRef.current = intent.id;
          return;
        }
        case "clearSelection": {
          tree.clearSelected();
          anchorRef.current = null;
          return;
        }
        case "move": {
          // A REFUSED move announces nothing and fires nothing — it should feel like a wall, not an
          // error. `canMove` is the single gate for both the keyboard and the pointer path.
          if (!tree.canMove(intent.move)) return;
          tree.move(intent.move);
          announce(intent.move);
          // Focus STAYS on the moved node; `resolvedFocus` carries it into the new position.
          moveFocus(intent.move.id);
          return;
        }
      }
    },
    [announce, moveFocus, resolvedFocus, tree]
  );

  const ctx = React.useMemo<RowContext<Id>>(
    () => ({ tree, size, guide, emptyMessage, focusedId: resolvedFocus, onRowFocus, showMarkers, keptIds, onRowClick, onRowDoubleClick, drag, dragHandlers }),
    [tree, size, guide, emptyMessage, resolvedFocus, onRowFocus, showMarkers, keptIds, onRowClick, onRowDoubleClick, drag, dragHandlers]
  );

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
        // Announced on the ROOT, so AT describes the widget before the user reaches a row.
        "aria-multiselectable": tree.selection === "multiple" ? true : undefined,
        ref: rootRef,
        onKeyDown: handleKeyDown,
        onBlur: handleBlur,
        className: cn("font-sans", className),
        children: empty ? (
          <li role="none" className={EMPTY_ROW[size]}>
            {/* The SECOND empty state. "Nothing matched" and "there is nothing here" are different
                sentences, and only one of them should quote a query back at the reader. */}
            {tree.isFiltering ? `No matches for “${tree.query}”` : emptyMessage}
          </li>
        ) : (
          <TreeRows nodes={tree.nodes} depth={0} ctx={ctx} />
        ),
      },
      rest
    ),
  });

  return (
    <>
      {element}

      {/* ONE polite live region for the whole widget, and OUTSIDE the `<ul>` deliberately.
          `role="status"` rather than a bare `aria-live="polite"`: it IMPLIES that live setting and is
          the role for advisory state, so the region is also addressable by name instead of being an
          anonymous div only a DOM query can find.
          `role="tree"` admits only `treeitem` / `group` children, so an `<li role="none">` in there is
          an aria-required-children violation — and `aria-live` on a presentational element is a
          second one (presentation-role-conflict). Both were real axe failures. A sibling `<div>` has
          neither problem and announces identically. */}
      <div role="status" className="sr-only">
        {announcement}
      </div>

      {/* The drag preview follows the cursor OUTSIDE the tree's own box, so it is not clipped by the
          scrollport or by a level's `overflow-hidden`. Rendered inline rather than in a portal: it is
          `position: fixed`, so it escapes layout without needing one. */}
      {drag !== null ? (
        <div aria-hidden="true" className={DRAG_PREVIEW} style={{ top: drag.point.y + 8, left: drag.point.x + 8 }}>
          {drag.label}
        </div>
      ) : null}
    </>
  );
}

Tree.displayName = "Tree";
