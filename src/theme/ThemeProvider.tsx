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

export function ThemeProvider(props: ThemeProviderProps) {
  const { defaultTheme = "system", storageKey = "jz-theme", children } = props;

  // Deterministic initial value for SSR; the stored value is read after mount.
  const [theme, setThemeState] = React.useState<Theme>(defaultTheme);
  const [systemTheme, setSystemTheme] = React.useState<ResolvedTheme>("light");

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

  // Apply to <html>. Mirrors the no-flash script so client + script agree.
  React.useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("dark", resolvedTheme === "dark");
    el.style.colorScheme = resolvedTheme;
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
