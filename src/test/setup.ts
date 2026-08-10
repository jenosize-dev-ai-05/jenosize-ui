// Vitest bootstrap: jest-dom + vitest-axe matchers, plus the jsdom polyfills that
// Base UI overlays/controls reach for (jsdom ships none of these).
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { expect, beforeAll, afterEach } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";

expect.extend(axeMatchers);

// globals:false means RTL's auto-cleanup isn't registered for us — do it here,
// or rendered trees accumulate across tests and break getByRole(...).
afterEach(() => {
  cleanup();
});

beforeAll(() => {
  // matchMedia (Tooltip/Toast/theme probes)
  if (!globalThis.matchMedia) {
    globalThis.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList;
  }

  // ResizeObserver (Select/Combobox/Dialog positioning)
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }

  // Pointer capture + scrollIntoView (Base UI pointer interactions)
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }

  // Web Animations (Base UI's ScrollArea viewport, via `src/lib/scroll-area.tsx`). It probes
  // `getAnimations()` inside a timeout to tell a programmatic scroll from a user one; jsdom ships
  // no WAAPI, so without this every scroll region throws an UNCAUGHT exception a tick after the
  // test that rendered it has already passed — 19 of them in the sidebar suite, all reported
  // against whichever unrelated test happened to be running when the timer fired.
  //
  // The flag below is NOT optional alongside it. `useAnimationsFinished` branches on
  // `typeof el.getAnimations === "function"`, so defining the method silently moves every overlay's
  // unmount from synchronous to a rAF + a promise — 11 tests across Toast, Tabs, Popover,
  // DropdownMenu and Combobox began finding a closed popup still in the DOM. `BASE_UI_ANIMATIONS_DISABLED`
  // is Base UI's own escape hatch for exactly this and restores the synchronous path.
  if (!Element.prototype.getAnimations) {
    Element.prototype.getAnimations = () => [];
  }
  (globalThis as { BASE_UI_ANIMATIONS_DISABLED?: boolean }).BASE_UI_ANIMATIONS_DISABLED = true;
});
