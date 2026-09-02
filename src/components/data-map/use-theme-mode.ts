"use client";

/**
 * Which theme document to build, and whether the camera may animate.
 *
 * Both live here rather than inside the component because **two things now need them** — the hook
 * resolves colours for the projection, and the component builds the style — and a second copy of the
 * `MutationObserver` would mean two subscriptions per map and, worse, two answers during the frame
 * where they disagree.
 */
import { useEffect, useState } from "react";

import type { MapStyleMode } from "./style-colors.generated";

/**
 * Read from the `.dark` class on `<html>` — the library-wide mechanism.
 *
 * A `MutationObserver` is the only way to hear about it: there is no event, and `matchMedia` answers
 * the SYSTEM preference rather than the app's choice, which are different whenever a user has picked
 * a theme. Starts at `"light"` so `renderToString` has an answer; the effect corrects it before the
 * first paint the reader can see.
 */
export function useThemeMode(): MapStyleMode {
  const [mode, setMode] = useState<MapStyleMode>("light");
  useEffect(() => {
    const read = () => setMode(document.documentElement.classList.contains("dark") ? "dark" : "light");
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return mode;
}

/**
 * `prefers-reduced-motion`, read once and kept live.
 *
 * Nothing else in the library animates a VIEWPORT, so the map is the first place this matters: a
 * drill-down's `flyTo` is a large, unavoidable motion across the whole component, and a reader who
 * asked for less of that must get a jump instead. The collapse itself happens in `camera.ts`.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = globalThis.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setReduced(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return reduced;
}

/**
 * Whether the pointer is COARSE — a finger rather than a mouse.
 *
 * `25-mobile-and-touch.md`: the visual mark keeps its geometry and the TARGET inflates to 44px, and
 * clustering has to be more aggressive because two pins closer than 44px have overlapping targets.
 * Both of those are decisions this answers, so it is a hook rather than a CSS media query — a
 * clusterer cannot read a stylesheet.
 */
export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const query = globalThis.matchMedia("(pointer: coarse)");
    const read = () => setCoarse(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return coarse;
}
