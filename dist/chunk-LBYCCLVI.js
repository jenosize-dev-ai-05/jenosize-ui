import { seriesColorClass, useSeriesColors } from './chunk-75M43ELV.js';
import * as React from 'react';

function usePolarData(component, data, palette) {
  const resolve = React.useCallback((i) => seriesColorClass(data[i]?.color, i, palette), [data, palette]);
  const colors = useSeriesColors(component, data.length, resolve);
  return React.useMemo(() => {
    const rows = [];
    const legendItems = [];
    const colorMap = {};
    const labelMap = {};
    for (const [i, datum] of data.entries()) {
      const className = colors[i] ?? "";
      rows.push({ name: datum.label, value: datum.value, className });
      legendItems.push({ label: datum.label, colorClass: className });
      colorMap[datum.label] = className;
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
//# sourceMappingURL=chunk-LBYCCLVI.js.map
//# sourceMappingURL=chunk-LBYCCLVI.js.map