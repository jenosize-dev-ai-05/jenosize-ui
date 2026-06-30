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
});
