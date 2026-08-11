import { ScrollArea } from "@base-ui/react/scroll-area";
import * as React from "react";

import { cn } from "./cn";
import { type ScrollAxis, useScrollFade } from "./scroll-fade";

/**
 * The ONE scroll region recipe — a styled overlay scrollbar on Base UI's `ScrollArea`, so every
 * scrollable surface in the library looks identical on every platform.
 *
 * **Why not the native bar.** A platform scrollbar is three different components: an auto-hiding
 * overlay on macOS, a permanently-visible ~15px gray trough on Windows, and something else again on
 * Linux. That is already a consistency problem, but it also has a LAYOUT consequence the house rules
 * care about: a native bar paints at the border edge of *the element that scrolls*, so any gutter on
 * that element's ancestor pushes the bar inward and it floats mid-panel. That is exactly how
 * `SidebarNavigation` shipped a bar 16px inside its own edge — the `<nav>` carried `px-4` and the
 * `<ul>` did the scrolling. Base UI's bars are absolutely positioned on the **Root** and take zero
 * layout width, so the gutter can sit on the viewport where it belongs and the bar is always flush.
 *
 * **What is Base UI's and what is ours.** Theirs: thumb sizing, drag-to-scroll, the wheel handler,
 * `data-hovering`/`data-scrolling`, the corner, hiding the native bar, and `tabIndex` on a scrollable
 * region. Ours: every class, all of them semantic `@theme` roles (AGENTS §7).
 *
 * **The fade is kept, not replaced.** {@link useScrollFade} marks the *cut edge* — a different job
 * from "how far down are you", and still the entire affordance for the four strips that deliberately
 * hide their bar because they are 36–44px tall (Tabs, HeaderNavigation, `field/tag-row`, DateInput).
 * Those must NOT be converted; see `src/styles/theme.css` § `scrollbar-none`.
 *
 * Lives in `src/lib/` (not `src/components/`) so it is invisible to the dependency-graph gate and
 * carries no public surface — like `cn`, `slot`, and `panel`.
 */

export type ScrollViewAxis = "vertical" | "horizontal" | "both";

export interface ScrollViewProps {
  /**
   * Which scrollbars to render. One union rather than a `vertical`/`horizontal` boolean pair, per
   * AGENTS §4 — the members are mutually exclusive answers to one question. @default "vertical"
   */
  axis?: ScrollViewAxis;
  /**
   * Edge-fade mask axis, or `false` to drop it. Defaults to the single axis in `axis`, and to
   * `false` when `axis` is `"both"`: two gradients would need `mask-composite: intersect`, and a
   * bar on both axes is already an unambiguous cue.
   */
  fade?: ScrollAxis | false;
  /**
   * The viewport sits INSIDE a composite widget — `role="menu"`, `listbox`, `tree`, `grid`. Those
   * roles constrain what their children may be, and Base UI makes a scroll viewport a tab stop
   * (`tabIndex=0` once it overflows, `-1` otherwise). Both are wrong there: the composite owns its
   * own keyboard model, and axe rejects the wrapper outright — *"Element has children which are not
   * allowed: div[tabindex]"* on a `role="menu"` whose rows now sit inside one. @default false
   */
  composite?: boolean;
  /** Root classes — layout, size, the `max-*` cap, `group/*` hooks. The bars position against this box. */
  className?: string;
  /**
   * Inline Root style — the escape hatch for a cap that can only be a computed length. The Root
   * applies no style of its own, so there is nothing here to merge against (AGENTS §4).
   */
  style?: React.CSSProperties;
  /** Viewport classes — the gutter the content needs. Padding belongs HERE, never on the Root's parent. */
  viewportClassName?: string;
  /** Viewport ref, for hosts that measure the scrollport themselves. Merged with this module's own. */
  viewportRef?: React.Ref<HTMLDivElement>;
  /** Inline viewport style — a `maxHeight`/`maxWidth` cap that can only be expressed as a length. */
  viewportStyle?: React.CSSProperties;
  children: React.ReactNode;
}

