import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName } from "../../lib/dev-warn";
import { useAutoScroll, useDrag, type DragHandlers, type Point } from "../../lib/drag";
import { DRAG_GHOST, dragGhostProps, ghostPosition } from "../../lib/drag-ghost";
import { DROP_LINE, DROP_LINE_Y } from "../../lib/drop-line";
import { useLabels } from "../../lib/labels";
import { Slot } from "../../lib/slot";
import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";
import { CheckIcon, ChevronRightIcon, CircleAlertIcon, GripVerticalIcon, LoaderCircleIcon, MinusIcon } from "../icons/core";
import { Skeleton } from "../skeleton/Skeleton";

import { outdentSteps, rowHitbox, toMove } from "./dnd";
import { treeKeydown } from "./keyboard";
import { TREE_LABELS, type TreeLabelReader, type TreeLabels } from "./labels";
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

/**
 * The row ladder.
 *
 * Both steps came from the reference's own density, and only the NAMES shift so that **the default
 * size is always called `md`** across the whole library — the same re-keying the toggle family got
 * (AGENTS §4). `sm` stays unclaimed: don't mint a tighter step without a reason.
 */
export type TreeSize = "md" | "lg";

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
export type TreeGuide = "line" | "dot" | "none";

/* ── geometry ───────────────────────────────────────────────────────────────
 *
 * Table already defines the house TREE ladder (`Table.tsx:231`), and a second tree with a different
 * step would mean the library has two — so the depth step is the same 20px.
 *
 * Depth lands as `padding-left` ON THE ROW (the technique `Table.tsx:778` uses for a nested row),
 * not as a margin on the `<ul>`. That is what makes every row **full-bleed**: one box from the
 * tree's left edge at every depth, so a hover or a selected fill spans the whole row instead of
 * starting at that level's indent. The nesting is still STRUCTURAL — a real `<ul role="group">` per
 * level, so depth 3 needs no new number — only the pixels moved out of it.
 *
 * The guide marks moved into the row for the same reason, and that fixes three things at once:
 *
 *   1. a full-bleed fill can no longer slice a rule. A child's border paints ABOVE its parent's
 *      background; an ancestor `<ul>`'s `border-l` painted BELOW every row's, so the fill covered it.
 *   2. the last child of a level can end its trunk and curve INTO itself, which a border on the group
 *      cannot express — its box is the whole group, not "down to the last row's centre".
 *   3. the `dot` lands in the row's own chevron column instead of one indent step out in the gutter.
 *
 * The axis is the parent chevron's CENTRE, so a mark runs straight down through the column the
 * chevrons occupy instead of floating between them:
 *
 *   axis(md) 14 = row `px-1.5` (6) + half a `size-4` chevron (8)
 *   axis(lg) 18 = row `px-2`   (8) + half a `size-5` chevron (10)
 *
 * Nothing pays for a border any more: the rules are absolutely positioned, so they occupy no space
 * and the 1px-per-level stagger documented at `SidebarNavigation.tsx:148-151` cannot arise here.
 */
/** One depth step, in px. The same 20 Table spends (`Table.tsx:231`) — see the note above. */
const TREE_INDENT = 20;

/** Half a glyph box: the chevron column is `size-4` at `md`, `size-5` at `lg`. */
const HALF_GLYPH: Record<TreeSize, number> = { md: 8, lg: 10 };

/** The row's own horizontal padding, in px — the other half of the axis. */
const ROW_PX: Record<TreeSize, number> = { md: 6, lg: 8 };

/** The guide axis, measured from the row's left edge. 14 at `md`, 18 at `lg`. */
const AXIS: Record<TreeSize, number> = { md: ROW_PX.md + HALF_GLYPH.md, lg: ROW_PX.lg + HALF_GLYPH.lg };

/** How far an elbow reaches right of its trunk: to the edge of the row's own glyph column. */
const ELBOW: Record<TreeSize, number> = { md: TREE_INDENT - HALF_GLYPH.md, lg: TREE_INDENT - HALF_GLYPH.lg };

/* ── the 2px gap ────────────────────────────────────────────────────────────
 *
 * Rows do not touch. A run of selected siblings whose fills share an edge reads as ONE block with the
 * boundaries erased — you cannot see where the second row starts — so each row carries `mb-0.5` and
 * the fills are separated by 2px. That gap is also what makes {@link ROW_BASE}'s radius honest:
 * adjacent rounded bands that touch leave a white lens at both ends, and 2px of deliberate space is
 * not a lens.
 *
 * Three classes have to agree about that number, which is why they are declared together:
 *
 *   GAP_ROW    the gap itself, on the row
 *   GAP_BLEED  a guide trunk reaching DOWN through it, or the level's rule breaks once per row
 *   GAP_LINE   a drop indicator sitting IN it, so "before"/"after" points between two rows
 *
 * `h-0.5` is the same 2px, so a drop line offset by the gap fills it exactly. */
