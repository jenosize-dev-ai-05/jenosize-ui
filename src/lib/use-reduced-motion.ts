/**
 * `prefers-reduced-motion: reduce`, as a subscription.
 *
 * Returns `false` on the server and on the first client render, then subscribes — so the value is
 * hydration-safe by construction rather than by a `suppressHydrationWarning`. A component that reads
 * it must therefore degrade gracefully for exactly one frame; in practice every caller uses it to
 * decide whether to *start* something, which is a decision made in an effect anyway.
 *
 * ## Why this is a hook and the two existing sites are not
 *
 * There are two other reduced-motion sites in the library and NEITHER is refactored onto this:
 *
 * - `src/components/skeleton/Skeleton.tsx` uses the `motion-reduce:` Tailwind variant. That is a
 *   CSS media query on a class — it needs no JavaScript, re-renders nothing, and works before
 *   hydration. Replacing it with a hook would be strictly worse.
 * - `src/components/chart/ChartTooltip.tsx` calls `matchMedia` inline. That one genuinely could move
 *   here, and should the next time that file is opened for another reason. It is left alone
 *   deliberately: it sits inside a shipped pixel baseline, and a refactor that changes a render
 *   ordering there buys nothing and risks a diff across six chart pages.
 *
 * The rule this encodes: reach for the `motion-reduce:` variant whenever the answer is a class, and
 * for this hook only when the answer is a DECISION — whether a timer starts, whether a scroll
 * animates. `<Carousel>` needs the decision twice, which is what earned the shared hook.
 */
import * as React from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof globalThis.matchMedia !== "function") return;
    const mq = globalThis.matchMedia(QUERY);
    setReduced(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}
