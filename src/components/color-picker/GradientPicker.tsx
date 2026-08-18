"use client";

import * as React from "react";

import { cn } from "../../lib/cn";
import { BLACK, parseColor, reverseStops, sampleStops, sortStops, toCss, toHex, type GradientStop, type GradientType } from "../../lib/color-value";
import { devWarn, warnRange } from "../../lib/dev-warn";
import { useLabels, type LabelReader } from "../../lib/labels";
import { token } from "../../lib/token";
import { Button } from "../button/Button";
import { controlBoxClasses } from "../field/shell";
import { ArrowLeftRightIcon, PlusIcon, XIcon } from "../icons/core";
import { NativeSelect } from "../select/NativeSelect";

import { COLOR_PICKER_LABELS } from "./labels";
import { AREA, GradientSwatchRow, THUMB, TRACK } from "./shared";
import {
  emitPick,
  gradientSwatchColors,
  gradientSwatchMeta,
  normalizeGradientSwatch,
  resolveGradientSwatch,
  useResolvedColors,
  type ColorPickMeta,
  type GradientSwatch,
} from "./swatches";
import { trackKeyStep, useTrackDrag } from "./track-drag";
import { ValuePair } from "./ValueRow";

import type { ColorPickerLabels } from "./labels";

/** The gradient half of `ColorPickerValue`, on its own — this component never edits a solid. */
export interface GradientValue {
  readonly kind: "gradient";
  readonly type: GradientType;
  readonly angle: number;
  readonly stops: readonly GradientStop[];
}

export interface GradientPickerProps {
  value: GradientValue;
  /**
   * `meta` is present only when the change came from a saved gradient, and carries its `label`.
   *
   * **No `token` on this path, unlike a colour pick's** — a ramp has many colours and no single
   * reference, so there is nothing to echo. See {@link GradientSwatch}.
   */
  onValueChange: (value: GradientValue, meta?: ColorPickMeta) => void;
  /* NO `formats` here, deliberately. A stop row shows ONE colour and takes any notation the parser
   * reads; the format dropdown is a property of the whole picker, chosen once beside the solid body,
   * and repeating it per stop would be five copies of one decision with nowhere to put the control. */
  /** Show each stop's opacity segment. @default true */
  alpha?: boolean;
  /**
   * The saved-gradient shortcuts. `undefined` drops the whole section; `[]` renders its empty message.
   *
   * **Persistence is the caller's**, exactly as it is for colours: a saved palette is a preference, and
   * a preference the server must render is a cookie that arrives as a prop.
   *
   * A whole {@link GradientValue}, or a `{ gradient, label }` — and a label is worth more here than it
   * is on a colour, because the fallback name is the ramp's own CSS.
   */
  swatches?: readonly (GradientValue | GradientSwatch)[];
  /** Adds the "Add" affordance, reporting the gradient in force. Without it the row stays selectable. */
  onAddSwatch?: (gradient: GradientValue) => void;
  /**
   * A save is in flight: Add shows its spinner and stops taking presses. `swatches` is CONTROLLED, so
   * the order (optimistic, or after the round trip) stays the caller's — this is only the affordance,
   * which is the one part they cannot express by withholding a handler. @default false
   */
  addingSwatch?: boolean;
  labels?: ColorPickerLabels;
  /** Layout and spacing only, merged via `cn()`. */
  className?: string;
}

const TYPES: readonly GradientType[] = ["linear", "radial", "angular", "diamond"];

const TYPE_LABEL: Record<GradientType, keyof typeof COLOR_PICKER_LABELS> = {
  linear: "typeLinear",
  radial: "typeRadial",
  angular: "typeAngular",
  diamond: "typeDiamond",
};

/** The minimum a gradient can be. Below two stops there is no ramp, only a colour. */
export const MIN_STOPS = 2;

const clamp01 = (n: number) => (n < 0 ? 0 : Math.min(n, 1));
const pct = (n: number) => `${Math.round(n * 100)}%`;

