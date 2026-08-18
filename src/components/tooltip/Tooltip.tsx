import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn } from "../../lib/dev-warn";
import { TOOLTIP_TONE, type TooltipTone } from "../../lib/tooltip-surface";
import { TOOLTIP_MOTION } from "../overlay/motion";

/* -------------------------------------------------------------------------- */
/*  Provider context (internal)                                               */
/*  Lets Tooltip.Trigger know it sits inside a Tooltip.Provider so the house   */
/*  300ms default delay yields to the Provider's grouped delay instead of      */
/*  overriding it (Base UI: an explicit trigger `delay` beats the provider).   */
/* -------------------------------------------------------------------------- */

const InsideProviderContext = React.createContext(false);

/* -------------------------------------------------------------------------- */
/*  Tooltip.Provider                                                          */
/*  Optional app/section scope: adjacent tooltips share a grouped open delay   */
/*  (skip re-delay when moving between triggers). Set the grouped `delay` /     */
/*  `closeDelay` here; `timeout` widens the window in which an adjacent         */
/*  tooltip opens instantly.                                                    */
/* -------------------------------------------------------------------------- */

export interface TooltipProviderProps {
  /** Grouped open delay (ms) shared by tooltips in this region. @default 300 */
  delay?: number;
  /** Grouped close delay (ms) shared by tooltips in this region. */
  closeDelay?: number;
  /** Window (ms) during which moving to an adjacent trigger opens it instantly. */
  timeout?: number;
  /** Region whose tooltips share the grouped open delay. */
  children?: React.ReactNode;
}

function TooltipProvider(props: TooltipProviderProps) {
  const { delay = 300, closeDelay, timeout, children } = props;
  return (
    <InsideProviderContext.Provider value={true}>
      <BaseTooltip.Provider delay={delay} closeDelay={closeDelay} timeout={timeout}>
        {children}
      </BaseTooltip.Provider>
    </InsideProviderContext.Provider>
  );
}
TooltipProvider.displayName = "Tooltip.Provider";

/* -------------------------------------------------------------------------- */
/*  TooltipRoot (INTERNAL)                                                     */
/*  The open-state owner. Not public: the flat `<Tooltip>` composes it —       */
/*  a tooltip is fully expressible flat, so we do not ship the raw compound.   */
/* -------------------------------------------------------------------------- */

interface TooltipRootProps {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean, event: Event) => void;
  disabled?: boolean;
  children?: React.ReactNode;
}

function TooltipRoot(props: TooltipRootProps) {
  const { defaultOpen, open, onOpenChange, disabled = false, children } = props;

  return (
    <BaseTooltip.Root
      defaultOpen={defaultOpen}
      open={open}
      disabled={disabled}
      onOpenChange={onOpenChange ? (nextOpen, details) => onOpenChange(nextOpen, details.event) : undefined}
    >
      {children}
    </BaseTooltip.Root>
  );
}
TooltipRoot.displayName = "Tooltip.Root";

/* -------------------------------------------------------------------------- */
/*  Tooltip.Trigger                                                           */
/*  Behavioral pass-through: attach the tooltip onto your own focusable        */
/*  element via Base UI `render`. Not a styling hook. Per-trigger `delay` /     */
/*  `closeDelay` (ms) tune how long hover/focus waits before open/close.        */
/* -------------------------------------------------------------------------- */

type TooltipTriggerProps = Omit<BaseTooltip.Trigger.Props, "payload" | "handle">;

/**
 * INTERNAL. Thin wrapper over Base UI's Trigger so the standalone open delay
 * defaults to UUI's 300ms (Base UI ships 600ms). Inside a `Tooltip.Provider` the
 * default yields to the grouped delay; an explicit per-trigger `delay` always wins.
 * `render` composition and ref forwarding pass straight through.
 */
const TooltipTrigger = React.forwardRef<HTMLButtonElement, TooltipTriggerProps>(function TooltipTrigger(props, ref) {
  const { delay, ...rest } = props;
  const insideProvider = React.useContext(InsideProviderContext);
  return <BaseTooltip.Trigger ref={ref} delay={delay ?? (insideProvider ? undefined : 300)} {...rest} />;
});
TooltipTrigger.displayName = "Tooltip.Trigger";

