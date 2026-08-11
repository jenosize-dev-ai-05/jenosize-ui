import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { LinkOrButton, useLinkElement } from "../../lib/link";
import { isNavGroup, isNavSeparator, resolveActive, type NavActionReveal, type NavGroup, type NavItem, type NavLink, type NavRowAction } from "../../lib/nav";
import { ScrollView } from "../../lib/scroll-area";
import { SKELETON_WIDTHS } from "../../lib/skeleton";
import { Slot } from "../../lib/slot";
import { DropdownMenu, type DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { ChevronDownIcon, ChevronRightIcon } from "../icons/core";
import { Separator } from "../separator/Separator";
import { Skeleton } from "../skeleton/Skeleton";
import { Tooltip } from "../tooltip/Tooltip";

import { useSidebarContext } from "./context";
import { SIDEBAR_NAVIGATION_LABELS, type SidebarNavigationLabels } from "./labels";

/* The nav model + the active-row solver live in `src/lib/nav.ts` — `HeaderNavigation` describes the
 * same tree and needs the same longest-prefix matcher, and two copies would be two spellings of one
 * contract. They are re-exported here (and only here) so the public surface is unchanged by the move. */
export type { NavMatch, NavLink, NavSeparator, NavGroup, NavItem, NavRowAction, NavActionReveal } from "../../lib/nav";
export { SidebarProvider, SidebarTrigger, useSidebar } from "./context";
export type { SidebarProviderProps, SidebarTriggerProps, SidebarContextValue, SidebarBreakpoint } from "./context";

/* -------------------------------------------------------------------------- */
/*  SidebarNavigation — the app's primary navigation column.                            */
/*                                                                             */
/*  Flat and data-driven like `DropdownMenu` and `Tabs`: the whole control     */
/*  renders from one `items` array (its rows are destinations, not a value     */
/*  selection, hence `items` rather than `options` — AGENTS §11).             */
/*                                                                             */
/*  It composes rather than reimplements: `Tooltip` labels a collapsed row,    */
/*  `DropdownMenu` is the collapsed flyout for a row with children, and a      */
/*  count chip is the caller's `<Badge seamless shape="pill" size="sm">`       */
/*  inheriting the row's color.                                                */
/*  SidebarNavigation owns no popup, no focus management, and no overlay of its own.     */
/*                                                                             */
/*  Collapse state can live here (`collapsed`) or in a `<SidebarProvider>`,    */
/*  which is what a header hamburger, ⌘B, or a breakpoint needs to reach.      */
/*                                                                             */
/*  Mobile is NOT its job: wrap it in `<Drawer side="left">`. Owning a         */
/*  breakpoint would make the component un-composable and duplicate the        */
/*  overlay that Drawer already gets from its primitive.                       */
/*                                                                             */
/*  Reference: UUI `components/application/app-navigation/`.                   */
/* -------------------------------------------------------------------------- */

/** How the current row is coloured. */
export type SidebarNavigationAccent = "brand" | "neutral";

/**
 * How a nested level is marked in the gutter beside it.
 *
 * One question with mutually exclusive answers, so one union rather than a
 * `guideLine`/`guideDots` pair that could contradict each other (§4). All three
 * share the same indent and the same 18px axis, so no row's icon or label moves
 * when you switch.
 *
 * `line` is a continuous hairline down the level. `dot` marks each nested row
 * individually on that same axis, takes the row's own colour so the current child's
 * dot lights up with its label, and extends the row's hover/current fill back over
 * the dot — the mark belongs to the row, so it is inside the row's pill. `none`
 * leaves the gutter empty and lets the indent alone carry the nesting.
 */
export type SidebarNavigationGuide = "line" | "dot" | "none";

// The wrapper owns `group/row` — NOT the row itself — because the hover-revealed
// `action` is a SIBLING of the row (a <button> inside an <a> is invalid HTML), and
// hovering that action must still light the row it belongs to.
const ROW_WRAP = "group/row relative flex items-center";

// UUI nav-item.tsx `styles.root`, mapped to our roles.
const ROW_BASE =
  "relative flex min-w-0 flex-1 cursor-pointer items-center rounded-lg p-2 text-left " +
  "outline-focus-ring transition-colors duration-100 ease-linear select-none " +
  "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2";

const ROW_IDLE = "group-hover/row:bg-secondary";
const ROW_DISABLED = "cursor-not-allowed opacity-50";

// The current row. `brand` is the default and a deliberate deviation from Untitled
// UI's neutral gray-50 fill: at sidebar scale that fill is a 1-step ramp move, and
// in dark mode (gray-900 on gray-950) it is very nearly invisible. `neutral` keeps
// UUI's exact recipe for callers who want the quieter admin-shell look.
const ROW_ACTIVE: Record<SidebarNavigationAccent, string> = {
  brand: "bg-brand-primary group-hover/row:bg-utility-brand-100",
  neutral: "bg-secondary group-hover/row:bg-tertiary",
};

// WEIGHT IS PART OF THE ACTIVE MARK — a deliberate deviation from Untitled UI, which
// ships `font-semibold` on every row. At a full column of rows that uniform weight
// reads as a wall, and it spends the one typographic signal we have on nothing: if
// every row is semibold, weight tells you nothing about which one you are on. So the
// idle row steps down to `font-medium` and `semibold` moves into TEXT_ACTIVE, where it
// reinforces the fill and the accent instead of competing with them. `text` is applied
// AFTER `ROW_LABEL` at the call site, so tailwind-merge resolves active → semibold.
// NOT `flex-1` — the growth lives on `ROW_MAIN` below, one level out. A label that
// grew pinned the `trailing` chip to the row's far edge, where a count reads as a
// second, unrelated column instead of as part of the thing it counts.
const ROW_LABEL = "min-w-0 truncate text-sm font-medium";

// Label + `trailing` are ONE run: the chip sticks to the label at the row's own icon
// gap, and this wrapper eats the slack so the caret still sits at the trailing edge.
const ROW_MAIN = "flex min-w-0 flex-1 items-center gap-2";
const TEXT_TRANSITION = "transition-colors duration-100 ease-linear";

const TEXT_IDLE = "text-secondary group-hover/row:text-secondary_hover";
const TEXT_ACTIVE: Record<SidebarNavigationAccent, string> = {
  brand: "font-semibold text-brand-secondary",
  neutral: "font-semibold text-secondary_hover",
};

// `fg-quaternary`, and NOT the `line` guide's `border-strong`. Tree's chevron and dot DO spend the
// guide's token; a sidebar's do not, and the difference is what each glyph has to do. A nav row's
// leading icon is often the only way to tell two rows apart at a glance and the sole content of a
// COLLAPSED rail row, so it is closer to content than to furniture — at `border-strong` (1.47:1 on
// white, below the 3:1 floor for a UI affordance) the whole column washed out. A tree's chevron has no
// such job: the label carries the row, and the chevron only has to be findable on hover.
const ICON_IDLE = "text-fg-quaternary group-hover/row:text-fg-quaternary_hover";
const ICON_ACTIVE: Record<SidebarNavigationAccent, string> = {
  brand: "text-brand-secondary",
  neutral: "text-fg-quaternary_hover",
};

// Component-owned glyphs (§4 Slots): never routed through `<Slot>`, they keep the
// `aria-hidden` their icon sets, and they are not caller slots.
//
// NO colour of its own — the caret wears the row's ICON tone (`ICON_IDLE`/`ICON_ACTIVE`),
// because it is part of the row's own furniture, not a third element with its own status.
// A hard-coded `text-fg-quaternary` here left the caret gray on a row whose icon and label
// had both gone brand, which read as a disabled control sitting on the current row.
// It follows ICON rather than TEXT so the row keeps its two-weight hierarchy (glyphs quieter
// than the label) at idle, and `ICON_IDLE`'s group-hover comes along for free.
//
// The flip is NOT animated: the caret snaps to its open/closed state, so the row reads as
// toggled the instant it is clicked instead of trailing the disclosure. Only `color`
// transitions (the row's own hover/active tone) — do NOT re-add `transform`/`scale` here.
const CHEVRON = "ml-3 size-4 shrink-0 transition-colors duration-200 ease-out";

// Nesting is ONE icon column per level, and the guide sits on the icon centre above it.
//
//   indent 28 = one whole icon column (`size-5` 20 + `mr-2` 8), so a child's icon
//               lands exactly on its parent's LABEL — the ladder is 8 → 36 → 64.
//   guide  18 = the parent's ICON CENTRE (row `p-2` 8 + half of `size-5` 10), so the
//               mark runs straight down through the icon column instead of floating
//               in the gutter.
//
// EVERY variant puts its mark on that same 18px axis and indents CONTENT by that same
// 28 — switching `guide` must not move a row's icon or label. `line` draws the axis
// continuously; `dot` draws it once per row (`GUIDE_DOT`); `none` leaves it bare and
// lets the indent carry the nesting on its own.
//
// In `line` the `+1px` is the border itself. A border is part of the box, so `pl-2`
// spent one of the 28 on the rule and every level landed 1px left of the column it
// should sit on — invisible at depth 1, a 2px stagger at depth 2, and it grows with
// the tree. Padding must pay for the rule, not the indent. `dot`/`none` draw no
// border, so their 28 is a plain `ml-7`.
//
// Depth is structural — each level nests another of these — so a third level needs no
// new number and no `depth` prop threaded through the tree.
const NEST: Record<SidebarNavigationGuide, string> = {
  // `border-strong`, not `border`: the trunk, the dot and the row's glyphs are one tone (`ICON_IDLE`),
  // and `border` is the hairline every CARD and divider in the library draws — a nesting guide that
  // shares it reads as a container edge rather than as part of the row.
  line: "ml-[1.125rem] border-l border-primary pl-[calc(0.5rem+1px)]",
  dot: "ml-7",
  none: "ml-7",
};

// The `dot` mark. Absolutely placed INSIDE the row rather than in the gutter markup,
// for one reason: colour. The dot tracks the row exactly the way a leading icon does
// — quaternary at rest, the accent when the row is current or on its trail — and the
// only place that state is known is the row itself. `bg-current` then inherits the
// tone the row already computed, so there is no second colour table to keep in sync.
//
// `left-4` (16px) against a 4px dot centres it on 18 — the same axis `line` draws, to
// the pixel — because `GUIDE_DOT_ROW` below starts the row box at 0.
//
// It is a component-owned glyph, not a caller slot (§4): it never goes through
// `<Slot>` and it stays `aria-hidden` — the nesting is already in the `<ul>` tree.
const GUIDE_DOT = "absolute top-1/2 left-4 size-1 -translate-y-1/2 rounded-full bg-current";

// A dotted row's BOX reaches back over its own mark, so hover and the current fill
// cover the dot instead of stopping short of it and leaving it stranded outside its
// own row. `line` must NOT do this: that rule is continuous and belongs to the level,
// not to any one row — a fill reaching over it would slice it into segments.
//
// It is spelled as a margin the row pays back, not as a smaller `NEST`, so CONTENT
// does not move: `-ml-7` pulls the box the full 28 the level indented, and `pl-9`
// (36 = the 28 + the row's own `p-2`) puts the icon and label back on the ladder.
// That also makes it recursive for free — at depth 2 the box starts at 28 and the
// content at 64, one column in from depth 1, same as everything else here.
//
// The side effect is deliberate and matches the reference: a nested row's fill lines
// up with its PARENT's fill, so the pills form one column instead of stair-stepping.
const GUIDE_DOT_ROW = "-ml-7 pl-9";

// `hover:bg-ghost-hover`, a translucent wash, NOT a ramp stop: this is a ghost inside a row that
// has three different fills, and `bg-tertiary` was one of them. `ROW_ACTIVE.neutral` hovers to
// `bg-tertiary` exactly, so on the CURRENT row of a `accent="neutral"` sidebar this button washed to
// the row's own colour and looked dead — and always, not rarely: `ACTION_REVEAL.hover` only shows the
// button while the row is hovered, so the collided state was the only state you could ever hover it in.
// The wash composites instead of replacing, so it steps off all three (idle `bg-subtle`, neutral-active
// `bg-muted`, brand-active `utility-brand-soft-hover` — where it now deepens the brand tint rather than
// painting gray over it). See `--color-bg-ghost-hover` in `theme.css`.
//
// NO colour of its own either — the caller passes the row's icon tone (`ICON_IDLE`/`ICON_ACTIVE`),
// the same one the caret and the leading icon wear, so the action is the row's furniture rather than
// a third element with its own status. Hard-coded at `text-fg-quaternary` it stayed gray on a current
// brand row whose icon, label and caret had all gone brand.
//
// Its OWN `hover:text-secondary` still wins over the tone's `group-hover/row:` step — Tailwind emits
// `hover:` after `group-hover/row:`, so pointing at the button darkens it out of the row's colour.
const ACTION_BUTTON =
  "absolute top-1/2 right-1 z-10 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md " +
  "outline-focus-ring transition-[opacity,color,background-color] duration-100 ease-linear " +
  "hover:bg-ghost-hover hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-1";

// The row already reserves the slot (`pr-8`), so `always` shifts no layout — it
// only drops the fade. `hover` is hidden until the row is hovered, but ALWAYS
// visible while focused or while its own menu is open: otherwise keyboard users
// get an invisible focus ring and the control vanishes underneath its own popup.
const ACTION_REVEAL: Record<NavActionReveal, string> = {
  hover: "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100",
  always: "",
};

/**
 * The identity lockup pinned at the very top of the column.
 *
 * It exists because `header` could not do this job. `header` is an opaque caller node, and at 64px
 * the rail simply CLIPS it — a "AJT CRM & Loyalty" wordmark came out sliced mid-word. A brand is the
 * one top-of-column thing whose collapse behaviour is not a matter of taste: the mark survives, the
 * name goes. So the component owns it, and `header` goes back to being what every demo already used
 * it for — the search field under the logo, exactly UUI's own stacking order.
 */
export interface SidebarNavigationBrand {
  /** The mark. The one thing that survives the rail. Sized by the slot; ~32px square reads best. */
  logo: React.ReactNode;
  /**
   * Product or workspace name, beside the mark. **Dropped when collapsed** — and when the lockup is
   * interactive it becomes the link's `aria-label`, so the accessible name survives the rail even
   * though the text does not.
   *
   * `string`, not `ReactNode`: this is text a human wrote (AGENTS §4), and a string is what makes
   * that `aria-label` derivable at all.
   */
  name?: string;
  /** Makes the lockup a link home. Without it (and without `onClick`) it renders as a plain `<div>`. */
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

/**
 * A pinned slot that may swap its content when the column collapses.
 *
 * The function form is the same DATA → NODE category `TabItem.content` and `Dialog`'s `close()`
 * render-fn already occupy (AGENTS §11): the caller chooses what the slot SAYS, never how the nav is
 * built. It exists because a 280px `<Input>` or `<AvatarLabelGroup>` has no meaningful rendering at
 * 64px — the playground was already hand-rolling this swap off `useSidebar()`, which is the tell that
 * the component owed it.
 */
export type SidebarNavigationSlot = React.ReactNode | ((state: { collapsed: boolean }) => React.ReactNode);

export interface SidebarNavigationProps {
  /** The navigation tree: rows, separators, and titled groups. Rows nest recursively. */
  items: NavItem[];
  /**
   * The current route. Compared against each row's `href` by longest-prefix —
   * so `/employee/create` lights up a `/employee` row that has no child for it.
   * Deliberately NOT constrained to the hrefs in `items`: the whole point is
   * that a live route need not appear in the menu.
   */
  activeHref?: string;
  /** Fires when any row is activated, before the row's own `onClick`. */
  onNavigate?: (item: NavLink, event: React.MouseEvent<HTMLElement>) => void;
  /** How the current row is coloured. @default "brand" */
  accent?: SidebarNavigationAccent;
  /**
   * How a nested level is marked in the gutter — a continuous hairline, a dot per
   * nested row, or nothing but the indent. Purely the mark: all three share the
   * same indent and the same axis. @default "line"
   */
  guide?: SidebarNavigationGuide;
  /** Logo + product name, pinned above everything. Collapsed, only the mark survives. */
  brand?: SidebarNavigationBrand;
  /**
   * Pinned under `brand`, above the rows — a search `<Input>`. Pass a function to swap it for a
   * rail-sized node when the column collapses.
   */
  header?: SidebarNavigationSlot;
  /** Rows pinned at the bottom, above `footer` — Support, Settings. Same recipe as `items`. */
  footerItems?: NavLink[];
  /**
   * Pinned below everything — an `<AvatarLabelGroup>` account card, a plan chip. Pass a function to
   * swap it (an `<Avatar>` alone, say) when the column collapses.
   */
  footer?: SidebarNavigationSlot;
  /**
   * Collapse to an icon rail: rows become icon-only with a tooltip, and a row with
   * children opens a flyout menu. Omit to inherit from an enclosing
   * `<SidebarProvider>`; passing it explicitly always wins.
   */
  collapsed?: boolean;
  /** Render the built-in collapse handle on the trailing edge. Requires a `<SidebarProvider>`. @default false */
  toggle?: boolean;
  /** Replace the rows with placeholder bars while the menu is being fetched. @default false */
  loading?: boolean;
  /** Accessible name for the `<nav>` landmark. @default "Main" */
  "aria-label"?: string;
  /** Override the component's own copy — the collapse handle's two names. Merges under
   *  `<JenosizeUIProvider labels={{ sidebarNavigation }}>`; see `docs/i18n-policy.md`. */
  labels?: SidebarNavigationLabels;
  /** Layout/spacing overrides for the `<nav>` only (merged via `cn()`). Cannot restyle rows. */
  className?: string;
}

/** Everything a row needs that does not come from the row itself. Passed down the
 *  recursion as one object so adding a render concern is not an N-level edit. */
interface RowContext {
  current: NavLink | null;
  trail: ReadonlySet<NavLink>;
  accent: SidebarNavigationAccent;
  guide: SidebarNavigationGuide;
  onNavigate?: (item: NavLink, event: React.MouseEvent<HTMLElement>) => void;
}

/* ------------------------------------------------------------------- pieces */

function RowIcon({ node, tone, reserve }: { node: React.ReactNode; tone: string; reserve: boolean }) {
  // A level where SOME row has an icon reserves the column on the rows that don't,
  // so labels stay on one vertical rule instead of stair-stepping.
  if (node == null) return reserve ? <span aria-hidden="true" className="mr-2 size-5 shrink-0" /> : null;
  // The caller owns the node and its a11y; we only place and size it. Direct-child
  // `[&>svg]` so a bare <svg> auto-sizes without a blanket descendant selector.
  return <Slot className={cn("mr-2 size-5 [&>svg]:size-5", TEXT_TRANSITION, tone)}>{node}</Slot>;
}

function RowContent({ link, text, icon, reserve, dot }: { link: NavLink; text: string; icon: string; reserve: boolean; dot: boolean }) {
  return (
    <>
      {/* `icon` — not `text` — so the dot reads as the row's mark rather than as
          part of its label, exactly like the leading glyph it sits beside. */}
      {dot ? <span aria-hidden="true" className={cn(GUIDE_DOT, TEXT_TRANSITION, icon)} /> : null}
      <RowIcon node={link.leading} tone={icon} reserve={reserve} />
      <span className={ROW_MAIN}>
        <span className={cn(ROW_LABEL, TEXT_TRANSITION, text)}>{link.label}</span>
        {/* The trailing slot inherits the ROW's text colour, not the page's. A
            `<Badge seamless>` derives its fill from inherited colour, so without this
            the count chip renders near-black in light and near-white in dark, and
            never tracks hover or the current state the way the same chip does in
            Tabs and Tag. */}
        {link.trailing != null ? <Slot className={cn(TEXT_TRANSITION, text)}>{link.trailing}</Slot> : null}
      </span>
    </>
  );
}

/** The interactive control at a row's trailing edge — hover-revealed by default.
 *  `icon` is the row's own furniture tone, so the action tracks current/accent with the caret. */
function RowAction({ action, icon }: { action: NavRowAction; icon: string }) {
  const trigger = (
    <button
      type="button"
      aria-label={action.label}
      onClick={action.items ? undefined : action.onClick}
      className={cn(ACTION_BUTTON, icon, ACTION_REVEAL[action.reveal ?? "hover"])}
    >
      <span aria-hidden="true" className="grid size-4 place-items-center [&>svg]:size-4">
        {action.icon}
      </span>
    </button>
  );

  // A raw element for the menu case: `Menu.Trigger render={…}` CLONES the element to
  // attach `aria-haspopup`/`aria-expanded`, and a `<Tooltip>` in between absorbs
  // them — shipping a trigger that announces nothing while every test still passes.
  if (action.items) return <DropdownMenu trigger={trigger} items={action.items} side="right" align="start" />;

  return (
    <Tooltip content={action.label} side="right">
      {trigger}
    </Tooltip>
  );
}

/** A terminal row — `<a>` with an href, `<button>` with only an onClick, inert `<span>` when disabled. */
function NavRow({ link, ctx, reserve, dot }: { link: NavLink; ctx: RowContext; reserve: boolean; dot: boolean }) {
  const isCurrent = link === ctx.current;
  const navLink = useLinkElement(link.href);
  const className = cn(
    ROW_BASE,
    dot && GUIDE_DOT_ROW,
    isCurrent ? ROW_ACTIVE[ctx.accent] : ROW_IDLE,
    link.disabled && ROW_DISABLED,
    link.action && "pr-8",
    link.className
  );

  const icon = isCurrent ? ICON_ACTIVE[ctx.accent] : ICON_IDLE;
  const content = <RowContent link={link} reserve={reserve} dot={dot} text={isCurrent ? TEXT_ACTIVE[ctx.accent] : TEXT_IDLE} icon={icon} />;

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    ctx.onNavigate?.(link, event);
    link.onClick?.(event);
  };

  // A disabled row is an inert `<span>`; everything else goes through the ONE shared control, which
  // renders the app's router link, a plain `<a>`, or a `<button>` when there is no destination —
  // all three carrying the same `aria-current`, handler and className. `link.render` wins over the
  // provider's app-wide `link`.
  const row: React.ReactNode = link.disabled ? (
    <span aria-disabled="true" className={className}>
      {content}
    </span>
  ) : (
    <LinkOrButton render={link.render ?? navLink} className={className} ariaCurrent={isCurrent} onClick={handleClick}>
      {content}
    </LinkOrButton>
  );

  return (
    <div className={ROW_WRAP}>
      {row}
      {link.action && !link.disabled ? <RowAction action={link.action} icon={icon} /> : null}
    </div>
  );
}

/**
 * A parent row + its children.
 *
 * Hand-wired `aria-expanded`/`aria-controls` rather than `<details>`/`<summary>`:
 * a native disclosure cannot animate its height, and Untitled UI's own sidebar
 * snaps open for exactly that reason. The `grid-rows-[0fr]→[1fr]` pair is the one
 * height transition that works without measuring, and `visibility` rides the same
 * transition so the collapsed content leaves the tab order — but only AFTER the
 * rows have finished sliding away, not on the first frame.
 */
function NavDisclosure({ link, ctx, reserve, dot }: { link: NavLink; ctx: RowContext; reserve: boolean; dot: boolean }) {
  const contentId = React.useId();
  const children = link.items ?? [];
  const isCurrent = link === ctx.current;
  const inTrail = ctx.trail.has(link);
  const shouldOpen = isCurrent || inTrail;

  const [open, setOpen] = React.useState(shouldOpen || link.defaultOpen === true);

  // Re-open when the route moves INTO this branch, without ever forcing it shut:
  // a user who collapsed a section they are still inside should stay collapsed.
  React.useEffect(() => {
    if (shouldOpen) setOpen(true);
  }, [shouldOpen]);

  // The FILL is the exclusive mark: it belongs to the row you are actually on, so a
  // parent only takes it when it is the SOLE carrier of the signal — either it
  // matched on its own, or the section is closed and the highlighted child is out of
  // sight. Two filled rows read as two selections, which is why UUI's `nav-list.tsx`
  // never passes `current` to a collapsible parent either.
  const standIn = isCurrent || (inTrail && !open);
  // The COLOUR is not exclusive — an ancestor of the current row takes the accent on
  // its label and icon at every depth, with no fill. That is what makes the open
  // trail legible: the previous treatment reused the plain hover shade, so a section
  // you were inside looked exactly like one the pointer happened to be over.
  const accented = standIn || inTrail;
  const text = accented ? TEXT_ACTIVE[ctx.accent] : TEXT_IDLE;
  const icon = accented ? ICON_ACTIVE[ctx.accent] : ICON_IDLE;

  return (
    <div>
      <div className={ROW_WRAP}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((value) => !value)}
          className={cn(ROW_BASE, dot && GUIDE_DOT_ROW, standIn ? ROW_ACTIVE[ctx.accent] : ROW_IDLE, link.action && "pr-8", link.className)}
        >
          <RowContent link={link} reserve={reserve} dot={dot} text={text} icon={icon} />
          <ChevronDownIcon className={cn(CHEVRON, icon, open && "-scale-y-100")} strokeWidth={2.5} />
        </button>
        {link.action ? <RowAction action={link.action} icon={icon} /> : null}
      </div>

      <div
        id={contentId}
        className={cn("grid transition-[grid-template-rows,visibility] duration-200 ease-out", open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]")}
      >
        <div className="overflow-hidden">
          <NavRows links={children} ctx={ctx} nested className={NEST[ctx.guide]} />
        </div>
      </div>
    </div>
  );
}

/** One level of the tree. Recurses through `NavDisclosure` for any row with children.
 *  `nested` is what makes a level a level: only a nested one wears the guide. */
function NavRows({ links, ctx, nested = false, className }: { links: NavLink[]; ctx: RowContext; nested?: boolean; className?: string }) {
  const reserve = links.some((link) => link.leading != null);
  const dot = nested && ctx.guide === "dot";

  return (
    <ul className={cn("flex flex-col", className)}>
      {links.map((link) => (
        <li key={link.label} className="py-px">
          {(link.items?.length ?? 0) > 0 ? (
            <NavDisclosure link={link} ctx={ctx} reserve={reserve} dot={dot} />
          ) : (
            <NavRow link={link} ctx={ctx} reserve={reserve} dot={dot} />
          )}
        </li>
      ))}
    </ul>
  );
}

/* ----------------------------------------------------------- collapsed rail */

const RAIL_ROW = cn(
  "group/row relative flex size-9 cursor-pointer items-center justify-center rounded-lg",
  "outline-focus-ring transition-colors duration-100 ease-linear select-none",
  "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2"
);

const railClass = (link: NavLink, current: boolean, accent: SidebarNavigationAccent) =>
  cn(RAIL_ROW, current ? ROW_ACTIVE[accent] : ROW_IDLE, link.disabled && ROW_DISABLED, link.className);

/** The rail's only visible content. Falls back to a dot so a row that forgot its
 *  `leading` icon is still a visible, hittable target instead of an empty square. */
function RailIcon({ link, current, accent }: { link: NavLink; current: boolean; accent: SidebarNavigationAccent }) {
  return (
    <Slot className={cn("size-5 [&>svg]:size-5", TEXT_TRANSITION, current ? ICON_ACTIVE[accent] : ICON_IDLE)}>
      {link.leading ?? <span className="size-2 rounded-full bg-current" />}
    </Slot>
  );
}

/**
 * The trigger for a collapsed row that owns children.
 *
 * A RAW `<button>` element, not a component and not Tooltip-wrapped. `DropdownMenu`
 * hands this to Base UI's `Menu.Trigger render={…}`, which clones it to attach
 * `aria-haspopup` / `aria-expanded` / `id` / a ref / its own handlers. Anything in
 * between — a component that doesn't spread its rest props, or a `<Tooltip>` that
 * absorbs them — silently ships a trigger that announces nothing to a screen reader,
 * and every test still passes except the one that asks for `aria-haspopup`.
 *
 * Losing the tooltip is fine: `aria-label` still names it, and a hover-tooltip
 * competing with a click-menu on one control was never the right pairing.
 */
function railTrigger(link: NavLink, current: boolean, accent: SidebarNavigationAccent) {
  return (
    <button type="button" aria-label={link.label} className={railClass(link, current, accent)}>
      <RailIcon link={link} current={current} accent={accent} />
      {/* Collapsed, a parent and a leaf are otherwise the same 36px square — you
          would have to click one to find out it has a submenu. The caret points
          where the flyout actually opens, so it rides the TRAILING EDGE at the
          icon's own centre line: the 36px row leaves an 8px gutter around the
          20px icon, and a corner-pinned caret sits diagonally INSIDE that box —
          it collided with the glyph on any icon that fills its lower-right (the
          users mark did). `right-0` is flush by box only; a chevron path is
          ~25% empty on each side of its viewBox, so the visible stroke still
          clears the icon. */}
      <ChevronRightIcon
        aria-hidden="true"
        className={cn("absolute top-1/2 right-0 size-2.5 -translate-y-1/2", TEXT_TRANSITION, current ? ICON_ACTIVE[accent] : ICON_IDLE)}
        strokeWidth={3}
      />
    </button>
  );
}

/** Icon-only rail row for a leaf. The label survives as the tooltip AND as the
 *  accessible name — a rail must never ship a nameless control. */
function RailRow({ link, ctx }: { link: NavLink; ctx: RowContext }) {
  const current = link === ctx.current;
  const railLink = useLinkElement(link.href);
  const className = railClass(link, current, ctx.accent);
  const icon = <RailIcon link={link} current={current} accent={ctx.accent} />;

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    ctx.onNavigate?.(link, event);
    link.onClick?.(event);
  };

  /* A disabled row is an inert `<span>` — the SAME answer `NavRow` gives when expanded. It did not
   * used to be: `railClass` appends `ROW_DISABLED` (`cursor-not-allowed opacity-50`) and nothing
   * else, so a `{ label, href, disabled: true }` row rendered a focusable, clickable,
   * Enter-activatable `<a href>` (or the app's router `<Link>`) announced as an ordinary link. One
   * nav gave two answers to "is this row usable", and which one you got depended on whether the
   * column happened to be collapsed. An `<a>` has no disabled state at all, which is why the fix is
   * to render a different element rather than to add an attribute. */
  const element = link.disabled ? (
    /* Shaped to match `NavRow`'s expanded branch exactly — same element, same one attribute — because
     * these two ARE one row at two widths and the defect was them disagreeing. The label rides an
     * `sr-only` span rather than `aria-label`: this row is icon-only, and a name set on a span with
     * no role is dropped by every screen reader, so the rail would go from wrongly-usable to
     * correctly-inert but nameless. (`link.label` is caller data, not authored copy.) */
    <span aria-disabled="true" className={className}>
      {icon}
      <span className="sr-only">{link.label}</span>
    </span>
  ) : (
    <LinkOrButton render={link.render ?? railLink} className={className} ariaCurrent={current} ariaLabel={link.label} onClick={handleClick}>
      {icon}
    </LinkOrButton>
  );

  return (
    <Tooltip content={link.label} side="right">
      {element}
    </Tooltip>
  );
}

