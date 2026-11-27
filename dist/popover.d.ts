import * as React from 'react';
import { a as PopoverAnchor, c as PopoverSide, P as PopoverAlign, d as PopoverSize, b as PopoverFooter } from './shared-CGf2D8ZX.js';
import { e as PanelPadding, P as PanelDividers } from './panel-CUGm_Mxy.js';
import '@base-ui/react/popover';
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
    /**
     * What to position against when there is no `trigger` — an element, a ref, a getter, or a virtual
     * `{ getBoundingClientRect }` element (how you anchor to a text range rather than a control).
     *
     * **A trigger-less popover REQUIRES this**, and that is not a style preference: with neither, Base
     * UI has no rect to measure, parks the positioner at the viewport origin and paints it at
     * `opacity: 0`. The surface opens, takes focus, and is invisible — so the control that opened it
     * reads as doing nothing at all. Ignored when `trigger` is set, which already anchors itself.
     */
    anchor?: PopoverAnchor;
    /** Side of the trigger to place the surface on. Flips automatically on collision. @default "bottom" */
    side?: PopoverSide;
    /** Alignment along that side. @default "center" */
    align?: PopoverAlign;
    /** Gap between the trigger and the surface, in px. @default 8 */
    sideOffset?: number;
    /** Extra shift along the alignment axis, in px. @default 0 */
    alignOffset?: number;
    /**
     * How the surface is BOUNDED — width and height together, because a listbox and a content panel
     * disagree about both.
     *
     * `sm` 16rem · `md` 20rem · `lg` 24rem wide, each capped at `min(--available-height, 24rem)` tall,
     * with overflow scrolling in the body. That is the listbox-shaped surface: a column of rows.
     *
     * **`panel` is content-shaped instead** — no house cap on either axis, bounded only by the real
     * viewport space Base UI measures (`--available-width` / `--available-height`). The surface is
     * `w-max`, so it hugs its content. Take it for a surface that is a PANEL rather than a list — a
     * calendar, a colour picker, anything whose own rows decide its size; the 24rem height cap would
     * otherwise make the body scroll, which clips a calendar's last week and moves a slider's track
     * mid-drag. Usually paired with `padding="none"` when the child pads its own rows.
     * @default "md"
     */
    size?: PopoverSize;
    /**
     * The body gutter — the same `PanelChrome` scale `Card`, `Dialog` and `Drawer` take.
     *
     * **`"none"` is what makes a full-bleed child possible AT ALL inside a popover.** The body is a
     * real scroll container (`scrollBody`, whose viewport carries inline `overflow: scroll`), so no
     * descendant can bleed past the gutter: a `-mx-4` row grows `scrollWidth` and loses its left half
     * past the scroll origin, and an outsetting `after:-inset-x-4` is clipped by the same box. Both
     * hacks are mechanically impossible here — so a panel whose rows must run edge to edge takes the
     * gutter away instead and pads its own rows (`<ColorPicker>` is built that way). `"none"` also
     * zeroes the divider bleed and the footer gutter, which is what gives a `dividers` seam no
     * overhang.
     *
     * It does NOT zero the close button's inset, so pair it with `showClose` only deliberately — the
     * ✕ lands in the corner and a dev warning says so.
     * @default "md"
     */
    padding?: PanelPadding;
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
    /**
     * Whether the surface TAKES focus when it opens — and gives it back when it closes.
     *
     * On (the default) is what a popover with a field or a button in it needs: focus lands inside, `Tab`
     * walks the body, and closing returns focus to the trigger. Turn it **off** for a surface that
     * annotates something the user is still working in — a formatting strip over a text selection, a
     * suggestion list under a caret. There, focus moving is not a nicety that is lost, it is the feature
     * breaking: a contenteditable collapses its selection when it blurs, and a list the user filters by
     * TYPING cannot take the keyboard from what they are typing into.
     *
     * It governs both ends deliberately. Skipping only the initial focus would leave the close returning
     * focus to a trigger the user never left — yanking the caret out of the surface they are actually
     * in, which is the same yank `NO_RETURN_FOCUS` exists to prevent for outside presses.
     *
     * A surface that does not take focus is only reachable by keyboard through whatever opened it, so it
     * owes its own key handling (↑/↓/Enter/Esc) and an `aria-activedescendant` on the element that DOES
     * hold focus. @default true
     */
    autoFocus?: boolean;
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

export { Popover, PopoverAlign, PopoverAnchor, PopoverFooter, type PopoverProps, PopoverSide, PopoverSize };
