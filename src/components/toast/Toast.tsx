import { Toast as BaseToast } from "@base-ui/react/toast";
import * as React from "react";

import { cn } from "../../lib/cn";

/* -------------------------------------------------------------------------- */
/*  Public types                                                              */
/* -------------------------------------------------------------------------- */

/** The four feedback intents. Drives the leading icon + icon-circle tint only. */
export type ToastType = "info" | "success" | "warning" | "error";

/** A single, optional action button on a toast. */
export interface ToastActionConfig {
  /** Visible label and accessible name of the action button. */
  label: string;
  /** Runs when the action is pressed; the toast is dismissed afterwards. */
  onClick: () => void;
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
  /** Fires when the toast is dismissed (timeout, swipe, action, or close). */
  onClose?: () => void;
}

/** Options for `toast.update` — also lets you change the `title` and `type`. */
export interface ToastUpdateOptions extends ToastOptions {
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
/*  Module-level manager + imperative facade                                  */
/*  A fixed singleton (per spec — no per-region managers). The Provider wires  */
/*  this manager into Base UI's Toast.Provider, which owns the queue, timers,  */
/*  limit, pause-on-hover/focus, swipe, focus order, and the aria-live region. */
/* -------------------------------------------------------------------------- */

const toastManager = BaseToast.createToastManager();

/**
 * Default auto-dismiss (ms) applied to every enqueued toast. Base UI's
 * manager-added toasts do NOT inherit `Toast.Provider`'s default timeout — a
 * missing/`undefined` timeout dismisses immediately — so the facade always
 * resolves a concrete value. `ToastProvider` keeps this in sync with its
 * `duration` prop.
 */
let defaultTimeout = 5000;

type AddOptions = Parameters<typeof toastManager.add>[0];
type UpdateOptions = Parameters<typeof toastManager.update>[1];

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
 * and is what makes `Toast.Action` render at all. `getId` is read lazily so the
 * enqueue path can reference the id returned by `add()`.
 */
function actionPropsFor(action: ToastActionConfig, getId: () => string | undefined): React.ComponentPropsWithoutRef<"button"> {
  return {
    children: action.label,
    onClick: () => {
      action.onClick();
      const id = getId();
      if (id) {
        toastManager.close(id);
      }
    },
  };
}

function enqueue(type: ToastType, title: string, options: ToastOptions = {}): string {
  const { description, duration, action, id, onClose } = options;

  // The action closure needs the toast id, but `add()` is what assigns it for
  // auto-generated ids. Capture it in a holder that `actionPropsFor` reads lazily.
  const idHolder: { current: string | undefined } = { current: id };

  const addOptions: AddOptions = {
    title,
    description,
    type,
    priority: priorityFor(type),
    timeout: toTimeout(duration),
    onClose,
    actionProps: action ? actionPropsFor(action, () => idHolder.current) : undefined,
  };
  if (id !== undefined) {
    addOptions.id = id;
  }

  const assignedId = toastManager.add(addOptions);
  idHolder.current = assignedId;
  return assignedId;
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
    updates.onClose = onClose;
  }
  if (action !== undefined) {
    updates.actionProps = actionPropsFor(action, () => id);
  }

  toastManager.update(id, updates);
}

