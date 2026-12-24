import { Cartesian } from './chunk-ZLDWYTDA.js';
import { jsx } from 'react/jsx-runtime';

function AreaChart({ fill = "gradient", band = "detached", stacked = false, curve = "monotone", ...rest }) {
  return /* @__PURE__ */ jsx(Cartesian, { ...rest, component: "AreaChart", mark: { kind: "area", fill: stacked && fill === "none" ? "solid" : fill, band, stacked, curve } });
}

export { AreaChart };
//# sourceMappingURL=chunk-CH2XMCWX.js.map
//# sourceMappingURL=chunk-CH2XMCWX.js.map