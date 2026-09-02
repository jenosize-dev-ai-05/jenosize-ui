import * as React from "react";

import { Card } from "../../src";

import { DATA_SCALE_TOKENS, TONE_FILL_TOKENS, useThemeTokens } from "./useThemeTokens";

import type { MapTone } from "../../src";

/**
 * The poster — **a deterministic SVG projected from the same fixture and the same colours as the
 * map it stands in for.**
 *
 * It is not a placeholder. There is nothing for it to drift *against*: it takes the same
 * FeatureCollection and the same `key → colour` map the WebGL fill is built from, so a re-binned
 * fixture re-renders both. What it lacks is interaction and a basemap, which is precisely what a
 * fullPage layout screenshot does not need.
 *
 * ## Why Web Mercator by hand, in twenty lines
 *
 * The alternative is a projection library, and the map already carries a 281 kB engine it must not
 * load to draw a still. Mercator's forward transform is two expressions, it is exactly what MapLibre
 * itself uses, and matching it is what makes the poster and the canvas frame the same geometry the
 * same way.
 *
 * ## The poster takes BANDS, not colours
 *
 * It used to take a resolved `key → colour` map, which meant the caller had to know the theme — and
 * the caller hard-coded `"light"`. Since `captureBeyondViewport` does not scroll, twelve of the
 * thirteen maps in the page's dark `fullPage` baseline are posters, so the dark baseline recorded
 * light-mode ink.
 *
 * The split now matches the component's own: **binning is DATA and happens once; colour is THEME and
 * is resolved here**, off this element, by `useThemeTokens` — which sees the app's toggle and
 * `ExampleBlock`'s per-block preview alike, because that is what the cascade does.
 */
export interface StaticMapProps {
  /** The geometry to draw. Anything with `features[].geometry.coordinates` — Polygon and
   *  MultiPolygon are what a choropleth ships. */
  features: { readonly features: readonly { readonly geometry?: unknown; readonly properties?: Readonly<Record<string, unknown>> | null }[] };
  /** Which property carries the join key. */
  joinProperty: string;
  /**
   * Join key → which CLASS of the five-stop scale the feature falls in.
   *
   * A key that is absent is drawn UNFILLED, which is exactly what the map does for an unjoined
   * feature — the poster must not invent a colour the canvas does not paint. A band index rather than
   * a colour, because which class a value belongs to is a fact about the DATA and does not change
   * with the theme, while the ink does.
   */
  bandByKey: ReadonlyMap<string, number>;
  /** Points drawn as dots over the polygons, for a story whose claim is a second layer. `tone` is the
   *  library's own closed union, resolved here per theme — never a hex from the call site. */
  points?: readonly { readonly position: readonly [number, number]; readonly tone: MapTone }[];
  /** Layout only — the same height class the real map gets. */
  className?: string;
  /** Announced to a reader who reaches the poster instead of the map. */
  label: string;
  children?: React.ReactNode;
}

const RADIANS = Math.PI / 180;

/** Web Mercator forward, normalised to `0..1`. `y` clamps at ±85.05°, where the projection diverges. */
function project(lng: number, lat: number): readonly [number, number] {
  const clamped = Math.max(-85.05, Math.min(85.05, lat));
  const x = (lng + 180) / 360;
  const sin = Math.sin(clamped * RADIANS);
  const y = 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  return [x, y];
}

/** Every ring in a geometry, at whatever depth Polygon / MultiPolygon nests them. Keyed on "is this a
 *  pair of numbers" rather than on the geometry type — one walker instead of a switch that has to
 *  grow a case per type. */
function rings(node: unknown, out: (readonly [number, number])[][] = []): (readonly [number, number])[][] {
  if (!Array.isArray(node)) return out;
  const first = node[0];
  if (Array.isArray(first) && typeof first[0] === "number" && typeof first[1] === "number") {
    out.push(node as (readonly [number, number])[]);
    return out;
  }
  for (const child of node) rings(child, out);
  return out;
}

