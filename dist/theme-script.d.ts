import * as react from 'react';

type Theme = "light" | "dark" | "system";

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
declare function ThemeScript({ storageKey, defaultTheme, nonce }: ThemeScriptProps): react.JSX.Element;

export { type Theme, ThemeScript, type ThemeScriptOptions, type ThemeScriptProps, buildThemeScript };
