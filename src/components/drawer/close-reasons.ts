/* Which Base UI close reasons survive `dismissible={false}`.
 *
 * Its own module, in NO barrel: both `src/index.ts` and `src/entries/drawer.ts` re-export
 * `Drawer.tsx` with `export *`, so anything declared there is public API. This is an internal
 * detail that needs to be importable by the test — the predicate has no observable jsdom surface
 * (there is no touch sequence for `useSwipeDismiss`, and `CloseWatcher` does not exist in jsdom, so
 * Base UI falls back to keydown and reports `escape-key`), and a test that re-implements it would
 * only assert against itself.
 */

/**
 * The close reasons `dismissible={false}` still honours: the ones a user or the app performed
 * EXPLICITLY, rather than a dismissal gesture.
 *
 * `close-press` is the ✕ and the footer's `close()`, `trigger-press` is toggling the trigger, and
 * `imperative-action` / `none` are the app driving `open` itself. Everything else Base UI can emit
 * — `outside-press`, `swipe`, `escape-key`, `close-watcher`, `focus-out` — is a gesture and gets
 * vetoed. Values are Base UI 1.6's `DrawerRootChangeEventReason` literals.
 *
 * An ALLOWLIST, deliberately. The old veto named `escape-key` alone and so left `swipe` and
 * `close-watcher` (Android's back gesture, a separate reason from Esc) closing a panel the caller
 * had declared non-dismissible. A denylist has the same shape of hole one release later: a Base UI
 * upgrade that adds a gesture reason would silently punch through `dismissible={false}` again. An
 * allowlist fails closed.
 */
export const EXPLICIT_CLOSE: ReadonlySet<string> = new Set(["close-press", "trigger-press", "imperative-action", "none"]);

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
