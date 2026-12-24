import { useScrollFade } from './chunk-O2LG3PNI.js';
import * as React from 'react';

function useControlScrollFade(enabled, axis = "horizontal", externalRef) {
  const localRef = React.useRef(null);
  const ref = externalRef ?? localRef;
  const { maskImage } = useScrollFade(ref, { axis, enabled });
  return {
    ref,
    style: maskImage ? { maskImage, WebkitMaskImage: maskImage } : void 0
  };
}

export { useControlScrollFade };
//# sourceMappingURL=chunk-7EUAMHMU.js.map
//# sourceMappingURL=chunk-7EUAMHMU.js.map