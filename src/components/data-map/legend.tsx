"use client";

/**
 * The legend — **a real part of the interface, not decoration**, and now a STACK.
 *
 * With N layers, one legend is not enough: a sales choropleth and a status-toned point layer are two
 * different keys, and merging them into one column is how a reader comes to believe a pin's colour
 * means what a polygon's colour means. So the legend is one **section per layer that has something to
 * say**, in layer order, under one heading.
 *
 * Three things every section carries, and the third is the one people forget:
 *
 * 1. a swatch per **surviving** class — bins de-duplicate, so the count is DYNAMIC and this renders
 *    what exists, never a fixed six
 * 2. the range labels, formatted by us with the resolved locale
 * 3. **a `no data` swatch, present iff at least one feature is unjoined** — without it a reader
 *    cannot tell an unjoined region from one whose value is genuinely `0`
 *
 * ## The default changed, and it is the single highest-return visual fix in the whole effort
 *
 * `legend="compact"` used to mean *collapsed behind a dropdown*, and it was the default — so a
 * choropleth could not be read at rest. `_research/R5-visual-audit.md` §F1 measures that as the
 * largest visual defect on the page. **`"stacked"` is the default now**: the key is visible.
 *
 * ## The LAYOUT and the COLLAPSE are two axes, and one union could not hold both
 *
 * Shipped, `"compact"` did not make anything compact: it rendered the identical column and merely
 * started it collapsed behind a chevron. So one member wore two jobs — the union said "layout" and did
 * "visibility" — and a caller who wanted a smaller key on a small map got a hidden one instead.
 *
 * Splitting it into a third member (`"collapsed"`) fixed the lie and kept the real defect: **a
 * layout and a collapse are INDEPENDENT questions**, so members of ONE union can only ever express a
 * subset of the cross product. `stacked + collapsed` — the full key, out of the way until asked for —
 * was unspellable, and no amount of renaming makes it spellable. AGENTS §4's test is exactly this:
 * a union is for answers that override each other; setting BOTH of these is meaningful.
 *
 * So they are two axes, travelling as ONE prop the way `useTable`'s `paginate` does — a switch and
 * its settings in one object, with `AtLeastOne` so `{}` cannot be a second spelling of the default:
 *
 * - **`layout`** — `"stacked"` (one labelled row per class, the full key) or `"compact"` (the same
 *   classes as a **contiguous ramp strip with its two ends labelled**: three lines per section
 *   instead of `1 + N`, and still readable at rest, which is the whole point).
 * - **`collapse`** — `"none"` (no toggle at all), `"open"` (a toggle, starting open) or `"closed"` (a
 *   toggle, starting collapsed). `"none"` names the off state instead of leaving it unspellable, and a
 *   legend that cannot collapse renders NO chevron — a control that cannot act is a control that lies.
 *
 * A bare string stays the common case: `"stacked"` / `"compact"` mean that layout with no collapse, and
 * `"none"` is no legend at all. `{ layout: "stacked", collapse: "closed" }` is the combination that could
 * not be written before.
 *
 * **A ramp strip is only honest for an ORDERED scale.** `range` classes have a low and a high, so
 * two end labels describe the whole strip; `category` classes do not — a nominal key compressed to a
 * bar with "first" and "last" written under it invents an order the data has no claim to. So a
 * categorical section renders its labelled rows in every layout, and `compact` is a no-op on it.
 *
 * It is **not a public part** (`TIER_A` — zero public parts), so its only knob is `DataMap`'s
 * `legend` prop plus the per-layer `legend` field — the latter being where `"expanded"` pins ONE
 * section to the full stacked rows while the rest of the stack rides the compact layout.
 */
import { useId, useState } from "react";

import { cn } from "../../lib/cn";
import { ButtonUtility } from "../button/ButtonUtility";
import { Card } from "../card/Card";
import { ChevronDownIcon, ChevronUpIcon } from "../icons/core";

import type { MAP_LABELS } from "./labels";
import type { MapLegendEntry } from "./scale";
import type { AtLeastOne } from "../../lib/at-least-one";
import type { LabelReader } from "../../lib/labels";

/** The LAYOUT a section draws in — one labelled row per class, or one ramp strip with two ends. */
export type MapLegendLayout = "stacked" | "compact";

/** The COLLAPSE, an axis of its OWN: whether the key has a toggle, and whether it starts collapsed.
 *  `"none"` names the off state rather than leaving it unspellable, and it is the default — a key
 *  that cannot be read at rest is R5 §F1's largest measured visual defect. */
export type MapLegendCollapse = "none" | "open" | "closed";

/** Both axes, when a caller needs to set them together. `AtLeastOne` in the prop makes `{}` a type
 *  error, because an empty object is a second spelling of the default (`useTable`'s `paginate`). */
export interface MapLegendOptions {
  /** @default "stacked" */
  readonly layout?: MapLegendLayout;
  /** @default "none" */
  readonly collapse?: MapLegendCollapse;
}

