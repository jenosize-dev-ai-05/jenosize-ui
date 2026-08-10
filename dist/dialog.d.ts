import * as React from 'react';
import { a as DialogSize, D as DialogFooter } from './shared-BNXAdgh2.js';
import { P as PanelDividers } from './panel-El4oI68p.js';
import './rule-BqzaIwJy.js';

interface AlertDialogProps {
    /** Opens the dialog from your own element (e.g. a `<Button>`) and wires focus-return
     *  automatically. Use for simple, sync cases; omit and control `open` for async flows. */
    trigger?: React.ReactElement;
    /** Controlled open state. */
    open?: boolean;
    /** Uncontrolled initial open state. @default false */
    defaultOpen?: boolean;
    /** Fires whenever the dialog requests to open or close. */
    onOpenChange?: (open: boolean) => void;
    /** Max width of the popup surface. @default "md" */
    size?: DialogSize;
    /** Render the top-right close icon button. @default false */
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
    /** Title text (wired to `aria-labelledby`). Provide this or `aria-label`. */
    title?: React.ReactNode;
    /** Supporting description (wired to `aria-describedby`). */
    description?: React.ReactNode;
    /** Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics. */
    leading?: React.ReactNode;
    /** Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show. */
    trailing?: React.ReactNode;
    /** Right-aligned action row; a render-fn receives a `close()` helper. */
    footer?: DialogFooter;
    /** Accessible name when no `title` is rendered. */
    "aria-label"?: string;
    /** Layout/spacing overrides for the popup only (merged via `cn()`). Cannot recolor the surface or scrim. */
    className?: string;
    /** Main content — rendered in the scrollable body (auto scroll-fade). */
    children?: React.ReactNode;
}
declare function AlertDialog(props: AlertDialogProps): React.JSX.Element;
declare namespace AlertDialog {
    var displayName: string;
}

interface DialogProps {
    /** Opens the dialog from your own element (e.g. a `<Button>`) and wires focus-return
     *  automatically. Use for simple, sync cases; omit and control `open` for async flows. */
    trigger?: React.ReactElement;
    /** Controlled open state. */
    open?: boolean;
    /** Uncontrolled initial open state. @default false */
    defaultOpen?: boolean;
    /** Fires whenever the dialog requests to open or close. */
    onOpenChange?: (open: boolean) => void;
    /** Max width of the popup surface. @default "md" */
    size?: DialogSize;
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
    /** Allow closing via backdrop click and `Esc`. The close icon and footer still close when `false`. @default true */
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
    footer?: DialogFooter;
    /** Accessible name when no `title` is rendered. */
    "aria-label"?: string;
    /** Layout/spacing overrides for the popup only (merged via `cn()`). Cannot recolor the surface or scrim. */
    className?: string;
    /** Main content — rendered in the scrollable body (auto scroll-fade). */
    children?: React.ReactNode;
}
declare function Dialog(props: DialogProps): React.JSX.Element;
declare namespace Dialog {
    var displayName: string;
}

export { AlertDialog, type AlertDialogProps, Dialog, DialogFooter, type DialogProps, DialogSize };
