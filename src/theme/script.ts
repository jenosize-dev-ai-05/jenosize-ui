import type { Theme } from "./types";

export interface ThemeScriptOptions {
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
export function buildThemeScript(options: ThemeScriptOptions = {}): string {
  const storageKey = JSON.stringify(options.storageKey ?? "jz-theme");
  const defaultTheme = JSON.stringify(options.defaultTheme ?? "system");
  // `t` is VALIDATED against the same three values `ThemeProvider.readStoredTheme` accepts.
  //
  // Without it the two disagreed, and the disagreement produced the exact flash this script
  // exists to prevent: a stale or foreign value on the storage key (`"Dark"`, `"auto"`, anything
  // another app wrote) made the script compute `r = "Dark"`, paint LIGHT, and set an invalid
  // `colorScheme` that the browser drops. The provider then rejected the same value, fell back,
  // resolved dark — and its `alreadyApplied` short-circuit could not help, because the empty
  // `colorScheme` no longer matched. Result: a visible light→dark flip AFTER first paint.
  return `(function(){try{var k=${storageKey},d=${defaultTheme};var t=localStorage.getItem(k);if(t!=="light"&&t!=="dark"&&t!=="system"){t=d;}var s=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=t==="system"?s:t;var e=document.documentElement;e.classList.toggle("dark",r==="dark");e.style.colorScheme=r;}catch(e){}})();`;
}
