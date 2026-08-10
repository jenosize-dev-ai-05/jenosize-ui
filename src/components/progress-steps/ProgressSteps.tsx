import * as React from "react";

import { cn } from "../../lib/cn";
import { overflowClasses } from "../../lib/overflow";
import { RULE_PAINT, RULE_TEXTURE, type RuleAxis } from "../../lib/rule";
import { CheckIcon, MinusIcon, XIcon } from "../icons/core";

import {
  BAR,
  BAR_ALONE,
  BAR_BODY,
  BAR_STATUS,
  CONNECTOR,
  CONNECTOR_BASE,
  CONNECTOR_FEATURED,
  CONNECTOR_MINIMAL,
  CONNECTOR_TONE,
  CONNECTOR_WEIGHT,
  FEATURED_BASE,
  FEATURED_BOX,
  FEATURED_HALO,
  ITEM,
  ITEM_BAR,
  ITEM_MINIMAL,
  LIST,
  LIST_BAR,
  LIST_MINIMAL,
  LIST_MINIMAL_GAP,
  MARKER_BASE,
  MARKER_HALO,
  MARKER_STATUS,
  STEP_DISABLED,
  STEP_SIZE,
  stepLabelId,
  type StepConnector,
  type StepMarker,
  type StepOrientation,
  type StepSize,
} from "./shared";

import type { StepItem, StepStatus } from "./steps";
import type { UseStepsResult } from "./use-steps";

/* -------------------------------------------------------------------------- */
/*  ProgressSteps — the RAIL. Flat, hook-driven, zero public compound parts.    */
/*                                                                             */
/*  It renders from ONE channel — a `useSteps()` instance — and declares no     */
/*  `items` or `value` of its own (AGENTS §11 § one state owner). It is also    */
/*  entirely READ-ONLY: every step is a `<span>`, there are no tab stops and no  */
/*  hover affordance, and the step changes from code (`next`/`back`/`goTo`).     */
/*  The body is its sibling `<StepPanel>`, not a part of this component:        */
/*  `role="tablist"`/`tabpanel` are welded by ARIA, but an `<ol>` of steps and  */
/*  an ordinary region are not, so the two can be separate exports the way      */
/*  `AvatarGroup` is. A PascalCase property on a TIER_A name would also fail    */
/*  `compound:check`.                                                          */
/*                                                                             */
/*  The variants the reference names are a CROSS-PRODUCT, not one cva row each: */
/*  `marker × labels × connector × orientation` reaches every one of them, and  */
/*  the combinations it cannot express are the ones that were never legal.      */
/* -------------------------------------------------------------------------- */

export type { StepConnector, StepMarker, StepOrientation, StepSize } from "./shared";

export interface ProgressStepsProps<V extends string = string> {
  /** The `useSteps()` instance. **Required** — an optional engine means a second state owner. */
  steps: UseStepsResult<V>;
  /**
   * What sits in each step's marker.
   *
   * `dot` and `number` need nothing from the item; `icon` and `featured` render `item.icon` and
   * fall back to the step NUMBER when it is absent (never to an empty box). A **complete** step
   * always shows a check instead — the tick is what "done" means, and it is the one thing a
   * numbered rail would otherwise have no way to say.
   *
   * **`bar` draws no marker at all** — a 4px rule across the top of each cell (down its left, when
   * vertical) with the label beneath it, left-aligned. Being its own track, it ignores `connector`.
   * @default "number"
   */
  marker?: StepMarker;
  /**
   * Show each step's label and description.
   *
   * `false` is the compact rail: markers only, hugging and centred, with the text column dropped
   * from the layout but NOT from the accessible name — a screen reader still hears
   * "<label>, step N of M". Pair it with a caption of your own if the count should be visible;
   * `useSteps()` returns `currentIndex` and `items`, so that is one line at the call site.
   * @default true
   */
  labels?: boolean;
  /** Draw the line between steps. Ignored by `marker="bar"`, which is its own track. @default "line" */
  connector?: StepConnector;
  /** @default "horizontal" */
  orientation?: StepOrientation;
  /** Marker, glyph, text and gap scale. @default "md" */
  size?: StepSize;
  /** Accessible name for the list. @default "Progress" */
  "aria-label"?: string;
  /** Layout/spacing only, merged via `cn()` — the ONE class hook. Never restyles internals. */
  className?: string;
}

/** The word a screen reader hears after "step N of M". `incomplete` adds nothing — silence is the
 *  honest answer for a step with no news, and it keeps the rotor list short. */
const STATUS_WORD: Record<StepStatus, string> = {
  incomplete: "",
  current: "current step",
  complete: "completed",
  error: "error",
  skipped: "skipped",
};

