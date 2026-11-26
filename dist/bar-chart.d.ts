import * as React from 'react';
import { B as BarLayout } from './Cartesian-ZIKPEYWP.js';
import { C as CartesianChartBaseProps } from './types-BoZ6XeLB.js';
import './labels-CuSlirP_.js';
import './tooltip-surface-C2I9o2QM.js';

interface BarChartProps<T extends object> extends CartesianChartBaseProps<T> {
    /** Stack the series instead of grouping them side by side. @default false */
    stacked?: boolean;
    /**
     * `"columns"` = upright bars. `"bars"` = horizontal.
     *
     * Ours, not the engine's: recharts spells upright bars `layout="vertical"`, which reads backwards
     * to every human. The mapping lives in ONE table (`BAR_LAYOUT` in `shared.ts`), which also owns
     * the axis-role swap that comes with it.
     *
     * @default "columns"
     */
    layout?: BarLayout;
}
/**
 * Discrete quantities over a category axis, grouped or stacked.
 *
 * Bar width, the rounded cap and the gap are geometry, not caller choice — they derive from the
 * reference's own values and are not exposed as props.
 *
 * Built on a hidden recharts engine — none of its vocabulary is public, there are no compound parts
 * and there is no prop passthrough.
 */
declare function BarChart<T extends object>({ stacked, layout, ...rest }: BarChartProps<T>): React.JSX.Element;

export { BarChart, type BarChartProps, BarLayout };
