"use client";

/**
 * DOM markers — the mode where a pin is **composable and focusable**, and the only one where it can
 * be either.
 *
 * A WebGL `circle` layer carries six figures and holds a colour and a radius. A DOM marker tops out
 * in the low hundreds and holds **any React node** and **a tab stop**. Composition and focusability
 * are the two things this library adds to a map, so both modes ship and `mode: "auto"` picks by
 * count — this file is the first half.
 *
 * ## Why the clustering here is in PIXELS, and is a grid
 *
 * Two pins 40px apart at z6 are ~400km apart and must merge; the same two at z14 are metres apart and
 * must not. Cluster radius is a SCREEN distance, so the input is projected coordinates and the answer
 * changes with every zoom — clustering in degrees produces the classic defect where pins merge near
 * the poles and never at the equator.
 *
 * A grid rather than true agglomeration, because agglomeration's output is **order-dependent**: the
 * same points cluster differently depending on the array order, so a re-render with re-sorted rows
 * visibly reshuffles the map. A grid is deterministic in the points alone, which is also what makes a
 * pixel baseline of a cluster stable.
 *
 * ## What this file does NOT do
 *
 * It does not own the camera and it does not read state. It is handed a camera tick, it re-projects,
 * and it reconciles handles. Everything it renders comes from the projection.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { clusterPoints } from "./cluster";
import { createMarker, onMapEvent, projectPoint } from "./engine";
import { ClusterBubble, MapMarker, clusterBand } from "./markers";
import { dominantTone } from "./paint";

import type { Cluster } from "./cluster";
import type { MarkerHandle } from "./engine";
import type { MapEngineInstance, MapHandle } from "./engine-types";
import type { MapMarkerShape } from "./layers";
import type { ProjectedPoint } from "./projection";

/** A point, projected. `x`/`y` are CSS pixels within the canvas. */
interface Placed extends ProjectedPoint {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export interface DomMarkerLayerProps {
  readonly instance: MapEngineInstance | undefined;
  readonly ready: boolean;
  readonly layerId: string;
  readonly points: readonly ProjectedPoint[];
  readonly shape: MapMarkerShape;
  readonly magnitudeRange?: readonly [number, number];
  /** `false` disables clustering entirely; otherwise the resolved options. */
  readonly cluster: false | { readonly radius: number; readonly maxZoom: number };
  /** Bumped whenever the camera moves, so the projection is re-run. Passed in rather than subscribed
   *  here, because one subscription per LAYER is N subscriptions for one camera. */
  readonly cameraTick: number;
  readonly zoom: number;
  readonly selectedKeys: ReadonlySet<string>;
  readonly renderMarker?: (row: unknown) => React.ReactNode;
  readonly clusterLabel: (count: string) => string;
  readonly formatCount: (count: number) => string;
  readonly onPick: (point: ProjectedPoint, at: { readonly x: number; readonly y: number }) => void;
  readonly onExpand: (cluster: { readonly x: number; readonly y: number; readonly members: readonly ProjectedPoint[] }) => void;
  /**
   * MapLibre's own `Marker.Title`, from the labels cascade — correction C1 / D4.
   *
   * **Deliberately NOT written onto our markers**, and the prop stays so the value keeps travelling
   * to any marker the engine creates itself. Every mark we portal is already a `<button>` with a real
   * `aria-label` ("15 locations"), so a `title` adds nothing for assistive tech and costs a NATIVE
   * tooltip: hover a cluster and the browser raises a grey "Map marker" box a second later, on top of
   * the component's own hover card, saying less than the card does. A generic name over a specific
   * one is a downgrade in both channels.
   */
  readonly markerTitle: string;
  /** What a cluster does when zooming can separate it no further — see `MapClusterOptions.coincident`. */
  readonly coincident: "stack" | "spiderfy";
}

export function DomMarkerLayer(props: DomMarkerLayerProps) {
  const {
    instance,
    ready,
    layerId,
    points,
    shape,
    magnitudeRange,
    cluster,
    cameraTick,
    zoom,
    selectedKeys,
    renderMarker,
    clusterLabel,
    formatCount,
    onPick,
    onExpand,
    markerTitle,
    coincident,
  } = props;

  /* The mounted handles, keyed by the id the clusterer produced. A cluster's id is derived from its
   * MEMBERS (sorted), so it is stable while the same points stay together — an index-based key would
   * make React remount every bubble on every pan. */
  const handlesRef = useRef(new Map<string, MarkerHandle>());
  const [mounted, setMounted] = useState<readonly { readonly id: string; readonly element: HTMLElement; readonly cluster: Cluster<Placed> }[]>([]);

  /**
   * A structural summary of what would be placed.
   *
   * The effect below is keyed on THIS rather than on `place`, and that is the difference between a
   * marker layer and a loop. `place` closes over `points`, which is a new array whenever the layer
   * re-projects — and a layer re-projects whenever the caller writes an inline accessor, which every
   * call site does. So `place` changed every render, the effect re-ran, `setMounted` produced a new
   * array, that re-rendered, and round it went.
   *
   * The loop was not visibly slow. Its symptom was that the map never stopped being dirty, so
   * `map.loaded()` never returned true, `idle` never fired and `data-map-idle` never latched — a story
   * that painted perfectly and reported that it had not finished.
   */
  const signature = `${zoom.toFixed(3)}|${cluster === false ? "none" : `${cluster.radius}:${cluster.maxZoom}`}|${points.map((point) => `${point.key}:${point.position[0]}:${point.position[1]}:${point.tone}:${point.magnitude ?? ""}`).join(",")}`;
  /**
   * Which cluster is currently FANNED OPEN, if any — the `coincident: "spiderfy"` state.
   *
   * One at a time, by id: two open fans overlap into an unreadable star, and a reader who opens a
   * second has finished with the first. It is cleared on any camera move (`cameraTick`) and on any
   * data change (`signature`), because both invalidate the screen positions the fan was computed
   * from — a fan left over a moved cluster points at nothing.
   */
  const [fanned, setFanned] = useState<string | null>(null);
  useEffect(() => setFanned(null), [cameraTick, signature]);

  const place = useCallback((): readonly Cluster<Placed>[] => {
    if (!instance) return [];
    const placed: Placed[] = points.map((point) => {
      const screen = projectPoint(instance, point.position);
      return { ...point, id: point.key, x: screen.x, y: screen.y };
    });
    if (cluster === false) return placed.map((point) => ({ id: point.id, x: point.x, y: point.y, members: [point] }));
    return clusterPoints(placed, zoom, { radius: cluster.radius, maxZoom: cluster.maxZoom });
  }, [instance, points, cluster, zoom]);

  useEffect(() => {
    if (!instance || !ready) return;
    let cancelled = false;

    const clusters = place();
    const wanted = new Map(clusters.map((c) => [c.id, c]));
    const handles = handlesRef.current;

    // Remove first, so a marker whose members changed does not briefly exist twice.
    for (const [id, handle] of handles) {
      if (wanted.has(id)) continue;
      handle.remove();
      handles.delete(id);
    }

    void (async () => {
      const next: { id: string; element: HTMLElement; cluster: Cluster<Placed> }[] = [];
      for (const entry of clusters) {
        const existing = handles.get(entry.id);
        if (existing) {
          // MOVED, not remounted. This is the whole of the live-diff contract (R3 row 16): a 15-minute
          // poll re-passes `rows`, and a marker with the same key moves rather than being rebuilt — so
          // nothing flickers and the camera is never touched.
          const anchor = entry.members[0];
          if (anchor) existing.setPosition(entry.members.length === 1 ? anchor.position : centroid(entry.members));
          next.push({ id: entry.id, element: existing.element, cluster: entry });
          continue;
        }
        const anchor = entry.members[0];
        if (!anchor) continue;
        const position = entry.members.length === 1 ? anchor.position : centroid(entry.members);
        // `bottom` for a teardrop, whose anchor is its TIP; `center` for everything else.
        const handle = await createMarker(instance, position, { anchor: shape === "teardrop" ? "bottom" : "center" });
        if (cancelled) {
          handle.remove();
          return;
        }
        /* No `title` — see `markerTitle`. `createMarker` may set the engine's own default, so this
         * REMOVES rather than merely declining to write: an attribute we did not add is still an
         * attribute the reader sees. */
        handle.element.removeAttribute("title");
        handles.set(entry.id, handle);
        next.push({ id: entry.id, element: handle.element, cluster: entry });
      }
      if (cancelled) return;
      /* Bail when nothing moved. `setMounted` with a fresh array is a state change even when the
       * contents are identical, and this effect's own dependencies are derived from what it sets — so
       * an unguarded write is the second half of the loop the signature above closes. */
      setMounted((current) => (sameMounted(current, next) ? current : next));
    })();

    return () => {
      cancelled = true;
    };
    /* `place` is derived from `signature`; see that constant for why depending on the callback
     * identity is a loop. The disable sits on its OWN line because `eslint-disable-next-line`
     * suppresses exactly the next LINE — with the reason wrapped onto a second comment line it
     * suppressed the comment, so the directive read as unused and the real violation went
     * unsuppressed. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instance, ready, signature, shape, markerTitle, cameraTick]);

  /* Every handle is torn down on unmount. `createMarker` is async, so a fast unmount can leave one in
   * flight; the `cancelled` guard above removes that one and this removes the rest. */
  useEffect(() => {
    const handles = handlesRef.current;
    return () => {
      for (const handle of handles.values()) handle.remove();
      handles.clear();
    };
  }, [layerId]);

  /* The largest cluster currently on screen — the band thresholds are DATA-RELATIVE, not absolute.
   * R6 §2.3: the benchmark's fixed 100/750 conveys nothing at N=40, and the Google convention bands
   * against the set. */
  let largest = 1;
  for (const entry of mounted) largest = Math.max(largest, entry.cluster.members.length);

  return (
    <>
      {mounted.map((entry) => {
        const members = entry.cluster.members;
        const single = members.length === 1 ? members[0] : undefined;
        return createPortal(
          single ? (
            <span
              role="button"
              tabIndex={0}
              // A pin is a real tab stop, which is the entire reason DOM markers exist as a mode. A
              // WebGL circle cannot be one, and that is the trade `mode: "auto"` makes on the reader's
              // behalf once the count makes focus impractical anyway.
              aria-label={single.name}
              className="cursor-pointer outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
              onClick={(event) => {
                event.stopPropagation();
                onPick(single, { x: single.x, y: single.y });
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                onPick(single, { x: single.x, y: single.y });
              }}
            >
              {renderMarker ? (
                renderMarker(single.row)
              ) : (
                <MapMarker
                  shape={shape}
                  tone={single.tone}
                  name={single.name}
                  scale={normalise(single.magnitude, magnitudeRange)}
                  selected={selectedKeys.has(single.key)}
                />
              )}
            </span>
          ) : fanned === entry.id ? (
            <Fan members={members} shape={shape} magnitudeRange={magnitudeRange} selectedKeys={selectedKeys} renderMarker={renderMarker} onPick={onPick} />
          ) : (
            <ClusterBubble
              count={formatCount(members.length)}
              band={clusterBand(members.length, largest)}
              // The layer's dominant tone, exactly as `paint.ts` derives it for the WebGL path —
              // the two renderers must agree or a layer crossing ~300 points changes colour.
              tone={dominantTone(members)}
              label={clusterLabel(formatCount(members.length))}
              onClick={() => {
                /* Zooming is the right answer while zooming still SEPARATES anything. When every
                 * member sits on the same coordinate it never will — R5 §C.8's permanently
                 * unreachable pins — so `coincident: "spiderfy"` fans them instead. The test is the
                 * data, not the zoom level: two shops at one street address are co-located at z22
                 * exactly as they were at z6. */
                if (coincident === "spiderfy" && coLocated(members)) setFanned(entry.id);
                else onExpand({ x: entry.cluster.x, y: entry.cluster.y, members });
              }}
            />
          ),
          entry.element,
          entry.id
        );
      })}
    </>
  );
}

/** Whether every member sits on the SAME coordinate — the case zooming can never separate, and the
 *  only one a fan is the right answer to. Compared on the source lng/lat rather than the projected
 *  pixels, because two points a metre apart round to one pixel at low zoom and would fan when they
 *  should merely zoom. */
function coLocated(members: readonly Placed[]): boolean {
  const [first] = members;
  if (!first) return false;
  return members.every((m) => m.position[0] === first.position[0] && m.position[1] === first.position[1]);
}

/** The fan's radius in CSS pixels — far enough that a 32px pin clears its neighbours, close enough
 *  that the group still reads as one place. */
const FAN_RADIUS = 46;

/**
 * A co-located cluster, fanned open — `coincident: "spiderfy"`.
 *
 * Members are laid on a circle around the shared point, each on a leader line back to the centre so
 * the reader can see that all of them are really at one place. The lines are ONE `<svg>` rather than
 * a border per pin: they have to sit UNDER every mark, and a stacking context per marker cannot
 * promise that.
 *
 * Rendered inside the cluster's own portal element, which the engine keeps positioned — so the whole
 * fan tracks the map for free and the offsets are plain element-relative pixels.
 */
function Fan({
  members,
  shape,
  magnitudeRange,
  selectedKeys,
  renderMarker,
  onPick,
}: {
  readonly members: readonly Placed[];
  readonly shape: MapMarkerShape;
  readonly magnitudeRange: readonly [number, number] | undefined;
  readonly selectedKeys: ReadonlySet<string>;
  readonly renderMarker?: (row: unknown) => React.ReactNode;
  readonly onPick: (point: Placed, at: { readonly x: number; readonly y: number }) => void;
}) {
  // Started at 12 o'clock and going clockwise, so the same set always fans the same way — a fan that
  // reshuffles between opens reads as different data.
  const at = (index: number) => {
    const angle = (index / members.length) * 2 * Math.PI - Math.PI / 2;
    return { dx: Math.cos(angle) * FAN_RADIUS, dy: Math.sin(angle) * FAN_RADIUS };
  };
  const box = FAN_RADIUS * 2 + 8;

  return (
    <span className="relative block" style={{ width: 0, height: 0 }}>
      <svg className="pointer-events-none absolute text-fg-quaternary" style={{ left: -box / 2, top: -box / 2, width: box, height: box }} aria-hidden>
        {members.map((member, index) => {
          const { dx, dy } = at(index);
          return <line key={member.key} x1={box / 2} y1={box / 2} x2={box / 2 + dx} y2={box / 2 + dy} stroke="currentColor" strokeWidth={1} />;
        })}
      </svg>
      {members.map((member, index) => {
        const { dx, dy } = at(index);
        return (
          <span
            key={member.key}
            role="button"
            tabIndex={0}
            aria-label={member.name}
            className="absolute cursor-pointer outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ left: dx, top: dy, transform: "translate(-50%, -50%)" }}
            onClick={(event) => {
              event.stopPropagation();
              onPick(member, { x: member.x + dx, y: member.y + dy });
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onPick(member, { x: member.x + dx, y: member.y + dy });
            }}
          >
            {renderMarker ? (
              renderMarker(member.row)
            ) : (
              <MapMarker
                shape={shape}
                tone={member.tone}
                name={member.name}
                scale={normalise(member.magnitude, magnitudeRange)}
                selected={selectedKeys.has(member.key)}
              />
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Whether two mounted sets are the same placement — same ids, same order, same elements. Identity
 *  comparison of the ARRAY is useless here (it is rebuilt every pass), and the contents are what
 *  decide whether React has anything to do. */
function sameMounted(a: readonly { id: string; element: HTMLElement }[], b: readonly { id: string; element: HTMLElement }[]): boolean {
  return a.length === b.length && a.every((entry, i) => entry.id === b[i]?.id && entry.element === b[i]?.element);
}

/** The mean position of a cluster's members. Not the bbox centre: a cluster of 30 points and one
 *  outlier should sit on the 30, which is what a reader expects a bubble to mean. */
function centroid(members: readonly Placed[]): readonly [number, number] {
  let lng = 0;
  let lat = 0;
  for (const member of members) {
    lng += member.position[0];
    lat += member.position[1];
  }
  return [lng / members.length, lat / members.length];
}

/** A magnitude, normalised against the layer's own span — `0..1`, or `undefined` when there is no
 *  span to normalise against and the mark should draw at its natural step. */
function normalise(magnitude: number | undefined, range: readonly [number, number] | undefined): number | undefined {
  if (magnitude === undefined || !range) return undefined;
  const [low, high] = range;
  if (high <= low) return undefined;
  return (magnitude - low) / (high - low);
}

/** What a camera-driven re-projection needs from the map. Exported so `DataMap` subscribes ONCE and
 *  every marker layer reads the same tick — N subscriptions for one camera is how a map with three
 *  point layers drops three frames per pan. */
export function useCameraTick(instance: MapEngineInstance | undefined, handle: MapHandle | undefined): { readonly tick: number; readonly zoom: number } {
  const [state, setState] = useState({ tick: 0, zoom: 0 });
  useEffect(() => {
    if (!instance || !handle) return;
    let frame = 0;
    const read = () => {
      // Coalesced into one animation frame: MapLibre fires `move` many times per gesture, and a
      // setState per event is what makes a pan stutter with markers on screen.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setState((current) => ({ tick: current.tick + 1, zoom: handle.getCamera().zoom })));
    };
    read();
    const unsubscribe = subscribeMove(instance, read);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
    };
  }, [instance, handle]);
  return state;
}

/** `move` AND `moveend`: the first keeps markers under the pointer during a drag, the second catches
 *  the settle of an eased camera, whose final frame `move` does not always emit. */
const subscribeMove = (instance: MapEngineInstance, listener: () => void) => {
  const off = onMapEvent(instance, "move", listener);
  const offEnd = onMapEvent(instance, "moveend", listener);
  return () => {
    off();
    offEnd();
  };
};
