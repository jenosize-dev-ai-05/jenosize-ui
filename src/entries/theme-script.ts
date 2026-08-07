/* The no-flash theme script — the ONE entry that must stay renderable from a React Server
 * Component, and therefore the one entry with no `"use client"` banner.
 *
 * `ThemeScript` is already hook-free (it returns a `<script>` with a string), but it used to be
 * reachable only through `jenosize-ui` or `jenosize-ui/theme`, and both of those chunks carry
 * `ThemeProvider` — a module-scope `createContext`, which React's `react-server` build does not
 * export. So importing it in a server root layout threw at IMPORT time, and the one thing that has
 * to be in the server-rendered `<head>` (it must run before first paint, or there is no point) was
 * the one thing a server component could not render. Both install docs asserted it was server-safe.
 *
 * Built by its own tsup config so it shares NO chunk with the client entries: a shared chunk is
 * exactly how `createContext` would come back in through the side door.
 */
export { ThemeScript, type ThemeScriptProps } from "../theme/ThemeScript";
export { buildThemeScript, type ThemeScriptOptions } from "../theme/script";
export type { Theme } from "../theme/types";
