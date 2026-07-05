// NOTE: this module uses React hooks/context. The library ships as a single tsup
// bundle, so a per-file "use client" directive here would be a no-op (and warn).
// Consumers must mount <ThemeProvider> inside their own client boundary (e.g. the
// app's providers file) — see docs/install.md. Pure components stay server-safe.
import * as React from "react";

import type { ResolvedTheme, Theme, ThemeContextValue } from "./types";

export const ThemeContext = React.createContext<ThemeContextValue | null>(null);

const THEMES = new Set<Theme>(["light", "dark", "system"]);

function readSystemTheme(): ResolvedTheme {
  try {
    return globalThis.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

export interface ThemeProviderProps {
  /** Initial preference before any stored value is read. @default "system" */
  defaultTheme?: Theme;
  /** localStorage key. Keep in sync with <ThemeScript>. @default "jz-theme" */
  storageKey?: string;
  children?: React.ReactNode;
}

function readStoredTheme(storageKey: string, fallback: Theme): Theme {
  // SSR: stay deterministic (matches the server-rendered HTML). On the client we
  // seed from storage so the FIRST commit already matches what the no-flash script
  // painted — otherwise the initial "system→light" render would strip the `.dark`
  // the script set, causing a light→dark flip (which sticks bg-color transitions).
  if (typeof window === "undefined") return fallback;
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored && THEMES.has(stored as Theme)) return stored as Theme;
  } catch {
    /* private mode / disabled storage */
  }
  return fallback;
}

/** Toggle the theme class with CSS transitions momentarily suppressed, so a
 *  color change (mount correction or a live toggle) snaps instead of animating —
 *  transition-driven `background-color` changes over CSS-var tokens otherwise
 *  stick at the old color in Chrome until the next repaint. */
function applyTheme(resolvedTheme: ResolvedTheme) {
  const el = document.documentElement;
  const wantDark = resolvedTheme === "dark";
  const alreadyApplied = el.classList.contains("dark") === wantDark && el.style.colorScheme === resolvedTheme;
  if (alreadyApplied) {
    return; // already applied (e.g. by the no-flash script) — no flip, no work
  }
  const style = document.createElement("style");
  style.append(document.createTextNode("*,*::before,*::after{transition:none !important}"));
  document.head.append(style);
  el.classList.toggle("dark", resolvedTheme === "dark");
  el.style.colorScheme = resolvedTheme;
  // Force a synchronous style recalc so the new colors snap while transitions are
  // off (a plain layout reflow doesn't re-resolve `var()`-based paint in Chrome).
  void globalThis.getComputedStyle(document.body).transitionProperty;
  // Restore transitions only after the snapped frame has painted.
  globalThis.setTimeout(() => style.remove(), 0);
}

export function ThemeProvider(props: ThemeProviderProps) {
  const { defaultTheme = "system", storageKey = "jz-theme", children } = props;

  // Seed from storage/OS on the client so the first commit agrees with the
  // no-flash script (deterministic default on the server — see readStoredTheme).
  const [theme, setThemeState] = React.useState<Theme>(() => readStoredTheme(storageKey, defaultTheme));
  const [systemTheme, setSystemTheme] = React.useState<ResolvedTheme>(() => (typeof window === "undefined" ? "light" : readSystemTheme()));

  // Hydrate from storage + OS on mount.
  React.useEffect(() => {
    setSystemTheme(readSystemTheme());
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored && THEMES.has(stored as Theme)) setThemeState(stored as Theme);
    } catch {
      /* private mode / disabled storage */
    }
  }, [storageKey]);

  // Track OS appearance changes.
  React.useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = globalThis.matchMedia("(prefers-color-scheme: dark)");
    } catch {
      return;
    }
    const onChange = () => setSystemTheme(mq.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Cross-tab sync.
  React.useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey && event.newValue && THEMES.has(event.newValue as Theme)) {
        setThemeState(event.newValue as Theme);
      }
    };
    globalThis.addEventListener("storage", onStorage);
    return () => globalThis.removeEventListener("storage", onStorage);
  }, [storageKey]);

  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

  // Apply to <html>. Mirrors the no-flash script so client + script agree; the
  // first commit is already correct (seeded state) so this is usually a no-op.
  React.useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = React.useCallback(
    (next: Theme) => {
      setThemeState(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        /* ignore persistence failures */
      }
    },
    [storageKey]
  );

  const toggle = React.useCallback(() => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme, setTheme]);

  const value = React.useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme, systemTheme, setTheme, toggle }),
    [theme, resolvedTheme, systemTheme, setTheme, toggle]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
