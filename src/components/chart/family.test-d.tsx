/**
 * Type-level gate for the chart family — runs under `pnpm typecheck`.
 *
 * **Every `@ts-expect-error` below MUST error.** If a guarantee regresses, TypeScript reports the
 * unused suppression and the build goes red — which is what turns "no prop is ever dead" and "a key
 * must name a column" from prose into a proof.
 *
 * There are no runtime assertions here; the file is never executed.
 */

import { AreaChart } from "../area-chart/AreaChart";
import { BarChart } from "../bar-chart/BarChart";
import { LineChart } from "../line-chart/LineChart";
import { PieChart } from "../pie-chart/PieChart";
import { RadarChart } from "../radar-chart/RadarChart";
import { RadialChart } from "../radial-chart/RadialChart";

const rows = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
];

const slices = [
  { label: "Direct", value: 200 },
  { label: "Organic", value: 350 },
];

/* -------------------------------------------------------------------------- */
/*  `series[].key` and `x` must name a column of `data`                        */
/* -------------------------------------------------------------------------- */

export const validKeys = <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} />;

export const typoKey = (
  // @ts-expect-error — "desktp" is not a column of `data`
  <AreaChart data={rows} x="month" series={[{ key: "desktp", label: "Desktop" }]} />
);

export const typoX = (
  // @ts-expect-error — "quarter" is not a column of `data` either
  <AreaChart data={rows} x="quarter" series={[{ key: "desktop", label: "Desktop" }]} />
);

export const typoXGroup = (
  // @ts-expect-error — `xGroup` is checked against `data` exactly like `x` is
  <BarChart data={rows} x="month" xGroup="quarter" series={[{ key: "desktop", label: "Desktop" }]} />
);

export const validXGroup = <BarChart data={rows} x="month" xGroup="mobile" series={[{ key: "desktop", label: "Desktop" }]} />;

export const pieTakesNoXGroup = (
  // @ts-expect-error — a pie has no category axis to band
  <PieChart data={slices} xGroup="label" />
);

export const typoRadarAngle = (
  // @ts-expect-error — `angle` is checked against `data` exactly like `x` is
  <RadarChart data={rows} angle="skill" series={[{ key: "desktop", label: "Desktop" }]} />
);

/**
 * The guarantee's failure mode is a WIDENED annotation, so it is pinned separately. `NoInfer` on
 * `series` is what keeps `key` bound to the annotated shape instead of re-inferring `T` from the
 * union of both props and degrading to `string`.
 */
const widened: { month: string; desktop: number }[] = rows;

export const widenedStillChecked = (
  // @ts-expect-error — still errors: `key` is bound to the annotated row shape
  <AreaChart data={widened} x="month" series={[{ key: "nope", label: "Nope" }]} />
);

/* -------------------------------------------------------------------------- */
/*  `color` is a closed union, never an open string                           */
/* -------------------------------------------------------------------------- */

export const validColor = <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop", color: "green" }]} />;

export const hexColor = (
  // @ts-expect-error — `color` is a closed union over the six declared hues, not a hex
  <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop", color: "#f00" }]} />
);

export const undeclaredHue = (
  // @ts-expect-error — `pink` is a hue `theme.css` does not declare, so it would paint nothing
  <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop", color: "pink" }]} />
);

/* -------------------------------------------------------------------------- */
/*  Six components, and NO prop is ever dead — the decision made provable      */
/* -------------------------------------------------------------------------- */

export const barHasNoCurve = (
  // @ts-expect-error — a bar cannot be interpolated; `curve` is Area's and Line's
  <BarChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} curve="linear" />
);

export const areaHasNoDashed = (
  // @ts-expect-error — `dashed` is LineChart's
  <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} dashed />
);

export const lineHasNoStacked = (
  // @ts-expect-error — a line cannot stack; `stacked` is Area's and Bar's
  <LineChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} stacked />
);

export const areaHasNoLayout = (
  // @ts-expect-error — `layout` is BarChart's; an area has no horizontal form
  <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} layout="bars" />
);

export const pieTakesNoSeries = (
  // @ts-expect-error — PieChart takes `data: ChartDatum[]`, never a `series` array
  <PieChart data={slices} series={[{ key: "desktop", label: "Desktop" }]} />
);

export const pieTakesNoHeight = (
  // @ts-expect-error — a pie's box is its diameter, so `size` sets the height and there is no `height`
  <PieChart data={slices} height={300} />
);

export const radialTakesNoX = (
  // @ts-expect-error — a gauge has no category axis
  <RadialChart data={slices} x="label" />
);

/* -------------------------------------------------------------------------- */
/*  The engine stays hidden                                                    */
/* -------------------------------------------------------------------------- */

export const noPropPassthrough = (
  // @ts-expect-error — there is no recharts prop passthrough; `margin` is geometry we own
  <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} margin={{ top: 0 }} />
);

export const noAnimateProp = (
  // @ts-expect-error — no mount animation, by decision: it is what would flake the pixel gate
  <LineChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} animate />
);

/* -------------------------------------------------------------------------- */
/*  Formatting is a FUNCTION, and `max` is a partly-named union                */
/* -------------------------------------------------------------------------- */

export const formatIsAFunction = <BarChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} formatValue={(v) => `${v}k`} />;

export const formatIsNotAString = (
  // @ts-expect-error — `formatValue` is a function, never a format STRING
  <BarChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} formatValue="0.0a" />
);

export const maxAccepts = (
  <>
    <RadialChart data={slices} max={100} />
    <RadialChart data={slices} max="auto" />
  </>
);

export const maxRejectsOtherStrings = (
  // @ts-expect-error — `max` is `number | "auto"`, not an open string
  <RadialChart data={slices} max="fit" />
);

/* -------------------------------------------------------------------------- */
/*  Flat-only: there are no compound parts to reach for                        */
/* -------------------------------------------------------------------------- */

export const noParts = (
  // @ts-expect-error — Tier A ships ZERO public parts; there is no `AreaChart.Tooltip`
  <AreaChart.Tooltip />
);
