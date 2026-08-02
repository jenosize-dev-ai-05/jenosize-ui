/* Internal style constants shared by `Badge` and `BadgeGroup` — the same role
 * `avatar/shared.ts` plays for the Avatar family (AGENTS §5).
 *
 * It lives in its own module rather than in `Badge.tsx` because `Badge.tsx` does
 * `export * from "./BadgeGroup"`, so a `BadgeGroup → Badge` import would close a
 * cycle (which `pnpm graph:check` fails on). Both files import DOWN into here.
 */

/**
 * The badge family's ONE elevation (2026-08-01).
 *
 * Every `Badge` variant — `subtle`, `solid`, `outline` — and both of `BadgeGroup`'s
 * pills (the outer root and the nested addon sub-badge) carry this, so a row that mixes
 * fills sits on a single plane instead of reading as two depths. It used to belong to
 * the `modern` variant/theme alone; when `modern` was deleted, the owner promoted its
 * elevation to the whole family rather than losing it.
 *
 * It is applied by the components themselves and NOT baked into the shared color maps
 * in `src/lib/color.ts`: `SOLID` is also Button's `primary` surface, which already
 * stacks `shadow-skeuomorphic`, so a shadow there would silently restyle Button.
 * (`SUBTLE` / `OUTLINE` are Badge-only, but they stay consistent for the same reason.)
 *
 * **Deliberate deviation from Untitled UI**, which shadows only its `modern` badge type
 * and leaves `pill-color` / `color` flat — owner's call, recorded in
 * `docs/components/badge.md`.
 *
 * `seamless` opts OUT: a count chip inside a tab/tag slot must stay flat against its
 * host, the same way it drops its own color.
 */
export const ELEVATION = "shadow-xs";
