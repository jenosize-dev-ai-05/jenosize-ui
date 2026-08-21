/**
 * Anywhere a cookie can be read from.
 *
 * - a **string** — `document.cookie` in the browser, or a raw `Cookie:` request header on a server;
 * - a **jar** — Next's `await cookies()`, or any object exposing `.get(name)`. The return is typed
 *   loosely (`{ value?: string }`) because every framework spells the rest of that record
 *   differently and we only ever want the value.
 */
type CookieSource = string | {
    get(name: string): {
        value?: string;
    } | undefined;
};

/**
 * The rail's persisted state, as read on the server (or before the first client render).
 *
 * **Produced by {@link readSidebarState} and nothing else, and that is the point.** The key travels
 * INSIDE the value, so the name the server reads and the name the client writes back cannot drift
 * apart — a hand-written `{ key, collapsed }` is a type error, so there is no second place to spell
 * `"app-sidebar"` and get it wrong.
 */
interface SidebarState {
    /** The cookie name this was read from, and the one the provider writes back to. */
    readonly key: string;
    /** Whether the rail should render as the icon rail. */
    readonly collapsed: boolean;
    /**
     * Brand. Never present at runtime, never written by a caller.
     *
     * A STRING key, not the `declare const BRAND: unique symbol` this shipped as for an hour, because
     * that brand does not survive the package boundary: tsup emits one `.d.ts` per entry, each with
     * its OWN `unique symbol` declaration, and TypeScript treats two of those as different types. So
     * the `SidebarState` returned by `jenosize-ui/sidebar-state` was not assignable to the `state` prop
     * declared in `jenosize-ui/sidebar-navigation` — the one call this whole design prescribes, broken
     * for every consumer and invisible in-repo, where `pnpm typecheck` resolves both from this file.
     * A structural marker is identical in both copies. It buys slightly less (a caller CAN type this
     * key out) in exchange for working at all, and typing it out is sabotage rather than a slip.
     */
    readonly "~jenosize.sidebarState": true;
}
interface ReadSidebarStateOptions {
    /** Cookie name to keep the choice under. One string, used for both the read and every later write. */
    key: string;
    /** What to render when nothing is stored yet — a first-ever visitor. @default false */
    defaultCollapsed?: boolean;
}
/**
 * Read the rail's collapse state from a cookie, for `<SidebarProvider state={…}>`.
 *
 * Server-rendered app — read it where the HTML is produced, so the first byte is already right:
 *
 * ```tsx
 * // app/(admin)/layout.tsx — a server component
 * import { cookies } from "next/headers";
 * import { readSidebarState } from "jenosize-ui/sidebar-state";
 *
 * const sidebar = readSidebarState(await cookies(), { key: "app-sidebar" });
 * return <SidebarProvider state={sidebar}>{children}</SidebarProvider>;
 * ```
 *
 * Client-only app (Vite, CRA) — the same call, synchronously, off `document.cookie`. There is no
 * server HTML to disagree with, and reading during render rather than in an effect means the rail
 * never paints wide and snaps:
 *
 * ```tsx
 * <SidebarProvider state={readSidebarState(document.cookie, { key: "app-sidebar" })}>
 * ```
 *
 * Note for a framework with a router cache (Next's included): the value is captured when the layout
 * renders. In-session toggles are client state and stay correct; a cached RSC payload only matters
 * across a full reload, which re-runs this.
 */
declare function readSidebarState(source: CookieSource, options: ReadSidebarStateOptions): SidebarState;

export { type CookieSource, type ReadSidebarStateOptions, type SidebarState, readSidebarState };
