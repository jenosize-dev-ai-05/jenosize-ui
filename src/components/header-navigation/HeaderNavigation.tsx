import * as React from "react";

import { cn } from "../../lib/cn";
import { useLabels } from "../../lib/labels";
import { LinkOrButton, useLinkElement, useLinkResolver } from "../../lib/link";
import { linkMatches, resolveActive, type NavLink } from "../../lib/nav";
import { type PanelDividers } from "../../lib/panel";
import { ruleEdge } from "../../lib/rule";
import { Slot } from "../../lib/slot";
import { ButtonUtility } from "../button/ButtonUtility";
import { Drawer } from "../drawer/Drawer";
import { MenuIcon } from "../icons/core";
import { SidebarNavigation } from "../sidebar-navigation/SidebarNavigation";
import { Tabs, type TabItem } from "../tabs/Tabs";

import { HEADER_NAVIGATION_LABELS, type HeaderNavigationLabels } from "./labels";

/* -------------------------------------------------------------------------- */
/*  HeaderNavigation — the app's primary navigation BAR.                       */
/*                                                                             */
/*  The horizontal sibling of `SidebarNavigation`, sharing that component's     */
/*  data model and its active-row solver (`src/lib/nav.ts`) — one tree, two     */
/*  layouts. Flat and data-driven: pass `items` and the whole bar renders,      */
/*  including the second tier and the mobile sheet.                            */
/*                                                                             */
/*  It composes rather than reimplements. The mobile sheet is a `<Drawer>`      */
/*  holding a `<SidebarNavigation>` of the same items — exactly what the        */
/*  reference does (`base-components/mobile-header.tsx` is a bar plus a modal   */
/*  whose open state is local to that subtree), so this component owns NO open  */
/*  state and exposes no `open`/`onOpenChange`: Drawer's `trigger` idiom has it */
/*  already. `mobile="none"` hands the small-screen nav to the app.            */
/*                                                                             */
/*  What it deliberately does NOT do: desktop flyout menus. A top-level item's  */
/*  `items` feed the SECOND TIER and the mobile sheet, matching the reference —  */
/*  a desktop dropdown nav exists only in UUI's PRO tier, i.e. as a screenshot  */
/*  we would be guessing from.                                                 */
/* -------------------------------------------------------------------------- */

/** How the second tier renders when the current item has children. */
export type HeaderNavigationSecondary = "buttons" | "tabs" | "none";

/** Where the primary nav sits between the logo and the actions. */
export type HeaderNavigationAlign = "start" | "center";

/** What happens below `lg`, where a row of nav chips cannot fit. */
export type HeaderNavigationMobile = "sheet" | "none";