// The Root is a plain `position: relative` block as far as Base UI is concerned — it sets no
// height, and the Viewport is a normal block child, so the Viewport grows to its CONTENT and simply
// spills out of a Root that was given a bounded height. Measured: a Root at `min-h-0 flex-1` in a
// 260px column reported `clientHeight === scrollHeight === 269` — never scrollable, no bar, nothing
// clipped. Making the Root a flex column and the Viewport `min-h-0 flex-1` is what transfers the
// Root's height down. It stays correct for the shrink-wrap case too (a popup capped by a
// `maxHeight` on the viewport): the Root has no height of its own, so it wraps the capped viewport.
const ROOT = "flex flex-col";

// `overscroll-contain` keeps a list that reaches its end from handing the wheel to the page behind
// it — the popup/panel convention already in the library. But it is **per axis, and only on an axis
// this viewport can actually scroll**, because `contain` on a non-scrollable axis does not chain the
// wheel onwards: it SWALLOWS it. A `Table` (`axis="horizontal"`) has `scrollHeight === clientHeight`,
// so a wheel over the rows scrolled nothing and was not passed to the page either — the page froze
// while the pointer sat over a table, and on a list screen the table IS most of the page. Measured in
// a consuming app at 1440×820: `main.scrollTop` 0 → 0 with 559px of headroom, and 0 → 500 with
// `overscroll-behavior-y: auto` forced onto this node.
//
// The gate is Base UI's own, not a measurement of ours: it publishes `data-has-overflow-x` /
// `data-has-overflow-y` on THIS element while `scrollWidth > clientWidth` / `scrollHeight >
// clientHeight`, kept live by the ResizeObserver it already runs for thumb sizing.
//
// **Keying on real overflow rather than on the `axis` prop is the point.** `axis` says which BARS to
// render, which is a different question: `Table` passes `axis="both"` whenever `stickyHeader` is set,
// so a short sticky table would have kept the identical frozen wheel. It also covers the mirror case
// — an `axis="vertical"` popup whose content is genuinely wider than its viewport still contains X,
// which is what stops a sideways flick from becoming a browser back-navigation.
const VIEWPORT = "min-h-0 flex-1 outline-none data-[has-overflow-x]:overscroll-x-contain data-[has-overflow-y]:overscroll-y-contain";

// The track. Base UI supplies `position:absolute` + the edge insets inline, so this is purely
// thickness, hit area, and when the bar is visible.
//
// It fades in on hover/scroll rather than sitting there permanently: the mask fade is already the
// PERSISTENT overflow cue in this library, so a permanent bar would say the same thing twice — and
// on a 280px column a resting 6px rule reads as chrome the design does not have.
//
// **The padding is per-axis, and the two axes mean different things.** ACROSS the bar (1px) it is
// the hairline that keeps the thumb off the panel edge. ALONG it (8px at each end) it is what keeps
// the thumb inside a ROUNDED host: Base UI runs the track corner-to-corner, but a panel's right edge
// only exists between y=r and y=height-r, so a bar flush to that edge crosses the arc and paints
// OUTSIDE the box — visible as a thumb hanging past the corner of any `rounded-xl` Card. 8px is what
// the library's ONE panel radius needs: for a thumb 1px off the edge the corner clears at
// `d ≥ r - √(2r-1)` = 7.2px at r=12. This costs nothing in correctness — Base UI subtracts the
// track's own padding from BOTH the thumb size and its travel (`getOffset(scrollbarEl, "padding")`),
// so the thumb still lands exactly on the padded edge at full scroll.
const BAR = "z-10 flex touch-none opacity-0 transition-opacity duration-150 select-none data-[hovering]:opacity-100 data-[scrolling]:opacity-100";
const BAR_V = cn(BAR, "w-1.5 px-px py-2");
// `flex-col` is load-bearing on the horizontal track, not a formatting choice. THUMB's `flex-1` sets
// `flex-basis:0%` on the track's MAIN axis, and a basis beats the inline size Base UI puts on the
// thumb (`width: var(--scroll-area-thumb-width)` for horizontal, `height: …` for vertical). In a row
// track that basis therefore ate the computed width: the thumb grew to the full track and the
// `translate3d(offsetX)` that positions it pushed that full-width bar straight out of the panel.
// Turning the track into a column moves the growth onto the THICKNESS, where growing is what we want.
const BAR_H = cn(BAR, "h-1.5 flex-col px-2 py-px");