const GAP_ROW = "mb-0.5";
const GAP_BLEED = "-bottom-0.5";
const GAP_LINE = { before: "-top-0.5", after: "-bottom-0.5" } as const;

/** A row's own height, in px — the `h-8` / `h-9` of {@link ROW_SIZE}, as a number. */
const ROW_H: Record<TreeSize, number> = { md: 32, lg: 36 };

/** What a chevron leaves below its glyph box, in px: half a row minus half a glyph. 8 at both sizes,
 *  because the two ladders step together (md 16−8, lg 18−10). */
const GLYPH_TO_EDGE: Record<TreeSize, number> = { md: ROW_H.md / 2 - HALF_GLYPH.md, lg: ROW_H.lg / 2 - HALF_GLYPH.lg };

/**
 * Where the stub that hands a trunk down into its group STARTS, measured from the parent row's top.
 *
 * Each row draws its ancestors' trunks over its own box only, so contiguous rows stitch one continuous
 * line — but the FIRST row of a group has nothing above it, and its trunk therefore began flush at the
 * group's top edge, half a row BELOW the chevron that owns it. The line read as floating: a rule that
 * starts in the gutter beside nothing, rather than descending out of its branch.
 *
 * The first row cannot draw the missing piece itself. The collapse animation wraps every group in
 * `overflow-hidden` (see {@link TreeItem}), so anything a row paints above the group's top edge is
 * clipped away. So the PARENT row draws it — at the CHILDREN's axis, which is the parent's own chevron
 * centre, and reaching down through the row gap with the same {@link GAP_BLEED} every trunk uses.
 *
 * It starts at the chevron's own glyph BOX — `ROW_H − GLYPH_TO_EDGE`, so md 24 / lg 28 — and that is
 * the whole of what the chevron leaves below itself. A half descent was tried first, on the argument
 * that reaching the box read as hanging off the glyph: it doesn't hold up, because the chevron's INK
 * stops ~4px above its own box, so the half stub left an 8–9px hole between the glyph and the top of
 * the line and the trunk read as detached from the branch it descends from — a broken line, at every
 * open level at once. The remaining ~4px is the glyph's own ink inset, and it is the SAME clearance
 * the elbow already leaves on the horizontal side (it stops at the next row's glyph box, not at its
 * ink), so the two ends of one guide now agree. Every term is already declared here, and `GAP_BLEED`
 * closes the other end.
 */
const STUB_TOP: Record<TreeSize, number> = {
  md: ROW_H.md - GLYPH_TO_EDGE.md,
  lg: ROW_H.lg - GLYPH_TO_EDGE.lg,
};

/** Where a row's CONTENT starts — its own padding plus one step per level. */
function contentLeft(size: TreeSize, depth: number): number {
  return ROW_PX[size] + depth * TREE_INDENT;
}

/** The row's own `gap-*`, in px — the space between its glyph column and its label. */
const ROW_GAP_X: Record<TreeSize, number> = { md: 6, lg: 8 };

/**
 * Where a MESSAGE row's text starts — the placeholder, the failure line, the empty-branch message.
 *
 * `contentLeft` is where a row's CHEVRON starts, and a message row has no chevron, so using it put
 * the text flush against the elbow the level above draws into it: the "e" of "Nothing in here" sat on
 * the corner of the rule. The message is a sibling of the rows around it, so it starts where THEIR
 * LABELS do — one glyph column plus the row's own gap further in. Derived from the two ladders that
 * are already here, so it cannot drift from the rows it aligns to.
 */
function messageLeft(size: TreeSize, depth: number): number {
  return contentLeft(size, depth) + HALF_GLYPH[size] * 2 + ROW_GAP_X[size];
}

/** How long a collapsed branch must be hovered mid-drag before it opens. */
const HOVER_OPEN_MS = 600;

/** Collapse a burst of moves into one announcement — a held `Alt+↓` must not flood the buffer. */
const ANNOUNCE_DEBOUNCE_MS = 300;

/* The `line` marks — absolutely positioned CHILDREN of the row, one per ancestor level.
 *
 * `bg-border-primary` / `border-primary` rather than `bg-current`: a rule belongs to the LEVEL,
 * not to the row that happens to draw it, so it must not take that row's state colour. (The `dot` is
 * the opposite case and does inherit — see {@link GUIDE_DOT}.)
 *
 * The STRONG step, not plain `border`, and that is load-bearing: these rules are drawn on top of the
 * row's own fill, so they have to stay legible under the lightest of them. `border` (0.838) against a
 * selected band at 0.939 is a 0.10 margin that all but vanishes on the hovered variant; the reference
 * samples its own rule at #dfdfdf / 0.738, i.e. darker than ours was. `border-strong` (0.662) clears
 * every fill in both themes — asserted numerically in `Tree.test.tsx`.
 *
 * `top-0` plus {@link GAP_BLEED} rather than `inset-y-0`: a rule stops at its own row's box, and the
 * rows no longer touch, so an `inset-y-0` trunk broke once per row — a dashed line down every level. */
