import { useScrollFade } from './chunk-O2LG3PNI.js';
import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnPositiveInt } from './chunk-SF3HCW4G.js';
import * as React from 'react';

function tagShellPy(size, hasPills) {
  if (size === "sm") return hasPills ? "py-1.5" : "py-2";
  return size === "lg" ? "py-2.5" : "py-2";
}
var TAG_ROW_PAD_Y = { sm: 12, md: 16, lg: 20 };
var TAG_GAP_CLASS = { sm: "gap-1.5", md: "gap-1.5", lg: "gap-1.5" };
var TAG_ROW_GAP = { sm: 6, md: 6, lg: 6 };
function useRowCap(maxRows, rowsLen, rowGap, padY) {
  warnPositiveInt("TagInput/Select/Combobox", "maxRows", maxRows);
  const ref = React.useRef(null);
  const [maxHeight, setMaxHeight] = React.useState(void 0);
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el == null || maxRows == null) {
      setMaxHeight(void 0);
      return;
    }
    const measure = () => {
      const row = el.firstElementChild;
      const rowH = row ? row.getBoundingClientRect().height : 0;
      if (rowH === 0) return;
      const next = Math.round(padY + maxRows * rowH + Math.max(0, maxRows - 1) * rowGap);
      setMaxHeight((p) => p === next ? p : next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [maxRows, rowsLen, rowGap, padY]);
  const { maskImage, scrollable } = useScrollFade(ref, { axis: "vertical", enabled: maxRows != null });
  const style = maxRows == null ? void 0 : { maxHeight, ...maskImage && { maskImage, WebkitMaskImage: maskImage } };
  return { ref, style, scrollable };
}
function useTagRow(opts) {
  const { size, maxRows, count, hasPills, scrollbar = "none", padY = true } = opts;
  const singleRow = maxRows === 1;
  const capped = maxRows != null && !singleRow;
  const { ref: capRef, style: capStyle, scrollable } = useRowCap(capped ? maxRows : void 0, count, TAG_ROW_GAP[size], padY ? TAG_ROW_PAD_Y[size] : 0);
  const hRef = React.useRef(null);
  const { maskImage } = useScrollFade(hRef, { axis: "horizontal", enabled: !capped });
  const rowRef = React.useRef(null);
  const ref = React.useCallback(
    (node) => {
      rowRef.current = node;
      hRef.current = node;
      capRef.current = node;
    },
    [capRef]
  );
  const className = cn(
    "flex items-center",
    TAG_GAP_CLASS[size],
    padY && tagShellPy(size, hasPills),
    singleRow ? "flex-nowrap" : "flex-wrap",
    // Sideways overflow is possible in EVERY mode (a lone over-long value), so the row is always
    // `overflow-x-auto`. The two scrollbar utilities are mutually exclusive here (tailwind-merge
    // can't know they conflict — they are ours).
    "overflow-x-auto overscroll-x-contain",
    // `overscroll-y-contain` only while the cap is ACTUALLY overflowing. `contain` on an axis with
    // nothing to scroll swallows the wheel rather than chaining it, so a capped row that happens to
    // fit froze the page under the pointer — the same fault `src/lib/scroll-area.tsx` documents. The
    // X axis above stays ungated: sideways overflow is possible in every mode here, and a 40px
    // control strip has no vertical page scroll to hand back.
    capped ? cn(scrollbar === "thin" ? "scrollbar-thin" : "scrollbar-none", "overflow-y-auto", scrollable && "overscroll-y-contain") : "scrollbar-none",
    // Once the cap engages, pack the rows to the top instead of centring the clipped block.
    capped && scrollable && "items-start"
  );
  return { ref, rowRef, className, style: capped ? capStyle : maskImage ? { maskImage, WebkitMaskImage: maskImage } : void 0, capped, scrollable };
}

export { useTagRow };
//# sourceMappingURL=chunk-VDFWWWLL.js.map
//# sourceMappingURL=chunk-VDFWWWLL.js.map