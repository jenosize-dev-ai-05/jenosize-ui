/* The sidebar's cookie read — the SECOND entry that must stay renderable from a React Server
 * Component, and therefore the second one with no `"use client"` banner.
 *
 * It has to be reachable from a server layout, because that is the only place a cookie can be read
 * early enough to matter: the rail's collapsed mode is a different TREE, not a class, so unlike the
 * theme there is no pre-paint script that can correct the markup afterwards. Read it late and the
 * app ships a 240px→64px snap on every load for every returning visitor.
 *
 * Built by its own tsup config so it shares NO chunk with the client entries — `sidebar-navigation`
 * carries `createContext`, which React's `react-server` build does not export, and a shared chunk is
 * exactly how that would come back in through the side door. Nothing here is shared anyway: the
 * whole entry is a cookie parse.
 */
export { readSidebarState, type SidebarState, type ReadSidebarStateOptions } from "../components/sidebar-navigation/state";
export type { CookieSource } from "../lib/cookie";
