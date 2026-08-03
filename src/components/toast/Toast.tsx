import { Toast as BaseToast } from "@base-ui/react/toast";
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnPositiveInt } from "../../lib/dev-warn";

/* -------------------------------------------------------------------------- */
/*  Public types                                                              */
/* -------------------------------------------------------------------------- */

/** The four feedback intents. Drives the leading icon + icon-circle tint only. */
export type ToastType = "info" | "success" | "warning" | "error";

/**
 * Where the single viewport sits. App-wide (a `ToastProvider` prop), never
 * per-toast: notifications must always appear in the same predictable place.
 * The value drives everything positional — which edge the cards anchor to,
 * whether the stack grows down or up, the enter/exit slide, and which way you
 * swipe to dismiss.
 */
export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

/** The `rel` tokens a toast action link may carry. Deliberately the security/crawler-relevant subset
 *  — the ones that mean something on an in-app action link — not the whole HTML link-types registry
 *  (`stylesheet`, `preload`, … make no sense here). Combine them: `rel={["noopener", "noreferrer"]}`. */
export type LinkRel = "noopener" | "noreferrer" | "nofollow" | "external";

/**
 * A single, optional action on a toast. Give it `onClick` (a button), `href`
 * (a real `<a>`, so middle/⌘-click and the status bar work), or both — `href`
 * navigates while `onClick` still fires, which is the analytics case. Either
 * way the toast dismisses afterwards. A config with neither does nothing.
 */
export interface ToastActionConfig {
  /** Visible label and accessible name of the action. */
  label: string;
  /** Runs when the action is pressed; the toast is dismissed afterwards. */
  onClick?: () => void;
  /** Renders the action as an anchor pointing here instead of a bare button. */
  href?: string;
  /** Anchor target — only meaningful with `href`. */
  target?: React.HTMLAttributeAnchorTarget;
  /** Anchor `rel`, as named tokens — only meaningful with `href`. A NAMED set rather than a raw
   *  string: `rel` has a closed vocabulary, so `"noopenner"` (or `"NoReferrer"`) would have
   *  type-checked and done nothing. Space-joined internally, and mirrors the token-array shape of
   *  `TagInput.separators` so the library has ONE idiom for "a set of named tokens".
   *  Defaults to `["noreferrer"]` for `target="_blank"`. See `docs/type-safety-policy.md`. */
  rel?: readonly LinkRel[];
}

/** Link bits of an action, carried on the toast's `data` channel (Base UI's
 *  `actionProps` is button-props only, so an `href` can't ride along there). */
interface ToastData {
  link?: { href: string; target?: React.HTMLAttributeAnchorTarget; rel?: string };
}

/** Options accepted by every `toast.*` enqueue method (`title` is positional). */
export interface ToastOptions {
  /** Optional secondary line under the title. */
  description?: string;
  /**
   * Per-toast auto-dismiss in ms. `Infinity` makes it persistent (dismiss via
   * the X, swipe, or `toast.dismiss`). Falls back to `ToastProvider.duration`.
   */
  duration?: number;
  /** Single action button; clicking runs `onClick` then dismisses the toast. */
  action?: ToastActionConfig;
  /** Supply your own id for `update`/`dismiss` or to dedupe. */
  id?: string;
  /**
   * Fires when the TOAST is dismissed — timeout, swipe, action, or close.
   *
   * NOT when the `<ToastProvider>` unmounts. A live toast does not survive that, and its
   * `onClose` never runs; both measured. That is deliberate rather than an oversight: it follows
   * React's own convention — a `<Dialog>` `onClose` does not fire because the tree went away
   * either — and firing caller callbacks during teardown would run them against an unmounting
   * tree.
   *
   * So it is safe for "the user saw it and it went away" work, and is NOT a teardown hook: do
   * not use it to release state that must be released no matter what. Tie that to whatever owns
   * the state.
   */
  onClose?: () => void;
  /**
   * Place THIS toast somewhere other than `ToastProvider.position`, the same way
   * `duration` overrides the provider's default. The override gets its own
   * viewport region (own stack geometry, own hover/expand state), mounted on
   * first use — so a toast never has to share a corner it doesn't belong in.
   *
   * Use it for the exception, not the rule: a user learns one place to look, and
   * scattering routine notifications across corners costs them that. Falls back
   * to `ToastProvider.position`.
   */
  position?: ToastPosition;
}

