import * as React from 'react';
import { P as PanelDividers } from './panel-El4oI68p.js';
import { b as OverlayBackdrop, D as DialogFooter } from './shared-CxAedkiy.js';
import './rule-BqzaIwJy.js';

type DrawerSide = "left" | "right" | "top" | "bottom";
type DrawerSize = "sm" | "md" | "lg" | "fit";
/** Where a contained drawer renders. A ref is the usual form — the element does
 *  not exist on the first render, so passing it directly means passing `null`. */
type DrawerContainer = HTMLElement | React.RefObject<HTMLElement | null> | null;
/** A footer is a plain node, or a render-fn given a `close()` helper — the latter
 *  lets footer buttons dismiss the drawer in BOTH controlled and uncontrolled
 *  (`trigger`) modes without a close part. Shared verbatim with `Dialog`. */
type DrawerFooter = DialogFooter;
interface DrawerProps {
    /** Opens the drawer from your own element (e.g. a `<Button>`) and wires focus-return
     *  automatically. Use for simple, sync cases; omit and control `open` for async flows. */
    trigger?: React.ReactElement;
    /** Controlled open state. */
    open?: boolean;
    /** Uncontrolled initial open state. @default false */
    defaultOpen?: boolean;
    /** Fires whenever the drawer requests to open or close. */
    onOpenChange?: (open: boolean) => void;
    /** Viewport edge the panel is pinned to. Also sets the swipe-to-dismiss direction. @default "right" */
    side?: DrawerSide;
    /** Panel thickness along the axis it does NOT fill — width for `left`/`right`, height for
     *  `top`/`bottom`. `sm`/`md`/`lg` are 320/400/512px; **`fit` shrinks to the child instead**,
     *  for content that already declares its own size (e.g. a `<SidebarNavigation>`, which is `w-70`).
     *  `fit` needs a child that HAS an intrinsic size — text-only content collapses to its
     *  longest line. @default "md" */
    size?: DrawerSize;
    /**
     * The scrim behind the drawer. `scrim` (default) is the flat `bg-overlay` wash (gray-950 @ 50%) —
     * the page is dimmed and plainly out of play. `blur` is the ALTERNATIVE, not an addition: a LIGHTER
     * 20% wash ＋ a 6px backdrop blur, so the page is frosted rather than curtained — layout still
     * legible, content not. The 20% is not decoration: with no wash the panel's own fill stops
     * contrasting with its surroundings (light, measured: 3.74:1 → 1.00:1). Both numbers, and the seven
     * combinations they were chosen from, are in `src/components/overlay/backdrop.ts`.
     * @default "scrim"
     */
    backdrop?: OverlayBackdrop;
    /** Render the top-right close icon button. @default true */
    showClose?: boolean;
    /**
     * Full-bleed rule between the header and body, and the body and footer — in the library-wide
     * texture vocabulary (`line` · `dot` · `dashed`), with `"none"` naming the off state. All three
     * draw the same token; the texture changes the ink, never the colour. See `docs/rule-policy.md`.
     * @default "line"
     */
    dividers?: PanelDividers;
    /** Keep the portal mounted (hidden) while closed, preserving body state instead of unmounting. @default false */
    keepMounted?: boolean;
    /** Allow closing via backdrop click, swipe, `Esc`, and the Android back gesture. The close icon,
     *  the footer's `close()`, the trigger, and the app driving `open` itself still close when
     *  `false` — see {@link EXPLICIT_CLOSE}. @default true */
    dismissible?: boolean;
    /**
     * Render inside this element instead of the viewport — a drawer over one panel
     * of a dashboard rather than over the page. The container must establish a
     * positioning context (`relative`) and clip its own overflow; the panel, scrim,
     * and swipe layer all become `absolute` within it.
     *
     * A contained drawer traps focus but does NOT make the rest of the page inert or
     * lock body scroll: it is one region's overlay, so the surrounding app stays live.
     */
    container?: DrawerContainer;
    /** Title text (wired to `aria-labelledby`). Provide this or `aria-label`. */
    title?: React.ReactNode;
    /** Supporting description (wired to `aria-describedby`). */
    description?: React.ReactNode;
    /** Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics. */
    leading?: React.ReactNode;
    /** Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show. */
    trailing?: React.ReactNode;
    /** Action row; a render-fn receives a `close()` helper. */
    footer?: DrawerFooter;
    /** Accessible name when no `title` is rendered. */
    "aria-label"?: string;
    /** Layout/spacing overrides for the panel only (merged via `cn()`). Cannot recolor the surface or scrim. */
    className?: string;
    /** Main content — rendered in the scrollable body (auto scroll-fade). */
    children?: React.ReactNode;
}
/**
 * Edge-anchored modal panel — the side-docked counterpart to `Dialog`, for
 * navigation, filters, and detail views that should keep the page in frame.
 */
declare function Drawer(props: DrawerProps): React.JSX.Element;
declare namespace Drawer {
    var displayName: string;
}

export { Drawer, type DrawerContainer, type DrawerFooter, type DrawerProps, type DrawerSide, type DrawerSize };
