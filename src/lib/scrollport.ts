/**
 * Find the box a `position: sticky` descendant actually docks to.
 *
 * Sticky resolves against the nearest ancestor **scrollport**, not the viewport, and CSS gives no way
 * to ask which box that is or how tall it is — so the two features that need the answer measure it.
 * Both callers walk the same chain and only disagree about what to do with the result:
 *
 * - `dev-warn.ts` reports the `hidden`/`clip` case, where the strip is captured by a box the reader
 *   cannot scroll and therefore never appears to pin.
 * - `Tabs` bounds a pinned VERTICAL rail to the scrollport's visible height, because a rail taller
 *   than the box it docks to has nowhere to travel.
 *
 * `visible` is skipped rather than treated as an answer: a chain of plain blocks ends at the
 * document, which IS the scrollport (returned as `null`, since its height is `100dvh` in CSS and
 * needs no measurement). Note `overflow-y: visible` computes to `auto` when the other axis is not
 * `visible`/`clip`, so an `overflow-x-auto` wrapper is correctly reported here as a scrollport — that
 * is exactly the surprise this helper exists to make visible.
 */
export interface Scrollport {
  el: HTMLElement;
  /** Computed `overflow-y`. `auto`/`scroll`/`overlay` scroll; `hidden`/`clip` only clip. */
  overflowY: string;
}

/** Computed `overflow` values that make a box a real scroll container. `overlay` is a legacy alias
 *  of `auto` still returned by some engines. */
const SCROLLS = new Set(["auto", "scroll", "overlay"]);

/** The nearest ancestor that establishes a scrollport, or `null` when that is the document. */
export function nearestScrollport(el: HTMLElement | null): Scrollport | null {
  if (el == null || typeof getComputedStyle !== "function") return null;
  for (let node = el.parentElement; node; node = node.parentElement) {
    const overflowY = getComputedStyle(node).overflowY;
    if (overflowY !== "visible") return { el: node, overflowY };
  }
  return null;
}

/** True when this scrollport can actually be scrolled (as opposed to only clipping). */
export function scrollportScrolls(port: Scrollport | null): boolean {
  return port === null || SCROLLS.has(port.overflowY);
}

/**
 * The nearest ancestor that can actually scroll `el` along `axis` **right now**.
 *
 * A second resolver rather than an axis parameter on {@link nearestScrollport}, because the two
 * answer different questions and only one of them may change. `nearestScrollport` answers *"which box
 * captures a sticky descendant"* — the FIRST non-`visible` ancestor, `hidden` included, because a
 * clipping box captures sticky and then refuses to scroll it. That is a fact about CSS and it is what
 * `Tabs` and the sticky dev-warning both depend on.
 *
 * Autoscroll asks something narrower: *"which box will move if I ask it to"*. So a `hidden`/`clip`
 * ancestor is **skipped** rather than being a dead end — a card inside a rounded-corner clip is still
 * inside a scroller further up, and the pointer near that scroller's edge should still drive it — and
 * an ancestor with nothing to scroll (content fits) is skipped too, since scrolling it is a no-op.
 *
 * `null` means the document, which the browser already autoscrolls.
 */
export function nearestScrollableOn(el: HTMLElement | null, axis: "x" | "y"): HTMLElement | null {
  if (el == null || typeof getComputedStyle !== "function") return null;
  for (let node = el.parentElement; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (!SCROLLS.has(axis === "y" ? style.overflowY : style.overflowX)) continue;
    const overflow = axis === "y" ? node.scrollHeight - node.clientHeight : node.scrollWidth - node.clientWidth;
    // A 1px slack: sub-pixel layout routinely leaves `scrollWidth` a fraction above `clientWidth` on
    // a box that has nothing to scroll, and arming against it would burn a rAF loop forever.
    if (overflow > 1) return node;
  }
  return null;
}