/**
 * Options for `toast.update` — also lets you change the `title` and `type`.
 * `position` is deliberately absent: a card lives in one viewport region, so
 * moving it would mean unmounting and re-entering it (losing its timer state and
 * its place in the stack). Dismiss and re-fire instead.
 */
export interface ToastUpdateOptions extends Omit<ToastOptions, "position"> {
  /** Replace the title in place. */
  title?: string;
  /** Switch the type (recolors the icon and re-maps live-region priority). */
  type?: ToastType;
}

/** The imperative facade returned as the module-level `toast` singleton. */
export interface ToastFacade {
  (title: string, options?: ToastOptions): string;
  info: (title: string, options?: ToastOptions) => string;
  success: (title: string, options?: ToastOptions) => string;
  warning: (title: string, options?: ToastOptions) => string;
  error: (title: string, options?: ToastOptions) => string;
  update: (id: string, options: ToastUpdateOptions) => void;
  dismiss: (id?: string) => void;
}

/* -------------------------------------------------------------------------- */
/*  Module-level regions + imperative facade                                  */
/*                                                                            */
/*  ONE region per position in play, each = a Base UI toast manager + its own  */
/*  `Toast.Provider` (queue, timers, limit, pause-on-hover/focus, swipe, focus */
/*  order, aria-live region) + its own viewport. Per-region is what makes a    */
/*  per-toast `position` correct rather than cosmetic: Base UI accumulates     */
/*  `--toast-index` / `--toast-offset-y` and holds `hovering`/`focused` PER    */
/*  STORE, so cards in different corners must not share one. The default case  */
/*  is unchanged — one position in play means exactly one region, as before.   */
/* -------------------------------------------------------------------------- */

type ToastManager = ReturnType<typeof BaseToast.createToastManager>;

interface ToastRegionState {
  manager: ToastManager;
  /**
   * How many `Toast.Provider`s are currently subscribed to `manager`.
   *
   * A COUNT, not a boolean. Two providers can overlap for a commit — any route transition that
   * mounts the new layout before unmounting the old one does exactly that — and with a flag the
   * departing one cleared it while the other was still subscribed. From then on `withRegion` saw
   * an unmounted region and buffered every toast instead of showing it: the app went silently
   * mute, permanently, with no error anywhere.
   */
  subscribers: number;
  /**
   * Work enqueued before this region mounted. `createToastManager` emits to its
   * CURRENT listeners and buffers nothing, so an `add` fired before the provider
   * subscribes would be dropped on the floor — the very first toast to a new
   * position always hits this path (the region mounts in response to it).
   */
  queue: ((manager: ToastManager) => void)[];
}

const regions = new Map<ToastPosition, ToastRegionState>();
/** Bumped whenever a region is added, so mounted providers render the newcomer. */
let regionsVersion = 0;
const regionListeners = new Set<() => void>();

/** Get or create a region WITHOUT notifying — safe to call while rendering. */
function regionFor(position: ToastPosition): ToastRegionState {
  let region = regions.get(position);
  if (!region) {
    region = { manager: BaseToast.createToastManager(), subscribers: 0, queue: [] };
    regions.set(position, region);
  }
  return region;
}

/** Get or create a region and, if it is new, ask mounted providers to render it. */
function ensureRegion(position: ToastPosition): ToastRegionState {
  const existed = regions.has(position);
  const region = regionFor(position);
  if (!existed) {
    regionsVersion += 1;
    for (const listener of regionListeners) {
      listener();
    }
  }
  return region;
}

/**
 * The most work we will hold for a region that has not mounted.
 *
 * The buffer exists for one narrow case — the very first toast to a new position, fired in the
 * same tick the region is created. It is NOT a mailbox for an app with no provider mounted: a
 * background poller calling `toast()` while the tree is unmounted would otherwise grow this array
 * without bound, retaining every `onClose` and `action.onClick` closure with it, and then flush
 * the whole backlog at once the moment a provider appeared. Dropping the oldest keeps the newest
 * notifications — the ones still worth showing — and stays silent in production.
 */
const MAX_QUEUED = 24;

