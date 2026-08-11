import * as React from 'react';
import { b as ButtonSize } from './Button-Bt7pzM4R.js';
import '@base-ui/react/use-render';
import './color-CtSxc1Rh.js';
import './overflow-Df0h42Oi.js';

type Theme = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";
interface ThemeContextValue {
    /** The chosen preference (may be "system"). */
    theme: Theme;
    /** The actually-applied theme ("system" resolved against the OS). */
    resolvedTheme: ResolvedTheme;
    /** What the OS currently prefers. */
    systemTheme: ResolvedTheme;
    /** Set the preference (persisted to localStorage). */
    setTheme: (theme: Theme) => void;
    /** Flip the *resolved* theme to the opposite explicit preference. */
    toggle: () => void;
}

interface ThemeProviderProps {
    /** Initial preference before any stored value is read. @default "system" */
    defaultTheme?: Theme;
    /** localStorage key. Keep in sync with <ThemeScript>. @default "jz-theme" */
    storageKey?: string;
    children?: React.ReactNode;
}
declare function ThemeProvider(props: ThemeProviderProps): React.JSX.Element;

/** Read the current theme + setters. Must be inside a <ThemeProvider>. */
declare function useTheme(): ThemeContextValue;

interface ThemeScriptOptions {
    /** localStorage key holding the preference. @default "jz-theme" */
    storageKey?: string;
    /** Preference when nothing is stored. @default "system" */
    defaultTheme?: Theme;
}
/**
 * A self-contained IIFE that resolves the theme and applies `.dark` +
 * `color-scheme` to <html> BEFORE first paint — eliminating the light/dark flash.
 * Inline it in the document <head> (see <ThemeScript>). No React, no deps.
 */
declare function buildThemeScript(options?: ThemeScriptOptions): string;

interface ThemeScriptProps extends ThemeScriptOptions {
    /** CSP nonce, if your app uses one. */
    nonce?: string;
}
/**
 * Hook-free, server-renderable no-flash script. Place it in the document <head>
 * (Next: in the server root layout) and add `suppressHydrationWarning` to <html>,
 * since this script mutates the class/style before React hydrates.
 */
declare function ThemeScript({ storageKey, defaultTheme, nonce }: ThemeScriptProps): React.JSX.Element;

interface ThemeToggleProps {
    /** Button size. @default "sm" */
    size?: ButtonSize;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
}
/**
 * An Untitled UI icon button that flips light/dark. Renders both icons and swaps
 * them with `dark:` utilities so the correct one shows before hydration (driven
 * by the .dark class the no-flash script sets).
 */
declare function ThemeToggle({ size, className }: ThemeToggleProps): React.JSX.Element;

export { type ResolvedTheme, type Theme, type ThemeContextValue, ThemeProvider, type ThemeProviderProps, ThemeScript, type ThemeScriptOptions, type ThemeScriptProps, ThemeToggle, type ThemeToggleProps, buildThemeScript, useTheme };
