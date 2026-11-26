import * as React from 'react';
import { p as ToastLabels } from './labels-CuSlirP_.js';

/**
 * The five intents. Drives the leading glyph + icon-circle tint, and the live-region priority.
 *
 * `neutral` is the one with no valence — a release note, a mention, an FYI. It exists because the
 * alternative was spelling those as `info`, which carries a hue and therefore reads as "we want you
 * to look at this". Not a `loading` type: a pending operation is `duration: Infinity` plus an
 * `addOn` bar, resolved in place by `toast.update`.
 */
type ToastType = "neutral" | "info" | "success" | "warning" | "error";
/**
 * Where the single viewport sits. App-wide (a `ToastProvider` prop), never
 * per-toast: notifications must always appear in the same predictable place.
 * The value drives everything positional — which edge the cards anchor to,
 * whether the stack grows down or up, the enter/exit slide, and which way you
 * swipe to dismiss.
 */
type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
/** The `rel` tokens a toast action link may carry. Deliberately the security/crawler-relevant subset
 *  — the ones that mean something on an in-app action link — not the whole HTML link-types registry
 *  (`stylesheet`, `preload`, … make no sense here). Combine them: `rel={["noopener", "noreferrer"]}`. */
type LinkRel = "noopener" | "noreferrer" | "nofollow" | "external";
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
interface ToastActionConfig {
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
/** Options accepted by every `toast.*` enqueue method (`title` is positional). */
interface ToastOptions {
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
interface ToastUpdateOptions extends Omit<ToastOptions, "position"> {
    /** Replace the title in place. */
    title?: string;
    /** Switch the type (recolors the icon and re-maps live-region priority). */
    type?: ToastType;
}
/** The imperative facade returned as the module-level `toast` singleton. */
interface ToastFacade {
    (title: string, options?: ToastOptions): string;
    neutral: (title: string, options?: ToastOptions) => string;
    info: (title: string, options?: ToastOptions) => string;
    success: (title: string, options?: ToastOptions) => string;
    warning: (title: string, options?: ToastOptions) => string;
    error: (title: string, options?: ToastOptions) => string;
    update: (id: string, options: ToastUpdateOptions) => void;
    dismiss: (id?: string) => void;
}
/** Imperative entry point. `toast(...)` defaults to the `info` type. */
declare const toast: ToastFacade;
interface ToastProviderProps {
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
/**
 * Configures Base UI's toast machinery and renders the viewport. Mount once; fire
 * toasts from anywhere via the `toast()` facade.
 *
 * Normally that is a single region at `position`. A toast that overrides
 * `position` gets its own region, mounted here on first use — so the common case
 * stays one provider, one viewport, one live region.
 */
declare function ToastProvider(props: ToastProviderProps): React.JSX.Element;

export { type LinkRel, type ToastActionConfig, type ToastFacade, type ToastOptions, type ToastPosition, ToastProvider, type ToastProviderProps, type ToastType, type ToastUpdateOptions, toast };