/** The component's OWN glyph for a status, or `null` when the status has none to add.
 *
 * A plain FUNCTION, not a component: the marker has to ask "did the status supply a glyph?" to
 * decide whether to fall through to the dot / number / caller icon, and `<StatusGlyph …/>` is a
 * React element — always truthy — so the question could never be answered through it.
 *
 * Not a slot either: it keeps `aria-hidden` and does not go through `<Slot>` (AGENTS §4 — it is
 * the component's own fixed glyph, and the status is already in the accessible name). */
function statusGlyph(status: StepStatus, className: string): React.ReactNode {
  if (status === "complete") return <CheckIcon aria-hidden className={className} />;
  if (status === "error") return <XIcon aria-hidden className={className} />;
  if (status === "skipped") return <MinusIcon aria-hidden className={className} />;
  return null;
}

interface StepProps<V extends string> {
  item: StepItem<V>;
  index: number;
  total: number;
  status: StepStatus;
  isCurrent: boolean;
  error: string | undefined;
  baseId: string;
  marker: StepMarker;
  labels: boolean;
  size: StepSize;
  orientation: StepOrientation;
}

/* A subcomponent for the same reason Breadcrumb has `<Crumb>`: the rail is a `.map()` and hooks
 * cannot run in one. Every step renders the same way — a plain `<span>` — because the rail is a
 * read-only indicator; nothing here is focusable and nothing responds to a click. */