/** Imperative entry point. `toast(...)` defaults to the `info` type. */
export const toast: ToastFacade = Object.assign((title: string, options?: ToastOptions) => enqueue("info", title, options), {
  info: (title: string, options?: ToastOptions) => enqueue("info", title, options),
  success: (title: string, options?: ToastOptions) => enqueue("success", title, options),
  warning: (title: string, options?: ToastOptions) => enqueue("warning", title, options),
  error: (title: string, options?: ToastOptions) => enqueue("error", title, options),
  update: updateToast,
  dismiss: (id?: string) => toastManager.close(id),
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
/*  Top-right viewport; the stack grows downward, enters/leaves from the      */
/*  right. Geometry uses Base UI's --toast-* CSS vars (index/offset/swipe).   */
/* -------------------------------------------------------------------------- */

const VIEWPORT = "fixed top-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm outline-none sm:top-6 sm:right-6";

const ROOT = cn(
  // Stacking geometry (Base UI CSS vars).
  "[--gap:0.75rem] [--peek:0.625rem]",
  "[--scale:calc(max(0,1-(var(--toast-index)*0.06)))] [--shrink:calc(1-var(--scale))]",
  "[--height:var(--toast-frontmost-height,var(--toast-height))]",
  "[--offset-y:calc(var(--toast-offset-y)+(var(--toast-index)*var(--gap))+var(--toast-swipe-movement-y))]",
  // Position: anchored top-right, growing downward, newest in front.
  "absolute top-0 right-0 left-auto w-full origin-top-right select-none",
  "z-[calc(1000-var(--toast-index))]",
  // Collapsed (stacked) transform.
  "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)+(var(--toast-index)*var(--peek))+(var(--shrink)*var(--height))))_scale(var(--scale))]",
  // Expanded (hover/focus): fan out using the measured offsets.
  "data-[expanded]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]",
  // Surface (resting card) — the locked floating-surface edge (ring, not border,
  // so the p-4 content box keeps its exact interior sizing).
  "rounded-xl bg-bg shadow-lg ring-1 ring-border-alt ring-inset",
  // Hover bridge so the pointer can cross the gap below without collapsing.
  "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
  // Enter: slide in from the right + fade.
  "data-[starting-style]:[transform:translateX(110%)] data-[starting-style]:opacity-0",
  // Leave: fade out; default (timeout/close) slides out to the right.
  "data-[ending-style]:opacity-0",
  "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateX(110%)]",
  // Beyond the limit: hide the collapsed surplus.
  "data-[limited]:opacity-0",
  // Swipe dismissal follows the pointer to the right while keeping its offset.
  "data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+110%))_translateY(var(--offset-y))]",
  "data-[expanded]:data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+110%))_translateY(var(--offset-y))]",
  // Height: collapsed shows the frontmost height; expanded uses natural height.
  "h-[var(--height)] data-[expanded]:h-[var(--toast-height)]",
  "[transition:transform_0.5s_cubic-bezier(0.22,1,0.36,1),opacity_0.5s,height_0.15s]",
  // Card keyboard focus (reachable via F6 / arrow nav) — the house outset
  // CSS outline (an outline is never clipped-wrong or painted over page content
  // the way a ring-offset band is).
  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);

const CONTENT = cn(
  "flex h-full items-start gap-3 overflow-hidden p-4",
  "transition-opacity duration-200 ease-out",
  "data-[behind]:opacity-0 data-[expanded]:opacity-100"
);

const ICON_CIRCLE = "flex size-9 shrink-0 items-center justify-center rounded-full";
// break-words (inherited overflow-wrap) lets unbroken tokens (URLs/filenames) wrap.
const TEXT = "flex min-w-0 flex-1 flex-col gap-0.5 break-words";
const TITLE = "text-sm font-semibold text-fg";
const DESCRIPTION = "text-sm font-normal text-fg-muted";
// The Button link-variant recipe: resting brand, one-step-darker hover.
const ACTION = cn(
  "mt-1.5 inline-flex w-fit items-center rounded-xs text-sm font-semibold text-fg-brand",
  "transition-colors duration-100 ease-linear hover:text-fg-brand-hover",
  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);
// Shares the Dialog close-X recipe (muted fill on hover); size-7 — toast is the denser card.
const CLOSE = cn(
  "-mt-1.5 -mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-md text-fg-subtle",
  "transition-colors duration-100 ease-linear hover:bg-bg-muted hover:text-fg",
  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2"
);

/* -------------------------------------------------------------------------- */
/*  Internal: maps the live `toasts` array into styled cards                  */
/* -------------------------------------------------------------------------- */

function ToastList() {
  const { toasts } = BaseToast.useToastManager();

  return (
    <>
      {toasts.map((item) => {
        const type = (item.type as ToastType) ?? "info";
        return (
          <BaseToast.Root key={item.id} toast={item} swipeDirection="right" data-slot="toast" className={ROOT}>
            <BaseToast.Content className={CONTENT}>
              <span className={cn(ICON_CIRCLE, ICON_TINT[type])} aria-hidden="true">
                <TypeIcon type={type} />
              </span>
              <div className={TEXT}>
                <BaseToast.Title className={TITLE} />
                <BaseToast.Description className={DESCRIPTION} />
                {/* Renders only when `actionProps.children` is set. */}
                <BaseToast.Action className={ACTION} />
              </div>
              <BaseToast.Close className={CLOSE} aria-label="Dismiss">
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
   * Max toasts visible at once; older toasts collapse behind the stack and
   * expand on hover/focus. @default 3
   */
  limit?: number;
  /**
   * Layout/offset only (e.g. nudge the viewport inset), merged onto the
   * viewport via `cn()`. Not for restyling cards.
   */
  className?: string;
  /** Optional content rendered before the viewport. Usually omitted. */
  children?: React.ReactNode;
}

/**
 * Configures Base UI's `Toast.Provider` with the singleton manager and renders
 * the fixed top-right viewport. Mount once; fire toasts from anywhere via the
 * `toast()` facade.
 */
export function ToastProvider(props: ToastProviderProps) {
  const { duration = 5000, limit = 3, className, children } = props;

  // Keep the facade's default in sync with this provider's configured duration,
  // so `toast(...)` calls (which run outside React) auto-dismiss at the same pace.
  defaultTimeout = duration;

  return (
    <BaseToast.Provider toastManager={toastManager} timeout={toTimeout(duration)} limit={limit}>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport className={cn(VIEWPORT, className)}>
          <ToastList />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}
