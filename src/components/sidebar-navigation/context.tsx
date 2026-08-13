// NOTE: this module uses React hooks/context. The library ships as a single tsup
// bundle, so a per-file "use client" directive here would be a no-op (and warn).
// Consumers mount <SidebarProvider> inside their own client boundary — same rule
// as <ThemeProvider>, see docs/install.md.
import * as React from "react";

import { cn } from "../../lib/cn";
import { writeCookie } from "../../lib/cookie";
import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";
import { ButtonUtility } from "../button/ButtonUtility";
import { PanelLeftIcon } from "../icons/core";

import type { SidebarState } from "./state";

/* -------------------------------------------------------------------------- */
/*  SidebarNavigation collapse state — lifted out of the component on purpose.           */
/*                                                                             */
/*  The toggle almost never lives inside the sidebar: it is a hamburger in the */
/*  page header, a keyboard shortcut, or a viewport breakpoint. Threading a    */
/*  `collapsed` boolean from the app root down to whichever button happens to  */
/*  own it is exactly the prop-drilling a context exists to kill.              */
/*                                                                             */
/*  This is a PROVIDER, not a compound part: `SidebarProvider` / `useSidebar` / */
/*  `SidebarTrigger` are top-level exports in the shape of `ThemeProvider` /    */
/*  `useTheme` / `ThemeToggle`, so `SidebarNavigation` itself stays flat and callable and */
/*  the TIER_B allowlist stays empty (AGENTS §11).                             */
/*                                                                             */
/*  `<SidebarNavigation>` works with no provider at all — it falls back to its own        */
/*  `collapsed` prop. The provider is opt-in capability, not a requirement.     */
/* -------------------------------------------------------------------------- */

