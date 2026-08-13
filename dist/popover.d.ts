import * as React from 'react';
import { b as PopoverSide, P as PopoverAlign, c as PopoverSize, a as PopoverFooter } from './shared-BYXJPnsN.js';
import { P as PanelDividers } from './panel-El4oI68p.js';
import './rule-BqzaIwJy.js';

interface PopoverProps {
    /** Opens the popover from your own element (e.g. a `<Button>`) and wires focus-return
     *  automatically. Use for simple, sync cases; omit and control `open` for async flows. */
    trigger?: React.ReactElement;
    /** Controlled open state. */
    open?: boolean;
    /** Uncontrolled initial open state. @default false */
    defaultOpen?: boolean;
    /** Fires whenever the popover requests to open or close. */
    onOpenChange?: (open: boolean) => void;
    /** Side of the trigger to place the surface on. Flips automatically on collision. @default "bottom" */
    side?: PopoverSide;
    /** Alignment along that side. @default "center" */
    align?: PopoverAlign;
    /** Gap between the trigger and the surface, in px. @default 8 */
    sideOffset?: number;
    /** Extra shift along the alignment axis, in px. @default 0 */
    alignOffset?: number;
    /** Max width of the surface: `sm` 16rem · `md` 20rem · `lg` 24rem. @default "md" */
    size?: PopoverSize;
    /** Render the top-right close icon button. A popover already dismisses on outside-press
     *  and Esc and sits beside its trigger, so this is off unless you ask for it. @default false */
    showClose?: boolean;
    /**
     * Full-bleed rule between the header and body, and the body and footer — in the library-wide
     * texture vocabulary (`line` · `dot` · `dashed`), with `"none"` naming the off state. All three
     * draw the same token; the texture changes the ink, never the colour. See `docs/rule-policy.md`.
     * @default "none"
     */
    dividers?: PanelDividers;
    /** Enter a modal state when open — scrim-free focus trap plus scroll lock, so `Tab` stays
     *  inside. Off by default: non-modal is what lets a footer or a preset rail be reachable
     *  without a trap, and it is the structural difference from `Dialog`. @default false */
    modal?: boolean;
    /** Keep the portal mounted (hidden) while closed, preserving body state instead of unmounting. @default false */
    keepMounted?: boolean;
    /** Allow closing via outside-press and `Esc`. The close icon and footer still close when `false`. @default true */
    dismissible?: boolean;
    /** Title text (wired to `aria-labelledby`). Provide this or `aria-label`. */
    title?: React.ReactNode;
    /** Supporting description (wired to `aria-describedby`). */
    description?: React.ReactNode;
    /** Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics. */
    leading?: React.ReactNode;
    /** Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show. */
    trailing?: React.ReactNode;
    /** Right-aligned action row; a render-fn receives a `close()` helper. */
    footer?: PopoverFooter;
    /** Accessible name when no `title` is rendered. */
    "aria-label"?: string;
    /** Layout/spacing overrides for the surface only (merged via `cn()`). Cannot recolor it. */
    className?: string;
    /** Main content — rendered in the scrollable body (auto scroll-fade). */
    children?: React.ReactNode;
}
declare function Popover(props: PopoverProps): React.JSX.Element;
declare namespace Popover {
    var displayName: string;
}

export { Popover, PopoverAlign, PopoverFooter, type PopoverProps, PopoverSide, PopoverSize };
