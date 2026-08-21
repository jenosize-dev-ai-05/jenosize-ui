import { jsx } from 'react/jsx-runtime';

// src/theme/script.ts
function buildThemeScript(options = {}) {
  const storageKey = JSON.stringify(options.storageKey ?? "jz-theme");
  const defaultTheme = JSON.stringify(options.defaultTheme ?? "system");
  return `(function(){try{var k=${storageKey},d=${defaultTheme};var t=localStorage.getItem(k);if(t!=="light"&&t!=="dark"&&t!=="system"){t=d;}var s=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=t==="system"?s:t;var e=document.documentElement;e.classList.toggle("dark",r==="dark");e.style.colorScheme=r;}catch(e){}})();`;
}
function ThemeScript({ storageKey, defaultTheme, nonce }) {
  return /* @__PURE__ */ jsx("script", { nonce, dangerouslySetInnerHTML: { __html: buildThemeScript({ storageKey, defaultTheme }) } });
}

export { ThemeScript, buildThemeScript };
//# sourceMappingURL=theme-script.js.map
//# sourceMappingURL=theme-script.js.map