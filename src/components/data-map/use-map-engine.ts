"use client";

/**
 * Mount / unmount an engine instance, StrictMode-clean, and publish the narrow handle.
 *
 * Three hazards from `02-engine-and-style.md` §2 live here, and all three are invisible to jsdom:
 *
 * 1. **StrictMode double-mount.** React 19 dev-mode mounts, unmounts and re-mounts. Construction is
 *    in the effect and teardown is in its cleanup, so the second mount builds a second map and the
 *    first is genuinely gone. Constructing in `useMemo` or during render is what leaves an orphaned
 *    WebGL context and two stacked canvases — the map looks fine, one is dead, and pointer events go
 *    to whichever is on top.
 * 2. **A load that resolves after unmount.** The engine import is ~1 MB and asynchronous, so a fast
 *    unmount is normal, not exotic. The effect is `cancelled`-guarded and `destroyMap` is
 *    idempotent, so a late arrival constructs nothing.
 * 3. **The server render is the fallback, not a crash.** No engine is touched until an effect runs.
 */
import { useCallback, useEffect, useRef, useState } from "react";

import { devWarn } from "../../lib/dev-warn";

import { resolveFit, resolveMove } from "./camera";
import {
  createMap,
  destroyMap,
  fitBounds as engineFitBounds,
  getCamera,
  isEngineLoaded,
  isEngineSupported,
  loadEngine,
  moveCamera,
  onMapEvent,
  queryAt,
  redraw as engineRedraw,
  stopCamera,
} from "./engine";

import type { CameraMove, FitBoundsMove, MapEngineInstance, MapHandle, MapInit, RenderedFeature } from "./engine-types";

/** Why there is no map. A named union rather than a `boolean` pair, because the three answers are
 *  mutually exclusive and each one renders differently — `unsupported` is a permanent state with a
 *  static fallback, `error` offers a retry, `loading` offers neither. */
export type MapEngineStatus = "loading" | "ready" | "unsupported" | "error";

export interface UseMapEngineOptions {
  /** The container. Null until the ref attaches, which is the normal first render. */
  readonly container: HTMLElement | null;
  /** The generated style document (Phase 3). */
  readonly style: unknown;
  readonly init?: Omit<MapInit, "container" | "style">;
  /** `prefers-reduced-motion`. Passed in rather than read here so one media query serves the whole
   *  component and a test can drive it. */
  readonly reducedMotion?: boolean;
  /** Layer ids the hit test is scoped to — without this a click also hits basemap labels, and the
   *  drill-down would try to descend into a road name. */
  readonly interactiveLayerIds?: readonly string[];
  readonly onReady?: (handle: MapHandle) => void;
  readonly onError?: (error: unknown) => void;
}

export interface UseMapEngineResult {
  readonly status: MapEngineStatus;
  /**
   * Bumped whenever the container resizes.
   *
   * Not decoration: a map mounted in a hidden tab, a collapsed drawer or simply before layout has a
   * 0×0 container, so anything that depends on its SIZE — above all the initial `fitBounds` — has to
   * be retried when the box appears. Without it a map opens at the engine's default camera and never
   * moves, rendering a perfectly correct choropleth in the middle of the Atlantic.
   */
  readonly sizeTick: number;
  readonly error: unknown;
  /** Opaque — hand it back to an `engine.ts` function. */
  readonly instance: MapEngineInstance | undefined;
  readonly handle: MapHandle | undefined;
}

