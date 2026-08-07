import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import * as React from 'react';

var DEFAULT_FADE = 16;
function fadeMask(axis, atStart, atEnd, size, padStart = 0, padEnd = 0) {
  const dir = axis === "vertical" ? "to bottom" : "to right";
  const start = atStart ? "#000 0" : padStart > 0 ? `transparent ${padStart}px, #000 ${padStart + size}px` : `transparent 0, #000 ${size}px`;
  const end = atEnd ? "#000 100%" : padEnd > 0 ? `#000 calc(100% - ${padEnd + size}px), transparent calc(100% - ${padEnd}px)` : `#000 calc(100% - ${size}px), transparent 100%`;
  return `linear-gradient(${dir}, ${start}, ${end})`;
}
var cssPx = (value) => Number.parseFloat(value) || 0;
function inkPadding(el, vertical) {
  if (!(el instanceof HTMLInputElement)) return { padStart: 0, padEnd: 0 };
  const cs = getComputedStyle(el);
  return {
    padStart: cssPx(vertical ? cs.paddingTop : cs.paddingLeft),
    padEnd: cssPx(vertical ? cs.paddingBottom : cs.paddingRight)
  };
}
function useScrollFade(ref, options) {
  const axis = options?.axis ?? "vertical";
  const enabled = options?.enabled ?? true;
  const size = options?.size ?? DEFAULT_FADE;
  const [st, setSt] = React.useState({ scrollable: false, atStart: true, atEnd: true, padStart: 0, padEnd: 0 });
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el == null || !enabled) {
      setSt((p) => !p.scrollable && p.atStart && p.atEnd ? p : { ...p, scrollable: false, atStart: true, atEnd: true });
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
      const { padStart, padEnd } = scrollable ? inkPadding(el, vertical) : { padStart: 0, padEnd: 0 };
      setSt(
        (p) => p.scrollable === scrollable && p.atStart === atStart && p.atEnd === atEnd && p.padStart === padStart && p.padEnd === padEnd ? p : { scrollable, atStart, atEnd, padStart, padEnd }
      );
    };
    measure();
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(measure);
    });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true, subtree: true });
    el.addEventListener("scroll", measure, { passive: true });
    el.addEventListener("input", measure);
    void document.fonts?.ready.then(measure);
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
    maskImage: enabled && st.scrollable ? fadeMask(axis, st.atStart, st.atEnd, size, st.padStart, st.padEnd) : void 0
  };
}

export { useScrollFade };
//# sourceMappingURL=chunk-O2LG3PNI.js.map
//# sourceMappingURL=chunk-O2LG3PNI.js.map