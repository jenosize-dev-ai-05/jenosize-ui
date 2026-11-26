import * as React from 'react';

// src/lib/use-controllable.ts
function useControllable(controlled, uncontrolledInitial, onChange) {
  const [uncontrolled, setUncontrolled] = React.useState(uncontrolledInitial);
  const isControlled = controlled !== void 0;
  const value = isControlled ? controlled : uncontrolled;
  const set = React.useCallback(
    (next) => {
      if (!isControlled) setUncontrolled(next);
      onChange?.(next);
    },
    [isControlled, onChange]
  );
  return [value, set];
}

export { useControllable };
//# sourceMappingURL=chunk-WJB5GWAZ.js.map
//# sourceMappingURL=chunk-WJB5GWAZ.js.map