import * as React from "react";

import { cn, Tooltip } from "../../../src";

export type ControlColumns = 1 | 2 | 3 | 4;

export interface ControlPanelProps {
  children: React.ReactNode;
  /**
   * How many control columns the panel lays out. `1` is the vertical stack a 280px control column
   * wants; 2–4 are for a full-width panel above its preview. @default 1
   */
  columns?: ControlColumns;
  /** Layout/spacing only. */
  className?: string;
}

/* Spelled out, never interpolated — Tailwind v4 scans source text, so a built-up
 * `grid-cols-${n}` would compile to nothing. Same reason as `StoryPlayground`'s SPLIT.
 *
 * `items-start`, NOT `items-end`. Bottom-aligning was fine while every cell was the same height,
 * but a grid row is as tall as its tallest cell — so one control carrying a hint sank every
 * hint-less neighbour in its row to the bottom. Cells are one shape AND one height now
 * (`controls/Field` moved the hint into a label tooltip), so top-aligning puts every label on one
 * baseline and every control on the next, and the row gap can be the tight one. */
const COLUMNS: Record<ControlColumns, string> = {
  1: "flex flex-col gap-4",
  2: "grid grid-cols-1 items-start gap-x-4 gap-y-4 sm:grid-cols-2",
  3: "grid grid-cols-2 items-start gap-x-4 gap-y-4 sm:grid-cols-3",
  4: "grid grid-cols-2 items-start gap-x-4 gap-y-4 sm:grid-cols-4",
};

/**
 * Stack (or grid) of `Field` cells for a live-preview playground.
 *
 * Wrapped in a `Tooltip.Provider` so the panel's help icons share one grouped 100ms delay (the house
 * default is 300ms — a doc panel is meant to be skimmed, so the hint should land almost on contact),
 * and moving along a row of them opens each instantly instead of re-waiting per icon.
 */
export function ControlPanel({ children, columns = 1, className }: ControlPanelProps) {
  return (
    <Tooltip.Provider delay={100} timeout={400}>
      <div className={cn(COLUMNS[columns], className)}>{children}</div>
    </Tooltip.Provider>
  );
}
