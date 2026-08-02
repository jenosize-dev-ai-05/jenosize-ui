import * as React from "react";

import { cn } from "./cn";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export type ScrollAxis = "vertical" | "horizontal";

const DEFAULT_FADE = 16; // px — subtle edge fade

/** Build the edge-fade gradient. `padStart`/`padEnd` inset the stops so the fade lands on the
 *  element's INK rather than on its padding — see {@link inkPadding} for when that applies. */
function fadeMask(axis: ScrollAxis, atStart: boolean, atEnd: boolean, size: number, padStart = 0, padEnd = 0): string {
  const dir = axis === "vertical" ? "to bottom" : "to right";
  const start = atStart ? "#000 0" : padStart > 0 ? `transparent ${padStart}px, #000 ${padStart + size}px` : `transparent 0, #000 ${size}px`;
  const end = atEnd
    ? "#000 100%"
    : padEnd > 0
      ? `#000 calc(100% - ${padEnd + size}px), transparent calc(100% - ${padEnd}px)`
      : `#000 calc(100% - ${size}px), transparent 100%`;
  return `linear-gradient(${dir}, ${start}, ${end})`;
}

/** Parse a computed CSS length ("12px") to a number. `parseFloat` is required here — `Number("12px")`
 *  is NaN — and jsdom returns "" for unresolved utility classes, hence the `|| 0`. */
// eslint-disable-next-line unicorn/prefer-number-coercion
const cssPx = (value: string): number => Number.parseFloat(value) || 0;

/**
 * How far the fade must be inset from each edge so it lands on TEXT instead of on padding.
 *
 * A single-line `<input>` clips its value at the **content box**: its padding never holds ink, even
 * though that padding counts toward `scrollWidth`. A fade measured from the element edge therefore
 * lands almost entirely on empty padding — a bar control with `pr-3` (12px) against a 16px fade
 * leaves ~4px of faded glyph, which reads as "scroll fade does nothing". Insetting by the padding
 * makes the gradient cover the last 16px of actual digits.
 *
 * Deliberately **`<input>` only**:
 * - A scrolling `<div>` (e.g. DateInput's segment row, a popup list) scrolls its content *through*
 *   the padding, so that padding does hold ink and must stay opaque.
 * - `<textarea>` is left alone too: its padding likewise participates in the scroll region and it
 *   has not been verified to clip at the content box the way a single-line input does. Insetting it
 *   on a guess would risk masking away a strip of real text — a worse failure than a subtle fade.
 */
function inkPadding(el: HTMLElement, vertical: boolean): { padStart: number; padEnd: number } {
  if (!(el instanceof HTMLInputElement)) return { padStart: 0, padEnd: 0 };
  const cs = getComputedStyle(el);
  return {
    padStart: cssPx(vertical ? cs.paddingTop : cs.paddingLeft),
    padEnd: cssPx(vertical ? cs.paddingBottom : cs.paddingRight),
  };
}

export interface ScrollFadeOptions {
  /** Scroll axis to fade. @default "vertical" */
  axis?: ScrollAxis;
  /** Turn the affordance on/off. @default true */
  enabled?: boolean;
  /** Fade length in px. @default 16 */
  size?: number;
}

export interface ScrollFadeState {
  /** CSS mask fading the edge(s) that still have content; `undefined` when not overflowing. */
  maskImage: string | undefined;
  /** True while the tracked axis overflows its container. */
  scrollable: boolean;
}

/** Tracks the scroll position of `ref`'s element and returns a CSS `mask-image` that fades the
 *  leading/trailing edge along `axis` — a scroll affordance that works where native scrollbars
 *  auto-hide (macOS). **Apply the mask to an element WITHOUT its own border** (a masked element's
 *  border/ring fades too); keep chrome on a parent. Re-measures on resize, scroll, input, and
 *  font load. Works on the natively-scrolling element (`<input>`, `<textarea>`) or an inner div. */
