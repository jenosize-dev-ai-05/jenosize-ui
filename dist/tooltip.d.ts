import { Tooltip as Tooltip$1 } from '@base-ui/react/tooltip';
import * as React from 'react';
import { T as TooltipTone } from './tooltip-surface-Dmvb8v5K.js';

interface TooltipProviderProps {
    /** Grouped open delay (ms) shared by tooltips in this region. @default 300 */
    delay?: number;
    /** Grouped close delay (ms) shared by tooltips in this region. */
    closeDelay?: number;
    /** Window (ms) during which moving to an adjacent trigger opens it instantly. */
    timeout?: number;
    /** Region whose tooltips share the grouped open delay. */
    children?: React.ReactNode;
}
declare function TooltipProvider(props: TooltipProviderProps): React.JSX.Element;
declare namespace TooltipProvider {
    var displayName: string;
}

type TooltipSide = "top" | "right" | "bottom" | "left";
type TooltipAlign = "start" | "center" | "end";
/** Two steps, no `sm` — see `SIZE` below for why the ladder stops here. */
type TooltipSize = "md" | "lg";
interface TooltipProps {
    /** The tooltip message — the primary line. Text-only by convention. */
    content: React.ReactNode;
    /** Optional supporting second line under `content` — the two-line tooltip. Text-only. */
    description?: React.ReactNode;
    /** The element the tooltip attaches to — a **single** focusable React element (button, link, …). */
    children: React.ReactElement;
    /**
     * Box scale. `md` is the compact default every call site gets; `lg` adds 2px of padding on
     * each axis for a tooltip that carries real weight (a long `description`, a primary
     * affordance). Padding only — the text is `text-xs` at both. There is no `sm`.
     * @default "md"
     */
    size?: TooltipSize;
    /**
     * How the tooltip relates to the page. **Both members are correct in both themes** — the light/dark
     * split lives in the tokens, so this is not a theme switch.
     *
     * - `surface` — a raised panel, the same recipe as the library's other floating readouts
     *   (`Progress`'s value bubble, the drag ghost, an elevated `Card`).
     * - `inverse` — the always-dark chip. Reach for it over an image, a video frame, or a
     *   `bg-primary-solid` stage, where a raised light panel competes with the content.
     *
     * @default "surface"
     */
    tone?: TooltipTone;
    /** Preferred placement; auto-flips on collision. @default "top" */
    side?: TooltipSide;
    /** Cross-axis alignment against the trigger (with `side` → UUI's 8 placements). @default "center" */
    align?: TooltipAlign;
    /** Render the pointer arrow toward the trigger. @default false */
    showArrow?: boolean;
    /** Boundary the popup must stay inside when avoiding collisions. Defaults to the viewport. */
    collisionBoundary?: Tooltip$1.Positioner.Props["collisionBoundary"];
    /** Extra space (px) kept between the popup and the collision boundary's edge. */
    collisionPadding?: Tooltip$1.Positioner.Props["collisionPadding"];
    /** Per-trigger hover/focus open delay (ms). Defaults to 300 (or the `Tooltip.Provider` group). */
    delay?: number;
    /** Per-trigger close delay (ms) before the tooltip hides after the pointer leaves. */
    closeDelay?: number;
    /** Uncontrolled initial open state. @default false */
    defaultOpen?: boolean;
    /** Controlled open state. */
    open?: boolean;
    /** Fires when the open state changes. */
    onOpenChange?: (open: boolean, event: Event) => void;
    /** When `true`, the tooltip never opens (e.g. a disabled trigger). @default false */
    disabled?: boolean;
    /** Layout/spacing only (e.g. `max-w-*`), merged onto the popup surface. Never restyles it. */
    className?: string;
}
declare function Tooltip(props: TooltipProps): React.JSX.Element;
declare namespace Tooltip {
    var displayName: string;
}
/** `<Tooltip content=… >{trigger}</Tooltip>` — plus `Tooltip.Provider` for an app-level grouped delay. */
declare const TooltipExport: typeof Tooltip & {
    Provider: typeof TooltipProvider;
};

export { TooltipExport as Tooltip, type TooltipAlign, type TooltipProps, type TooltipProviderProps, type TooltipSide, type TooltipSize, TooltipTone };
