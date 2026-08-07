import * as React from 'react';
import { b as NavItem, c as NavLink } from './nav-Bla0o_-1.js';
export { N as NavActionReveal, a as NavGroup, d as NavMatch, e as NavRowAction, f as NavSeparator, g as NavSeparatorVariant } from './nav-Bla0o_-1.js';
import './dropdown-menu.js';

interface SidebarContextValue {
    /** Whether the sidebar is showing its icon rail. */
    collapsed: boolean;
    /** Set the state directly. Persists when the provider has a `storageKey`. */
    setCollapsed: (collapsed: boolean) => void;
    /** Flip the state. Persists when the provider has a `storageKey`. */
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
interface SidebarProviderProps {
    /** Controlled collapse state. Omit to let the provider own it. */
    collapsed?: boolean;
    /** Uncontrolled initial state, used when nothing is stored. @default false */
    defaultCollapsed?: boolean;
    /** Fires on every change, including the responsive and keyboard ones. */
    onCollapsedChange?: (collapsed: boolean) => void;
    /** `localStorage` key to remember the user's choice across reloads. Omit for no persistence. */
    storageKey?: string;
    /** Bind ⌘B (⌃B off macOS) to the toggle. @default true */
    shortcut?: boolean;
    /** Collapse automatically below this viewport width. Omit to never auto-collapse. */
    collapseBelow?: SidebarBreakpoint;
    children?: React.ReactNode;
}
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
    /** Pinned above the rows — a logo, a search `<Input>`. */
    header?: React.ReactNode;
    /** Rows pinned at the bottom, above `footer` — Support, Settings. Same recipe as `items`. */
    footerItems?: NavLink[];
    /** Pinned below everything — an `<AvatarLabelGroup>` account card, a plan chip. */
    footer?: React.ReactNode;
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

export { NavItem, NavLink, type SidebarBreakpoint, type SidebarContextValue, SidebarNavigation, type SidebarNavigationAccent, type SidebarNavigationGuide, type SidebarNavigationProps, SidebarProvider, type SidebarProviderProps, SidebarTrigger, type SidebarTriggerProps, useSidebar };
