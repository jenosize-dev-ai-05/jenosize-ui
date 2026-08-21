import * as React from 'react';
import { C as CartesianChartBaseProps, b as ChartCurve } from './types-DYFl0CEB.js';
import './labels-C992bt7G.js';
import './tooltip-surface-C2I9o2QM.js';

interface LineChartProps<T extends object> extends CartesianChartBaseProps<T> {
    /** @default "monotone" */
    curve?: ChartCurve;
    /**
     * A dashed stroke (`"6 4"`, butt cap). The reference dots this instead (`"0.1 8"` + round caps),
     * which works where ONE series is dashed against a solid one; per chart it turns every line into
     * scatter — see `LINE_DASH` in `../chart/shared`.
     *
     * There is deliberately **no per-series `dashed`.** One series dashed and two solid is a
     * distinction the legend cannot express, because the swatch is a filled dot. If a caller needs it,
     * that is the signal to add a `variant` to `ChartSeries` — deliberately, later.
     *
     * @default false
     */
    dashed?: boolean;
    /** Show a dot at every point, not only the hovered one. @default false */
    dots?: boolean;
}
/**
 * An unfilled trend over a category axis.
 *
 * Renders a real `<Line>` rather than an area with `fill="none"` — the reference shares one chart
 * for both because its demos share one file; we have two components, and the honest primitive also
 * means a line never carries an area's clip hack.
 *
 * Built on a hidden recharts engine — none of its vocabulary is public, there are no compound parts
 * and there is no prop passthrough.
 */
declare function LineChart<T extends object>({ curve, dashed, dots, ...rest }: LineChartProps<T>): React.JSX.Element;

export { LineChart, type LineChartProps };
