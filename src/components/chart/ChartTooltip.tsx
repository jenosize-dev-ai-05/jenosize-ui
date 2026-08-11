/**
 * The chart tooltip — **internal, never exported.**
 *
 * Its surface is not merely *like* `<Tooltip>`'s, it IS `<Tooltip>`'s: both read the same tone table
 * from `src/lib/tooltip-surface.ts`. The two used to be parallel class strings with a comment in each
 * promising they'd stay in step — a promise nothing could enforce, since a chart tooltip and a real
 * tooltip never share a screenshot, so any drift would be invisible to every test, gate and baseline
 * this repo has.
 *
 * Recharts' `formatter` / `labelFormatter` plumbing is deliberately NOT ported: that is engine
 * vocabulary leaking through a public seam. Our `formatValue` is applied by us, here, before
 * anything is rendered — and the same function reaches the axis ticks and the screen-reader table,
 * so the three can never drift.
 *
 * The props recharts injects (`active`, `payload`, `label`) are typed structurally, because this
 * file may not import recharts — `primitives.ts` alone does.
 */

import { useLayoutEffect, useRef } from "react";

import { cn } from "../../lib/cn";
import { TOOLTIP_SWATCH, TOOLTIP_TONE, type TooltipTone } from "../../lib/tooltip-surface";

import { TOOLTIP, TOOLTIP_FOLLOW } from "./shared";

/** One row recharts hands us. Typed structurally — see the file comment. */
export interface TooltipPayloadEntry {
  name?: string | number;
  value?: number | string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

export interface ChartTooltipContentProps {
  /**
   * The mark's colour class, keyed by `dataKey` (cartesian) or by the datum's label (polar). The
   * swatch reads from the same map the mark did, so the two cannot disagree.
   */
  colors: Readonly<Record<string, string>>;
  /** Labels, keyed the same way — recharts' `name` is never trusted to round-trip ours. */
  labels: Readonly<Record<string, string>>;
  formatValue: (value: number) => string;
  /** Formats the title of a multi-series tooltip — the x-value. */
  formatLabel?: (value: unknown) => string;
  /** The host chart's `tooltipTone`. Same union `<Tooltip>` takes. @default "surface" */
  tone?: TooltipTone;

  /* Injected by recharts. */
  active?: boolean;
  payload?: readonly TooltipPayloadEntry[];
  label?: unknown;
}

/**
 * The key our `colors`/`labels` maps are keyed by — resolved AGAINST the maps, never guessed.
 *
 * Three candidates, because the engine identifies a mark differently per family: a cartesian series is
 * its `dataKey`, a polar datum is its own `name`. The candidate that WINS is the first one the maps
 * actually hold, which is the only way one function can serve both — an unconditional `dataKey ??`
 * spelled the polar key as the literal string `"value"` (both `<Pie>` and `<RadialBar>` take
 * `dataKey="value"`, since the value is the only numeric column a polar datum has), so the lookup
 * missed on every polar entry and the tooltip fell through to whatever `name` the engine echoed.
 *
 * `<Pie>` survived that only by accident — it takes a `nameKey`, so recharts echoed the slice's label
 * back as `name`. `<RadialBar>` has NO `nameKey` (recharts' own source says so, with a "why?"), so its
 * `name` falls back to the dataKey too and the caption rendered the word **"value"**.
 *
 * The final fallback prefers the DATUM's name for the same reason: if a caller's map ever misses, a
 * polar readout must still read "Mobile", never the column it was measured from.
 */
const keyOf = (entry: TooltipPayloadEntry, labels: Readonly<Record<string, string>>): string => {
  const datum = entry.payload?.["name"];
  for (const candidate of [entry.dataKey, entry.name, datum]) {
    const key = typeof candidate === "string" || typeof candidate === "number" ? String(candidate) : "";
    if (key && labels[key] !== undefined) return key;
  }
  return String(datum ?? entry.name ?? entry.dataKey ?? "");
};

/**
 * How many animation frames the APPEARANCE is allowed to take before the glide is armed. Two, because
 * recharts' first appearance is a TWO-PASS render and one frame is not always enough to see both — see
 * `usePointerFollow`. Not a duration: a frame is the unit that matters, since what is being avoided is
 * a style recalculation, and 2 frames is ~32ms, under the ~100ms at which a jump reads as motion.
 */
const APPEARANCE_FRAMES = 2;

/**
 * Owns the tooltip's motion, which recharts is told not to (`NO_ANIMATION`): the readout APPEARS at
 * the pointer, and only afterwards does it glide (`TOOLTIP_FOLLOW`).
 *
 * The returned ref goes on our surface, and `active` — not mount — is what the effect keys on. Recharts
 * renders this component from the moment the chart does, active or not (our own early `return null` is
 * the only thing keeping it off screen), so `[]` deps would fire ONCE, at chart mount, with no surface
 * in the DOM to find a wrapper from. `active` going false→true is the honest signal for "the tooltip
 * just appeared". Between two x-positions it stays true, so the glide runs untouched; on mouse-out the
 * cleanup takes the transition back off the wrapper, which is why the NEXT appearance cannot slide in
 * from wherever the last one ended.
 *
 * **Why a frame window and not "arm it after this commit".** Recharts positions the tooltip from the
 * size of its own content, which it does not know until it has measured the DOM — `useElementOffset`
 * seeds `lastBoundingBox` at `{ width: -1, height: -1 }` and fills it from a ref callback ＋
 * `ResizeObserver`. So the FIRST appearance of each chart renders TWICE: pass 1 lays the wrapper out
 * with an unmeasured box (which resolves to `translate(0, 0)` — the plot's top-left), pass 2 moves it
 * to the pointer. Arming the transition in pass 1's layout effect is the original bug wearing our
 * code: measured here, the readout still interpolated 0 → 206px over the full 400ms. Every LATER
 * appearance is single-pass (the box stays measured), so nothing but the first hover needs the second
 * frame — and the cost of granting it is that the very first pointer move after an appearance may land
 * instantly instead of gliding.
 *
 * `transition: "none"` for that window, rather than leaving it unset: recharts' own `transition` is
 * `undefined` at every render under `NO_ANIMATION`, so React's style diff has no value to write over
 * ours either way — but stating it makes the suppression a decision in the DOM rather than an absence,
 * and it survives a future recharts that decides to animate again.
 *
 * Reduced motion is checked here rather than through `motion-reduce:`, since the element being styled
 * is recharts' wrapper and a utility class cannot reach it — same reason `TOOLTIP_FOLLOW` is a style.
 */
function usePointerFollow(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!active) return;