const GUIDE_RULE = `pointer-events-none absolute top-0 w-px bg-border-primary ${GAP_BLEED}`;

/** The LAST child of a level: the trunk stops at this row's centre and curves into it. `h-1/2` is
 *  what puts the corner exactly on the centre line, at every row height, with no second number. */
const GUIDE_ELBOW = "pointer-events-none absolute top-0 h-1/2 rounded-bl-md border-b border-l border-primary";

/** The stub an OPEN branch draws to hand its trunk down into the group below it — see {@link STUB_TOP}
 *  for why it belongs to the parent row rather than to the group's first child. It carries
 *  {@link GAP_BLEED} for the same reason a trunk does: the rows no longer touch. */
const GUIDE_STUB = `pointer-events-none absolute w-px bg-border-primary ${GAP_BLEED}`;

/**
 * The `dot` mark — a bullet in the row's OWN chevron column.
 *
 * That column is the fix for both bugs the old gutter placement had: the mark sits beside the item
 * instead of one indent step out in the gutter, and a BRANCH can never carry one because the column
 * already holds its chevron. It also deletes the `-ml-5` payback that placement needed to stop a
 * row's fill from stranding the mark outside its own box — the row is full-bleed now, and the mark is
 * in the content flow, so there is nothing to strand.
 *
 * **`bg-border-primary`, the SAME token the trunk draws** — not `bg-current`. The dot is the `line`
 * guide's stand-in: one mark per row instead of one continuous rule, same job, so it owes the same
 * tone. `bg-current` inherited the row's LABEL colour (`text-primary`, near-black), which made a 4px
 * nesting mark heavier than the 1px trunk it replaces and heavier than the chevron beside it.
 *
 * It therefore stops tracking the row's state, and that is the point rather than a loss: a mark that
 * belongs to the LEVEL must not take the colour of the row that happens to draw it — the same rule
 * {@link GUIDE_RULE} states, and the reason a selected row's fill passes UNDER the rules instead of
 * recolouring them. (SidebarNavigation's dot keeps `bg-current` on purpose: there the dot tracks the
 * ACCENT of the current row, which is a status, not a nesting mark.)
 *
 * Component-owned glyph (AGENTS §4): never routed through `<Slot>`, always `aria-hidden` — the
 * nesting is already in the `<ul>` tree.
 */
const GUIDE_DOT = "size-1 rounded-full bg-border-primary";

/**
 * One row's guide rules: a vertical trunk per ancestor level, and an elbow where a trunk ends.
 *
 * `lastChain[j]` is "the ancestor at depth j is the last of its RENDERED siblings" (so a filter that
 * drops the real last child promotes the new one), and `lastChain[depth]` is the row itself. Rule `k`
 * belongs to the group one level below depth `k`, which is the node at `lastChain[k + 1]`:
 *
 *   not last              a full-height trunk — siblings still follow below
 *   last, and it's US     a half trunk + the elbow, ending on this row's centre line
 *   last, an ancestor     NOTHING: that trunk already ended, on the ancestor's own row above
 *
 * The third case is the one that is easy to miss and impossible to unsee — without it every level
 * that has already finished keeps drawing a rule down the side of its uncle's subtree.
 */
function GuideRules({ size, depth, lastChain }: { size: TreeSize; depth: number; lastChain: readonly boolean[] }) {
  if (depth === 0) return null;
  const rules: React.ReactNode[] = [];
  for (let k = 0; k < depth; k++) {
    const left = AXIS[size] + k * TREE_INDENT;
    // `=== true` rather than a bare read: under `noUncheckedIndexedAccess` the element type is
    // `boolean | undefined`, and "absent" and "not last" must land on the same branch DELIBERATELY.
    const isLast = lastChain[k + 1] === true;
    if (!isLast) rules.push(<span key={k} aria-hidden="true" className={GUIDE_RULE} style={{ left }} />);
    else if (k === depth - 1) rules.push(<span key={k} aria-hidden="true" className={GUIDE_ELBOW} style={{ left, width: ELBOW[size] }} />);
  }
  return <>{rules}</>;
}

/* ── the row ────────────────────────────────────────────────────────────────── */