/** Run `work` against a region's manager now, or replay it once the region mounts. */
function withRegion(position: ToastPosition, work: (manager: ToastManager) => void): void {
  const region = ensureRegion(position);
  if (region.subscribers > 0) {
    work(region.manager);
  } else {
    region.queue.push(work);
    if (region.queue.length > MAX_QUEUED) {
      region.queue.shift();
      devWarn(
        `<ToastProvider> is not mounted, so more than ${MAX_QUEUED} toasts have been buffered for "${position}" and the oldest are being dropped. ` +
          "Toasts fired while no provider is mounted cannot be shown — check that ToastProvider stays mounted for the app's lifetime."
      );
    }
  }
}

/**
 * Default auto-dismiss (ms) applied to every enqueued toast. Base UI's
 * manager-added toasts do NOT inherit `Toast.Provider`'s default timeout — a
 * missing/`undefined` timeout dismisses immediately — so the facade always
 * resolves a concrete value. `ToastProvider` keeps this in sync with its
 * `duration` prop.
 */
let defaultTimeout = 5000;

/** Where a toast lands when it doesn't name a `position`. Synced by the Provider. */
let defaultPosition: ToastPosition = "top-right";

/** Which region owns each live toast, so `update`/`dismiss(id)` can find it. */
const toastRegions = new Map<string, ToastPosition>();

/** Ids are ours (not Base UI's) because a buffered toast must return one before
 *  its manager has ever seen it. */
let idSeq = 0;

type AddOptions = Parameters<ToastManager["add"]>[0];
type UpdateOptions = Parameters<ToastManager["update"]>[1];

/** Failures interrupt assertively; info/success announce politely. */
function priorityFor(type: ToastType): "low" | "high" {
  return type === "error" || type === "warning" ? "high" : "low";
}

/**
 * Resolve a public `duration` to a Base UI `timeout`. Base UI uses `0` for
 * "never auto-dismiss", so `Infinity` maps to `0`. An omitted duration resolves
 * to the configured `defaultTimeout` (never `undefined`, which Base UI's
 * manager treats as instant-dismiss).
 */
function toTimeout(duration: number | undefined): number {
  if (duration === undefined) {
    return defaultTimeout;
  }
  return Number.isFinite(duration) ? duration : 0;
}

/**
 * Build the Base UI `actionProps`. `children` doubles as the accessible name
 * and is what makes `Toast.Action` render at all.
 */
function actionPropsFor(action: ToastActionConfig, id: string): React.ComponentPropsWithoutRef<"button"> {
  return {
    children: action.label,
    onClick: () => {
      action.onClick?.();
      closeToast(id);
    },
  };
}

/** The `data` payload for an action: only set when the action is a link. */
function dataFor(action: ToastActionConfig | undefined): ToastData | undefined {
  if (!action?.href) {
    return undefined;
  }
  // A new tab without `rel` leaks the referrer — default it, let the caller override. The tokens are
  // joined here, at the one boundary where the DOM attribute is actually written.
  const rel = action.rel?.join(" ") ?? (action.target === "_blank" ? "noreferrer" : undefined);
  return { link: { href: action.href, target: action.target, rel } };
}

function enqueue(type: ToastType, title: string, options: ToastOptions = {}): string {
  const { description, duration, action, id, onClose, position } = options;

  const toastId = id ?? `jz-toast-${(idSeq += 1)}`;
  const target = position ?? defaultPosition;

  // Same id, different corner: an id is a replace handle, so retire the old card
  // rather than leaving one copy in each region.
  const previous = toastRegions.get(toastId);
  if (previous !== undefined && previous !== target) {
    withRegion(previous, (manager) => manager.close(toastId));
  }
  toastRegions.set(toastId, target);

  const addOptions: AddOptions = {
    id: toastId,
    title,
    description,
    type,
    priority: priorityFor(type),
    timeout: toTimeout(duration),
    // Forget the id→region mapping when the card is gone, before the caller's
    // own handler (which may enqueue again and legitimately re-register it).
    onClose: () => {
      toastRegions.delete(toastId);
      onClose?.();
    },
    actionProps: action ? actionPropsFor(action, toastId) : undefined,
    data: dataFor(action),
  };

  withRegion(target, (manager) => manager.add(addOptions));
  return toastId;
}