    const wrapper = ref.current?.closest<HTMLElement>(".recharts-tooltip-wrapper");
    if (!wrapper) return;
    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    wrapper.style.transition = "none";

    let frame = 0;
    let remaining = APPEARANCE_FRAMES;
    const arm = () => {
      if (remaining-- > 0) {
        frame = requestAnimationFrame(arm);
        return;
      }
      wrapper.style.transition = TOOLTIP_FOLLOW;
    };
    frame = requestAnimationFrame(arm);

    return () => {
      cancelAnimationFrame(frame);
      wrapper.style.transition = "";
    };
  }, [active]);

  return ref;
}

export function ChartTooltipContent({ colors, labels, formatValue, formatLabel, tone = "surface", active, payload, label }: ChartTooltipContentProps) {
  /* Before the early return — a hook cannot be conditional. `active` is the hook's own trigger. */
  const ref = usePointerFollow(active === true);

  if (!active || !payload || payload.length === 0) return null;

  const t = TOOLTIP_TONE[tone];
  const surface = cn(TOOLTIP.layout, t.surface);
  const format = (value: TooltipPayloadEntry["value"]): string => (typeof value === "number" ? formatValue(value) : String(value ?? ""));

  /*
   * A ONE-row tooltip inverts: the value becomes the title and the name becomes the caption. That is
   * the reference's own inversion, and it reads better for a single number — a pie slice, a gauge
   * ring, or a single-series line.
   */
  if (payload.length === 1) {
    const entry = payload[0]!;
    const key = keyOf(entry, labels);
    return (
      <div ref={ref} className={surface}>
        <p className={t.title}>{format(entry.value)}</p>
        <p className={cn(TOOLTIP.row, t.supporting)}>{labels[key] ?? key}</p>
      </div>
    );
  }

  return (
    <div ref={ref} className={surface}>
      <p className={t.title}>{formatLabel ? formatLabel(label) : String(label ?? "")}</p>
      {payload.map((entry, index) => {
        const key = keyOf(entry, labels);
        return (
          /* The series colour rides as an inline `style` — on this row it is not type, it is what the
             `bg-current` swatch reads, and a style always beats the tone's `text-*` class. The tone's
             own colour is re-applied to the inner span, which IS type. */
          <p key={`${key}-${index}`} className={cn(TOOLTIP.row, t.supporting)} style={{ color: colors[key] }}>
            <span className={TOOLTIP_SWATCH} />
            <span className={t.supporting}>
              {labels[key] ?? key}: {format(entry.value)}
            </span>
          </p>
        );
      })}
    </div>
  );
}
