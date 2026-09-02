"use client";

/**
 * The text alternative — **the replacement coverage for a gate that reports a false green**, and,
 * separately, a second product.
 *
 * A WebGL canvas is opaque to assistive tech and `pnpm check:component`'s axe assertion goes green
 * either way: in jsdom the engine is mocked so axe audits the chrome and never the map, and even in a
 * real browser **axe passes a labelled `<canvas>`** — an element with an `aria-label` and no
 * accessible content is not a violation it can see. So this is not "extra a11y polish"; it is the
 * only rendering of the data that exists for a screen reader, a search index, or a server.
 *
 * ## The failure to avoid is precise
 *
 * 50,000 points × ~4 DOM nodes per row is **~200,000 nodes**. That is not an accessible table, it is a
 * hostile one: the browser builds an accessibility tree over all of it, `axe.run()` takes seconds, and
 * the reader gets a virtual cursor they cannot escape. **A summary is not a downgrade from that — for
 * 50,000 rows it is the only reading that exists.** So the projection decides by BUDGET, not by kind:
 *
 * | condition | projection |
 * | --------- | ---------- |
 * | `renderedCount ≤ ROW_BUDGET` | **enumerate** — a semantic `<table>` for a choropleth, a `<ul>` otherwise |
 * | `renderedCount > ROW_BUDGET` | **summarise ＋ reach** — the count, the range, the ten extremes, then a `<details>` that mounts the rest on demand |
 * | `kind === "heatmap"` | **always summarise** — a density surface has no features to enumerate |
 * | `kind === "raster"` | **label ＋ attribution only** — an image has no data, and claiming otherwise is the false green this file exists to prevent |
 * | `visible === false` | **`hidden`** — not `sr-only`. The layer is genuinely not being shown, and the two spellings mean different things |
 *
 * ## Why the extremes, and why `<details>`
 *
 * For 50,000 points, *"the ten largest"* answers the question a sighted reader answers by looking;
 * *"rows 1–50,000 in id order"* answers nothing. And `<details>` works with **no JavaScript at all**,
 * which is what makes the server render genuinely useful rather than a placeholder.
 *
 * ## D2 — the thing nobody else can offer
 *
 * We hold the ROWS in a canonical form. deck.gl, react-map-gl and kepler take *layers* and *styles*,
 * so they have nothing to project and nothing to export. "Copy data" is therefore free here and
 * impossible there, and it is what half the people looking at a choropleth actually want.
 */
import { useCallback, useState } from "react";

import { cn } from "../../lib/cn";
import { Button } from "../button/Button";

import type { MAP_LABELS } from "./labels";
import type { MapLayerProjection } from "./projection";
import type { LabelReader } from "../../lib/labels";

/**
 * How many rows one layer may enumerate.
 *
 * **A page budget, not a table budget.** Three layers at 200 each is ~600 rows and ~2,400 nodes —
 * comparable to a long `<Table>` page the library already ships. At 2,000 each it is 24,000 nodes on
 * a page the visual audit already measured as the fragile one.
 *
 * It is a **starting budget, not a measurement**, and this file will not pretend otherwise — the old
 * plan's invented 500-marker ceiling is the cautionary tale. The experiment that fixes it: a
 * five-layer fixture at 100 / 200 / 500 / 2,000 / 10,000 rows, measuring node count, `axe.run()` wall
 * time and VoiceOver time-to-first-row; set the threshold where `axe.run()` crosses 1s or total page
 * nodes cross 5,000, whichever comes first.
 */
export const ROW_BUDGET = 200;

/** How many extremes a summarised section lists. Ten is what a "top" list is: enough to see a shape,
 *  short enough to hear read aloud. */
const EXTREMES = 10;

export interface TextAlternativeProps {
  readonly id: string;
  readonly projections: readonly MapLayerProjection[];
  readonly labels: LabelReader<typeof MAP_LABELS>;
  /** `"visible"` renders it as real content below the map — which is the right answer on a phone, and
   *  the only answer when WebGL is unavailable. */
  readonly visible: boolean;
  /** The kind's own word, already localised. */
  readonly kindLabel: (kind: MapLayerProjection["kind"]) => string;
}

/** One row of the projection, whatever produced it. */
interface Row {
  readonly key: string;
  readonly name: string;
  readonly text: string;
  /** For ordering the extremes. `undefined` for a category, which has no magnitude. */
  readonly magnitude?: number;
}