/** Close one toast wherever it lives, or every toast in every region. */
function closeToast(id?: string): void {
  if (id === undefined) {
    for (const region of regions.values()) {
      if (region.subscribers > 0) {
        region.manager.close();
      } else {
        // Nothing is on screen yet — drop the buffered work instead of letting it
        // replay after a "dismiss all".
        region.queue.length = 0;
      }
    }
    toastRegions.clear();
    return;
  }
  const position = toastRegions.get(id) ?? defaultPosition;
  withRegion(position, (manager) => manager.close(id));
  toastRegions.delete(id);
}

function updateToast(id: string, options: ToastUpdateOptions): void {
  const { title, type, description, duration, action, onClose } = options;

  // Only forward keys that were provided so a partial update doesn't wipe
  // existing fields (Base UI merges the update onto the live toast).
  const updates: UpdateOptions = {};
  if (title !== undefined) {
    updates.title = title;
  }
  if (type !== undefined) {
    updates.type = type;
    updates.priority = priorityFor(type);
  }
  if (description !== undefined) {
    updates.description = description;
  }
  if (duration !== undefined) {
    updates.timeout = toTimeout(duration);
  }
  if (onClose !== undefined) {
    // Keep the id→region bookkeeping even when the caller replaces the handler.
    updates.onClose = () => {
      toastRegions.delete(id);
      onClose();
    };
  }
  if (action !== undefined) {
    updates.actionProps = actionPropsFor(action, id);
    // Always overwrite `data` alongside the action, so resolving a link action
    // into a button action (or the reverse) can't leave a stale href behind.
    updates.data = dataFor(action) ?? {};
  }

  const position = toastRegions.get(id) ?? defaultPosition;
  withRegion(position, (manager) => manager.update(id, updates));
}

/** Imperative entry point. `toast(...)` defaults to the `info` type. */
export const toast: ToastFacade = Object.assign((title: string, options?: ToastOptions) => enqueue("info", title, options), {
  info: (title: string, options?: ToastOptions) => enqueue("info", title, options),
  success: (title: string, options?: ToastOptions) => enqueue("success", title, options),
  warning: (title: string, options?: ToastOptions) => enqueue("warning", title, options),
  error: (title: string, options?: ToastOptions) => enqueue("error", title, options),
  update: updateToast,
  dismiss: closeToast,
});

/* -------------------------------------------------------------------------- */
/*  Type icons (decorative — color is never the sole signal)                  */
/* -------------------------------------------------------------------------- */

const ICON_TINT: Record<ToastType, string> = {
  info: "bg-bg-brand-soft text-fg-brand",
  success: "bg-bg-success-soft text-fg-success",
  warning: "bg-bg-warning-soft text-fg-warning",
  error: "bg-bg-error-soft text-utility-error-fg",
};