function Step<V extends string>(props: StepProps<V>) {
  const { item, index, total, status, isCurrent, error, baseId, marker, labels, size, orientation } = props;

  const geo = STEP_SIZE[size];
  const tone = MARKER_STATUS[status];
  const featured = marker === "featured";
  const bar = marker === "bar";
  const horizontal = orientation === "horizontal";
  /* Where the text sits is DERIVED, never asked for: a horizontal marker rail centres its label
   * under the marker, a vertical one puts it beside, and `bar` puts it under the rule and to the
   * left. That is the whole truth table, which is why there is no `align` prop — its `leading`
   * member named a horizontal layout the reference never ships and the only one whose connector
   * could not be absolute. */
  const centered = horizontal && !bar;

  // Horizontal labels truncate (the column is a fixed share of the rail); vertical labels wrap
  // (there is room, and a wizard's step names are worth reading in full). ONE union, from the
  // shared table — never a local `truncate`/`wrap` boolean pair.
  const overflow = overflowClasses(horizontal ? "truncate" : "wrap", { shrinkRoot: false });

  const number = index + 1;
  const statusWord = STATUS_WORD[status];
  const name = [item.label, `step ${number} of ${total}`, statusWord, status === "error" ? error : null].filter(Boolean).join(", ");

  /* The glyph TINT is the STATUS's and nothing else's — every marker shape reads one table. The SIZE
   * is the shape's, because a 40px featured box wants a 20px glyph where a 24px circle wants 12px.
   *
   * The tint used to fork on `featured`, which is what a second status table forced: that box stayed
   * `bg-primary` in every state, so a white glyph on it was white-on-white — and that shipped once, as
   * a current featured step drawing a perfectly empty box. With one table the fork is gone and so is
   * the hazard: a white glyph now only ever lands on a filled box. */
  const glyphTone = tone.glyph;
  const glyphSize = featured ? geo.featuredGlyph : geo.glyph;
  const glyph = statusGlyph(status, cn(glyphSize, glyphTone));

  /* The marker's inner content, per `marker`. A complete/error/skipped step shows the component's
   * own status glyph in every mode — that is the point of the marker. */
  const inner = (() => {
    if (glyph) return glyph;
    if (marker === "dot") return <span className={cn(geo.dot, "rounded-full bg-current", glyphTone)} />;
    if ((marker === "icon" || featured) && item.icon != null)
      return <span className={cn("flex items-center justify-center", glyphSize, glyphTone, "[&>svg]:size-full")}>{item.icon}</span>;
    // `geo.number`, not `geo.text`: the digit sizes against the MARKER's box, the label against the
    // rail's type scale. Borrowing one for both put a 14px digit in a 24px circle.
    return <span className={cn("font-semibold tabular-nums", geo.number, glyphTone)}>{number}</span>;
  })();

  /* Both shapes differ ONLY in their base and their box size — the status colours and the halo are the
   * same table and the same condition. `featured` wearing its own grammar is what made a completed
   * step render as an unfinished one and gave the biggest marker the weakest current state.
   *
   * The halo used to be impossible here for two reasons, and neither survives the merge: its ring
   * overwrote the hairline that said "current" (same tailwind-merge group), and `ring-inset` from the
   * old box flipped the halo inward. `MARKER_STATUS.current` is `ring-0` and `MARKER_HALO` is a
   * `shadow-*` — there is no ring to overwrite and nothing to invert it. */
  const markerNode = bar ? null : (
    <span
      aria-hidden
      data-step-glyph
      className={cn(
        featured ? FEATURED_BASE : MARKER_BASE,
        featured ? geo.featured : geo.marker,
        // The FILL and the HALO are the same decision for both shapes; only the box LAYERS differ,
        // because `featured` wears the button box (`FEATURED_BOX` maps each status onto the Button
        // variant it corresponds to) while a round marker wears a bare fill.
        featured ? FEATURED_BOX[status] : tone.box,
        isCurrent && (featured ? FEATURED_HALO : MARKER_HALO)
      )}
    >
      {inner}
    </span>
  );

  /* `w-full` + `max-w-full` are what make `truncate` actually fire under `center`, and neither is
   * tidying. In a COLUMN flex box, `align-items: center` sizes each child to fit-content — which is
   * `max-content` here, because the row is `whitespace-nowrap` — and fit-content is NOT clamped to
   * the container. Measured before this: 84px cells holding 138–173px labels, with the whole rail
   * spilling 25px past its box instead of ellipsizing. `w-full` pins the text COLUMN to the cell and
   * `max-w-full` pins each line inside it; `overflow-hidden` (from `truncate`) then does the rest.
   *
   * A vertical row needs neither: there the text column is an item of a ROW flex box, so its own
   * `min-w-0` plus the default `flex-shrink: 1` already let it give way. */
  const text = !labels ? null : (
    <span data-step-text className={cn("flex min-w-0 flex-col", centered ? "w-full items-center" : "items-start", bar && "w-full")}>
      <span id={stepLabelId(baseId, item.value)} className={cn("max-w-full font-semibold", geo.text, tone.label, overflow.label)}>
        {item.label}
      </span>
      {item.description == null ? null : (
        <span className={cn("max-w-full", geo.text, tone.description, overflow.label, horizontal && "hidden md:block")}>{item.description}</span>
      )}
    </span>
  );

  /* Marker above the label when centred, beside it otherwise — and for `bar`, under the rule with
   * no marker in the flow at all. `relative z-1` lifts the whole step over the connector, which is
   * absolutely positioned in the same `<li>`. */
  const body = (
    <span
      className={cn(
        "relative z-1 flex",
        // With no text there is nothing to fill, and a `w-full` inside a shrink-to-fit cell is a
        // width resolving against its own content.
        labels && "w-full",
        bar ? BAR_BODY[orientation] : centered ? "flex-col items-center text-center" : "flex-row items-start text-left",
        !bar && geo.gap,
        overflow.root
      )}
    >
      {markerNode}
      {text}
    </span>
  );

  /* The step bleeds by its own padding so nothing sits flush against the label — except where the
   * cell's own centre is load-bearing, and this is worth spelling out because it is invisible in the
   * markup: `w-full` resolves against the `<li>`, then `p-1 -m-1` narrows the CONTENT box by 8px, so
   * the marker's centre lands 4px left of the cell's. The connector is positioned from `50%` of the
   * cell, so the whole line came out 4px right of the markers it joins — measured as an 8px gap on
   * one side and 0 on the other. `bar` drops it for the same reason from the other side: its rule is
   * pinned to the CELL (`inset-x-0`), so a bled body would start 4px off its own bar. */
  const shell = cn("-my-1 flex rounded-md py-1", centered || bar ? "px-0" : "-mx-1 px-1", labels && "w-full", item.disabled && STEP_DISABLED, item.className);

  /* A non-interactive step is a `<span>` with NO role, so `aria-label` is illegal on it (prohibited
   * on `role=generic` — the exact trap Breadcrumb's current crumb hit). The name is spelled the only
   * way a span can spell it: visually-hidden text alongside the visible content, which stays in the
   * a11y tree so the description is announced too. */
  return (
    <span aria-current={isCurrent ? "step" : undefined} className={shell}>
      <span className="sr-only">{name}</span>
      {body}
    </span>
  );
}