/** How the whole stack renders. A bare layout is the common case; `"none"` is no legend at all. */
export type MapLegendDisplay = MapLegendLayout | "none" | AtLeastOne<MapLegendOptions>;

/** Both axes, resolved. `null` IS `"none"` — there is no legend to give a layout to. */
export function resolveLegend(display: MapLegendDisplay): Required<MapLegendOptions> | null {
  if (display === "none") return null;
  // A bare layout is the whole point of the shorthand: no collapse, because a collapse is opt-in.
  if (typeof display === "string") return { layout: display, collapse: "none" };
  return { layout: display.layout ?? "stacked", collapse: display.collapse ?? "none" };
}

/** One layer's contribution. Built by the component from the projection, so the legend does no
 *  derivation of its own and cannot describe a distribution the map is not painting. */
export interface MapLegendSection {
  readonly id: string;
  readonly label: string;
  readonly entries: readonly MapLegendEntry[];
  /** Resolved per section, because a layer's own `legend: "expanded"` outranks the map's layout —
   *  the more specific statement wins, same shape as the link/labels cascades. */
  readonly layout: MapLegendLayout;
  /** The heat gradient's two ends — a density surface has no classes to enumerate. */
  readonly gradient?: readonly string[];
  readonly format: (value: number) => string;
  /** `per 100 000`, when a rate is in play. R3 row 21: a rate whose base is not stated lies quietly. */
  readonly rateSuffix?: number;
}

export interface LegendProps {
  readonly sections: readonly MapLegendSection[];
  /** The COLLAPSE only. The layout travels per section, because a layer's own `legend: "expanded"` can
   *  outrank it and the shell must not second-guess that. */
  readonly collapse: MapLegendCollapse;
  readonly labels: LabelReader<typeof MAP_LABELS>;
}

/** One swatch. A square rather than a line: a choropleth's mark is an AREA, and a legend key that
 *  does not look like the thing it explains is one more step for the reader. */
const SWATCH = "size-3 shrink-0 rounded-sm";

function entryText(entry: MapLegendEntry, labels: LabelReader<typeof MAP_LABELS>, format: (v: number) => string): string {
  switch (entry.kind) {
    case "no-data": {
      return labels.noData;
    }
    case "category": {
      return entry.label;
    }
    case "range": {
      // A collapsed class — every feature in it shares one number — reads as that number, not "5 – 5".
      if (entry.from === entry.to) return labels.binExact({ value: format(entry.from) });
      // The topmost class is open-ended in a reader's mind even when its max is the observed maximum:
      // "1,000+" is what a legend ladder says, and it stays true if tomorrow's data goes higher.
      if (entry.last) return labels.binFrom({ from: format(entry.from) });
      return labels.binRange({ from: format(entry.from), to: format(entry.to) });
    }
  }
}

/** A `no-data` swatch — an OUTLINE, because the map paints no fill there either. A tonal swatch would
 *  promise a fill the map does not draw, and at the pale end of any ramp it collides with class 0. */
function NoDataRow({ color, labels }: { readonly color: string; readonly labels: LabelReader<typeof MAP_LABELS> }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn(SWATCH, "border border-dashed bg-transparent")} style={{ borderColor: color }} aria-hidden />
      <span className="text-xs text-tertiary">{labels.noData}</span>
    </div>
  );
}

/**
 * The `compact` layout: the surviving classes as one contiguous strip, with only the two ends written
 * out. Three lines against `1 + N`, and — unlike the collapse it replaces — still a readable key.
 *
 * The classes keep their WIDTHS EQUAL (`flex-1`) rather than being sized by their numeric span: a
 * quantile scale's top class can be twenty times the width of its first, and a strip drawn to that
 * scale reads as a distribution, which is a claim about the data that a class ramp does not make.
 */