export function useScrollFade(ref: React.RefObject<HTMLElement | null>, options?: ScrollFadeOptions): ScrollFadeState {
  const axis = options?.axis ?? "vertical";
  const enabled = options?.enabled ?? true;
  const size = options?.size ?? DEFAULT_FADE;

  const [st, setSt] = React.useState({ scrollable: false, atStart: true, atEnd: true, padStart: 0, padEnd: 0 });

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el == null || !enabled) {
      setSt((p) => (!p.scrollable && p.atStart && p.atEnd ? p : { ...p, scrollable: false, atStart: true, atEnd: true }));
      return;
    }

    const measure = () => {
      const vertical = axis === "vertical";
      const scrollLen = vertical ? el.scrollHeight : el.scrollWidth;
      const clientLen = vertical ? el.clientHeight : el.clientWidth;
      const pos = vertical ? el.scrollTop : el.scrollLeft;
      const scrollable = scrollLen > clientLen + 1;
      const atStart = pos <= 1;
      const atEnd = pos + clientLen >= scrollLen - 1;
      // Only needed while overflowing, and it tracks the size prop via the ResizeObserver below.
      const { padStart, padEnd } = scrollable ? inkPadding(el, vertical) : { padStart: 0, padEnd: 0 };
      setSt((p) =>
        p.scrollable === scrollable && p.atStart === atStart && p.atEnd === atEnd && p.padStart === padStart && p.padEnd === padEnd
          ? p
          : { scrollable, atStart, atEnd, padStart, padEnd }
      );
    };

    measure();
    // Popups mount fresh on open and this layout effect runs BEFORE the positioner's async
    // reflow sets `--available-height`, so the first measure sees an uncapped (max-height:none)
    // element and reports `scrollable:false`. Re-measure after the next two frames, once
    // positioning + the height clamp have settled. (Base UI wires the same re-measure to its
    // `isPositioned` state for the Select scroll arrows.)
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(measure);
    });
    const ro = new ResizeObserver(measure); // size / rewrap / content reflow
    ro.observe(el);
    // A ResizeObserver on the container CANNOT see content-driven overflow: adding a chip to a
    // fixed-width row grows `scrollWidth` while the row's own box stays identical, so RO never
    // fires and the fade would go stale (e.g. picking a 4th value in a multi-select). Watch the
    // child list too — that is the signal a scroll region's content changed.
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true, subtree: true });
    // A directional fade needs the live scroll offset, which IntersectionObserver can't give
    // without sentinel nodes inside the content (they'd disturb flex-wrap / input text flow).
    // eslint-disable-next-line unicorn/prefer-observer-apis
    el.addEventListener("scroll", measure, { passive: true });
    el.addEventListener("input", measure); // caret-driven scroll in inputs (bubbles for wrappers too)
    void document.fonts?.ready.then(measure); // row/line height shifts once webfonts load
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      ro.disconnect();
      mo.disconnect();
      el.removeEventListener("scroll", measure);
      el.removeEventListener("input", measure);
    };
  }, [ref, axis, enabled]);

  return {
    scrollable: st.scrollable,
    maskImage: enabled && st.scrollable ? fadeMask(axis, st.atStart, st.atEnd, size, st.padStart, st.padEnd) : undefined,
  };
}

function setRef<T>(ref: React.Ref<T> | undefined, value: T | null): void {
  if (typeof ref === "function") ref(value);
  else if (ref != null) (ref as React.MutableRefObject<T | null>).current = value;
}

export interface ScrollFadeProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Scroll axis to fade. @default "vertical" */
  axis?: ScrollAxis;
  /** Fade length in px. @default 16 */
  fadeSize?: number;
  /** Classes for the inner scrolling viewport (overflow direction is added automatically). */
  viewportClassName?: string;
  /** Ref to the inner scrolling viewport. */
  viewportRef?: React.Ref<HTMLDivElement>;
}

/** Turnkey border-safe scroll region: renders chrome (border/padding via `className`) on a static
 *  outer wrapper and the scrollable content in an inner viewport that carries the fade mask — so
 *  the border is never faded. For arbitrary content (lists, panels). Native controls that scroll
 *  themselves (`<input>`/`<textarea>`) should use {@link useScrollFade} directly instead. */
export function ScrollFade({ axis = "vertical", fadeSize, viewportClassName, viewportRef, className, children, ...rest }: ScrollFadeProps) {
  const innerRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(innerRef, { axis, size: fadeSize });
  const overflow = axis === "vertical" ? "overflow-y-auto" : "overflow-x-auto";

  return (
    <div className={className} {...rest}>
      <div
        ref={(node) => {
          innerRef.current = node;
          setRef(viewportRef, node);
        }}
        className={cn(overflow, "overscroll-contain", viewportClassName)}
        style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