/**
 * The two ends of the gradient line, in percent of the square.
 *
 * CSS measures a gradient angle CLOCKWISE FROM NORTH — `0deg` paints upward, `90deg` to the right —
 * which is neither the screen's y-down convention nor `atan2`'s. Both directions of that conversion
 * live here so no call site re-derives one and gets the quadrant wrong.
 */
function endpoints(angle: number): { start: [number, number]; end: [number, number] } {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad) * 50;
  const dy = Math.cos(rad) * 50;
  return { start: [50 - dx, 50 + dy], end: [50 + dx, 50 - dy] };
}

/** A point in the square (0–1, y from the top) → the CSS angle its endpoint would set. */
function angleAt(x: number, y: number): number {
  const deg = (Math.atan2(x - 0.5, 0.5 - y) * 180) / Math.PI;
  return (Math.round(deg) + 360) % 360;
}

/**
 * The gradient body — a direction area, a type row, a stop rail, and one editable row per stop.
 *
 * **The angle has ONE owner: `value.angle`.** The two endpoint handles are a VIEW of it (their
 * positions are derived) and a way to set it (a drag reports a point, which becomes an angle); they
 * are never stored. Storing the points too would be the same two-channels defect the picker refuses
 * everywhere else — and the two could then disagree about a gradient that is 45° in one of them.
 *
 * **The stop list is kept sorted in state**, because a stop's offset IS its identity on the rail: a
 * thumb dragged past its neighbour has genuinely become the later stop, and any other model has to
 * carry a second ordering that the rail then contradicts.
 */
