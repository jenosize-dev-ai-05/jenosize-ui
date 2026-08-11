/* The pill ROW inside a control shell — the ONE place that owns "many pills in one control".
 *
 * Four call sites share it: `TagInput` (pills in the field), `TagInputOuter` (pills in the block
 * below), `Select`'s `display="tags"` trigger, and `Combobox`'s multi chip row. Each renders its
 * OWN pill (a removable `<Tag>`, a view-only `<Tag>`, a Base UI `Combobox.Chip`) — this module owns
 * only the container: gap, vertical rhythm, and the wrap-vs-scroll decision keyed by `maxRows`.
 *
 * Lives in the FOUNDATION layer (`field/`) rather than in `tag-input/`, because a foundation module
 * may not import a control (`scripts/build-graph.mjs` gates it) and Select/Combobox need this too.
 */

import * as React from "react";

import { cn } from "../../lib/cn";
import { warnPositiveInt } from "../../lib/dev-warn";
import { useScrollFade } from "../../lib/scroll-fade";
import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";

import type { ControlSize } from "./control-size";

/** Vertical rhythm of a pill row inside a field shell — UUI: sm `py-2` (dropping to `py-1.5` once
 *  pills wrap in), md `py-2`, lg `py-2.5`. Lives on the row (the scroll region when capped), never
 *  on the ring-bearing box. */
export function tagShellPy(size: ControlSize, hasPills: boolean): string {
  if (size === "sm") return hasPills ? "py-1.5" : "py-2";
  return size === "lg" ? "py-2.5" : "py-2";
}

/** Total vertical padding px of the with-pills row (for the {@link useRowCap} math):
 *  sm py-1.5 ×2 = 12 · md py-2 ×2 = 16 · lg py-2.5 ×2 = 20. */
export const TAG_ROW_PAD_Y: Record<ControlSize, number> = { sm: 12, md: 16, lg: 20 };

/** Gap between pills (both axes) — as a class (for the flex container) and px (for the row-height
 *  math). **Keep the two in sync**: `useRowCap` computes a max-height from the px value, so a class
 *  that disagrees silently caps at the wrong height. UUI's TagList (and TagSelect's pill container)
 *  is `gap-1.5` (6px) at EVERY size, inner and outer. */
export const TAG_GAP_CLASS: Record<ControlSize, string> = { sm: "gap-1.5", md: "gap-1.5", lg: "gap-1.5" };
export const TAG_ROW_GAP: Record<ControlSize, number> = { sm: 6, md: 6, lg: 6 };

export interface RowCap {
  ref: React.RefObject<HTMLElement | null>;
  style: React.CSSProperties | undefined;
  /** True once content overflows the `maxRows` cap (drives inner top-packing). */
  scrollable: boolean;
}

/** Caps a scrollable region to exactly `maxRows` rows by MEASURING the rendered row height
 *  (robust to size/font — incl. taller Thai line boxes — instead of hardcoded px), and delegates
 *  the scroll affordance to {@link useScrollFade} (a subtle top/bottom fade). `rowGap`/`padY` are
 *  the region's static layout px (not font-dependent). Returns a ref for the scroll container, the
 *  inline style to apply, and whether it currently overflows. No-op when `maxRows` is null. */
export function useRowCap(maxRows: number | undefined, rowsLen: number, rowGap: number, padY: number): RowCap {
  // `maxRows` is a row COUNT; `0` / `-1` / `1.5` type-check and then silently produce a broken cap.
  // Warned once here rather than in each of TagInput / Select / Combobox (docs/type-safety-policy.md).
  warnPositiveInt("TagInput/Select/Combobox", "maxRows", maxRows);
  const ref = React.useRef<HTMLElement | null>(null);
  const [maxHeight, setMaxHeight] = React.useState<number | undefined>(undefined);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el == null || maxRows == null) {
      setMaxHeight(undefined);
      return;
    }
    const measure = () => {
      const row = el.firstElementChild as HTMLElement | null; // a pill (uniform height); the caret is shorter
      const rowH = row ? row.getBoundingClientRect().height : 0;
      if (rowH === 0) return; // not laid out yet (e.g. jsdom) — leave untouched
      const next = Math.round(padY + maxRows * rowH + Math.max(0, maxRows - 1) * rowGap);
      setMaxHeight((p) => (p === next ? p : next));
    };
    measure();
    const ro = new ResizeObserver(measure); // width rewrap + reflow
    ro.observe(el);
    void document.fonts?.ready.then(measure); // row height shifts once Inter/Noto Sans Thai load
    return () => ro.disconnect();
  }, [maxRows, rowsLen, rowGap, padY]);

  const { maskImage, scrollable } = useScrollFade(ref, { axis: "vertical", enabled: maxRows != null });

  const style: React.CSSProperties | undefined = maxRows == null ? undefined : { maxHeight, ...(maskImage && { maskImage, WebkitMaskImage: maskImage }) };

  return { ref, style, scrollable };
}

