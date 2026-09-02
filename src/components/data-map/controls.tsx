"use client";

/**
 * The map's chrome — the breadcrumb, the camera controls and the layers panel.
 *
 * **All ours, and the reason changed.** `docs/components/map.md` used to ban MapLibre's own
 * `NavigationControl` / `GeolocateControl` / `FullscreenControl` / `ScaleControl` on the grounds that
 * they *"hard-code English `aria-label`s a caller cannot reach"*. Correction C1 found that false:
 * the engine ships `MapOptions.locale`, a patch table of 26 namespaced string ids, and the labels
 * cascade now feeds it. The decision stands on **design consistency** instead — one focus ring, one
 * icon set, one token vocabulary — which is a better reason and is the one that survives scrutiny.
 *
 * Two constraints every control here keeps:
 *
 * - **44px targets on a coarse pointer.** See `TARGET` below.
 * - **`pointer-events-auto` per child**, because the overlay wrapper is `pointer-events-none`: the
 *   canvas must keep every gesture that is not aimed at a control.
 */
import { useEffect, useState } from "react";

import { ButtonUtility } from "../button/ButtonUtility";
import { Card } from "../card/Card";
import { Checkbox } from "../checkbox/Checkbox";
import { ChevronLeftIcon, CrosshairIcon, LayersIcon, MaximizeIcon, MinimizeIcon, MinusIcon, PlusIcon, RotateCcwIcon } from "../icons/core";
import { Popover } from "../popover/Popover";

import type { MapControl } from "./DataMap";
import type { MAP_LABELS } from "./labels";
import type { UseMapViewResult } from "./use-map-view";
import type { LabelReader } from "../../lib/labels";

/**
 * The 44px touch target, applied where it is needed and nowhere else.
 *
 * `ButtonUtility` at `sm` is a 32px box (`p-1.5` ＋ a 20px glyph) — right on a desktop dashboard,
 * below the WCAG 2.5.5 AAA / Apple HIG floor on a phone, which `25-mobile-and-touch.md` measured as
 * failing *exactly where a map matters most* (someone standing outside holding one). `pointer-coarse`
 * is the honest query: it asks about the INPUT, not the viewport width, so a tablet with a mouse and
 * a phone in landscape both get the right answer where a `sm:` breakpoint would not.
 *
 * Spelled as `className` because it is padding, i.e. layout — the one thing `className` is for — and
 * `cn()` merges it LAST so it wins over the button's own step.
 */
const TARGET = "pointer-events-auto pointer-coarse:p-3";

export interface MapChromeProps {
  readonly view: UseMapViewResult;
  readonly controls: readonly MapControl[];
  readonly labels: LabelReader<typeof MAP_LABELS>;
  /** The map's own root — what `fullscreen` presents. The ROOT rather than the canvas, so the legend,
   *  the breadcrumb, the popup and the time bar all travel with it. */
  readonly root: HTMLElement | null;
  /** The component's own locale-aware formatter, threaded rather than rebuilt: the layers panel
   *  prints a rendered count, and every other number a reader sees goes through this one. */
  readonly formatNumber: (value: number) => string;
}

export function MapChrome({ view, controls, labels, root, formatNumber }: MapChromeProps) {
  const has = (control: MapControl) => controls.includes(control);
  const trail = view.drill.frames;

  return (
    <div className="flex items-start justify-between gap-3">
      {trail.length > 1 ? <Breadcrumb view={view} labels={labels} /> : <span />}

      <div className="pointer-events-auto flex items-start gap-1">
        {has("layers") && view.layers.length > 1 ? <LayersPanel view={view} labels={labels} formatNumber={formatNumber} /> : null}
        <div className="flex flex-col gap-1">
          {has("zoom") ? (
            <>
              <ButtonUtility
                size="sm"
                className={TARGET}
                icon={<PlusIcon />}
                tooltip={labels.zoomIn}
                onClick={() => view.setCamera({ zoom: view.camera.zoom + 1 })}
              />
              <ButtonUtility
                size="sm"
                className={TARGET}
                icon={<MinusIcon />}
                tooltip={labels.zoomOut}
                onClick={() => view.setCamera({ zoom: view.camera.zoom - 1 })}
              />
            </>
          ) : null}
          {has("fitData") ? (
            <ButtonUtility size="sm" className={TARGET} icon={<CrosshairIcon />} tooltip={labels.fitToData} onClick={() => view.fitTo("data")} />
          ) : null}
          {has("reset") ? (
            // A RETURN arrow, not the expand glyph it used to wear. `reset` puts the camera back where
            // the map opened; `fullscreen` is the one that expands, and the two shared an icon for as
            // long as only one of them existed.
            <ButtonUtility size="sm" className={TARGET} icon={<RotateCcwIcon />} tooltip={labels.resetView} onClick={() => view.resetView()} />
          ) : null}
          {has("fullscreen") ? <FullscreenButton root={root} labels={labels} /> : null}
        </div>
      </div>
    </div>
  );
}

/**
 * Full screen — the one control that was in the union, in the labels, and in the docs, and rendered
 * nowhere.
 *
 * It presents the **root**, not the canvas: everything the reader needs (legend, breadcrumb, popup,
 * time bar) is a child of that element, and presenting the canvas alone would blank all of it. The
 * `tooltip` is dropped while presenting because Base UI portals it to `document.body`, which the
 * fullscreen element is not an ancestor of — a portalled surface is invisible under native full
 * screen, so the name has to travel on the button itself instead.
 */