export function GradientPicker({ value, onValueChange, alpha = true, swatches, onAddSwatch, addingSwatch = false, labels, className }: GradientPickerProps) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const root = React.useRef<HTMLDivElement>(null);
  const stops = React.useMemo(() => sortStops(value.stops), [value.stops]);

  React.useEffect(() => {
    // `angle` is open by design — a continuous range has no union to narrow it to — so it owes a
    // warning wherever a bad value would otherwise be absorbed. It is WRAPPED, not clamped: 361° and
    // 1° are the same direction, so a value out of range is arithmetic rather than a mistake. Only a
    // non-finite one is a real error, and a wrap would turn it into 0 silently.
    warnRange("GradientPicker", "angle", Number.isFinite(value.angle) ? 0 : NaN, 0, 360);
  }, [value.angle]);

  React.useEffect(() => {
    if (value.stops.length < MIN_STOPS) {
      devWarn(
        `<GradientPicker> was given ${value.stops.length} stop(s); a gradient needs at least ${MIN_STOPS}. The rail renders what it was handed, but the ramp has no direction until a second stop exists.`
      );
    }
  }, [value.stops.length]);

  const emit = (next: Partial<GradientValue>) => onValueChange({ ...value, ...next });
  const setStops = (next: readonly GradientStop[]) => emit({ stops: sortStops(next) });

  /* ------------------------------------------------------------------- the saved gradients */

  /* The ramp in force, in the canonical form a swatch is compared against and saved in — stops sorted,
   * which is what `stops` above already is. Built here rather than at three call sites so "the current
   * gradient" is ONE expression: the chip's selected state, the Add report and its accessible name are
   * three views of the same thing and must not be able to disagree. */
  const current = React.useMemo<GradientValue>(() => ({ ...value, stops }), [value, stops]);
  const currentCss = toCss(current);

  const savedItems = React.useMemo(() => (swatches ?? []).map((s) => normalizeGradientSwatch(s)), [swatches]);
  // Every stop of every swatch, flat: a `var()` in a stop resolves through the same probe a colour
  // swatch uses, and a literal never touches the DOM at all.
  const { lookup, resolveNow } = useResolvedColors(
    React.useMemo(() => gradientSwatchColors(savedItems), [savedItems]),
    root
  );

  const replaceStop = (index: number, patch: Partial<GradientStop>) => setStops(stops.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  /* ------------------------------------------------------------------ the direction area */

  // Which endpoint is being dragged. A ref rather than state: it is read inside the gesture and
  // nothing renders from it, so putting it in state would only add a render per press.
  const dragEnd = React.useRef<"start" | "end">("end");

  const area = useTrackDrag({
    onDrag: (pt) => {
      const a = angleAt(pt.x, pt.y);
      emit({ angle: dragEnd.current === "end" ? a : (a + 180) % 360 });
    },
  });

  const { start, end } = endpoints(value.angle);

  // Both endpoints steer the SAME angle — the pair is one control with two grips, so one handler
  // serves them and there is nothing per-end to remember.
  const onEndpointKey = (e: React.KeyboardEvent<HTMLElement>) => {
    const move = trackKeyStep(e.key, { axis: "x", step: 1 / 360, largeStep: 15 / 360 });
    if (move === null) return;
    e.preventDefault();
    if ("absolute" in move) emit({ angle: move.absolute === "min" ? 0 : 180 });
    else emit({ angle: (value.angle + move.dx * 360 + 360) % 360 });
  };

  const handle = (which: "start" | "end", at: [number, number], offset: number) => (
    <div
      key={which}
      role="slider"
      tabIndex={0}
      aria-label={t.stopAt({ percent: pct(offset) })}
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(which === "end" ? value.angle : (value.angle + 180) % 360)}
      aria-valuetext={t.hueValue({ degrees: String(Math.round(value.angle)) })}
      onKeyDown={onEndpointKey}
      onPointerDown={() => {
        dragEnd.current = which;
      }}
      className={cn(THUMB, "z-10")}
      style={{
        left: `${at[0]}%`,
        top: `${at[1]}%`,
        background: sampleStops(stops, offset),
      }}
    />
  );

  /* --------------------------------------------------------------------- the stop rail */

  // Which thumb a rail gesture is moving — set on pointer-down, `null` while the press landed on
  // empty track (which ADDS a stop rather than moving one).
  const railTarget = React.useRef<number | null>(null);

  const rail = useTrackDrag({
    onDrag: (pt, phase) => {
      if (phase === "start" && railTarget.current === null) {
        // A press on empty track adds a stop THERE, in the colour the ramp already shows — see
        // `sampleStops`. Taking the nearest stop's colour would change the gradient a click was
        // supposed to leave alone.
        const added = { color: sampleStops(stops, pt.x), offset: clamp01(pt.x) };
        const next = sortStops([...stops, added]);
        railTarget.current = next.indexOf(added);
        setStops(next);
        return;
      }
      const i = railTarget.current;
      if (i === null) return;
      const moved = stops.map((s, k) => (k === i ? { ...s, offset: clamp01(pt.x) } : s));
      // Re-sorted every frame, so dragging past a neighbour REORDERS rather than stopping dead —
      // and the index follows the stop, not the position.
      const sorted = sortStops(moved);
      railTarget.current = sorted.indexOf(moved[i]!);
      setStops(sorted);
    },
    onEnd: () => {
      railTarget.current = null;
    },
    onCancel: () => {
      railTarget.current = null;
    },
  });

  const onRailKey = (index: number) => (e: React.KeyboardEvent<HTMLElement>) => {
    const stop = stops[index];
    if (stop === undefined) return;
    if ((e.key === "Delete" || e.key === "Backspace") && stops.length > MIN_STOPS) {
      e.preventDefault();
      setStops(stops.filter((_, i) => i !== index));
      return;
    }
    const move = trackKeyStep(e.key, { axis: "x", step: 0.01, largeStep: 0.1 });
    if (move === null) return;
    e.preventDefault();
    const next = "absolute" in move ? (move.absolute === "min" ? 0 : 1) : clamp01(stop.offset + move.dx);
    setStops(stops.map((s, i) => (i === index ? { ...s, offset: next } : s)));
  };

  /* ------------------------------------------------------------------------- the rows */

  const setStopColor = (index: number, text: string): boolean => {
    const rgba = parseColor(text, { quiet: true });
    if (rgba === null) return false;
    replaceStop(index, { color: toHex(alpha ? rgba : { ...rgba, a: 1 }) });
    return true;
  };

  const addStop = () => {
    // Appended at the widest gap rather than at the end, so "Add" never stacks two stops on one
    // offset — which would look like nothing happened.
    let at = 0.5;
    let widest = -1;
    for (let i = 0; i < stops.length - 1; i++) {
      const gap = stops[i + 1]!.offset - stops[i]!.offset;
      if (gap > widest) {
        widest = gap;
        at = stops[i]!.offset + gap / 2;
      }
    }
    setStops([...stops, { color: sampleStops(stops, at), offset: at }]);
  };

  // Painted at 90deg REGARDLESS of the real angle: the rail shows the ramp, not the direction. The
  // direction is what the area above it is for, and turning the rail with the gradient would make a
  // 180° gradient's stops run right-to-left against their own offsets.
  const railPaint = `linear-gradient(90deg, ${stops.map((s) => `${s.color} ${pct(s.offset)}`).join(", ")})`;

  return (
    <div ref={root} className={cn("flex flex-col gap-3 p-4", className)}>
      <div {...area.trackProps} role="group" aria-label={t.direction} className={cn(AREA, area.trackProps.className, "bg-transparent")}>
        <div className="absolute inset-0 overflow-hidden rounded-lg ring-[0.5px] ring-on-color ring-inset" style={{ background: toCss(value) }} />
        {/* An SVG STROKE, not a rule: `docs/rule-policy.md` is explicit that a background-image
            gradient cannot follow an arbitrary angle, so a dashed guide at 37° is one of the
            permanently-out cases rather than an oversight. The stroke is `fg-on-color` — constant
            white at 50%, because it sits on the user's gradient, not on the page. */}
        <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
          <line
            x1={`${start[0]}%`}
            y1={`${start[1]}%`}
            x2={`${end[0]}%`}
            y2={`${end[1]}%`}
            stroke={token("fg-on-color")}
            strokeWidth={2}
            strokeDasharray="3 5"
            strokeLinecap="round"
          />
        </svg>
        {handle("start", start, 0)}
        {handle("end", end, 1)}
      </div>

      <div className="flex items-center justify-between gap-3">
        <NativeSelect
          size="sm"
          fullWidth={false}
          className="w-32"
          aria-label={t.gradientType}
          options={TYPES.map((type) => ({ value: type, label: t[TYPE_LABEL[type]] as string }))}
          value={value.type}
          onChange={(e) => emit({ type: e.target.value as GradientType })}
        />
        <Button
          variant="tertiary"
          color="neutral"
          size="sm"
          iconOnly
          leading={<ArrowLeftRightIcon />}
          aria-label={t.reverse}
          onClick={() => setStops(reverseStops(stops))}
        />
      </div>

      <div {...rail.trackProps} role="group" aria-label={t.stopRail} className={cn(TRACK, rail.trackProps.className)} style={{ background: railPaint }}>
        {stops.map((stop, index) => (
          <div
            key={`${stop.offset}-${index}`}
            role="slider"
            tabIndex={0}
            aria-label={t.stopAt({ percent: pct(stop.offset) })}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(stop.offset * 100)}
            aria-valuetext={pct(stop.offset)}
            onPointerDown={() => {
              railTarget.current = index;
            }}
            onKeyDown={onRailKey(index)}
            className={cn(THUMB, "top-1/2")}
            style={{ left: pct(stop.offset), background: stop.color }}
          />
        ))}
      </div>

      <div className="flex items-center gap-3">
        <p className="flex-1 text-sm font-semibold text-secondary">{t.stops}</p>
        <Button variant="link" color="neutral" size="sm" leading={<PlusIcon />} onClick={addStop}>
          {t.addStop}
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        {stops.map((stop, index) => {
          const rgba = parseColor(stop.color, { quiet: true }) ?? BLACK;
          return (
            <div key={`row-${stop.offset}-${index}`} className="flex items-center gap-3">
              <OffsetInput t={t} offset={stop.offset} onCommit={(next) => replaceStop(index, { offset: next })} />
              <div className="flex min-w-0 flex-1 items-center gap-1">
                <ValuePair
                  t={t}
                  className="flex-1"
                  text={toHex({ ...rgba, a: 1 })}
                  onCommit={(text) => setStopColor(index, text)}
                  color={stop.color}
                  alpha={alpha ? rgba.a : null}
                  onAlphaChange={(a) => replaceStop(index, { color: toHex({ ...rgba, a }) })}
                />
                {/* ABSENT below the minimum, never disabled — the same rule the eyedropper follows.
                    A disabled control with no explanation is worse than no control, and the type
                    cannot express "≥ 2 after a removal" for `AtLeastOne` to enforce. */}
                {stops.length > MIN_STOPS ? (
                  <Button
                    variant="tertiary"
                    color="neutral"
                    size="sm"
                    iconOnly
                    leading={<XIcon />}
                    aria-label={t.removeStop({ percent: pct(stop.offset) })}
                    onClick={() => setStops(stops.filter((_, i) => i !== index))}
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* Last, like the solid body's own saved row — the shortcuts come after the thing they shortcut.
          The header and the button text are the SAME two labels the colour section uses: it is one
          idea in two places, and the two are never on screen together (they are two tabs). */}
      {swatches === undefined ? null : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <p className="flex-1 text-sm font-semibold text-secondary">{t.saved}</p>
            {onAddSwatch === undefined ? null : (
              <Button
                variant="link"
                color="neutral"
                size="sm"
                leading={<PlusIcon />}
                loading={addingSwatch}
                showTextWhileLoading
                // Named by WHAT it saves, which is also what keeps it distinct from the stop list's own
                // "Add" — two buttons announcing "Add" in one panel would be unusable by name alone.
                aria-label={t.addGradientSwatch({ gradient: currentCss })}
                onClick={() => onAddSwatch(current)}
              >
                {t.add}
              </Button>
            )}
          </div>
          {swatches.length === 0 ? (
            <p className="text-sm text-tertiary">{t.emptyGradients}</p>
          ) : (
            <GradientSwatchRow
              swatches={savedItems}
              resolve={lookup}
              value={current}
              listLabel={t.gradientSwatches}
              optionLabel={(gradient) => t.gradientSwatch({ gradient })}
              onSelect={(swatch) => {
                // `null` means a stop resolved to nothing real — an undefined custom property, say.
                // `useResolvedColors` already warned once; a second per click would only add noise.
                const picked = resolveGradientSwatch(swatch, resolveNow);
                if (picked !== null) emitPick(onValueChange, picked, gradientSwatchMeta(swatch));
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

/** The 56px percentage box. Its own buffer, for the same reason the value input has one. */
function OffsetInput({ offset, onCommit, t }: { offset: number; onCommit: (offset: number) => void; t: LabelReader<typeof COLOR_PICKER_LABELS> }) {
  const [buffer, setBuffer] = React.useState<string | null>(null);
  const shown = buffer ?? String(Math.round(offset * 100));

  return (
    <div className={cn(controlBoxClasses({ size: "sm" }), "flex h-9 w-14 shrink-0 items-center px-2.5")}>
      <input
        aria-label={t.stopOffset}
        inputMode="numeric"
        className="w-full min-w-0 bg-transparent text-sm text-primary tabular-nums outline-hidden"
        value={shown}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => {
          const raw = e.target.value.replaceAll("%", "").trim();
          setBuffer(raw);
          const n = Number(raw);
          if (raw !== "" && Number.isFinite(n)) onCommit(clamp01(n / 100));
        }}
        onBlur={() => setBuffer(null)}
      />
    </div>
  );
}

GradientPicker.displayName = "GradientPicker";