export interface TagRowOptions {
  size: ControlSize;
  /** The row CAP, so it reads the obvious way — see {@link useTagRow}. */
  maxRows?: number;
  /** Pill count — the re-measure trigger for the cap. */
  count: number;
  /** Whether any pill is present (drives the sm vertical-rhythm shift). */
  hasPills: boolean;
  /** Scrollbar in the capped (vertical) mode. `"thin"` where the row is a plain container with the
   *  height for a bar (TagInput); `"none"` for a row INSIDE an interactive control — a visible
   *  thumb inside Select's `<button>` trigger would open the popup when clicked, so those rows lean
   *  on the edge fade alone (wheel/trackpad scrolling still works). @default "none" */
  scrollbar?: "thin" | "none";
  /** Apply {@link tagShellPy}. False for `TagInputOuter`'s standalone block below the field, which
   *  has no shell to breathe inside. @default true */
  padY?: boolean;
}

export interface TagRow {
  /** Callback ref for the row element — feeds both the cap and the horizontal fade. */
  ref: (node: HTMLElement | null) => void;
  /** The live row node (for hit-testing, e.g. "did the click land on the row's padding?"). */
  rowRef: React.RefObject<HTMLElement | null>;
  className: string;
  style: React.CSSProperties | undefined;
  /** True in the vertical-cap mode (`maxRows > 1`). */
  capped: boolean;
  /** True while the capped row actually overflows. */
  scrollable: boolean;
}

/** The pill row's container: gap, vertical rhythm, and the wrap-vs-scroll decision.
 *
 *  `maxRows` is literally a CAP on rows, so it reads the obvious way — and it means the SAME thing
 *  on TagInput, Select (`display="tags"`) and Combobox (multi):
 *    • unset  — uncapped: pills wrap and the control auto-resizes to fit them (the UUI default).
 *    • ={1}   — one row: pills stay on ONE line and the row scrolls SIDEWAYS behind an edge fade,
 *               so the control holds a fixed bar height however many values there are.
 *    • ={n>1} — wrap into at most n rows, the excess scrolling VERTICALLY behind a top/bottom fade.
 *
 *  In EVERY mode the row is also `overflow-x-auto`, so a single unbroken token wider than the
 *  control is clipped by the scroll region instead of escaping the ring — and the fade-masked
 *  region always sits INSIDE the chrome, so the ring itself is never masked (a CSS mask fades a
 *  masked element's own border; see `lib/scroll-fade.tsx`).
 *
 *  Returns the composed container class + inline style; **the caller renders the pills**, since the
 *  three hosts use three different pill implementations. */
export function useTagRow(opts: TagRowOptions): TagRow {
  const { size, maxRows, count, hasPills, scrollbar = "none", padY = true } = opts;

  const singleRow = maxRows === 1;
  const capped = maxRows != null && !singleRow; // vertical cap: wrap into N rows, then scroll

  const { ref: capRef, style: capStyle, scrollable } = useRowCap(capped ? maxRows : undefined, count, TAG_ROW_GAP[size], padY ? TAG_ROW_PAD_Y[size] : 0);

  // The vertical cap owns the mask when it is active (only one mask-image per element); otherwise
  // the horizontal fade hints the sideways overflow — a full row of pills, or one over-long value.
  const hRef = React.useRef<HTMLElement | null>(null);
  const { maskImage } = useScrollFade(hRef, { axis: "horizontal", enabled: !capped });

  // One DOM node, two hooks: each is inert in the other's mode, so they can share the row.
  const rowRef = React.useRef<HTMLElement | null>(null);
  const ref = React.useCallback(
    (node: HTMLElement | null) => {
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

  return { ref, rowRef, className, style: capped ? capStyle : maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined, capped, scrollable };
}
