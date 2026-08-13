export * from "../components/sidebar-navigation/SidebarNavigation";
/* The TYPE only. `readSidebarState` itself ships from `jenosize-ui/sidebar-state`, which carries no
 * client boundary — re-exporting the function here would put it behind one, and a server layout
 * could not call it. A type has no runtime, so it costs the server graph nothing. */
export type { SidebarState } from "../components/sidebar-navigation/state";
