import * as React from "react";

/**
 * `useLayoutEffect` in the browser, `useEffect` on the server.
 *
 * React warns that `useLayoutEffect` does nothing during SSR, and every measurement effect in the
 * library is layout-dependent by nature (auto-resizing a textarea, capping a tag row, computing a
 * scroll-fade mask) — so they must run BEFORE paint on the client and simply not run on the server.
 *
 * Was declared identically in four files. One copy, because it is the kind of line that gets
 * "simplified" back to a bare `useLayoutEffect` in one place and then only breaks under SSR, which
 * is where nobody looks. Lives in `src/lib/` so it is invisible to the public API.
 */
export const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
