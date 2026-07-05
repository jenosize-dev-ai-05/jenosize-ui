import * as React from "react";

import { cn } from "./cn";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export type ScrollAxis = "vertical" | "horizontal";

const DEFAULT_FADE = 16; // px — subtle edge fade

function fadeMask(axis: ScrollAxis, atStart: boolean, atEnd: boolean, size: number): string {
  const dir = axis === "vertical" ? "to bottom" : "to right";
  const start = atStart ? "#000 0" : `transparent 0, #000 ${size}px`;
  const end = atEnd ? "#000 100%" : `#000 calc(100% - ${size}px), transparent 100%`;
  return `linear-gradient(${dir}, ${start}, ${end})`;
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

  const [st, setSt] = React.useState({ scrollable: false, atStart: true, atEnd: true });

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el == null || !enabled) {
      setSt((p) => (!p.scrollable && p.atStart && p.atEnd ? p : { scrollable: false, atStart: true, atEnd: true }));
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
      setSt((p) => (p.scrollable === scrollable && p.atStart === atStart && p.atEnd === atEnd ? p : { scrollable, atStart, atEnd }));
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
      el.removeEventListener("scroll", measure);
      el.removeEventListener("input", measure);
    };
  }, [ref, axis, enabled]);

  return {
    scrollable: st.scrollable,
    maskImage: enabled && st.scrollable ? fadeMask(axis, st.atStart, st.atEnd, size) : undefined,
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