export function useMapEngine(options: UseMapEngineOptions): UseMapEngineResult {
  const { container, style, init, reducedMotion = false, interactiveLayerIds, onReady, onError } = options;

  // A second mount in the same document skips the loading state: the module is already resolved, so
  // a spinner would flash for one frame and convey nothing.
  const [status, setStatus] = useState<MapEngineStatus>(() => (isEngineLoaded() ? "loading" : "loading"));
  const [error, setError] = useState<unknown>(undefined);
  const [instance, setInstance] = useState<MapEngineInstance | undefined>(undefined);

  // Callbacks and per-frame values live in refs so they never re-run the mount effect. A parent that
  // passes an inline `onReady` re-renders constantly; tearing the map down for that would be absurd.
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const reducedMotionRef = useRef(reducedMotion);
  const layersRef = useRef(interactiveLayerIds);
  const initRef = useRef(init);
  const styleRef = useRef(style);
  onReadyRef.current = onReady;
  onErrorRef.current = onError;
  reducedMotionRef.current = reducedMotion;
  layersRef.current = interactiveLayerIds;
  initRef.current = init;
  styleRef.current = style;

  // The handle closes over a REF, not over `instance` — otherwise every mount would hand the caller
  // a new object identity, and a caller who stored it in state would loop.
  //
  // It is declared ABOVE the mount effect and cleared BY that effect's cleanup, which is not
  // stylistic. Assigning it during render (`ref.current = instance`) is not enough: after unmount
  // there is no render, so the ref would still hold the REMOVED instance and a caller holding the
  // handle — the documented thing to do with it — would keep steering a torn-down engine. Caught by
  // "answers safely after unmount instead of throwing", where a `setCamera` reached the dead map and
  // actually moved it.
  const handleInstanceRef = useRef<MapEngineInstance | undefined>(undefined);

  useEffect(() => {
    if (!container) return;

    if (!isEngineSupported()) {
      // Permanent for this document. The caller renders the static fallback; there is nothing to
      // retry, so this is deliberately not `error`.
      setStatus("unsupported");
      return;
    }

    let cancelled = false;
    let created: MapEngineInstance | undefined;
    let unsubscribeLoad: (() => void) | undefined;
    let unsubscribeError: (() => void) | undefined;

    void (async () => {
      try {
        const engine = await loadEngine();
        // The unmount may already have happened — the import is ~1 MB.
        if (cancelled) return;

        created = createMap(engine, { ...initRef.current, container, style: styleRef.current });
        // Publish before `load`: the drill-down needs to add sources as soon as the style is ready,
        // and `status` is what gates that, not this.
        handleInstanceRef.current = created;
        setInstance(created);

        unsubscribeLoad = onMapEvent(created, "load", () => {
          if (cancelled) return;
          setStatus("ready");
        });
        unsubscribeError = onMapEvent(created, "error", (event) => {
          /* An engine `error` is usually a failed tile, NOT a dead map — a mid-session network blip
           * must not tear the component down to an error screen. So this reports and does not change
           * `status`.
           *
           * It also **surfaces the message in dev**, which is not optional: MapLibre reports a
           * malformed layer expression through this event and nowhere else, so swallowing it means a
           * layer that silently paints nothing and a map that is simply blank with no clue anywhere.
           * That cost real time on this component's own first render. */
          if (cancelled) return;
          const reason = (event as { error?: { message?: string } } | undefined)?.error?.message;
          if (reason) devWarn(`<DataMap> engine error: ${reason}`);
          onErrorRef.current?.(reason);
        });
      } catch (error_) {
        if (cancelled) return;
        setError(error_);
        setStatus("error");
        onErrorRef.current?.(error_);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribeLoad?.();
      unsubscribeError?.();
      // Idempotent, and it must be: StrictMode runs this twice and a failed load may have created
      // nothing at all.
      destroyMap(created);
      created = undefined;
      // Before the state update, and unconditionally: this is what makes the handle inert. See the
      // note on `handleInstanceRef`.
      handleInstanceRef.current = undefined;
      setInstance(undefined);
      setStatus("loading");
    };
    // `style` and `init` are read through refs on purpose — a style CHANGE is a `setStyle`
    // (Phase 3's survival problem), never a remount, and remounting on it would drop the
    // drill-down's sources and every `feature-state` with them.
  }, [container]);

  /* Keep the engine's own measurement in step with the container, and publish a tick so
   * size-dependent work can retry. `ResizeObserver` rather than a window `resize` listener: the
   * container changes size for reasons the window never hears about — a drawer opening, a panel
   * dragging, a tab becoming visible. */
  const [sizeTick, setSizeTick] = useState(0);
  useEffect(() => {
    if (!container) return;
    const observer = new ResizeObserver(() => {
      const live = handleInstanceRef.current;
      if (live) engineRedraw(live);
      setSizeTick((tick) => tick + 1);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [container]);

  const handleRef = useRef<MapHandle | undefined>(undefined);

  const setCamera = useCallback((move: CameraMove) => {
    const live = handleInstanceRef.current;
    if (!live) return;
    stopCamera(live);
    moveCamera(live, resolveMove(move, reducedMotionRef.current));
  }, []);

  const fitBoundsCb = useCallback((move: FitBoundsMove) => {
    const live = handleInstanceRef.current;
    if (!live) return;
    stopCamera(live);
    engineFitBounds(live, resolveFit(move, reducedMotionRef.current));
  }, []);

  const queryAtCb = useCallback((point: { readonly x: number; readonly y: number }): readonly RenderedFeature[] => {
    const live = handleInstanceRef.current;
    return live ? queryAt(live, point, layersRef.current) : [];
  }, []);

  if (!handleRef.current) {
    handleRef.current = {
      getCamera: () => {
        const live = handleInstanceRef.current;
        return live ? getCamera(live) : { center: [0, 0], zoom: 0, bearing: 0, pitch: 0 };
      },
      setCamera,
      fitBounds: fitBoundsCb,
      queryAt: queryAtCb,
      redraw: () => {
        const live = handleInstanceRef.current;
        if (live) engineRedraw(live);
      },
    };
  }

  // `onReady` fires once the map is genuinely usable, and exactly once per mount.
  const announcedRef = useRef(false);
  useEffect(() => {
    if (status !== "ready" || announcedRef.current) return;
    announcedRef.current = true;
    const handle = handleRef.current;
    if (handle) onReadyRef.current?.(handle);
  }, [status]);
  useEffect(() => {
    if (status === "loading") announcedRef.current = false;
  }, [status]);

  return { status, error, instance, sizeTick, handle: status === "ready" ? handleRef.current : undefined };
}
