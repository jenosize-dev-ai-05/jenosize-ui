import * as React from 'react';
import { b as NavItem, c as NavLink } from './nav-CKKqjBs6.js';
export { N as NavActionReveal, a as NavGroup, d as NavMatch, e as NavRowAction, f as NavSeparator } from './nav-CKKqjBs6.js';
import { m as SidebarNavigationLabels } from './labels-CXcnT2wJ.js';
import './rule-BqzaIwJy.js';
import './dropdown-menu.js';
import './panel-CUGm_Mxy.js';

/**
 * The rail's persisted state, as read on the server (or before the first client render).
 *
 * **Produced by {@link readSidebarState} and nothing else, and that is the point.** The key travels
 * INSIDE the value, so the name the server reads and the name the client writes back cannot drift
 * apart — a hand-written `{ key, collapsed }` is a type error, so there is no second place to spell
 * `"app-sidebar"` and get it wrong.
 */
interface SidebarState {
    /** The cookie name this was read from, and the one the provider writes back to. */
    readonly key: string;
    /** Whether the rail should render as the icon rail. */
    readonly collapsed: boolean;
    /**
     * Brand. Never present at runtime, never written by a caller.
     *
     * A STRING key, not the `declare const BRAND: unique symbol` this shipped as for an hour, because
     * that brand does not survive the package boundary: tsup emits one `.d.ts` per entry, each with
     * its OWN `unique symbol` declaration, and TypeScript treats two of those as different types. So
     * the `SidebarState` returned by `jenosize-ui/sidebar-state` was not assignable to the `state` prop
     * declared in `jenosize-ui/sidebar-navigation` — the one call this whole design prescribes, broken
     * for every consumer and invisible in-repo, where `pnpm typecheck` resolves both from this file.
     * A structural marker is identical in both copies. It buys slightly less (a caller CAN type this
     * key out) in exchange for working at all, and typing it out is sabotage rather than a slip.
     */
    readonly "~jenosize.sidebarState": true;
}

interface SidebarContextValue {
    /** Whether the sidebar is showing its icon rail. */
    collapsed: boolean;
    /** Set the state directly. Persists when the provider was given a `state`. */
    setCollapsed: (collapsed: boolean) => void;
    /** Flip the state. Persists when the provider was given a `state`. */
    toggle: () => void;
}
/**
 * Read and drive the sidebar's collapse state from anywhere inside a
 * `<SidebarProvider>` — a header hamburger, a command palette, a keyboard hook.
 *
 * Throws outside a provider: a silent `collapsed: false` fallback would make a
 * misplaced trigger look wired up while doing nothing.
 */
