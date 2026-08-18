import * as React from "react";

import { Card, cn } from "../../src";

import { BlockAnchor, slugify } from "./anchor";
import { ControlPanel } from "./controls/ControlPanel";
import { PROSE } from "./prose";

import type { ControlColumns } from "./controls/ControlPanel";

/**
 * A titled story block: copy, then a live preview beside its controls.
 *
 * This used to be re-declared in every page that needed it — 12+ byte-identical copies, which is
 * the single reason one control-panel class string appeared 55 times in `playground/`. One
 * definition, and the surfaces come from `<Card>` so the playground demonstrates the library
 * instead of hand-rolling around it.
 */
export interface StoryPlaygroundProps {
  title: string;
  description: React.ReactNode;
  preview: React.ReactNode;
  controls: React.ReactNode;
  /** Usually a `<CodeBlock>` — every interactive playground must show its source (`pnpm play:check`). */
  footer?: React.ReactNode;
  /** Controls beside the preview (default), or stacked above it when the preview wants full width. */
  layout?: "side" | "stack";
  /** Viewport at which `side` splits into two columns. @default "sm" */
  splitAt?: "sm" | "lg";
  /** Layout-only classes for the preview stage — min-height, alignment, inner padding. */
  stageClassName?: string;
  /** Drop the stage surface, for a preview that IS one (a table, a card). */
  bareStage?: boolean;
  /** Layout-only classes for the control column. */
  controlsClassName?: string;
  /** How many columns the control panel lays out — see `ControlPanel.columns`. @default 1 */
  controlColumns?: ControlColumns;
}

/* Spelled out, never interpolated — Tailwind v4 scans source text, so a built-up
 * `${bp}:grid-cols-…` would compile to nothing. */
const SPLIT: Record<"sm" | "lg", string> = {
  sm: "sm:grid-cols-[minmax(0,1fr)_280px]",
  lg: "lg:grid-cols-[minmax(0,1fr)_280px]",
};

export function StoryPlayground({
  title,
  description,
  preview,
  controls,
  footer,
  layout = "side",
  splitAt = "sm",
  stageClassName,
  bareStage = false,
  controlsClassName,
  controlColumns,
}: StoryPlaygroundProps) {
  const stage = bareStage ? (
    <div className={cn("min-w-0", stageClassName)}>{preview}</div>
  ) : (
    <Card variant="outlined" padding="lg" className={cn("flex min-h-[180px] items-center justify-center", stageClassName)}>
      {preview}
    </Card>
  );

  return (
    <section id={slugify(title)} className="flex scroll-mt-28 flex-col gap-4">
      <div className="group/anchor relative flex flex-col gap-1">
        <BlockAnchor id={slugify(title)} title={title} />
        <h3 className="text-lg font-semibold text-primary">{title}</h3>
        <p className={cn(PROSE, "text-sm text-tertiary")}>{description}</p>
      </div>

      {/* `outlined`, not `subtle`: the panel reads as the page's own surface rather than as a well.
          The stage inside is `outlined` too, so the two are separated by their hairline alone —
          deliberate, and the reason the stage keeps its ring instead of going bare. */}
      <Card variant="outlined" padding="lg" className={layout === "stack" ? "flex flex-col gap-6" : cn("grid gap-6", SPLIT[splitAt])}>
        {layout === "stack" ? (
          <>
            <ControlPanel columns={controlColumns} className={controlsClassName}>
              {controls}
            </ControlPanel>
            {stage}
          </>
        ) : (
          <>
            {stage}
            <ControlPanel columns={controlColumns} className={controlsClassName}>
              {controls}
            </ControlPanel>
          </>
        )}
      </Card>

      {footer}
    </section>
  );
}
