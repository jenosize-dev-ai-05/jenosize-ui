# jenosizeui — Implementation Plan

Building the library from the (audited + remediated) specs in `./components/`. Five phases,
each ending in a buildable, reviewable checkpoint. Phase 1 validates the whole
spec → code → render pipeline on two pilot components before scaling to the other 14.

**Primitive package:** the specs name `@base-ui-components/react`, which npm has **deprecated and
renamed to `@base-ui/react`** (both are MUI Base UI). Implementation targets the current official
package **`@base-ui/react` (1.6.x)**. _Follow-up: sync `install.md` + every spec's "Peer deps" to the
new name (tracked as a spec-audit item)._

**Toolchain:** Tailwind CSS v4 (CSS-first `@theme`), `tsup` for the library build (ESM `.js` + `.d.ts`),
Vite + `@tailwindcss/vite` for the dev playground, `tailwind-merge` + `clsx` for `cn()`. Node 22 / pnpm.

---

## Phase 1 — Foundation & pipeline validation  ← _this phase_

Goal: prove the pipeline end-to-end with the smallest real slice.

- Project scaffold: `package.json` (name `jenosizeui`, ESM, exports, peer deps), `tsconfig`, `tsup`, `.gitignore`.
- `src/styles/theme.css` — the real `@theme` token layer (colors/radii/shadows + typography + `.dark` remap), transcribed from `theme.md` + `typography.md`.
- `src/lib/cn.ts` — `clsx` + `tailwind-merge`.
- **Pilot components:** `Button` (Base UI `useRender`, 5 variants × 3 sizes, icon/loading/iconOnly/fullWidth) and `Input` (Base UI `Field`, `invalid` + `error?` contract, sizes, affix/icon slots, password reveal).
- `src/index.ts` barrel export.
- `playground/` — Vite app that imports `theme.css` + renders the pilots in light/dark.
- **Exit criteria:** `pnpm build` emits `dist/` (`.js` + `.d.ts` + `theme.css`); `pnpm typecheck` clean; playground renders.

## Phase 2 — Form controls

`textarea`, `select`, `combobox`, `checkbox`, `radio`, `switch`. Reuse the Phase-1 `Field` +
`invalid/error` validity contract, the `sm|md|lg` size convention, and `(value, event)` callbacks.
Fan-out: one agent per component against its spec, then a consistency pass.

## Phase 3 — Overlays & navigation

`dialog`, `dropdown-menu`, `tooltip`, `tabs`, `command` (cmdk + Base UI `Dialog`). Shared
positioning/portal/focus-trap patterns; `cmdk` as an optional peer for `command`.

## Phase 4 — Display & feedback

`badge` (pure styled), `avatar` (Base UI `Avatar`, `role="img"` fallback), `toast`
(Base UI `Toast` + optional Sonner backend).

## Phase 5 — Packaging & release

Finalize `exports` (`.`, `./theme.css`, precompiled `./styles.css`), prebuilt `dist/` on tag,
dark-mode visual QA, CI build-on-tag, sync specs ↔ code (incl. the `@base-ui/react` rename), tag `v0.1.0`.

---

### Conventions locked in Phase 1 (every later component follows these)

- **Styling:** Tailwind utilities over `@theme` semantic-role tokens only (`bg-bg-brand`, `text-fg`, `ring-ring`, …); no raw ramp stops in components; no `tailwind.config.js`.
- **Variants:** small `cva`-like map keyed by concrete unions; default in the type.
- **`className`:** layout/spacing only, merged via `cn()`; never restyles internals.
- **Validity:** `invalid?: boolean` (+ `error?: string`) wired through Base UI `Field`.
- **Polymorphism:** Base UI `render` prop via `useRender` — no `as` string prop.
- **Sizing:** `sm` (h-9) · **`md` (h-10)** · `lg` (h-11), per `theme.md` §3.