/** Children of a collapsed parent become a flyout — reusing DropdownMenu rather
 *  than growing a second popup implementation inside this component. Nested rows
 *  map to nested submenus, so the rail reaches the same depth the column does.
 *
 *  `active` travels with them, because collapsed the flyout is the branch's ONLY
 *  visible form: without it the rail says "you are somewhere in Employee" and the
 *  menu that opens — the one place that could say WHICH row — says nothing, so the
 *  same tree loses its current mark purely by being collapsed. A branch row takes it
 *  from the trail (`active`, no `aria-current` — the destination is a level down). */
function toMenuItems(links: NavLink[], ctx: RowContext): DropdownMenuItem[] {
  return links.map((child) => {
    const nested = child.items ?? [];
    if (nested.length > 0) {
      return {
        label: child.label,
        leading: child.leading,
        active: child === ctx.current || ctx.trail.has(child),
        items: toMenuItems(nested, ctx),
      };
    }
    return {
      label: child.label,
      href: child.href,
      // The per-item element, forwarded — this row is the SAME `NavLink` the expanded column renders
      // through `link.render ?? navLink`, so collapsing the rail must not downgrade it to the
      // provider's link. `DropdownMenuActionItem.render` exists for exactly this hand-off.
      render: child.render,
      leading: child.leading,
      trailing: child.trailing,
      active: child === ctx.current,
      disabled: child.disabled,
      onClick: (event: React.MouseEvent<HTMLElement>) => {
        ctx.onNavigate?.(child, event);
        child.onClick?.(event);
      },
    };
  });
}

