import { R as RuleTexture } from './rule-BqzaIwJy.js';
import { DropdownMenuItem } from './dropdown-menu.js';
import * as React from 'react';

/** How a row's `href` is compared against the nav's `activeHref`. */
type NavMatch = "exact" | "prefix";
/**
 * When a row's `action` is visible. `hover` keeps the row quiet until you point
 * at it (UUI's recipe, and the default); `always` pins the control down for a
 * nav whose actions are the point — a "+" per section you are meant to see
 * without hunting, or a touch surface where there is no hover at all.
 */
type NavActionReveal = "hover" | "always";
/**
 * The interactive control at a row's trailing edge — a "+" that creates
 * something in that section, or a "⋯" that opens a row menu. Revealed on hover
 * by default; `reveal: "always"` pins it down.
 *
 * Distinct from `trailing`, which is display-only (a count chip, a status dot).
 * This one is interactive, so it renders as a SIBLING of the row rather than
 * inside it: a `<button>` nested in an `<a>` is invalid HTML and the browser
 * silently drops one of the two activations.
 */
interface NavRowAction {
    /** Accessible name and tooltip. Required — an icon-only control must be named. */
    label: string;
    /** The glyph. Sized by the action itself; the caller supplies a bare icon. */
    icon: React.ReactNode;
    /** Fires on press. Ignored when `items` is set — the menu owns the press. */
    onClick?: (event: React.MouseEvent<HTMLElement>) => void;
    /** Turns the action into a `DropdownMenu` trigger instead of a plain button. */
    items?: readonly DropdownMenuItem[];
    /**
     * Whether the control waits for a hover. `always` never fades it out — the
     * focus / open-menu escapes below become inert rather than wrong.
     * @default "hover"
     */
    reveal?: NavActionReveal;
}
/** One navigation row. With `items` it becomes a disclosure (expanded) or a
 *  flyout menu (collapsed) instead of a plain link. */
interface NavLink {
    /** Row text. Also the accessible name, and the tooltip label when collapsed. */
    label: string;
    /** Destination. Renders the row as an `<a>`; omit it for a pure `onClick` row. */
    href?: string;
    /**
     * `prefix` (the default) also matches deeper routes, so a `/employee` row stays
     * current at `/employee/create`. Use `exact` for a row that must NOT own its
     * descendants — typically because a sibling row already covers them.
     * @default "prefix"
     */
    match?: NavMatch;
    /** Leading node — an icon, an `<Indicator>`, an `<Avatar size="xxs">`. The caller owns its size and a11y. */
    leading?: React.ReactNode;
    /** Trailing node — a count is `<Badge seamless shape="pill" size="sm">N</Badge>`, which inherits the
     *  row's color. That is the same chip a tab strip uses (UUI ships one badge for both): the row label
     *  is `text-sm`, so a `size="md"` chip would sit a text step too large and 2px too tall in the line. */
    trailing?: React.ReactNode;
    /** Hover-revealed interactive control at the row's trailing edge. */
    action?: NavRowAction;
    /** Renders inert: no link, no focus, faded. */
    disabled?: boolean;
    /** Fires in addition to the nav's `onNavigate`. */
    onClick?: (event: React.MouseEvent<HTMLElement>) => void;
    /**
     * Render the row as THIS element instead — the router escape hatch
     * (`render={<Link href="/members" />}`), per the house `useRender` doctrine (AGENTS §4). Wins
     * over {@link NavLink.href}, and over the app-wide `link` on `<JenosizeUIProvider>`, which is
     * the same escape hatch declared once for every row instead of per row.
     *
     * Same shape and same name as `BreadcrumbItem.render`, deliberately: a caller who learned it on
     * one nav surface must not have to learn a second spelling on another.
     */
    render?: React.ReactElement;
    /** Layout/spacing overrides for this row only (merged via `cn()`). */
    className?: string;
    /** Nested rows. Recursive — a child may own children of its own. */
    items?: NavLink[];
    /** Start this section expanded, even when it holds no current row. @default false */
    defaultOpen?: boolean;
}
/** A horizontal rule between clusters. */
interface NavSeparator {
    separator: true;
    /**
     * How the break is drawn — the library-wide texture vocabulary, the same one
     * `<Separator>` and a panel's `dividers` take. `line` is the solid hairline;
     * `dot` and `dashed` are the same rule and the same token laying down less
     * ink, so a nav can mark a major seam and a minor one without introducing a
     * second colour. Texture, never colour. See `docs/rule-policy.md`.
     * @default "line"
     */
    texture?: RuleTexture;
}
/** A titled cluster of rows, rendered under an uppercase subheading. */
interface NavGroup {
    /** The subheading. */
    group: React.ReactNode;
    /** Rows in this cluster. */
    items: NavLink[];
}
type NavItem = NavSeparator | NavGroup | NavLink;

export type { NavActionReveal as N, NavGroup as a, NavItem as b, NavLink as c, NavMatch as d, NavRowAction as e, NavSeparator as f };