export function ProgressSteps<V extends string = string>(props: ProgressStepsProps<V>) {
  const { steps, marker = "number", labels = true, connector = "line", orientation = "horizontal", size = "md", className } = props;
  const ariaLabel = props["aria-label"] ?? "Progress";

  // The base id comes off the INSTANCE so `<StepPanel>`'s `aria-labelledby` resolves to the label
  // element this rail actually rendered — see `UseStepsResult.id`.
  const { items, current, statusOf, errors, id: baseId } = steps;
  const total = items.length;
  const featured = marker === "featured";
  const horizontal = orientation === "horizontal";
  /* `bar` IS the track, so it takes no connector — ignored rather than dev-warned, because a warning
   * would police a state the type invented (AGENTS §4) and there is nothing for the caller to fix. */
  const bar = marker === "bar";
  const drawConnector = !bar && connector !== "none";
  const connectorTable = featured ? CONNECTOR_FEATURED : CONNECTOR;
  /* With no text column the cells hug their markers instead of claiming equal columns.
   *
   * That only changes the CONNECTOR horizontally: there the line was an offset from a column's
   * midpoint, and a hugging cell has no midpoint to offer, so it becomes a fixed in-flow segment.
   * A vertical rail's line was never measured from the cell's width — it runs down the marker
   * column — so it stays exactly where it was. */
  const minimal = !labels && !bar;
  const minimalRow = minimal && horizontal;
  /* The shared paint (`src/lib/rule.ts`), minus the colour — that half is per-step below, because a
   * connector's tone is the STATUS of the step it leads away from.
   *
   * The axis is the one a rule SEPARATES, not the dimension it sets: a VERTICAL rail's connector runs
   * down, so it is the `x` axis. Read the other way, a dot connector would tile across its own 2px
   * width and paint one clipped dot instead of a run of them. */
  const axis: RuleAxis = orientation === "vertical" ? "x" : "y";
  const connectorPaint = drawConnector ? cn(RULE_PAINT[axis], RULE_TEXTURE[connector][axis]) : "";

  return (
    <div className={cn("flex flex-col", className)}>
      <ol
        aria-label={ariaLabel}
        data-orientation={orientation}
        data-size={size}
        className={cn(
          minimal ? LIST_MINIMAL[orientation] : LIST[orientation],
          // The bars tile the rail, so their gap is the rail's; every other layout leaves that space
          // to the connector, and a flex gap on top of a line reads as a break in it.
          bar && LIST_BAR,
          minimalRow && !drawConnector && LIST_MINIMAL_GAP
        )}
      >
        {items.map((item, i) => {
          const status = statusOf(item.value);
          // ONE value, TWO questions. A step can be complete AND current — you finished it, then
          // came Back — and `statusOf` answers "complete" because that is the fact about the work.
          // The halo is driven by this second read, never by the status.
          const isCurrent = item.value === current;
          const last = i === total - 1;
          // The connector's colour follows the step it leads AWAY from, not the one it points at.
          // Backwards and the whole rail is off by one.
          const done = status === "complete";

          return (
            <li
              key={item.value}
              data-status={status}
              className={cn(
                bar ? ITEM_BAR[orientation] : minimal ? ITEM_MINIMAL[orientation] : ITEM[orientation],
                bar && !labels && BAR_ALONE[orientation][size],
                // A featured box is 16px taller than a round marker, so a vertical row needs that
                // much more runway before the next one starts.
                featured && orientation === "vertical" && "pb-8"
              )}
            >
              {/* `bar`'s rule is pinned to the CELL, not to the step body, so that a long label
                  cannot shorten the track above it. It is the marker AND the connector at once. */}
              {bar ? <span aria-hidden data-step-connector className={cn(BAR[orientation], BAR_STATUS[status])} /> : null}
              <Step
                item={item}
                index={i}
                total={total}
                status={status}
                isCurrent={isCurrent}
                error={errors.get(item.value)}
                baseId={baseId}
                marker={marker}
                labels={labels}
                size={size}
                orientation={orientation}
              />
              {last || !drawConnector ? null : (
                <span
                  aria-hidden
                  data-step-connector
                  className={cn(
                    minimalRow ? CONNECTOR_MINIMAL[size] : cn(CONNECTOR_BASE, connectorTable[orientation][size]),
                    // Thickness is the TEXTURE's, not the size's: `dot` needs a px more than its own
                    // diameter to survive device-pixel snapping (`src/lib/rule.ts`).
                    CONNECTOR_WEIGHT[connector][orientation],
                    connectorPaint,
                    done ? CONNECTOR_TONE.done : CONNECTOR_TONE.todo
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>

      {/* ONE live region for the whole rail, never one per step: N regions means N announcements
          the moment the error set changes. Mirrors Tree's single `role="status"` per tree. */}
      <span role="status" aria-live="polite" className="sr-only">
        {errors.get(current) ?? ""}
      </span>
    </div>
  );
}

ProgressSteps.displayName = "ProgressSteps";