function RailNode({ link, ctx }: { link: NavLink; ctx: RowContext }) {
  const children = link.items ?? [];
  // A rail row stands in for its whole branch, so it lights up for any descendant.
  const current = link === ctx.current || ctx.trail.has(link);

  if (children.length > 0) {
    return <DropdownMenu trigger={railTrigger(link, current, ctx.accent)} items={toMenuItems(children, ctx)} side="right" align="start" />;
  }
  return <RailRow link={link} ctx={ctx} />;
}

function RailRows({ links, ctx }: { links: NavLink[]; ctx: RowContext }) {
  return (
    <ul className="flex flex-col items-center gap-0.5">
      {links.map((link) => (
        <li key={link.label}>
          <RailNode link={link} ctx={ctx} />
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ loading */

// Staggered widths so the placeholder reads as a menu rather than a stack of
// identical bars. The set lives in `src/lib/skeleton.ts` — shared with Table so
// every skeleton in the library pulses at the same rhythm.
function NavSkeleton({ collapsed }: { collapsed: boolean }) {
  return (
    <div aria-hidden="true" className={cn("flex flex-col py-2", collapsed ? "items-center gap-2" : "gap-2 px-2")}>
      {SKELETON_WIDTHS.map((width) => (
        <Skeleton key={width} className={cn("h-6", collapsed ? "w-6" : width)} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------- brand */

// The mark keeps its own box at both widths so the column's top-left anchor never moves when the
// nav collapses — the name is what leaves, not the logo's position.
const BRAND_ROW = "flex items-center gap-2 rounded-lg outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

function Brand({ brand, collapsed }: { brand: SidebarNavigationBrand; collapsed: boolean }) {
  const { logo, name, href, onClick } = brand;
  const interactive = href != null || onClick != null;
  const brandLink = useLinkElement(href);

  const content = (
    <>
      {/* Through the ONE slot wrapper, which deliberately does NOT `aria-hidden` the caller's node —
          a logo may well be an `<img alt>` or an inline `<svg role="img">` that carries the name. */}
      <Slot className="[&>svg]:size-8">{logo}</Slot>
      {/* Collapsed, the name is REMOVED, not hidden: `aria-hidden` on an ancestor is a one-way door,
          and `truncate` would just render a sliced wordmark — the defect this prop exists to fix. */}
      {!collapsed && name != null ? <span className="truncate text-md font-semibold text-primary">{name}</span> : null}
    </>
  );

  if (!interactive) {
    return <div className={cn(BRAND_ROW, collapsed && "justify-center")}>{content}</div>;
  }

  // The text is gone at 64px but the destination is not, so the NAME has to come from somewhere:
  // without this the rail's home control announces as a bare "link"/"button" (or as the logo's own
  // alt, if it happens to have one). Only while collapsed — expanded, the visible wordmark is the
  // better name and an override would just shout over it.
  const shared = {
    onClick,
    "aria-label": collapsed ? name : undefined,
    className: cn(BRAND_ROW, "cursor-pointer", collapsed && "justify-center"),
  };

  // An `<a>` with no `href` is NOT a link: it has no role, takes no focus, and answers no Enter key
  // — so a caller who passes only `onClick` (a router that intercepts navigation itself) gets the
  // element that is actually correct for a click target with no destination.
  return (
    <LinkOrButton render={brandLink} className={shared.className} ariaLabel={shared["aria-label"]} onClick={onClick}>
      {content}
    </LinkOrButton>
  );
}

/* --------------------------------------------------------------------- root */

/**
 * The app's primary navigation column — a data-driven tree of destinations with
 * one current row, optional titled groups, recursive nesting, hover-revealed row
 * actions, and an icon-rail collapsed mode.
 */
export function SidebarNavigation(props: SidebarNavigationProps) {
  const {
    items,
    activeHref,
    onNavigate,
    accent = "brand",
    guide = "line",
    brand,
    header,
    footerItems,
    footer,
    toggle = false,
    loading = false,
    labels,
    className,
  } = props;
  const ariaLabel = props["aria-label"] ?? "Main";
  const t = useLabels("sidebarNavigation", SIDEBAR_NAVIGATION_LABELS, labels);

  const sidebar = useSidebarContext();
  // An explicit prop always wins; otherwise inherit the provider; otherwise open.
  const collapsed = props.collapsed ?? sidebar?.collapsed ?? false;

  // The gutter is the CHILDREN's, never the `<nav>`'s. A scrollbar paints at the edge of the box
  // that scrolls, so a gutter on the root pushed the bar 16px inside the panel — and the overlay
  // bar this component now uses positions against its own Root, which has the same requirement.
  const pad = collapsed ? "px-3" : "px-4";

  // A ReactNode is never a function, so this discriminates cleanly. (A caller who passes a COMPONENT
  // by mistake gets it invoked rather than rendered — but React would not have rendered it either,
  // so there is no state here worth a dev-warn: AGENTS §4 forbids warnings that police a state the
  // type invented.)
  const slot = (value: SidebarNavigationSlot): React.ReactNode => (typeof value === "function" ? value({ collapsed }) : value);

  if (toggle && !sidebar) devWarn("<SidebarNavigation toggle> renders nothing outside a <SidebarProvider> — there is no state for it to flip.");

  // Footer rows compete for the current route exactly like the main list — a pinned
  // "Support" row is still a destination, and resolving only `items` would leave it
  // dark at `/support` while the longest-prefix rule silently picked something else.
  const { current, trail } = React.useMemo(
    () => resolveActive(footerItems && footerItems.length > 0 ? [...items, ...footerItems] : items, activeHref),
    [items, footerItems, activeHref]
  );
  const ctx = React.useMemo<RowContext>(() => ({ current, trail, accent, guide, onNavigate }), [current, trail, accent, guide, onNavigate]);

  const renderGroup = (group: NavGroup, key: React.Key) => (
    <li key={key}>
      {/* Collapsed, a subheading has no room and no rail equivalent — the cluster
          survives as a separator so the grouping still reads as a grouping. */}
      {collapsed ? (
        // `render={<hr />}` because a thematic break in a document flow IS an `<hr>` — and a `<div>`
        // would be the wrong element for it. `w-6` beats the component's `w-full` through
        // tailwind-merge, since `className` lands last.
        <Separator render={<hr />} className="mx-auto my-2 w-6" />
      ) : (
        <div className="px-2 pb-1">
          {/* Same token as an idle row icon (UUI's `text-quaternary`) — a subheading
              labels the cluster, it does not compete with the rows inside it. */}
          <p className="text-xs font-semibold text-fg-quaternary uppercase">{group.group}</p>
        </div>
      )}
      {collapsed ? <RailRows links={group.items} ctx={ctx} /> : <NavRows links={group.items} ctx={ctx} className="pb-5" />}
    </li>
  );

  return (
    <nav
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
      className={cn(
        "relative flex h-full flex-col bg-primary",
        // `shrink-0` because the width below is a DECLARED width, not a suggestion.
        // A sidebar is a flex child of the app shell, and the page beside it is a
        // flex item with the default `min-width: auto` — so one unbreakable token in
        // the page (a long path, a URL, a wide table) makes that sibling demand its
        // min-content width and quietly steals it from the nav. That reads as "the
        // menu got narrower when I opened a different page": rows shrink, labels
        // truncate earlier, and the column no longer matches the 280px design. The
        // nav must not pay for the page's content.
        "shrink-0",
        // The one animated dimension. Everything inside swaps structure at the same
        // moment (a rail row is a tooltip'd icon, not a squeezed row), so the width
        // carries the motion and the content lands where it settles.
        "transition-[width] duration-200 ease-out",
        // The seam against the page. Its sibling `HeaderNavigation` has always drawn one
        // (`DIVIDER`, there); this column drew none, so on a white page the nav and the content
        // were one undivided sheet. A `border-<side>` rather than a ring because this is ONE
        // structural edge between regions, not a box perimeter (`Drawer`'s `SIDE_EDGE` is the same
        // call). To drop it — a nav nested in a `<Drawer>`, which draws its own — pass
        // `className="border-r-0"`: tailwind-merge resolves both in the `border-w-r` group.
        "border-r border-secondary",
        // The EXPANDED width is the caller's to set — it is a function of THEIR labels, and
        // `className="w-60"` is the documented way to say so (layout only, merged via `cn()`).
        !collapsed && "w-70",
        className,
        // The COLLAPSED width is NOT, and that is why it is emitted AFTER `className` — the one
        // deliberate ordering asymmetry in this component. A rail is 36px of row plus the column's
        // own `px-3`; it is derived geometry, not a design number, and no reading of "make my
        // sidebar 240px wide" means "make the icon rail 240px wide". Emitted BEFORE `className` it
        // was silently clobbered: tailwind-merge resolves `w-16` and a caller's `w-60` in one group,
        // so an app that only ever talked about the EXPANDED column got a 240px rail with its icons
        // stranded in the middle of it — and `items-center` (still ours, still applied) is what made
        // that read as a layout bug rather than as the caller's own width coming back.
        collapsed && "w-16 items-center"
      )}
    >
      {brand != null ? (
        <div className={cn("shrink-0 overflow-hidden pt-5", header != null ? "pb-4" : "pb-2", pad, collapsed && "flex w-full justify-center")}>
          <Brand brand={brand} collapsed={collapsed} />
        </div>
      ) : null}

      {/* `overflow-hidden` while collapsed is containment, not styling: a caller node sized for a
          280px column would otherwise BLEED out over the page at 64px. It is now only the backstop
          — pass a FUNCTION to swap in rail-sized content (`header={({collapsed}) => …}`), and use
          `brand` for a logo, which knows how to drop its own wordmark. */}
      {header != null ? (
        <div className={cn("shrink-0 pb-2", brand == null && "pt-5", pad, collapsed && "flex w-full justify-center overflow-hidden")}>{slot(header)}</div>
      ) : null}

      {loading ? (
        <div className={cn("min-h-0 flex-1", pad)}>
          <NavSkeleton collapsed={collapsed} />
        </div>
      ) : (
        // The gutter is the VIEWPORT's, not this box's — that is what puts the bar on the panel's
        // edge instead of 16px inside it.
        <ScrollView className="min-h-0 flex-1" viewportClassName={cn("py-2", pad)}>
          <ul className={cn("flex flex-col", collapsed && "w-full items-center gap-0.5")}>
            {items.map((item, index) => {
              if (isNavSeparator(item)) {
                return (
                  <li key={`separator-${index}`} className={cn("w-full", collapsed ? "py-2" : "px-0.5 py-2")}>
                    <Separator render={<hr />} texture={item.texture ?? "line"} className={collapsed ? "mx-auto w-6" : "w-full"} />
                  </li>
                );
              }
              if (isNavGroup(item)) return renderGroup(item, `group-${index}`);
              return (
                <li key={item.label} className={collapsed ? undefined : "py-px"}>
                  {collapsed ? <RailNode link={item} ctx={ctx} /> : <NavRows links={[item]} ctx={ctx} />}
                </li>
              );
            })}
          </ul>
        </ScrollView>
      )}

      {footerItems != null && footerItems.length > 0 && !loading ? (
        // `max-h-[40%]` + its own scroll, because the two lists resolve their heights
        // BACKWARDS otherwise. `footerItems` is a bounded cluster (Support, Settings) and
        // asks for its full content height; the menu above is `min-h-0 flex-1`, which means
        // it will surrender ALL of its space rather than overflow. So an oversized pinned
        // cluster wins every pixel: at 50 rows the menu collapsed to a 16px scroll sliver
        // and the rows themselves ran ~1450px past the bottom of a 478px nav — visible in
        // any shell that doesn't clip, since the nav's own overflow is `visible`.
        // The cap makes it degrade the honest way round: the cluster keeps at most a
        // minority share and scrolls inside it, and the menu — the reason the column
        // exists — always keeps the rest. `min-h-0` so the cap can actually bite.
        <ScrollView className="max-h-[40%] min-h-0 shrink-0" viewportClassName={cn("pt-2", pad, collapsed && "flex w-full justify-center")}>
          {collapsed ? <RailRows links={footerItems} ctx={ctx} /> : <NavRows links={footerItems} ctx={ctx} />}
        </ScrollView>
      ) : null}

      {footer != null ? (
        <div className={cn("mt-auto shrink-0 py-4", pad, collapsed && "flex w-full justify-center overflow-hidden")}>{slot(footer)}</div>
      ) : null}

      {/* The built-in handle. A full-height hit strip on the trailing edge with a
          short visible grip — the affordance apps like Linear and shadcn use,
          because it sits exactly where you already point to resize a panel. */}
      {toggle && sidebar ? (
        <button
          type="button"
          aria-label={collapsed ? t.expand : t.collapse}
          aria-expanded={!collapsed}
          onClick={sidebar.toggle}
          className="group/handle absolute inset-y-0 right-0 z-20 flex w-3 cursor-pointer items-center justify-center outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <span
            aria-hidden="true"
            className="h-8 w-0.5 rounded-full bg-border-secondary transition-colors duration-100 ease-linear group-hover/handle:bg-brand-solid" /* rule-ok: a GRIP, not a rule — it separates no two contents, it marks a drag affordance, and it turns brand on hover */
          />
        </button>
      ) : null}
    </nav>
  );
}

SidebarNavigation.displayName = "SidebarNavigation";