// `group/item` is the LI, not the row: the focus ring is drawn on the row box but focus lands on the
// treeitem (which is the `<li>`, and whose box spans its whole subtree). Hover stays on the row
// itself — `group-hover/item` would light a parent whenever the pointer was anywhere in its subtree.
/* ROUNDED, and the 2px gap is what pays for it — the two decisions are one decision.
 *
 * The row was square, on the argument that a full-bleed BAND with a corner radius leaves a white lens
 * between two adjacent filled bands: a run of selected rows reading as a scalloped column of chips.
 * That argument holds only while the bands TOUCH. They don't any more ({@link GAP_ROW}), and the reason
 * they don't is the defect square rows had in exchange: a run of selected siblings shared its edges,
 * so three selected rows read as one block with no boundary you could see. Separated fills need a
 * corner — a 2px channel between two square-cornered bands reads as a mis-drawn table, not as spacing.
 *
 * `rounded-lg` (8px) and 2px, both taken from the closest shipped sibling rather than invented here:
 * SidebarNavigation's row is `rounded-lg` (`SidebarNavigation.tsx:80`) inside a `gap-0.5` list, and it
 * is the same thing — a nested, full-width, selectable row that takes a fill. AGENTS §8: consistency
 * INSIDE the library outranks the reference, and the library had already answered this. */
const ROW_BASE = "relative flex min-w-0 cursor-pointer items-center rounded-lg text-left select-none transition-colors duration-100 ease-linear";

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
  "outline-none [&:focus-visible>[data-tree-row]]:outline-2 [&:focus-visible>[data-tree-row]]:-outline-offset-2 [&:focus-visible>[data-tree-row]]:outline-focus-ring";

/* `px-*` sets BOTH sides; the inline `paddingLeft` that carries depth overrides only the left, so the
 * right gutter still comes from here. */
const ROW_SIZE: Record<TreeSize, string> = {
  md: "h-8 gap-1.5 px-1.5 text-sm",
  lg: "h-9 gap-2 px-2 text-sm",
};

// The translucent GHOST wash, not a ramp stop. A tree row rests with NO fill and may sit on a card,
// a well, a hovered host or a selected ancestor — every fixed ramp stop collides with one of those,
// which is the documented reason `--color-bg-ghost-hover` exists.
const ROW_IDLE = "text-primary hover:bg-ghost-hover";

/* Selection is NEUTRAL — a light wash, the label unchanged — and it spans the whole row, because the
 * row's box now starts at the tree's left edge at every depth.
 *
 * The weight is SAMPLED off the reference (#f8f8f8 / luminance 0.9387; `--color-bg-selected` lands at
 * #f8f8f9 / 0.9393), and the thing to understand before touching it is that this is **lighter than our
 * own hover wash**. A selected row is not the heaviest fill in the tree, on purpose: the checkbox and
 * the presence of a band carry the state, so a fill that out-shouts hover just reads as a pressed
 * button. `fg @10%` (0.800) was tried and looked exactly like that.
 *
 * Reaching for the muted stops instead fails twice over: `bg-tertiary` measured 0.903 against a ghost
 * hover of 0.880 — heavier than the reference AND still lighter than the hover it was picked to beat —
 * and it is byte-identical to `--color-border-secondary` in dark, which on a row that draws its OWN guide rules
 * erases them wherever a fill covers them. Full derivation in `theme.css`.
 *
 * Both roles are translucent, so the wash composites rather than replacing. `background-color` holds
 * ONE value, so a translucent hover over an OPAQUE selected fill would replace it and composite over
 * the card — selection disappearing under the cursor, the bug we refused to port from UUI's table
 * where selected and hovered were both `bg-secondary`. Measured in the browser, both themes. */
const ROW_SELECTED = "bg-selected text-primary hover:bg-selected-hover";
// A faded variant, NOT a gray `bg-tertiary` swap — the house disabled treatment.
const ROW_DISABLED = "cursor-not-allowed opacity-50";

// Component-owned glyph: `aria-hidden`, never through `<Slot>`, and NOT a button. A nested
// `<button>` would be a second tab stop and break the ONE-tab-stop contract APG requires of a tree.
//
// ONE transition covering both properties, not `transition-transform` + `transition-colors`: those
// are the same tailwind-merge group, so the second deletes the first and the chevron snaps instead
// of rotating. `rotate` is listed because Tailwind v4's `rotate-90` is the `rotate` longhand.
//
// `text-border-primary` at rest — the guide line's own token, so the row's furniture (trunk, dot,
// chevron) is ONE tone and the chevron stops out-shouting the hierarchy it sits in. `fg-subtle`
// (gray-500) read as a third weight between the label and the rule.
//
// The strong `group-hover/row:text-primary` is what makes that rest state affordable, and it is load-bearing:
// gray-300 is 1.47:1 on white, below the 3:1 WCAG floor for a UI affordance, so hover (and the row's
// own focus ring) is where the control becomes unambiguous. Don't soften the hover to "match".
const CHEVRON = "grid shrink-0 place-items-center text-border-primary transition-[transform,rotate,color] duration-200 ease-out group-hover/row:text-primary";

