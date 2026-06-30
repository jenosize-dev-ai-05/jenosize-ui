import { buildThemeScript, type ThemeScriptOptions } from "./script";

export interface ThemeScriptProps extends ThemeScriptOptions {
  /** CSP nonce, if your app uses one. */
  nonce?: string;
}

/**
 * Hook-free, server-renderable no-flash script. Place it in the document <head>
 * (Next: in the server root layout) and add `suppressHydrationWarning` to <html>,
 * since this script mutates the class/style before React hydrates.
 */
export function ThemeScript({ storageKey, defaultTheme, nonce }: ThemeScriptProps) {
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: buildThemeScript({ storageKey, defaultTheme }) }} />;
}
