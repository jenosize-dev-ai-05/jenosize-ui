import { Button } from './chunk-A5WQLN4B.js';
import { Slot } from './chunk-52IFGFTL.js';
import { XIcon, CircleXIcon, TriangleAlertIcon, CircleCheckIcon, InfoIcon, BellIcon } from './chunk-BLIZ3CL3.js';
import { devWarn, warnPositiveInt } from './chunk-QDYE5LVT.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { Toast } from '@base-ui/react/toast';
import * as React from 'react';
import { jsx, Fragment, jsxs } from 'react/jsx-runtime';

var regions = /* @__PURE__ */ new Map();
var regionsVersion = 0;
var regionListeners = /* @__PURE__ */ new Set();
function regionFor(position) {
  let region = regions.get(position);
  if (!region) {
    region = { manager: Toast.createToastManager(), subscribers: 0, queue: [] };
    regions.set(position, region);
  }
  return region;
}
function ensureRegion(position) {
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
var MAX_QUEUED = 24;
function withRegion(position, work) {
  const region = ensureRegion(position);
  if (region.subscribers > 0) {
    work(region.manager);
  } else {
    region.queue.push(work);
    if (region.queue.length > MAX_QUEUED) {
      region.queue.shift();
      devWarn(
        `<ToastProvider> is not mounted, so more than ${MAX_QUEUED} toasts have been buffered for "${position}" and the oldest are being dropped. Toasts fired while no provider is mounted cannot be shown \u2014 check that ToastProvider stays mounted for the app's lifetime.`
      );
    }
  }
}
var defaultTimeout = 5e3;
var defaultPosition = "top-right";
var toastRegions = /* @__PURE__ */ new Map();
var toastData = /* @__PURE__ */ new Map();
var idSeq = 0;
function priorityFor(type) {
  return type === "error" || type === "warning" ? "high" : "low";
}
function toTimeout(duration) {
  if (duration === void 0) {
    return defaultTimeout;
  }
  return Number.isFinite(duration) ? duration : 0;
}
function dataFor(options) {
  const data = {};
  if ("leading" in options) data.leading = options.leading;
  if ("trailing" in options) data.trailing = options.trailing;
  if ("meta" in options) data.meta = options.meta;
  if ("addOn" in options) data.addOn = options.addOn;
  if ("actions" in options) data.actions = options.actions;
  return Object.keys(data).length > 0 ? data : void 0;
}
function enqueue(type, title, options = {}) {
  const { description, duration, id, onClose, position } = options;
  const toastId = id ?? `jz-toast-${idSeq += 1}`;
  const target = position ?? defaultPosition;
  const previous = toastRegions.get(toastId);
  if (previous !== void 0 && previous !== target) {
    withRegion(previous, (manager) => manager.close(toastId));
  }
  toastRegions.set(toastId, target);
  const data = dataFor(options);
  if (data === void 0) {
    toastData.delete(toastId);
  } else {
    toastData.set(toastId, data);
  }
  const addOptions = {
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
    data
  };
  withRegion(target, (manager) => manager.add(addOptions));
  return toastId;
}
function closeToast(id) {
  if (id === void 0) {
    for (const region of regions.values()) {
      if (region.subscribers > 0) {
        region.manager.close();
      } else {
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
function updateToast(id, options) {
  const { title, type, description, duration, onClose } = options;
  const updates = {};
  if (title !== void 0) {
    updates.title = title;
  }
  if (type !== void 0) {
    updates.type = type;
    updates.priority = priorityFor(type);
  }
  if (description !== void 0) {
    updates.description = description;
  }
  if (duration !== void 0) {
    updates.timeout = toTimeout(duration);
  }
  if (onClose !== void 0) {
    updates.onClose = () => {
      toastRegions.delete(id);
      toastData.delete(id);
      onClose();
    };
  }
  const patch = dataFor(options);
  if (patch !== void 0) {
    const merged = { ...toastData.get(id), ...patch };
    toastData.set(id, merged);
    updates.data = merged;
  }
  const position = toastRegions.get(id) ?? defaultPosition;
  withRegion(position, (manager) => manager.update(id, updates));
}
var toast = Object.assign((title, options) => enqueue("info", title, options), {
  neutral: (title, options) => enqueue("neutral", title, options),
  info: (title, options) => enqueue("info", title, options),
  success: (title, options) => enqueue("success", title, options),
  warning: (title, options) => enqueue("warning", title, options),
  error: (title, options) => enqueue("error", title, options),
  update: updateToast,
  dismiss: closeToast
});
var TYPE_COLOR = {
  neutral: "neutral",
  info: "brand",
  success: "success",
  warning: "warning",
  error: "error"
};
var ICON_TINT = {
  // `neutral` has no hue to carry, so it takes the quiet wash + the muted glyph `lib/color.ts`'s
  // `FG.neutral` already resolves to — the one tone shared with the library-wide colour axis agrees
  // with it. The circle stays a circle: the other four are round, and a square in that row would
  // read as a different kind of thing.
  //
  // It is also the ONLY row with a ring, and that is the point rather than an inconsistency: the
  // other four delineate themselves by HUE, which this one does not have. Measured on the real card
  // (canvas-normalised, both themes): `bg-secondary` against `bg-primary` is 1.05:1 in light and 1.06:1 in
  // dark — no visible container at all, so the glyph floated where its four siblings sit in a circle.
  // The ring lands at 1.18:1 / 1.28:1, which is not a new value to justify — it is `--color-border-secondary`,
  // the same hairline every outlined `Card` in the library draws — and `color.ts`'s `SUBTLE.neutral`
  // likewise ships one. The glyph itself reads at 7.36:1 / 6.89:1 against the wash, well past the
  // 3:1 that WCAG 1.4.11 asks of non-text.
  //
  // (This used to cite `Callout` as agreeing. It no longer does, and the disagreement is the point:
  // Callout unified all six tones on ONE raised square, so its row has no round siblings to match.
  // Here four of five are circles, so the fifth must be too.)
  neutral: "bg-secondary text-tertiary ring-1 ring-secondary ring-inset",
  info: "bg-brand-primary text-brand-secondary",
  success: "bg-success-primary text-success-primary",
  warning: "bg-warning-primary text-warning-primary",
  error: "bg-error-primary text-utility-red-700"
};
var TYPE_ICON = {
  neutral: BellIcon,
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  error: CircleXIcon
};
function TypeIcon({ type }) {
  const Glyph = TYPE_ICON[type];
  return /* @__PURE__ */ jsx(Glyph, { className: "size-5" });
}
var EDGE = {
  "top-left": "top",
  "top-center": "top",
  "top-right": "top",
  "bottom-left": "bottom",
  "bottom-center": "bottom",
  "bottom-right": "bottom"
};
var AXIS = {
  "top-left": "left",
  "top-center": "up",
  "top-right": "right",
  "bottom-left": "left",
  "bottom-center": "down",
  "bottom-right": "right"
};
var SWIPE = {
  left: "left",
  right: "right",
  up: "up",
  down: "down"
};
var VIEWPORT = "fixed z-50 w-[calc(100vw-2rem)] max-w-sm outline-none";
var VIEWPORT_POSITION = {
  "top-left": "top-4 left-4 sm:top-6 sm:left-6",
  "top-center": "top-4 left-1/2 -translate-x-1/2 sm:top-6",
  "top-right": "top-4 right-4 sm:top-6 sm:right-6",
  "bottom-left": "bottom-4 left-4 sm:bottom-6 sm:left-6",
  "bottom-center": "bottom-4 left-1/2 -translate-x-1/2 sm:bottom-6",
  "bottom-right": "bottom-4 right-4 sm:bottom-6 sm:right-6"
};
var VIEWPORT_LIST = {
  top: "flex flex-col gap-3",
  bottom: "flex flex-col-reverse gap-3"
};
var ORIGIN = {
  "top-left": "origin-top-left",
  "top-center": "origin-top",
  "top-right": "origin-top-right",
  "bottom-left": "origin-bottom-left",
  "bottom-center": "origin-bottom",
  "bottom-right": "origin-bottom-right"
};
var ANCHOR = {
  "top-left": "top-0 bottom-auto left-0 right-auto",
  "top-center": "top-0 bottom-auto left-0 right-0",
  "top-right": "top-0 bottom-auto right-0 left-auto",
  "bottom-left": "bottom-0 top-auto left-0 right-auto",
  "bottom-center": "bottom-0 top-auto left-0 right-0",
  "bottom-right": "bottom-0 top-auto right-0 left-auto"
};
var ROOT_BASE = cn(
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
var ROOT_STACKED = cn(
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
var ROOT_STACKED_EDGE = {
  top: cn("[--dir:1]", "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']"),
  bottom: cn("[--dir:-1]", "after:absolute after:bottom-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']")
};
var ROOT_LIST = cn("relative", "data-[limited]:hidden", "[transition:transform_0.4s_cubic-bezier(0.22,1,0.36,1),opacity_0.4s]");
var SLIDE_IN = {
  left: "data-[starting-style]:[transform:translateX(-110%)]",
  right: "data-[starting-style]:[transform:translateX(110%)]",
  up: "data-[starting-style]:[transform:translateY(-110%)]",
  down: "data-[starting-style]:[transform:translateY(110%)]"
};
var SLIDE_OUT = {
  left: "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateX(-110%)]",
  right: "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateX(110%)]",
  up: "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(-110%)]",
  down: "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(110%)]"
};
var SWIPE_OUT = {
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
  )
};
function rootClasses(position, stacked) {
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
var CONTENT = cn("flex h-full gap-3 overflow-hidden p-4", "transition-opacity duration-200 ease-out");
var CONTENT_STACKED = "data-[behind]:opacity-0 data-[expanded]:opacity-100";
var CONTENT_ALIGN = { compact: "items-center", tall: "items-start" };
var ICON_CIRCLE = "flex size-9 shrink-0 items-center justify-center rounded-full";
var LEADING_SLOT = "mt-0.5 [&>svg]:size-5";
var TEXT = "flex min-w-0 flex-1 flex-col gap-0.5 break-words";
var TITLE_ROW = "flex min-w-0 items-baseline gap-2";
var TITLE = "min-w-0 text-sm font-semibold text-primary";
var META = "min-w-0 max-w-1/3 shrink truncate text-xs font-normal text-tertiary tabular-nums";
var TRAILING_SLOT = "ml-auto self-center [&>svg]:size-4";
var DESCRIPTION = "text-sm font-normal text-tertiary";
var ADDON = "mt-2 [&>img]:w-full [&>img]:rounded-lg [&>img]:object-cover";
var ACTION_ROW = "mt-2.5 flex flex-wrap items-center gap-3";
var ACTION = cn(
  "inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-sm text-sm font-semibold text-brand-secondary",
  "transition-colors duration-100 ease-linear hover:text-brand-secondary_hover",
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);
var CLOSE = cn(
  "-mr-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-quaternary",
  "transition-colors duration-100 ease-linear hover:bg-ghost-hover hover:text-primary",
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);
var CLOSE_TALL = "-mt-1.5";
var COUNTDOWN_CLIP = "pointer-events-none absolute inset-0 overflow-hidden rounded-xl";
var COUNTDOWN = "absolute inset-x-0 bottom-0 h-1";
var COUNTDOWN_FILL = cn(
  "h-full w-full origin-left",
  "[animation:jz-toast-countdown_var(--toast-countdown)_linear_forwards]",
  "group-data-[expanded]/toast:[animation-play-state:paused]"
);
var COUNTDOWN_TINT = {
  neutral: "bg-secondary-solid",
  brand: "bg-brand-solid",
  success: "bg-success-solid",
  warning: "bg-warning-solid",
  error: "bg-error-solid",
  info: "bg-utility-blue-500"
};
function relFor(action) {
  return action.rel?.join(" ") ?? (action.target === "_blank" ? "noreferrer" : void 0);
}
function ToastActionRow({ actions, id }) {
  return /* @__PURE__ */ jsx("div", { className: ACTION_ROW, children: actions.map((action) => {
    const onClick = () => {
      action.onClick?.();
      closeToast(id);
    };
    const anchor = action.href ? { render: /* @__PURE__ */ jsx("a", { href: action.href, target: action.target, rel: relFor(action) }) } : null;
    if (action.variant === "primary") {
      return /* @__PURE__ */ jsx(Button, { size: "sm", variant: "primary", leading: action.leading, onClick, ...anchor, children: action.label }, action.label);
    }
    const label = /* @__PURE__ */ jsxs(Fragment, { children: [
      action.leading === void 0 ? null : /* @__PURE__ */ jsx(Slot, { className: "[&>svg]:size-4", children: action.leading }),
      action.label
    ] });
    return action.href ? /* @__PURE__ */ jsx("a", { className: ACTION, href: action.href, target: action.target, rel: relFor(action), onClick, children: label }, action.label) : /* @__PURE__ */ jsx("button", { type: "button", className: ACTION, onClick, children: label }, action.label);
  }) });
}
function ToastList({ position, stacked, countdown }) {
  const { toasts } = Toast.useToastManager();
  const rootClassName = rootClasses(position, stacked);
  const swipeDirection = SWIPE[AXIS[position]];
  return /* @__PURE__ */ jsx(Fragment, { children: toasts.map((item) => {
    const type = item.type ?? "info";
    const data = item.data;
    const { leading, trailing, meta, addOn, actions } = data ?? {};
    const compact = !item.description && meta === void 0 && addOn === void 0 && trailing === void 0 && !actions?.length;
    const runFor = countdown && item.timeout ? item.timeout : 0;
    return /* @__PURE__ */ jsxs(Toast.Root, { toast: item, swipeDirection, "data-slot": "toast", className: cn("group/toast", rootClassName), children: [
      /* @__PURE__ */ jsxs(Toast.Content, { className: cn(CONTENT, compact ? CONTENT_ALIGN.compact : CONTENT_ALIGN.tall, stacked && CONTENT_STACKED), children: [
        leading === void 0 ? /* @__PURE__ */ jsx("span", { className: cn(ICON_CIRCLE, ICON_TINT[type]), "aria-hidden": "true", children: /* @__PURE__ */ jsx(TypeIcon, { type }) }) : /* @__PURE__ */ jsx(Slot, { className: LEADING_SLOT, children: leading }),
        /* @__PURE__ */ jsxs("div", { className: TEXT, children: [
          meta === void 0 && trailing === void 0 ? /* @__PURE__ */ jsx(Toast.Title, { className: TITLE }) : /* @__PURE__ */ jsxs("div", { className: TITLE_ROW, children: [
            /* @__PURE__ */ jsx(Toast.Title, { className: TITLE }),
            meta === void 0 ? null : /* @__PURE__ */ jsx("span", { className: META, children: meta }),
            trailing === void 0 ? null : /* @__PURE__ */ jsx(Slot, { className: TRAILING_SLOT, children: trailing })
          ] }),
          /* @__PURE__ */ jsx(Toast.Description, { className: DESCRIPTION }),
          addOn === void 0 ? null : /* @__PURE__ */ jsx("div", { className: ADDON, children: addOn }),
          actions?.length ? /* @__PURE__ */ jsx(ToastActionRow, { actions, id: item.id }) : null
        ] }),
        /* @__PURE__ */ jsx(Toast.Close, { className: cn(CLOSE, !compact && CLOSE_TALL), "aria-label": "Dismiss", children: /* @__PURE__ */ jsx(XIcon, { className: "size-4" }) })
      ] }),
      runFor > 0 ? (
        // Keyed on `updateKey` so `toast.update` — which resets Base UI's dismiss timer —
        // remounts the fill and restarts the animation with it. Without the key the bar would
        // keep draining from wherever it had got to while the real deadline had moved.
        /* @__PURE__ */ jsx("div", { className: COUNTDOWN_CLIP, "aria-hidden": "true", children: /* @__PURE__ */ jsx("div", { className: COUNTDOWN, children: /* @__PURE__ */ jsx(
          "div",
          {
            className: cn(COUNTDOWN_FILL, COUNTDOWN_TINT[TYPE_COLOR[type]]),
            style: { "--toast-countdown": `${runFor}ms` }
          },
          item.updateKey ?? 0
        ) }) })
      ) : null
    ] }, item.id);
  }) });
}
function ToastRegion(props) {
  const { position, stacked, countdown, duration, limit, primary, className, children } = props;
  warnPositiveInt("ToastProvider", "limit", limit);
  const region = regionFor(position);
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
  return /* @__PURE__ */ jsxs(Toast.Provider, { toastManager: region.manager, timeout: toTimeout(duration), limit, children: [
    children,
    /* @__PURE__ */ jsx(Toast.Portal, { children: /* @__PURE__ */ jsx(
      Toast.Viewport,
      {
        "aria-label": primary ? "Notifications" : `Notifications (${position.replace("-", " ")})`,
        className: cn(VIEWPORT, VIEWPORT_POSITION[position], !stacked && VIEWPORT_LIST[EDGE[position]], className),
        children: /* @__PURE__ */ jsx(ToastList, { position, stacked, countdown })
      }
    ) })
  ] });
}
var subscribeToRegions = (onChange) => {
  regionListeners.add(onChange);
  return () => regionListeners.delete(onChange);
};
var regionsSnapshot = () => regionsVersion;
function ToastProvider(props) {
  const { duration = 5e3, limit = 3, position = "top-right", stacked = true, countdown = true, className, children } = props;
  defaultTimeout = duration;
  defaultPosition = position;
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
    return [.../* @__PURE__ */ new Set([position, ...regions.keys()])];
  }, [position, version]);
  return /* @__PURE__ */ jsx(Fragment, { children: positions.map((p) => /* @__PURE__ */ jsx(
    ToastRegion,
    {
      position: p,
      primary: p === position,
      stacked,
      countdown,
      duration,
      limit,
      className,
      children: p === position ? children : void 0
    },
    p
  )) });
}

export { ToastProvider, toast };
//# sourceMappingURL=chunk-YLEHYDXC.js.map
//# sourceMappingURL=chunk-YLEHYDXC.js.map