import { Button } from './chunk-3ZZZPT5G.js';
import { MoonIcon, SunIcon } from './chunk-KBI442IB.js';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

var ThemeContext = React.createContext(null);
var THEMES = /* @__PURE__ */ new Set(["light", "dark", "system"]);
function readSystemTheme() {
  try {
    return globalThis.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}
function readStoredTheme(storageKey, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored && THEMES.has(stored)) return stored;
  } catch {
  }
  return fallback;
}
function applyTheme(resolvedTheme) {
  const el = document.documentElement;
  const wantDark = resolvedTheme === "dark";
  const alreadyApplied = el.classList.contains("dark") === wantDark && el.style.colorScheme === resolvedTheme;
  if (alreadyApplied) {
    return;
  }
  const style = document.createElement("style");
  style.append(document.createTextNode("*,*::before,*::after{transition:none !important}"));
  document.head.append(style);
  el.classList.toggle("dark", resolvedTheme === "dark");
  el.style.colorScheme = resolvedTheme;
  void globalThis.getComputedStyle(document.body).transitionProperty;
  globalThis.setTimeout(() => style.remove(), 0);
}
function ThemeProvider(props) {
  const { defaultTheme = "system", storageKey = "jz-theme", children } = props;
  const [theme, setThemeState] = React.useState(() => readStoredTheme(storageKey, defaultTheme));
  const [systemTheme, setSystemTheme] = React.useState(() => typeof window === "undefined" ? "light" : readSystemTheme());
  React.useEffect(() => {
    setSystemTheme(readSystemTheme());
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored && THEMES.has(stored)) setThemeState(stored);
    } catch {
    }
  }, [storageKey]);
  React.useEffect(() => {
    let mq;
    try {
      mq = globalThis.matchMedia("(prefers-color-scheme: dark)");
    } catch {
      return;
    }
    const onChange = () => setSystemTheme(mq.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  React.useEffect(() => {
    const onStorage = (event) => {
      if (event.key === storageKey && event.newValue && THEMES.has(event.newValue)) {
        setThemeState(event.newValue);
      }
    };
    globalThis.addEventListener("storage", onStorage);
    return () => globalThis.removeEventListener("storage", onStorage);
  }, [storageKey]);
  const resolvedTheme = theme === "system" ? systemTheme : theme;
  React.useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);
  const setTheme = React.useCallback(
    (next) => {
      setThemeState(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
      }
    },
    [storageKey]
  );
  const toggle = React.useCallback(() => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme, setTheme]);
  const value = React.useMemo(
    () => ({ theme, resolvedTheme, systemTheme, setTheme, toggle }),
    [theme, resolvedTheme, systemTheme, setTheme, toggle]
  );
  return /* @__PURE__ */ jsx(ThemeContext.Provider, { value, children });
}
function useTheme() {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error("[jenosize-ui] useTheme must be used within <ThemeProvider>.");
  }
  return ctx;
}

// src/theme/script.ts
function buildThemeScript(options = {}) {
  const storageKey = JSON.stringify(options.storageKey ?? "jz-theme");
  const defaultTheme = JSON.stringify(options.defaultTheme ?? "system");
  return `(function(){try{var k=${storageKey},d=${defaultTheme};var t=localStorage.getItem(k);if(t!=="light"&&t!=="dark"&&t!=="system"){t=d;}var s=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=t==="system"?s:t;var e=document.documentElement;e.classList.toggle("dark",r==="dark");e.style.colorScheme=r;}catch(e){}})();`;
}
function ThemeScript({ storageKey, defaultTheme, nonce }) {
  return /* @__PURE__ */ jsx("script", { nonce, dangerouslySetInnerHTML: { __html: buildThemeScript({ storageKey, defaultTheme }) } });
}
function ThemeToggle({ size = "sm", className }) {
  const { resolvedTheme, toggle } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const label = mounted ? resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme" : "Toggle theme";
  return /* @__PURE__ */ jsx(
    Button,
    {
      variant: "secondary",
      size,
      iconOnly: true,
      "aria-label": label,
      onClick: toggle,
      className,
      leading: /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(MoonIcon, { className: "block dark:hidden" }),
        /* @__PURE__ */ jsx(SunIcon, { className: "hidden dark:block" })
      ] }),
      children: label
    }
  );
}

export { ThemeProvider, ThemeScript, ThemeToggle, buildThemeScript, useTheme };
//# sourceMappingURL=chunk-D46OKHTH.js.map
//# sourceMappingURL=chunk-D46OKHTH.js.map