// `border-primary` is the STRONG edge role, not the weak one — AGENTS §7's inverted border rank. It
// is also exactly what the older `scrollbar-thin` utility paints (`theme.css:903`), and the two
// treatments coexist in one app, so they must agree.
const THUMB = "flex-1 rounded-full bg-border-primary";

export function ScrollView(props: ScrollViewProps) {
  const { axis = "vertical", fade, composite = false, className, style, viewportClassName, viewportRef, viewportStyle, children } = props;

  const showV = axis === "vertical" || axis === "both";
  const showH = axis === "horizontal" || axis === "both";

  const fadeAxis = fade === undefined ? (axis === "both" ? false : axis) : fade;

  const innerRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(innerRef, { axis: fadeAxis === false ? "vertical" : fadeAxis, enabled: fadeAxis !== false });

  // The fade hook needs the scrolling node and so may the host (Table measures it, `drag.ts`
  // auto-scrolls it). Merge rather than choose — a forwarded ref that silently wins would leave the
  // mask measuring nothing, which is invisible until content overflows.
  const setViewport = React.useCallback(
    (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof viewportRef === "function") viewportRef(node);
      else if (viewportRef != null) (viewportRef as React.RefObject<HTMLDivElement | null>).current = node;
    },
    [viewportRef]
  );

  return (
    // `role={undefined}` on both boxes, deliberately. Base UI stamps `role="presentation"` to say
    // "I am a wrapper" — but a scroll region is frequently wrapped AROUND something with a required
    // child list, and `presentation` is the one wrapper role that BREAKS that: axe's
    // `aria-required-children` reports "Element has children which are not allowed:
    // [role=presentation]" for a `role="menu"` whose rows now sit two presentational divs down. A
    // div with no role is generic — transparent to that traversal and identical to AT — which is
    // exactly what every scroller in this library was before it came through here.
    <ScrollArea.Root role={undefined} className={cn(ROOT, className)} style={style}>
      <ScrollArea.Viewport
        role={undefined}
        // The stable name of the box that SCROLLS. Tests (and an app that must reach past this
        // recipe) used to find it by `[class*="overscroll-contain"]`, which was never a name and is
        // gone now that containment is variant-gated. Base UI's own `data-has-overflow-y` cannot
        // stand in: the Root publishes it too, and the Root does not scroll — a `.first()` match
        // there reads a `scrollTop` that can never move.
        data-scroll-viewport=""
        // Spread, not `tabIndex={composite ? undefined : …}`: the point is to OMIT the prop when it
        // is not composite, so Base UI's own value survives. Passing `undefined` explicitly clears
        // it, which is exactly what the composite case wants and what every other case does not.
        {...(composite ? { tabIndex: undefined } : {})}
        ref={setViewport}
        className={cn(VIEWPORT, viewportClassName)}
        style={{ ...viewportStyle, ...(maskImage != null && { maskImage, WebkitMaskImage: maskImage }) }}
      >
        {children}
      </ScrollArea.Viewport>

      {showV ? (
        <ScrollArea.Scrollbar orientation="vertical" className={BAR_V}>
          <ScrollArea.Thumb className={THUMB} />
        </ScrollArea.Scrollbar>
      ) : null}

      {showH ? (
        <ScrollArea.Scrollbar orientation="horizontal" className={BAR_H}>
          <ScrollArea.Thumb className={THUMB} />
        </ScrollArea.Scrollbar>
      ) : null}

      {showV && showH ? <ScrollArea.Corner /> : null}
    </ScrollArea.Root>
  );
}
