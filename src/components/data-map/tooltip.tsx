"use client";

/**
 * The hover readout — *"what is that shape?"* answered before the reader clicks.
 *
 * **This is the single most-shipped piece of chrome in every surveyed gallery and the one this
 * component did not have.** Hovering a region changed an outline and the cursor, and that was all:
 * the name and the value were reachable only by clicking, and only if the caller had written a
 * `renderPopup`. A choropleth whose regions cannot be named is a picture of a distribution rather
 * than a reading of one — R5 §B.4 and §B.5 measured both halves of that.
 *
 * ## Three decisions
 *
 * **It is DERIVED, not authored.** The name comes from the same `nameByKey` the breadcrumb and the
 * accessible table read, and the value from the same `format` the legend prints — so the tooltip
 * cannot disagree with the map about what a region is called or what it is worth. `renderTooltip`
 * exists for the caller who wants more, exactly as `renderPopup` does, and nothing is required.
 *
 * **It follows the cursor and never takes the pointer.** `pointer-events-none` is load-bearing: a
 * surface under the cursor that accepts events would end the hover it is describing, which flickers
 * at exactly the rate the pointer moves. It flips to the other side of the cursor near the right and
 * bottom edges rather than being clipped by the canvas.
 *
 * **It does not exist on a coarse pointer.** There is no hover on a touch screen — a tap is a click,
 * and the click already opens the popup, which is the richer surface. Rendering both would put a
 * tooltip under the reader's own finger.
 */
import { Card } from "../card/Card";

/** How far from the cursor the card sits, in CSS pixels — clear of a standard arrow pointer without
 *  drifting far enough to read as belonging to something else. */
const OFFSET = 14;

/** How close to an edge is close enough to flip. The card's own width is unknown until it is laid
 *  out, so this is the budget rather than a measurement — generous enough for a long region name. */
const FLIP_MARGIN = 220;

export interface MapTooltipProps {
  /** Cursor position, in canvas coordinates. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  /** Already formatted — the tooltip never formats a number, for the same reason the map never parses
   *  a date. `undefined` for a layer with no measure (a plain marker, an area). */
  readonly value?: string;
  /** The caller's own body, when they gave one. Replaces the derived rows entirely. */
  readonly body?: React.ReactNode;
}

export function MapTooltip({ x, y, width, height, title, value, body }: MapTooltipProps) {
  const flipX = x > width - FLIP_MARGIN;
  const flipY = y > height - 80;
  return (
    <div
      /* HIDDEN from assistive tech, and it carries no ARIA role at all — a role on an `aria-hidden`
       * element is a contradiction, not a belt-and-braces. The accessible reading of this data is the
       * text alternative, which is complete, navigable and always present; a surface echoing every
       * pointer move into the a11y tree would make the map unusable with a screen reader running. The
       * hook for tests and for the pixel harness is the data attribute, exactly as `data-map-idle`
       * and `data-map-stage` already are. */
      data-map-tooltip=""
      aria-hidden="true"
      className="pointer-events-none absolute z-20 max-w-56"
      style={{
        left: flipX ? undefined : x + OFFSET,
        right: flipX ? width - x + OFFSET : undefined,
        top: flipY ? undefined : y + OFFSET,
        bottom: flipY ? height - y + OFFSET : undefined,
      }}
    >
      <Card variant="outlined" shadow="md" padding="sm">
        {body ?? (
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-primary">{title}</span>
            {value === undefined ? null : <span className="text-sm text-secondary tabular-nums">{value}</span>}
          </div>
        )}
      </Card>
    </div>
  );
}
