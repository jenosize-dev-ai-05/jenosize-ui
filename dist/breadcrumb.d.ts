import * as React from 'react';
import { a as BreadcrumbLabels } from './labels-C992bt7G.js';

/** Emphasis: `text` is the bare trail (current crumb in brand); `button` gives every
 *  crumb a hover chip and paints the current one as a filled chip. */
type BreadcrumbVariant = "text" | "button";
/** The glyph between crumbs. */
type BreadcrumbDivider = "chevron" | "slash";
interface BreadcrumbItem {
    /** Crumb text. Omit for an icon-only crumb (a home glyph) — then `ariaLabel` is required. */
    label?: React.ReactNode;
    /** Accessible name for the crumb. **Required** for an icon-only crumb (no `label`), and the
     *  escape hatch when the composed name reads poorly: slot content is announced (it is real
     *  information — see `docs/slot-policy.md`), so `label="Members"` + an `8` chip says
     *  "Members 8". Wins over the composed content whenever it is set. */
    ariaLabel?: string;
    /** Leading node — a home icon, a workspace logo, an `<Avatar size="xxs">`. The caller owns
     *  its size and its a11y semantics; a bare `<svg>` auto-sizes to 20px and takes the resting
     *  icon tint, one step lighter than the label. */
    leading?: React.ReactNode;
    /** Trailing node — a count `<Badge seamless shape="pill" size="sm">`, a status `<Indicator>`. */
    trailing?: React.ReactNode;
    /** Navigate here: renders the crumb as an `<a>`. Ignored on the last (current) crumb. */
    href?: string;
    /** Click handler. Fires alongside `href` (the analytics case), like `ToastActionConfig`. */
    onClick?: (event: React.MouseEvent<HTMLElement>) => void;
    /** Render the crumb as THIS element instead — the router escape hatch
     *  (`render={<Link to="/settings" />}`), per the house `useRender` doctrine (AGENTS §4).
     *  Wins over {@link href}. Ignored on the last (current) crumb. */
    render?: React.ReactElement;
    /** Layout/spacing overrides for THIS crumb only, merged via `cn()`. Never restyles internals. */
    className?: string;
}
interface BreadcrumbProps {
    /** The trail, root first. The last entry is the current page. */
    items: readonly BreadcrumbItem[];
    /** Emphasis of the crumbs. @default "text" */
    variant?: BreadcrumbVariant;
    /** Glyph between crumbs. @default "chevron" */
    divider?: BreadcrumbDivider;
    /** Rule above and below the trail (Untitled UI's "text with line"). @default false */
    bordered?: boolean;
    /** Collapse a long trail: keep the first `maxItems - 2` crumbs, a "…" standing in for the rest,
     *  and the current crumb. So `maxItems={3}` renders `Home … Team` and `maxItems={4}` renders
     *  `Home Settings … Team`. Clicking the "…" expands the trail in place. Must be at least 3;
     *  omit for no collapsing. */
    maxItems?: number;
    /** Accessible name for the `<nav>` landmark. @default "Breadcrumb" */
    "aria-label"?: string;
    /** Override the component's own copy — the "…" trigger's name. Merges under
     *  `<JenosizeUIProvider labels={{ breadcrumb }}>`; see `docs/i18n-policy.md`. */
    labels?: BreadcrumbLabels;
    /** Layout/spacing overrides for the root `<nav>` (margin, width), merged via `cn()` — the ONE
     *  class hook, like every other flat control. Per-crumb layout is the item's own `className`. */
    className?: string;
}
declare function Breadcrumb(props: BreadcrumbProps): React.JSX.Element | null;
declare namespace Breadcrumb {
    var displayName: string;
}

export { Breadcrumb, type BreadcrumbDivider, type BreadcrumbItem, type BreadcrumbProps, type BreadcrumbVariant };
