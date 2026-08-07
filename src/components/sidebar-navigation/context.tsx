// NOTE: this module uses React hooks/context. The library ships as a single tsup
// bundle, so a per-file "use client" directive here would be a no-op (and warn).
// Consumers mount <SidebarProvider> inside their own client boundary — same rule
// as <ThemeProvider>, see docs/install.md.
import * as React from "react";

import { cn } from "../../lib/cn";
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
  /** Controlled collapse state. Omit to let the provider own it. */
  collapsed?: boolean;
  /** Uncontrolled initial state, used when nothing is stored. @default false */
  defaultCollapsed?: boolean;
  /** Fires on every change, including the responsive and keyboard ones. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** `localStorage` key to remember the user's choice across reloads. Omit for no persistence. */
  storageKey?: string;
  /** Bind ⌘B (⌃B off macOS) to the toggle. @default true */
  shortcut?: boolean;
  /** Collapse automatically below this viewport width. Omit to never auto-collapse. */
  collapseBelow?: SidebarBreakpoint;
  children?: React.ReactNode;
}

function readStored(storageKey: string | undefined, fallback: boolean): boolean {
  // SSR stays deterministic (matches the server-rendered HTML); on the client we
  // seed from storage in the SAME commit, so a persisted rail never renders wide
  // for one frame and then snaps — which would animate the width on every load.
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

  const [uncontrolled, setUncontrolled] = React.useState(() => readStored(storageKey, defaultCollapsed));
  const collapsed = controlled ?? uncontrolled;

  // Latest-value refs so the shortcut and media listeners can stay mounted once
  // instead of re-binding on every state change.
  const collapsedRef = React.useRef(collapsed);
  collapsedRef.current = collapsed;
  const onChangeRef = React.useRef(onCollapsedChange);
  onChangeRef.current = onCollapsedChange;

  /** `remember` is false for changes the USER did not make. A viewport that is
   *  narrow today must not persist "collapsed" onto tomorrow's desktop session. */
  const commit = React.useCallback(
    (next: boolean, remember: boolean) => {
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

  React.useEffect(() => {
    if (!collapseBelow || typeof window === "undefined" || !globalThis.matchMedia) return;
    const query = globalThis.matchMedia(BREAKPOINT_QUERY[collapseBelow]);
    // Apply on mount too: the first paint must already match the viewport, or a
    // phone loads the full-width column and animates it away.
    const apply = () => commit(query.matches, false);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [collapseBelow, commit]);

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
