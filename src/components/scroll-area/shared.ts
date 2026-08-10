import type { ScrollAxis } from "../../lib/scroll-fade";

/** Which scrollbars to render. */
export type ScrollAreaAxis = "vertical" | "horizontal" | "both";

/**
 * `ScrollView` takes the mask AXIS; the public `fade` is a boolean, because `axis` has already said
 * which way this thing scrolls and a second axis here could only contradict it.
 *
 * Three states, not two — and the middle one is the whole reason this is a named function rather
 * than a ternary at the call site. An UNSET `fade` DERIVES, and derives to `false` on `"both"`,
 * where two gradients would need `mask-composite: intersect`; an EXPLICIT `true` on `"both"` is a
 * caller overriding exactly that, and gets the vertical mask (the primary reading direction).
 *
 * It lives here, beside the component rather than inside it, because the mask is invisible to
 * jsdom: `useScrollFade` returns `undefined` unless the viewport MEASURES overflow, which a test
 * environment with no layout never does. A pure function is the only honest place to prove the
 * three states — the rendered consequence is a browser claim.
 */
export function maskAxis(axis: ScrollAreaAxis, fade: boolean | undefined): ScrollAxis | false {
  if (fade === false) return false;
  if (fade === undefined && axis === "both") return false;
  return axis === "both" ? "vertical" : axis;
}
