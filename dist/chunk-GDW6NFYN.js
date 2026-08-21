import { Cartesian } from './chunk-OIPFTJS6.js';
import { jsx } from 'react/jsx-runtime';

function LineChart({ curve = "monotone", dashed = false, dots = false, ...rest }) {
  return /* @__PURE__ */ jsx(Cartesian, { ...rest, component: "LineChart", mark: { kind: "line", dashed, dots, curve } });
}

export { LineChart };
//# sourceMappingURL=chunk-GDW6NFYN.js.map
//# sourceMappingURL=chunk-GDW6NFYN.js.map