declare function useSidebar(): SidebarContextValue;
/** Viewport width under which the sidebar collapses itself. Tailwind's own steps. */
type SidebarBreakpoint = "sm" | "md" | "lg" | "xl";
type SidebarPersistence = {
    /**
     * The remembered choice, from `readSidebarState()` — **the only way to persist the rail, and
     * the only thing that gives a server-rendered app a correct first paint.**
     *
     * ```tsx
     * import { readSidebarState } from "jenosize-ui/sidebar-state";
     *
     * // server component — the cookie is readable where the HTML is made
     * <SidebarProvider state={readSidebarState(await cookies(), { key: "app-sidebar" })}>
     *
     * // client-only app — same call, synchronously, before the first render
     * <SidebarProvider state={readSidebarState(document.cookie, { key: "app-sidebar" })}>
     * ```
     *
     * It is a cookie and not `localStorage` because a server cannot read `localStorage`: a
     * preference kept there can only be applied AFTER hydration, i.e. after the browser has
     * already painted a rail the user did not ask for. The key travels inside this value, so the
     * provider writes back to the same name it was read from — there is no second place to spell
     * it.
     */
    state: SidebarState;
    defaultCollapsed?: never;
} | {
    state?: never;
    /** Where an UNPERSISTED rail starts. To remember the choice, pass `state` instead. @default false */
    defaultCollapsed?: boolean;
};
type SidebarProviderProps = SidebarPersistence & {
    /** Controlled collapse state — the app owns it entirely. Omit to let the provider own it. */
    collapsed?: boolean;
    /** Fires on every change, including the responsive and keyboard ones. */
    onCollapsedChange?: (collapsed: boolean) => void;
    /** Bind ⌘B (⌃B off macOS) to the toggle. @default true */
    shortcut?: boolean;
    /**
     * Collapse automatically below this viewport width. Omit to never auto-collapse.
     *
     * **Client-only, and the ONE thing here that a cookie cannot fix.** A server cannot measure a
     * viewport, so between this breakpoint and the next one up, a visitor whose stored choice is
     * "expanded" still sees the rail corrected just after hydration. A width cookie does not help —
     * it is stale on a first visit and on every new device. Everything ABOVE the breakpoint is exact,
     * because that is where `state` decides.
     *
     * **Composes with `state`.** While the viewport is narrower than the breakpoint this wins: there
     * is no room for a full rail, whatever was chosen on a desktop. Above it the rule has no opinion
     * at all, so the stored choice stands — and crossing back UP hands back exactly what the narrow
     * viewport took (the rail it collapsed), never more: a rail the user chose themself is left
     * collapsed, because that is their preference rather than a leftover.
     */
    collapseBelow?: SidebarBreakpoint;
    children?: React.ReactNode;
};
/**
 * Owns collapse state for every `<SidebarNavigation>` and `<SidebarTrigger>` beneath it,
 * with optional persistence, a ⌘B shortcut, and responsive auto-collapse.
 */
declare function SidebarProvider(props: SidebarProviderProps): React.JSX.Element;
declare namespace SidebarProvider {
    var displayName: string;
}
interface SidebarTriggerProps {
    /** Layout/spacing overrides (merged via `cn()`). */
    className?: string;
}
/**
 * The external collapse toggle — drop it in a page header, a toolbar, anywhere
 * inside the provider. The glyph does not rotate or swap: it is a state
 * indicator, and a control that redraws itself on press reads as two controls.
 */
declare function SidebarTrigger({ className }: SidebarTriggerProps): React.JSX.Element;
declare namespace SidebarTrigger {
    var displayName: string;
}

/** How the current row is coloured. */
type SidebarNavigationAccent = "brand" | "neutral";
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
type SidebarNavigationGuide = "line" | "dot" | "none";
/**
 * The identity lockup pinned at the very top of the column.
 *
 * It exists because `header` could not do this job. `header` is an opaque caller node, and at 64px
 * the rail simply CLIPS it — a "AJT CRM & Loyalty" wordmark came out sliced mid-word. A brand is the
 * one top-of-column thing whose collapse behaviour is not a matter of taste: the mark survives, the
 * name goes. So the component owns it, and `header` goes back to being what every demo already used
 * it for — the search field under the logo, exactly UUI's own stacking order.
 */
interface SidebarNavigationBrand {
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
type SidebarNavigationSlot = React.ReactNode | ((state: {
    collapsed: boolean;
}) => React.ReactNode);
interface SidebarNavigationProps {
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
/**
 * The app's primary navigation column — a data-driven tree of destinations with
 * one current row, optional titled groups, recursive nesting, hover-revealed row
 * actions, and an icon-rail collapsed mode.
 */
declare function SidebarNavigation(props: SidebarNavigationProps): React.JSX.Element;
declare namespace SidebarNavigation {
    var displayName: string;
}

export { NavItem, NavLink, type SidebarBreakpoint, type SidebarContextValue, SidebarNavigation, type SidebarNavigationAccent, type SidebarNavigationBrand, type SidebarNavigationGuide, type SidebarNavigationProps, type SidebarNavigationSlot, SidebarProvider, type SidebarProviderProps, type SidebarState, SidebarTrigger, type SidebarTriggerProps, useSidebar };
