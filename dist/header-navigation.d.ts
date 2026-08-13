import * as React from 'react';
import { c as NavLink } from './nav-CKKqjBs6.js';
import { P as PanelDividers } from './panel-El4oI68p.js';
import { H as HeaderNavigationLabels } from './labels-DPrh0se9.js';
import './rule-BqzaIwJy.js';
import './dropdown-menu.js';

/** How the second tier renders when the current item has children. */
type HeaderNavigationSecondary = "buttons" | "tabs" | "none";
/** Where the primary nav sits between the logo and the actions. */
type HeaderNavigationAlign = "start" | "center";
/** What happens below `lg`, where a row of nav chips cannot fit. */
type HeaderNavigationMobile = "sheet" | "none";
interface HeaderNavigationProps {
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
declare function HeaderNavigation(props: HeaderNavigationProps): React.JSX.Element;
declare namespace HeaderNavigation {
    var displayName: string;
}

export { HeaderNavigation, type HeaderNavigationAlign, type HeaderNavigationMobile, type HeaderNavigationProps, type HeaderNavigationSecondary };
