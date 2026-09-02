"use client";

/**
 * The time axis's own chrome — play/pause and a scrubber, **inside the component**.
 *
 * `useMapView({ time })` has always driven the frames: `setFrame`, `setPlaying`, the interval, the
 * loop, and the per-layer `frame` accessor were all here. The one thing missing was the widget, so
 * every caller who wanted the feature had to hand-build a `<button>` and an `<input type="range">`
 * beside the map and wire them to the hook — which the showcase itself did, twice, in the page. A
 * control the component's own state already owns is a control the component should draw.
 *
 * Two decisions that are not obvious:
 *
 * - **`stops`, not a numeric range.** The frames are ORDINAL and already carry their own display
 *   text: `"Jan 2023"` is not a number, and the map deliberately never parses a date. `<Slider stops>`
 *   is exactly that shape — an index track that emits the stop's own opaque value — so the frame key
 *   travels end-to-end without anything in between having to know what it means.
 * - **It docks to the bottom, and it is measured.** `fitBounds` centres a bbox in the CANVAS, so a
 *   bar overlaying the bottom edge hides the southern edge of the data unless the fit knows how tall
 *   it is. The height goes back into `chromePadding` through a `ResizeObserver`, exactly as the
 *   legend's width does.
 */
import { useEffect, useRef } from "react";

import { ButtonUtility } from "../button/ButtonUtility";
import { Card } from "../card/Card";
import { PauseIcon, PlayIcon } from "../icons/core";
import { Slider } from "../slider/Slider";

import type { MAP_LABELS } from "./labels";
import type { MapTimeState } from "./use-map-view";
import type { LabelReader } from "../../lib/labels";

export interface TimeBarProps {
  readonly time: MapTimeState;
  readonly labels: LabelReader<typeof MAP_LABELS>;
  /** Whether the frames can be played at all — `playback: false` leaves the scrubber and drops the
   *  button, because a play control that cannot play is worse than none. */
  readonly playable: boolean;
  readonly onFrame: (key: string) => void;
  readonly onPlaying: (playing: boolean) => void;
  /** Reports the bar's measured height so the camera can pad for it. */
  readonly onHeight: (height: number) => void;
}

export function TimeBar({ time, labels, playable, onFrame, onPlaying, onHeight }: TimeBarProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => onHeight(node.offsetHeight + 12);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      observer.disconnect();
      // The bar is gone; the debt it created must go with it or the camera keeps padding for a
      // control that is not there.
      onHeight(0);
    };
  }, [onHeight]);

  const current = time.frames.find((frame) => frame.key === time.frame);

  return (
    <div ref={ref} className="pointer-events-auto w-full">
      <Card variant="outlined" shadow="sm" padding="sm">
        <div className="flex items-center gap-3">
          {playable ? (
            <ButtonUtility
              size="sm"
              className="pointer-coarse:p-3"
              icon={time.playing ? <PauseIcon /> : <PlayIcon />}
              tooltip={time.playing ? labels.pause : labels.play}
              aria-pressed={time.playing}
              onClick={() => onPlaying(!time.playing)}
            />
          ) : null}
          <Slider
            className="min-w-0 flex-1"
            size="sm"
            // `ticks`, never `labels`: an ordinal band prints EVERY stop's text, so thirty-six months
            // under a scrubber is the wall of type the readout beside it exists to replace. The
            // notches still say how many frames there are, which is the half worth keeping.
            band="ticks"
            valuePosition="none"
            aria-label={labels.timeFrame}
            stops={time.frames.map((frame) => ({ value: frame.key, label: frame.label }))}
            value={time.frame}
            onValueChange={(value) => {
              // Scrubbing is a statement about WHICH frame, so it takes the axis off autoplay — a
              // scrubber that fights an interval is the classic broken timeline.
              onPlaying(false);
              if (typeof value === "string") onFrame(value);
            }}
          />
          {/* Fixed-width and tabular, so the track does not resize under the thumb as the label
              changes from "May 2023" to "December 2023". */}
          <span className="w-24 shrink-0 text-right text-sm text-secondary tabular-nums">{current?.label ?? ""}</span>
        </div>
      </Card>
    </div>
  );
}