function CompactRamp({
  ranges,
  labels,
  format,
}: {
  readonly ranges: readonly Extract<MapLegendEntry, { kind: "range" }>[];
  readonly labels: LabelReader<typeof MAP_LABELS>;
  readonly format: (value: number) => string;
}) {
  const first = ranges[0];
  const last = ranges.at(-1);
  if (!first || !last) return null;

  return (
    <div className="flex flex-col gap-1">
      {/* One rounded strip, not N rounded swatches: a ramp is continuous and the corner says so. */}
      <div className="flex h-2 w-full overflow-hidden rounded-full" aria-hidden>
        {ranges.map((entry) => (
          <span key={entry.id} className="h-full flex-1" style={{ backgroundColor: entry.color }} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 text-2xs text-quaternary tabular-nums">
        <span>{format(first.from)}</span>
        {/* The topmost class reads open-ended for the same reason it does stacked — "1,000+" stays
            true if tomorrow's data goes higher. */}
        <span>{last.last ? labels.binFrom({ from: format(last.from) }) : format(last.to)}</span>
      </div>
    </div>
  );
}

function Section({ section, labels }: { readonly section: MapLegendSection; readonly labels: LabelReader<typeof MAP_LABELS> }) {
  const rate = section.rateSuffix === undefined || section.rateSuffix === 1 ? undefined : labels.rateSuffix({ per: section.format(section.rateSuffix) });

  const ranges = section.entries.filter((entry): entry is Extract<MapLegendEntry, { kind: "range" }> => entry.kind === "range");
  const noData = section.entries.find((entry) => entry.kind === "no-data");
  // Compact is a no-op on a NOMINAL key: two end labels under a strip of categories would invent an
  // order the data has no claim to. `ranges.length === entries - noData` is that test, spelled once.
  const rampable = section.layout === "compact" && ranges.length > 0 && ranges.length === section.entries.length - (noData ? 1 : 0);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-secondary">{labels.legendFor({ layer: section.label })}</span>
        {rate ? <span className="text-2xs text-quaternary">{rate}</span> : null}
      </div>

      {rampable ? (
        <>
          <CompactRamp ranges={ranges} labels={labels} format={section.format} />
          {noData ? <NoDataRow color={noData.color} labels={labels} /> : null}
        </>
      ) : section.gradient ? (
        <div className="flex flex-col gap-1">
          {/* A density surface has no classes, so its key is a continuous bar with two ends — a bin
              ramp here would promise a class boundary the paint does not have. */}
          <span className="h-2 w-full rounded-full" style={{ backgroundImage: `linear-gradient(to right, ${section.gradient.join(", ")})` }} aria-hidden />
          <div className="flex items-center justify-between text-2xs text-quaternary">
            <span>{labels.heatLow}</span>
            <span>{labels.heatHigh}</span>
          </div>
        </div>
      ) : (
        section.entries.map((entry) =>
          entry.kind === "no-data" ? (
            <NoDataRow key={entry.id} color={entry.color} labels={labels} />
          ) : (
            <div key={entry.id} className="flex items-center gap-2">
              {/* A resolved colour from the generated table, so it cannot be a class — the whole reason
                  `token()` exists is that Tailwind cannot see an interpolated class name. */}
              <span className={SWATCH} style={{ backgroundColor: entry.color }} aria-hidden />
              <span className="text-xs text-tertiary tabular-nums">{entryText(entry, labels, section.format)}</span>
            </div>
          )
        )
      )}
    </div>
  );
}

export function Legend({ sections, collapse, labels }: LegendProps) {
  // `collapse: "none"` renders NO chevron — a control that cannot act is a control that lies. Where there
  // IS one it is a real button, so it is keyboard-reachable: a key that can only be opened by pointer
  // is hidden from half its readers.
  const collapsible = collapse !== "none";
  const [open, setOpen] = useState(collapse !== "closed");
  // The collapse state is a memory of the CURRENT setting, so a `collapse` change RESETS it — React's own
  // adjust-state-during-render pattern, not an effect, because an effect would paint the stale state
  // first. Without this, a map switched to `collapse: "closed"` at runtime — a responsive layout, or our
  // own playground control — comes up already OPEN, holding a decision made about a setting that no
  // longer applies.
  const [lastCollapse, setLastCollapse] = useState(collapse);
  if (lastCollapse !== collapse) {
    setLastCollapse(collapse);
    setOpen(collapse !== "closed");
  }
  const bodyId = useId();

  if (sections.length === 0) return null;

  return (
    <Card
      variant="outlined"
      shadow="sm"
      padding="none"
      // A named area of the chrome, not a floating box: the key is one of the few things on the map a
      // reader navigates TO, and the visible heading beside it says the same word.
      role="group"
      aria-label={labels.legend}
      // `pointer-events-auto` because the overlay wrapper is `pointer-events-none`: the canvas must
      // keep every gesture that is not aimed at the chrome.
      /* `max-h-full` so the card cannot exceed the canvas, `min-h-0` so it is allowed to shrink, and
       * `flex-col` so the scrolling body below is what gives way rather than the heading. Together
       * with the overlay's own `min-h-0` (see `DataMap.tsx`), this is what stops a two-layer stack
       * running off the bottom of a short map. */
      className="pointer-events-auto flex max-h-full min-h-0 max-w-60 min-w-40 flex-col"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <span className="text-xs font-semibold text-secondary">{labels.legend}</span>
        {collapsible ? (
          <ButtonUtility
            size="xs"
            variant="tertiary"
            icon={open ? <ChevronUpIcon /> : <ChevronDownIcon />}
            tooltip={open ? labels.hideLegend : labels.showLegend}
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((v) => !v)}
          />
        ) : null}
      </div>

      {open ? (
        // `min-h-0` for the same reason the card needs it: without it this body will not shrink, so
        // `overflow-y-auto` never engages and the stack pushes past the canvas instead of scrolling.
        // `max-h-72` stays as the ceiling on a TALL map, where the legend should not become a column.
        <div id={bodyId} className="flex max-h-72 min-h-0 flex-col gap-3 overflow-y-auto px-3 pb-3">
          {sections.map((section) => (
            <Section key={section.id} section={section} labels={labels} />
          ))}
        </div>
      ) : null}
    </Card>
  );
}