function FullscreenButton({ root, labels }: { readonly root: HTMLElement | null; readonly labels: LabelReader<typeof MAP_LABELS> }) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    // The state is the DOCUMENT's, not ours: Escape and the browser's own chrome both exit without
    // going through the button, so a local boolean would desynchronise on the first Escape.
    const sync = () => setActive(document.fullscreenElement === root);
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [root]);

  if (!root || typeof document === "undefined" || !document.fullscreenEnabled) return null;
  const label = active ? labels.exitFullscreen : labels.fullscreen;
  return (
    <ButtonUtility
      size="sm"
      className={TARGET}
      icon={active ? <MinimizeIcon /> : <MaximizeIcon />}
      // No `tooltip` while presenting — see the header. `aria-label` carries the name in both states,
      // so the control is never nameless.
      {...(active ? {} : { tooltip: label })}
      aria-label={label}
      aria-pressed={active}
      onClick={() => {
        // Both sides can reject — a browser may refuse the request outside a user gesture, and
        // `exitFullscreen` throws if nothing is presenting. Neither is worth an error to the caller.
        if (active) void document.exitFullscreen().catch(() => {});
        else void root.requestFullscreen().catch(() => {});
      }}
    />
  );
}

/**
 * The drill trail.
 *
 * Built from frames whose labels were captured **at drill time**, not looked up now: once the
 * component has swapped to the child level the parent's collection may have been evicted from the
 * bounded cache, so nothing can answer "what was this province called" retroactively. Record the fact
 * when you have it.
 */
function Breadcrumb({ view, labels }: { readonly view: UseMapViewResult; readonly labels: LabelReader<typeof MAP_LABELS> }) {
  const trail = view.drill.frames;
  return (
    <Card variant="outlined" shadow="sm" padding="none" className="pointer-events-auto">
      <nav className="flex items-center gap-1 px-2 py-1.5">
        <ButtonUtility size="xs" variant="tertiary" icon={<ChevronLeftIcon />} tooltip={labels.drillUp} onClick={() => view.drillUp()} />
        {trail.map((frame, index) => {
          const current = index === trail.length - 1;
          /* The ROOT crumb has no `parentLabel` — nothing was drilled INTO to reach it — and this
             fell back to `labels.legend`, so the first crumb of every trail read "Legend". */
          const label = frame.parentLabel ?? labels.drillRoot;
          return (
            <span key={`${frame.level}-${index}`} className="flex items-center gap-1">
              {index > 0 ? <span className="text-xs text-quaternary">/</span> : null}
              {current ? (
                // Where you already are: a control to here is a no-op that would still take a tab
                // stop, so it is marked and left inert.
                <span className="rounded-sm px-1 text-xs font-semibold text-primary" aria-current="page">
                  {label}
                </span>
              ) : (
                /* A real destination. `drillUp(index)` jumps straight to that DEPTH — these were
                   inert `<span>`s, so a four-level trail took three presses of the back button to
                   get home and the crumbs were decoration. */
                <button
                  type="button"
                  className="rounded-sm px-1 text-xs text-tertiary outline-focus-ring hover:text-secondary_hover focus-visible:outline-2 focus-visible:outline-offset-2"
                  aria-label={labels.drillTo({ level: label })}
                  onClick={() => view.drillUp(index)}
                >
                  {label}
                </button>
              )}
            </span>
          );
        })}
      </nav>
    </Card>
  );
}

/**
 * The layers panel — R3 row 1's *"with a toggle"* half, and the affordance that only works because
 * `layers` lives on the hook.
 *
 * With `layers` as a prop this control would have nothing to write to: it would either ship dead or
 * force every caller to wire `onLayerToggle` and re-derive the array. `view.setLayerVisible()` exists
 * because the state has an owner.
 */
function LayersPanel({
  view,
  labels,
  formatNumber,
}: {
  readonly view: UseMapViewResult;
  readonly labels: LabelReader<typeof MAP_LABELS>;
  readonly formatNumber: (value: number) => string;
}) {
  /* A real `<Popover>`, not the hand-rolled `absolute` div this was.
   *
   * That div had no outside-click dismiss, no Escape, no focus return and an `aria-expanded` with
   * nothing to control — so the panel stayed open until you found the button again, and a keyboard
   * user who tabbed past it had no way back. Every one of those comes free here, and the library
   * already ships the surface: a bespoke floating panel beside `<Popover>` is the "two ways to write
   * the same thing" the compound rule exists to refuse.
   *
   * `size="panel"` because this is content-shaped — a column of the caller's own layer names — and
   * the listbox cap would scroll a five-layer map for no reason. */
  return (
    <Popover
      size="panel"
      padding="sm"
      side="bottom"
      align="end"
      trigger={<ButtonUtility size="sm" className={TARGET} icon={<LayersIcon />} tooltip={labels.layers} />}
    >
      <div className="flex w-56 flex-col gap-2">
        <span className="text-xs font-semibold text-secondary">{labels.layers}</span>
        {view.layers.map((layer) => (
          <Checkbox
            key={layer.id}
            size="md"
            checked={layer.visible}
            label={layer.label}
            // The rendered count, not the supplied one — 15,000 clustered points render ~60
            // bubbles, and telling a reader "15,000" beside a map showing 60 marks is a lie
            // with a number in it. FORMATTED, because every other number this component shows
            // a reader goes through the resolved locale and `String(12000)` is "12000".
            hint={layer.renderedCount > 0 ? formatNumber(layer.renderedCount) : undefined}
            aria-label={layer.visible ? labels.hideLayer({ layer: layer.label }) : labels.showLayer({ layer: layer.label })}
            onCheckedChange={(checked) => view.setLayerVisible(layer.id, checked)}
          />
        ))}
      </div>
    </Popover>
  );
}