export interface HeaderNavigationProps {
  /** The primary destinations, in bar order. An item's `items` become the second tier while
   *  that item is current, and its nested list inside the mobile sheet. */
  items: NavLink[];
  /**
   * The app's current route. Matching is prefix-by-default and LONGEST-MATCH-WINS through the
   * shared solver in `src/lib/nav.ts`, so `/settings` stays current at `/settings/billing` and
   * a row can opt out with `match: "exact"`.
   */
  activeHref?: string;
  /** Fires when any row is activated — either tier, and inside the mobile sheet — before the
   *  row's own `onClick`. */
  onNavigate?: (item: NavLink, event: React.MouseEvent<HTMLElement>) => void;
  /** The brand mark at the leading edge. A node: the caller owns its size. */
  logo?: React.ReactNode;
  /** Wraps `logo` in a named home link. Omit for a decorative mark. */
  logoHref?: string;
  /** The trailing edge of tier 1 — compose `ButtonUtility` / `DropdownMenu` / `Avatar`. There is
   *  no default action set: a library that invents Search + Settings + Notifications is guessing
   *  at an app's chrome. */
  actions?: React.ReactNode;
  /**
   * How the second tier renders. `buttons` is the chip row (the reference's default), `tabs` an
   * underline `<Tabs>` strip, `none` suppresses the tier even when the current item has children.
   *
   * Prefer `buttons`: these rows are LINKS to routes, and `role="tablist"` claims to control panel
   * visibility that a router actually owns. `tabs` exists because the reference ships it and the
   * look is sometimes what a design calls for.
   * @default "buttons"
   */
  secondary?: HeaderNavigationSecondary;
  /** Override the derived second tier. Without it the tier is the current top-level item's own
   *  `items` — pass this when the sub-nav comes from elsewhere (a route loader). */
  subItems?: NavLink[];
  /** The trailing edge of tier 2 — typically a search `<Input size="sm">`. */
  secondaryActions?: React.ReactNode;
  /** Where the primary nav sits. `center` shares the free space either side of it (the
   *  reference's `centered`); `start` packs it beside the logo. @default "start" */
  align?: HeaderNavigationAlign;
  /**
   * The rules the bar draws — its bottom seam against the page, and the seam between tier 1 and a
   * `secondary` tier. The library-wide texture vocabulary (`src/lib/rule.ts`), with `"none"` naming
   * the off state: drop it when the header sits on a coloured hero that supplies its own edge.
   *
   * A union rather than the boolean this shipped as, for the same reason `dividers` is one on
   * Card/Dialog/Drawer/Popover: `true` and `"line"` would be two spellings of one answer (AGENTS §4).
   * Named `dividers` — plural, and the same word every other band seam in the library uses — because
   * it governs both rules, and a caller moving between components must not have to guess.
   * @default "line"
   */
  dividers?: PanelDividers;
  /**
   * Pin the bar to the top of the nearest scrollable ancestor (usually the document) at `z-20`.
   * When a `secondary="tabs"` strip is also showing, it is handed tier 1's height through
   * `--tabs-sticky-top` so the two dock as a stack instead of on top of each other.
   * @default false
   */
  sticky?: boolean;
  /** Below `lg`, either render the built-in `<Drawer>` sheet of the same items (`sheet`) or
   *  nothing (`none`), leaving the small-screen nav to the app. @default "sheet" */
  mobile?: HeaderNavigationMobile;
  /** Accessible name for the primary `<nav>` landmark. @default "Main" */
  "aria-label"?: string;
  /** Override the component's own copy — the mobile trigger and the brand lockup's name. Merges
   *  under `<JenosizeUIProvider labels={{ headerNavigation }}>`; see `docs/i18n-policy.md`. */
  labels?: HeaderNavigationLabels;
  /** Layout/spacing overrides for the `<header>` only (merged via `cn()`) — the ONE class hook.
   *  Never restyles rows. */
  className?: string;
}

/* -------------------------------------------------------------------------- */
/*  Chrome.                                                                    */
/*                                                                             */
/*  Tier 1 is `h-16` — the reference's height, and one step above our tallest   */
/*  bar control (`lg` is h-11), so a `size="md"` action sits inside it with air. */
/*  Tier 2 repeats that height for `buttons`, and collapses to the strip's own  */
/*  height for `tabs`, which brings its own baseline.                          */
/* -------------------------------------------------------------------------- */

const HEADER_BASE = "w-full bg-primary";
const TIER = "flex w-full items-center gap-4 px-4 md:px-6";
const TIER_1 = cn(TIER, "h-16");
const TIER_2 = cn(TIER, "h-16");
const TIER_2_TABS = "w-full px-4 md:px-6";

// `z-20` matches the playground's own topbar and sits deliberately ABOVE the `z-4` a pinned
// `Tabs` strip takes: an app's chrome must always win against content pinning inside it.
const STICKY = "sticky top-0 z-20";

