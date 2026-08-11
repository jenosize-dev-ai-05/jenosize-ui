// NOTE: this module uses React hooks/context. The library ships as a single tsup
// bundle, so a per-file "use client" directive here would be a no-op (and warn).
// Consumers mount <SidebarProvider> inside their own client boundary — same rule
// as <ThemeProvider>, see docs/install.md.
import * as React from "react";

import { cn } from "../../lib/cn";
import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";
import { ButtonUtility } from "../button/ButtonUtility";
import { PanelLeftIcon } from "../icons/core";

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
  /** Set the state directly. Persists when the provider has a `storageKey`. */
  setCollapsed: (collapsed: boolean) => void;
  /** Flip the state. Persists when the provider has a `storageKey`. */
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

export interface SidebarProviderProps {
  /**
   * Controlled collapse state. Omit to let the provider own it.
   *
   * **The only prop that gives an SSR app a correct first byte.** `localStorage` is invisible to
   * the server, so under SSR persist the choice in a cookie, read it in the server component, and
   * pass it here — with `storageKey` left off.
   */
  collapsed?: boolean;
  /** Uncontrolled initial state. Also what the server renders, and what the client's first render
   *  matches — the stored value is applied a step later, before paint. @default false */
  defaultCollapsed?: boolean;
  /** Fires on every change, including the responsive and keyboard ones. Not fired for the initial
   *  restore from `storageKey`, which is the first value arriving rather than a change. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /**
   * `localStorage` key to remember the user's choice across reloads. Omit for no persistence.
   *
   * **Client-only, by nature.** The server cannot read it, so it is applied in a layout effect
   * (before paint, after hydration) rather than during the first render — which keeps hydration
   * clean at the cost of the server's HTML always showing `defaultCollapsed`. For a correct first
   * byte, use {@link SidebarProviderProps.collapsed} with a cookie instead.
   */
  storageKey?: string;
  /** Bind ⌘B (⌃B off macOS) to the toggle. @default true */
  shortcut?: boolean;
  /**
   * Collapse automatically below this viewport width. Omit to never auto-collapse. Client-only for
   * the same reason as `storageKey` — the server cannot measure a viewport — and applied the same
   * way, before paint.
   *
   * **Composes with `storageKey`.** While the viewport is narrower than the breakpoint this wins:
   * there is no room for a full rail, whatever was chosen on a desktop. Above it the rule has no
   * opinion at all, so the stored choice stands — and crossing back UP hands back exactly what the
   * narrow viewport took (the rail it collapsed), never more: a rail the user chose themself is left
   * collapsed, because that is their preference rather than a leftover.
   */
  collapseBelow?: SidebarBreakpoint;
  children?: React.ReactNode;
}

function readStored(storageKey: string | undefined, fallback: boolean): boolean {
  if (!storageKey || typeof window === "undefined") return fallback;
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === "true") return true;
    if (stored === "false") return false;
  } catch {
    /* private mode / disabled storage */
  }
  return fallback;
}

/**
 * Owns collapse state for every `<SidebarNavigation>` and `<SidebarTrigger>` beneath it,
 * with optional persistence, a ⌘B shortcut, and responsive auto-collapse.
 */
export function SidebarProvider(props: SidebarProviderProps) {
  const { collapsed: controlled, defaultCollapsed = false, onCollapsedChange, storageKey, shortcut = true, collapseBelow, children } = props;

  /* The FIRST render is server-deterministic — `defaultCollapsed`, never storage.
   *
   * This used to seed `useState` from `localStorage`, which the server cannot know: for anyone who
   * had ever collapsed the rail, every load hydrated mismatched, React discarded the subtree and
   * re-rendered the whole shell, and the console filled up on a page where a real error would then
   * be missed. It LOOKED fine, which is why it survived a screenshot review.
   *
   * The restore moved one step later instead, into a LAYOUT effect — which React flushes before the
   * browser paints. So the correction is still invisible: hydration matches the server, then the
   * stored value lands in the same frame. The rail never renders wide and snaps, which is what the
   * original seed was protecting and why an ordinary `useEffect` is NOT the fix here.
   *
   * What no client-side mechanism can do is make the SERVER emit the right rail. That needs a value
   * the server can read — so an SSR app that wants a correct first byte passes `collapsed` from its
   * own cookie and leaves `storageKey` off. Documented on the props. */
  const [uncontrolled, setUncontrolled] = React.useState(defaultCollapsed);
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
      if (remember && storageKey) {
        try {
          localStorage.setItem(storageKey, String(next));
        } catch {
          /* private mode / disabled storage */
        }
      }
      onChangeRef.current?.(next);
    },
    [controlled, storageKey]
  );

  const setCollapsed = React.useCallback((next: boolean) => commit(next, true), [commit]);
  const toggle = React.useCallback(() => commit(!collapsedRef.current, true), [commit]);

  /* Restore the persisted choice before the first paint. Declared BEFORE the `collapseBelow`
   * effect so a narrow viewport still wins: effects run in declaration order, and "this phone is
   * too narrow for a rail" outranks "last time on a desktop I left it open".
   *
   * `setUncontrolled` rather than `commit`: this is not a change, it is the initial value arriving
   * late, so it must not fire `onCollapsedChange` and must not be written back to the key it was
   * just read from. */
  useIsomorphicLayoutEffect(() => {
    if (controlled !== undefined || !storageKey) return;
    const stored = readStored(storageKey, defaultCollapsed);
    setUncontrolled((current) => (current === stored ? current : stored));
    // Move the latest-value ref NOW, not at the re-render this schedules. Effects run in declaration
    // order within ONE commit, so the `collapseBelow` effect below runs before React has re-rendered
    // — and it asks `collapsedRef` whether the rail is already collapsed before it claims to have
    // collapsed it. Reading a stale `false` there is how the responsive rule "took" a rail the stored
    // value had already taken, and then handed back an expanded one on the way up.
    collapsedRef.current = stored;
    // `defaultCollapsed` is deliberately not a dependency: it is the fallback for the FIRST read,
    // and re-running this on a changed default would clobber a choice the user has since made.
  }, [controlled, storageKey]);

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
   * breakpoint it committed `false` over whatever the restore effect above had just read out of
   * `storageKey`. The stored value was still WRITTEN on every toggle and simply never honoured, so
   * the two props were mutually exclusive in practice and nothing said so — a consuming app dropped
   * `storageKey` rather than leave a preference in `localStorage` that looks like a setting and
   * behaves like nothing.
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
