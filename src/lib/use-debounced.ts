import * as React from "react";

import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";

/* ────────────────────────────────────────────────────────────────────────────
 * Debounce, in the two shapes the library actually needs.
 *
 * Nothing here is public API — a component exposes a `searchDebounce?: number` and owns the timing
 * itself; these are the mechanics behind it. There are TWO because the lag belongs in a different
 * place depending on who holds the typed value:
 *
 *   • `useDebounced` (value) — for a control whose typed value may be CONTROLLED from outside
 *     (`useTable`'s `query`). The emission must stay instant or a controlled input drops
 *     characters, so what lags is the value the engine derives from.
 *   • `useDebouncedCallback` (emission) — for a control that owns its input value internally
 *     (`Combobox`), where the callback IS the only thing a delay could apply to.
 *
 * Both treat `delay <= 0` as "no debounce at all" rather than "a zero-length timer", so the default
 * path costs nothing: no timer is armed and no extra render is scheduled.
 * ──────────────────────────────────────────────────────────────────────────── */

/**
 * `value`, held back by `delay` ms — the LAGGING half of a debounced input.
 *
 * The live value stays the caller's (it is what the input renders); only whoever reads the return
 * value lags behind it. At `delay <= 0` this returns `value` ITSELF, not the held copy one render
 * later, so switching the debounce off restores fully synchronous behaviour — a held-state
 * pass-through would put every un-debounced table one render behind its own input.
 */
export function useDebounced<T>(value: T, delay: number): T {
  const [held, setHeld] = React.useState(value);

  React.useEffect(() => {
    if (delay <= 0) return;
    const timer = setTimeout(() => setHeld(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return delay <= 0 ? value : held;
}

export interface DebouncedCallback<A extends readonly unknown[]> {
  /** Fire after `delay` ms of quiet, re-arming on every call. */
  call: (...args: A) => void;
  /** Fire NOW, cancelling anything pending — the escape hatch for the one input a debounce must not
   *  hold. Clearing a search box is that input: a lagging `""` leaves stale results sitting under a
   *  field the user has already emptied, which reads as a broken control. Mirrors the same exemption
   *  `useTable`'s `appliedQuery` makes for an empty query. */
  flush: (...args: A) => void;
}

/**
 * `fn`, held back by `delay` ms — for the props where the lag belongs on the EMISSION.
 *
 * Both returned functions are stable for a given `delay`, and the latest `fn` is read at fire time
 * through a ref. Both facts matter: a caller passes a fresh inline arrow every render, and capturing
 * it in a dependency list would re-create the callback — which is how a debounced handler ends up
 * re-arming its own timer on every keystroke and never firing at all.
 */
export function useDebouncedCallback<A extends readonly unknown[]>(fn: ((...args: A) => void) | undefined, delay: number): DebouncedCallback<A> {
  const latest = React.useRef(fn);
  useIsomorphicLayoutEffect(() => {
    latest.current = fn;
  });

  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Unmounting mid-flight must not fire into a dead tree: the pending call would set state on an
  // unmounted consumer (and, for a search box, spend a request nobody is waiting for).
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const flush = React.useCallback((...args: A) => {
    clearTimeout(timer.current);
    latest.current?.(...args);
  }, []);

  const call = React.useCallback(
    (...args: A) => {
      if (delay <= 0) {
        latest.current?.(...args);
        return;
      }
      clearTimeout(timer.current);
      timer.current = setTimeout(() => latest.current?.(...args), delay);
    },
    [delay]
  );

  return React.useMemo(() => ({ call, flush }), [call, flush]);
}