export interface SidebarContextValue {
  /** Whether the sidebar is showing its icon rail. */
  collapsed: boolean;
  /** Set the state directly. Persists when the provider was given a `state`. */
  setCollapsed: (collapsed: boolean) => void;
  /** Flip the state. Persists when the provider was given a `state`. */
  toggle: () => void;
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

/**
 * Read and drive the sidebar's collapse state from anywhere inside a
 * `<SidebarProvider>` — a header hamburger, a command palette, a keyboard hook.
 *
 * Throws outside a provider: a silent `collapsed: false` fallback would make a
 * misplaced trigger look wired up while doing nothing.
 */
export function useSidebar(): SidebarContextValue {
  const value = React.useContext(SidebarContext);
  if (!value) throw new Error("[jenosize-ui] `useSidebar()` must be called inside a <SidebarProvider>.");
  return value;
}

/** Internal: null outside a provider, so `<SidebarNavigation>` can fall back to its prop. */
export function useSidebarContext(): SidebarContextValue | null {
  return React.useContext(SidebarContext);
}

/** Viewport width under which the sidebar collapses itself. Tailwind's own steps. */
export type SidebarBreakpoint = "sm" | "md" | "lg" | "xl";

// `max-width` is one pixel under Tailwind's `min-width` step, so `collapseBelow`
// and a `md:` utility never disagree about who owns 768px.
const BREAKPOINT_QUERY: Record<SidebarBreakpoint, string> = {
  sm: "(max-width: 639px)",
  md: "(max-width: 767px)",
  lg: "(max-width: 1023px)",
  xl: "(max-width: 1279px)",
};

/* Persistence is ONE prop, and it is the one the server can also produce.
 *
 * `state` and `defaultCollapsed` are two answers to "what does the rail start as", so they are a
 * union rather than two props: with both, the second is silently dead — which is exactly the class
 * of bug §11's one-state-owner rule exists to stop. `state` already carries a default (it is the
 * `defaultCollapsed` argument of `readSidebarState`), so nothing is lost by excluding it here. */
type SidebarPersistence =
  | {
      /**
       * The remembered choice, from `readSidebarState()` — **the only way to persist the rail, and
       * the only thing that gives a server-rendered app a correct first paint.**
       *
       * ```tsx
       * import { readSidebarState } from "jenosize-ui/sidebar-state";
       *
       * // server component — the cookie is readable where the HTML is made
       * <SidebarProvider state={readSidebarState(await cookies(), { key: "app-sidebar" })}>
       *
       * // client-only app — same call, synchronously, before the first render
       * <SidebarProvider state={readSidebarState(document.cookie, { key: "app-sidebar" })}>
       * ```
       *
       * It is a cookie and not `localStorage` because a server cannot read `localStorage`: a
       * preference kept there can only be applied AFTER hydration, i.e. after the browser has
       * already painted a rail the user did not ask for. The key travels inside this value, so the
       * provider writes back to the same name it was read from — there is no second place to spell
       * it.
       */
      state: SidebarState;
      defaultCollapsed?: never;
    }
  | {
      state?: never;
      /** Where an UNPERSISTED rail starts. To remember the choice, pass `state` instead. @default false */
      defaultCollapsed?: boolean;
    };

export type SidebarProviderProps = SidebarPersistence & {
  /** Controlled collapse state — the app owns it entirely. Omit to let the provider own it. */
  collapsed?: boolean;
  /** Fires on every change, including the responsive and keyboard ones. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Bind ⌘B (⌃B off macOS) to the toggle. @default true */
  shortcut?: boolean;
  /**
   * Collapse automatically below this viewport width. Omit to never auto-collapse.
   *
   * **Client-only, and the ONE thing here that a cookie cannot fix.** A server cannot measure a
   * viewport, so between this breakpoint and the next one up, a visitor whose stored choice is
   * "expanded" still sees the rail corrected just after hydration. A width cookie does not help —
   * it is stale on a first visit and on every new device. Everything ABOVE the breakpoint is exact,
   * because that is where `state` decides.
   *
   * **Composes with `state`.** While the viewport is narrower than the breakpoint this wins: there
   * is no room for a full rail, whatever was chosen on a desktop. Above it the rule has no opinion
   * at all, so the stored choice stands — and crossing back UP hands back exactly what the narrow
   * viewport took (the rail it collapsed), never more: a rail the user chose themself is left
   * collapsed, because that is their preference rather than a leftover.
   */
  collapseBelow?: SidebarBreakpoint;
  children?: React.ReactNode;
};

/**
 * Owns collapse state for every `<SidebarNavigation>` and `<SidebarTrigger>` beneath it,
 * with optional persistence, a ⌘B shortcut, and responsive auto-collapse.
 */
export function SidebarProvider(props: SidebarProviderProps) {
  const { collapsed: controlled, state, defaultCollapsed = false, onCollapsedChange, shortcut = true, collapseBelow, children } = props;
  const storageKey = state?.key;

  /* THE FIRST RENDER IS ALREADY THE ANSWER — server and client alike. That is the whole design.
   *
   * Three arrangements were shipped before this one, and the first two were client-side attempts at
   * a problem that has no client-side solution:
   *
   *   1. `useState` seeded from `localStorage`. The server cannot know it, so every returning
   *      visitor hydrated MISMATCHED: React discarded the subtree, re-rendered the whole shell, and
   *      filled the console on a page where a real error would then be missed.
   *   2. The same read, moved into a LAYOUT effect. That fixed the mismatch — a layout effect is
   *      flushed before the browser paints — and the reasoning was sound for a client-only mount,
   *      where the first paint IS the React one. Under SSR it is simply false: the browser painted
   *      the server's HTML while the bundle was still downloading, so the correction arrived
   *      hundreds of milliseconds late and landed as a visible 240px→64px snap, animated by the
   *      nav's own `transition-[width]`. Measured on a real Next app: the served HTML said `w-60`
   *      for every visitor, including the ones who had collapsed the rail months ago.
   *
   * No script and no stylesheet can rescue that, because collapsed is a DIFFERENT TREE (an icon
   * rail, a tooltip per row, a flyout menu) and not a class — see `state.ts`.
   *
   * So the value arrives as a PROP that the server could also compute: `state`, from
   * `readSidebarState()` reading a cookie. Both renders start from it, there is nothing to restore,
   * and the restore effect this file used to carry is GONE rather than smarter — which is also what
   * retired its ordering hazard against `collapseBelow` (the second defect, 0.2.2). */
  const [uncontrolled, setUncontrolled] = React.useState(state?.collapsed ?? defaultCollapsed);
  const collapsed = controlled ?? uncontrolled;

  // Latest-value refs so the shortcut and media listeners can stay mounted once
  // instead of re-binding on every state change.
  const collapsedRef = React.useRef(collapsed);
  collapsedRef.current = collapsed;
  const onChangeRef = React.useRef(onCollapsedChange);
  onChangeRef.current = onCollapsedChange;

  /** True only while the VIEWPORT is the reason this rail is collapsed — see the `collapseBelow`
   *  effect below, which may hand back what it took and nothing more. */
  const imposedRef = React.useRef(false);

  /** `remember` is false for changes the USER did not make. A viewport that is
   *  narrow today must not persist "collapsed" onto tomorrow's desktop session. */
  const commit = React.useCallback(
    (next: boolean, remember: boolean) => {
      // A choice the user made takes ownership back from the responsive rule, so widening the window
      // after a manual expand does not re-fire it.
      if (remember) imposedRef.current = false;
      if (controlled === undefined) setUncontrolled(next);
      // The same key it was READ from — `state` carries it, so the two cannot drift.
      if (remember && storageKey) writeCookie(storageKey, String(next));
      onChangeRef.current?.(next);
    },
    [controlled, storageKey]
  );

  const setCollapsed = React.useCallback((next: boolean) => commit(next, true), [commit]);
  const toggle = React.useCallback(() => commit(!collapsedRef.current, true), [commit]);

  /* NO RESTORE EFFECT — the stored choice is already in the first render, via `state`.
   *
   * This is the deletion the whole change is for. There used to be a layout effect here that read
   * storage and corrected the state, and both of the sidebar's shipped persistence defects lived in
   * the seam it opened: the correction was either too EARLY (during render, so it hydrated
   * mismatched) or too LATE (after the server's paint, so it flashed), and it had to be ordered by
   * hand against the `collapseBelow` effect below, which is what let the responsive rule overwrite a
   * stored value for a whole release. None of that has anywhere to live now. */

  React.useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // `event.key` is already layout-aware, and `metaKey || ctrlKey` covers both
      // platforms without sniffing the user agent.
      if (event.key.toLowerCase() !== "b" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      commit(!collapsedRef.current, true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [shortcut, commit]);

  /* The responsive rule, and it may hand back exactly what it took — never more.
   *
   * This used to `commit(query.matches, false)` unconditionally on mount, which meant that ABOVE the
   * breakpoint it committed `false` over whatever the (then-existing) restore effect had just read
   * out of storage. The stored value was still WRITTEN on every toggle and simply never honoured, so
   * persistence and this prop were mutually exclusive in practice and nothing said so — a consuming
   * app dropped persistence rather than leave a preference that looks like a setting and behaves
   * like nothing.
   *
   * A media query has something to say when it MATCHES: this viewport is too narrow for a full rail.
   * When it does not match it has no opinion, and committing `false` there is the component inventing
   * one. So `imposedRef` records whether the viewport is the reason the rail is collapsed, and only
   * that is given back on the way up. A stored `true` is never CLAIMED (the rail was already
   * collapsed, so there was nothing to impose), which is why widening leaves it collapsed — that is
   * the user's preference, not a leftover. It also means a controlled parent hears
   * `onCollapsedChange` only for transitions the viewport actually caused.
   *
   * Still a LAYOUT effect: a phone must not paint the full-width column and animate it away, and a
   * plain `useEffect` runs after the paint it is meant to fix. */
  const applyViewport = React.useCallback(
    (matches: boolean) => {
      if (matches) {
        if (collapsedRef.current) return; // already collapsed — nothing imposed, so nothing to give back
        imposedRef.current = true;
        commit(true, false);
      } else if (imposedRef.current) {
        imposedRef.current = false;
        commit(false, false);
      }
    },
    [commit]
  );

  useIsomorphicLayoutEffect(() => {
    if (!collapseBelow || typeof window === "undefined" || !globalThis.matchMedia) return;
    const query = globalThis.matchMedia(BREAKPOINT_QUERY[collapseBelow]);
    // Mount is the same call as a later crossing, and it is `applyViewport` — not this line — that
    // knows a non-matching query has nothing to say. A separate `if (query.matches)` guard here would
    // be provably dead code that reads as the load-bearing one.
    applyViewport(query.matches);
    const onChange = (event: MediaQueryListEvent) => applyViewport(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [collapseBelow, applyViewport]);

  const value = React.useMemo<SidebarContextValue>(() => ({ collapsed, setCollapsed, toggle }), [collapsed, setCollapsed, toggle]);

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

SidebarProvider.displayName = "SidebarProvider";

export interface SidebarTriggerProps {
  /** Layout/spacing overrides (merged via `cn()`). */
  className?: string;
}

/**
 * The external collapse toggle — drop it in a page header, a toolbar, anywhere
 * inside the provider. The glyph does not rotate or swap: it is a state
 * indicator, and a control that redraws itself on press reads as two controls.
 */
export function SidebarTrigger({ className }: SidebarTriggerProps) {
  const { collapsed, toggle } = useSidebar();
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <ButtonUtility
      variant="tertiary"
      icon={<PanelLeftIcon />}
      tooltip={label}
      aria-label={label}
      aria-expanded={!collapsed}
      onClick={toggle}
      className={cn(className)}
    />
  );
}

SidebarTrigger.displayName = "SidebarTrigger";
