import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import * as React from 'react';

function useDebounced(value, delay) {
  const [held, setHeld] = React.useState(value);
  React.useEffect(() => {
    if (delay <= 0) return;
    const timer = setTimeout(() => setHeld(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return delay <= 0 ? value : held;
}
function useDebouncedCallback(fn, delay) {
  const latest = React.useRef(fn);
  useIsomorphicLayoutEffect(() => {
    latest.current = fn;
  });
  const timer = React.useRef(void 0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const flush = React.useCallback((...args) => {
    clearTimeout(timer.current);
    latest.current?.(...args);
  }, []);
  const call = React.useCallback(
    (...args) => {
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

export { useDebounced, useDebouncedCallback };
//# sourceMappingURL=chunk-F6NLE6XJ.js.map
//# sourceMappingURL=chunk-F6NLE6XJ.js.map