// The nav row. `SidebarNavigation`'s row recipe re-proportioned for a bar: same `rounded-lg`,
// same `text-sm`, horizontal padding instead of a full-width box. The current row takes the
// house BRAND accent rather than the reference's neutral gray fill, for the same reason the
// sidebar does — a 1-step gray move is nearly invisible in dark mode.
const ROW_BASE =
  "flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm whitespace-nowrap " +
  "outline-focus-ring transition-colors duration-100 ease-linear select-none " +
  "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2";

const ROW_IDLE = "font-medium text-secondary hover:bg-ghost-hover hover:text-secondary_hover";
const ROW_CURRENT = "bg-brand-primary font-semibold text-brand-secondary hover:bg-utility-brand-100";
const ROW_DISABLED = "cursor-not-allowed opacity-50";

// DIRECT-CHILD cap, so a bare `<svg>` auto-sizes while a composed node (an `<Indicator>`, an
// `<Avatar>`) keeps the size its caller gave it. Same doctrine as Tabs' `TAB_SLOT_ICON`.
const ROW_SLOT = "[&>svg]:size-5";

/** One row, in either tier. An `<a>` when it has an `href`, a `<button>` otherwise. */
function NavRow({
  link,
  current,
  onNavigate,
}: {
  link: NavLink;
  current: boolean;
  onNavigate?: (item: NavLink, event: React.MouseEvent<HTMLElement>) => void;
}) {
  const className = cn(ROW_BASE, current ? ROW_CURRENT : ROW_IDLE, link.disabled && ROW_DISABLED, link.className);
  const navLink = useLinkElement(link.href);

  const onClick = (event: React.MouseEvent<HTMLElement>) => {
    if (link.disabled) {
      event.preventDefault();
      return;
    }
    onNavigate?.(link, event);
    link.onClick?.(event);
  };

  const content = (
    <>
      {link.leading != null ? <Slot className={ROW_SLOT}>{link.leading}</Slot> : null}
      <span className="truncate">{link.label}</span>
      {link.trailing != null ? <Slot className={ROW_SLOT}>{link.trailing}</Slot> : null}
    </>
  );

  // `aria-current="page"` is the semantic mark, not the fill — and it can appear at most once
  // per page because the solver returns exactly one `current` row.
  //
  // A DISABLED row stays a real `<button disabled>` and never takes the link form: an `<a>` has no
  // disabled state, so a router link would still be clickable and would still navigate.
  if (link.disabled) {
    return (
      <button type="button" disabled aria-current={current ? "page" : undefined} onClick={onClick} className={className}>
        {content}
      </button>
    );
  }

  return (
    <LinkOrButton render={link.render ?? navLink} className={className} ariaCurrent={current} onClick={onClick}>
      {content}
    </LinkOrButton>
  );
}