function rowsOf(projection: MapLayerProjection, labels: LabelReader<typeof MAP_LABELS>): readonly Row[] {
  switch (projection.kind) {
    case "choropleth": {
      const outcomes = projection.join?.outcomes ?? [];
      return outcomes.map((outcome) => {
        const name = projection.nameByKey.get(outcome.key) ?? outcome.key;
        if (outcome.measure.kind === "value")
          return { key: outcome.key, name, text: projection.format(outcome.measure.value), magnitude: outcome.measure.value };
        if (outcome.measure.kind === "category") return { key: outcome.key, name, text: outcome.measure.category };
        return { key: outcome.key, name, text: labels.noData };
      });
    }
    case "points": {
      return projection.points.map((point) => ({
        key: point.key,
        name: point.name ?? point.key,
        text: point.magnitude === undefined ? `${point.position[1].toFixed(4)}, ${point.position[0].toFixed(4)}` : String(point.magnitude),
        magnitude: point.magnitude,
      }));
    }
    case "lines": {
      return projection.lines.map((line) => ({ key: line.key, name: line.name ?? line.key, text: `${line.path.length} points` }));
    }
    case "areas": {
      return projection.features.features.map((feature, index) => ({
        key: String(feature.id ?? index),
        name: projection.names[index] ?? String(index),
        text: projection.toneByIndex[index] ?? "",
      }));
    }
    case "heatmap":
    case "raster": {
      return [];
    }
  }
}

/** The rows, as a tab-separated block — D2's export, and the reason it costs nothing is that the rows
 *  are already canonical. */
function toClipboardText(label: string, rows: readonly Row[]): string {
  return [label, ...rows.map((row) => `${row.name}\t${row.text}`)].join("\n");
}

function CopyButton({ text, labels }: { readonly text: string; readonly labels: LabelReader<typeof MAP_LABELS> }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      // Reverts on its own: a permanently "Copied" button says nothing about the NEXT copy, and a
      // reader who copies twice gets no confirmation of the second.
      setTimeout(() => setCopied(false), 2000);
    });
  }, [text]);
  return (
    <Button size="sm" variant="tertiary" onClick={copy}>
      {copied ? labels.copiedData : labels.copyData}
    </Button>
  );
}

/** What the table's caption calls the CURRENT level. A choropleth walks a hierarchy and its level has
 *  its own word (จังหวัด / อำเภอ); nothing else has a level, so it answers with the layer's name. */
function levelOf(projection: MapLayerProjection): string {
  if (projection.kind === "choropleth") return projection.level.label;
  return projection.label;
}

