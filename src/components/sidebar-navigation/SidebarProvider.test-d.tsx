/* TYPE-level test — no runtime assertions, no vitest run (its include glob is `*.test.tsx`, and this
 * file is `*.test-d.tsx`). It lives here so `pnpm typecheck` fails the moment the persistence
 * contract regresses: every `@ts-expect-error` below MUST error, and every other line MUST compile.
 *
 * What it pins:
 *  · `state` and `defaultCollapsed` are MUTUALLY EXCLUSIVE — two answers to "what does the rail
 *    start as", so the second would be silently dead (AGENTS §11, one state owner)
 *  · `SidebarState` is UNCONSTRUCTABLE outside `readSidebarState()`. That is what stops an app from
 *    naming the cookie twice — once where the server reads it, once where the client writes it — and
 *    having the two drift. Without the brand, `{ key, collapsed }` would satisfy the prop and the
 *    guarantee would be a comment.
 *  · the removed `storageKey` stays removed: it is the API that could only ever be applied after
 *    hydration, i.e. after the server's paint.
 */
import { SidebarProvider } from "./context";
import { readSidebarState, type SidebarState } from "./state";

const stored = readSidebarState("app-sidebar=true", { key: "app-sidebar" });

export function Probe() {
  return (
    <>
      {/* the persisted form — a value the server could equally have produced */}
      <SidebarProvider state={stored} collapseBelow="xl" />

      {/* the unpersisted form */}
      <SidebarProvider defaultCollapsed />

      {/* controlled, orthogonal to both */}
      <SidebarProvider collapsed onCollapsedChange={() => {}} />

      {/* @ts-expect-error — two starting values, one of them dead */}
      <SidebarProvider state={stored} defaultCollapsed />

      {/* @ts-expect-error — a hand-rolled state would let the key drift from the one read */}
      <SidebarProvider state={{ key: "app-sidebar", collapsed: true }} />

      {/* @ts-expect-error — `storageKey` is gone; localStorage cannot reach the server */}
      <SidebarProvider storageKey="app-sidebar" />
    </>
  );
}

/* Both source shapes are accepted: a raw header/`document.cookie` string, and any jar with `.get()`
 * (Next's `await cookies()`, Remix, Express) — so no framework is imported to parse `a=1; b=2`. */
export const fromString: SidebarState = readSidebarState(document.cookie, { key: "app-sidebar" });
export const fromJar: SidebarState = readSidebarState({ get: (name: string) => ({ value: name }) }, { key: "app-sidebar", defaultCollapsed: true });

// @ts-expect-error — a key is not optional: there is no house default, because the name is the app's.
export const noKey = readSidebarState(document.cookie, {});
