import { Toast as BaseToast } from "@base-ui/react/toast";
import * as React from "react";

import { cn } from "../../lib/cn";
import { FILL, WASH, WASH_RING, type SemanticColor } from "../../lib/color";
import { devWarn, warnPositiveInt } from "../../lib/dev-warn";
import { LabelsContext, useLabels, usePublishedLabels } from "../../lib/labels";
import { LinkOrButton, useLinkResolver } from "../../lib/link";
import { Slot } from "../../lib/slot";
import { Button } from "../button/Button";
import { BellIcon, CircleCheckIcon, CircleXIcon, InfoIcon, TriangleAlertIcon, XIcon } from "../icons/core";

import { TOAST_LABELS, type ToastLabels } from "./labels";

import type { IconComponent } from "../icons/shared";

/* -------------------------------------------------------------------------- */
/*  Public types                                                              */
/* -------------------------------------------------------------------------- */

/**
 * The five intents. Drives the leading glyph + icon-circle tint, and the live-region priority.
 *
 * `neutral` is the one with no valence — a release note, a mention, an FYI. It exists because the
 * alternative was spelling those as `info`, which carries a hue and therefore reads as "we want you
 * to look at this". Not a `loading` type: a pending operation is `duration: Infinity` plus an
 * `addOn` bar, resolved in place by `toast.update`.
 */
export type ToastType = "neutral" | "info" | "success" | "warning" | "error";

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
 * One action on a toast. Give it `onClick` (a button), `href` (a real `<a>`, so middle/⌘-click and
 * the status bar work), or both — `href` navigates while `onClick` still fires, which is the
 * analytics case. Either way the toast dismisses afterwards.
 *
 * A config with **neither** is a dismiss-only row: the label is all it needs, because every action
 * closes the card. That is what UUI's "Later" / "Dismiss" secondary is, and spelling it as an empty
 * handler would be noise.
 *
 * Same shape as `CalloutAction` on purpose — a card that offers next steps looks the same wherever
 * it appears, so the two should not need separate mental models.
 */
export interface ToastActionConfig {
  /** Visible label and accessible name of the action. */
  label: string;
  /** Runs when the action is pressed; the toast is dismissed afterwards. */
  onClick?: () => void;
  /** Renders the action as an anchor pointing here instead of a bare button. */
  href?: string;
  /**
   * A node placed before the label — an icon, usually. Handed straight to the action's own slot, so
   * the caller owns its size AND its a11y semantics (a bare `<svg>` has no accessible name; anything
   * that speaks keeps its voice).
   */
  leading?: React.ReactNode;
  /**
   * How much weight the action carries — and, because a toast is a dense card, how it is DRAWN:
   *
   * - `secondary` (the default) is **text**: brand, semibold, no box. This is the toast action
   *   recipe that already shipped, so an existing single action looks identical after the move to
   *   `actions`.
   * - `primary` is a real `<Button size="sm">`. Reach for it when the toast is asking for a decision
   *   ("Install now"), not merely offering an escape hatch ("Undo").
   *
   * `primary` is the one thing you want pressed; everything else is `secondary`. Two `primary`
   * actions in one card means neither is.
   *
   * @default "secondary"
   */
  variant?: "primary" | "secondary";
  /** Anchor target — only meaningful with `href`. */
  target?: React.HTMLAttributeAnchorTarget;
  /** Anchor `rel`, as named tokens — only meaningful with `href`. A NAMED set rather than a raw
   *  string: `rel` has a closed vocabulary, so `"noopenner"` (or `"NoReferrer"`) would have
   *  type-checked and done nothing. Space-joined internally, and mirrors the token-array shape of
   *  `TagInput.separators` so the library has ONE idiom for "a set of named tokens".
   *  Defaults to `["noreferrer"]` for `target="_blank"`. See `docs/type-safety-policy.md`. */
  rel?: readonly LinkRel[];
}