function Table({
  projection,
  rows,
  labels,
}: {
  readonly projection: MapLayerProjection;
  readonly rows: readonly Row[];
  readonly labels: LabelReader<typeof MAP_LABELS>;
}) {
  const isChoropleth = projection.kind === "choropleth";
  const level = levelOf(projection);
  /* No `bins` means the scale is CATEGORICAL, so the value column is a category rather than a
   * number — the one place the table's header depends on which scale kind produced it. */
  const categorical = isChoropleth && projection.scale?.bins === undefined;
  return (
    <table className="w-full border-collapse text-sm">
      {/* A static choropleth has no hierarchy, so its "level" IS the layer — printing both gives
          "Sales: data by Sales". The caption is layer-qualified AND level-qualified only when those
          are two different things, which is what a drilling map makes them. */}
      <caption className="sr-only">
        {level === projection.label
          ? labels.summaryOf({ count: String(rows.length), layer: projection.label })
          : labels.tableCaption({ layer: projection.label, level })}
      </caption>
      <thead>
        <tr>
          <th scope="col" className="border-b border-secondary px-2 py-1 text-left font-medium text-secondary">
            {labels.tableRegionColumn}
          </th>
          <th scope="col" className="border-b border-secondary px-2 py-1 text-right font-medium text-secondary">
            {categorical ? labels.tableCategoryColumn : labels.tableValueColumn}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <th scope="row" className="border-b border-secondary px-2 py-1 text-left font-normal text-primary">
              {row.name}
            </th>
            <td className="border-b border-secondary px-2 py-1 text-right text-secondary tabular-nums">{row.text}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The non-tabular projection — a `<ul>`, for every kind whose rows are not a value per region.
 *
 * **`aria-label` on the list is `markerList`, and wiring it is a bug fix.** The key shipped with the
 * doc comment *"the list that IS the accessible rendering of a point layer"* and was read by nothing,
 * so the list was an unnamed group: a screen-reader user landing on it heard "list, 90 items" with no
 * word for what the items were. `pnpm i18n:check`'s dead-key rule is what surfaced it — the same rule
 * caught four of this component's five unwired announcements.
 */
function List({ rows, labels }: { readonly rows: readonly Row[]; readonly labels: LabelReader<typeof MAP_LABELS> }) {
  return (
    <ul aria-label={labels.markerList} className="flex flex-col gap-0.5 text-sm">
      {rows.map((row) => (
        <li key={row.key} className="flex items-baseline justify-between gap-3">
          <span className="text-primary">{row.name}</span>
          <span className="text-secondary tabular-nums">{row.text}</span>
        </li>
      ))}
    </ul>
  );
}

function Section({
  projection,
  labels,
  kindLabel,
  visible,
}: {
  readonly projection: MapLayerProjection;
  readonly labels: LabelReader<typeof MAP_LABELS>;
  readonly kindLabel: (kind: MapLayerProjection["kind"]) => string;
  readonly visible: boolean;
}) {
  const heading = labels.layerSection({ layer: projection.label, kind: kindLabel(projection.kind) });

  // `hidden`, not `sr-only`. The layer is genuinely not being shown, and telling a screen-reader user
  // about data the sighted reader has switched off is a different map.
  if (!projection.visible) {
    return (
      <section hidden>
        <h3>{heading}</h3>
        <p>{labels.hiddenLayer({ layer: projection.label })}</p>
      </section>
    );
  }

  if (projection.kind === "raster") {
    return (
      <section>
        <h3 className={cn(visible && "text-sm font-semibold text-secondary")}>{heading}</h3>
        <p className={cn(visible && "text-sm text-tertiary")}>{labels.rasterOnly({ layer: projection.label })}</p>
      </section>
    );
  }

  if (projection.kind === "heatmap") {
    return (
      <section>
        <h3 className={cn(visible && "text-sm font-semibold text-secondary")}>{heading}</h3>
        <p className={cn(visible && "text-sm text-tertiary")}>{labels.densityOnly({ layer: projection.label, count: String(projection.renderedCount) })}</p>
      </section>
    );
  }

  const rows = rowsOf(projection, labels);
  const enumerate = rows.length <= ROW_BUDGET;
  const isTable = projection.kind === "choropleth";

  if (enumerate) {
    return (
      <section className={cn(visible && "flex flex-col gap-2")}>
        <div className={cn(visible && "flex items-center justify-between gap-3")}>
          <h3 className={cn(visible && "text-sm font-semibold text-secondary")}>{heading}</h3>
          {visible ? <CopyButton text={toClipboardText(projection.label, rows)} labels={labels} /> : null}
        </div>
        {isTable ? <Table projection={projection} rows={rows} labels={labels} /> : <List rows={rows} labels={labels} />}
      </section>
    );
  }

  /* Over budget: summarise, then REACH. The extremes are what the summary is FOR — they answer the
   * question a sighted reader answers by looking. */
  const ranked = [...rows];
  ranked.sort((a, b) => (b.magnitude ?? 0) - (a.magnitude ?? 0));
  const top = ranked.slice(0, EXTREMES);
  const magnitudes = rows.flatMap((row) => (row.magnitude === undefined ? [] : [row.magnitude]));
  const low = magnitudes.length > 0 ? Math.min(...magnitudes) : undefined;
  const high = magnitudes.length > 0 ? Math.max(...magnitudes) : undefined;
  const format: (value: number) => string = projection.kind === "choropleth" ? projection.format : String;

  return (
    <section className={cn(visible && "flex flex-col gap-2")}>
      <div className={cn(visible && "flex items-center justify-between gap-3")}>
        <h3 className={cn(visible && "text-sm font-semibold text-secondary")}>{heading}</h3>
        {visible ? <CopyButton text={toClipboardText(projection.label, rows)} labels={labels} /> : null}
      </div>
      <p className={cn(visible && "text-sm text-tertiary")}>
        {labels.summaryOf({ count: String(rows.length), layer: projection.label })}
        {low !== undefined && high !== undefined ? ` ${labels.rangeOf({ from: format(low), to: format(high) })}` : null}
      </p>
      <h4 className={cn(visible && "text-xs font-semibold text-tertiary")}>{labels.topN({ n: String(EXTREMES) })}</h4>
      <List rows={top} labels={labels} />
      {/* `<details>` works with NO JavaScript, which is what makes the server render real content
          rather than a placeholder — and it is what keeps the full set REACHABLE without paying for
          200,000 nodes at rest. */}
      <details>
        <summary className={cn(visible && "cursor-pointer text-sm text-brand-secondary")}>{labels.showAllRows({ count: String(rows.length) })}</summary>
        {isTable ? <Table projection={projection} rows={rows} labels={labels} /> : <List rows={rows} labels={labels} />}
      </details>
    </section>
  );
}

export function TextAlternative({ id, projections, labels, visible, kindLabel }: TextAlternativeProps) {
  return (
    <div id={id} className={visible ? "flex flex-col gap-4 border-t border-secondary px-4 py-4" : "sr-only"}>
      <h2 className={cn(visible && "text-sm font-semibold text-primary")}>{labels.tableHeading}</h2>
      {projections.map((projection) => (
        <Section key={projection.id} projection={projection} labels={labels} kindLabel={kindLabel} visible={visible} />
      ))}
    </div>
  );
}