/** A row of chips — tier 1, and tier 2 under `secondary="buttons"`. */
function NavRowList({
  links,
  activeHref,
  currentHref,
  onNavigate,
  ariaLabel,
  className,
}: {
  links: NavLink[];
  activeHref: string | undefined;
  /** The href the solver picked, so exactly one row can light up. */
  currentHref: string | null;
  onNavigate?: (item: NavLink, event: React.MouseEvent<HTMLElement>) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <nav aria-label={ariaLabel} className={className}>
      {/* A bar cannot wrap — that would change the header's height under the app — so a nav wider
          than its space scrolls instead. `min-w-0` on the host is what lets it: without it the
          flex item is floored at its `whitespace-nowrap` content and the row escapes sideways. */}
      <ul className="scrollbar-none flex items-center gap-0.5 overflow-x-auto">
        {links.map((link) => (
          <li key={link.label}>
            <NavRow
              link={link}
              // Current when this row IS the solver's pick, or when the route falls under it —
              // the second case keeps a tier-1 parent lit while its own second tier shows the
              // deeper row that actually matched.
              current={link.href != null && (link.href === currentHref || (activeHref != null && linkMatches(activeHref, link)))}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function HeaderNavigation(props: HeaderNavigationProps) {
  const {
    items,
    activeHref,
    onNavigate,
    logo,
    logoHref,
    actions,
    secondary = "buttons",
    subItems,
    secondaryActions,
    align = "start",
    dividers = "line",
    sticky = false,
    mobile = "sheet",
    labels,
    className,
  } = props;
  const ariaLabel = props["aria-label"] ?? "Main";
  const t = useLabels("headerNavigation", HEADER_NAVIGATION_LABELS, labels);
  // The brand lockup is the ninth `href` site AGENTS §4 names, and it was still a bare anchor.
  const brandLink = useLinkElement(logoHref);

  const { current, trail } = resolveActive(items, activeHref);

  // The top-level item the route belongs to: the solver's pick when it IS top-level, else
  // whichever top-level row sits on its trail. That row owns the second tier.
  const activeTop = current && items.includes(current) ? current : (items.find((item) => trail.has(item)) ?? null);

  const tier2 = subItems ?? activeTop?.items ?? [];
  const showTier2 = secondary !== "none" && tier2.length > 0;

  // The second tier's landmark takes its name from the DATA (the parent it belongs to), so a page
  // with two nav landmarks announces "Main" and "Settings" rather than two identical "Main"s.
  const tier2Label = subItems ? "Secondary" : (activeTop?.label ?? "Secondary");

  const currentHref = current?.href ?? null;

  /* Tier 2 as tabs is still NAVIGATION, so every row goes through the one link layer exactly as the
   * `buttons` tier does — `link.render` first (the more specific statement), then the app-wide
   * provider `link`, then a plain `<a href>`. A row with no destination stays a `<button>`.
   *
   * This tier used to have no element channel at all: `TabItem` carried neither `href` nor `render`,
   * so it navigated with `globalThis.location.assign(link.href)` from `onValueChange`. That was a
   * full document load the provider could not reach, with no ⌘-click, no middle-click and no
   * `aria-current` — and because the list sets `activateOnFocus`, arrow-keying the strip fired the
   * navigation on the FIRST KEYPRESS, so the tier could not be traversed by keyboard. */
  const resolveTabLink = useLinkResolver();
  const tabItems: TabItem[] = tier2.map((link) => {
    /* A DISABLED row keeps Base UI's own `<button disabled>`: an `<a>` has no disabled state at all,
     * and the ARIA tabs pattern wants it focusable-but-inert, which a native disabled button is not
     * — Base UI handles that distinction, so the one thing we must not do is hand it an anchor. */
    const element = link.disabled ? undefined : (link.render ?? resolveTabLink(link.href) ?? <button type="button" />);
    return {
      value: link.href ?? link.label,
      label: link.label,
      leading: link.leading,
      trailing: link.trailing,
      disabled: link.disabled,
      render:
        element == null
          ? undefined
          : React.cloneElement(element as React.ReactElement<Record<string, unknown>>, {
              /* `aria-selected` says which tab is SHOWING; only `aria-current` says "this is the page
               * you are on". A route-backed strip owes both, and colour alone says neither. */
              "aria-current": link.href != null && link.href === currentHref ? "page" : undefined,
              /* The REAL event, from the element the user actually pressed. `onValueChange` hands
               * back a native `Event`, which is why the old call site faked a
               * `{} as React.MouseEvent` — so a caller following the documented interception
               * pattern got `TypeError: event.preventDefault is not a function`. And nothing here
               * needs to re-check `defaultPrevented`: the navigation IS the anchor's default action,
               * so `preventDefault()` stops it by definition. */
              onClick: (event: React.MouseEvent<HTMLElement>) => {
                onNavigate?.(link, event);
                link.onClick?.(event);
              },
            }),
    };
  });
  const activeTabValue = tabItems.find((tab) => tab.value === currentHref)?.value;

  return (
    <header
      className={cn(
        HEADER_BASE,
        ruleEdge(dividers, "bottom"),
        sticky && STICKY,
        // Tier 1's height, handed to a pinned `Tabs` strip so it docks BELOW the bar instead of at
        // the viewport's top edge. Set here because only the header knows its own height — which
        // is the whole reason that var exists rather than a prop.
        sticky && showTier2 && secondary === "tabs" && "[--tabs-sticky-top:4rem]",
        className
      )}
    >
      <div className={TIER_1}>
        {mobile === "sheet" ? (
          // Below `lg` the chip row cannot fit, so the same items go into a sheet. Drawer owns the
          // open state through its `trigger`; this component adds none of its own.
          <div className="lg:hidden">
            <Drawer
              side="left"
              size="sm"
              aria-label={ariaLabel}
              // `tooltip` doubles as the trigger's `aria-label`, which an icon-only control must have.
              trigger={<ButtonUtility variant="tertiary" size="sm" icon={<MenuIcon />} tooltip={t.openNavigation} tooltipSide="bottom" />}
            >
              <SidebarNavigation items={items} activeHref={activeHref} onNavigate={onNavigate} aria-label={ariaLabel} />
            </Drawer>
          </div>
        ) : null}

        {logo != null ? (
          <div className={cn("flex shrink-0 items-center", align === "center" && "flex-1")}>
            {/* Through the ONE link layer, like SidebarNavigation's `Brand` — never a hand-written
                `<a href>`. This is a NAVIGATION site, so in a client-routed app a bare anchor is a
                full document load: clicking the wordmark would re-download the bundle and reset the
                shell, which is exactly what the provider exists to prevent. `LinkOrButton` also
                keeps the "no destination ⇒ no link" invariant, so a header with `logo` but no
                `logoHref` still renders no interactive element at all. */}
            {logoHref ? (
              <LinkOrButton
                render={brandLink}
                ariaLabel={t.homepage}
                className="flex items-center rounded-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {logo}
              </LinkOrButton>
            ) : (
              logo
            )}
          </div>
        ) : null}

        <NavRowList
          links={items}
          activeHref={activeHref}
          currentHref={currentHref}
          onNavigate={onNavigate}
          ariaLabel={ariaLabel}
          // Desktop-only: below `lg` these rows live in the sheet.
          className={cn("hidden min-w-0 lg:block", align === "center" && "lg:flex lg:justify-center")}
        />

        {actions != null ? (
          <div className={cn("flex shrink-0 items-center gap-2", align === "center" ? "flex-1 justify-end" : "ml-auto")}>{actions}</div>
        ) : align === "center" ? (
          // Keeps a centered nav centred when there are no actions to balance the logo.
          <div className="flex-1" />
        ) : null}
      </div>

      {showTier2 ? (
        secondary === "tabs" ? (
          <div className={TIER_2_TABS}>
            {/* Strip-only mode (no `content`): the "panels" are ROUTES, so the strip is a
                controlled view of `activeHref` and the navigation stays the caller's. */}
            {/* No `onValueChange`: each tab is its own link now, so activation is the element's
                default action and the strip's `value` is a pure function of the route. That is also
                what fixes the keyboard — with a controlled `value`, arrow-key focus moves WITHOUT
                moving the selection, which is correct for navigation: "you are here" must not change
                until you have actually arrived. */}
            <Tabs aria-label={tier2Label} size="sm" sticky={sticky} items={tabItems} value={activeTabValue} className="w-full" />
          </div>
        ) : (
          <div className={cn(TIER_2, ruleEdge(dividers, "top"))}>
            <NavRowList
              links={tier2}
              activeHref={activeHref}
              currentHref={currentHref}
              onNavigate={onNavigate}
              ariaLabel={tier2Label}
              className="hidden min-w-0 lg:block"
            />
            {secondaryActions != null ? <div className="ml-auto hidden shrink-0 items-center gap-2 lg:flex">{secondaryActions}</div> : null}
          </div>
        )
      ) : null}
    </header>
  );
}

HeaderNavigation.displayName = "HeaderNavigation";