const GLYPH_SIZE: Record<TreeSize, string> = {
  md: "size-4 [&>svg]:size-4",
  lg: "size-5 [&>svg]:size-5",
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
const MARKER_BASE = "relative inline-flex shrink-0 items-center justify-center ring-1 ring-inset text-fg-white transition-colors duration-100 ease-linear";

const MARKER_SIZE: Record<TreeSize, string> = {
  md: "size-4 rounded-sm",
  lg: "size-4 rounded-sm",
};

const MARKER_STATE: Record<TreeCheckedState, string> = {
  checked: "bg-brand-solid ring-brand-solid",
  mixed: "bg-brand-solid ring-brand-solid",
  unchecked: "ring-primary",
};

/** The two glyphs, both mounted so the swap FADES on the same curve as the fill. */
function MarkerGlyphs({ state }: { state: TreeCheckedState }) {
  return (
    <>
      <CheckIcon className={cn(MARKER_GLYPH, state === "checked" && "opacity-100")} />
      <MinusIcon className={cn(MARKER_GLYPH, state === "mixed" && "opacity-100")} />
    </>
  );
}

const MARKER_GLYPH = "pointer-events-none absolute size-3.5 opacity-0 transition-opacity duration-100 ease-linear";

/** The placeholder bar's height, matched to the row's text line rather than to the whole row. */
const SKELETON_ROW: Record<TreeSize, string> = { md: "h-3", lg: "h-3.5" };

const RETRY_BUTTON =
  "cursor-pointer rounded-md font-medium text-brand-secondary underline decoration-transparent underline-offset-2 outline-focus-ring " +
  "transition-[color,text-decoration-color] duration-100 ease-linear hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2";

/* `relative`, because these rows carry guide rules of their own: a group's trunk must run past its
 * placeholder / failure / empty row too, or the line breaks exactly where the eye is looking.
 *
 * {@link GAP_ROW} for the same reason: they sit in the rhythm real rows keep, and a row that skipped
 * the gap would sit 2px closer to its sibling than every other row in the tree.
 *
 * `text-fg-quaternary`, one step lighter than the `fg-subtle` these carried: a message is the quietest
 * thing in the tree, and at `fg-subtle` it read as heavy as a real row's label. The horizontal position
 * is {@link messageLeft}, not `contentLeft` — that is the other half of the same fix. */
const EMPTY_ROW: Record<TreeSize, string> = {
  md: `relative px-1.5 py-1 text-sm text-fg-quaternary ${GAP_ROW}`,
  lg: `relative px-2 py-1.5 text-sm text-fg-quaternary ${GAP_ROW}`,
};

/* ── drag chrome ──────────────────────────────────────────────────────────── */

/** The row being dragged, in place. Faded rather than removed, so the list does not reflow. */
const DRAG_SOURCE = "opacity-50";

/** The custom preview: the row's label on a raised chip. The lift, the fill and the edge come from
 *  the shared {@link DRAG_GHOST} — a board carries the same object under the same cursor, and the
 *  two drifted (`shadow-md` here against `shadow-lg` there) for no recorded reason. Only the parts
 *  that are genuinely a TREE ROW's are local: a one-line label, capped and clipped. */
const DRAG_PREVIEW = cn(DRAG_GHOST, "max-w-64 truncate px-2 py-1 text-sm text-primary");

/** `max-w-64` in pixels, for the ghost's viewport clamp — the two MUST move together.
 *
 *  It is the cap rather than the measured width, deliberately: a short label therefore stops a
 *  little further from the right edge than it strictly needs to, which is the cheap side of the
 *  trade against measuring the node on every pointer move. */
const PREVIEW_MAX_PX = 256;

/** `before`/`after`: a 2px rule in the GAP beside the row ({@link GAP_LINE}), so it points between two
 *  rows rather than through one — it is `h-0.5` against a 2px gap, which it therefore fills exactly.
 *  INSET to the target's own indent so it starts where the new sibling would: `left` is `contentLeft`,
 *  since a full-bleed row's `left-0` is the tree's edge and would promise a root-level drop.
 *  `child`: a ring around the whole row, which follows the row's own radius. */
const DROP_RULE = cn(DROP_LINE, DROP_LINE_Y, "absolute right-0");
const DROP_INTO = "ring-2 ring-focus-ring ring-inset";

/**
 * The drag grip — a component-owned glyph (`aria-hidden`, never through `<Slot>`, and NOT a button:
 * a nested button would be a second tab stop and break the one-tab-stop contract a tree owes).
 *
 * It belongs to ONE member of the `handle` union: **`grip` only**. The grip is not a label saying
 * "this is draggable", it is the *place you drag from* — so under `handle: "row"`, where the whole row
 * is that place, a glyph occupying 16px of it points at the wrong target and reads as the one spot
 * that works. It was there as hover-revealed SIGNAGE and it cost more than it bought: a mark that
 * appears on hover and answers a press no differently from the 300px beside it is noise. Under `row`
 * the affordance is {@link ROW_GRAB} — the cursor, on the whole box, which is what actually drags.
 *
 * So there is no `opacity-0` variant left, and nothing for the focus ring to reveal: under `grip` the
 * grip is the ONLY thing that starts a drag, so it is always visible (hiding the sole affordance would
 * hide the feature, and on a touch device forever). The keyboard path (Alt+arrows) needs neither.
 */
const GRIP = "shrink-0 cursor-grab text-quaternary active:cursor-grabbing";

/** `handle: "row"`'s whole affordance: the row IS the handle, so the row carries the grab cursor.
 *  Overrides {@link ROW_BASE}'s `cursor-pointer` — same tailwind-merge group, and this comes later. */
const ROW_GRAB = "cursor-grab active:cursor-grabbing";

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
  /** Override the component's own copy — what `emptyMessage` defaults to, the no-matches sentence,
   *  a failed branch's error + retry, and what the reorder live region announces. Merges under
   *  `<JenosizeUIProvider labels={{ tree }}>`; see `docs/i18n-policy.md`. */
  labels?: TreeLabels;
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
  /** The resolved label table, carried with everything else a row needs. */
  t: TreeLabelReader;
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
      <mark key={at} className="rounded-md bg-warning-primary px-0.5 text-primary">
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
  lastChain,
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
  /** "Is the ancestor at depth j the last of its rendered siblings", per {@link GuideRules}. */
  lastChain: readonly boolean[];
}) {
  const { tree, size, guide } = ctx;
  const branch = nodeIsBranch(node);
  const disabled = tree.isDisabled(node.id);
  // Under cascade an INHERITED row is selected too, and the fill has to say so.
  const selected = tree.checkedState(node.id) === "checked";

  const isLoading = tree.loading.has(node.id);
  const hasFailed = tree.failed.has(node.id);
  /* Is a group actually on screen below this row? The same three cases {@link TreeItem} renders one
   * for — loaded children (even zero of them: an expanded empty branch shows a message row at the
   * children's depth), and an unloaded branch's in-flight or failed row. An expanded branch with
   * nothing in flight renders NO group, so there is no trunk to hand down. */
  const groupVisible = branch && open && (node.children != null || isLoading || hasFailed);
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
      // Depth as `padding-left`, so the BOX is full-bleed at every level — see the geometry note.
      style={{ paddingLeft: contentLeft(size, depth) }}
      className={cn(
        "group/row",
        ROW_BASE,
        GAP_ROW,
        ROW_SIZE[size],
        selected ? ROW_SELECTED : ROW_IDLE,
        /* The grab cursor IS the `handle: "row"` affordance, so it goes on before the states that can
         * override it: a disabled row says `not-allowed` and a refused drop target does too, and both
         * of those are later in this list on purpose. */
        ctx.tree.reorderEnabled && ctx.tree.reorderHandle === "row" && !disabled && ROW_GRAB,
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
          : ctx.tree.reorderHandle === "row"
            ? (event) => {
                // `handle: "row"` — the WHOLE ROW drags, and it says so with {@link ROW_GRAB} rather
                // than with a glyph, which would point at 16px of a box that is draggable everywhere.
                ctx.dragHandlers.onMouseDown(event);
              }
            : undefined
      }
      onTouchStart={disabled || ctx.tree.reorderHandle !== "row" ? undefined : ctx.dragHandlers.onTouchStart}
    >
      {/* The level rules, drawn INSIDE the row so the fill passes underneath them. */}
      {guide === "line" ? <GuideRules size={size} depth={depth} lastChain={lastChain} /> : null}

      {/* …and, when this row has a group open below it, the stub that carries that group's trunk the
          last few pixels up into this row, out of the chevron that owns it. Drawn HERE and not by the
          group's first child, which `overflow-hidden` would clip — see {@link STUB_TOP}. */}
      {guide === "line" && groupVisible ? (
        <span aria-hidden="true" data-tree-stub="" className={GUIDE_STUB} style={{ left: AXIS[size] + depth * TREE_INDENT, top: STUB_TOP[size] }} />
      ) : null}

      {/* No indicator at all for a drop `canMove` refuses — a rejected drop must never look legal. */}
      {dropPosition === "before" ? <span aria-hidden="true" className={cn(DROP_RULE, GAP_LINE.before)} style={{ left: contentLeft(size, depth) }} /> : null}
      {dropPosition === "after" ? <span aria-hidden="true" className={cn(DROP_RULE, GAP_LINE.after)} style={{ left: contentLeft(size, depth) }} /> : null}

      {branch ? (
        <span
          aria-hidden="true"
          /* A handle, like `data-tree-row` / `data-tree-grip`: the row holds several `aria-hidden`
           * spans (the guide marks, a drop line, the marker, a reserved slot) and "the first one" is
           * not the chevron at any depth that draws a rule. */
          data-tree-chevron=""
          className={cn(CHEVRON, GLYPH_SIZE[size], hasFailed && "text-error-primary")}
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
            <LoaderCircleIcon className="size-4 animate-spin" />
          ) : hasFailed ? (
            <CircleAlertIcon className="size-4" strokeWidth={2.5} />
          ) : (
            <ChevronRightIcon className={cn("size-4 transition-[transform,rotate] duration-200 ease-out", open && "rotate-90")} strokeWidth={2.5} />
          )}
        </span>
      ) : (
        /* A leaf still reserves the chevron column, or its label sits 20px left of its siblings' —
           and under `guide="dot"` that reserved column is exactly where the mark belongs. Which is
           also the whole reason a branch never shows one: the column already holds its chevron. */
        <span aria-hidden="true" className={cn("grid shrink-0 place-items-center", GLYPH_SIZE[size])}>
          {guide === "dot" && depth > 0 ? <span className={GUIDE_DOT} /> : null}
        </span>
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
      {/* `min-w-0 truncate` and deliberately NOT `flex-1`: a label that grows pushes `trailing` to the
          row's right edge, and a count chip stranded 300px from the name it counts reads as a column of
          numbers rather than as part of the row. Content-width instead, so the chip HUGS the label and
          tracks it at every depth — the same shape a `<Tabs>` count has, where the tab is content-sized
          for the same reason. (SidebarNavigation does keep `flex-1`: its rows are a flat destination
          list where a straight right-hand column IS the point.) `min-w-0` + the default `shrink` still
          truncate a long label, because `trailing`'s `<Slot>` is `shrink-0` and cannot give way. */}
      <span className="min-w-0 truncate">{tree.matches.has(node.id) ? highlight(node.label, tree.query) : node.label}</span>

      {trailing == null ? null : <Slot className="ml-1">{trailing}</Slot>}

      {/* AFTER `trailing`, so a caller's count chip keeps the position it has without reorder on —
          and `ml-auto`, because the label no longer eats the free space: the grip is the row's
          right-hand furniture and stays on the edge where a reader reaches for it. */}
      {/* ONE member draws it: under `grip` the glyph IS the gesture, so it must be there and must be
          visible. Under `row` there is nothing for it to point at ({@link GRIP}) — the row drags from
          anywhere and says so with the cursor — so the column is not reserved either. */}
      {ctx.tree.reorderEnabled && ctx.tree.reorderHandle === "grip" && !disabled ? (
        <span
          data-tree-grip=""
          aria-hidden="true"
          className={cn(GRIP, "ml-auto", GLYPH_SIZE[size])}
          // The row itself does not drag under this member, so the gesture starts here instead.
          onMouseDown={ctx.dragHandlers.onMouseDown}
          onTouchStart={ctx.dragHandlers.onTouchStart}
        >
          <GripVerticalIcon />
        </span>
      ) : null}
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
function TreeItem<Id extends string>({
  node,
  depth,
  ctx,
  reserve,
  lastChain,
}: {
  node: TreeNode<Id>;
  depth: number;
  ctx: RowContext<Id>;
  reserve: boolean;
  /** Length `depth + 1`; the last entry is THIS node's own "am I last". See {@link GuideRules}. */
  lastChain: readonly boolean[];
}) {
  const { tree, size, guide, emptyMessage, t } = ctx;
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

  /* The three NON-treeitem rows a group can hold — the in-flight placeholder, the failure row, the
   * empty-branch message — sit at the children's depth and are always the last thing in their group.
   * They get the same indent and the same rules as a real row would, or the level's trunk breaks
   * exactly where the reader is looking. */
  const groupDepth = depth + 1;
  /* {@link messageLeft}, not `contentLeft`: these rows have no chevron, so the chevron column's
   * padding put their text flush against the elbow drawn into them. They start where a sibling row's
   * LABEL starts. The guide rules still key off the row's own box, so they are unaffected. */
  const groupRowStyle = { paddingLeft: messageLeft(size, groupDepth) };
  const groupRules = guide === "line" ? <GuideRules size={size} depth={groupDepth} lastChain={[...lastChain, true]} /> : null;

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
       * `aria-hidden`, so the group announces as empty, which is correct only because this says why.
       *
       * Gated on `open` for exactly that reason — a COLLAPSED branch renders no group, so there is no
       * empty announcement to explain and `busy` would sit on a closed disclosure with nothing loading
       * in view. Two ways to reach it: collapse a branch mid-flight, or `retryLoad()` a closed one. */
      aria-busy={(open && isLoading) || undefined}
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
      <TreeRow node={node} depth={depth} ctx={ctx} reserve={reserve} rowId={rowId} open={open} lastChain={lastChain} />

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
          <ul role="group">
            {isLoading ? (
              /* TWO bars, not one: a single bar reads as a real row that failed to render. Always
                 `aria-hidden` — `aria-busy` on the treeitem is what announces the state. */
              <li role="none" className={cn("flex flex-col gap-1.5", EMPTY_ROW[size])} style={groupRowStyle}>
                {groupRules}
                <Skeleton className={cn(SKELETON_ROW[size], "w-3/5")} />
                <Skeleton className={cn(SKELETON_ROW[size], "w-4/5")} />
              </li>
            ) : (
              /* The ONE genuinely focusable control inside a tree, and it needs the care: a `<button>`
                 in `<li role="none">` — a SIBLING of the treeitems, never inside one, so it never
                 joins a row's accessible name. It is a real second tab stop, which APG allows for
                 interactive content in a tree, and it is NOT in `tree.visible`, so ↑↓ skip it. */
              <li role="none" className={cn("flex items-center gap-2", EMPTY_ROW[size])} style={groupRowStyle}>
                {groupRules}
                <span className="text-error-primary">{t.loadError}</span>
                <button type="button" onClick={() => tree.retryLoad(node.id)} className={RETRY_BUTTON}>
                  {t.retry}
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
            <ul role="group">
              {children.length > 0 ? (
                <TreeRows nodes={children} depth={depth + 1} ctx={ctx} parentChain={lastChain} />
              ) : (
                /* The third empty state, and the one that gets forgotten: an EXPANDED EMPTY BRANCH.
                   `children: []` is a branch (`nodes.ts`), so it keeps its chevron and opens to this
                   instead of silently reading as a leaf. `role="group"` has no required owned
                   elements, so a bare `<li role="none">` is legal here. */
                <li role="none" className={EMPTY_ROW[size]} style={groupRowStyle}>
                  {groupRules}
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

/** One level of siblings. The `reserve` and "who is last" decisions are per level, so they live here. */
function TreeRows<Id extends string>({
  nodes,
  depth,
  ctx,
  parentChain,
}: {
  nodes: readonly TreeNode<Id>[];
  depth: number;
  ctx: RowContext<Id>;
  /** The ancestors' chain — length `depth`. Each row appends its own "am I last" to it. */
  parentChain: readonly boolean[];
}) {
  // Filtered out FIRST, so `reserve` is decided over the rows that actually render.
  const rows = ctx.keptIds === null ? nodes : nodes.filter((node) => ctx.keptIds!.has(node.id));
  // A level where SOME row has a leading slot reserves the column on the rows that don't, so labels
  // stay on one vertical rule instead of stair-stepping.
  const reserve = rows.some((node) => node.leading != null);
  return (
    <>
      {rows.map((node, index) => (
        /* "Last" is decided over the RENDERED rows, so a filter that drops the real last child
         * promotes the new one and the elbow follows it instead of hanging off a row that is gone. */
        <TreeItem key={node.id} node={node} depth={depth} ctx={ctx} reserve={reserve} lastChain={[...parentChain, index === rows.length - 1]} />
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
  const { tree, size = "md", guide = "line", emptyMessage, labels, render, className, ...rest } = props;
  const t = useLabels("tree", TREE_LABELS, labels);
  // Resolved ONCE: the same sentence is rendered by the root AND by every expanded empty branch,
  // and a row reads it off the context rather than re-deciding the fallback.
  const resolvedEmptyMessage = emptyMessage ?? t.emptyMessage;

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
      const name = typeof moved?.label === "string" ? moved.label : t.itemFallback;
      const into = typeof target?.label === "string" ? target.label : "";
      clearTimeout(announceTimer.current ?? undefined);
      // The label gets the raw `position`, never an English preposition — mapping it to a word is
      // the default's job, so a translation is not asked to parse `"child"`.
      const sentence = into ? t.moved({ name, position: committed.position, target: into }) : t.movedRoot({ name });
      announceTimer.current = setTimeout(() => setAnnouncement(sentence), ANNOUNCE_DEBOUNCE_MS);
    },
    [tree, t]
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
    () => ({
      tree,
      size,
      guide,
      emptyMessage: resolvedEmptyMessage,
      t,
      focusedId: resolvedFocus,
      onRowFocus,
      showMarkers,
      keptIds,
      onRowClick,
      onRowDoubleClick,
      drag,
      dragHandlers,
    }),
    [tree, size, guide, resolvedEmptyMessage, t, resolvedFocus, onRowFocus, showMarkers, keptIds, onRowClick, onRowDoubleClick, drag, dragHandlers]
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
        className: cn("", className),
        children: empty ? (
          <li role="none" className={EMPTY_ROW[size]}>
            {/* The SECOND empty state. "Nothing matched" and "there is nothing here" are different
                sentences, and only one of them should quote a query back at the reader. */}
            {tree.isFiltering ? t.noMatches({ query: tree.query }) : resolvedEmptyMessage}
          </li>
        ) : (
          <TreeRows nodes={tree.nodes} depth={0} ctx={ctx} parentChain={[]} />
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
        <div {...dragGhostProps} className={DRAG_PREVIEW} style={ghostPosition(drag.point, PREVIEW_MAX_PX)}>
          {drag.label}
        </div>
      ) : null}
    </>
  );
}

Tree.displayName = "Tree";
