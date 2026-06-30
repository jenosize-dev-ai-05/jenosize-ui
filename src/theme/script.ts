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
  return `(function(){try{var k=${storageKey},d=${defaultTheme};var t=localStorage.getItem(k)||d;var s=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=t==="system"?s:t;var e=document.documentElement;e.classList.toggle("dark",r==="dark");e.style.colorScheme=r;}catch(e){}})();`;
}
