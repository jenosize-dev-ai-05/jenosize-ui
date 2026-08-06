/* Which Base UI close reasons survive `dismissible={false}` — shared by every overlay that offers
 * the prop (`Dialog`, `Drawer`).
 *
 * Lives in `overlay/` and in NO barrel. Both `src/index.ts` and the per-component entries re-export
 * `Dialog.tsx` / `Drawer.tsx` with `export *`, so declaring it in either would publish it as API,
 * and duplicating it per overlay is how the two drifted in the first place: each hand-listed the
 * reasons it happened to think of. It also has to be importable by the tests, because the predicate
 * has no observable jsdom surface (no touch sequence drives `useSwipeDismiss`, and `CloseWatcher`
 * does not exist there, so Base UI falls back to keydown and reports `escape-key`) — and a test
 * that re-implements it would only assert against itself.
 */

/**
 * The close reasons `dismissible={false}` still honours: the ones a user or the app performed
 * EXPLICITLY, rather than a dismissal gesture.
 *
 * `close-press` is the ✕ and the footer's `close()`, `trigger-press` is toggling the trigger, and
 * `imperative-action` / `none` are the app driving `open` itself. Everything else Base UI can emit
 * — `outside-press`, `swipe`, `escape-key`, `close-watcher`, `focus-out` — is a gesture and gets
 * vetoed. Values are Base UI 1.6's reason literals, shared by `DialogRootChangeEventReason` and
 * `DrawerRootChangeEventReason` (`swipe` simply never fires for a Dialog).
 *
 * An ALLOWLIST, deliberately. The old veto named `escape-key` alone and so left `swipe` and
 * `close-watcher` (Android's back gesture, a separate reason from Esc) closing a panel the caller
 * had declared non-dismissible. A denylist has the same shape of hole one release later: a Base UI
 * upgrade that adds a gesture reason would silently punch through `dismissible={false}` again. An
 * allowlist fails closed.
 */
export const EXPLICIT_CLOSE: ReadonlySet<string> = new Set(["close-press", "trigger-press", "imperative-action", "none"]);

/**
 * The close reasons after which focus must **not** return to the trigger — for an ANCHORED surface
 * (`Select`, `Popover`) whose primitive returns focus by default.
 *
 * Returning focus is right for Esc, for the ✕, and for a footer's `close()`: the user was inside the
 * surface and the trigger is where they came from. It is wrong for the two reasons here, because in
 * both the user has already put focus somewhere else — `outside-press` on another control, or
 * `focus-out` by tabbing away — and re-focusing the trigger yanks it back and re-lights its ring.
 * Base UI's `finalFocus` takes an INTERACTION type, not a reason, so the reason has to be latched in
 * `onOpenChange` on the open→closed edge and read from a ref here.
 *
 * Lives beside {@link EXPLICIT_CLOSE} rather than in each overlay, for the reason this file's header
 * already gives: a per-overlay copy is how two hand-listed reason sets drifted in the first place.
 */
export const NO_RETURN_FOCUS: ReadonlySet<string> = new Set(["outside-press", "focus-out"]);

/** Every reason Base UI 1.6 can emit — the allowlist's complement is what gets vetoed. Kept beside
 *  the set so the test can assert the partition rather than a hand-copied list. */
export const ALL_CLOSE_REASONS = [
  "none",
  "trigger-press",
  "outside-press",
  "close-press",
  "focus-out",
  "escape-key",
  "close-watcher",
  "imperative-action",
  "swipe",
] as const;