function TypeIcon({ type }: { type: ToastType }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
      aria-hidden="true"
    >
      {type === "info" && (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </>
      )}
      {type === "success" && (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </>
      )}
      {type === "warning" && (
        <>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      )}
      {type === "error" && (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </>
      )}
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Styling (fixed Untitled-UI look — not consumer-configurable)              */
/*  Geometry uses Base UI's --toast-* CSS vars (index/offset/swipe) and is     */
/*  derived from ONE app-wide `position`:                                     */
/*    • which viewport edge the cards anchor to                               */
/*    • whether the stack grows down (top-*) or up (bottom-*)  → `--dir`      */
/*    • the enter/exit slide axis and the swipe-to-dismiss direction          */
/*  `stacked={false}` swaps the collapsed-stack transforms for a plain flow    */
/*  list — same surface, same animations, no overlap.                          */
/* -------------------------------------------------------------------------- */

/** Vertical family of a position — the sign of the whole stack progression. */
type VerticalEdge = "top" | "bottom";
/** The edge a card slides in from and out to; also the swipe-dismiss axis. */
type SlideAxis = "left" | "right" | "up" | "down";

const EDGE: Record<ToastPosition, VerticalEdge> = {
  "top-left": "top",
  "top-center": "top",
  "top-right": "top",
  "bottom-left": "bottom",
  "bottom-center": "bottom",
  "bottom-right": "bottom",
};

// A side-anchored stack slides horizontally (off its own edge); a centered one has
// no near side edge, so it slides off the top/bottom edge instead.
const AXIS: Record<ToastPosition, SlideAxis> = {
  "top-left": "left",
  "top-center": "up",
  "top-right": "right",
  "bottom-left": "left",
  "bottom-center": "down",
  "bottom-right": "right",
};

/** Base UI swipe direction per position — always "off the nearest edge". */
const SWIPE: Record<SlideAxis, "up" | "down" | "left" | "right"> = {
  left: "left",
  right: "right",
  up: "up",
  down: "down",
};

const VIEWPORT = "fixed z-50 w-[calc(100vw-2rem)] max-w-sm outline-none";

const VIEWPORT_POSITION: Record<ToastPosition, string> = {
  "top-left": "top-4 left-4 sm:top-6 sm:left-6",
  "top-center": "top-4 left-1/2 -translate-x-1/2 sm:top-6",
  "top-right": "top-4 right-4 sm:top-6 sm:right-6",
  "bottom-left": "bottom-4 left-4 sm:bottom-6 sm:left-6",
  "bottom-center": "bottom-4 left-1/2 -translate-x-1/2 sm:bottom-6",
  "bottom-right": "bottom-4 right-4 sm:bottom-6 sm:right-6",
};

// Unstacked: the viewport becomes the flow container. `-reverse` keeps the NEWEST
// card nearest the anchored edge (the toasts array is newest-first).
const VIEWPORT_LIST: Record<VerticalEdge, string> = {
  top: "flex flex-col gap-3",
  bottom: "flex flex-col-reverse gap-3",
};

/** The scale origin — the corner/edge that must stay put while a card shrinks. */
const ORIGIN: Record<ToastPosition, string> = {
  "top-left": "origin-top-left",
  "top-center": "origin-top",
  "top-right": "origin-top-right",
  "bottom-left": "origin-bottom-left",
  "bottom-center": "origin-bottom",
  "bottom-right": "origin-bottom-right",
};

/** Which viewport edges the absolutely-positioned card pins itself to. */
const ANCHOR: Record<ToastPosition, string> = {
  "top-left": "top-0 bottom-auto left-0 right-auto",
  "top-center": "top-0 bottom-auto left-0 right-0",
  "top-right": "top-0 bottom-auto right-0 left-auto",
  "bottom-left": "bottom-0 top-auto left-0 right-auto",
  "bottom-center": "bottom-0 top-auto left-0 right-0",
  "bottom-right": "bottom-0 top-auto right-0 left-auto",
};

// Card surface + focus + the shared vars. Position-independent.
const ROOT_BASE = cn(
  "[--gap:0.75rem] [--peek:0.625rem]",
  "[--scale:calc(max(0,1-(var(--toast-index)*0.06)))] [--shrink:calc(1-var(--scale))]",
  "[--height:var(--toast-frontmost-height,var(--toast-height))]",
  "w-full select-none",
  // The locked floating-surface edge (ring, not border, so the p-4 content box
  // keeps its exact interior sizing).
  "rounded-xl bg-bg shadow-lg ring-1 ring-border-alt ring-inset",
  // Card keyboard focus (reachable via F6 / arrow nav) — the house outset CSS
  // outline (an outline is never clipped-wrong or painted over page content the
  // way a ring-offset band is).
  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);

// The collapsed-stack geometry. `--dir` (+1 down / -1 up) flips every term that
// progresses through the stack; the swipe movement is NOT flipped — it follows
// the pointer. `--offset-y` is the expanded (fanned-out) position: Base UI's
// `--toast-offset-y` is the summed height of the cards in front of this one.
const ROOT_STACKED = cn(
  "absolute z-[calc(1000-var(--toast-index))]",
  "[--stack-y:calc(((var(--toast-index)*var(--peek))+(var(--shrink)*var(--height)))*var(--dir))]",
  "[--offset-y:calc(((var(--toast-offset-y)+(var(--toast-index)*var(--gap)))*var(--dir))+var(--toast-swipe-movement-y))]",
  "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)+var(--stack-y)))_scale(var(--scale))]",
  // Expanded (hover/focus): fan out using the measured offsets.
  "data-[expanded]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]",
  // Height: collapsed shows the frontmost height; expanded uses natural height.
  "h-[var(--height)] data-[expanded]:h-[var(--toast-height)]",
  // Beyond the limit: hide the collapsed surplus.
  "data-[limited]:opacity-0",
  "[transition:transform_0.5s_cubic-bezier(0.22,1,0.36,1),opacity_0.5s,height_0.15s]"
);

// The stack direction + the hover bridge that lets the pointer cross the gap to
// the next card without collapsing the fan-out (it sits on the far side).
const ROOT_STACKED_EDGE: Record<VerticalEdge, string> = {
  top: cn("[--dir:1]", "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']"),
  bottom: cn("[--dir:-1]", "after:absolute after:bottom-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']"),
};

// Unstacked: in-flow cards, natural height, nothing hidden behind anything. The
// surplus past `limit` must leave the flow entirely (opacity would keep its gap).
const ROOT_LIST = cn("relative", "data-[limited]:hidden", "[transition:transform_0.4s_cubic-bezier(0.22,1,0.36,1),opacity_0.4s]");

/** Enter (starting-style) slide per axis — the card comes in off its own edge. */
const SLIDE_IN: Record<SlideAxis, string> = {
  left: "data-[starting-style]:[transform:translateX(-110%)]",
  right: "data-[starting-style]:[transform:translateX(110%)]",
  up: "data-[starting-style]:[transform:translateY(-110%)]",
  down: "data-[starting-style]:[transform:translateY(110%)]",
};

/** Exit slide for a timeout/close dismissal (no swipe direction attribute). */
const SLIDE_OUT: Record<SlideAxis, string> = {
  left: "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateX(-110%)]",
  right: "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateX(110%)]",
  up: "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(-110%)]",
  down: "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(110%)]",
};

// Swipe dismissal continues in the direction the pointer was already going, while
// keeping the card's fanned-out offset. `--offset-y` already folds in the vertical
// swipe movement, so the vertical axes offset from it rather than adding it twice.
// Each entry is spelled out TWICE — plain and `data-expanded:` — because the
// expanded state sets its own transform, so the swipe exit must out-specify it.
// These must stay whole literal strings: Tailwind scans source text, so a class
// assembled at runtime (`data-[…=${dir}]:…`) would never get generated.
const SWIPE_OUT: Record<SlideAxis, string> = {
  left: cn(
    "data-[ending-style]:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)_-_110%))_translateY(var(--offset-y))]",
    "data-[expanded]:data-[ending-style]:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)_-_110%))_translateY(var(--offset-y))]"
  ),
  right: cn(
    "data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)_+_110%))_translateY(var(--offset-y))]",
    "data-[expanded]:data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)_+_110%))_translateY(var(--offset-y))]"
  ),
  up: cn(
    "data-[ending-style]:data-[swipe-direction=up]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--offset-y)_-_110%))]",
    "data-[expanded]:data-[ending-style]:data-[swipe-direction=up]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--offset-y)_-_110%))]"
  ),
  down: cn(
    "data-[ending-style]:data-[swipe-direction=down]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--offset-y)_+_110%))]",
    "data-[expanded]:data-[ending-style]:data-[swipe-direction=down]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--offset-y)_+_110%))]"
  ),
};

/** The full class list for one card, for the current position + stacking mode. */
function rootClasses(position: ToastPosition, stacked: boolean): string {
  const axis = AXIS[position];
  return cn(
    ROOT_BASE,
    stacked ? cn(ROOT_STACKED, ROOT_STACKED_EDGE[EDGE[position]], ANCHOR[position], ORIGIN[position]) : ROOT_LIST,
    // Enter + leave: fade always, slide off the nearest edge.
    SLIDE_IN[axis],
    "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
    SLIDE_OUT[axis],
    SWIPE_OUT[axis]
  );
}

const CONTENT = cn("flex h-full gap-3 overflow-hidden p-4", "transition-opacity duration-200 ease-out");
// Stacked only: a card behind the frontmost shows its surface but hides its text
// until the stack fans out. In a plain list every card is fully visible.
const CONTENT_STACKED = "data-[behind]:opacity-0 data-[expanded]:opacity-100";
// A title-only card is shorter than the 36px icon circle, so top-aligning would
// leave the text (and the X) floating above the icon's center. Center everything
// on that shape; anything taller keeps the icon on the FIRST line.
const CONTENT_ALIGN = { compact: "items-center", tall: "items-start" } as const;

const ICON_CIRCLE = "flex size-9 shrink-0 items-center justify-center rounded-full";
// break-words (inherited overflow-wrap) lets unbroken tokens (URLs/filenames) wrap.
const TEXT = "flex min-w-0 flex-1 flex-col gap-0.5 break-words";
const TITLE = "text-sm font-semibold text-fg";
const DESCRIPTION = "text-sm font-normal text-fg-muted";
// The Button link-variant recipe: resting brand, one-step-darker hover. `cursor-pointer`
// because a native <button> rests on `cursor: default` — every interactive control in the
// library opts back in (Button, CloseButton, Dialog's close-X, …).
const ACTION = cn(
  "mt-1.5 inline-flex w-fit cursor-pointer items-center rounded-xs text-sm font-semibold text-fg-brand",
  "transition-colors duration-100 ease-linear hover:text-fg-brand-hover",
  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);
// Shares the Dialog close-X recipe (muted fill on hover); size-7 — toast is the denser card.
const CLOSE = cn(
  "-mr-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-subtle",
  "transition-colors duration-100 ease-linear hover:bg-bg-muted hover:text-fg",
  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);
// Pulls the X up to the card's top-right corner — only on the tall shape, where the row
// is top-aligned. On the compact shape it stays centered with the title.
const CLOSE_TALL = "-mt-1.5";

/* -------------------------------------------------------------------------- */
/*  Internal: maps the live `toasts` array into styled cards                  */
/* -------------------------------------------------------------------------- */

function ToastList({ position, stacked }: { position: ToastPosition; stacked: boolean }) {
  const { toasts } = BaseToast.useToastManager();
  const rootClassName = rootClasses(position, stacked);
  const swipeDirection = SWIPE[AXIS[position]];

  return (
    <>
      {toasts.map((item) => {
        const type = (item.type as ToastType) ?? "info";
        // Title-only (no description, no action) is the one shape shorter than the icon —
        // center the whole row on it instead of top-aligning against empty space.
        const compact = !item.description && !item.actionProps?.children;
        // An action carrying an `href` renders as a real anchor (⌘-click, middle-click,
        // status bar) while keeping the identical link-button visual.
        const link = (item.data as ToastData | undefined)?.link;
        return (
          <BaseToast.Root key={item.id} toast={item} swipeDirection={swipeDirection} data-slot="toast" className={rootClassName}>
            <BaseToast.Content className={cn(CONTENT, compact ? CONTENT_ALIGN.compact : CONTENT_ALIGN.tall, stacked && CONTENT_STACKED)}>
              <span className={cn(ICON_CIRCLE, ICON_TINT[type])} aria-hidden="true">
                <TypeIcon type={type} />
              </span>
              <div className={TEXT}>
                <BaseToast.Title className={TITLE} />
                <BaseToast.Description className={DESCRIPTION} />
                {/* Renders only when `actionProps.children` is set. */}
                <BaseToast.Action className={ACTION} render={link ? <a href={link.href} target={link.target} rel={link.rel} /> : undefined} />
              </div>
              <BaseToast.Close className={cn(CLOSE, !compact && CLOSE_TALL)} aria-label="Dismiss">
                <CloseIcon />
              </BaseToast.Close>
            </BaseToast.Content>
          </BaseToast.Root>
        );
      })}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  ToastProvider — mount exactly once near the app root                      */
/* -------------------------------------------------------------------------- */

export interface ToastProviderProps {
  /**
   * Default auto-dismiss time (ms) for every toast. Per-toast `duration`
   * overrides this. @default 5000
   */
  duration?: number;
  /**
   * Max toasts rendered at once. With `stacked` (the default) the surplus
   * collapses behind the stack and fans out on hover/focus; unstacked, it is
   * simply not shown until a slot frees up. `limit={1}` is "one at a time".
   * @default 3
   */
  limit?: number;
  /**
   * Which corner/edge the single viewport occupies — app-wide, never per toast.
   * Drives the anchor, whether the stack grows down or up, the enter/exit slide,
   * and the swipe-to-dismiss direction. @default "top-right"
   */
  position?: ToastPosition;
  /**
   * Collapse the visible toasts into an overlapping stack (newest in front,
   * fanning out on hover/focus). Set `false` for a plain vertical list where
   * every visible card is readable at once — pair it with `limit` to bound how
   * many that is. @default true
   */
  stacked?: boolean;
  /**
   * Layout/offset only (e.g. nudge the viewport inset past a fixed app header),
   * merged onto the viewport via `cn()`. Not for restyling cards. Prefer
   * `position` for the anchor itself.
   */
  className?: string;
  /** Optional content rendered before the viewport. Usually omitted. */
  children?: React.ReactNode;
}

/** One position's own Base UI provider + portaled viewport. */
function ToastRegion(props: {
  position: ToastPosition;
  stacked: boolean;
  duration: number;
  limit: number;
  /** The provider's own position keeps the plain landmark name. */
  primary: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const { position, stacked, duration, limit, primary, className, children } = props;

  // `limit` is a visible-toast COUNT: `0` renders a provider that can never show anything, which is
  // indistinguishable from "toasts are broken" at the call site.
  warnPositiveInt("ToastProvider", "limit", limit);
  const region = regionFor(position);

  // Base UI's provider subscribes to the manager in an effect of its own. It is
  // rendered BELOW this component, so its effect has already run by the time this
  // one does — which is exactly when the buffered work becomes safe to replay.
  React.useEffect(() => {
    region.subscribers += 1;
    const queued = [...region.queue];
    region.queue.length = 0;
    for (const work of queued) {
      work(region.manager);
    }
    return () => {
      region.subscribers -= 1;
    };
  }, [region]);

  return (
    <BaseToast.Provider toastManager={region.manager} timeout={toTimeout(duration)} limit={limit}>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport
          // Each region is its own landmark + live region, so the names must be
          // distinguishable (axe: landmark-unique). The provider's own region keeps
          // the plain name; a per-toast override says where it is.
          aria-label={primary ? "Notifications" : `Notifications (${position.replace("-", " ")})`}
          className={cn(VIEWPORT, VIEWPORT_POSITION[position], !stacked && VIEWPORT_LIST[EDGE[position]], className)}
        >
          <ToastList position={position} stacked={stacked} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

const subscribeToRegions = (onChange: () => void) => {
  regionListeners.add(onChange);
  return () => regionListeners.delete(onChange);
};
const regionsSnapshot = () => regionsVersion;

/**
 * Configures Base UI's toast machinery and renders the viewport. Mount once; fire
 * toasts from anywhere via the `toast()` facade.
 *
 * Normally that is a single region at `position`. A toast that overrides
 * `position` gets its own region, mounted here on first use — so the common case
 * stays one provider, one viewport, one live region.
 */
export function ToastProvider(props: ToastProviderProps) {
  const { duration = 5000, limit = 3, position = "top-right", stacked = true, className, children } = props;

  // Keep the facade's defaults in sync with this provider, so `toast(...)` calls
  // (which run outside React) land in the right place at the right pace.
  defaultTimeout = duration;
  defaultPosition = position;

  // Drop regions left behind by a previous mount (a different `position`, or a
  // per-toast override from an earlier session of this provider). Anything still
  // rendered has `mounted === true` by now — child effects run first — so what is
  // left is genuinely orphaned, and keeping it would add a dead landmark.
  React.useEffect(() => {
    let dropped = false;
    for (const [regionPosition, region] of regions) {
      if (regionPosition === position || region.subscribers > 0 || region.queue.length > 0) {
        continue;
      }
      regions.delete(regionPosition);
      dropped = true;
    }
    if (dropped) {
      regionsVersion += 1;
      for (const listener of regionListeners) {
        listener();
      }
    }
  }, [position]);

  const version = React.useSyncExternalStore(subscribeToRegions, regionsSnapshot, regionsSnapshot);
  const positions = React.useMemo(() => {
    // `position` first: it is this provider's own region and always rendered, even
    // before anything has been enqueued. `version` is what re-runs this when a
    // per-toast override introduces a new one.
    void version;
    return [...new Set<ToastPosition>([position, ...regions.keys()])];
  }, [position, version]);

  return (
    <>
      {positions.map((p) => (
        <ToastRegion
          key={p}
          position={p}
          primary={p === position}
          stacked={stacked}
          duration={duration}
          limit={limit}
          className={className}
          // `children` belongs to the app, not to a region — render it once.
          children={p === position ? children : undefined}
        />
      ))}
    </>
  );
}