/**
 * Everything a card needs that Base UI's `ToastObject` has no field for, carried on its arbitrary
 * `data` channel.
 *
 * This started as just `link`, because `actionProps` is button-props only so an `href` could not
 * ride along there. The same constraint scales: `actionProps` is also **singular**, so an action
 * ROW cannot go through it either, and none of the content below is a Base UI concept at all.
 *
 * `enqueue` writes it, `updateToast` merges into it via {@link toastData}, `ToastList` reads it.
 */
interface ToastData {
  actions?: readonly ToastActionConfig[];
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  meta?: string;
  addOn?: React.ReactNode;
}

/** Options accepted by every `toast.*` enqueue method (`title` is positional). */
export interface ToastOptions {
  /** Optional secondary line under the title. */
  description?: string;
  /**
   * Per-toast auto-dismiss in ms. `Infinity` makes it persistent (dismiss via
   * the X, swipe, or `toast.dismiss`). Falls back to `ToastProvider.duration`.
   *
   * It is also what the **countdown bar** on the card's bottom edge runs for. `Infinity` shows no
   * bar — there is nothing to count down.
   */
  duration?: number;
  /**
   * The action row. Each entry is a label plus a handler and/or an href; pressing any of them
   * dismisses the toast.
   *
   * Unbounded, like `Callout.actions`, and render order is array order — UUI's convention is the
   * secondary first ("Dismiss", then "Changelog"). Two is the shape this is for; a card that needs
   * a third is asking for a decision that belongs in a dialog.
   */
  actions?: readonly ToastActionConfig[];
  /**
   * Replaces the type glyph — an `<Avatar>` for a mention, a product mark, a custom icon.
   *
   * Node-typed, so the caller owns its size AND its a11y semantics, and it is never `aria-hidden`
   * (see `docs/slot-policy.md`). `type` still applies: it drives the live-region priority and, if
   * this is omitted, the tint.
   */
  leading?: React.ReactNode;
  /**
   * A node at the far end of the TITLE row, before the dismiss ✕ — a `<Badge>`, an `<Indicator>`, a
   * count. Same ownership rules as `leading`: node-typed, the caller owns its size and its a11y
   * semantics, never `aria-hidden`.
   *
   * It shares the row with `meta` rather than competing with it: `meta` sits next to the title, this
   * is pushed to the right edge.
   */
  trailing?: React.ReactNode;
  /**
   * A muted status line **next to the title** — a relative timestamp ("2 mins ago"), a channel
   * name. Same role as the `meta` line on `Select`/`Combobox`: supporting text that is not the
   * message.
   *
   * It sits directly after the title rather than pinned to the far edge: pushed right, it read as
   * an unrelated second column, and a wrapping title left it stranded above the text it belongs to.
   * `trailing` is the slot that owns the right edge of that row.
   */
  meta?: string;
  /**
   * Arbitrary content stacked **after the description** — a thumbnail, a `<Progress>` bar for an
   * upload, a chart, a diff.
   *
   * The one open channel on the card, and it exists because the alternative did not scale: an
   * `image` prop and a `progress` prop were the first two of an unbounded series (a video, a chart,
   * a code block…), each arriving with its own name, its own table row and its own doc. One node
   * slot stops that.
   *
   * It does NOT reopen structural freedom: it stacks in one fixed place, in the text column, under
   * the description and above the action row. The card still owns everything around it.
   *
   * **Two things become yours** because the component no longer authors the element:
   * - **Give media an intrinsic size** (`aspect-video`, or width+height). Base UI measures the card
   *   ONCE to publish its height, and an `<img>` with no reserved box contributes zero to that
   *   measurement — a bare `<img>` clips its own lower half and everything under it, silently.
   * - **Label it.** An `<img>` needs its own `alt`; a `<Progress>` needs its own `aria-label`.
   *
   * A long-running operation also wants `duration: Infinity` — nothing infers that from a node.
   */
  addOn?: React.ReactNode;
  /** Supply your own id for `update`/`dismiss` or to dedupe. */
  id?: string;
  /** Fires when the toast is dismissed (timeout, swipe, action, or close). */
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
  neutral: (title: string, options?: ToastOptions) => string;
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
/**
 * The last `data` payload written for each live toast — id → {@link ToastData}.
 *
 * Needed because Base UI merges an update at the FIELD level, and `data` is one field: writing
 * `{ progress: 80 }` would replace the whole object and silently drop the card's `actions` and
 * `image`. The store is the only place the current payload lives and `updateToast` cannot read it,
 * so we keep a mirror and merge into it.
 *
 * Its lifetime is exactly `toastRegions`'s — both are cleared from the same three places (the
 * per-toast `onClose`, `closeToast(id)`, and `closeToast()`), so a leak here would be a leak there.
 */
const toastData = new Map<string, ToastData>();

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
 * Collect the fields that ride the `data` channel. `undefined` when the caller mentioned none, so a
 * plain title+description toast stores nothing.
 *
 * Keyed on **presence** (`in`), not on value, and that distinction is the whole point: `updateToast`
 * spreads this over the existing payload, so a key that is merely absent must not appear at all —
 * `{ actions: undefined }` and `{}` spread differently, and the first would wipe a card's action row
 * on a progress tick. The flip side is deliberate and documented: passing `undefined` explicitly IS
 * how you clear a field.
 */
function dataFor(options: ToastOptions | ToastUpdateOptions): ToastData | undefined {
  const data: ToastData = {};
  // Spelled out one key at a time rather than looped: a loop needs a dynamic existence check, and
  // the two ways to write that are both unavailable here — `key in options` is banned by lint for a
  // computed key, and `Object.hasOwn` does not exist under this project's ES2021 lib. Five lines is
  // a cheaper answer than widening the lib for a helper.
  if ("leading" in options) data.leading = options.leading;
  if ("trailing" in options) data.trailing = options.trailing;
  if ("meta" in options) data.meta = options.meta;
  if ("addOn" in options) data.addOn = options.addOn;
  if ("actions" in options) data.actions = options.actions;
  // `Object.keys` counts a key that was explicitly set to `undefined`, which is exactly right — that
  // is the clear-a-field case, and it has to reach the merge as a real key.
  return Object.keys(data).length > 0 ? data : undefined;
}

function enqueue(type: ToastType, title: string, options: ToastOptions = {}): string {
  const { description, duration, id, onClose, position } = options;

  const toastId = id ?? `jz-toast-${(idSeq += 1)}`;
  const target = position ?? defaultPosition;

  // Same id, different corner: an id is a replace handle, so retire the old card
  // rather than leaving one copy in each region.
  const previous = toastRegions.get(toastId);
  if (previous !== undefined && previous !== target) {
    withRegion(previous, (manager) => manager.close(toastId));
  }
  toastRegions.set(toastId, target);

  const data = dataFor(options);
  if (data === undefined) {
    toastData.delete(toastId);
  } else {
    toastData.set(toastId, data);
  }

  const addOptions: AddOptions = {
    id: toastId,
    title,
    description,
    type,
    priority: priorityFor(type),
    timeout: toTimeout(duration),
    // Forget the per-id bookkeeping when the card is gone, before the caller's
    // own handler (which may enqueue again and legitimately re-register it).
    onClose: () => {
      toastRegions.delete(toastId);
      toastData.delete(toastId);
      onClose?.();
    },
    data,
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
    toastData.clear();
    return;
  }
  const position = toastRegions.get(id) ?? defaultPosition;
  withRegion(position, (manager) => manager.close(id));
  toastRegions.delete(id);
  toastData.delete(id);
}

function updateToast(id: string, options: ToastUpdateOptions): void {
  const { title, type, description, duration, onClose } = options;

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
    // Keep the per-id bookkeeping even when the caller replaces the handler.
    updates.onClose = () => {
      toastRegions.delete(id);
      toastData.delete(id);
      onClose();
    };
  }

