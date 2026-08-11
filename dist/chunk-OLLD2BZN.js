import { seriesColor, useSeriesColors, paletteLength } from './chunk-22M75A3N.js';
import * as React from 'react';

function usePolarData(component, data, palette) {
  const resolve = React.useCallback((i) => seriesColor(data[i]?.color, i, palette), [data, palette]);
  const colors = useSeriesColors(component, data.length, resolve, paletteLength(palette));
  return React.useMemo(() => {
    const rows = [];
    const legendItems = [];
    const colorMap = {};
    const labelMap = {};
    for (const [i, datum] of data.entries()) {
      const color = colors[i] ?? "";
      rows.push({ name: datum.label, value: datum.value, style: { color } });
      legendItems.push({ label: datum.label, color });
      colorMap[datum.label] = color;
      labelMap[datum.label] = datum.label;
    }
    return { rows, legendItems, colorMap, labelMap };
  }, [data, colors]);
}
function resolveMax(max, values) {
  if (max !== "auto") return max;
  let largest = 0;
  for (const v of values) {
    if (Number.isFinite(v) && v > largest) largest = v;
  }
  return largest > 0 ? largest : 1;
}

export { resolveMax, usePolarData };
//# sourceMappingURL=chunk-OLLD2BZN.js.map
//# sourceMappingURL=chunk-OLLD2BZN.js.map