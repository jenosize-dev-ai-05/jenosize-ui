export { B as Button, a as ButtonProps, b as ButtonSize, c as ButtonVariant } from './Button-Bt7pzM4R.js';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { TooltipSide } from './tooltip.js';
import './color-CtSxc1Rh.js';
import './overflow-Df0h42Oi.js';
import '@base-ui/react/tooltip';

type ButtonUtilityVariant = "secondary" | "tertiary";
type ButtonUtilitySize = "xs" | "sm";
interface ButtonUtilityProps extends useRender.ComponentProps<"button"> {
    /** Visual intent (UUI ButtonUtility colors). @default "secondary" */
    variant?: ButtonUtilityVariant;
    /** Compact utility sizes only: `xs` (16px icon) · `sm` (20px icon). @default "sm" */
    size?: ButtonUtilitySize;
    /** The single icon shown inside the button. */
    icon?: React.ReactNode;
    /**
     * Tooltip title shown on hover/focus — doubles as the button's `aria-label`
     * (override with an explicit `aria-label`). Omit for no tooltip, but then an
     * `aria-label` is required.
     */
    tooltip?: string;
    /** Preferred tooltip placement. @default "top" */
    tooltipSide?: TooltipSide;
}
/**
 * Compact icon-only utility button (UUI ButtonUtility) — the dense affordance used
 * inside cards, tags, and pagination. Ships with a built-in dark tooltip that also
 * provides the accessible name.
 */
declare function ButtonUtility(props: ButtonUtilityProps): React.JSX.Element;

type CloseButtonSize = "xs" | "sm" | "md" | "lg";
type CloseButtonTheme = "light" | "dark";
interface CloseButtonProps extends useRender.ComponentProps<"button"> {
    /** Square dismiss sizes: xs 28px · sm 36px · md 40px · lg 44px. @default "sm" */
    size?: CloseButtonSize;
    /**
     * Surface treatment: `light` for normal surfaces (gray icon ladder), `dark`
     * for constant-dark surfaces like banners/scrims (white icon + white/20 wash).
     * @default "light"
     */
    theme?: CloseButtonTheme;
    /** Accessible name. @default "Close" */
    label?: string;
}
/**
 * Square icon-only dismiss button (UUI CloseButton) — the standard close
 * affordance for dialogs, banners, and slideouts. The X glyph is built in.
 */
declare function CloseButton(props: CloseButtonProps): React.ReactElement<unknown, string | React.JSXElementConstructor<any>>;

export { ButtonUtility, type ButtonUtilityProps, type ButtonUtilitySize, type ButtonUtilityVariant, CloseButton, type CloseButtonProps, type CloseButtonSize, type CloseButtonTheme };
