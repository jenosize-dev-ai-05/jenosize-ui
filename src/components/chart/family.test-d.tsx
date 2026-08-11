/**
 * Type-level gate for the chart family — runs under `pnpm typecheck`.
 *
 * **Every `@ts-expect-error` below MUST error.** If a guarantee regresses, TypeScript reports the
 * unused suppression and the build goes red — which is what turns "no prop is ever dead" and "a key
 * must name a column" from prose into a proof.
 *
 * There are no runtime assertions here; the file is never executed.
 */

import { token } from "../../lib/token";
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
/*  `color` and `palette` are OPEN — the guarantee moved to `token()`          */
/* -------------------------------------------------------------------------- */

/* This used to be the opposite assertion: `color` was a closed union over six hues, because the
 * colour travelled as a Tailwind class and a computed class emits nothing. It travels as a
 * `style={{ color }}` VALUE now, so any CSS colour paints and the union would only be a ceiling.
 * What a type can still prove lives one level down, in `token()`. */

export const colorTakesAnyCssColour = (
  <>
    <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop", color: "#f00" }]} />
    <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop", color: "oklch(62% 0.21 25)" }]} />
    <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop", color: token("utility-green-600") }]} />
  </>
);

export const paletteTakesAnyLength = (
  <>
    {/* `[]` is the default — the brand ramp — not a type error and not an empty palette. */}
    <AreaChart data={rows} x="month" series={[{ key: "desktop", label: "Desktop" }]} palette={[]} />
    {/* Nine colours. The old six-hue union could not express this at all. */}
    <PieChart data={slices} palette={["#e11d48", "#0ea5e9", "#16a34a", "#f59e0b", "#8b5cf6", "#14b8a6", "#ec4899", "#64748b", "#a16207"]} />
  </>
);

export const paletteIsNotAName = (
  // @ts-expect-error — `palette` is a LIST of colours; the named ramps are gone, `[]` is the default
  <PieChart data={slices} palette="categorical" />
);

/* `token()`'s union is where the closed vocabulary went. It is GENERATED from theme.css, so it
 * cannot drift from what the stylesheet declares — which is the whole reason a typo here has to be
 * a compile error: `var(--color-nope)` is valid CSS and fails silently at paint time. */
export const tokenTakesADeclaredRole = token("utility-blue-600");

export const tokenRejectsAnUndeclaredRole =
  // @ts-expect-error — `pink` is a hue theme.css does not declare, so the var would resolve to nothing
  token("utility-pink-600");

export const tokenRejectsTheStockPalette =
  // @ts-expect-error — Tailwind's own ramp is not in `@theme`, so it is only EMITTED when a class pulls it in
  token("neutral-950");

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