/* -------------------------------------------------------------------------- */
/*  Arrow. Geometry is fixed; only the COLOUR is the tone's, and it comes from  */
/*  `TOOLTIP_TONE` so the arrow can never disagree with the popup it points     */
/*  away from. UUI geometry: a 10×10 box (`size-2.5`, viewBox 0 0 100 100)      */
/*  whose visible shape is a ~10px-wide × ~5px-tall round-tipped triangle in    */
/*  the top half.                                                              */
/* -------------------------------------------------------------------------- */

/** The two slanted sides + the rounded tip, WITHOUT the top edge that closes the triangle. */
const ARROW_SIDES = "M0,0 L35.858,35.858 Q50,50 64.142,35.858 L100,0";

function ArrowSvg({ tone }: { tone: TooltipTone }) {
  const { arrowFill, arrowStroke } = TOOLTIP_TONE[tone];
  return (
    <svg viewBox="0 0 100 100" className="size-2.5" aria-hidden="true">
      <path d={`${ARROW_SIDES} Z`} fill={arrowFill} />
      {/* A tone with an edge continues it down the arrow's sides. It is a SECOND, OPEN path rather
          than a `stroke` on the filled one: stroking a closed triangle also paints the `Z` edge —
          a 10px hairline straight across the popup's own fill, right where the 1px overlap below
          exists to make the two look like one shape. `strokeWidth={10}` is 1px at this scale
          (10px box ÷ 100 viewBox units). */}
      {arrowStroke ? <path d={ARROW_SIDES} fill="none" stroke={arrowStroke} strokeWidth={10} /> : null}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tooltip.Content                                                           */
/*  Styled wrapper that renders the Base UI Portal → Positioner → Popup →      */
/*  Arrow chain internally; consumers never touch those parts.                 */
/* -------------------------------------------------------------------------- */

/**
 * Re-exported from `src/lib/tooltip-surface` — that module is the ONE table both this component and
 * the chart family's internal tooltip read, but `<Tooltip>` is the public face of the union, so this
 * is where callers reach it. The chart family names the same type on its own `tooltipTone` props.
 */
export type { TooltipTone } from "../../lib/tooltip-surface";

export type TooltipSide = "top" | "right" | "bottom" | "left";
export type TooltipAlign = "start" | "center" | "end";
/** Two steps, no `sm` — see `SIZE` below for why the ladder stops here. */
export type TooltipSize = "md" | "lg";

// Layout + motion — everything the tone does NOT own. Column layout so a title + optional
// supporting line stack left-aligned. Padding is not here either: it is the one thing `size`
// owns, so it comes from SIZE below. The surface itself (fill, edge, shape, elevation) comes
// from `TOOLTIP_TONE` in `src/lib/tooltip-surface.ts`, shared with the chart family's tooltip.
const POPUP = cn(
  "flex max-w-xs flex-col items-start gap-1",
  // Enter/exit: fade + zoom-95 + ~2px slide-in from the `data-side` direction.
  TOOLTIP_MOTION
);

/**
 * The whole size ladder, in ONE table (AGENTS §4: the union member owns every behaviour
 * derived from it — nothing else in this file may re-derive geometry from `size`).
 *
 * `lg` is the geometry this component shipped with, preserved verbatim; `md` is the new
 * default, one step tighter. The old single size put 8px of padding on an 18px line box —
 * 44%, against the 30–40% every other small surface in the library sits at (DropdownMenu
 * item `sm` is 6px on 20px), which made a 12px-text tooltip render 34px tall: TALLER than a
 * menu row whose text is 2px bigger. `md` at 6px/18px = 33% puts it back in the band.
 *
 * Only the box moves — both sizes keep `text-xs` and `rounded-lg`. A third, smaller step
 * would need a type token below `--text-xs` (already the smallest in theme.css), so **`sm`
 * is deliberately unclaimed**, exactly as it is on the toggle family (Checkbox / RadioGroup
 * / Switch). Don't mint one without a reason.
 *
 * `withDescription` is the two-line form: +4px vertical at both steps, because a title over
 * a supporting line wants more air than a lone label. (Nominally the bump would scale 3→4
 * with the step, but Tailwind's spacing scale has no `py-2.25` and an arbitrary `py-[9px]`
 * is not worth one pixel.)
 */
const SIZE: Record<TooltipSize, { base: string; withDescription: string }> = {
  md: { base: "px-2.5 py-1.5", withDescription: "px-2.5 py-2.5" },
  lg: { base: "px-3 py-2", withDescription: "px-3 py-3" },
};

// Arrow edge placement + rotation so the tip always points at the trigger.
// The 10×10 box overlaps the popup edge by 1px (offset 9 on a 10px box): the base
// tucks 1px *inside* the same-colored popup so the two fills always share a pixel —
// no hairline seam where the GPU-promoted popup meets the arrow at a fractional edge.
// The visible triangle occupies the half nearest the popup, so the tip still
// protrudes ~3px into the 6px sideOffset gap toward the trigger.
const ARROW = cn(
  "data-[side=top]:bottom-[-9px]",
  "data-[side=bottom]:top-[-9px] data-[side=bottom]:rotate-180",
  "data-[side=left]:right-[-9px] data-[side=left]:-rotate-90",
  "data-[side=right]:left-[-9px] data-[side=right]:rotate-90"
);

interface TooltipContentProps {
  /** Id the trigger's `aria-describedby` points at — what makes the popup the trigger's description. */
  id?: string;
  /** Short **text-only** title (the primary line). No interactive or rich content. */
  children?: React.ReactNode;
  /** Optional supporting line under the title — the two-line tooltip. Text-only. */
  description?: React.ReactNode;
  /** Box scale — padding only (text stays `text-xs` at both). @default "md" */
  size?: TooltipSize;
  /**
   * How the tooltip relates to the page. **Both members are correct in both themes** — the light/dark
   * split lives in the tokens, so this is not a theme switch.
   *
   * - `surface` — a raised panel, the same recipe as the library's other floating readouts
   *   (`Progress`'s value bubble, the drag ghost, a lifted `Card`).
   * - `inverse` — the always-dark chip. Reach for it over an image, a video frame, or a
   *   `bg-primary-solid` stage, where a raised light panel competes with the content.
   *
   * @default "surface"
   */
  tone?: TooltipTone;
  /** Preferred placement; auto-flips on collision (handled by Base UI). @default "top" */
  side?: TooltipSide;
  /**
   * Cross-axis alignment against the trigger — with `side` this yields UUI's full
   * 8-placement set. Corner alignments get UUI's 12px outward balance offset so the
   * trigger sits slightly inside the popup edge, not at its extreme corner.
   * @default "center"
   */
  align?: TooltipAlign;
  /** Render the pointer arrow toward the trigger. @default false */
  showArrow?: boolean;
  /**
   * Boundary the popup must stay inside when avoiding collisions. Defaults to the
   * viewport (`"clipping-ancestors"` — the portaled popup's only clipping ancestor).
   * Pass an element to contain the auto-flip within a specific region.
   */
  collisionBoundary?: BaseTooltip.Positioner.Props["collisionBoundary"];
  /** Extra space (px) kept between the popup and the collision boundary's edge. */
  collisionPadding?: BaseTooltip.Positioner.Props["collisionPadding"];
  /** Layout/spacing only (e.g. `max-w-*`), merged via `cn()`. Never restyles the surface or text. */
  className?: string;
}

function TooltipContent(props: TooltipContentProps) {
  const {
    id,
    children,
    description,
    size = "md",
    tone = "surface",
    side = "top",
    align = "center",
    showArrow = false,
    collisionBoundary,
    collisionPadding,
    className,
  } = props;
  const toneClasses = TOOLTIP_TONE[tone];

  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        side={side}
        sideOffset={6}
        align={align}
        // UUI's ±12px corner balance (their crossOffset): shift the popup 12px
        // outward past the trigger corner. Base UI's alignOffset is logical, so a
        // single −12 covers both `start` and `end`.
        alignOffset={align === "center" ? 0 : -12}
        collisionBoundary={collisionBoundary}
        collisionPadding={collisionPadding}
        className="z-50 outline-none"
      >
        {/* `role="tooltip"` + the id the trigger describes itself by. Base UI supplies neither. */}
        <BaseTooltip.Popup
          id={id}
          role="tooltip"
          className={cn(POPUP, toneClasses.surface, description ? SIZE[size].withDescription : SIZE[size].base, className)}
        >
          {showArrow ? (
            <BaseTooltip.Arrow className={ARROW}>
              <ArrowSvg tone={tone} />
            </BaseTooltip.Arrow>
          ) : null}
          <span className={toneClasses.title}>{children}</span>
          {description ? <span className={toneClasses.supporting}>{description}</span> : null}
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}
TooltipContent.displayName = "Tooltip.Content";

/* -------------------------------------------------------------------------- */
/*  Tooltip (flat, opinionated — the ONLY public form)                         */
/*                                                                             */
/*  A tooltip is just "a trigger + a floating message": `content` says what,   */
/*  `children` is the single element it attaches to, and placement/behaviour   */
/*  are flat props. The flat form is fully expressive, so — unlike Select/     */
/*  Combobox, whose compound parts unlock per-item rendering the flat `options`*/
/*  cannot — we deliberately DON'T ship a raw Root/Trigger/Content escape      */
/*  hatch: it would be redundant and give two inconsistent ways to write the   */
/*  same tooltip. Only `Tooltip.Provider` (app-level grouped delay) stays.     */
/* -------------------------------------------------------------------------- */

export interface TooltipProps {
  /** The tooltip message — the primary line. Text-only by convention. */
  content: React.ReactNode;
  /** Optional supporting second line under `content` — the two-line tooltip. Text-only. */
  description?: React.ReactNode;
  /** The element the tooltip attaches to — a **single** focusable React element (button, link, …). */
  children: React.ReactElement;
  /**
   * Box scale. `md` is the compact default every call site gets; `lg` adds 2px of padding on
   * each axis for a tooltip that carries real weight (a long `description`, a primary
   * affordance). Padding only — the text is `text-xs` at both. There is no `sm`.
   * @default "md"
   */
  size?: TooltipSize;
  /**
   * How the tooltip relates to the page. **Both members are correct in both themes** — the light/dark
   * split lives in the tokens, so this is not a theme switch.
   *
   * - `surface` — a raised panel, the same recipe as the library's other floating readouts
   *   (`Progress`'s value bubble, the drag ghost, a lifted `Card`).
   * - `inverse` — the always-dark chip. Reach for it over an image, a video frame, or a
   *   `bg-primary-solid` stage, where a raised light panel competes with the content.
   *
   * @default "surface"
   */
  tone?: TooltipTone;
  /** Preferred placement; auto-flips on collision. @default "top" */
  side?: TooltipSide;
  /** Cross-axis alignment against the trigger (with `side` → UUI's 8 placements). @default "center" */
  align?: TooltipAlign;
  /** Render the pointer arrow toward the trigger. @default false */
  showArrow?: boolean;
  /** Boundary the popup must stay inside when avoiding collisions. Defaults to the viewport. */
  collisionBoundary?: BaseTooltip.Positioner.Props["collisionBoundary"];
  /** Extra space (px) kept between the popup and the collision boundary's edge. */
  collisionPadding?: BaseTooltip.Positioner.Props["collisionPadding"];
  /** Per-trigger hover/focus open delay (ms). Defaults to 300 (or the `Tooltip.Provider` group). */
  delay?: number;
  /** Per-trigger close delay (ms) before the tooltip hides after the pointer leaves. */
  closeDelay?: number;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Fires when the open state changes. */
  onOpenChange?: (open: boolean, event: Event) => void;
  /** When `true`, the tooltip never opens (e.g. a disabled trigger). @default false */
  disabled?: boolean;
  /** Layout/spacing only (e.g. `max-w-*`), merged onto the popup surface. Never restyles it. */
  className?: string;
}

function Tooltip(props: TooltipProps) {
  const {
    content,
    description,
    children,
    // MUST be named here even though it is only forwarded: `...rest` below lands on the
    // TRIGGER, so an un-destructured `size` would ship as a stray DOM attribute.
    size = "md",
    tone = "surface",
    side = "top",
    align = "center",
    showArrow = false,
    collisionBoundary,
    collisionPadding,
    delay,
    closeDelay,
    defaultOpen,
    open,
    onOpenChange,
    disabled = false,
    className,
    // Named so it can be MERGED rather than overwritten. It used to ride `...rest` onto the
    // trigger and then be written again, unconditionally, on the same line — and `describedById`
    // is a `useId()`, so a wrapper's own `aria-describedby` was ALWAYS deleted. AGENTS §4: a value
    // written after a spread merges or falls back, never overwrites. `aria-describedby` is an
    // id-REFERENCE LIST, so the correct merge is a join: the trigger keeps whatever it was already
    // described by AND gains this tooltip.
    "aria-describedby": callerDescribedBy,
    // Everything else belongs to whoever wrapped this trigger. Without this rest, `<Tooltip>`
    // silently ATE every prop it did not name — so `<DropdownMenu trigger={<Tooltip …><button/>
    // </Tooltip>} />` lost `aria-haspopup`, `id`, `type`, `tabindex`, the ref and every handler,
    // and the menu simply never opened. The composition is documented in sidebar.md; the tooltip
    // was the reason it did not work.
    ...rest
  } = props as TooltipProps & Record<string, unknown>;

  // A tooltip must NAME its trigger for assistive tech. Base UI 1.6 wires neither `role="tooltip"`
  // nor `aria-describedby` (verified: neither string appears anywhere in @base-ui/react/tooltip),
  // while tooltip.md:102 advertises both as free. So a screen-reader user focusing the trigger
  // heard nothing at all — the content existed only for sighted pointer users.
  const describedById = React.useId();

  if (!React.isValidElement(children)) devWarn("<Tooltip> `children` must be a single focusable React element (the trigger).");

  // A caller can write `aria-describedby` in TWO places and both used to lose. On `<Tooltip>` it
  // rode `...rest` onto the trigger and was then overwritten on the same line. On the CHILD — the
  // ordinary way, since the child IS the trigger — Base UI's `render` merge lets the element's own
  // prop win, so the tooltip's id was the half that vanished and the tooltip described nothing at
  // all. `aria-describedby` is an id REFERENCE LIST, so neither is a choice: all three join.
  const childDescribedBy = React.isValidElement(children) ? (children.props as { "aria-describedby"?: unknown })["aria-describedby"] : undefined;
  const asId = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : undefined);
  const describedBy = [asId(callerDescribedBy), asId(childDescribedBy), describedById].filter(Boolean).join(" ");

  // Cloned ONLY when the child brought its own value, because `render` would otherwise let that
  // value win. With no child value the element is passed through untouched and the trigger emits
  // exactly the one id it always did — byte-identical output for every existing call site, which
  // is what keeps this off the 122 pixel baselines.
  const trigger =
    childDescribedBy && React.isValidElement(children)
      ? React.cloneElement(children as React.ReactElement<Record<string, unknown>>, { "aria-describedby": describedBy })
      : children;

  return (
    <TooltipRoot defaultOpen={defaultOpen} open={open} onOpenChange={onOpenChange} disabled={disabled}>
      {/* `describedBy` IS the merge — it joins `rest`'s value, the child's own, and this tooltip's
          id, computed above where all three are in scope. `spread:check` reads one line at a time
          and cannot see a merge that happened in a const, which is exactly what its escape hatch is
          for; two tests hold the behaviour this annotation claims. */}
      {/* post-spread-ok: merged into `describedBy` above — see the note directly above this line. */}
      <TooltipTrigger {...rest} delay={delay} closeDelay={closeDelay} aria-describedby={describedBy} render={trigger} />
      <TooltipContent
        id={describedById}
        size={size}
        tone={tone}
        side={side}
        align={align}
        showArrow={showArrow}
        description={description}
        collisionBoundary={collisionBoundary}
        collisionPadding={collisionPadding}
        className={className}
      >
        {content}
      </TooltipContent>
    </TooltipRoot>
  );
}
Tooltip.displayName = "Tooltip";

/** `<Tooltip content=… >{trigger}</Tooltip>` — plus `Tooltip.Provider` for an app-level grouped delay. */
const TooltipExport = Object.assign(Tooltip, { Provider: TooltipProvider });

export { TooltipExport as Tooltip };
