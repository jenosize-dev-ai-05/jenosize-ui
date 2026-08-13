/* Cross-entry type interop, checked against the BUILT declarations — not the sources.
 *
 * WHY THIS FILE EXISTS. `pnpm typecheck` resolves every import to `src/`, so a type shared by two
 * public subpaths is always the SAME type in-repo. Consumers do not get that: tsup emits one `.d.ts`
 * per entry and INLINES a non-exported type into each, so the two copies only interoperate if they
 * are structurally identical.
 *
 * That is not theoretical. `SidebarState` shipped for an hour with a `declare const BRAND: unique
 * symbol` brand, and TypeScript treats two `unique symbol` declarations as different types — so the
 * value returned by `jenosize-ui/sidebar-state` was NOT assignable to the `state` prop declared in
 * `jenosize-ui/sidebar-navigation`. The one call the API prescribes, broken for every consumer, with
 * every gate in the repo green.
 *
 * Run by `pnpm dist-types:check` (FULL only — it reads `dist/`). Imports are relative dist paths on
 * purpose: that is what makes tsc read the emitted `.d.ts` files rather than `src/`.
 */
import { SidebarProvider } from "../../dist/sidebar-navigation";
import { readSidebarState, type SidebarState } from "../../dist/sidebar-state";

/* 1. The prescribed call: a value from one entry, a prop from another. */
const fromCookieString: SidebarState = readSidebarState(document.cookie, { key: "app-sidebar" });
const fromJar: SidebarState = readSidebarState({ get: () => ({ value: "true" }) }, { key: "app-sidebar", defaultCollapsed: true });

export const Prescribed = () => (
  <>
    <SidebarProvider state={fromCookieString} collapseBelow="xl" />
    <SidebarProvider state={fromJar} />
  </>
);

/* 2. The brand still bites across the boundary — a hand-rolled state cannot let the cookie name
 *    drift from the one that was read. If this stops erroring, the marker has been lost. */
// @ts-expect-error — not a `SidebarState`: the brand is missing.
export const HandRolled = () => <SidebarProvider state={{ key: "app-sidebar", collapsed: true }} />;

/* 3. The two starting values stay mutually exclusive in the SHIPPED type, not just in source. */
// @ts-expect-error — `state` excludes `defaultCollapsed`.
export const BothStarts = () => <SidebarProvider state={fromCookieString} defaultCollapsed />;

/* 4. The removed API stays removed for consumers. */
// @ts-expect-error — `storageKey` is gone; `localStorage` cannot reach a server.
export const Removed = () => <SidebarProvider storageKey="app-sidebar" />;