  // `data` is ONE Base UI field, so a partial update has to merge rather than assign — otherwise
  // `{ progress: 80 }` would drop the card's actions and image. `dataFor` only emits keys the caller
  // actually mentioned (see its note), so the spread leaves untouched fields alone.
  const patch = dataFor(options);
  if (patch !== undefined) {
    const merged: ToastData = { ...toastData.get(id), ...patch };
    toastData.set(id, merged);
    updates.data = merged;
  }

  const position = toastRegions.get(id) ?? defaultPosition;
  withRegion(position, (manager) => manager.update(id, updates));
}

/** Imperative entry point. `toast(...)` defaults to the `info` type. */
export const toast: ToastFacade = Object.assign((title: string, options?: ToastOptions) => enqueue("info", title, options), {
  neutral: (title: string, options?: ToastOptions) => enqueue("neutral", title, options),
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

/**
 * Which hue each type wears — the ONE place that decision lives, and it is now the IDENTITY.
 *
 * Both tables below index off it, so a card can never disagree with itself.
 *
 * `info` used to map to **brand**, on the argument that it made "an informational toast" read as
 * house-coloured rather than as a second status colour. That argument has a hidden premise — that
 * the house colour is not itself a status colour — and it fails the moment a product's brand sits
 * near red. Measured on a consumer whose brand is `#db3833`: the icon circle was `brand-50` against
 * `error`'s `red-50` (ΔE 1.0) and the countdown bar `brand-600` against `red-600`, so an info toast
 * and an error toast differed only by the glyph inside the circle — which is the one thing a hurried
 * reader skips. Colour is also the only signal the countdown bar has at all.
 *
 * This was the ONLY place in the library that substituted one `SemanticColor` member for another.
 * `Button`'s `DEFAULT_COLOR` looks similar and is not: it picks a default when the caller named
 * none, where this overrode a tone the caller DID name.
 */
const TYPE_COLOR: Record<ToastType, SemanticColor> = {
  neutral: "neutral",
  info: "info",
  success: "success",
  warning: "warning",
  error: "error",
};

/* The icon circle's fill + glyph is `lib/color.ts`'s `WASH`, read through `TYPE_COLOR` — the same
 * indirection the countdown bar already used. There is no per-type tint table here any more: this
 * component used to carry one keyed by TOAST TYPE, and a table keyed by type is what allowed `info`
 * to have no row of its own. The reasoning behind every glyph step lives with the values, in `WASH`.
 *
 * The `neutral` hairline is `WASH_RING`'s, applied HERE and only to that tone. It used to be baked
 * into `WASH.neutral`; splitting the tables moved the decision to the call site, and this circle's
 * answer is fixed rather than a prop: a `size-9` glyph container with no hue reads as nothing at all
 * without it (1.05:1 measured), and Toast exposes no tone axis for a caller to hang a switch on. The
 * five hued rows deliberately do NOT take a ring — a circle already delineates itself, so a hairline
 * would be a second edge. `InlineBanner`, whose strip IS the surface, makes the same edge optional
 * through `bordered`.
 *
 * (The old note here claimed an `info` row would be "an invented value nothing renders" because the
 * library has no `--color-bg-info-soft`. It was circular — `info` rendered nothing only because
 * `TYPE_COLOR` had already sent it to brand — and stale either way: `SUBTLE.info` has spelled
 * `bg-utility-blue-50` since the colour axis landed. Callout is the same story from the other side:
 * it unified all six tones onto ONE raised square, so it never grew a table to drift.) */

/* The glyph per type. A `neutral` toast gets a BELL — the mark for "a notification", carrying no
 * verdict about it — where the other four carry their tone's own sign. This is a lookup, not a
 * glyph: the drawings live in `../icons` with every other fixed glyph the library owns. */
const TYPE_ICON: Record<ToastType, IconComponent> = {
  neutral: BellIcon,
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  error: CircleXIcon,
};

function TypeIcon({ type }: { type: ToastType }) {
  const Glyph = TYPE_ICON[type];
  return <Glyph className="size-5" />;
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
  "rounded-xl bg-primary shadow-lg ring-1 ring-secondary_alt ring-inset",
  // Card keyboard focus (reachable via F6 / arrow nav) — the house outset CSS
  // outline (an outline is never clipped-wrong or painted over page content the
  // way a ring-offset band is).
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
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
// The `leading` slot's cap. DIRECT-CHILD (`[&>svg]`), never a blanket `[&_svg]`: this slot receives
// an <Avatar>, and a descendant selector at equal specificity resolves by Tailwind's emission order
// rather than DOM proximity, so it would repaint the Avatar's own glyphs. No `aria-hidden` and no
// size on the box — the caller owns both (docs/slot-policy.md).
const LEADING_SLOT = "mt-0.5 [&>svg]:size-5";
// break-words (inherited overflow-wrap) lets unbroken tokens (URLs/filenames) wrap.
const TEXT = "flex min-w-0 flex-1 flex-col gap-0.5 break-words";
// The title row: title, then `meta` right beside it, then `trailing` pushed to the far edge.
// `items-baseline` so a 12px timestamp sits on the same baseline as a 14px title instead of
// centring against it. NOT `justify-between`: that pinned `meta` to the right edge, where it read as
// a second column rather than a suffix, and a wrapping title left it stranded above its own text.
const TITLE_ROW = "flex min-w-0 items-baseline gap-2";
// `min-w-0` so the title can shrink instead of forcing the row wider than the card.
const TITLE = "min-w-0 text-sm font-semibold text-primary";
// The TITLE is the message, so it wins the width argument: `meta` truncates rather than pushing it
// aside. `shrink-0` here was wrong in exactly one case, and the "everything overflows" story is what
// showed it — a long timestamp took the whole row, squeezed the title to a ~90px column of one-word
// lines, and ran under the dismiss ✕ (the content box is `overflow-hidden`, so it was clipped, not
// wrapped). The cap keeps it from claiming more than a third of a short row either.
const META = "min-w-0 max-w-1/3 shrink truncate text-xs font-normal text-tertiary tabular-nums";
// The trailing slot owns the right edge of the title row. `ml-auto` rather than `justify-between` so
// it is the ONLY thing pushed right — with `justify-between` a missing trailing node handed the
// right edge back to `meta`.
const TRAILING_SLOT = "ml-auto self-center [&>svg]:size-4";
const DESCRIPTION = "text-sm font-normal text-tertiary";
// The open body slot. The card owns only its PLACE and the gap above it; everything inside is the
// caller's, including the intrinsic size that keeps the card's one height measurement honest (see
// `ToastOptions.addOn`). `[&>img]:w-full` is the one concession — an image narrower than the column
// would otherwise leave the block looking accidentally indented.
const ADDON = "mt-2 [&>img]:w-full [&>img]:rounded-lg [&>img]:object-cover";
// The row owns the gap above (the old single action carried its own `mt-1.5`) and between members.
const ACTION_ROW = "mt-2.5 flex flex-wrap items-center gap-3";
// The Button link-variant recipe: resting brand, one-step-darker hover. `cursor-pointer`
// because a native <button> rests on `cursor: default` — every interactive control in the
// library opts back in (Button, CloseButton, Dialog's close-X, …).
//
// This is what `variant: "secondary"` draws, and it is deliberately still BRAND rather than UUI's
// gray: it is the recipe a single toast action already shipped with, so moving from `action` to
// `actions` changes no pixels for the common case. House style over resemblance (AGENTS §8).
const ACTION = cn(
  "inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-sm text-sm font-semibold text-brand-secondary",
  "transition-colors duration-100 ease-linear hover:text-brand-secondary_hover",
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);
// Same SHAPE as the Dialog close-X (a ghost square that fills on hover), at size-7 — toast is the
// denser card. Not the same token, though: this washes to `bg-ghost-hover`, translucent, so it steps
// off whatever the card's fill is instead of naming a stop. (It used to say `bg-tertiary` and claim it
// shared Dialog's recipe, which spells its own hover `bg-secondary` — the comment was already wrong.)
const CLOSE = cn(
  "-mr-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-quaternary",
  "transition-colors duration-100 ease-linear hover:bg-ghost-hover hover:text-primary",
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);
// Pulls the X up to the card's top-right corner — only on the tall shape, where the row
// is top-aligned. On the compact shape it stays centered with the title.
const CLOSE_TALL = "-mt-1.5";

// The auto-dismiss countdown, pinned to the card's bottom edge.
//
// It sits OUTSIDE `Toast.Content`, as a sibling: `Content` is `overflow-hidden` with `p-4`, so a bar
// inside it would be inset by the padding and would scroll with the text.
//
// TWO elements, and the outer one is not optional. A `rounded-b-xl` on the bar itself does NOT work:
// a border radius clamps to half the box's height, so on a 4px-tall bar the card's 12px corner
// renders as 2px — while the card's own edge at that height has swept a long way inward. The result
// is a bar whose square-ish ends stick out past the card's curve at both corners. So the clip has to
// come from a box that is the CARD's size and therefore has the card's real radius: a full-bleed
// `inset-0` overlay carrying `rounded-xl overflow-hidden`. The root itself cannot do the clipping —
// `overflow-hidden` there would eat the `after:` hover bridge the stack needs to let a pointer cross
// the gap between cards.
const COUNTDOWN_CLIP = "pointer-events-none absolute inset-0 overflow-hidden rounded-xl";
const COUNTDOWN = "absolute inset-x-0 bottom-0 h-1";
// `origin-left` + scaleX composites; a width animation would lay out every frame. Paused off
// `data-expanded`, which is the same hover/focus state that pauses Base UI's dismiss timer — without
// that the bar would drain while the card sat waiting, which reads as broken rather than paused.
const COUNTDOWN_FILL = cn(
  "h-full w-full origin-left",
  "[animation:jz-toast-countdown_var(--toast-countdown)_linear_forwards]",
  "group-data-[expanded]/toast:[animation-play-state:paused]"
);
/**
 * The bar's fill, per hue — the shared {@link FILL}, unchanged. A status hue carrying no text has no
 * contrast pair to satisfy, so the value is chosen to be RECOGNISED rather than to be legible under
 * a label; that is the whole of `FILL`'s definition and the bar needs no cell of its own.
 *
 * This note used to make that argument by CITING `Indicator`'s `DOT_FILL` — while holding two
 * different values from it (`neutral`, `success`). Both tables now derive from one, and Indicator
 * spreads it and names the two cells a presence dot genuinely needs to change.
 *
 * Type-coloured rather than always-brand because the incoherent case is the common one, not a corner:
 * the reference block fires `toast.error(…)` and `toast.warning(…)` with the default 5000ms, so a red
 * card was draining a purple bar.
 */
const COUNTDOWN_TINT = FILL;

/* -------------------------------------------------------------------------- */
/*  Internal: maps the live `toasts` array into styled cards                  */
/* -------------------------------------------------------------------------- */

/**
 * Resolve an action's `rel` at the one boundary where the DOM attribute is actually written.
 *
 * A new tab without `rel` leaks the referrer, so default it and let the caller override.
 */
function relFor(action: ToastActionConfig): string | undefined {
  return action.rel?.join(" ") ?? (action.target === "_blank" ? "noreferrer" : undefined);
}

/**
 * The action row.
 *
 * Rendered by us rather than through `BaseToast.Action`, because Base UI's `actionProps` is a single
 * `button`-props object — it cannot express a row at all, and it could never carry an `href`. Nothing
 * is lost: that part is a plain button with no focus-order or state wiring of its own (the Viewport
 * owns focus), so these behave identically and every member still self-dismisses.
 */
function ToastActionRow({ actions, id }: { actions: readonly ToastActionConfig[]; id: string }) {
  // ONE hook call for the whole row — the links are built inside a `.map()`.
  const resolveLink = useLinkResolver();

  return (
    <div className={ACTION_ROW}>
      {actions.map((action) => {
        // Every action closes the card — which is what makes a `{ label }` with no handler a
        // legitimate "Dismiss"/"Later" row rather than a dead one.
        const onClick = () => {
          action.onClick?.();
          closeToast(id);
        };
        /* `target` / `rel` are CLONED onto whatever the app's `link` returned, rather than being
           baked into an `<a>` we construct. A new tab without `rel` leaks the referrer whichever
           element opens it, and a router link forwards both to the anchor it renders. */
        // The resolved element is opaque on purpose — a router's link component
        // has its own props — so the anchor attributes are asserted at this ONE boundary, which is
        // also the only place in the library that needs them.
        const linkElement = resolveLink(action.href, { target: action.target }) as
          React.ReactElement<React.AnchorHTMLAttributes<HTMLAnchorElement>> | undefined;
        /* Only the keys the ACTION actually declares. `cloneElement` writes an explicit `undefined`
           straight over the element's own prop (a function component has no `defaultProps` to fall
           back to in React 19), so spreading `{ target: undefined }` would STRIP a `target` the
           app's own `link` renderer had set — measured: a nav row kept `_blank`, a toast action
           silently lost it. */
        const rel = relFor(action);
        const overrides = { ...(action.target != null && { target: action.target }), ...(rel != null && { rel }) };
        const anchor = linkElement ? { render: Object.keys(overrides).length > 0 ? React.cloneElement(linkElement, overrides) : linkElement } : null;

        if (action.variant === "primary") {
          return (
            <Button key={action.label} size="sm" variant="primary" leading={action.leading} onClick={onClick} {...anchor}>
              {action.label}
            </Button>
          );
        }

        const label = (
          <>
            {action.leading === undefined ? null : <Slot className="[&>svg]:size-4">{action.leading}</Slot>}
            {action.label}
          </>
        );
        // The SAME resolved element as the primary branch above — a link action must not follow the
        // app's router in one variant and bypass it in the other.
        return (
          <LinkOrButton key={action.label} render={anchor?.render} className={ACTION} onClick={onClick}>
            {label}
          </LinkOrButton>
        );
      })}
    </div>
  );
}

function ToastList({ position, stacked, countdown }: { position: ToastPosition; stacked: boolean; countdown: boolean }) {
  const { toasts } = BaseToast.useToastManager();
  // A toast is rendered three levels below the provider AND inside a portal, so its copy arrives
  // through context rather than a prop thread — `ToastProvider` republishes its own `labels` into
  // the shared table for exactly this reason (see its `LabelsContext` wrapper).
  const t = useLabels("toast", TOAST_LABELS, undefined);
  const rootClassName = rootClasses(position, stacked);
  const swipeDirection = SWIPE[AXIS[position]];

  return (
    <>
      {toasts.map((item) => {
        const type = (item.type as ToastType) ?? "info";
        const data = item.data as ToastData | undefined;
        const { leading, trailing, meta, addOn, actions } = data ?? {};
        // Title-only is the one shape shorter than the icon — center the whole row on it instead of
        // top-aligning against empty space. Every body element has to be in this test: when it read
        // only `description` + the action, a card carrying just a `meta` line or an addOn was
        // vertically centred against content that was taller than the icon.
        const compact = !item.description && meta === undefined && addOn === undefined && trailing === undefined && !actions?.length;
        // Base UI's `0` means "never auto-dismiss", so there is nothing to count down. Anything else
        // is a real deadline the bar can run against.
        const runFor = countdown && item.timeout ? item.timeout : 0;
        // `leading` REPLACES the type glyph rather than sitting beside it. Not a contradiction worth
        // warning about: `type` still owns the live-region priority, so the slot only overrides what
        // the card DRAWS. It renders in a sibling <Slot>, never inside the aria-hidden span — that
        // span's `aria-hidden` is a one-way door the caller could not undo.
        return (
          <BaseToast.Root key={item.id} toast={item} swipeDirection={swipeDirection} data-slot="toast" className={cn("group/toast", rootClassName)}>
            <BaseToast.Content className={cn(CONTENT, compact ? CONTENT_ALIGN.compact : CONTENT_ALIGN.tall, stacked && CONTENT_STACKED)}>
              {leading === undefined ? (
                <span className={cn(ICON_CIRCLE, WASH[TYPE_COLOR[type]], TYPE_COLOR[type] === "neutral" && WASH_RING.neutral)} aria-hidden="true">
                  <TypeIcon type={type} />
                </span>
              ) : (
                <Slot className={LEADING_SLOT}>{leading}</Slot>
              )}
              <div className={TEXT}>
                {meta === undefined && trailing === undefined ? (
                  <BaseToast.Title className={TITLE} />
                ) : (
                  <div className={TITLE_ROW}>
                    <BaseToast.Title className={TITLE} />
                    {meta === undefined ? null : <span className={META}>{meta}</span>}
                    {trailing === undefined ? null : <Slot className={TRAILING_SLOT}>{trailing}</Slot>}
                  </div>
                )}
                <BaseToast.Description className={DESCRIPTION} />
                {addOn === undefined ? null : <div className={ADDON}>{addOn}</div>}
                {actions?.length ? <ToastActionRow actions={actions} id={item.id} /> : null}
              </div>
              <BaseToast.Close className={cn(CLOSE, !compact && CLOSE_TALL)} aria-label={t.dismiss}>
                <XIcon className="size-4" />
              </BaseToast.Close>
            </BaseToast.Content>

            {runFor > 0 ? (
              // Keyed on `updateKey` so `toast.update` — which resets Base UI's dismiss timer —
              // remounts the fill and restarts the animation with it. Without the key the bar would
              // keep draining from wherever it had got to while the real deadline had moved.
              <div className={COUNTDOWN_CLIP} aria-hidden="true">
                <div className={COUNTDOWN}>
                  <div
                    key={item.updateKey ?? 0}
                    className={cn(COUNTDOWN_FILL, COUNTDOWN_TINT[TYPE_COLOR[type]])}
                    style={{ "--toast-countdown": `${runFor}ms` } as React.CSSProperties}
                  />
                </div>
              </div>
            ) : null}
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
   * Override the toast family's own copy — the dismiss button and the viewport landmark.
   *
   * Republished into the shared label table for the whole subtree, because a card renders three
   * levels down AND inside a portal, so a prop thread would not reach it. Merges under
   * `<JenosizeUIProvider labels={{ toast }}>`; see `docs/i18n-policy.md`.
   */
  labels?: ToastLabels;
  /**
   * Draw the auto-dismiss countdown — a thin bar on each card's bottom edge that drains over the
   * toast's own `duration`, so a reader can see how long is left rather than being surprised.
   *
   * Derived rather than configured per toast: there is no `countdown` in `ToastOptions`, because the
   * bar is a function of a duration that already exists. A card with `duration: Infinity` shows no
   * bar either way — nothing to count down. It pauses with the timer on hover/focus.
   *
   * App-wide, like `stacked`: it describes how the whole region feels, and two cards disagreeing
   * about it would read as a bug. Set `false` to switch it off everywhere.
   *
   * @default true
   */
  countdown?: boolean;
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
  countdown: boolean;
  duration: number;
  limit: number;
  /** The provider's own position keeps the plain landmark name. */
  primary: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const { position, stacked, countdown, duration, limit, primary, className, children } = props;
  const t = useLabels("toast", TOAST_LABELS, undefined);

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
          aria-label={t.region({ position, primary })}
          className={cn(VIEWPORT, VIEWPORT_POSITION[position], !stacked && VIEWPORT_LIST[EDGE[position]], className)}
        >
          <ToastList position={position} stacked={stacked} countdown={countdown} />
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
  const { duration = 5000, limit = 3, position = "top-right", stacked = true, countdown = true, className, labels, children } = props;

  // Republish this provider's labels into the shared table so every card below — including the
  // ones rendered through a portal — resolves the same copy without a prop thread.
  const mergedLabels = usePublishedLabels("toast", labels);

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
    <LabelsContext.Provider value={mergedLabels}>
      {positions.map((p) => (
        <ToastRegion
          key={p}
          position={p}
          primary={p === position}
          stacked={stacked}
          countdown={countdown}
          duration={duration}
          limit={limit}
          className={className}
          // `children` belongs to the app, not to a region — render it once.
          children={p === position ? children : undefined}
        />
      ))}
    </LabelsContext.Provider>
  );
}
