import * as React from "react";

/**
 * `<MapStage>` — a **playground-only** device, not a library feature.
 *
 * ## The problem it solves, measured
 *
 * `document.querySelectorAll("canvas")` returned **12** on the old `/components/map`, against a
 * browser cap commonly quoted at **~16** (Safari historically lower). Past the cap the **oldest
 * context is silently discarded** — no throw, no console error, a map that simply stops painting —
 * which under `pnpm test:visual` is a nondeterministic baseline failure that reads as flake.
 *
 * So a story mounts its engine only when it is within one viewport, and unmounts past **two**
 * (hysteresis, so a scroll wobble does not thrash `map.remove()`). The bound is **≤ 4 live contexts
 * per page**, and `map-stories.spec.ts` asserts it rather than hoping.
 *
 * **This works only because `useMapView()` owns the camera.** Unmounting a map that held its own
 * camera would lose the reader's place; the hook survives the unmount, so scrolling back finds the
 * map where it was. That is an argument for the one-state-owner design that is independent of the
 * API.
 *
 * ## The non-obvious gate mechanic
 *
 * **Playwright's Chromium `fullPage: true` uses `captureBeyondViewport` and does NOT scroll.** So an
 * `IntersectionObserver` rooted at the viewport never fires for below-the-fold stages during a
 * fullPage capture, and the fullPage baseline contains **posters everywhere except above the fold**.
 *
 * That reads like a problem and is the right outcome. A poster is deterministic SVG from a committed
 * fixture; a WebGL canvas is GPU-, driver- and ANGLE-backend-dependent, which is a large part of why
 * these baselines are `*-darwin.png`-only with no Linux set. Trading canvases for SVGs makes the
 * fullPage baseline **more** stable, and the fullPage shot's job is LAYOUT — page height, block
 * order, legend placement — which a poster in the same box preserves exactly. Real rendering is
 * covered by `map-stories.spec.ts`, which takes ordinary element-clipped VIEWPORT screenshots; those
 * scroll normally, so the observer fires normally.
 *
 * ## The two rules it must obey
 *
 * - **It must never appear in shown code.** `pnpm snippet:check` refuses a snippet referencing a
 *   page-local component, so every wrapped story hand-authors its `code=`. That is not a workaround:
 *   a reader genuinely should not wrap their maps in an `IntersectionObserver` — *we* need to because
 *   we put a dozen on one page.
 * - **The poster sits inside the map's own box.** Same height, same corner, so nothing reflows when
 *   the engine swaps in.
 */
export interface MapStageProps {
  /** Height class for the box — the same one the real map gets, so the swap costs no reflow. */
  className?: string;
  /**
   * Start live, rather than waiting for the observer.
   *
   * Exactly ONE stage per page sets this — the topmost one, which is what makes the `fullPage`
   * baseline (which does **not** scroll, so no observer ever fires for it) contain one real canvas
   * instead of going fully blind.
   *
   * It is *start* live, **not stay live**: the observers still apply, so scrolling away releases the
   * context like any other stage. An eager stage that never unmounted held a slot permanently, and
   * with the hero also eager the page measured **5** live contexts against a budget of 4 — caught by
   * `map-stories.spec.ts`'s own assertion, which is exactly why that assertion is there.
   */
  eager?: boolean;
  /** What stands in while the engine is not mounted. Deterministic, and drawn from the SAME fixture
   *  as the map — see `StaticMap`. */
  poster: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Mount as the stage's edge reaches the viewport; release a full viewport past it.
 *
 * The gap between the two IS the hysteresis: a scroll wobble across the mount line does not thrash
 * `map.remove()`, because releasing needs a whole extra viewport of distance.
 *
 * **Both numbers were measured against the budget, not chosen.** A `100%` / `200%` pair put four
 * ~600px blocks inside the mount window on a 720px viewport, which plus the eager stage is five live
 * contexts — one over. `50%` / `150%` still measured five, because one story renders **two** maps
 * side by side (the per-capita comparison, whose whole point is two panels). At `0%` the window is
 * exactly the viewport, which fits.
 *
 * The cost of a zero lead-in, stated: the swap from poster to canvas happens as the stage enters
 * rather than just before, so a fast scroll can show the poster for a frame. That is a cheap price —
 * the poster occupies the same box and is drawn from the same fixture, so nothing moves.
 */
const MOUNT_MARGIN = "0px";
const UNMOUNT_MARGIN = "100% 0px";

export function MapStage({ className, eager = false, poster, children }: MapStageProps) {
  const [live, setLive] = React.useState(eager);
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Two observers rather than one with two thresholds: the mount and the unmount have DIFFERENT
    // root margins, which is the whole of the hysteresis, and one observer cannot hold two.
    const mount = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setLive(true);
      },
      { rootMargin: MOUNT_MARGIN }
    );
    const unmount = new IntersectionObserver(
      (entries) => {
        if (entries.every((entry) => !entry.isIntersecting)) setLive(false);
      },
      { rootMargin: UNMOUNT_MARGIN }
    );
    mount.observe(node);
    unmount.observe(node);
    return () => {
      mount.disconnect();
      unmount.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className={className} data-map-stage={live ? "live" : "poster"}>
      {live ? children : poster}
    </div>
  );
}