export function StaticMap({ features, joinProperty, bandByKey, points, className, label, children }: StaticMapProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const scale = useThemeTokens(ref, DATA_SCALE_TOKENS);
  const toneNames = React.useMemo(() => [...new Set((points ?? []).map((point) => point.tone))], [points]);
  const toneValues = useThemeTokens(
    ref,
    React.useMemo(() => toneNames.map((tone) => TONE_FILL_TOKENS[tone]), [toneNames])
  );
  const toneFill = React.useMemo(() => new Map(toneNames.map((tone, i) => [tone, toneValues[i] ?? ""])), [toneNames, toneValues]);

  const drawn = React.useMemo(() => {
    const shapes: { key: string; path: string; fill: string | undefined }[] = [];
    let west = Infinity;
    let south = Infinity;
    let east = -Infinity;
    let north = -Infinity;

    const projected: { key: string; rings: (readonly [number, number])[][] }[] = [];
    for (const feature of features.features) {
      const key = String(feature.properties?.[joinProperty] ?? "");
      const own = rings((feature.geometry as { coordinates?: unknown } | undefined)?.coordinates).map((ring) =>
        ring.map(([lng, lat]) => {
          const [x, y] = project(lng, lat);
          west = Math.min(west, x);
          east = Math.max(east, x);
          south = Math.min(south, y);
          north = Math.max(north, y);
          return [x, y] as const;
        })
      );
      projected.push({ key, rings: own });
    }

    if (!Number.isFinite(west)) return { shapes: [], dots: [], viewBox: "0 0 100 100" };

    // A uniform scale, so the poster and the canvas frame the geometry the same way — an independent
    // x/y stretch would put the same country in a different shape.
    const span = Math.max(east - west, north - south) || 1;
    const toX = (x: number) => ((x - west) / span) * 100 + (100 - ((east - west) / span) * 100) / 2;
    const toY = (y: number) => ((y - south) / span) * 100 + (100 - ((north - south) / span) * 100) / 2;

    for (const entry of projected) {
      const path = entry.rings.map((ring) => `M${ring.map(([x, y]) => `${toX(x).toFixed(2)},${toY(y).toFixed(2)}`).join("L")}Z`).join("");
      const band = bandByKey.get(entry.key);
      if (path) shapes.push({ key: entry.key, path, fill: band === undefined ? undefined : scale[Math.min(band, scale.length - 1)] });
    }

    const dots = (points ?? []).map((point, i) => {
      const [x, y] = project(point.position[0], point.position[1]);
      return { id: i, x: toX(x), y: toY(y), color: toneFill.get(point.tone) ?? "" };
    });

    return { shapes, dots, viewBox: "0 0 100 100" };
  }, [features, joinProperty, bandByKey, points, scale, toneFill]);

  return (
    <Card variant="outlined" padding="none" className={className}>
      {/* The ref sits on the element the tokens are READ from, so it resolves inside whatever theme
          this poster is rendered in — the app's, or an `ExampleBlock` previewing dark. */}
      <div ref={ref} className="relative size-full overflow-hidden rounded-xl bg-sunken">
        <svg viewBox={drawn.viewBox} preserveAspectRatio="xMidYMid meet" className="size-full" role="img" aria-label={label}>
          {drawn.shapes.map((shape, i) => (
            <path
              key={`${shape.key}-${i}`}
              d={shape.path}
              // An unfilled shape is exactly what the map paints for an unjoined feature — the poster
              // must not invent a colour the canvas does not have.
              // `transparent` covers both "unjoined" and "the tokens have not resolved yet" — the
              // first paint of a poster happens before `useLayoutEffect` runs, and an empty string
              // reaching `fill` paints BLACK, which is a worse first frame than nothing.
              fill={shape.fill || "transparent"}
              stroke="currentColor"
              strokeWidth={0.12}
              className="text-border-secondary"
            />
          ))}
          {drawn.dots.map((dot) => (
            <circle
              key={dot.id}
              cx={dot.x}
              cy={dot.y}
              r={0.7}
              fill={dot.color || "transparent"}
              stroke="currentColor"
              strokeWidth={0.2}
              className="text-bg-primary"
            />
          ))}
        </svg>
        {children}
      </div>
    </Card>
  );
}
