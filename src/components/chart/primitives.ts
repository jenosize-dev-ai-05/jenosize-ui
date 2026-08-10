/**
 * **The only file in `src/` allowed to name `recharts`.**
 *
 * Same posture `src/components/date-picker/day-picker.tsx` holds with react-day-picker and
 * `src/components/table/use-table.ts` holds with @tanstack/react-table: a real dependency does the
 * rendering, and none of its vocabulary reaches a public type, a prop, a doc example or a playground
 * snippet. The gate:
 *
 * ```bash
 * grep -rn "recharts" src/ --include='*.ts' --include='*.tsx' \
 *   | grep -v "src/components/chart/primitives.ts"
 * # must return nothing but comments
 * ```
 *
 * Unlike the other two, this one is a plain BARREL rather than an adapter — recharts' components ARE
 * the render tree, so there is nothing to hide behind a hook. What it buys is still worth the file:
 * one import site, one inventory of exactly which primitives we depend on, and one place a v4 major
 * surfaces instead of six.
 *
 * Nothing may be added here without a line saying why:
 *
 * - `ReferenceLine` — the zero baseline a bar chart needs once its domain crosses zero. The
 *   reference has no negative data and therefore no answer; ours is in `Cartesian.tsx`.
 * - `Text` — the engine's own anchored text, used by the radar's custom spoke-label tick. That tick
 *   exists only to LIFT a label a few px (see `POLAR_ANGLE_TICK_LIFT`); rendering a bare `<text>`
 *   instead would mean re-deriving recharts' `verticalAnchor` cap-height maths to keep every other
 *   label where it already is, which is a lot of arithmetic to own for an offset.
 *
 * And one deliberate ABSENCE, because it looks like an oversight: **`Legend` is not here.** Every
 * chart's legend is laid out by `ChartFrame` in normal flow. Recharts lays its own out in space it
 * subtracts from the plot area, which a polar plot cannot give up — see `ChartFrame`'s `legend`
 * prop. Re-exporting it would be re-opening that door.
 */
export {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Label,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Text,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
